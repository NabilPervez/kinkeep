import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useLive } from '../db/useLive';
import { db } from '../db/db';
import { TEMPLATE_CATEGORIES } from '../constants';
import { ActionRow } from '../components/ActionRow';
import { MessageField } from '../components/MessageField';
import { PageHeader } from '../components/PageHeader';
import { Sheet } from '../components/Sheet';
import { WriteForGroups } from '../components/WriteForGroups';
import { useHoldUpdates } from '../utils/updates';
import { sounds } from '../utils/sounds';
import type { Template } from '../types';

const labelOf = (id: string) => TEMPLATE_CATEGORIES.find(c => c.id === id)?.label ?? 'Other';

/** Shows {NAME} as a word, so a message reads the way it will be sent. */
const Readable: React.FC<{ text: string }> = ({ text }) => (
    <>{text.split('{NAME}').map((part, i) => <React.Fragment key={i}>{i > 0 && <span className="text-gem-emerald font-medium">Name</span>}{part}</React.Fragment>)}</>
);

export const Templates: React.FC = () => {
    const [filter, setFilter] = useState('all');
    const [draft, setDraft] = useState<Template | null>(null); // the message being written or changed
    const [isNew, setIsNew] = useState(false);
    const [writing, setWriting] = useState(false);
    const [more, setMore] = useState(false);
    const [error, setError] = useState<string | null>(null);
    useHoldUpdates();

    const saved = useLive(() => db.templates.toArray());
    const templates = saved ?? [];
    const groups = TEMPLATE_CATEGORIES.filter(c => templates.some(t => t.category === c.id));
    const active = groups.some(g => g.id === filter) ? filter : 'all';
    const shown = templates.filter(t => active === 'all' || t.category === active);

    const startNew = () => {
        const category = active === 'all' ? 'friends' : active as Template['category'];
        setIsNew(true);
        setDraft({ id: uuidv4(), category, text: '', isDefault: false });
        sounds.play('click');
    };

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!draft?.text.trim()) return;
        await db.templates.put({ ...draft, text: draft.text.trim() });
        sounds.play('success');
        setDraft(null);
    };

    const remove = async () => {
        if (!draft || !confirm('Delete this message?')) return;
        await db.templates.delete(draft.id);
        sounds.play('delete');
        setDraft(null);
    };

    const exportAll = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(templates, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'kinkeep_templates.json';
        link.click();
        URL.revokeObjectURL(url);
        setMore(false);
    };

    const importFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setMore(false);
        setError(null);
        try {
            const imported: unknown = JSON.parse(await file.text());
            if (!Array.isArray(imported)) throw new Error('not a list');
            await db.templates.bulkAdd(imported.map(t => ({ ...t, id: uuidv4() }))); // new ids, so nothing is replaced
            sounds.play('success');
        } catch (err) {
            console.error(err);
            setError('That file isn’t a KinKeep messages file.');
        }
    };

    return (
        <div className="flex-1 flex flex-col min-w-0">
            <PageHeader title="Messages." rest="Yours to reuse.">
                <button type="button" onClick={() => setMore(true)} className="kk-icon-btn" aria-label="More">
                    <span className="material-symbols-outlined" aria-hidden>more_horiz</span>
                </button>
            </PageHeader>

            <main className="px-5 pb-10 flex flex-col gap-5">
                <div className="flex gap-2">
                    <button type="button" onClick={startNew} className="kk-btn-primary h-12 flex-1 text-sm">Write a message</button>
                    <button type="button" onClick={() => setWriting(true)} className="kk-btn-ghost h-12 flex-1 text-sm">One for each group</button>
                </div>
                {error && <p role="alert" className="text-sm text-gem-ruby">{error}</p>}

                {groups.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5" role="group" aria-label="Show messages for">
                        {[{ id: 'all', label: 'All' }, ...groups].map(g => (
                            <button key={g.id} type="button" aria-pressed={active === g.id} onClick={() => { setFilter(g.id); sounds.play('pop'); }} className="kk-choice">{g.label}</button>
                        ))}
                    </div>
                )}

                {saved?.length === 0 && <p className="text-muted">No messages yet. Write one you send often, and it’s ready next time you text someone.</p>}
                {shown.length > 0 && (
                    <ul className="kk-list">
                        {shown.map(t => (
                            <li key={t.id}>
                                <button type="button" onClick={() => { setIsNew(false); setDraft(t); sounds.play('click'); }} className="kk-row py-4">
                                    <span className="flex-1 min-w-0">
                                        <span className="block break-words"><Readable text={t.text} /></span>
                                        <span className="block text-sm text-muted mt-1">{labelOf(t.category)}</span>
                                    </span>
                                    <span className="material-symbols-outlined text-faint text-[20px]" aria-hidden>edit</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </main>

            {draft && (
                <Sheet title={isNew ? 'New message' : 'Edit message'} onClose={() => setDraft(null)}>
                    <form onSubmit={save} className="flex flex-col gap-5">
                        <MessageField label="Message" value={draft.text} onChange={text => setDraft({ ...draft, text })} autoFocus={isNew} />
                        <label>
                            <span className="kk-label">Who it’s for</span>
                            <select value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value as Template['category'] })} className="kk-field">
                                {TEMPLATE_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                            </select>
                        </label>
                        <div className="flex gap-2">
                            {!isNew && <button type="button" onClick={remove} className="kk-btn-ghost h-12 px-5 !text-gem-ruby">Delete</button>}
                            <button disabled={!draft.text.trim()} className="kk-btn-primary h-12 flex-1 disabled:opacity-40">Save message</button>
                        </div>
                    </form>
                </Sheet>
            )}

            {more && (
                <Sheet title="Messages file" onClose={() => setMore(false)}>
                    <div className="kk-list">
                        <ActionRow icon="download" title="Save messages to a file" onClick={exportAll} disabled={templates.length === 0} />
                        <ActionRow icon="upload" title="Add messages from a file">
                            <input type="file" accept=".json" className="sr-only" onChange={importFile} />
                        </ActionRow>
                    </div>
                </Sheet>
            )}

            {writing && <WriteForGroups onClose={() => setWriting(false)} />}
        </div>
    );
};
