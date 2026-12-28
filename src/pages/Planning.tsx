import React, { useState, useEffect } from 'react';
import { useLive } from '../db/useLive';
import { db } from '../db/db';
import { sounds } from '../utils/sounds';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { DAYS_OF_WEEK, CATEGORIES, FREQUENCIES } from '../constants';
import type { Contact } from '../types';

export const Planning: React.FC = () => {
    const navigate = useNavigate();
    const allContacts = useLive(() => db.contacts.toArray()) || [];

    // Filter contacts that might need planning (e.g., default frequency or no preferred day)
    // For now, let's just cycle through everyone to be safe, or maybe just "other" category text
    // The user said: "the app will select a person on your list of contacts"
    // Let's plan for everyone, or maybe allow skipping.

    // State to track progress
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedFrequency, setSelectedFrequency] = useState<number | null>(null);
    const [selectedDay, setSelectedDay] = useState<number | null>(null);
    const [categories, setCategories] = useState<string[]>([]);

    const currentContact = allContacts[currentIndex];

    // Reset step when contact changes
    useEffect(() => {
        setSelectedFrequency(currentContact?.frequencyDays || null); // Pre-fill if exists
        setSelectedDay(currentContact?.preferredDayOfWeek ?? null);
        // @ts-ignore
        setCategories(currentContact?.categories || (currentContact?.category ? [currentContact.category] : []));
    }, [currentContact]);

    const handleSave = async () => {
        if (!currentContact) return;

        // Start update object
        const updates: Partial<Contact> = {};

        if (selectedFrequency !== null) updates.frequencyDays = selectedFrequency;
        if (selectedDay !== null) updates.preferredDayOfWeek = selectedDay;
        // Check if categories changed? Actually we just overwrite.
        if (categories.length > 0) updates.categories = categories;

        if (Object.keys(updates).length > 0) {
            await db.contacts.update(currentContact.id, updates);
            sounds.play('success');
        } else {
            sounds.play('pop');
        }

        nextContact();
    };

    const nextContact = () => {
        // Just move to next index. If it goes out of bounds, 
        // currentContact becomes undefined and the 'All Done' screen renders.
        setCurrentIndex(prev => prev + 1);
    };

    const toggleCategory = (catId: string) => {
        setCategories(prev => {
            if (prev.includes(catId)) return prev.filter(c => c !== catId);
            return [...prev, catId];
        });
    };

    if (!allContacts.length) return null;

    if (!currentContact) {
        return (
            <div className="flex-1 flex flex-col min-w-0">
                <PageHeader title="Everyone has a rhythm." onBack={() => navigate('/')} backIcon="close" />
                <main className="px-5">
                    <button type="button" onClick={() => navigate('/')} className="kk-btn-primary w-full h-12">Go to Today</button>
                </main>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col min-w-0">
            <PageHeader
                title={`${currentContact.firstName} ${currentContact.lastName}`.trim()}
                rest={`${currentIndex + 1} of ${allContacts.length}`}
                onBack={() => navigate('/')}
                backIcon="close"
            />

            <main className="px-5 flex-1 flex flex-col gap-6">
                <fieldset>
                    <legend className="kk-label">Categories</legend>
                    <div className="flex flex-wrap gap-2">
                        {CATEGORIES.map(cat => (
                            <button key={cat.id} type="button" aria-pressed={categories.includes(cat.id)} onClick={() => { toggleCategory(cat.id); sounds.play('click'); }} className="kk-choice">{cat.label}</button>
                        ))}
                    </div>
                </fieldset>

                <fieldset>
                    <legend className="kk-label">How often</legend>
                    <div className="flex flex-wrap gap-2">
                        {FREQUENCIES.map(opt => (
                            <button key={opt.value} type="button" aria-pressed={selectedFrequency === opt.value} onClick={() => { setSelectedFrequency(opt.value); sounds.play('click'); }} className="kk-choice">{opt.label}</button>
                        ))}
                    </div>
                </fieldset>

                <fieldset>
                    <legend className="kk-label">Best day to talk</legend>
                    <div className="grid grid-cols-7 gap-1">
                        {DAYS_OF_WEEK.map(day => (
                            <button key={day.value} type="button" aria-label={day.fullLabel} aria-pressed={selectedDay === day.value} onClick={() => { setSelectedDay(day.value); sounds.play('click'); }} className="kk-choice min-w-0 !px-0">{day.label}</button>
                        ))}
                    </div>
                </fieldset>

                <div className="sticky bottom-0 mt-auto -mx-5 px-5 py-3 bg-white border-t border-hairline flex gap-2">
                    <button type="button" onClick={nextContact} className="kk-btn-ghost h-12 px-6">Skip</button>
                    <button type="button" onClick={handleSave} disabled={selectedFrequency === null || selectedDay === null || categories.length === 0} className="kk-btn-primary h-12 flex-1 disabled:opacity-40">Save rhythm</button>
                </div>
            </main>
        </div>
    );
};
