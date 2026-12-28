import { describe, expect, it } from 'vitest';
import type { Contact } from '../types';
import { fromPicked, splitDuplicates } from './newPeople';

const person = (over: Partial<Contact> = {}): Contact => ({
    id: Math.random().toString(), firstName: 'Mom', lastName: '', phoneNumber: '',
    frequencyDays: 30, lastContacted: 0, isArchived: false, tags: [], ...over,
});

describe('fromPicked (people chosen in the phone contact list)', () => {
    it('keeps a single name without inventing a last name', () => {
        const [{ contact }] = fromPicked([{ name: ['Mom'], tel: ['(312) 555-0123'], email: [] }]);
        expect(contact).toMatchObject({ firstName: 'Mom', lastName: '', phoneNumber: '(312) 555-0123', lastContacted: 0, categories: ['other'] });
    });

    it('splits longer names after the first word', () => {
        const [{ contact }] = fromPicked([{ name: ['Sample Cousin Ali'], tel: [], email: ['a@example.com'] }]);
        expect(contact).toMatchObject({ firstName: 'Sample', lastName: 'Cousin Ali', email: 'a@example.com' });
    });

    it('offers each different number once', () => {
        const [{ phones }] = fromPicked([{ name: ['Demo'], tel: ['+1 312 555 0123', '312-555-0123', '312-555-0199'], email: [] }]);
        expect(phones).toEqual(['+1 312 555 0123', '312-555-0199']);
    });

    it('shows the number when the contact has no name, and skips empty entries', () => {
        const items = fromPicked([{ name: [], tel: ['312-555-0123'], email: [] }, { name: [''], tel: [], email: [] }]);
        expect(items.map(i => i.contact.firstName)).toEqual(['312-555-0123']);
    });
});

describe('splitDuplicates', () => {
    const item = (c: Partial<Contact>) => ({ contact: person(c), phones: c.phoneNumber ? [c.phoneNumber] : [] });

    it('leaves out someone already added, even if the number is written differently', () => {
        const existing = [person({ phoneNumber: '+13125550123' })];
        const { fresh, skipped } = splitDuplicates([item({ firstName: 'mom ', phoneNumber: '(312) 555-0123' })], existing);
        expect(fresh).toHaveLength(0);
        expect(skipped).toHaveLength(1);
    });

    it('spots a match on any of the numbers', () => {
        const two = { contact: person({ phoneNumber: '312-555-0199' }), phones: ['312-555-0199', '312-555-0123'] };
        expect(splitDuplicates([two], [person({ phoneNumber: '3125550123' })]).fresh).toHaveLength(0);
    });

    it('keeps two people who share a home phone', () => {
        const existing = [person({ firstName: 'Mom', phoneNumber: '312-555-0123' })];
        expect(splitDuplicates([item({ firstName: 'Dad', phoneNumber: '312-555-0123' })], existing).fresh).toHaveLength(1);
    });

    it('keeps two people with the same name and different numbers', () => {
        const existing = [person({ firstName: 'Ali', phoneNumber: '312-555-0123' })];
        expect(splitDuplicates([item({ firstName: 'Ali', phoneNumber: '312-555-0199' })], existing).fresh).toHaveLength(1);
    });

    it('matches by name when neither has a number', () => {
        expect(splitDuplicates([item({ firstName: 'Mom' })], [person({ firstName: 'Mom' })]).fresh).toHaveLength(0);
    });

    it('drops repeats inside the same batch', () => {
        const twice = [item({ phoneNumber: '312-555-0123' }), item({ phoneNumber: '+1 312 555 0123' })];
        expect(splitDuplicates(twice, []).fresh).toHaveLength(1);
    });
});
