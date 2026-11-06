import React from 'react';
import type { Contact } from '../types';
import { GEM_HEX } from '../constants';

// Initials on the contact's category gem; photo if they have one.
export const Avatar: React.FC<{ contact: Contact; size?: number; ring?: boolean }> = ({ contact, size = 40, ring }) => {
    const cat = contact.categories?.[0] || contact.category || 'other';
    const hex = GEM_HEX[cat] || GEM_HEX.other;
    const initials = `${contact.firstName?.[0] || ''}${contact.lastName?.[0] || ''}`.toUpperCase() || '?';
    return (
        <div
            className="rounded-full shrink-0 flex items-center justify-center font-medium text-white overflow-hidden"
            style={{
                width: size, height: size, fontSize: Math.round(size * 0.36),
                background: `linear-gradient(135deg, ${hex}, ${hex}cc)`,
                boxShadow: ring ? '0 0 0 3px rgba(255,255,255,.35)' : undefined,
            }}
            aria-hidden
        >
            {contact.avatarImage ? <img src={contact.avatarImage} alt="" className="size-full object-cover" /> : initials}
        </div>
    );
};
