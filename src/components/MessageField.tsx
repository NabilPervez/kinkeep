import React, { useId, useRef } from 'react';
import { useLive } from '../db/useLive';
import { db } from '../db/db';
import { insertName } from '../utils/insertName';

interface MessageFieldProps {
    label: string;
    value: string;
    onChange: (text: string) => void;
    /** Offered while the box is empty. */
    suggestion?: string;
    autoFocus?: boolean;
}

/** Writes a reusable message. The name goes in with a button, so nobody has to type {NAME}. */
export const MessageField: React.FC<MessageFieldProps> = ({ label, value, onChange, suggestion, autoFocus }) => {
    const id = useId();
    const box = useRef<HTMLTextAreaElement>(null);
    const example = useLive(() => db.contacts.filter(c => !c.isSystem && !c.isArchived).first())?.firstName ?? 'Sam';

    const addName = () => {
        const el = box.current;
        if (!el) return;
        const next = insertName(value, el.selectionStart, el.selectionEnd);
        onChange(next.text);
        requestAnimationFrame(() => {
            el.focus();
            el.setSelectionRange(next.cursor, next.cursor);
        });
    };

    return (
        <div>
            <label htmlFor={id} className="kk-label">{label}</label>
            <textarea id={id} ref={box} value={value} onChange={e => onChange(e.target.value)} autoFocus={autoFocus} rows={4} className="kk-textarea" />
            <div className="flex flex-wrap gap-2 mt-2">
                <button type="button" onClick={addName} className="kk-choice">
                    <span className="material-symbols-outlined text-[18px] mr-1.5" aria-hidden>person</span>Add their name
                </button>
                {suggestion && !value.trim() && (
                    <button type="button" onClick={() => onChange(suggestion)} className="kk-choice">Use an example</button>
                )}
            </div>
            {value.includes('{NAME}') && (
                <p className="text-sm text-muted mt-3 break-words">{example} would get: {value.split('{NAME}').join(example)}</p>
            )}
        </div>
    );
};
