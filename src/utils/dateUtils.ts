import { addDays, differenceInCalendarDays, formatDistanceStrict, isSameDay, startOfDay } from 'date-fns';
import type { Contact } from '../types';

export const getNextDueDate = (contact: Contact, now: number = Date.now()): number => {
    if (contact.plannedFor) return contact.plannedFor;

    // Not talked yet: use the planned first check-in, or today for people added before plans existed.
    if (!contact.lastContacted) return contact.firstDueAt ?? now;

    const baseDueDate = contact.lastContacted + (contact.frequencyDays * 86400000);

    if (contact.preferredDayOfWeek === undefined || contact.preferredDayOfWeek === null) {
        return baseDueDate;
    }

    const date = new Date(baseDueDate);
    const currentDay = date.getDay();
    const targetDay = contact.preferredDayOfWeek;

    // Calculate days to add to reach the target day
    // e.g. Current=1 (Mon), Target=5 (Fri) -> Add 4 days
    // e.g. Current=5 (Fri), Target=1 (Mon) -> Add 3 days (next week)
    let daysToAdd = targetDay - currentDay;
    if (daysToAdd < 0) {
        daysToAdd += 7;
    }

    // If we are strictly already on the day, baseDueDate is fine. 
    // But usually 'Weekly on Friday' means we push to the Next Friday if the interval lands on a Monday?
    // Actually, 'frequency' is the minimum gap.
    // If Frequency=7 (Weekly) and Last=Friday:
    // Base = Next Friday. Day matches. Result = Next Friday.

    // If Frequency=7 and Last=Saturday (I was late):
    // Base = Next Saturday. 
    // Target = Friday.
    // Current(Sat)=6, Target(Fri)=5. daysToAdd = -1 + 7 = 6.
    // Result = Next Saturday + 6 days = The Friday AFTER next Saturday. 
    // This effectively resets the rhythm to the preferred day.

    return baseDueDate + (daysToAdd * 86400000);
};

export const lastTalkedLabel = (contact: Contact, now: number = Date.now()): string => {
    if (!contact.lastContacted) return 'Not talked yet';
    if (isSameDay(contact.lastContacted, now)) return 'Talked today';
    return `Last talked ${formatDistanceStrict(contact.lastContacted, now)} ago`;
};

const FIRST_CHECK_INS_PER_DAY = 2;

/** Spreads new people over the coming days so they aren't all due at once. */
export const planFirstCheckIns = (people: Contact[], existing: Contact[], now: number = Date.now()): Contact[] => {
    const perDay = new Map<number, number>();
    const book = (day: number) => perDay.set(day, (perDay.get(day) ?? 0) + 1);

    existing.filter(c => !c.lastContacted && c.firstDueAt)
        .forEach(c => book(Math.max(0, differenceInCalendarDays(c.firstDueAt!, now))));

    const firstDueAt = new Map<string, number>();
    [...people].sort((a, b) => a.frequencyDays - b.frequencyDays).forEach(c => {
        let day = 0;
        while (day < c.frequencyDays && (perDay.get(day) ?? 0) >= FIRST_CHECK_INS_PER_DAY) day++;
        book(day);
        firstDueAt.set(c.id, addDays(startOfDay(now), day).getTime());
    });
    return people.map(c => ({ ...c, firstDueAt: firstDueAt.get(c.id) }));
};

export const isOverdue = (contact: Contact): boolean => {
    return getNextDueDate(contact) < Date.now();
};
