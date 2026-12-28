import { addDays, differenceInCalendarDays, getDay, startOfDay } from 'date-fns';
import { db } from '../db/db';
import type { Contact } from '../types';
import { getNextDueDate } from './dateUtils';

/** Everyone waiting now, across all categories. */
export const whoIsDue = (contacts: Contact[], now: number = Date.now()): Contact[] =>
    contacts.filter(c => !c.isArchived && !(c.snoozedUntil && c.snoozedUntil > now)
        && differenceInCalendarDays(getNextDueDate(c, now), now) <= 0);

/** Gives everyone who is due a new day, a few per day from today. Returns contact id -> date. */
export const planFreshStart = (contacts: Contact[], perDay: number, now: number = Date.now()): Map<string, number> => {
    const due = whoIsDue(contacts, now);
    const dueIds = new Set(due.map(c => c.id));

    // Leave room for people already coming up.
    const booked = new Map<number, number>();
    const book = (day: number) => booked.set(day, (booked.get(day) ?? 0) + 1);
    contacts.filter(c => !c.isArchived && !dueIds.has(c.id))
        .forEach(c => book(differenceInCalendarDays(Math.max(getNextDueDate(c, now), c.snoozedUntil ?? 0), now)));

    const today = startOfDay(now);
    const fits = (day: number, c: Contact) =>
        (booked.get(day) ?? 0) < perDay && (c.preferredDayOfWeek == null || getDay(addDays(today, day)) === c.preferredDayOfWeek);

    const plan = new Map<string, number>();
    [...due].sort((a, b) => a.frequencyDays - b.frequencyDays || a.lastContacted - b.lastContacted).forEach(c => {
        let day = 0;
        while (!fits(day, c)) day++;
        book(day);
        plan.set(c.id, addDays(today, day).getTime());
    });
    return plan;
};

export interface AppliedPlan { plan: Map<string, number>; before: Map<string, number | undefined> }

/** Saves the plan. "Last talked" and history are left alone. */
export const applyFreshStart = async (plan: Map<string, number>): Promise<AppliedPlan> => {
    const before = new Map<string, number | undefined>();
    await db.contacts.where('id').anyOf([...plan.keys()]).modify(c => {
        before.set(c.id, c.plannedFor);
        c.plannedFor = plan.get(c.id);
    });
    return { plan, before };
};

/** Puts the old dates back, except for anyone contacted since. */
export const undoFreshStart = async ({ plan, before }: AppliedPlan): Promise<void> => {
    await db.contacts.where('id').anyOf([...plan.keys()]).modify(c => {
        if (c.plannedFor !== plan.get(c.id)) return;
        const old = before.get(c.id);
        if (old === undefined) delete c.plannedFor;
        else c.plannedFor = old;
    });
};
