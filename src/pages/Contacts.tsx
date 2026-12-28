import React, { useState } from 'react';
import { useLive } from '../db/useLive';
import { db } from '../db/db';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ConnectModal } from '../components/ConnectModal'; // Re-use this for quick access
import type { Contact } from '../types';
import { sounds } from '../utils/sounds';
import Papa from 'papaparse';
import clsx from 'clsx';
import { CATEGORIES, FREQUENCIES, DAYS_OF_WEEK } from '../constants';
import { Avatar } from '../components/Avatar';
import { AddSheet } from '../components/AddSheet';
import { LoadingPeople } from '../components/LoadingPeople';
import { lastTalkedLabel } from '../utils/dateUtils';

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
        { val: 'all', label: 'All Schedules' },
        ...FREQUENCIES.map(f => ({ val: f.value.toString(), label: f.label }))
    ];

    // Valid categories
    const categoryOptions = [
        { val: 'all', label: 'All Categories' },
        ...CATEGORIES.map(c => ({ val: c.id, label: c.label }))
    ];

    const justAdded = search ? [] : contacts.filter(c => addedIds.includes(c.id));

    // Group by First Letter
    const groupedContacts: { [key: string]: Contact[] } = {};
    filteredContacts.filter(c => !justAdded.includes(c)).forEach(c => {
        const letter = (c.firstName[0] || '?').toUpperCase();
        if (!groupedContacts[letter]) groupedContacts[letter] = [];
        groupedContacts[letter].push(c);
    });

    const sortedLetters = Object.keys(groupedContacts).sort();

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

    const [showExportMenu, setShowExportMenu] = useState(false);
    const [adding, setAdding] = useState(false);

    // Helpers for display
    const getFrequencyLabel = (days: number) => {
        const freq = FREQUENCIES.find(f => f.value === days);
        return {
            label: freq?.label ?? 'Unknown',
            color: freq?.colorClass ?? 'bg-raised text-muted'
        };
    };

    const getDayLabel = (day?: number) => {
        if (day === undefined) return null;
        const dayObj = DAYS_OF_WEEK.find(d => d.value === day);
        return {
            label: dayObj?.label ?? '?',
            color: dayObj?.colorClass ?? 'bg-raised text-muted'
        };
    };

    const getCategoryStyle = (catId?: string) => {
        const cat = CATEGORIES.find(c => c.id === catId);
        return cat?.colorClass ?? 'bg-raised text-muted';
    };


    const handleExport = (type: 'csv' | 'vcf') => {
        if (type === 'csv') handleExportCSV();
        else handleExportVCF();
        setShowExportMenu(false);
    };

    const pinned = filteredContacts.filter(c => c.pinned);
    const togglePin = (c: Contact) => { db.contacts.update(c.id, { pinned: !c.pinned }); sounds.play('pop'); };
    const selectCls = "px-3 py-2 rounded-full glass-input text-sm font-medium text-muted outline-none shrink-0";

    const renderRow = (contact: Contact) => {
        const freq = getFrequencyLabel(contact.frequencyDays);
        const dayInfo = getDayLabel(contact.preferredDayOfWeek);
        const displayCats: string[] = contact.categories || (contact.category ? [contact.category] : []);
        return (
            <li key={contact.id} className="flex items-center gap-2 p-3 hover:bg-raised transition-colors">
                <button className="flex items-center gap-3 flex-1 min-w-0 text-left" onClick={() => { sounds.play('click'); setSelectedContactId(contact.id); }}>
                    <Avatar contact={contact} size={44} />
                    <div className="flex flex-col min-w-0 gap-1">
                        <span className="font-medium truncate">{contact.firstName} {contact.lastName}</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                            {displayCats.slice(0, 2).map(catId => (
                                <span key={catId} className={clsx("kk-chip", getCategoryStyle(catId))}>{CATEGORIES.find(c => c.id === catId)?.label || 'Other'}</span>
                            ))}
                            {displayCats.length > 2 && <span className="kk-chip bg-raised text-muted">+{displayCats.length - 2}</span>}
                            <span className={clsx("kk-chip", freq.color)}>{freq.label}</span>
                            {dayInfo && <span className={clsx("kk-chip", dayInfo.color)}>{dayInfo.label}</span>}
                        </div>
                        <span className="text-xs text-faint">{lastTalkedLabel(contact)}</span>
                    </div>
                </button>
                <button onClick={() => togglePin(contact)} className="size-9 flex items-center justify-center rounded-full hover:bg-white" aria-label={contact.pinned ? 'Unpin' : 'Pin to favourites'}>
                    <span className={clsx("material-symbols-outlined text-[20px]", contact.pinned ? "text-gem-topaz" : "text-faint")} style={{ fontVariationSettings: contact.pinned ? "'FILL' 1" : undefined }}>star</span>
                </button>
                {contact.isSystem ? (
                    <span className="size-9 flex items-center justify-center text-faint" title="System contact"><span className="material-symbols-outlined text-[18px]">lock</span></span>
                ) : (
                    <button onClick={() => { sounds.play('click'); navigate(`/add-contact/${contact.id}`); }} className="size-9 flex items-center justify-center rounded-full text-faint hover:text-ink hover:bg-white" aria-label="Edit">
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                )}
            </li>
        );
    };

    return (
        <div className="flex-1 flex flex-col min-w-0 relative">
            <header className="px-4 sm:px-6 pt-10 pb-3">
                <div className="flex items-end justify-between gap-3">
                    <div>
                        <p className="kk-eyebrow">{saved ? `${contacts.length} ${contacts.length === 1 ? 'person' : 'people'}` : 'Loading…'}</p>
                        <h1 className="text-3xl font-semibold mt-1">Your circle.</h1>
                    </div>
                    <div className="flex gap-2 relative">
                        <div className="relative">
                            <button onClick={() => setShowExportMenu(!showExportMenu)} className="kk-icon-btn" aria-label="Export">
                                <span className="material-symbols-outlined text-[20px]">download</span>
                            </button>
                            {showExportMenu && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
                                    <div className="absolute top-full right-0 mt-2 w-36 bg-white border border-hairline rounded-2xl shadow-lift overflow-hidden z-50">
                                        <button onClick={() => handleExport('csv')} className="kk-row px-4 py-3 text-sm font-medium hover:bg-raised"><span className="material-symbols-outlined text-[18px]">csv</span> CSV</button>
                                        <button onClick={() => handleExport('vcf')} className="kk-row px-4 py-3 text-sm font-medium hover:bg-raised border-t border-hairline"><span className="material-symbols-outlined text-[18px]">contact_page</span> VCF</button>
                                    </div>
                                </>
                            )}
                        </div>
                        <Link to="/planning" className="kk-icon-btn" aria-label="Outreach planner"><span className="material-symbols-outlined text-[20px]">calendar_month</span></Link>
                        <Link to="/import" className="kk-icon-btn" aria-label="Import"><span className="material-symbols-outlined text-[20px]">upload_file</span></Link>
                    </div>
                </div>
            </header>

            <div className="sticky top-0 z-30 glass-panel border-b border-hairline px-4 sm:px-6 py-3 space-y-2">
                <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-faint text-[20px]">search</span>
                    <input type="search" placeholder="Search people" className="w-full pl-11 pr-4 py-2.5 rounded-full glass-input text-base" value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                    <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className={selectCls} aria-label="Category">
                        {categoryOptions.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
                    </select>
                    <select value={filterFrequency} onChange={e => setFilterFrequency(e.target.value)} className={selectCls} aria-label="Schedule">
                        {frequencyOptions.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
                    </select>
                </div>
            </div>

            <main className="pb-36 px-4 sm:px-6 pt-4">
                {!saved ? <LoadingPeople /> : filteredContacts.length === 0 ? (
                    <div className="text-center py-16">
                        <span className="material-symbols-outlined text-[40px] text-faint">person_search</span>
                        <p className="text-muted mt-2">{contacts.length === 0 ? 'No one here yet. Tap Add to start your circle.' : 'No one matches that.'}</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {justAdded.length > 0 && (
                            <section>
                                <div role="status" className="rounded-2xl bg-gem-emerald-soft px-4 py-3 mb-2">
                                    <p className="font-medium">{justAdded.length} {justAdded.length === 1 ? 'person' : 'people'} added</p>
                                    <p className="text-sm text-muted">{justAdded.length === 1 ? 'Today will tell you when to reach out.' : 'They’ll come up on Today a couple at a time.'}</p>
                                </div>
                                <ul className="border border-hairline rounded-2xl overflow-hidden divide-y divide-hairline">{justAdded.map(renderRow)}</ul>
                            </section>
                        )}
                        {pinned.length > 0 && !search && (
                            <section>
                                <h3 className="kk-eyebrow mb-2 text-gem-topaz">Favourites</h3>
                                <ul className="border border-hairline rounded-2xl overflow-hidden divide-y divide-hairline">{pinned.map(renderRow)}</ul>
                            </section>
                        )}
                        {sortedLetters.map(letter => (
                            <section key={letter}>
                                <h3 className="kk-eyebrow mb-2">{letter}</h3>
                                <ul className="border border-hairline rounded-2xl overflow-hidden divide-y divide-hairline">{groupedContacts[letter].map(renderRow)}</ul>
                            </section>
                        ))}
                    </div>
                )}
            </main>

            <button
                type="button"
                onClick={() => { sounds.play('click'); setAdding(true); }}
                className="kk-fab fixed right-5 md:right-8 z-40 kk-btn-primary h-14 px-5 shadow-lift"
            >
                <span className="material-symbols-outlined text-[24px]">person_add</span>
                <span className="text-sm">Add</span>
            </button>
            {adding && <AddSheet onClose={() => setAdding(false)} />}

            {selectedContactId && <ConnectModal contactId={selectedContactId} onClose={() => setSelectedContactId(null)} />}
        </div>
    );
};
