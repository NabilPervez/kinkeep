export type Tone = 'playful' | 'warm' | 'respectful' | 'professional';
export type Greeting = 'hey' | 'salaam';

export interface Interaction {
    date: number;             // Unix Timestamp
    channel: 'sms' | 'whatsapp' | 'email' | 'call' | 'telegram' | 'copy' | 'manual';
    note?: string;            // What you talked about
    message?: string;         // What you sent, so suggestions can match your style
    lineId?: string;          // The suggested line it started from, so it isn't suggested again
}

export interface Contact {
    id: string;               // UUID
    firstName: string;
    lastName: string;
    phoneNumber: string;      // E.164 format ideally
    avatarColor?: string;     // UI Hex code
    avatarImage?: string;     // URL or base64
    email?: string;           // Optional email address

    // Logic Fields
    frequencyDays: number;    // e.g., 7, 30, 90, 365
    lastContacted: number;    // Unix Timestamp; 0 = not talked yet
    firstDueAt?: number;      // Planned first check-in, used until lastContacted is set
    plannedFor?: number;      // Day set by Fresh start; replaces the due date until you talk
    birthday?: string;        // Format: "MM-DD" or "YYYY-MM-DD"

    // State Management
    snoozedUntil?: number;    // Unix Timestamp (ignore in sort until this passes)
    isArchived: boolean;

    categories?: string[];     // ['islamic', 'friends'] - Replaces singular category
    category?: string;     // Deprecated
    tags: string[];           // ["Family", "Work"]
    preferredDayOfWeek?: number; // 0 = Sunday, 1 = Monday, etc.
    notes?: string;
    tone?: Tone;                 // How you talk to them; guessed from the category until set
    greeting?: Greeting;
    recall?: { text: string; date: number }; // "What did you last talk about?"
    interactions?: Interaction[]; // Chat history (unindexed, newest first)
    pinned?: boolean;            // Favourites float to the top of Contacts

    // Computed fields (not necessarily in DB, but useful)
    score?: number;
    isBirthdayUpcoming?: boolean;
    isSystem?: boolean; // Permanent/Immutable contact
}

export interface Template {
    id: string;
    category: 'islamic' | 'friends' | 'colleagues' | 'network' | 'other' | 'birthday';
    text: string;             // "Happy Birthday {NAME}!"
    isDefault: boolean;
}
