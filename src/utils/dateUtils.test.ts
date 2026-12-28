import { describe, expect, it } from 'vitest';
import { differenceInCalendarDays } from 'date-fns';
import type { Contact } from '../types';
import { getNextDueDate, lastTalkedLabel, planFirstCheckIns } from './dateUtils';

const NOW = new Date(2026, 11, 27, 15, 0).getTime();
const DAY = 86400000;

const person = (over: Partial<Contact> = {}): Contact => ({
    id: 'a', firstName: 'Mom', lastName: '', phoneNumber: '',
    frequencyDays: 30, lastContacted: 0, isArchived: false, tags: [], ...over,
});

describe('someone you have not talked to yet', () => {
    it('is due today, not thousands of days overdue', () => {
        const due = getNextDueDate(person(), NOW);
        expect(differenceInCalendarDays(due, NOW)).toBe(0);
    });

    it('is due on their planned first check-in', () => {
        const firstDueAt = NOW + 3 * DAY;
        expect(getNextDueDate(person({ firstDueAt }), NOW)).toBe(firstDueAt);
    });

    it('is described as not talked to yet, not "57 years ago"', () => {
        expect(lastTalkedLabel(person(), NOW)).toBe('Not talked yet');
    });
});

describe('someone you have talked to', () => {
    it('is due one interval after the last conversation, ignoring the first check-in plan', () => {
        const c = person({ lastContacted: NOW, frequencyDays: 7, firstDueAt: NOW - 90 * DAY });
        expect(getNextDueDate(c, NOW)).toBe(NOW + 7 * DAY);
    });

    it('still moves to the preferred weekday', () => {
        // 27 Dec 2026 is a Sunday; +7 is a Sunday; Friday (5) is five days later.
        const c = person({ lastContacted: NOW, frequencyDays: 7, preferredDayOfWeek: 5 });
        expect(new Date(getNextDueDate(c, NOW)).getDay()).toBe(5);
    });

    it('says when you last talked', () => {
        expect(lastTalkedLabel(person({ lastContacted: NOW - 60000 }), NOW)).toBe('Talked today');
        expect(lastTalkedLabel(person({ lastContacted: NOW - 3 * DAY }), NOW)).toBe('Last talked 3 days ago');
    });
});

describe('planFirstCheckIns', () => {
    const offsets = (people: Contact[]) => people.map(c => differenceInCalendarDays(c.firstDueAt!, NOW));

    it('spreads new people out, two a day, instead of making everyone due at once', () => {
        const people = ['a', 'b', 'c', 'd', 'e'].map(id => person({ id }));
        expect(offsets(planFirstCheckIns(people, [], NOW))).toEqual([0, 0, 1, 1, 2]);
    });

    it('puts the people you want to talk to most often first, and keeps the list order', () => {
        const people = [person({ id: 'yearly', frequencyDays: 365 }), person({ id: 'm1' }), person({ id: 'weekly', frequencyDays: 7 })];
        const planned = planFirstCheckIns(people, [], NOW);
        expect(planned.map(c => c.id)).toEqual(['yearly', 'm1', 'weekly']);
        expect(offsets(planned)).toEqual([1, 0, 0]);
    });

    it('never waits longer than the chosen rhythm', () => {
        const people = Array.from({ length: 40 }, (_, i) => person({ id: `${i}`, frequencyDays: 7 }));
        expect(Math.max(...offsets(planFirstCheckIns(people, [], NOW)))).toBeLessThanOrEqual(7);
    });

    it('fits around first check-ins that are already planned', () => {
        const existing = [person({ id: 'x', firstDueAt: NOW }), person({ id: 'y', firstDueAt: NOW })];
        expect(offsets(planFirstCheckIns([person({ id: 'new' })], existing, NOW))).toEqual([1]);
    });
});
