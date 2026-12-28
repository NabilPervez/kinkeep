import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/db';
import { TEMPLATE_CATEGORIES } from '../constants';
import { sounds } from '../utils/sounds';
import type { Template } from '../types';
import { MessageField } from './MessageField';
import { PageHeader } from './PageHeader';

type GroupId = Template['category'];

const EXAMPLES: Record<GroupId, string> = {
    islamic: 'Salaam {NAME}, hope you’re doing well. How’s the family?',
    friends: 'Hey {NAME}, it’s been a while. What’s new with you?',
    colleagues: 'Hi {NAME}, how’s work going?',
    network: 'Hi {NAME}, what are you working on these days?',
    other: 'Hi {NAME}, you came to mind today. How are you?',
    birthday: 'Happy birthday {NAME}! Hope it’s a great one.',
};

/** Goes through the groups one at a time and saves a message for each one you write. */
export const WriteForGroups: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [step, setStep] = useState(0);
    const [texts, setTexts] = useState<Partial<Record<GroupId, string>>>({});
    const [error, setError] = useState(false);

    const group = TEMPLATE_CATEGORIES[step];
    const text = texts[group.id] ?? '';
    const written = TEMPLATE_CATEGORIES.filter(c => texts[c.id]?.trim());
    const last = step === TEMPLATE_CATEGORIES.length - 1;

    const close = () => {
        if (written.length === 0 || confirm('Close without saving what you wrote?')) onClose();
    };

    const next = async () => {
        if (!last) {
            setStep(step + 1);
            sounds.play('click');
            return;
        }
        try {
            await db.templates.bulkAdd(written.map(c => ({ id: uuidv4(), category: c.id, text: texts[c.id]!.trim(), isDefault: false })));
            sounds.play('success');
            onClose();
        } catch (err) {
            console.error(err);
            setError(true);
        }
    };

    const nextLabel = !last
        ? (text.trim() ? 'Next group' : 'Skip this group')
        : written.length === 0 ? 'Close' : `Save ${written.length} ${written.length === 1 ? 'message' : 'messages'}`;

    return (
        <div className="kk-screen fixed inset-0 z-[1001] bg-white flex flex-col" role="dialog" aria-modal="true" aria-label="Write a message for each group">
            <div key={group.id} className="flex-1 min-h-0 overflow-y-auto">
                <div className="max-w-xl mx-auto pb-6">
                    <PageHeader title={`${group.label}.`} rest={`${step + 1} of ${TEMPLATE_CATEGORIES.length}`} onBack={close} backIcon="close" />
                    <div className="px-5">
                        <MessageField
                            label={group.id === 'birthday' ? 'What do you text on their birthday?' : 'What do you text to say hello?'}
                            value={text}
                            onChange={value => setTexts({ ...texts, [group.id]: value })}
                            suggestion={EXAMPLES[group.id]}
                            autoFocus
                        />
                    </div>
                </div>
            </div>
            <div className="shrink-0 border-t border-hairline pb-safe">
                <div className="max-w-xl mx-auto px-5 py-3">
                    {error && <p role="alert" className="text-sm text-gem-ruby mb-2">Those didn’t save. Try again.</p>}
                    <div className="flex gap-2">
                        {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="kk-btn-ghost h-12 px-6">Back</button>}
                        <button type="button" onClick={last && written.length === 0 ? onClose : next} className="kk-btn-primary h-12 flex-1">{nextLabel}</button>
                    </div>
                </div>
            </div>
        </div>
    );
};
