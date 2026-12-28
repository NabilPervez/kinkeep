import { describe, expect, it } from 'vitest';
import { cleanNumber, guessCountry, needsCountry, samePhone, toInternationalDigits } from './phone';

describe('toInternationalDigits (what WhatsApp links need)', () => {
    it('adds the country code to a number saved the local way', () => {
        expect(toInternationalDigits('(312) 555-0123', 'US')).toBe('13125550123');
    });

    it('drops the leading zero used inside the UK and Pakistan', () => {
        expect(toInternationalDigits('07400 123456', 'GB')).toBe('447400123456');
        expect(toInternationalDigits('0301 2345678', 'PK')).toBe('923012345678');
    });

    it('leaves an international number alone, whatever the home country', () => {
        expect(toInternationalDigits('+44 7400 123456', 'US')).toBe('447400123456');
        expect(toInternationalDigits('0044 7400 123456', 'US')).toBe('447400123456');
    });

    it('returns null when the number cannot work', () => {
        expect(toInternationalDigits('12', 'US')).toBeNull();
        expect(toInternationalDigits('', 'US')).toBeNull();
        expect(toInternationalDigits('(312) 555-0123')).toBeNull();
    });
});

describe('needsCountry', () => {
    it('is true only for numbers saved without a country code', () => {
        expect(needsCountry('(312) 555-0123')).toBe(true);
        expect(needsCountry('+1 312 555 0123')).toBe(false);
        expect(needsCountry('0044 7400 123456')).toBe(false);
    });
});

describe('samePhone', () => {
    it('matches the same number written differently', () => {
        expect(samePhone('+1 (312) 555-0123', '312.555.0123')).toBe(true);
        expect(samePhone('+44 7400 123456', '07400 123456')).toBe(true);
    });

    it('does not match different or missing numbers', () => {
        expect(samePhone('312 555 0123', '312 555 0124')).toBe(false);
        expect(samePhone('', '')).toBe(false);
    });
});

describe('cleanNumber', () => {
    it('keeps digits and a leading plus, for call and text links', () => {
        expect(cleanNumber('(312) 555-0123')).toBe('3125550123');
        expect(cleanNumber('+1 312-555-0123')).toBe('+13125550123');
    });
});

describe('guessCountry', () => {
    it('reads the region from the phone language', () => {
        expect(guessCountry('en-GB')).toBe('GB');
    });

    it('gives no guess when the language has no region', () => {
        expect(guessCountry('en')).toBeUndefined();
        expect(guessCountry('')).toBeUndefined();
    });
});
