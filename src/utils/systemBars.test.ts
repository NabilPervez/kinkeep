import { describe, expect, it } from 'vitest';
import { missingBottomInset } from './systemBars';

// Sizes from a Galaxy S26 Ultra screenshot: 48px status bar, 48px button bar.
const phone = { installed: true, android: true, reportedInset: 0, screenHeight: 892, viewportHeight: 844 };

describe('missingBottomInset', () => {
    it('makes room when the app runs under the button bar and no height is reported', () =>
        expect(missingBottomInset(phone)).toBe(48));
    it('trusts the height the phone reports', () =>
        expect(missingBottomInset({ ...phone, reportedInset: 24 })).toBe(0));
    it('adds nothing when the app already stops above the buttons', () =>
        expect(missingBottomInset({ ...phone, viewportHeight: 796 })).toBe(0));
    it('adds nothing while the keyboard is open', () =>
        expect(missingBottomInset({ ...phone, viewportHeight: 500 })).toBe(0));
    it('adds nothing in a browser tab or on other systems', () => {
        expect(missingBottomInset({ ...phone, installed: false })).toBe(0);
        expect(missingBottomInset({ ...phone, android: false })).toBe(0);
    });
});
