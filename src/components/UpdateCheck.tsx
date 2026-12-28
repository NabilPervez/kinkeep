import React, { useState } from 'react';
import { format } from 'date-fns';
import { checkForUpdate } from '../utils/updates';

type Status = 'idle' | 'checking' | 'latest' | 'updated' | 'failed';

const MESSAGE: Record<Status, string> = {
    idle: `Version ${__APP_VERSION__}, ${format(__BUILD_DATE__, 'MMM d, h:mm a')}`,
    checking: 'Checking. If there’s a new version, the app will reload.',
    latest: 'You have the latest version.',
    updated: 'Updated. Reloading…',
    failed: 'Couldn’t check. Make sure you’re online, then try again.',
};

/** Settings row that looks for a newer KinKeep and switches to it. */
export const UpdateCheck: React.FC = () => {
    const [status, setStatus] = useState<Status>('idle');

    const check = async () => {
        setStatus('checking');
        setStatus(await checkForUpdate());
    };

    return (
        <button type="button" onClick={check} disabled={status === 'checking'} className="kk-row p-4 hover:bg-raised">
            <span className="size-10 rounded-full flex items-center justify-center shrink-0 bg-gem-emerald-soft text-gem-emerald">
                <span className="material-symbols-outlined text-[20px]" aria-hidden>system_update</span>
            </span>
            <span className="flex-1 min-w-0">
                <span className="block font-medium">Check for updates</span>
                <span role="status" className="block text-sm text-muted">{MESSAGE[status]}</span>
            </span>
        </button>
    );
};
