import { describe, expect, it } from 'vitest';
import { insertName } from './insertName';

describe('insertName', () => {
    it('adds the name where the cursor is, with spaces around it', () => {
        expect(insertName('Salaamhow are you', 6, 6)).toEqual({ text: 'Salaam {NAME} how are you', cursor: 13 });
    });
    it('does not double spaces or put one before punctuation', () => {
        expect(insertName('Salaam , how are you', 7, 7)).toEqual({ text: 'Salaam {NAME}, how are you', cursor: 13 });
        expect(insertName('', 0, 0)).toEqual({ text: '{NAME}', cursor: 6 });
    });
    it('replaces selected text', () => {
        expect(insertName('Hey you!', 4, 7)).toEqual({ text: 'Hey {NAME}!', cursor: 10 });
    });
});
