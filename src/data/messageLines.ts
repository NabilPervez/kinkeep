import type { Tone } from '../types';

export type Kind = 'ask' | 'offer' | 'hi';
export interface Line { id: string; group: string; kind: Kind; text: string }

export const TONES: { id: Tone; label: string }[] = [
    { id: 'playful', label: 'Playful' },
    { id: 'warm', label: 'Warm' },
    { id: 'respectful', label: 'Respectful' },
    { id: 'professional', label: 'Professional' },
];

// {hi} = greeting with their name ("Hey Sam,"), {name} = first name, {word} = the word matched in the note.
//
// Only write what is true for anyone the line can be shown to. No "I saw something that reminded me
// of you", no guessing what they are up to, no saying it's been a while outside the "gap" group.
const COPY: Record<string, Record<Kind, string[]>> = {
    playful: {
        ask: [
            '{hi} what’s the latest?',
            '{hi} one good thing and one annoying thing from your week, go',
            'Rate your week out of 10, {name}',
            '{hi} anything good I should be watching?',
            '{name}, proof of life please',
        ],
        offer: [
            '{hi} food soon? You pick the place',
            '{name}, when are you free? Whoever picks the day doesn’t have to pick the food',
            '{hi} let’s make a plan. Weekday or weekend?',
            'Voice note catch-up, {name}? You send one, I send one',
            '{hi} ten minute call this week? I’ll keep it short',
        ],
        hi: [
            '{hi} no news, just saying hi',
            'This is your random hello, {name}. No reply needed',
            '{hi} hope your week is being nice to you',
            'Just checking in, {name}. Carry on',
            '{name}! That’s it, that’s the message',
        ],
    },
    warm: {
        ask: [
            '{hi} how are you, really?',
            '{hi} what’s been keeping you busy?',
            '{hi} how’s everyone at home?',
            '{hi} how’s your week going?',
            '{hi} how have you been lately?',
        ],
        offer: [
            '{hi} free for a call this week? Would be good to hear your voice',
            '{hi} want to get together soon? I can come to you',
            '{hi} is there anything you need a hand with?',
            '{hi} coffee or a walk sometime soon?',
            '{hi} I’d love to catch up properly. What day is good for you?',
        ],
        hi: [
            '{hi} no need to reply, just wanted to say hi',
            '{hi} hope this week is a gentle one',
            '{hi} just checking in on you. Write back whenever',
            '{hi} hope you’re doing well',
            '{hi} hope you get some proper rest this week',
        ],
    },
    respectful: {
        ask: [
            '{hi} how have you been? How is your health?',
            '{hi} how is the family?',
            '{hi} how are things with you these days?',
            '{hi} I wanted to ask how you are doing.',
            '{hi} what has been keeping you busy?',
        ],
        offer: [
            '{hi} I would love to come and see you. When is a good time?',
            '{hi} is there anything I can help you with?',
            '{hi} may I call you this week? What time suits you?',
            '{hi} would you like to have a meal together soon?',
            '{hi} please let me know if you need anything at all.',
        ],
        hi: [
            '{hi} I just wanted to check on you. No need to write back.',
            '{hi} I hope you and the family are well.',
            '{hi} I hope you have a restful week.',
            '{hi} I hope you are in good health.',
            '{hi} just a short message to say I hope all is well.',
        ],
    },
    professional: {
        ask: [
            '{hi} how are things going on your side?',
            '{hi} what are you working on these days?',
            '{hi} how is work treating you?',
            '{hi} how has the past month been for you?',
            '{hi} what’s keeping you busiest at the moment?',
        ],
        offer: [
            '{hi} would you have 15 minutes to catch up in the next couple of weeks?',
            '{hi} if there’s anything I can help with, I’m happy to.',
            '{hi} coffee sometime this month?',
            '{hi} is there anyone I could introduce you to who would be useful?',
            '{hi} happy to catch up by phone if that’s easier. Does any day suit?',
        ],
        hi: [
            '{hi} just saying hello. No reply needed.',
            '{hi} hope work is going well.',
            '{hi} hope you have a good week.',
            '{hi} just keeping in touch. I hope things are going well.',
            '{hi} a quick hello from me. I hope all is well with you.',
        ],
    },

    // Only when they are well past the rhythm you chose.
    gap: {
        ask: ['{hi} it’s been too long. How are you?', '{hi} it’s been a while. What have I missed?'],
        offer: [], // left empty on purpose: three ideas that all say "it's been a while" feel canned
        hi: [],
    },

    // Occasions
    birthday: {
        ask: ['Happy birthday, {name}! Doing anything good today?', 'Happy birthday, {name}! How are you celebrating?'],
        offer: ['Happy birthday, {name}! Let me take you out for food this week', 'Happy birthday, {name}! When can I call you?'],
        hi: ['Happy birthday, {name}! Hope today is a really good one', 'Happy birthday, {name}! Wishing you a great year'],
    },
    'eid-salaam': {
        ask: ['Eid mubarak, {name}! How are you spending the day?'],
        offer: ['Eid mubarak, {name}! Would love to see you over Eid. When are you free?'],
        hi: ['Eid mubarak to you and the family, {name}!', 'Eid mubarak, {name}! May Allah accept from us and from you'],
    },
    ramadan: {
        ask: ['{hi} how is your Ramadan going?', '{hi} how are the fasts going?'],
        offer: ['{hi} iftar together one evening?', '{hi} want to pray taraweeh together one night?'],
        hi: ['{hi} Ramadan mubarak to you and the family', '{hi} may Allah accept your fasts'],
    },
    jummah: {
        ask: [],
        offer: [],
        hi: ['{hi} Jummah mubarak', '{hi} Jummah mubarak to you and the family', '{hi} Jummah mubarak. May Allah put ease in your week'],
    },

    // Topics from your last note
    hard: {
        ask: ['{hi} how are you holding up?', '{hi} how have things been since we last talked?'],
        offer: ['{hi} is there anything I can take off your plate?', '{hi} I can call or come by, whatever is easier for you'],
        hi: ['{hi} no need to reply, just know I’m here', '{hi} thinking of you. You don’t have to write back'],
    },
    interview: { ask: ['{hi} any news on the interview?', '{hi} how are you feeling about the interview?'], offer: [], hi: [] },
    search: { ask: ['{hi} how’s the job search going?'], offer: ['{hi} can I help with the job search? Happy to read a CV or ask around'], hi: [] },
    job: { ask: ['{hi} how’s the new job treating you?', '{hi} are you settling in at the new job?'], offer: [], hi: [] },
    role: { ask: ['{hi} how’s the new role going?'], offer: [], hi: [] },
    exam: { ask: ['{hi} how are the exams going?', '{hi} any news on the exams?'], offer: [], hi: [] },
    wedding: { ask: ['{hi} how is everything with the wedding?'], offer: ['{hi} anything I can help with for the wedding?'], hi: [] },
    move: { ask: ['{hi} how’s everything with the move?', '{hi} are you settled in yet?'], offer: ['{hi} need a hand with anything for the move?'], hi: [] },
    trip: { ask: ['{hi} I’d love to hear about the {word}', '{hi} what’s the latest with the {word}?'], offer: [], hi: [] },
    project: { ask: ['{hi} how’s the {word} going?'], offer: ['{hi} can I help with the {word} at all?'], hi: [] },
    kids: { ask: ['{hi} how are the kids?'], offer: [], hi: [] },
    family: { ask: ['{hi} how’s your {word} doing?'], offer: [], hi: [] },
};

const KINDS: Kind[] = ['ask', 'offer', 'hi'];

// Ids are saved with sent messages. Add new lines at the end of a list so existing ids keep their meaning.
export const LINES: Line[] = Object.entries(COPY).flatMap(([group, kinds]) =>
    KINDS.flatMap(kind => kinds[kind].map((text, i) => ({ id: `${group}-${kind}-${i + 1}`, group, kind, text }))));
