import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';

const untilVisible = () => new Promise<void>(resolve => {
    const check = () => {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', check);
        resolve();
    };
    document.addEventListener('visibilitychange', check);
    check();
});

/**
 * useLiveQuery, but a copy of the app you can't see never reads the database. Android can put such a
 * copy to sleep in the middle of a read, and then every other copy waits: nothing loads or saves.
 */
export const useLive = <T>(query: () => Promise<T> | T, deps: unknown[] = []): T | undefined =>
    useLiveQuery(async () => {
        if (document.hidden) await untilVisible();
        return query();
    }, deps);

/** True once something has been loading for long enough that the user should know. */
export const useSlow = (loading: boolean, ms = 3000): boolean => {
    const [slow, setSlow] = useState(false);
    useEffect(() => {
        if (!loading) return;
        const t = setTimeout(() => setSlow(true), ms);
        return () => { clearTimeout(t); setSlow(false); };
    }, [loading, ms]);
    return slow;
};
