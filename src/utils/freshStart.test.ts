import { describe, expect, it } from 'vitest';
import { differenceInCalendarDays, getDay } from 'date-fns';
import type { Contact } from '../types';
import { getNextDueDate, lastTalkedLabel } from './dateUtils';
import { planFreshStart, whoIsDue } from './freshStart';

const NOW = new Date(2026, 11, 27, 20).getTime(); // a Sunday
const DAY = 86400000;
const person = (id: string, extra: Partial<Contact> = {}): Contact => ({
    id, firstName: id, lastName: '', phoneNumber: '', frequencyDays: 14,
    lastContacted: NOW - 150 * DAY, isArchived: false, tags: [], ...extra,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => person(`p${i}`));
const dayOf = (plan: Map<string, number>, id: string) => differenceInCalendarDays(plan.get(id)!, NOW);

describe('whoIsDue', () => {
    it('counts overdue and due today, not upcoming, snoozed or archived people', () => {
        const people = [
            person('overdue'), person('today', { lastContacted: NOW - 14 * DAY }), person('new', { lastContacted: 0 }),
            person('upcoming', { lastContacted: NOW - DAY }), person('snoozed', { snoozedUntil: NOW + DAY }), person('gone', { isArchived: true }),
        ];
        expect(whoIsDue(people, NOW).map(c => c.id)).toEqual(['overdue', 'today', 'new']);
    });
});

describe('planFreshStart', () => {
    it('gives each day only as many people as chosen', () => {
        const plan = planFreshStart(many(73), 3, NOW);
        const perDay = new Map<number, number>();
        plan.forEach((_, id) => perDay.set(dayOf(plan, id), (perDay.get(dayOf(plan, id)) ?? 0) + 1));
        expect(plan.size).toBe(73);
        expect(Math.max(...perDay.values())).toBe(3);
        expect(Math.max(...perDay.keys())).toBe(24); // 73 people, 3 a day = 25 days counting today
    });

    it('starts with the people you want to talk to most often, then those waiting longest', () => {
        const people = [person('yearly', { frequencyDays: 365, lastContacted: NOW - 500 * DAY }), person('recent', { lastContacted: NOW - 60 * DAY }),
            person('longest', { lastContacted: NOW - 200 * DAY }), person('weekly', { frequencyDays: 7 })];
        const plan = planFreshStart(people, 1, NOW);
        expect(['weekly', 'longest', 'recent', 'yearly'].map(id => dayOf(plan, id))).toEqual([0, 1, 2, 3]);
    });

    it('fits around people already coming up', () => {
        const upcoming = person('upcoming', { lastContacted: NOW - 13 * DAY }); // due tomorrow
        const plan = planFreshStart([...many(2), upcoming], 1, NOW);
        expect(plan.has('upcoming')).toBe(false);
        expect(['p0', 'p1'].map(id => dayOf(plan, id))).toEqual([0, 2]);
    });

    it('keeps a preferred day of the week', () => {
        const plan = planFreshStart([person('friday', { preferredDayOfWeek: 5 })], 3, NOW);
        expect(getDay(plan.get('friday')!)).toBe(5);
    });
});

describe('a planned person', () => {
    const planned = person('a', { plannedFor: NOW + 5 * DAY });
    it('is due on the planned day instead of months overdue', () => expect(getNextDueDate(planned, NOW)).toBe(NOW + 5 * DAY));
    it('still shows when you really last talked', () => expect(lastTalkedLabel(planned, NOW)).toBe('Last talked 5 months ago'));
});
