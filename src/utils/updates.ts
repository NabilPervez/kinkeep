import { useEffect } from 'react';

export type UpdateResult = 'latest' | 'updated' | 'failed';

let registration: ServiceWorkerRegistration | undefined;

let ready = false; // a new version is installed and waits for a reload
let holds = 0;     // screens where a reload would lose what you're doing

/** Reloading is fine right after opening, or once the app is out of sight. Never in the middle of something. */
export const safeToSwitch = (app: { ready: boolean; busy: boolean; hidden: boolean; touched: boolean }): boolean =>
    app.ready && !app.busy && (app.hidden || !app.touched);

const switchIfSafe = () => {
    const touched = navigator.userActivation?.hasBeenActive ?? true;
    if (safeToSwitch({ ready, busy: holds > 0, hidden: document.hidden, touched })) window.location.reload();
};

/** Keeps updates from reloading the app until the returned function is called. */
export const holdUpdates = (): (() => void) => {
    holds++;
    let released = false;
    return () => { if (!released) { released = true; holds--; } };
};

/** Same, for as long as a screen is open. */
export const useHoldUpdates = () => useEffect(holdUpdates, []);

/** Lets the app work offline and pick up new versions. */
export const startUpdates = async () => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

    let controlled = Boolean(navigator.serviceWorker.controller); // false on the very first visit
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        ready = controlled;
        controlled = true;
        switchIfSafe();
    });
    document.addEventListener('visibilitychange', switchIfSafe);

    try {
        registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    } catch (err) {
        console.error('Offline support is off', err);
    }
};

/** Asks the server for a newer version. If there is one, waits until it's ready and reloads into it. */
export const checkForUpdate = async (
    reg: ServiceWorkerRegistration | undefined = registration,
    reload: () => void = () => window.location.reload(),
): Promise<UpdateResult> => {
    if (!reg) return 'failed';
    try {
        await reg.update();
    } catch {
        return 'failed'; // offline, or the server didn't answer
    }
    const next = reg.installing ?? reg.waiting;
    if (!next) return 'latest';

    return new Promise(resolve => {
        const check = () => {
            if (next.state === 'activated') { resolve('updated'); reload(); }
            if (next.state === 'redundant') resolve('failed');
        };
        next.addEventListener('statechange', check);
        check();
    });
};
