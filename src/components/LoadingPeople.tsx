import React from 'react';
import { useSlow } from '../db/useLive';

/** Shown until the saved list is read, so a slow phone never looks like an empty list. */
export const LoadingPeople: React.FC = () => {
    const slow = useSlow(true);
    return (
        <p role="status" className="text-muted text-center py-16 px-6">
            {slow ? 'Still loading. Your people are safe. If this doesn’t change, close any other open KinKeep windows.' : 'Loading…'}
        </p>
    );
};
