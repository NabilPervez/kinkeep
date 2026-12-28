export type UpdateResult = 'latest' | 'updated' | 'failed';

let registration: ServiceWorkerRegistration | undefined;

export const rememberRegistration = (r?: ServiceWorkerRegistration) => { registration = r; };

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
