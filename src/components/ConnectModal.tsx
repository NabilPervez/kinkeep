import React, { useEffect, useMemo, useState } from 'react';
import { useLive } from '../db/useLive';
import { useHoldUpdates } from '../utils/updates';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import clsx from 'clsx';
import { format } from 'date-fns';
import { getDaysUntilBirthday } from '../utils/sorting';
import { TEMPLATE_CATEGORIES, SNOOZE_OPTIONS } from '../constants';
import { categoryNames, talked } from '../utils/people';
import { logInteraction, CHANNEL_LABEL } from '../utils/interactions';
import { cleanNumber, getHomeCountry, guessCountry, needsCountry, setHomeCountry, toInternationalDigits, type CountryCode } from '../utils/phone';
import { ActionRow } from './ActionRow';
import { Avatar } from './Avatar';
import { CountrySelect } from './CountrySelect';
import { MessageIdeas } from './MessageIdeas';
import { Sheet } from './Sheet';
import { lastNote, type Idea } from '../utils/messageIdeas';
import { sounds } from '../utils/sounds';
import type { Interaction } from '../types';

interface ConnectModalProps {
    contactId: string | null;
    onClose: () => void;
}

export const ConnectModal: React.FC<ConnectModalProps> = ({ contactId, onClose }) => {
    const navigate = useNavigate();
    const contactRaw = useLive(() => (contactId ? db.contacts.get(contactId) : undefined), [contactId]);
    const isBirthdayUpcoming = contactRaw ? getDaysUntilBirthday(contactRaw.birthday) <= 7 : false;
    const contact = contactRaw ? { ...contactRaw, isBirthdayUpcoming } : undefined;
    const templates = useLive(() => db.templates.toArray()) || [];

    // Same ordering as before: birthday first when due, then matching categories.
    const sortedTemplates = useMemo(() => [...templates].sort((a, b) => {
        if (!contact) return 0;
        const contactCats = contact.categories || (contact.category ? [contact.category] : []);
        if (contact.isBirthdayUpcoming) {
            if (a.category === 'birthday' && b.category !== 'birthday') return -1;
            if (a.category !== 'birthday' && b.category === 'birthday') return 1;
        } else {
            if (a.category === 'birthday' && b.category !== 'birthday') return 1;
            if (a.category !== 'birthday' && b.category === 'birthday') return -1;
        }
        const am = contactCats.includes(a.category), bm = contactCats.includes(b.category);
        if (am && !bm) return -1;
        if (!am && bm) return 1;
        return 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [templates, contact?.id, contact?.isBirthdayUpcoming]);

    const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
    const [message, setMessage] = useState('');
    const [note, setNote] = useState('');
    const [lineId, setLineId] = useState<string>();       // the idea this message started from
    const [edited, setEdited] = useState(false);
    const [replaced, setReplaced] = useState<{ message: string; lineId?: string } | null>(null);
    const [templateFilter, setTemplateFilter] = useState<string>('all');
    const [sheet, setSheet] = useState<null | 'more' | 'email' | 'snooze' | 'country'>(null);
    const [country, setCountry] = useState<CountryCode | undefined>(() => getHomeCountry() ?? guessCountry(navigator.language));
    const [pendingApp, setPendingApp] = useState<'whatsapp' | 'telegram'>('whatsapp');
    const [toast, setToast] = useState<string | null>(null);
    useHoldUpdates();

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(t);
    }, [toast]);

    // Escape closes an open sheet first, then this screen.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    if (!contactId || !contact) return null;

    const personalise = (t: string) => t.split('{NAME}').join(contact.firstName);
    const filteredTemplates = sortedTemplates.filter(t => templateFilter === 'all' || t.category === templateFilter);
    const usedCats = ['all', ...Array.from(new Set(templates.map(t => t.category)))];
    const phone = cleanNumber(contact.phoneNumber || '');
    const hasPhone = phone.length > 0;
    const history = contact.interactions || [];
    const remembered = lastNote(contact);

    // Fills the message box. If that replaces something you wrote yourself, offer it back.
    const fill = (text: string, from: { lineId?: string; templateId?: string }) => {
        setReplaced(edited && message.trim() ? { message, lineId } : null);
        setMessage(text);
        setLineId(from.lineId);
        setSelectedTemplateId(from.templateId ?? null);
        setEdited(false);
        sounds.play('pop');
    };
    const pickTemplate = (id: string, text: string) => fill(personalise(text), { templateId: id });
    const pickIdea = (idea: Idea) => fill(idea.text, { lineId: idea.id });
    const undoFill = () => {
        if (!replaced) return;
        setMessage(replaced.message);
        setLineId(replaced.lineId);
        setSelectedTemplateId(null);
        setEdited(true);
        setReplaced(null);
    };

    const finish = async (channel: Interaction['channel'], uri?: string) => {
        const sentText = channel !== 'call' && channel !== 'manual';
        await logInteraction(contact.id, channel, note, sentText ? { message, lineId } : undefined);
        sounds.play('success');
        if (uri) window.location.assign(uri);
        onClose();
    };

    const handleSendVia = (app: 'sms' | 'whatsapp' | 'telegram' | 'email' | 'call', provider: 'default' | 'gmail' | 'yahoo' = 'default') => {
        const text = message;
        let uri = '';
        let digits: string | null = null;
        if (app === 'whatsapp' || app === 'telegram') {
            // Both need the full international number. Ask once which country local numbers belong to.
            const home = getHomeCountry();
            if (needsCountry(contact.phoneNumber) && !home) {
                setPendingApp(app);
                setSheet('country');
                return;
            }
            digits = toInternationalDigits(contact.phoneNumber, home);
            if (!digits) {
                setSheet(null);
                setToast('That number looks incomplete. Tap the pencil to fix it.');
                return;
            }
        }
        switch (app) {
            case 'whatsapp':
                uri = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
                break;
            case 'telegram':
                navigator.clipboard?.writeText(text);
                uri = `https://t.me/+${digits}`;
                alert('Message copied. Paste it in Telegram (it can’t pre-fill).');
                break;
            case 'email': {
                const subject = 'Catching up';
                const to = encodeURIComponent(contact.email || '');
                if (provider === 'gmail') uri = `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
                else if (provider === 'yahoo') uri = `https://compose.mail.yahoo.com/?to=${to}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
                else uri = `mailto:${contact.email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
                break;
            }
            case 'call':
                uri = `tel:${phone}`;
                break;
            case 'sms':
            default:
                uri = `sms:${phone}?body=${encodeURIComponent(text)}`;
        }
        finish(app, uri);
    };

    const handleCopy = async () => {
        try { await navigator.clipboard.writeText(message); setToast('Message copied'); } catch { setToast('Couldn’t copy'); }
    };

    const handleShare = async () => {
        if (navigator.share) {
            try { await navigator.share({ text: message }); await finish('copy'); } catch { /* cancelled */ }
        } else handleCopy();
    };

    const handleSnooze = (days: number) => {
        db.contacts.update(contact.id, { snoozedUntil: Date.now() + days * 86400000 });
        onClose();
    };

    const labelOf = (cat: string) => TEMPLATE_CATEGORIES.find(c => c.id === cat)?.label ?? 'Other';
    const snoozed = Boolean(contact.snoozedUntil && contact.snoozedUntil > Date.now());
    // The app you used last with them gets the solid button. The buttons never move.
    const usual = history.find(h => h.channel === 'sms' || h.channel === 'whatsapp')?.channel ?? 'sms';
    const sendCls = (app: 'sms' | 'whatsapp') => clsx(app === usual ? 'kk-btn-primary' : 'kk-btn-ghost', 'h-12 min-w-0 text-base');

    return (
        <div className="kk-screen fixed inset-0 z-[1000] flex flex-col bg-white" role="dialog" aria-modal="true" aria-label={`Message ${contact.firstName}`}>
            <div className="shrink-0 border-b border-hairline">
                <div className="max-w-xl mx-auto flex items-center gap-3 pl-2 pr-3 py-3">
                    <button type="button" onClick={onClose} className="size-11 shrink-0 flex items-center justify-center rounded-full hover:bg-raised" aria-label="Close">
                        <span className="material-symbols-outlined" aria-hidden>arrow_back</span>
                    </button>
                    <Avatar contact={contact} size={44} />
                    <div className="flex-1 min-w-0">
                        <h1 className="text-lg font-semibold truncate">{contact.firstName} {contact.lastName}</h1>
                        <p className="text-sm text-muted truncate">
                            {[isBirthdayUpcoming && 'Birthday soon', snoozed && 'Snoozed', categoryNames(contact), talked(contact)].filter(Boolean).join(' · ')}
                        </p>
                    </div>
                    {!contact.isSystem && (
                        <button type="button" onClick={() => { onClose(); navigate(`/add-contact/${contact.id}`); }} className="size-11 shrink-0 flex items-center justify-center rounded-full hover:bg-raised" aria-label={`Edit ${contact.firstName}`}>
                            <span className="material-symbols-outlined text-[22px]" aria-hidden>edit</span>
                        </button>
                    )}
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
                <div className="max-w-xl mx-auto px-5 py-5 flex flex-col gap-8">
                    <section>
                        {(contact.notes || remembered) && (
                            <div className="mb-4 text-muted break-words">
                                {remembered && <p>Last time: <span className="text-ink">{remembered.text}</span></p>}
                                {contact.notes && <p>{contact.notes}</p>}
                            </div>
                        )}
                        <textarea
                            id="kk-msg"
                            aria-label="Your message"
                            value={message}
                            onChange={e => {
                                setMessage(e.target.value);
                                setSelectedTemplateId(null);
                                setEdited(true);
                                if (!e.target.value.trim()) setLineId(undefined);
                            }}
                            placeholder={contact.isSystem ? 'Write your message' : `Write to ${contact.firstName}, or tap an idea below`}
                            rows={4}
                            className="kk-textarea"
                        />
                        {replaced && <button type="button" onClick={undoFill} className="h-11 text-sm font-medium text-gem-emerald">Bring back what I wrote</button>}
                    </section>

                    {!contact.isSystem && <MessageIdeas contact={contact} pickedId={lineId} onPick={pickIdea} />}

                    {templates.length > 0 && (
                        <section>
                            <h2 className="kk-heading">Your messages</h2>
                            {usedCats.length > 2 && (
                                <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 mb-3" role="group" aria-label="Show messages for">
                                    {usedCats.map(cat => (
                                        <button key={cat} type="button" aria-pressed={templateFilter === cat} onClick={() => setTemplateFilter(cat)} className="kk-choice">{cat === 'all' ? 'All' : labelOf(cat)}</button>
                                    ))}
                                </div>
                            )}
                            <ul className="kk-list">
                                {filteredTemplates.map(t => {
                                    const active = selectedTemplateId === t.id;
                                    return (
                                        <li key={t.id}>
                                            <button type="button" aria-pressed={active} onClick={() => pickTemplate(t.id, t.text)} className="kk-row py-4">
                                                <span className={clsx('flex-1 min-w-0 break-words', active && 'text-gem-emerald font-medium')}>{personalise(t.text)}</span>
                                                {active && <span className="material-symbols-outlined text-gem-emerald" aria-hidden>check</span>}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    )}

                    <section>
                        <label htmlFor="kk-note" className="kk-heading block">Note for next time</label>
                        <input id="kk-note" value={note} onChange={e => setNote(e.target.value)} placeholder="New job, a trip, the kids" className="kk-field" />
                        <p className="text-sm text-muted mt-2">Saved when you send or mark as done.</p>
                    </section>

                    {history.length > 0 && (
                        <section>
                            <h2 className="kk-heading">History</h2>
                            <ul className="kk-list">
                                {history.slice(0, 5).map((h, i) => (
                                    <li key={i} className="py-3">
                                        <div className="flex justify-between gap-2">
                                            <span className="font-medium">{CHANNEL_LABEL[h.channel]}</span>
                                            <span className="text-muted text-sm">{format(h.date, 'MMM d')}</span>
                                        </div>
                                        {h.message && <p className="text-sm text-muted mt-0.5 line-clamp-2 break-words">{h.message}</p>}
                                        {h.note && <p className="text-sm text-muted mt-0.5 break-words">Note: {h.note}</p>}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </div>

            <div className="shrink-0 bg-white border-t border-hairline pb-safe">
                <div className="max-w-xl mx-auto px-5 py-3">
                    {hasPhone ? (
                        <div className="grid grid-cols-[1fr_1fr_3rem] gap-2">
                            <button type="button" onClick={() => handleSendVia('sms')} className={sendCls('sms')}>Text</button>
                            <button type="button" onClick={() => handleSendVia('whatsapp')} className={sendCls('whatsapp')}>WhatsApp</button>
                            <button type="button" onClick={() => handleSendVia('call')} className="kk-icon-btn !size-12" aria-label={`Call ${contact.firstName}`}>
                                <span className="material-symbols-outlined" aria-hidden>call</span>
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-2">
                            <button type="button" onClick={() => setSheet('email')} className="kk-btn-primary h-12">Email</button>
                            <button type="button" onClick={handleShare} disabled={!message} className="kk-btn-ghost h-12 disabled:opacity-40">Share</button>
                        </div>
                    )}
                    <div className="kk-hide-typing grid grid-cols-3 mt-1 -mb-1 text-sm font-medium">
                        <button type="button" onClick={() => finish('manual')} className="h-11 text-gem-emerald">Mark as done</button>
                        <button type="button" onClick={() => setSheet('snooze')} className="h-11 text-muted">Snooze</button>
                        <button type="button" onClick={() => setSheet('more')} className="h-11 text-muted">More ways</button>
                    </div>
                </div>
            </div>

            {sheet && (
                <Sheet
                    key={sheet}
                    title={{ more: 'More ways to send', email: 'Send an email', snooze: 'Remind me again in', country: 'Your home country' }[sheet]}
                    onClose={() => setSheet(null)}
                >
                    {sheet === 'more' ? (
                        <div className="kk-list">
                            <ActionRow icon="mail" title="Email" onClick={() => setSheet('email')} />
                            {hasPhone && <ActionRow icon="send" title="Telegram" sub="Copies your message for you to paste" onClick={() => handleSendVia('telegram')} />}
                            <ActionRow icon="ios_share" title="Another app" sub={message ? undefined : 'Write a message first'} disabled={!message} onClick={() => { setSheet(null); handleShare(); }} />
                            <ActionRow icon="content_copy" title="Copy message" sub={message ? undefined : 'Write a message first'} disabled={!message} onClick={() => { setSheet(null); handleCopy(); }} />
                        </div>
                    ) : sheet === 'email' ? (
                        <div className="kk-list">
                            {([['default', 'My mail app'], ['gmail', 'Gmail in the browser'], ['yahoo', 'Yahoo Mail in the browser']] as const).map(([provider, label]) => (
                                <ActionRow key={provider} icon="mail" title={label} onClick={() => handleSendVia('email', provider)} />
                            ))}
                        </div>
                    ) : sheet === 'country' ? (
                        <div className="flex flex-col gap-4">
                            <p className="text-muted">{contact.firstName}’s number has no country code, and {pendingApp === 'whatsapp' ? 'WhatsApp' : 'Telegram'} needs one. We’ll only ask once.</p>
                            <CountrySelect value={country} onChange={setCountry} />
                            <button
                                type="button"
                                disabled={!country}
                                onClick={() => { if (country) { setHomeCountry(country); handleSendVia(pendingApp); } }}
                                className="kk-btn-primary h-12 disabled:opacity-40"
                            >Continue</button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-3 gap-2">
                            {SNOOZE_OPTIONS.map(o => (
                                <button key={o.days} type="button" onClick={() => handleSnooze(o.days)} className="kk-btn-ghost h-12 text-sm">{o.days === 1 ? '1 day' : o.label}</button>
                            ))}
                        </div>
                    )}
                </Sheet>
            )}

            {toast && (
                <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[1100] bg-ink text-white text-sm rounded-full px-4 py-2" role="status">{toast}</div>
            )}
        </div>
    );
};
