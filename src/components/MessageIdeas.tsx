import React, { useState } from 'react';
import { useLive } from '../db/useLive';
import clsx from 'clsx';
import { db } from '../db/db';
import { TONES } from '../data/messageLines';
import { greetingFor, lastNote, messageIdeas, replyIdeas, toneFor, type Idea } from '../utils/messageIdeas';
import type { Contact, Greeting, Tone } from '../types';

interface MessageIdeasProps {
    contact: Contact;
    pickedId?: string;
    onPick: (idea: Idea) => void;
}

const DAY = 86400000;

/** Three things you could say, or ways to answer a message they sent. */
export const MessageIdeas: React.FC<MessageIdeasProps> = ({ contact, pickedId, onPick }) => {
    const [openedAt] = useState(() => Date.now());
    const [round, setRound] = useState(0);
    const [replying, setReplying] = useState(false);
    const [theirs, setTheirs] = useState(''); // their message stays on this screen and is never saved
    const [recall, setRecall] = useState('');

    const usedThisWeek = useLive(async () => {
        const others = await db.contacts.filter(c => c.id !== contact.id).toArray();
        return new Set(others.flatMap(c => (c.interactions ?? [])
            .filter(i => i.lineId && i.date > openedAt - 7 * DAY)
            .map(i => i.lineId!)));
    }, [contact.id, openedAt]);

    // Wait for the lookup so the ideas don't change under your thumb.
    if (!usedThisWeek) return null;

    const ideas = replying
        ? (theirs.trim() ? replyIdeas(theirs, contact, { now: openedAt }) : [])
        : messageIdeas(contact, { now: openedAt, round, usedThisWeek });

    const note = lastNote(contact);
    const needsRecall = !note || openedAt - note.date > 60 * DAY;

    const saveRecall = (e: React.FormEvent) => {
        e.preventDefault();
        if (!recall.trim()) return;
        db.contacts.update(contact.id, { recall: { text: recall.trim(), date: Date.now() } });
        setRecall('');
        setRound(0);
    };

    return (
        <section aria-labelledby="ideas-title" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
                <h2 id="ideas-title" className="text-base font-semibold">{replying ? 'Reply ideas' : 'Ideas'}</h2>
                <button type="button" onClick={() => setReplying(r => !r)} className="h-11 -my-2 text-sm font-medium text-gem-emerald">
                    {replying ? 'Back to ideas' : 'Reply to their message'}
                </button>
            </div>

            {replying && (
                <div>
                    <textarea
                        autoFocus
                        value={theirs}
                        onChange={e => setTheirs(e.target.value)}
                        aria-label={`What ${contact.firstName} wrote`}
                        placeholder={`Paste what ${contact.firstName} wrote`}
                        rows={2}
                        className="kk-textarea"
                    />
                    <p className="text-xs text-muted mt-1">Read on your phone only, and not saved.</p>
                </div>
            )}

            <div aria-live="polite">
                {ideas.length > 0 && (
                    <ul className="kk-list">
                        {ideas.map(idea => {
                            const picked = idea.id === pickedId;
                            return (
                                <li key={idea.kind}>
                                    <button
                                        type="button"
                                        aria-pressed={picked}
                                        onClick={() => onPick(idea)}
                                        className="kk-row py-4"
                                    >
                                        <span className="flex-1 min-w-0">
                                            <span className={clsx('block break-words', picked && 'text-gem-emerald font-medium')}>{idea.text}</span>
                                            <span className="block text-sm text-muted mt-1">{idea.label}</span>
                                        </span>
                                        {picked && <span className="material-symbols-outlined text-gem-emerald" aria-hidden>check</span>}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
                {replying && theirs.trim() && ideas.length === 0 && (
                    <p className="text-sm text-muted">No good idea for this one. It’s better in your own words.</p>
                )}
            </div>

            {!replying && (
                <>
                    <button type="button" onClick={() => setRound(r => r + 1)} className="kk-btn-ghost h-11 text-sm">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden>refresh</span>More ideas
                    </button>

                    {needsRecall && (
                        <form onSubmit={saveRecall} className="flex gap-2">
                            <input
                                value={recall}
                                onChange={e => setRecall(e.target.value)}
                                aria-label="What did you last talk about?"
                                placeholder="What did you last talk about?"
                                className="flex-1 min-w-0 h-11 rounded-full glass-input px-4 text-base"
                            />
                            <button disabled={!recall.trim()} className="kk-btn-ghost h-11 px-4 text-sm disabled:opacity-40">Use</button>
                        </form>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs text-muted">
                            How you talk
                            <select
                                value={toneFor(contact)}
                                onChange={e => { db.contacts.update(contact.id, { tone: e.target.value as Tone }); setRound(0); }}
                                className="mt-1 w-full h-11 px-3 rounded-full glass-input text-sm font-medium text-ink"
                            >
                                {TONES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                            </select>
                        </label>
                        <label className="text-xs text-muted">
                            Greeting
                            <select
                                value={greetingFor(contact)}
                                onChange={e => { db.contacts.update(contact.id, { greeting: e.target.value as Greeting }); setRound(0); }}
                                className="mt-1 w-full h-11 px-3 rounded-full glass-input text-sm font-medium text-ink"
                            >
                                <option value="hey">Hey / Hi</option>
                                <option value="salaam">Salaam</option>
                            </select>
                        </label>
                    </div>
                </>
            )}
        </section>
    );
};
