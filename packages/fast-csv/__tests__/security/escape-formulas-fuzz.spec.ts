import { format } from '@fast-csv/format';
import { parseString } from '@fast-csv/parse';

// Deterministic PRNG so failures are reproducible.
const mulberry32 = (seed: number) => {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

const ALPHABET = [
    '=',
    '+',
    '-',
    '@',
    '\t',
    '\r',
    '\n',
    '＝',
    '＋',
    '－',
    '＠',
    "'",
    '"',
    ',',
    '\0',
    'a',
    '1',
    '\\',
    ';',
    '|',
];
const FORMULA_START = /^[=+\-@\t\r＝＋－＠]/;

const randomString = (rand: () => number): string => {
    const len = Math.floor(rand() * 8);
    let out = '';
    for (let i = 0; i < len; i += 1) out += ALPHABET[Math.floor(rand() * ALPHABET.length)];
    return out;
};

const write = (rows: string[][], opts: object): Promise<string> => {
    return new Promise((resolve, reject) => {
        const chunks: string[] = [];
        const s = format({ headers: false, ...opts });
        s.on('data', (c: Buffer | string) => {
            return chunks.push(c.toString());
        });
        s.on('end', () => {
            return resolve(chunks.join(''));
        });
        s.on('error', reject);
        rows.forEach((r) => {
            return s.write(r);
        });
        s.end();
    });
};

const read = (csv: string, opts: object = {}): Promise<string[][]> => {
    return new Promise((resolve, reject) => {
        const rows: string[][] = [];
        parseString(csv, { headers: false, ignoreEmpty: false, ...opts })
            .on('data', (r) => {
                return rows.push(r);
            })
            .on('end', () => {
                return resolve(rows);
            })
            .on('error', reject);
    });
};

describe('escapeFormulas fuzz', () => {
    it('round-trips: no parsed cell starts with a formula char, and content is preserved', async () => {
        const rand = mulberry32(1337);
        for (let iter = 0; iter < 300; iter += 1) {
            const rows = Array.from({ length: 1 + Math.floor(rand() * 3) }, () => {
                return Array.from({ length: 2 + Math.floor(rand() * 3) }, () => {
                    return randomString(rand);
                });
            });
            const quoteColumns = rand() < 0.3;

            const dialect = rand() < 0.5 ? {} : { delimiter: ';', quote: "'", escape: "'" };
            const csv = await write(rows, { escapeFormulas: true, quoteColumns, ...dialect });

            const parsed = await read(csv, dialect);
            expect(parsed).toHaveLength(rows.length);
            parsed.forEach((row, r) => {
                return row.forEach((cell, c) => {
                    const original = rows[r][c].replace(/\0/g, '');
                    expect(FORMULA_START.test(cell)).toBe(false);
                    const expected = FORMULA_START.test(original) ? `'${original}` : original;
                    expect(cell).toBe(expected);
                });
            });
        }
    });

    it('is a no-op when disabled and for numbers when enabled', async () => {
        expect(await write([['=1', -5 as unknown as string]], {})).toBe('=1,-5');
        expect(await write([['=1', -5 as unknown as string, '-5']], { escapeFormulas: true })).toBe("'=1,-5,'-5");
    });
});
