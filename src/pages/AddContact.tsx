import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../db/db';
import { v4 as uuidv4 } from 'uuid';
import { useLiveQuery } from 'dexie-react-hooks';
import { sounds } from '../utils/sounds';
import { useHoldUpdates } from '../utils/updates';
import clsx from 'clsx';
import { planFirstCheckIns } from '../utils/dateUtils';
import { displayName, fromContact, splitDuplicates } from '../utils/newPeople';
import { CATEGORIES, FREQUENCIES, DAYS_OF_WEEK } from '../constants';

export const AddContact: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();

    // Load existing data if editing
    const existingContact = useLiveQuery(
        () => (id ? db.contacts.get(id) : undefined),
        [id]
    );

    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        phone: '',
        frequency: '14', // Default to 2 weeks
        birthday: '',
        preferredDayOfWeek: '' as string, // "0"-"6" or ""
        categories: ['friends'] // default
    });

    const [error, setError] = useState<string | null>(null);
    useHoldUpdates();

    // Populate form when data loads
    useEffect(() => {
        if (existingContact) {
            // eslint-disable-next-line react-hooks/exhaustive-deps
            setFormData({
                firstName: existingContact.firstName,
                lastName: existingContact.lastName,
                phone: existingContact.phoneNumber || '',
                frequency: existingContact.frequencyDays.toString(),
                birthday: existingContact.birthday || '',
                preferredDayOfWeek: existingContact.preferredDayOfWeek !== undefined ? existingContact.preferredDayOfWeek.toString() : '',
                // @ts-ignore - backward compat if needed, though db migration should handle it
                categories: existingContact.categories || (existingContact.category ? [existingContact.category] : ['friends'])
            });
        }
    }, [existingContact]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const firstName = formData.firstName.trim();
        if (!firstName) {
            setError('Add a first name to save.');
            return;
        }

        const contactData = {
            firstName,
            lastName: formData.lastName.trim(),
            phoneNumber: formData.phone.trim(),
            frequencyDays: parseInt(formData.frequency),
            birthday: formData.birthday || undefined,
            preferredDayOfWeek: formData.preferredDayOfWeek ? parseInt(formData.preferredDayOfWeek) : undefined,
            categories: formData.categories.length ? formData.categories : ['other'],
            // Preserve existing logic fields if editing
            lastContacted: existingContact ? existingContact.lastContacted : 0,
            isArchived: existingContact ? existingContact.isArchived : false,
            tags: existingContact ? existingContact.tags : [],
        };

        if (id) {
            await db.contacts.update(id, contactData);
        } else {
            const contact = { id: uuidv4(), ...contactData };
            const existing = await db.contacts.toArray();
            if (splitDuplicates([fromContact(contact)], existing).fresh.length === 0) {
                setError(`${displayName(contact)} is already in your circle.`);
                return;
            }
            await db.contacts.bulkAdd(planFirstCheckIns([contact], existing));
            sounds.play('success');
            navigate('/contacts', { replace: true, state: { added: [contact.id] } });
            return;
        }
        sounds.play('success');
        navigate(-1); // Go back
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setError(null);
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // ... (System contact check remains same) ...
    // Prevent editing system contacts
    if (existingContact?.isSystem) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-4 text-center h-screen">
                <div className="size-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-3xl text-faint">lock</span>
                </div>
                <h2 className="text-xl font-semibold mb-2">System Contact</h2>
                <p className="text-muted font-medium mb-6">This contact is permanent and cannot be modified or deleted.</p>
                <button
                    onClick={() => navigate(-1)}
                    className="px-6 py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-all"
                >
                    Go Back
                </button>
            </div>
        );
    }

    const toggleCategory = (catId: string) => {
        setFormData(prev => {
            const exists = prev.categories.includes(catId);
            if (exists) {
                // Don't allow removing the last category? Or maybe allow partial state?
                // Let's allow removing but default to 'other' if empty on submit?
                // Actually user request implies >1 is fine. 0 might be weird.
                // Let's just toggle.
                return { ...prev, categories: prev.categories.filter(c => c !== catId) };
            } else {
                return { ...prev, categories: [...prev.categories, catId] };
            }
        });
    };

    return (
        <div className="flex-1 flex flex-col gap-6 p-4 pb-24">

            <header className="flex items-center justify-between p-4 sticky top-0 z-50 glass-panel border-b-0">
                <button
                    onClick={() => navigate(-1)}
                    className="size-10 flex items-center justify-center rounded-full text-ink hover:bg-raised transition-colors"
                >
                    <span className="material-symbols-outlined">arrow_back</span>
                </button>
                <h1 className="text-lg font-semibold">{id ? 'Edit Contact' : 'New Contact'}</h1>
                <div className="size-10"></div> {/* Spacer for removed save button */}
            </header>

            <main className="flex-1 flex flex-col max-w-lg mx-auto w-full">
                {/* Photo upload removed per user request */}

                <form className="space-y-5" onSubmit={handleSubmit}>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-sm font-medium text-gray-700 ml-1" htmlFor="firstName">First Name</label>
                            <input
                                id="firstName"
                                name="firstName"
                                value={formData.firstName}
                                onChange={handleChange}
                                className="block w-full rounded-xl border-hairline glass-input text-ink focus:border-primary focus:ring-primary sm:text-base py-3 px-4 placeholder-gray-400"
                                placeholder="Jane"
                                required
                                type="text"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-sm font-medium text-gray-700 ml-1" htmlFor="lastName">Last Name (optional)</label>
                            <input
                                id="lastName"
                                name="lastName"
                                value={formData.lastName}
                                onChange={handleChange}
                                className="block w-full rounded-xl border-hairline glass-input text-ink focus:border-primary focus:ring-primary sm:text-base py-3 px-4 placeholder-gray-400"
                                placeholder="Doe"
                                type="text"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-sm font-medium text-gray-700 ml-1" htmlFor="phone">Phone Number</label>
                        <div className="relative rounded-xl">
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                                <span className="material-symbols-outlined text-faint text-[20px]">call</span>
                            </div>
                            <input
                                id="phone"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                className="block w-full rounded-xl border-hairline glass-input text-ink focus:border-primary focus:ring-primary sm:text-base py-3 pl-11 px-4 placeholder-gray-400"
                                placeholder="(555) 123-4567"
                                type="tel"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="frequency" className="block text-sm font-medium text-gray-700 ml-1 mb-1.5">How often do you want to talk?</label>
                        <select
                            id="frequency"
                            name="frequency"
                            value={formData.frequency}
                            onChange={handleChange}
                            className="w-full h-12 rounded-xl border border-hairline glass-input px-4 font-medium"
                        >
                            {FREQUENCIES.map(f => (
                                <option key={f.value} value={f.value} >{f.label}</option>
                            ))}
                        </select>
                    </div>

                    <details open={Boolean(id)} className="group">
                    <summary className="h-11 flex items-center gap-1 ml-1 text-sm font-medium text-muted cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                        <span className="material-symbols-outlined text-[20px] transition-transform group-open:rotate-180" aria-hidden>expand_more</span>
                        More details
                    </summary>
                    <div className="space-y-5 pt-2">
                    {/* Category Selector */}
                    <div className="space-y-3">
                        <p className="block text-sm font-semibold text-gray-700">Categories</p>
                        <div className="grid grid-cols-3 gap-2">
                            {CATEGORIES.map(cat => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => toggleCategory(cat.id)}
                                    className={clsx(
                                        "py-2.5 rounded-xl text-sm font-semibold capitalize transition-all border",
                                        formData.categories.includes(cat.id)
                                            ? clsx(cat.colorClass, "scale-105 border-transparent")
                                            : "glass-input border-hairline text-muted hover:bg-raised"
                                    )}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex justify-between items-center ml-1">
                            <label className="block text-sm font-medium text-gray-700" htmlFor="birthday">Birthday</label>
                            <span className="text-xs font-medium text-faint bg-gray-100 px-2 py-0.5 rounded text-center">Optional</span>
                        </div>
                        <div className="relative rounded-xl">
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                                <span className="material-symbols-outlined text-faint text-[20px]">cake</span>
                            </div>
                            <input
                                id="birthday"
                                name="birthday"
                                value={formData.birthday}
                                onChange={handleChange}
                                className="block w-full rounded-xl border-hairline glass-input text-ink focus:border-primary focus:ring-primary sm:text-base py-3 pl-11 px-4 [color-scheme:light]"
                                type="date"
                            />
                        </div>
                    </div>

                    {/* Preferred Day */}
                    <div className="animate-in fade-in slide-in-from-top-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                            Preferred Day (Optional)
                        </label>
                        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                            {DAYS_OF_WEEK.map((day) => (
                                <button
                                    key={day.value}
                                    type="button"
                                    onClick={() => {
                                        sounds.play('click');
                                        setFormData(prev => ({
                                            ...prev,
                                            preferredDayOfWeek: prev.preferredDayOfWeek === day.value.toString() ? '' : day.value.toString()
                                        }));
                                    }}
                                    className={clsx(
                                        "h-10 rounded-lg text-xs font-semibold transition-all border",
                                        formData.preferredDayOfWeek === day.value.toString()
                                            ? clsx(day.colorClass, "scale-105 border-transparent")
                                            : "glass-input border-hairline text-muted hover:bg-raised"
                                    )}
                                >
                                    {day.label}
                                </button>
                            ))}
                        </div>
                        <p className="text-xs text-faint mt-1.5 ml-1">
                            We'll try to schedule follow-ups on this day.
                        </p>
                    </div>

                    </div>
                    </details>

                    <div className="mt-8 flex flex-col gap-3 pb-8">
                        {error && <p role="alert" className="text-sm text-gem-ruby text-center">{error}</p>}
                        <button className="w-full flex items-center justify-center gap-2 h-12 rounded-xl bg-primary hover:bg-primary/90 text-white text-base font-semibold transition-all transform active:scale-[0.98]" type="submit">
                            <span className="material-symbols-outlined font-semibold">check</span>
                            Save Contact
                        </button>

                        {id && (
                            <button
                                type="button"
                                onClick={async () => {
                                    if (confirm('Are you sure you want to delete this contact?')) {
                                        await db.contacts.delete(id);
                                        sounds.play('delete');
                                        navigate('/');
                                    }
                                }}
                                className="w-full h-10 rounded-xl text-red-500 hover:bg-red-50 font-semibold text-sm transition-colors"
                            >
                                Delete Contact
                            </button>
                        )}
                    </div>
                </form>
            </main>
        </div>
    );
};
