import React from 'react';
import type { Contact } from '../types';
import { Avatar } from './Avatar';

interface PersonRowProps {
    contact: Contact;
    detail: string;
    onOpen: () => void;
    /** Sits at the right edge, outside the main button. */
    children?: React.ReactNode;
}

/** One person in a list. Tap to write to them. */
export const PersonRow: React.FC<PersonRowProps> = ({ contact, detail, onOpen, children }) => (
    <li className="flex items-center">
        <button type="button" onClick={onOpen} className="kk-row flex-1 min-w-0 py-3">
            <Avatar contact={contact} size={44} />
            <span className="flex-1 min-w-0">
                <span className="block font-medium truncate">{contact.firstName} {contact.lastName}</span>
                <span className="block text-sm text-muted truncate">{detail}</span>
            </span>
        </button>
        {children}
    </li>
);
