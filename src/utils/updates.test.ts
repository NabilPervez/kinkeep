import { describe, expect, it, vi } from 'vitest';
import { checkForUpdate, safeToSwitch } from './updates';

type Worker = { state: string; addEventListener: (e: string, f: () => void) => void; go: (s: string) => void };
const worker = (): Worker => {
    const listeners: (() => void)[] = [];
    return {
        state: 'installing',
        addEventListener: (_e, f) => { listeners.push(f); },
        go(s) { this.state = s; listeners.forEach(f => f()); },
    };
};
const reg = (over: object) => ({ installing: null, waiting: null, update: async () => {}, ...over }) as unknown as ServiceWorkerRegistration;

describe('checkForUpdate', () => {
    it('says when this is the latest version', async () =>
        expect(await checkForUpdate(reg({}), () => {})).toBe('latest'));

    it('reloads once the new version is ready, not before', async () => {
        const w = worker(), reload = vi.fn();
        const result = checkForUpdate(reg({ installing: w }), reload);
        await Promise.resolve();
        expect(reload).not.toHaveBeenCalled();
        await new Promise(r => setTimeout(r));
        w.go('activated');
        expect(await result).toBe('updated');
        expect(reload).toHaveBeenCalledOnce();
    });

    it('reports a download that failed', async () => {
        const w = worker(), reload = vi.fn();
        const result = checkForUpdate(reg({ installing: w }), reload);
        await new Promise(r => setTimeout(r));
        w.go('redundant');
        expect(await result).toBe('failed');
        expect(reload).not.toHaveBeenCalled();
    });

    it('reports when it cannot reach the server or is not installed', async () => {
        expect(await checkForUpdate(reg({ update: async () => { throw new TypeError('offline'); } }), () => {})).toBe('failed');
        expect(await checkForUpdate(undefined, () => {})).toBe('failed');
    });
});

describe('safeToSwitch', () => {
    const now = { ready: true, busy: false, hidden: false, touched: false };
    it('switches straight away when the app has just opened', () => expect(safeToSwitch(now)).toBe(true));
    it('waits while you are using the app', () => expect(safeToSwitch({ ...now, touched: true })).toBe(false));
    it('switches once you leave the app', () => expect(safeToSwitch({ ...now, touched: true, hidden: true })).toBe(true));
    it('never switches while you are adding people or writing', () => {
        expect(safeToSwitch({ ...now, busy: true })).toBe(false);
        expect(safeToSwitch({ ...now, busy: true, touched: true, hidden: true })).toBe(false);
    });
    it('does nothing without a new version', () => expect(safeToSwitch({ ...now, ready: false })).toBe(false));
});
