import { describe, expect, it } from 'vitest';
import { parseVCF } from './fileParser';

const read = async (...lines: string[]) => (await parseVCF(new File([lines.join('\r\n')], 'contacts.vcf'))).contacts;

describe('parseVCF', () => {
    it('reads a plain contact', async () => {
        const [c] = await read('BEGIN:VCARD', 'VERSION:3.0', 'N:Khan;Aisha;;;', 'TEL;TYPE=CELL:+13125550123', 'END:VCARD');
        expect([c.firstName, c.lastName, c.phoneNumber]).toEqual(['Aisha', 'Khan', '+13125550123']);
    });

    it('reads accented and Arabic names the way Samsung phones save them', async () => {
        const people = await read(
            'BEGIN:VCARD', 'VERSION:2.1', 'N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Garc=C3=ADa;Jos=C3=A9;;;', 'TEL;CELL:3125550124', 'END:VCARD',
            'BEGIN:VCARD', 'VERSION:2.1', 'N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;=D8=B9=', '=D9=85=D8=B1;;;', 'TEL;CELL:3125550125', 'END:VCARD');
        expect(people.map(c => `${c.firstName} ${c.lastName}`.trim())).toEqual(['José García', 'عمر']);
    });
});
