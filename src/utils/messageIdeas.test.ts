import { describe, expect, it } from 'vitest';
import type { Contact, Interaction } from '../types';
import { LINES, TONES } from '../data/messageLines';
import { findTopic, greetingFor, learnStyle, messageIdeas, replyIdeas, toneFor } from './messageIdeas';

const DAY = 86400000;
const NOW = new Date(2026, 10, 10, 12).getTime(); // a Tuesday, no occasion

const person = (extra: Partial<Contact> = {}): Contact => ({
    id: 'p1', firstName: 'Sam', lastName: '', phoneNumber: '', frequencyDays: 30,
    lastContacted: NOW - 20 * DAY, isArchived: false, categories: ['friends'], tags: [], ...extra,
});
const sent = (extra: Partial<Interaction> = {}): Interaction => ({ date: NOW - 20 * DAY, channel: 'sms', ...extra });
const ideas = (c: Contact, opts: Partial<Parameters<typeof messageIdeas>[1]> = {}) => messageIdeas(c, { now: NOW, ...opts });
const texts = (c: Contact, now = NOW) => messageIdeas(c, { now }).map(i => i.text).join('\n');

describe('messageIdeas', () => {
    it('offers three different kinds of message', () => {
        expect(ideas(person()).map(i => i.kind)).toEqual(['ask', 'offer', 'hi']);
    });

    it('never offers a line already sent to this person', () => {
        let history: Interaction[] = [];
        const seen = new Set<string>();
        for (let i = 0; i < 5; i++) {
            const next = ideas(person({ interactions: history }))[0];
            expect(seen.has(next.id)).toBe(false);
            seen.add(next.id);
            history = [sent({ lineId: next.id, date: NOW - (10 - i) * DAY }), ...history];
        }
    });

    it('still has something to say after every line has been used', () => {
        const interactions = LINES.map((l, i) => sent({ lineId: l.id, date: NOW - (400 + i) * DAY }));
        expect(ideas(person({ interactions }))).toHaveLength(3);
    });

    it('avoids lines sent to someone else this week', () => {
        const first = ideas(person());
        const second = ideas(person(), { usedThisWeek: new Set(first.map(i => i.id)) });
        expect(second.some(i => first.some(f => f.id === i.id))).toBe(false);
    });

    it('shows a new set when asked for more', () => {
        const a = ideas(person()), b = ideas(person(), { round: 1 });
        a.forEach((idea, i) => expect(b[i].id).not.toBe(idea.id));
    });

    it('asks about the last note', () => {
        const c = person({ interactions: [sent({ note: 'new job, tired' })] });
        expect(ideas(c)[0].text).toMatch(/new job|settling in/);
    });

    it('asks about a note only once', () => {
        const c = person({ interactions: [sent({ note: 'new job' })] });
        const id = ideas(c)[0].id;
        const after = person({ interactions: [sent({ lineId: id, date: NOW - DAY }), sent({ note: 'new job' })] });
        expect(texts(after)).not.toMatch(/new job|settling in/);
    });

    it('uses what the user says they last talked about', () => {
        expect(ideas(person({ recall: { text: 'her exams', date: NOW } }))[0].text).toMatch(/exams/);
    });

    it('ignores notes that are too old to bring up', () => {
        expect(texts(person({ interactions: [sent({ note: 'new job', date: NOW - 300 * DAY })] }))).not.toMatch(/new job|settling in/);
    });

    it('is gentle in all three ideas after hard news, even with a playful friend', () => {
        const c = person({ tone: 'playful', interactions: [sent({ note: 'his dad passed away' })] });
        ideas(c).forEach(i => expect(i.id).toMatch(/^hard-/));
    });

    it('stays out of joke mode for weeks after hard news', () => {
        const c = person({ tone: 'playful', interactions: [
            sent({ lineId: 'hard-hi-1', date: NOW - 5 * DAY }), sent({ note: 'his dad passed away' }),
        ] });
        ideas(c).forEach(i => expect(i.id).toMatch(/^warm-/));
    });

    it('wishes a happy birthday on the day, and not again once sent', () => {
        const c = person({ birthday: '1990-11-10' });
        ideas(c).forEach(i => expect(i.text).toMatch(/happy birthday/i));
        const done = person({ birthday: '1990-11-10', interactions: [sent({ lineId: 'birthday-hi-1', date: NOW - 1000 })] });
        expect(texts(done)).not.toMatch(/happy birthday/i);
    });

    it('says Eid mubarak on Eid only to people greeted with salaam', () => {
        const eid = new Date(2026, 2, 20, 12).getTime();
        expect(texts(person({ categories: ['islamic'] }), eid)).toMatch(/Eid mubarak/);
        expect(texts(person(), eid)).not.toMatch(/Eid/);
    });

    it('mentions Jummah on Fridays only', () => {
        const c = person({ greeting: 'salaam' });
        expect(texts(c, new Date(2026, 10, 13, 12).getTime())).toMatch(/Jummah/);
        expect(texts(c)).not.toMatch(/Jummah/);
    });

    it('does not claim it has been a while when it does not know', () => {
        expect(texts(person({ lastContacted: 0 }))).not.toMatch(/long|a while/);
        expect(texts(person({ lastContacted: NOW - 120 * DAY }))).toMatch(/long|a while/);
    });

    it('mentions the gap in one idea, not all three', () => {
        const all = ideas(person({ lastContacted: NOW - 120 * DAY }));
        expect(all.filter(i => /long|a while/.test(i.text))).toHaveLength(1);
    });

    it('leaves the name out when the contact is only a number', () => {
        for (const { id: tone } of TONES) for (const round of [0, 1, 2, 3, 4]) {
            ideas(person({ firstName: '+13125550123', tone }), { round }).forEach(i => expect(i.text).not.toMatch(/\d{3}|\{|\s[,.?!]|,\s*[,.?!]/));
        }
    });

    it('brings in insha’Allah only for people greeted with salaam', () => {
        const all = (c: Contact) => [0, 1, 2].flatMap(round => ideas(c, { round })).map(i => i.text).join('\n');
        expect(all(person({ categories: ['islamic'] }))).toMatch(/insha’Allah/);
        expect(all(person())).not.toMatch(/Allah/);
    });
});

describe('the lines themselves', () => {
    it('has at least five of each kind for every tone', () => {
        for (const { id: tone } of TONES) for (const kind of ['ask', 'offer', 'hi'] as const) {
            expect(LINES.filter(l => l.group === tone && l.kind === kind).length).toBeGreaterThanOrEqual(5);
        }
    });
    // Nabil, 2026-12-28: warm, casual, confident, short sentences that ask how people are.
    it.each(LINES.map(l => [l.id, l.text]))('%s is short: %s', (_, text) => {
        const sentences = text.replace('{hi}', 'Hey Sam').split(/[.!?]+\s*/).filter(Boolean);
        sentences.forEach(s => expect(s.split(' ').length).toBeLessThanOrEqual(9));
        expect(sentences.length).toBeLessThanOrEqual(3);
    });
    it('is confident: never apologises for writing or says not to answer', () => {
        LINES.filter(l => l.group !== 'hard').forEach(l =>
            expect(l.text).not.toMatch(/no (need|reply)|don’t have to|whenever|carry on|just a (short|quick)|if that’s easier/i));
    });
    it('never says the same thing twice', () => {
        expect(new Set(LINES.map(l => l.text)).size).toBe(LINES.length);
    });
    it('has unique ids', () => {
        expect(new Set(LINES.map(l => l.id)).size).toBe(LINES.length);
    });
    it('never claims something the app cannot know', () => {
        LINES.forEach(l => expect(l.text).not.toMatch(/reminded me|crossed my mind|saw something|that thing|dreamt/i));
    });
});

describe('findTopic', () => {
    it.each([
        ['new job, tired', 'job'], ['job interview tuesday', 'interview'], ['looking for a job', 'search'],
        ['daughter started walking', 'family'], ['moving to Dallas', 'move'], ['mom had surgery', 'hard'],
        ['laid off last week', 'hard'], ['umrah in march', 'trip'],
    ])('%s -> %s', (note, topic) => expect(findTopic(note)?.group).toBe(topic));

    it.each(['told him about my trip', 'trip got cancelled', 'football', ''])('leaves "%s" alone', note =>
        expect(findTopic(note)).toBeUndefined());
});

describe('tone, greeting and style', () => {
    it('guesses a tone from the category and lets the user override it', () => {
        expect(toneFor(person({ categories: ['colleagues'] }))).toBe('professional');
        expect(toneFor(person())).toBe('warm');
        expect(toneFor(person({ categories: ['colleagues'], tone: 'playful' }))).toBe('playful');
    });
    it('greets with salaam when chosen or in the Islamic category', () => {
        expect(greetingFor(person({ categories: ['islamic'] }))).toBe('salaam');
        expect(greetingFor(person({ categories: ['islamic'], greeting: 'hey' }))).toBe('hey');
    });
    it('only capitalises the name, not letters inside other words', () => {
        const lower = ['all good', 'call later', 'fine'].map(message => sent({ message }));
        const all = [0, 1, 2, 3, 4].flatMap(round => ideas(person({ firstName: 'Al', interactions: lower }), { round }));
        all.forEach(i => expect(i.text.replace(/\bAl\b/g, '')).not.toMatch(/[A-Z]/));
    });
    it('matches lowercase writers after three messages', () => {
        const lower = ['yo whats up', 'yo you around', 'yo lol'].map(message => sent({ message }));
        expect(learnStyle(lower.slice(0, 2))).toEqual({ lowercase: false });
        expect(learnStyle(lower)).toEqual({ lowercase: true, greeting: 'yo' });
        ideas(person({ interactions: lower })).forEach(i => expect(i.text.replace('Sam', '')).not.toMatch(/[A-Z]/));
    });
});

describe('replyIdeas', () => {
    const reply = (text: string, extra: Partial<Contact> = {}) => replyIdeas(text, person(extra), { now: NOW }).map(i => i.text).join('\n');
    it('is sorry for a loss, never congratulating', () => {
        expect(reply('my uncle passed away last night')).toMatch(/so sorry/);
        expect(reply('my uncle passed away last night')).not.toMatch(/congrat/i);
    });
    it('congratulates good news but not bad news', () => {
        expect(reply('I got the job!!')).toMatch(/Congratulations/);
        expect(reply("I didn't get the job")).not.toMatch(/Congratulations/);
    });
    it.each(['ill see you friday', "I didn't get your message"])('does not read "%s" as bad news', text =>
        expect(reply(text)).toBe(''));
    it('gives a yes, a no and a maybe to an invitation', () => {
        expect(replyIdeas('want to grab dinner friday?', person(), { now: NOW }).map(i => i.label)).toEqual(['Yes', 'Another day', 'Not sure yet']);
    });
    it('returns the salaam', () => {
        expect(reply('Salaam! how are you?')).toMatch(/Wa alaikum/);
    });
    it('admits when it has nothing useful', () => {
        expect(replyIdeas('the invoice number is 4471', person(), { now: NOW })).toEqual([]);
    });
});
