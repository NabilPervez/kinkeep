import { db } from '../db/db';
import type { Interaction } from '../types';

// Log a touchpoint: updates lastContacted (core behaviour) and keeps a short history.
export async function logInteraction(contactId: string, channel: Interaction['channel'], note?: string) {
    const contact = await db.contacts.get(contactId);
    if (!contact) return;
    const entry: Interaction = { date: Date.now(), channel, ...(note?.trim() ? { note: note.trim() } : {}) };
    const interactions = [entry, ...(contact.interactions || [])].slice(0, 50);
    await db.contacts.update(contactId, { lastContacted: entry.date, interactions });
}

export const CHANNEL_LABEL: Record<Interaction['channel'], string> = {
    sms: 'Text', whatsapp: 'WhatsApp', email: 'Email', call: 'Call',
    telegram: 'Telegram', copy: 'Copied message', manual: 'Checked in',
};
