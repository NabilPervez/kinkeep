import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { db } from '../db/db';
import { FREQUENCIES } from '../constants';
import { planFirstCheckIns } from '../utils/dateUtils';
import { displayName, splitDuplicates } from '../utils/newPeople';
import { sounds } from '../utils/sounds';
import { useHoldUpdates } from '../utils/updates';
import type { ReviewState } from './AddPeopleActions';

const QUICK_RHYTHMS = [
    { days: 7, label: 'Weekly' },
    { days: 30, label: 'Monthly' },
    { days: 90, label: 'Every few months' },
];
const SEARCH_FROM = 12; // short lists don't need a search box
const PAGE = 40; // drawing hundreds of rows at once makes phones stall

const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;

/** One screen to choose who to add and how often to talk, before anything is saved. */
export const ReviewPeople: React.FC<{ review: ReviewState }> = ({ review: { fresh, skipped, source } }) => {
    const navigate = useNavigate();
    const [rhythm, setRhythm] = useState(() => new Map(fresh.map(p => [p.contact.id, p.contact.frequencyDays])));
    const [phone, setPhone] = useState(() => new Map(fresh.map(p => [p.contact.id, p.contact.phoneNumber])));
    // People picked on the phone were already chosen one by one. A file is usually a whole address book.
    const [chosen, setChosen] = useState(() => new Set(source === 'phone' ? fresh.map(p => p.contact.id) : []));
    const [search, setSearch] = useState('');
    const [shown, setShown] = useState(PAGE);
    useHoldUpdates();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const visible = fresh.filter(p => displayName(p.contact).toLowerCase().includes(search.trim().toLowerCase()));
    const allVisibleChosen = visible.length > 0 && visible.every(p => chosen.has(p.contact.id));

    const toggle = (ids: string[], on: boolean) => setChosen(prev => {
        const next = new Set(prev);
        ids.forEach(id => (on ? next.add(id) : next.delete(id)));
        return next;
    });

    const save = async () => {
        setSaving(true);
        setError(null);
        try {
            const picked = fresh.filter(p => chosen.has(p.contact.id)).map(p => {
                const phoneNumber = phone.get(p.contact.id) ?? '';
                return { ...p, contact: { ...p.contact, phoneNumber, frequencyDays: rhythm.get(p.contact.id) ?? 30 } };
            });
            const existing = await db.contacts.toArray();
            // Check again: going back to this screen after saving must not add everyone twice.
            const toAdd = splitDuplicates(picked, existing).fresh.map(p => p.contact);
            if (toAdd.length === 0) {
                setError('Everyone you chose is already in your circle.');
                setSaving(false);
                return;
            }
            await db.contacts.bulkAdd(planFirstCheckIns(toAdd, existing));
            sounds.play('success');
            navigate('/contacts', { replace: true, state: { added: toAdd.map(c => c.id) } });
        } catch (err) {
            console.error(err);
            setError('They weren’t saved. Your phone may be low on storage. Try again.');
            setSaving(false);
        }
    };

    return (
        <>
            <main className="flex-1 px-4 sm:px-6 pb-6 flex flex-col gap-5">
                <div role="group" aria-labelledby="set-everyone">
                    <p id="set-everyone" className="kk-eyebrow mb-2">Set everyone to</p>
                    <div className="flex flex-wrap gap-2">
                        {QUICK_RHYTHMS.map(({ days, label }) => {
                            const active = fresh.every(p => rhythm.get(p.contact.id) === days);
                            return (
                                <button
                                    key={days}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => { setRhythm(new Map(fresh.map(p => [p.contact.id, days]))); sounds.play('pop'); }}
                                    className={clsx('h-11 px-4 rounded-full text-sm font-medium border transition-colors', active ? 'bg-ink text-white border-ink' : 'bg-white text-muted border-hairline')}
                                >
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {fresh.length > SEARCH_FROM && (
                    <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search names" aria-label="Search names" className="w-full h-11 px-4 rounded-full glass-input text-base" />
                )}

                {source === 'file' && visible.length > 0 && (
                    <button type="button" onClick={() => toggle(visible.map(p => p.contact.id), !allVisibleChosen)} className="self-start h-11 text-sm font-medium text-gem-emerald">
                        {allVisibleChosen ? 'Clear selection' : `Select all ${visible.length}`}
                    </button>
                )}

                {visible.length === 0 ? <p className="text-muted text-center py-8">No one matches that.</p> : (
                    <ul className="border border-hairline rounded-2xl divide-y divide-hairline">
                        {visible.slice(0, shown).map(({ contact, phones }) => {
                            const name = displayName(contact);
                            const on = chosen.has(contact.id);
                            return (
                                <li key={contact.id} className="p-3 flex flex-col gap-2">
                                    <div className="flex items-center gap-3">
                                        <label className="flex items-center gap-3 flex-1 min-w-0 min-h-11 cursor-pointer">
                                            <input type="checkbox" checked={on} onChange={e => toggle([contact.id], e.target.checked)} className="size-5 shrink-0 accent-gem-emerald" />
                                            <span className="min-w-0">
                                                <span className={clsx('block font-medium break-words', !on && 'text-muted')}>{name}</span>
                                                {phones.length < 2 && <span className="block text-xs text-muted truncate">{contact.phoneNumber || contact.email || 'No number'}</span>}
                                            </span>
                                        </label>
                                        {on && (
                                            <select
                                                aria-label={`How often to talk to ${name}`}
                                                value={rhythm.get(contact.id)}
                                                onChange={e => { const days = Number(e.target.value); setRhythm(prev => new Map(prev).set(contact.id, days)); }}
                                                className="h-11 max-w-[8.5rem] pl-3 pr-2 rounded-full glass-input text-sm font-medium"
                                            >
                                                {FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                                            </select>
                                        )}
                                    </div>
                                    {on && phones.length > 1 && (
                                        <select
                                            aria-label={`Which number to use for ${name}`}
                                            value={phone.get(contact.id)}
                                            onChange={e => { const chosenPhone = e.target.value; setPhone(prev => new Map(prev).set(contact.id, chosenPhone)); }}
                                            className="h-11 px-3 rounded-full glass-input text-sm"
                                        >
                                            {phones.map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}

                {visible.length > shown && (
                    <button type="button" onClick={() => setShown(n => n + PAGE)} className="kk-btn-ghost w-full h-12 text-sm">
                        Show more ({visible.length - shown} left)
                    </button>
                )}

                {skipped.length > 0 && (
                    <p className="text-sm text-muted">
                        Already in your circle: {skipped.slice(0, 3).map(p => displayName(p.contact)).join(', ')}{skipped.length > 3 && ` and ${skipped.length - 3} more`}.
                    </p>
                )}
            </main>

            <div className="sticky bottom-0 bg-white border-t border-hairline px-4 sm:px-6 py-3">
                {error && <p role="alert" className="text-sm text-gem-ruby mb-2">{error}</p>}
                <button type="button" onClick={save} disabled={chosen.size === 0 || saving} className="kk-btn-primary w-full h-14 text-base disabled:opacity-40">
                    {saving ? `Adding ${people(chosen.size)}…` : chosen.size === 0 ? 'Choose who to add' : `Add ${people(chosen.size)}`}
                </button>
            </div>
        </>
    );
};
