import type { Contact, Greeting, Interaction, Tone } from '../types';
import { LINES, type Kind, type Line } from '../data/messageLines';

export interface Idea { id: string; kind: Kind; label: string; text: string }
export interface Topic { group: string; word: string }

const DAY = 86400000;
const KIND_LABEL: Record<Kind, string> = { ask: 'Ask', offer: 'Offer', hi: 'Just hi' };
const TOPIC_MAX_AGE = 180 * DAY;
const GENTLE_FOR = 60 * DAY; // no joking for this long after hard news

// ── What the app knows about how you talk to someone ─────────────────────────

const categoriesOf = (c: Contact): string[] => c.categories ?? (c.category ? [c.category] : []);

export const toneFor = (c: Contact): Tone =>
    c.tone ?? (categoriesOf(c).some(x => x === 'colleagues' || x === 'network') ? 'professional' : 'warm');

export const greetingFor = (c: Contact): Greeting =>
    c.greeting ?? (categoriesOf(c).includes('islamic') ? 'salaam' : 'hey');

const GREETING_WORD = /^(as+ala+m[uo]? ?'?alaikum|salaa?ms?|hey+|hi|hello|yo)\b/i;

/** Picks up lowercase writing and a usual greeting from what you actually sent this person. */
export const learnStyle = (history: Interaction[]): { lowercase: boolean; greeting?: string } => {
    const messages = history.map(h => h.message?.trim()).filter((m): m is string => Boolean(m)).slice(0, 5);
    if (messages.length < 3) return { lowercase: false };

    const mostly = (n: number) => n > messages.length / 2;
    const lowercase = mostly(messages.filter(m => /^[a-z]/.test(m)).length);
    const greetings = messages.map(m => m.match(GREETING_WORD)?.[0].toLowerCase());
    const greeting = greetings.find(g => g && mostly(greetings.filter(x => x === g).length));
    return greeting ? { lowercase, greeting } : { lowercase };
};

// ── Notes ────────────────────────────────────────────────────────────────────

// First match wins, so hard news beats everything and "job interview" isn't read as a new job.
const TOPICS: [group: string, pattern: RegExp][] = [
    ['hard', /\b(died|death|passed away|funeral|janazah|cancer|surgery|hospital|miscarriage|divorc\w*|separated|broke up|laid off|lost (his|her|their|the)?\s?job|got fired|sick|ill|depress\w*|griev\w*|grief|struggling|hard time|rough time|burn(t|ed)? out)\b/i],
    ['', /\b(cancell?ed|called off|quit|ended|fell through|no longer|not|didn['’]?t|won['’]?t)\b/i], // unclear, so stay out of it
    ['interview', /\binterviews?\b/i],
    ['search', /\b(job (hunt\w*|search\w*)|(looking|searching|applying) for (a |new )*(job|work)s?)\b/i],
    ['job', /\bnew job\b/i],
    ['role', /\b(promot\w+|new (role|position))\b/i],
    ['exam', /\b(exams?|finals|midterms)\b/i],
    ['wedding', /\b(wedding|getting married|engaged|nikah)\b/i],
    ['move', /\b(moving (to|house|home|out|in|into)|new (house|home|apartment|flat|place))\b/i],
    ['trip', /\b(trip|umrah|hajj|vacation|holiday)\b/i],
    ['project', /\b(business|startup|project|thesis|renovation|garden|course)\b/i],
    ['kids', /\b(kids|children)\b/i],
    ['family', /\b(daughter|son|baby|wife|husband|brother|sister|mom|mum|dad|mother|father)\b/i],
];

/** What a note is about, if it's clear enough to mention. Notes about yourself are left alone. */
export const findTopic = (note: string): Topic | undefined => {
    if (/\b(my|me|i)\b/i.test(note)) return undefined;
    for (const [group, pattern] of TOPICS) {
        const match = note.match(pattern);
        if (match) return group ? { group, word: match[0].toLowerCase() } : undefined;
    }
    return undefined;
};

/** The latest thing you wrote down about your last conversation. */
export const lastNote = (c: Contact): { text: string; date: number } | undefined => {
    const logged = c.interactions?.find(h => h.note);
    const note = logged && { text: logged.note!, date: logged.date };
    if (!c.recall) return note;
    return note && note.date > c.recall.date ? note : c.recall;
};

// "How's your dad doing?" reads oddly when the person is your mom.
const isRelative = (c: Contact) => /^(mom|mum|mama|mummy|ammi|dad|baba|abbu|papa|grand\w+|nani|nana|dadi|dada)\b/i.test(c.firstName);

// ── Occasions ────────────────────────────────────────────────────────────────

const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric' });

const occasionFor = (c: Contact, now: number): string | undefined => {
    const today = new Date(now);
    const monthDay = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    if (c.birthday?.slice(-5) === monthDay) return 'birthday';
    if (greetingFor(c) !== 'salaam') return undefined;

    const parts = hijri.formatToParts(today);
    const part = (type: string) => Number(parts.find(p => p.type === type)?.value);
    const month = part('month'), day = part('day');
    if ((month === 10 && day <= 3) || (month === 12 && day >= 10 && day <= 13)) return 'eid-salaam';
    if (month === 9) return 'ramadan';
    return today.getDay() === 5 ? 'jummah' : undefined;
};

// ── Choosing and writing ─────────────────────────────────────────────────────

const usableName = (c: Contact) => (/\p{L}/u.test(c.firstName) && !c.firstName.includes('@') ? c.firstName.trim() : '');

const greetingText = (c: Contact, learned?: string): string => {
    const tone = toneFor(c);
    if (learned && !c.greeting) return learned.charAt(0).toUpperCase() + learned.slice(1);
    const formal = tone === 'respectful' || tone === 'professional';
    if (greetingFor(c) === 'salaam') return formal ? 'Assalamu alaikum' : 'Salaam';
    return tone === 'respectful' ? 'Hello' : tone === 'professional' ? 'Hi' : 'Hey';
};

const write = (text: string, c: Contact, word = ''): string => {
    const name = usableName(c);
    const style = learnStyle(c.interactions ?? []);
    let out = text.replace('{hi}', `${greetingText(c, style.greeting)}${name && ' {name}'},`).replace('{word}', word);
    if (!name) out = out.replace(/^\{name\}[,!] ?/, '').replaceAll(', {name}', '').replace(/^\p{Ll}/u, l => l.toUpperCase());
    if (style.lowercase) out = out.toLowerCase().replaceAll('allah', 'Allah').replace(/\.$/, '');
    return out.replaceAll('{name}', () => name);
};

// Different people start at different places in a list, so two friends don't open with the same line.
const startAt = (id: string): number => [...id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9973, 7);

export interface IdeaOptions {
    now?: number;
    round?: number;                 // 0 = first set, 1 = "More ideas", ...
    usedThisWeek?: Set<string>;     // lines sent to other people in the last week
}

/** Three different messages to choose from: a question, an offer and a plain hello. */
export const messageIdeas = (c: Contact, { now = Date.now(), round = 0, usedThisWeek = new Set() }: IdeaOptions = {}): Idea[] => {
    const history = c.interactions ?? [];
    const lastUsed = new Map<string, number>();
    history.forEach(h => { if (h.lineId && !lastUsed.has(h.lineId)) lastUsed.set(h.lineId, h.date); });
    const sentSince = (group: string, since: number) =>
        history.some(h => h.date >= since && h.lineId?.replace(/-(ask|offer|hi)-\d+$/, '') === group);

    const occasion = occasionFor(c, now);
    const special = occasion && !sentSince(occasion, now - 5 * DAY) ? occasion : undefined;

    const note = lastNote(c);
    const found = note && now - note.date < TOPIC_MAX_AGE ? findTopic(note.text) : undefined;
    const topic = found && !sentSince(found.group, note!.date) && !(found.group === 'family' && isRelative(c)) ? found : undefined;

    const hadHardNews = [...history.map(h => ({ text: h.note ?? '', date: h.date })), ...(c.recall ? [c.recall] : [])]
        .some(n => now - n.date < GENTLE_FOR && findTopic(n.text)?.group === 'hard');
    const tone = hadHardNews && toneFor(c) === 'playful' ? 'warm' : toneFor(c);

    const wait = now - c.lastContacted;
    const isGap = c.lastContacted > 0 && wait > Math.max(60 * DAY, 1.5 * c.frequencyDays * DAY);

    // Best first. Hard news and big occasions are never mixed with everyday lines.
    const groups = special === 'birthday' || special === 'eid-salaam' ? [special]
        : topic?.group === 'hard' ? ['hard']
        : [topic?.group, special, isGap ? 'gap' : undefined, tone].filter((g): g is string => Boolean(g));
    const isExclusive = groups.length === 1 && groups[0] !== tone;

    const poolFor = (kind: Kind): Line[] => {
        const all = groups.flatMap(group => {
            const lines = LINES.filter(l => l.group === group && l.kind === kind);
            const offset = lines.length ? startAt(c.id + kind) % lines.length : 0;
            return [...lines.slice(offset), ...lines.slice(0, offset)];
        });
        const unused = all.filter(l => !lastUsed.has(l.id));
        // Everyone should be able to get "Eid mubarak", so occasions ignore what others were sent.
        const fresh = isExclusive ? unused : unused.filter(l => !usedThisWeek.has(l.id));
        if (fresh.length) return fresh;
        if (unused.length) return unused;
        return [...all].sort((a, b) => lastUsed.get(a.id)! - lastUsed.get(b.id)!); // longest ago first
    };

    return (['ask', 'offer', 'hi'] as const).map(kind => {
        const pool = poolFor(kind);
        const line = pool[round % pool.length];
        return { id: line.id, kind, label: KIND_LABEL[kind], text: write(line.text, c, topic?.word) };
    });
};

// ── Replies ──────────────────────────────────────────────────────────────────

type Reply = [label: string, text: string];

const ASK_CARE_SPACE = ['Ask', 'Offer', 'Give space'];
const labelled = (labels: string[], texts: string[]): Reply[] => texts.map((t, i) => [labels[i], t]);

// First match wins: loss, then trouble, then good news, so "didn't get the job" is never congratulated.
const REPLIES: [id: string, pattern: RegExp, replies: Reply[]][] = [
    ['loss', /\b(passed away|died|funeral|janazah|inna lillah\w*)\b/i, labelled(ASK_CARE_SPACE, [
        'I’m so sorry, {name}. How are you holding up?',
        'I’m so sorry, {name}. Can I call you, or come by?',
        'I’m so sorry, {name}. No need to reply, I’m here',
    ])],
    ['trouble', /\b(sick|exhausted|tired|stress\w*|overwhelm\w*|struggl\w*|hospital|surgery|laid off|fired|rejected|failed|didn['’]?t get (it|in|the|accepted|picked)|worried|sad|rough|hard (day|week|month|time)|not (great|good|doing well))\b/i, labelled(ASK_CARE_SPACE, [
        'That sounds hard. How are you holding up?',
        'That sounds like a lot. Want to talk, or want a distraction?',
        'That’s a lot. No need to reply, I’m around if you need me',
    ])],
    ['good', /\b(got (the|a) (job|offer|promotion|place)|got (in|engaged|married|accepted|promoted)|promoted|i passed|we passed|expecting|had (a|the|our) baby|great news|good news)\b/i, [
        ['Ask', 'Congratulations! Tell me everything'],
        ['Offer', 'Congratulations! We have to celebrate. When are you free?'],
        ['Short', 'Congratulations, {name}! So happy for you'],
    ]],
    ['invite', /\b(want to|wanna|let['’]?s|(are )?you free|come over|join us|up for)\b/i, [
        ['Yes', 'Yes, I’m in. What time?'],
        ['Another day', 'I’d love to, but I can’t that day. Could we do another one?'],
        ['Not sure yet', 'Sounds good. Let me check and get back to you'],
    ]],
    ['late', /\b(sorry .*(late|reply|replying|slow|busy|disappear\w*)|been (so |really |super )?busy)\b/i, [
        ['Ask', 'No worries at all. How have you been?'],
        ['Offer', 'All good. Want to catch up when things calm down?'],
        ['Short', 'No rush, ever. Good to hear from you'],
    ]],
    ['thanks', /\b(thanks?|thank you|thx|jazak\w*|appreciate)\b/i, [
        ['Ask', 'Anytime. How’s everything else?'],
        ['Offer', 'Of course. Shout if you need anything else'],
        ['Short', 'Anytime, {name}'],
    ]],
    ['how', /\b(how (are|r) (you|u)|how['’]?s (it going|everything|life)|how have you been|what['’]?s up|wbu|hbu)\b/i, [
        ['Ask', 'Good to hear from you! How are things with you?'],
        ['Offer', 'Good to hear from you! Easier to tell you on a call. Free this week?'],
        ['Short', 'Thanks for asking, {name}. Good to hear from you'],
    ]],
];

const SALAAM = /\b(as+ala+m\w*|salaa?ms?)\b/i;

/** Ways to answer a message they sent. Empty when nothing useful fits. Their message is never saved. */
export const replyIdeas = (theirs: string, c: Contact, { now = Date.now() }: { now?: number } = {}): Idea[] => {
    const match = REPLIES.find(([, pattern]) => pattern.test(theirs));
    if (!match) return [];
    const prefix = SALAAM.test(theirs) && !c.interactions?.some(h => h.date > now - DAY / 2 && /^wa/i.test(h.message ?? ''))
        ? 'Wa alaikum salaam! ' : '';
    return match[2].map(([label, text], i) => ({
        id: `reply-${match[0]}-${i + 1}`,
        kind: (['ask', 'offer', 'hi'] as const)[i],
        label,
        text: write(prefix + text, c),
    }));
};
