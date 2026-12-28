import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../db/db';
import { v4 as uuidv4 } from 'uuid';
import { useLive } from '../db/useLive';
import { sounds } from '../utils/sounds';
import { useHoldUpdates } from '../utils/updates';
import { PageHeader } from '../components/PageHeader';
import { planFirstCheckIns } from '../utils/dateUtils';
import { displayName, fromContact, splitDuplicates } from '../utils/newPeople';
import { CATEGORIES, FREQUENCIES, DAYS_OF_WEEK } from '../constants';

export const AddContact: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();

    // Load existing data if editing
    const existingContact = useLive(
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

    if (existingContact?.isSystem) {
        return <PageHeader title="This one can’t be changed." rest="It comes with KinKeep." onBack={() => navigate(-1)} />;
    }

    const toggleCategory = (catId: string) => {
        setFormData(prev => ({
            ...prev,
            categories: prev.categories.includes(catId) ? prev.categories.filter(c => c !== catId) : [...prev.categories, catId],
        }));
    };

    const remove = async () => {
        if (!id || !confirm(`Delete ${formData.firstName}? This can’t be undone.`)) return;
        await db.contacts.delete(id);
        sounds.play('delete');
        navigate('/');
    };

    return (
        <div className="flex-1 flex flex-col min-w-0">
            <PageHeader title={id ? 'Edit person.' : 'New person.'} onBack={() => navigate(-1)} />

            <main className="px-5 flex-1 flex flex-col">
                <form className="flex-1 flex flex-col gap-5" onSubmit={handleSubmit}>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="min-w-0">
                            <label className="kk-label" htmlFor="firstName">First name</label>
                            <input id="firstName" name="firstName" value={formData.firstName} onChange={handleChange} className="kk-field" required type="text" autoComplete="off" />
                        </div>
                        <div className="min-w-0">
                            <label className="kk-label" htmlFor="lastName">Last name <span className="text-muted font-normal">(optional)</span></label>
                            <input id="lastName" name="lastName" value={formData.lastName} onChange={handleChange} className="kk-field" type="text" autoComplete="off" />
                        </div>
                    </div>

                    <div>
                        <label className="kk-label" htmlFor="phone">Phone number</label>
                        <input id="phone" name="phone" value={formData.phone} onChange={handleChange} className="kk-field" type="tel" autoComplete="off" />
                    </div>

                    <div>
                        <label className="kk-label" htmlFor="frequency">How often do you want to talk?</label>
                        <select id="frequency" name="frequency" value={formData.frequency} onChange={handleChange} className="kk-field">
                            {FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                        </select>
                    </div>

                    <details open={Boolean(id)} className="group">
                        <summary className="h-11 flex items-center gap-1 text-sm font-medium text-muted cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                            <span className="material-symbols-outlined text-[20px] transition-transform group-open:rotate-180" aria-hidden>expand_more</span>
                            More details
                        </summary>
                        <div className="flex flex-col gap-5 pt-2">
                            <fieldset>
                                <legend className="kk-label">Categories</legend>
                                <div className="flex flex-wrap gap-2">
                                    {CATEGORIES.map(cat => (
                                        <button key={cat.id} type="button" aria-pressed={formData.categories.includes(cat.id)} onClick={() => toggleCategory(cat.id)} className="kk-choice">{cat.label}</button>
                                    ))}
                                </div>
                            </fieldset>

                            <div>
                                <label className="kk-label" htmlFor="birthday">Birthday</label>
                                <input id="birthday" name="birthday" value={formData.birthday} onChange={handleChange} className="kk-field" type="date" />
                            </div>

                            <fieldset>
                                <legend className="kk-label">Best day to talk</legend>
                                <div className="grid grid-cols-7 gap-1">
                                    {DAYS_OF_WEEK.map(day => {
                                        const value = day.value.toString();
                                        const on = formData.preferredDayOfWeek === value;
                                        return (
                                            <button
                                                key={value}
                                                type="button"
                                                aria-pressed={on}
                                                aria-label={day.fullLabel}
                                                onClick={() => { sounds.play('click'); setFormData(prev => ({ ...prev, preferredDayOfWeek: on ? '' : value })); }}
                                                className="kk-choice min-w-0 !px-0"
                                            >{day.label}</button>
                                        );
                                    })}
                                </div>
                            </fieldset>

                            {id && <button type="button" onClick={remove} className="self-start h-11 text-sm font-medium text-gem-ruby">Delete this person</button>}
                        </div>
                    </details>

                    <div className="sticky bottom-0 mt-auto -mx-5 px-5 py-3 bg-white border-t border-hairline">
                        {error && <p role="alert" className="text-sm text-gem-ruby mb-2">{error}</p>}
                        <button type="submit" className="kk-btn-primary w-full h-12">{id ? 'Save changes' : 'Add person'}</button>
                    </div>
                </form>
            </main>
        </div>
    );
};
