import type { Contact } from '../types';
import { samePhone } from './phone';

/** Someone chosen from the phone or a file, not saved yet. */
export interface NewPerson {
    contact: Contact;
    phones: string[]; // every different number, so the user can pick one
}

/** What navigator.contacts.select() returns for each person. */
export interface PickedContact {
    name?: string[];
    tel?: string[];
    email?: string[];
}

export const displayName = (c: Pick<Contact, 'firstName' | 'lastName'>): string => `${c.firstName} ${c.lastName}`.trim();

const nameKey = (c: Contact): string => displayName(c).toLowerCase().replace(/\s+/g, ' ');

export const fromContact = (contact: Contact): NewPerson => ({
    contact: { ...contact, categories: contact.categories?.length ? contact.categories : ['other'] },
    phones: contact.phoneNumber ? [contact.phoneNumber] : [],
});

export const fromPicked = (picked: PickedContact[]): NewPerson[] => picked.flatMap(p => {
    const phones = (p.tel ?? []).filter((tel, i, all) => tel && all.findIndex(other => samePhone(other, tel)) === i);
    const email = p.email?.[0] ?? '';
    const name = p.name?.find(n => n.trim())?.trim() || phones[0] || email;
    if (!name) return [];

    // A bare number stays whole; a real name splits after the first word.
    const [firstName, ...rest] = name === phones[0] ? [name] : name.split(/\s+/);
    return [{
        contact: {
            id: crypto.randomUUID(),
            firstName,
            lastName: rest.join(' '),
            phoneNumber: phones[0] ?? '',
            email,
            frequencyDays: 30,
            lastContacted: 0,
            isArchived: false,
            categories: ['other'],
            tags: ['Imported'],
        },
        phones,
    }];
});

// Same name AND a shared number. Families share phones and friends share names, so neither is enough alone.
const sharesNumber = (person: NewPerson, other: Contact): boolean =>
    person.phones.length === 0 && !other.phoneNumber
        ? true
        : person.phones.some(p => samePhone(p, other.phoneNumber));

export const splitDuplicates = (people: NewPerson[], existing: Contact[]): { fresh: NewPerson[]; skipped: NewPerson[] } => {
    const byName = new Map<string, Contact[]>();
    const remember = (c: Contact) => byName.set(nameKey(c), [...(byName.get(nameKey(c)) ?? []), c]);
    existing.forEach(remember);

    const fresh: NewPerson[] = [];
    const skipped: NewPerson[] = [];
    for (const person of people) {
        if (byName.get(nameKey(person.contact))?.some(c => sharesNumber(person, c))) {
            skipped.push(person);
        } else {
            fresh.push(person);
            remember(person.contact);
        }
    }
    return { fresh, skipped };
};
