import { describe, expect, it } from 'vitest';
import type { Contact } from '../types';
import { categoryNames, categoriesOf, rhythm, splitToday, talked } from './people';

const NOW = new Date(2026, 11, 27, 12).getTime();
const DAY = 86400000;
const person = (id: string, extra: Partial<Contact> = {}): Contact => ({
    id, firstName: id, lastName: '', phoneNumber: '', frequencyDays: 30, lastContacted: NOW - 10 * DAY, isArchived: false, tags: [], ...extra,
});

describe('person details', () => {
    it('reads the old single category, and falls back to other', () => {
        expect(categoriesOf(person('a', { categories: ['islamic', 'friends'] }))).toEqual(['islamic', 'friends']);
        expect(categoriesOf(person('a', { category: 'network' }))).toEqual(['network']);
        expect(categoriesOf(person('a', { categories: [] }))).toEqual(['other']);
        expect(categoryNames(person('a', { categories: ['islamic', 'friends'] }))).toBe('Islamic, Friends');
    });

    it('says how often and on which day', () => {
        expect(rhythm(person('a', { frequencyDays: 7 }))).toBe('Weekly');
        expect(rhythm(person('a', { frequencyDays: 7, preferredDayOfWeek: 5 }))).toBe('Weekly, Fri');
        expect(rhythm(person('a', { frequencyDays: 45 }))).toBe('Every 45 days');
    });

    it('says when you last talked in a few words', () => {
        expect(talked(person('a', { lastContacted: 0 }), NOW)).toBe('not talked yet');
        expect(talked(person('a', { lastContacted: NOW }), NOW)).toBe('talked today');
        expect(talked(person('a', { lastContacted: NOW - 10 * DAY }), NOW)).toBe('talked 10 days ago');
    });
});

describe('splitToday', () => {
    const due = person('due', { lastContacted: NOW - 40 * DAY });
    const soon = person('soon', { lastContacted: NOW - 27 * DAY });
    const later = person('later');
    const done = person('done', { lastContacted: NOW });
    const snoozed = person('snoozed', { lastContacted: NOW - 40 * DAY, snoozedUntil: NOW + DAY });
    const archived = person('archived', { lastContacted: NOW - 40 * DAY, isArchived: true });
    const birthday = person('birthday', { isBirthdayUpcoming: true });

    it('puts everyone in exactly one place', () => {
        const groups = splitToday([due, soon, later, done, snoozed, archived, birthday], NOW);
        const ids = Object.fromEntries(Object.entries(groups).map(([k, list]) => [k, list.map(c => c.id)]));
        expect(ids).toEqual({ due: ['due', 'birthday'], thisWeek: ['soon'], later: ['later'], done: ['done'], snoozed: ['snoozed'] });
    });
});
