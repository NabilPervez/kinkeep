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
        <button type="button" onClick={check} disabled={status === 'checking'} className="kk-row min-h-14 py-3 gap-4">
            <span className="material-symbols-outlined text-muted shrink-0" aria-hidden>system_update</span>
            <span className="flex-1 min-w-0">
                <span className="block font-medium">Check for updates</span>
                <span role="status" className="block text-sm text-muted">{MESSAGE[status]}</span>
            </span>
        </button>
    );
};
