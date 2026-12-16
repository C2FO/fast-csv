import { format } from '@fast-csv/format';
import { parseString } from '@fast-csv/parse';

const mulberry32 = (seed: number) => {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

type Dialect = {
    escape: string;
    quote?: string | boolean;
    delimiter?: string;
    quoteColumns: boolean;
    /** cell chars must not include the delimiter when quoteColumns is false */
    alphabet: string[];
};

const DIALECTS: Dialect[] = [
    {
        escape: '\\',
        quoteColumns: true,
        alphabet: ["'", '"', '%', '\\', ',', 'a', 'b', '1', '|'],
    },
    {
        escape: '\\',
        quote: false,
        quoteColumns: true,
        alphabet: ["'", '"', '%', '\\', 'a', 'b', '1', '|'],
    },
    {
        escape: '%',
        quote: "'",
        quoteColumns: true,
        alphabet: ["'", '"', '%', ',', 'a', 'b', '1', '|'],
    },
    {
        escape: '%',
        quote: "'",
        delimiter: ';',
        quoteColumns: true,
        alphabet: ["'", '"', '%', ';', 'a', 'b', '1', '|'],
    },
    {
        escape: '\\',
        quoteColumns: true,
        alphabet: ["'", '"', '\\', 'a', 'b', '1'],
    },
];

const randomString = (rand: () => number, alphabet: string[], maxLen: number): string => {
    const len = 1 + Math.floor(rand() * maxLen);
    let out = '';
    for (let i = 0; i < len; i += 1) {
        out += alphabet[Math.floor(rand() * alphabet.length)];
    }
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

const read = (csv: string, opts: object): Promise<string[][]> => {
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

describe('custom escape format/parse fuzz', () => {
    it('round-trips random rows for alternate escape dialects', async () => {
        const rand = mulberry32(1343);
        for (let iter = 0; iter < 500; iter += 1) {
            const dialect = DIALECTS[Math.floor(rand() * DIALECTS.length)];
            const { alphabet, quoteColumns, ...formatOpts } = dialect;
            const rowCount = 1 + Math.floor(rand() * 3);
            const rows = Array.from({ length: rowCount }, () => {
                return Array.from({ length: 1 + Math.floor(rand() * 4) }, () => {
                    return randomString(rand, alphabet, 12);
                });
            });

            const csv = await write(rows, { quoteColumns, ...formatOpts });
            const parsed = await read(csv, formatOpts);
            expect(parsed).toEqual(rows);
        }
    });
});
