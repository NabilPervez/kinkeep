import React, { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { db } from '../db/db';
import { parseCSV, parseVCF } from '../utils/fileParser';
import { holdUpdates } from '../utils/updates';
import { fromContact, fromPicked, splitDuplicates, type NewPerson, type PickedContact } from '../utils/newPeople';

/** Passed to /import through the router. */
export interface ReviewState {
    fresh: NewPerson[];
    skipped: NewPerson[];
    source: 'phone' | 'file';
}

interface ContactsManager {
    select(properties: string[], options: { multiple: boolean }): Promise<PickedContact[]>;
}

// Chrome on Android only; everyone else gets the form and file import.
const phoneContacts = (): ContactsManager | undefined =>
    'ContactsManager' in window ? (navigator as Navigator & { contacts?: ContactsManager }).contacts : undefined;

const parseFile = (file: File) => {
    const name = file.name.toLowerCase();
    if (name.endsWith('.csv')) return parseCSV(file);
    if (name.endsWith('.vcf') || name.endsWith('.vcard')) return parseVCF(file);
    return null;
};

/** Every way to add people, in one place: from the phone, by typing, or from a file. */
export const AddPeopleActions: React.FC<{ showTypeIn?: boolean }> = ({ showTypeIn = true }) => {
    const navigate = useNavigate();
    const fileId = useId();
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [picking, setPicking] = useState<string | null>(null); // what the phone button says meanwhile
    const canPick = Boolean(phoneContacts());

    const review = async (people: NewPerson[], source: ReviewState['source']) => {
        const state: ReviewState = { ...splitDuplicates(people, await db.contacts.toArray()), source };
        navigate('/import', { state });
    };

    const pickFromPhone = async () => {
        setError(null);
        setPicking('Opening your contacts…');
        const release = holdUpdates();
        try {
            const picked = await phoneContacts()!.select(['name', 'tel', 'email'], { multiple: true });
            const found = fromPicked(picked);
            if (found.length > 0) {
                setPicking(`Loading ${found.length} ${found.length === 1 ? 'person' : 'people'}…`);
                await review(found, 'phone');
                return; // this button goes away when the next screen is ready
            }
            if (picked.length > 0) setError('Those contacts have no name or number. Choose someone else.');
        } catch (err) {
            console.error(err);
            setError(err instanceof DOMException && err.name === 'InvalidStateError'
                ? 'Your contacts are already open. If you can’t see them, close KinKeep and open it again.'
                : 'Your contacts didn’t open. Try a contacts file, or type someone in.');
        } finally {
            release();
        }
        setPicking(null);
    };

    const importFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = ''; // so choosing the same file again still works
        if (!file) return;
        setError(null);
        const parsing = parseFile(file);
        if (!parsing) {
            setError('That file type won’t work here. Choose a .vcf or .csv contacts file.');
            return;
        }
        setBusy(true);
        const { contacts } = await parsing;
        setBusy(false);
        if (contacts.length === 0) setError('No contacts found in that file.');
        else await review(contacts.map(fromContact), 'file');
    };

    return (
        <div className="w-full flex flex-col gap-3">
            {canPick && (
                <button type="button" onClick={pickFromPhone} className="kk-btn-primary w-full h-14 text-base">
                    <span className="material-symbols-outlined" aria-hidden>contacts</span>
                    <span role="status">{picking ?? 'Choose from my phone'}</span>
                </button>
            )}
            {showTypeIn && (
                <Link to="/add-contact" className={clsx(canPick ? 'kk-btn-ghost' : 'kk-btn-primary', 'w-full h-14 text-base')}>
                    <span className="material-symbols-outlined" aria-hidden>edit</span>
                    Type someone in
                </Link>
            )}
            <label
                htmlFor={fileId}
                className="h-11 flex items-center justify-center rounded-full text-sm font-medium text-muted cursor-pointer hover:text-ink focus-within:ring-2 focus-within:ring-primary"
            >
                {busy ? 'Reading file…' : 'Import a contacts file'}
                <input id={fileId} type="file" accept=".csv,.vcf,.vcard,text/vcard,text/csv" className="sr-only" onChange={importFile} disabled={busy} />
            </label>
            {error && <p role="alert" className="text-sm text-gem-ruby text-center">{error}</p>}
        </div>
    );
};
