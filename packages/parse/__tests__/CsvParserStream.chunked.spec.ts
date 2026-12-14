import { CsvParserStream, ParserOptions, ParserOptionsArgs } from '../src';
import { Parser } from '../src/parser';

const parseChunks = (chunks: string[], opts: ParserOptionsArgs = {}): Promise<string[][]> => {
    return new Promise((resolve, reject) => {
        const rows: string[][] = [];
        const stream = new CsvParserStream<string[], string[]>(new ParserOptions(opts));
        stream
            .on('data', (row: string[]) => {
                rows.push(row);
            })
            .on('error', reject)
            .on('end', () => {
                resolve(rows);
            });
        chunks.forEach((chunk) => {
            stream.write(chunk);
        });
        stream.end();
    });
};

const split = (text: string, size: number): string[] => {
    const chunks: string[] = [];
    for (let i = 0; i < text.length; i += size) {
        chunks.push(text.slice(i, i + size));
    }
    return chunks;
};

describe('CsvParserStream chunked input', () => {
    const samples: [string, string, ParserOptionsArgs][] = [
        ['plain rows', 'a,b,c\nd,e,f\ng,h,i\n', {}],
        ['CRLF rows', 'a,b\r\nc,d\r\ne,f\r\n', {}],
        ['CR rows', 'a,b\rc,d\re,f', {}],
        ['quoted fields with line breaks', 'a,"b\nc",d\n"e\r\n""f""",g\n"h,i",j\n', {}],
        ['a quote inside an unquoted field', 'ab"c,d\ne,f\n', {}],
        ['alternate quote', "a,'b\nc'\nd,e\n", { quote: "'" }],
        ['quoting disabled', 'a,"b\nc,d"\n', { quote: null }],
        ['comments', '# note, "x\na,b\n#y\nc,"d\ne"\n', { comment: '#' }],
        ['ignoreEmpty', 'a,b\n\n\nc,d\n', { ignoreEmpty: true }],
        ['a long unquoted field', `${'x'.repeat(300)},y\nz,w\n`, {}],
        ['a long quoted field', `"${'x\n'.repeat(150)}",y\nz,w\n`, {}],
    ];

    describe.each(samples)('%s', (_name, text, opts) => {
        it('should emit the same rows for every chunk size', async () => {
            const expected = await parseChunks([text], opts);
            for (const size of [1, 2, 3, 5, 7, 16, 64]) {
                await expect(parseChunks(split(text, size), opts)).resolves.toEqual(expected);
            }
        });
    });

    it('should report a malformed quoted field even when it arrives in small chunks', async () => {
        await expect(parseChunks(split('a,"b"c,d\n', 2))).rejects.toThrow(/Parse Error/);
    });

    describe('an unfinished row spread over many chunks', () => {
        const chunkSize = 1024;
        const chunkCount = 1024;
        let parseSpy: jest.SpyInstance;

        beforeEach(() => {
            parseSpy = jest.spyOn(Parser.prototype, 'parse');
        });

        afterEach(() => {
            parseSpy.mockRestore();
        });

        it('should not parse again while no row delimiter arrives', async () => {
            const chunks = [
                ...Array.from({ length: chunkCount }, () => {
                    return 'a'.repeat(chunkSize);
                }),
                '\n',
            ];
            const rows = await parseChunks(chunks);
            expect(rows).toEqual([['a'.repeat(chunkSize * chunkCount)]]);
            expect(parseSpy.mock.calls.length).toBeLessThan(5);
        });

        it('should parse an open quoted field a logarithmic number of times', async () => {
            const body = 'a\n'.repeat(chunkSize / 2);
            const chunks = [
                '"',
                ...Array.from({ length: chunkCount }, () => {
                    return body;
                }),
                '"\n',
            ];
            const rows = await parseChunks(chunks);
            expect(rows).toEqual([[body.repeat(chunkCount)]]);
            expect(parseSpy.mock.calls.length).toBeLessThan(40);
        });

        it('should emit a long row as soon as its line break arrives when it has no quotes', async () => {
            const stream = new CsvParserStream<string[], string[]>(new ParserOptions({}));
            const rows: string[][] = [];
            stream.on('data', (row: string[]) => {
                rows.push(row);
            });
            for (let i = 0; i < chunkCount; i += 1) {
                stream.write('a'.repeat(chunkSize));
            }
            stream.write('\nb');
            await new Promise(setImmediate);
            expect(rows).toEqual([['a'.repeat(chunkSize * chunkCount)]]);
            stream.end();
        });
    });
});
