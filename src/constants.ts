
export const CATEGORIES = [
    {
        id: 'islamic',
        label: 'Islamic',
        colorClass: 'bg-gem-emerald-soft text-gem-emerald border border-gem-emerald/15',
        badgeColor: 'bg-gem-emerald'
    },
    {
        id: 'friends',
        label: 'Friends',
        colorClass: 'bg-gem-sapphire-soft text-gem-sapphire border border-gem-sapphire/15',
        badgeColor: 'bg-gem-sapphire'
    },
    {
        id: 'colleagues',
        label: 'Colleagues',
        colorClass: 'bg-gem-amethyst-soft text-gem-amethyst border border-gem-amethyst/15',
        badgeColor: 'bg-gem-amethyst'
    },
    {
        id: 'network',
        label: 'Network',
        colorClass: 'bg-gem-topaz-soft text-gem-topaz border border-gem-topaz/15',
        badgeColor: 'bg-gem-topaz'
    },
    {
        id: 'other',
        label: 'Other',
        colorClass: 'bg-gem-onyx-soft text-gem-onyx border border-gem-onyx/15',
        badgeColor: 'bg-gem-onyx'
    }
] as const;

export const TEMPLATE_CATEGORIES = [
    ...CATEGORIES,
    {
        id: 'birthday',
        label: 'Birthday',
        colorClass: 'bg-gem-ruby-soft text-gem-ruby border border-gem-ruby/15',
        badgeColor: 'bg-gem-ruby'
    }
] as const;

export const FREQUENCIES = [
    { value: 1, label: 'Daily', colorClass: 'bg-gem-ruby-soft text-gem-ruby border border-gem-ruby/15' },
    { value: 3, label: 'Every 3 Days', colorClass: 'bg-gem-garnet-soft text-gem-garnet border border-gem-garnet/15' },
    { value: 7, label: 'Weekly', colorClass: 'bg-gem-topaz-soft text-gem-topaz border border-gem-topaz/15' },
    { value: 14, label: 'Bi-Weekly', colorClass: 'bg-gem-emerald-soft text-gem-emerald border border-gem-emerald/15' },
    { value: 30, label: 'Monthly', colorClass: 'bg-gem-turquoise-soft text-gem-turquoise border border-gem-turquoise/15' },
    { value: 90, label: 'Quarterly', colorClass: 'bg-gem-sapphire-soft text-gem-sapphire border border-gem-sapphire/15' },
    { value: 180, label: 'Every 6 Months', colorClass: 'bg-gem-amethyst-soft text-gem-amethyst border border-gem-amethyst/15' },
    { value: 365, label: 'Yearly', colorClass: 'bg-gem-onyx-soft text-gem-onyx border border-gem-onyx/15' },
] as const;

export const DAYS_OF_WEEK = [
    { value: 0, label: 'Sun', fullLabel: 'Sunday', colorClass: 'bg-gem-amethyst-soft text-gem-amethyst border border-gem-amethyst/15' },
    { value: 1, label: 'Mon', fullLabel: 'Monday', colorClass: 'bg-gem-amethyst-soft text-gem-amethyst border border-gem-amethyst/15' },
    { value: 2, label: 'Tue', fullLabel: 'Tuesday', colorClass: 'bg-gem-amethyst-soft text-gem-amethyst border border-gem-amethyst/15' },
    { value: 3, label: 'Wed', fullLabel: 'Wednesday', colorClass: 'bg-gem-amethyst-soft text-gem-amethyst border border-gem-amethyst/15' },
    { value: 4, label: 'Thu', fullLabel: 'Thursday', colorClass: 'bg-gem-amethyst-soft text-gem-amethyst border border-gem-amethyst/15' },
    { value: 5, label: 'Fri', fullLabel: 'Friday', colorClass: 'bg-gem-amethyst-soft text-gem-amethyst border border-gem-amethyst/15' },
    { value: 6, label: 'Sat', fullLabel: 'Saturday', colorClass: 'bg-gem-amethyst-soft text-gem-amethyst border border-gem-amethyst/15' },
] as const;

// Gem colour hex per category, for avatars and accents.
export const GEM_HEX: Record<string, string> = {
    islamic: '#0E7A55', friends: '#1F4FB8', colleagues: '#6B3FA0',
    network: '#A8661A', other: '#4A5162', birthday: '#B3204A',
};

// Built-in openers so it's never awkward to start. {NAME} is replaced.
export const CONVERSATION_STARTERS = [
    "Hey {NAME}! You crossed my mind today. How have you been?",
    "{NAME}! What's the best thing that happened to you this week?",
    "Hey {NAME}, what are you looking forward to this month?",
    "Thinking of you, {NAME}. How's everyone at home?",
    "{NAME}, I just saw something that reminded me of you. How's life?",
    "Hey {NAME}! Free for a quick call this week? Would love to catch up.",
    "{NAME}, what have you been reading, watching or listening to lately?",
    "Hey {NAME}, how did that thing you were working on turn out?",
    "Coffee soon, {NAME}? It's been too long.",
    "Hey {NAME}, no reason, just saying hi and hoping you're well.",
];

export const SNOOZE_OPTIONS = [
    { days: 1, label: 'Tomorrow' },
    { days: 3, label: '3 days' },
    { days: 7, label: 'A week' },
] as const;
