import React, { useState } from 'react';
import { useLive } from '../db/useLive';
import { db } from '../db/db';
import { sortContacts, getDaysUntilBirthday } from '../utils/sorting';
import { ConnectModal } from '../components/ConnectModal';
import { Onboarding } from '../components/Onboarding';
import { Avatar } from '../components/Avatar';
import { AddPeopleActions } from '../components/AddPeopleActions';
import { FreshStart } from '../components/FreshStart';
import { LoadingPeople } from '../components/LoadingPeople';
import { PageHeader } from '../components/PageHeader';
import { PersonRow } from '../components/PersonRow';
import { getNextDueDate } from '../utils/dateUtils';
import { categoriesOf, categoryNames, splitToday, talked } from '../utils/people';
import { sounds } from '../utils/sounds';
import { format, differenceInCalendarDays, isTomorrow, startOfWeek } from 'date-fns';
import type { Contact } from '../types';
import { CATEGORIES } from '../constants';

const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;

const dueLabel = (c: Contact, now: number) => {
    if (c.isBirthdayUpcoming) {
        const days = getDaysUntilBirthday(c.birthday);
        return days === 0 ? 'Birthday today' : days === 1 ? 'Birthday tomorrow' : `Birthday in ${days} days`;
    }
    const days = differenceInCalendarDays(getNextDueDate(c), now);
    if (days === 0) return 'Due today';
    if (days < 0) return `Due ${days === -1 ? 'yesterday' : `${-days} days ago`}`;
    return isTomorrow(getNextDueDate(c)) ? 'Tomorrow' : format(getNextDueDate(c), days < 7 ? 'EEEE' : 'MMM d');
};

export const Dashboard: React.FC = () => {
    const [category, setCategory] = useState('all');
    const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
    const [showLater, setShowLater] = useState(false);
    const [hasSeenOnboarding, setHasSeenOnboarding] = useState(() => localStorage.getItem('kinKeep_onboarding_done') === 'true');

    const saved = useLive(() => db.contacts.toArray());
    const contacts = saved ?? [];
    const showOnboarding = saved?.length === 0 && !hasSeenOnboarding;

    const handleOnboardingComplete = () => {
        sounds.play('success');
        localStorage.setItem('kinKeep_onboarding_done', 'true');
        setHasSeenOnboarding(true);
    };

    const now = Date.now();
    const sorted = sortContacts(contacts.filter(c => !c.isArchived));
    const dueCount = splitToday(sorted, now).due.length;

    const usedCategories = CATEGORIES.filter(cat => sorted.some(c => categoriesOf(c).includes(cat.id)));
    const active = usedCategories.some(cat => cat.id === category) ? category : 'all';
    const { due, thisWeek, later, done, snoozed } = splitToday(sorted.filter(c => active === 'all' || categoriesOf(c).includes(active)), now);
    const [next, ...alsoDue] = due;

    // Counts logged touchpoints only, so imports (which stamp lastContacted) don't inflate it.
    const weekStart = startOfWeek(now).getTime();
    const reached = contacts.filter(c => !c.isSystem && c.interactions?.some(i => i.date >= weekStart)).length;
    const birthdays = contacts.filter(c => getDaysUntilBirthday(c.birthday) <= 14).length;

    const open = (id: string) => { setSelectedContactId(id); sounds.play('click'); };
    const list = (title: string, group: Contact[], detail: (c: Contact) => string) => group.length > 0 && (
        <section>
            <h2 className="kk-heading">{title}</h2>
            <ul className="kk-list">
                {group.map(c => <PersonRow key={c.id} contact={c} detail={detail(c)} onOpen={() => open(c.id)} />)}
            </ul>
        </section>
    );
    const whenAndTalked = (c: Contact) => `${dueLabel(c, now)} · ${talked(c, now)}`;
    const lastNote = next?.interactions?.find(i => i.note)?.note;

    return (
        <div className="flex-1 flex flex-col min-w-0">
            <PageHeader
                title={!saved || contacts.length === 0 ? 'Today.' : dueCount ? `${people(dueCount)} today.` : 'No one due today.'}
                rest={format(now, 'EEEE, MMMM d')}
            />

            <main className="px-5 pb-10 flex flex-col gap-8">
                {!saved ? <LoadingPeople /> : contacts.length === 0 ? (
                    <div>
                        <p className="text-muted mb-6">Add a few people you want to stay close to. This screen shows who to talk to each day.</p>
                        <AddPeopleActions />
                    </div>
                ) : (
                    <>
                        {(reached > 0 || birthdays > 0 || dueCount >= 8 || usedCategories.length > 1) && (
                            <div className="flex flex-col gap-4 -mt-3">
                                {(reached > 0 || birthdays > 0) && (
                                    <p className="text-muted">
                                        {[reached > 0 && `${people(reached)} reached this week`, birthdays > 0 && `${birthdays} ${birthdays === 1 ? 'birthday' : 'birthdays'} coming up`].filter(Boolean).join(', ')}.
                                    </p>
                                )}
                                <FreshStart contacts={contacts} />
                                {usedCategories.length > 1 && (
                                    <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5" role="group" aria-label="Show people from">
                                        {[{ id: 'all', label: 'All' }, ...usedCategories].map(cat => (
                                            <button key={cat.id} type="button" aria-pressed={active === cat.id} onClick={() => { setCategory(cat.id); sounds.play('pop'); }} className="kk-choice">{cat.label}</button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {next && (
                            <section className="rounded-2xl bg-primary-700 text-white p-5" aria-label="Up next">
                                <div className="flex items-center gap-4">
                                    <Avatar contact={next} size={56} onDark />
                                    <div className="min-w-0 flex-1">
                                        <h2 className="text-2xl font-semibold break-words">{next.firstName} {next.lastName}</h2>
                                        <p className="text-sm text-white/80">{whenAndTalked(next)}</p>
                                    </div>
                                </div>
                                {lastNote && <p className="mt-4 text-white/90 break-words">Last time: {lastNote}</p>}
                                <button type="button" onClick={() => open(next.id)} className="kk-btn w-full h-12 mt-5 bg-white text-primary-700">
                                    <span className="truncate px-4">Message {next.firstName}</span>
                                </button>
                            </section>
                        )}

                        {list('Also today', alsoDue, whenAndTalked)}
                        {list('Done today', done, c => `${categoryNames(c)} · next ${format(getNextDueDate(c), 'MMM d')}`)}
                        {list('This week', thisWeek, whenAndTalked)}
                        {list('Snoozed', snoozed, c => `Back ${format(c.snoozedUntil!, 'EEEE, MMM d')}`)}
                        {showLater
                            ? list('Later', later, whenAndTalked)
                            : later.length > 0 && (
                                <button type="button" onClick={() => setShowLater(true)} className="kk-btn-ghost h-12 text-sm">Show {people(later.length)} due later</button>
                            )}
                    </>
                )}
            </main>

            {selectedContactId && <ConnectModal contactId={selectedContactId} onClose={() => setSelectedContactId(null)} />}
            {showOnboarding && <Onboarding onComplete={handleOnboardingComplete} />}
        </div>
    );
};
