import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { sortContacts, getDaysUntilBirthday } from '../utils/sorting';
import clsx from 'clsx';
import { ConnectModal } from '../components/ConnectModal';
import { Onboarding } from '../components/Onboarding';
import { Avatar } from '../components/Avatar';
import { getNextDueDate } from '../utils/dateUtils';
import { sounds } from '../utils/sounds';
import { format, differenceInCalendarDays, isToday, isTomorrow, formatDistanceToNowStrict, startOfWeek } from 'date-fns';
import type { Contact } from '../types';
import { CATEGORIES } from '../constants';

// Contacts store categories[] (DB v4); `category` is the pre-v4 field.
const catsOf = (c: Contact): string[] => c.categories?.length ? c.categories : (c.category ? [c.category] : ['other']);

export const Dashboard: React.FC = () => {
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
    const [hasSeenOnboarding, setHasSeenOnboarding] = useState(() => localStorage.getItem('kinKeep_onboarding_done') === 'true');

    const contacts = useLiveQuery(() => db.contacts.toArray()) || [];

    // Fix (Nabil, 2026-11-05): filter read the deprecated `category` field, so chips matched nothing after the v4 migration.
    const filteredByCat = contacts.filter(c => !c.isArchived && (categoryFilter === 'all' || catsOf(c).includes(categoryFilter)));
    const sortedContacts = sortContacts(filteredByCat);

    const showOnboarding = contacts.length === 0 && !hasSeenOnboarding;

    const handleOnboardingComplete = () => {
        sounds.play('success');
        localStorage.setItem('kinKeep_onboarding_done', 'true');
        setHasSeenOnboarding(true);
    };

    const now = Date.now();

    const contactedToday = sortedContacts.filter(c => isToday(c.lastContacted));
    const snoozedContacts = sortedContacts.filter(c => c.snoozedUntil && c.snoozedUntil > now && !contactedToday.includes(c));
    const criticalContacts = sortedContacts.filter(c => {
        const due = getNextDueDate(c);
        const isDueForToday = due < now || isToday(due);
        return (c.isBirthdayUpcoming || isDueForToday) && !contactedToday.includes(c) && !snoozedContacts.includes(c);
    });
    const upcomingContacts = sortedContacts.filter(c => !criticalContacts.includes(c) && !snoozedContacts.includes(c));

    // Weekly pulse
    const weekStart = startOfWeek(now).getTime();
    // Counts logged touchpoints only, so imports (which stamp lastContacted) don't inflate it.
    const reachedThisWeek = contacts.filter(c => !c.isSystem && c.interactions?.some(i => i.date >= weekStart)).length;
    const birthdaysSoon = contacts.filter(c => getDaysUntilBirthday(c.birthday) <= 14).length;

    const hasData = contacts.length > 0;

    const formatStatus = (c: Contact) => {
        if (c.isBirthdayUpcoming) {
            const days = getDaysUntilBirthday(c.birthday);
            return days === 0 ? 'Birthday today' : `Birthday in ${days} days`;
        }
        const due = getNextDueDate(c);
        const diff = differenceInCalendarDays(due, now);
        if (diff === -1) return 'Missed yesterday';
        if (diff < 0) return `${Math.abs(diff)} days overdue`;
        if (isToday(due)) return 'Today';
        if (isTomorrow(due)) return 'Tomorrow';
        if (diff < 7) return format(due, 'EEEE');
        return format(due, 'MMM d');
    };

    const lastTalked = (c: Contact) =>
        isToday(c.lastContacted) ? 'Talked today' : `Last talked ${formatDistanceToNowStrict(c.lastContacted)} ago`;

    const open = (id: string) => { setSelectedContactId(id); sounds.play('click'); };

    const focusContact = criticalContacts[0];
    const feedContacts = [...criticalContacts, ...upcomingContacts].filter(c => c.id !== focusContact?.id);
    const groupedFeed = feedContacts.reduce((acc, contact) => {
        const status = formatStatus(contact);
        (acc[status] ||= []).push(contact);
        return acc;
    }, {} as Record<string, Contact[]>);

    const categoryOptions = [{ id: 'all', label: 'All' }, ...CATEGORIES];
    const greeting = (() => { const h = new Date().getHours(); return h < 12 ? 'Good morning.' : h < 18 ? 'Good afternoon.' : 'Good evening.'; })();

    return (
        <div className="flex-1 flex flex-col min-w-0">
            <header className="px-4 sm:px-6 pt-10 pb-4">
                <p className="kk-eyebrow">{format(now, 'EEEE, MMMM d')}</p>
                <h1 className="text-3xl font-semibold mt-1">
                    {greeting} <span className="text-faint">{criticalContacts.length ? `${criticalContacts.length} ${criticalContacts.length === 1 ? 'person' : 'people'} to reach.` : 'You’re all caught up.'}</span>
                </h1>

                {hasData && (
                    <div className="grid grid-cols-3 mt-6 border border-hairline rounded-2xl overflow-hidden divide-x divide-hairline">
                        {[
                            { n: criticalContacts.length, l: 'Due now', c: 'text-gem-ruby' },
                            { n: reachedThisWeek, l: 'Reached this week', c: 'text-gem-emerald' },
                            { n: birthdaysSoon, l: 'Birthdays soon', c: 'text-gem-amethyst' },
                        ].map(s => (
                            <div key={s.l} className="p-3 min-w-0">
                                <div className={clsx("text-2xl font-semibold", s.c)}>{s.n}</div>
                                <div className="text-xs text-muted leading-tight">{s.l}</div>
                            </div>
                        ))}
                    </div>
                )}
            </header>

            <div className="sticky top-0 z-30 glass-panel border-b border-hairline px-4 sm:px-6 py-2">
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                    {categoryOptions.map(c => {
                        const active = categoryFilter === c.id;
                        const style = 'colorClass' in c ? (c as { colorClass: string }).colorClass : 'bg-ink text-white border border-ink';
                        return (
                            <button
                                key={c.id}
                                onClick={() => { setCategoryFilter(c.id); sounds.play('pop'); }}
                                aria-pressed={active}
                                className={clsx("kk-chip px-3 py-1.5 text-sm shrink-0 transition-colors", active ? style : "bg-white text-muted border border-hairline hover:text-ink")}
                            >
                                {c.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <main className="px-4 sm:px-6 pt-6 pb-32 flex flex-col gap-8">
                {!hasData ? (
                    <div className="mt-10 text-center">
                        <span className="material-symbols-outlined text-[48px] text-gem-emerald">diversity_1</span>
                        <h2 className="text-xl font-semibold mt-3">Start your circle.</h2>
                        <p className="text-muted mt-1 max-w-[34ch] mx-auto">Add the people you want to stay close to. We'll remind you when it's time.</p>
                        <div className="flex gap-2 justify-center mt-6">
                            <Link to="/add-contact" className="kk-btn-primary px-5 py-3">Add a person</Link>
                            <Link to="/import" className="kk-btn-ghost px-5 py-3">Import</Link>
                        </div>
                    </div>
                ) : (
                    <>
                        {focusContact ? (
                            <section className="kk-rise rounded-3xl overflow-hidden border border-hairline">
                                <div className="p-6 text-white" style={{ background: 'linear-gradient(135deg,#0B6647 0%,#1F4FB8 70%,#6B3FA0 100%)' }}>
                                    <div className="flex items-center justify-between">
                                        <span className="kk-chip bg-white/15 text-white">
                                            <span className="material-symbols-outlined text-[16px]">{focusContact.isBirthdayUpcoming ? 'cake' : 'auto_awesome'}</span>
                                            Up next
                                        </span>
                                        <span className="text-sm text-white/80">{formatStatus(focusContact)}</span>
                                    </div>
                                    <div className="flex items-center gap-4 mt-6">
                                        <Avatar contact={focusContact} size={72} ring />
                                        <div className="min-w-0">
                                            <h2 className="text-2xl font-semibold truncate">{focusContact.firstName} <span className="text-white/60">{focusContact.lastName}</span></h2>
                                            <p className="text-sm text-white/75 mt-0.5">{lastTalked(focusContact)}</p>
                                        </div>
                                    </div>
                                    {focusContact.interactions?.find(i => i.note)?.note && (
                                        <p className="mt-4 text-sm text-white/85 bg-white/10 rounded-xl px-3 py-2">
                                            <span className="text-white/60">Last time: </span>{focusContact.interactions.find(i => i.note)!.note}
                                        </p>
                                    )}
                                </div>
                                <div className="p-3 bg-white">
                                    <button onClick={() => open(focusContact.id)} className="kk-btn-primary w-full py-3.5 text-base">
                                        <span className="material-symbols-outlined text-[20px]">send</span>
                                        Reach out
                                    </button>
                                </div>
                            </section>
                        ) : (
                            <section className="kk-rise rounded-3xl border border-hairline p-8 text-center bg-gem-emerald-soft/60">
                                <span className="material-symbols-outlined text-[44px] text-gem-emerald">task_alt</span>
                                <h2 className="text-xl font-semibold mt-2">All done for today.</h2>
                                <p className="text-muted mt-1">Nobody is waiting on you. Enjoy it.</p>
                            </section>
                        )}

                        {Object.entries(groupedFeed).map(([status, group]) => (
                            <section key={status}>
                                <h3 className="kk-eyebrow mb-2">{status}</h3>
                                <ul className="border border-hairline rounded-2xl overflow-hidden divide-y divide-hairline">
                                    {group.map(c => {
                                        const cat = CATEGORIES.find(x => x.id === catsOf(c)[0]) || CATEGORIES[4];
                                        return (
                                            <li key={c.id}>
                                                <button onClick={() => open(c.id)} className="kk-row p-3 hover:bg-raised">
                                                    <Avatar contact={c} size={40} />
                                                    <div className="flex-1 min-w-0">
                                                        <div className="font-medium truncate">{c.firstName} {c.lastName}</div>
                                                        <div className="flex items-center gap-2 mt-0.5 min-w-0">
                                                            <span className={clsx("kk-chip", cat.colorClass)}>{cat.label}</span>
                                                            <span className="text-xs text-faint truncate">{lastTalked(c)}</span>
                                                        </div>
                                                    </div>
                                                    {isToday(c.lastContacted)
                                                        ? <span className="material-symbols-outlined text-gem-emerald">check_circle</span>
                                                        : <span className="material-symbols-outlined text-faint">chevron_right</span>}
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        ))}

                        {snoozedContacts.length > 0 && (
                            <section>
                                <h3 className="kk-eyebrow mb-2">Snoozed</h3>
                                <div className="flex flex-wrap gap-2">
                                    {snoozedContacts.map(c => (
                                        <button key={c.id} onClick={() => open(c.id)} className="kk-chip bg-raised text-muted border border-hairline py-1">
                                            <span className="material-symbols-outlined text-[14px]">snooze</span>{c.firstName}
                                        </button>
                                    ))}
                                </div>
                            </section>
                        )}
                    </>
                )}
            </main>

            {selectedContactId && <ConnectModal contactId={selectedContactId} onClose={() => setSelectedContactId(null)} />}
            {showOnboarding && <Onboarding onComplete={handleOnboardingComplete} />}
        </div>
    );
};
