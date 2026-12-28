import type { Tone } from '../types';

export type Kind = 'ask' | 'offer' | 'hi';
export interface Line { id: string; group: string; kind: Kind; text: string }

export const TONES: { id: Tone; label: string }[] = [
    { id: 'playful', label: 'Playful' },
    { id: 'warm', label: 'Warm' },
    { id: 'respectful', label: 'Respectful' },
    { id: 'professional', label: 'Professional' },
];

// {hi} = greeting with their name ("Hey Sam"), {name} = first name, {word} = the word matched in the note.
//
// Voice (Nabil, 2026-12-28): warm, casual, confident. Short sentences that see how people are.
// Say "Let’s get food", not "would you maybe like to". Never apologise for writing or say not to reply.
//
// Only write what is true for anyone the line can be shown to. No "I saw something that reminded me
// of you", no "brother" (we don't know), no saying it's been a while outside the "gap" group.
const COPY: Record<string, Record<Kind, string[]>> = {
    playful: {
        ask: ['Sup {name}?', '{hi}! What’s good?', 'Yo {name}! What’s new?', '{hi}! How’s life treating you?', '{hi}! Talk to me. How’ve you been?'],
        offer: [
            '{hi}! Let’s link up. When are you free?',
            '{hi}! Food soon? You pick the spot',
            '{name}! We need to hang. What day works?',
            '{hi}! Coffee soon? Let’s make it happen',
            '{hi}! Call me this week. Let’s catch up',
        ],
        hi: [
            '{name}! Hope you’re good',
            '{hi}! Just saying what’s up',
            '{hi}! Checking in. You good?',
            '{hi}! Hope the week’s treating you right',
            '{hi}! Decided to hit you up. Hope life’s good',
        ],
    },
    warm: {
        ask: ['{hi}! How are you?', '{hi}! How’ve you been?', '{hi}! How’s everything going?', '{hi}! How’s the family?', '{hi}! How’s your week going?'],
        offer: [
            '{hi}! Let’s catch up soon. When are you free?',
            '{hi}! Let’s get food soon. What day works?',
            '{hi}! Coffee this week? Would be great to see you',
            '{hi}! Got time for a call this week?',
            '{hi}! Need anything? I’m here',
        ],
        hi: [
            '{hi}! Just checking in. Hope you’re good',
            '{hi}! Decided to reach out. Hope life’s good',
            '{hi}! Hope you’re doing great',
            '{hi}! Hope you and the family are well',
            '{hi}! Wanted to see how you’re doing',
        ],
    },
    respectful: {
        ask: [
            '{hi}! How are you? How is the family?',
            '{hi}! How have you been?',
            '{hi}! How is your health?',
            '{hi}! How is everything with you?',
            '{hi}! How is everyone at home?',
        ],
        offer: [
            '{hi}! I would love to see you. When is a good time?',
            '{hi}! Can I call you this week?',
            '{hi}! Do you need anything? I am happy to help.',
            '{hi}! Let’s have a meal together soon. What day is good?',
            '{hi}! I would love to catch up. When are you free?',
        ],
        hi: [
            '{hi}! Just checking in on you. I hope you are well.',
            '{hi}! I hope you and the family are well.',
            '{hi}! I hope you are in good health.',
            '{hi}! I hope your week is going well.',
            '{hi}! I wanted to say hello. I hope all is well.',
        ],
    },
    professional: {
        ask: ['{hi}! How’s work going?', '{hi}! How are things?', '{hi}! How’s everything on your end?', '{hi}! What are you working on these days?', '{hi}! How’s work treating you?'],
        offer: [
            '{hi}! Let’s catch up. Got 15 minutes this week?',
            '{hi}! Let’s grab coffee this month. What day works?',
            '{hi}! Let’s get lunch soon. When are you free?',
            '{hi}! Quick call soon? Would be good to catch up',
            '{hi}! Anything I can help you with?',
        ],
        hi: [
            '{hi}! Just checking in. Hope work is going well',
            '{hi}! Decided to reach out. Hope all is well',
            '{hi}! Hope you’re having a good week',
            '{hi}! Wanted to say hello. Hope you’re doing well',
            '{hi}! Hope things are going great on your end',
        ],
    },

    // Mixed in for people you greet with salaam.
    salaam: {
        ask: ['{hi}! How are you? How’s the family?', '{hi}! How’s everything? All good insha’Allah?'],
        offer: ['{hi}! Let’s meet up soon insha’Allah. When are you free?', '{hi}! Let’s get food soon insha’Allah. What day works?'],
        hi: ['{hi}! Hope you and the family are well insha’Allah', '{hi}! Checking in on you. May Allah bless your week'],
    },

    // Only when they are well past the rhythm you chose.
    gap: {
        ask: ['{hi}! Been too long. How are you?', '{hi}! It’s been a while. How’s life?'],
        offer: [], // left empty on purpose: three ideas that all say "it's been a while" feel canned
        hi: [],
    },

    // Occasions
    birthday: {
        ask: ['Happy birthday {name}! What’s the plan today?', 'Happy birthday {name}! How are you celebrating?'],
        offer: ['Happy birthday {name}! Let’s celebrate soon. When are you free?', 'Happy birthday {name}! When can I call you?'],
        hi: ['Happy birthday {name}! Hope it’s a great one', 'Happy birthday {name}! Have the best day'],
    },
    'eid-salaam': {
        ask: ['Eid mubarak {name}! How’s your Eid going?'],
        offer: ['Eid mubarak {name}! Let’s meet up. When are you free?'],
        hi: ['Eid mubarak {name}! Love to you and the family', 'Eid mubarak {name}! May Allah accept from us and you'],
    },
    ramadan: {
        ask: ['{hi}! How’s your Ramadan going?', '{hi}! How are the fasts going?'],
        offer: ['{hi}! Let’s do iftar together soon insha’Allah', '{hi}! Let’s pray taraweeh together one night'],
        hi: ['{hi}! Ramadan mubarak to you and the family', '{hi}! May Allah accept your fasts'],
    },
    jummah: {
        ask: ['{hi}! Jummah mubarak! How was your week?'],
        offer: [],
        hi: ['{hi}! Jummah mubarak', '{hi}! Jummah mubarak to you and the family'],
    },

    // Topics from your last note. "hard" is the one place it's right to say they needn't answer.
    hard: {
        ask: ['{hi}. How are you holding up?', '{hi}. How are you doing? How’s the family?'],
        offer: ['{hi}. What do you need? I’m here', '{hi}. I can call or come by. Whatever’s easier'],
        hi: ['{hi}. Thinking of you. I’m here', '{hi}. No need to reply. Just know I’m here'],
    },
    interview: { ask: ['{hi}! Any news on the interview?', '{hi}! How are you feeling about the interview?'], offer: [], hi: [] },
    search: { ask: ['{hi}! How’s the job search going?'], offer: ['{hi}! How can I help with the job search?'], hi: [] },
    job: { ask: ['{hi}! How’s the new job?', '{hi}! How are you settling in at work?'], offer: [], hi: [] },
    role: { ask: ['{hi}! How’s the new role?'], offer: [], hi: [] },
    exam: { ask: ['{hi}! How are the exams going?', '{hi}! Any news on the exams?'], offer: [], hi: [] },
    wedding: { ask: ['{hi}! How’s everything with the wedding?'], offer: ['{hi}! Need any help with the wedding?'], hi: [] },
    move: { ask: ['{hi}! How’s the move going?', '{hi}! You settled in yet?'], offer: ['{hi}! Need a hand with the move?'], hi: [] },
    trip: { ask: ['{hi}! Tell me about the {word}', '{hi}! What’s the latest on the {word}?'], offer: [], hi: [] },
    project: { ask: ['{hi}! How’s the {word} going?'], offer: ['{hi}! Need any help with the {word}?'], hi: [] },
    kids: { ask: ['{hi}! How are the kids?'], offer: [], hi: [] },
    family: { ask: ['{hi}! How’s your {word} doing?'], offer: [], hi: [] },
};

const KINDS: Kind[] = ['ask', 'offer', 'hi'];

// Ids are saved with sent messages. Add new lines at the end of a list so existing ids keep their meaning.
// Numbers start at 101 because 1 to 5 were the old wording, before 1.4.1.
export const LINES: Line[] = Object.entries(COPY).flatMap(([group, kinds]) =>
    KINDS.flatMap(kind => kinds[kind].map((text, i) => ({ id: `${group}-${kind}-${i + 101}`, group, kind, text }))));
