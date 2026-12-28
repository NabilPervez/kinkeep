import React, { useState } from 'react';
import { useLive } from '../db/useLive';
import { db } from '../db/db';
import { useLocation, useNavigate } from 'react-router-dom';
import { ConnectModal } from '../components/ConnectModal';
import type { Contact } from '../types';
import { sounds } from '../utils/sounds';
import Papa from 'papaparse';
import clsx from 'clsx';
import { CATEGORIES, FREQUENCIES } from '../constants';
import { ActionRow } from '../components/ActionRow';
import { AddSheet } from '../components/AddSheet';
import { LoadingPeople } from '../components/LoadingPeople';
import { PageHeader } from '../components/PageHeader';
import { PersonRow } from '../components/PersonRow';
import { Sheet } from '../components/Sheet';
import { rhythm, talked } from '../utils/people';

export const Contacts: React.FC = () => {
    const navigate = useNavigate();
    const addedIds = (useLocation().state as { added?: string[] } | null)?.added ?? [];
    const [search, setSearch] = useState('');
    const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
    const [filterCategory, setFilterCategory] = useState<string>('all');
    const [filterFrequency, setFilterFrequency] = useState<string>('all');

    const saved = useLive(() =>
        db.contacts
            .orderBy('firstName')
            .filter(c => !c.isArchived)
            .toArray()
    );
    const contacts = saved ?? [];

    // Filter logic
    const filteredContacts = contacts.filter(c => {
        const full = `${c.firstName} ${c.lastName}`.toLowerCase();
        const matchesSearch = full.includes(search.toLowerCase());
        // @ts-ignore
        const cats = c.categories || (c.category ? [c.category] : ['other']);
        const matchesCategory = filterCategory === 'all' || cats.includes(filterCategory);
        const matchesFrequency = filterFrequency === 'all' || c.frequencyDays.toString() === filterFrequency;

        return matchesSearch && matchesCategory && matchesFrequency;
    });

    // Valid schedule options
    const frequencyOptions = [
        { val: 'all', label: 'Any rhythm' },
        ...FREQUENCIES.map(f => ({ val: f.value.toString(), label: f.label }))
    ];

    // Valid categories
    const categoryOptions = [
        { val: 'all', label: 'Everyone' },
        ...CATEGORIES.map(c => ({ val: c.id, label: c.label }))
    ];

    const justAdded = search ? [] : contacts.filter(c => addedIds.includes(c.id));

    const everyoneElse = filteredContacts.filter(c => !justAdded.includes(c));

    const handleExportCSV = () => {
        sounds.play('click');
        const csv = Papa.unparse(filteredContacts.map(c => {
            // @ts-ignore
            const cats = c.categories || (c.category ? [c.category] : []);
            return {
                FirstName: c.firstName,
                LastName: c.lastName,
                Phone: c.phoneNumber,
                Categories: cats.join(';'),
                Frequency: c.frequencyDays,
                Birthday: c.birthday
            };
        }));
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'contacts_export.csv';
        link.click();
    };

    const handleExportVCF = () => {
        sounds.play('click');
        let vcardString = '';
        filteredContacts.forEach(c => {
            // @ts-ignore
            const cats = c.categories || (c.category ? [c.category] : []);
            vcardString += `BEGIN:VCARD\nVERSION:3.0\nFN:${c.firstName} ${c.lastName}\nN:${c.lastName};${c.firstName};;;\nTEL;TYPE=CELL:${c.phoneNumber}\nCATEGORIES:${cats.join(',')}\nEND:VCARD\n`;
        });
        const blob = new Blob([vcardString], { type: 'text/vcard;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'contacts_export.vcf';
        link.click();
    };

    const [more, setMore] = useState(false);
    const [adding, setAdding] = useState(false);

    const pinned = search ? [] : filteredContacts.filter(c => c.pinned);
    const togglePin = (c: Contact) => { db.contacts.update(c.id, { pinned: !c.pinned }); sounds.play('pop'); };
    const selectCls = 'h-11 px-4 flex-1 min-w-0 rounded-full glass-input text-sm font-medium';

    const renderRow = (contact: Contact) => (
        <PersonRow key={contact.id} contact={contact} detail={`${rhythm(contact)} · ${talked(contact)}`} onOpen={() => { sounds.play('click'); setSelectedContactId(contact.id); }}>
            <button type="button" onClick={() => togglePin(contact)} aria-pressed={Boolean(contact.pinned)} className="size-11 -mr-2.5 flex items-center justify-center rounded-full" aria-label={`Favourite ${contact.firstName}`}>
                <span className={clsx('material-symbols-outlined text-[22px]', contact.pinned ? 'text-gem-topaz' : 'text-faint')} style={{ fontVariationSettings: contact.pinned ? "'FILL' 1" : undefined }} aria-hidden>star</span>
            </button>
        </PersonRow>
    );

    return (
        <div className="flex-1 flex flex-col min-w-0 relative">
            <PageHeader title="People." rest={saved && contacts.length > 0 ? `${contacts.length} in your circle.` : undefined}>
                <button type="button" onClick={() => setMore(true)} className="kk-icon-btn" aria-label="More">
                    <span className="material-symbols-outlined" aria-hidden>more_horiz</span>
                </button>
            </PageHeader>

            {contacts.length > 0 && (
                <div className="sticky top-0 z-30 bg-white px-5 pb-3 flex flex-col gap-2">
                    <input type="search" placeholder="Search people" aria-label="Search people" className="w-full h-12 px-5 rounded-full glass-input text-base" value={search} onChange={e => setSearch(e.target.value)} />
                    <div className="flex gap-2">
                        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className={selectCls} aria-label="Category">
                            {categoryOptions.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
                        </select>
                        <select value={filterFrequency} onChange={e => setFilterFrequency(e.target.value)} className={selectCls} aria-label="How often you talk">
                            {frequencyOptions.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
                        </select>
                    </div>
                </div>
            )}

            <main className="px-5 pt-3 pb-28">
                {!saved ? <LoadingPeople /> : filteredContacts.length === 0 ? (
                    <p className="text-muted">{contacts.length === 0 ? 'No one here yet. Tap Add people to choose a few.' : 'No one matches that.'}</p>
                ) : (
                    <div className="flex flex-col gap-8">
                        {justAdded.length > 0 && (
                            <section>
                                <div role="status" className="mb-3">
                                    <h2 className="text-base font-semibold text-gem-emerald">{justAdded.length} {justAdded.length === 1 ? 'person' : 'people'} added</h2>
                                    <p className="text-sm text-muted">{justAdded.length === 1 ? 'Today will tell you when to reach out.' : 'They’ll come up on Today a couple at a time.'}</p>
                                </div>
                                <ul className="kk-list">{justAdded.map(renderRow)}</ul>
                            </section>
                        )}
                        {pinned.length > 0 && (
                            <section>
                                <h2 className="kk-heading">Favourites</h2>
                                <ul className="kk-list">{pinned.map(renderRow)}</ul>
                            </section>
                        )}
                        {everyoneElse.length > 0 && (
                            <section>
                                {(justAdded.length > 0 || pinned.length > 0) && <h2 className="kk-heading">Everyone, A to Z</h2>}
                                <ul className="kk-list">{everyoneElse.map(renderRow)}</ul>
                            </section>
                        )}
                    </div>
                )}
            </main>

            <button type="button" onClick={() => { sounds.play('click'); setAdding(true); }} className="kk-fab kk-hide-typing fixed right-5 md:right-8 z-40 kk-btn-primary h-14 px-6">
                <span className="material-symbols-outlined" aria-hidden>person_add</span>
                Add people
            </button>
            {adding && <AddSheet onClose={() => setAdding(false)} />}

            {more && (
                <Sheet title="Your people" onClose={() => setMore(false)}>
                    <div className="kk-list">
                        <ActionRow icon="calendar_month" title="Set a rhythm for everyone" sub="Goes through your people one at a time" onClick={() => navigate('/planning')} />
                        <ActionRow icon="table" title="Save as a spreadsheet" sub="CSV file" onClick={() => { handleExportCSV(); setMore(false); }} disabled={contacts.length === 0} />
                        <ActionRow icon="contact_page" title="Save as a contacts file" sub="VCF file, opens in your phone’s contacts" onClick={() => { handleExportVCF(); setMore(false); }} disabled={contacts.length === 0} />
                    </div>
                </Sheet>
            )}

            {selectedContactId && <ConnectModal contactId={selectedContactId} onClose={() => setSelectedContactId(null)} />}
        </div>
    );
};
