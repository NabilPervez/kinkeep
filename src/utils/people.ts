import { differenceInCalendarDays, isSameDay } from 'date-fns';
import type { Contact } from '../types';
import { CATEGORIES, DAYS_OF_WEEK, FREQUENCIES } from '../constants';
import { getNextDueDate, lastTalkedLabel } from './dateUtils';

/** `category` is the field from before people could have several. */
export const categoriesOf = (c: Contact): string[] =>
    c.categories?.length ? c.categories : c.category ? [c.category] : ['other'];

export const categoryNames = (c: Contact): string =>
    categoriesOf(c).map(id => CATEGORIES.find(cat => cat.id === id)?.label ?? 'Other').join(', ');

/** "Weekly, Fri" */
export const rhythm = (c: Contact): string => {
    const often = FREQUENCIES.find(f => f.value === c.frequencyDays)?.label ?? `Every ${c.frequencyDays} days`;
    const day = DAYS_OF_WEEK.find(d => d.value === c.preferredDayOfWeek)?.label;
    return day ? `${often}, ${day}` : often;
};

/** "talked 3 weeks ago", for the second line of a list row. */
export const talked = (c: Contact, now: number = Date.now()): string =>
    lastTalkedLabel(c, now).replace('Last talked', 'talked').replace(/^[NT]/, l => l.toLowerCase());

/** Sorts people into the lists on Today. Keeps the order they came in. */
export const splitToday = (people: Contact[], now: number = Date.now()) => {
    const groups = { due: [] as Contact[], thisWeek: [] as Contact[], later: [] as Contact[], done: [] as Contact[], snoozed: [] as Contact[] };
    for (const c of people) {
        if (c.isArchived) continue;
        const days = differenceInCalendarDays(getNextDueDate(c, now), now);
        if (isSameDay(c.lastContacted, now)) groups.done.push(c);
        else if (c.snoozedUntil && c.snoozedUntil > now) groups.snoozed.push(c);
        else if (c.isBirthdayUpcoming || days <= 0) groups.due.push(c);
        else if (days < 7) groups.thisWeek.push(c);
        else groups.later.push(c);
    }
    return groups;
};
