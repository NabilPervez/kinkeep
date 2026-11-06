import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { sounds } from '../utils/sounds';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import clsx from 'clsx';
import { DAYS_OF_WEEK, CATEGORIES, FREQUENCIES } from '../constants';
import type { Contact } from '../types';

export const Planning: React.FC = () => {
    const navigate = useNavigate();
    const allContacts = useLiveQuery(() => db.contacts.toArray()) || [];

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
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <h2 className="text-2xl font-semibold mb-4">All Done!</h2>
                <p className="opacity-60 mb-8">You've planned your outreach for all contacts.</p>
                <button
                    onClick={() => navigate('/')}
                    className="kk-btn-primary px-8 py-3"
                >
                    Go Home
                </button>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col min-h-full bg-transparent relative overflow-hidden">
            <header className="sticky top-0 z-50 flex items-center justify-between px-4 pt-12 pb-2">
                <button onClick={() => navigate('/')} className="kk-icon-btn">
                    <span className="material-symbols-outlined">close</span>
                </button>
                <div className="kk-chip bg-raised text-muted">
                    {currentIndex + 1} / {allContacts.length}
                </div>
                <div className="size-10" />
            </header>

            <main className="relative z-10 flex-1 flex flex-col items-center justify-center max-w-md mx-auto w-full px-4 pt-4">

                {/* Contact Card */}
                <div className="glass-card w-full p-8 rounded-3xl flex flex-col items-center text-center mb-8 animate-in zoom-in-95 duration-500">
                    <div className="mb-5"><Avatar contact={currentContact} size={104} /></div>
                    <h2 className="text-3xl font-semibold mb-1">
                        {currentContact.firstName}
                    </h2>
                    <p className="text-faint text-lg">{currentContact.lastName}</p>
                </div>

                {/* Interaction Area (Single Screen) */}
                <div className="w-full space-y-6 pb-20">
                    {/* 1. Category */}
                    <div className="space-y-2">
                        <h3 className="kk-eyebrow">Categories</h3>
                        <div className="flex flex-wrap gap-2">
                            {CATEGORIES.map(cat => (
                                <button
                                    key={cat.id}
                                    onClick={() => {
                                        toggleCategory(cat.id);
                                        sounds.play('click');
                                    }}
                                    className={clsx(
                                        "px-4 py-2 rounded-full text-sm font-medium transition-all border",
                                        categories.includes(cat.id)
                                            ? clsx(cat.colorClass, "ring-2 ring-current ring-offset-1")
                                            : "bg-white border-hairline text-muted hover:bg-raised"
                                    )}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 2. Frequency */}
                    <div className="space-y-2">
                        <h3 className="kk-eyebrow">Frequency</h3>
                        <div className="grid grid-cols-3 gap-2">
                            {FREQUENCIES.map(opt => (
                                <button
                                    key={opt.value}
                                    onClick={() => {
                                        sounds.play('click');
                                        setSelectedFrequency(opt.value);
                                    }}
                                    className={clsx(
                                        "h-10 rounded-full text-sm font-medium transition-all border",
                                        selectedFrequency === opt.value
                                            ? clsx(opt.colorClass, "ring-2 ring-current ring-offset-1")
                                            : "bg-white border-hairline text-muted hover:bg-raised"
                                    )}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 3. Preferred Day */}
                    <div className="space-y-2">
                        <h3 className="kk-eyebrow">Preferred Day</h3>
                        <div className="grid grid-cols-7 gap-1">
                            {DAYS_OF_WEEK.map(day => (
                                <button
                                    key={day.value}
                                    onClick={() => {
                                        sounds.play('click');
                                        setSelectedDay(day.value);
                                    }}
                                    className={clsx(
                                        "h-10 rounded-lg text-xs font-semibold transition-all border flex items-center justify-center",
                                        selectedDay === day.value
                                            ? clsx(day.colorClass, "ring-2 ring-current ring-offset-1")
                                            : "bg-white border-hairline text-muted hover:bg-raised"
                                    )}
                                >
                                    {day.label[0]}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={selectedFrequency === null || selectedDay === null || categories.length === 0}
                        className="kk-btn-primary w-full h-14 text-lg disabled:opacity-30 disabled:pointer-events-none mt-4"
                    >
                        Save & Next
                    </button>
                </div>

            </main>
        </div>
    );
};
