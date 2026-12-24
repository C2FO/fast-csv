import { CsvParserStream, DEFAULT_MAX_BUFFERED_BYTES, parseString, ParserOptions } from '../../src';

const parseChunks = (chunks: string[], opts: { maxBufferedBytes?: number } = {}): Promise<number> => {
    return new Promise((resolve, reject) => {
        const stream = new CsvParserStream<string[], string[]>(
            new ParserOptions({ maxBufferedBytes: opts.maxBufferedBytes ?? DEFAULT_MAX_BUFFERED_BYTES }),
        );
        stream
            .on('data', () => {})
            .on('error', reject)
            .on('end', (rowCount: number) => {
                return resolve(rowCount);
            });
        chunks.forEach((chunk) => {
            return stream.write(chunk);
        });
        stream.end();
    });
};

describe('buffered row security limits', () => {
    it('should reject an incomplete row that exceeds maxBufferedBytes', async () => {
        const limit = 1024;
        const chunks = Array.from({ length: 64 }, () => {
            return 'a'.repeat(32);
        });
        await expect(parseChunks(chunks, { maxBufferedBytes: limit })).rejects.toThrow(
            /buffered row exceeds maxBufferedBytes \(1024\)/,
        );
    });

    it('should accept a chunk larger than maxBufferedBytes when its rows are small', async () => {
        const rows = 'a,b\n'.repeat(1000);
        await expect(parseChunks([rows], { maxBufferedBytes: 1024 })).resolves.toBe(1000);
    });

    it('should accept a large chunk that completes a pending quoted field', async () => {
        const pending = `"${'x\n'.repeat(400)}`;
        const chunk = `",b\n${'a,b\n'.repeat(120)}`;
        await expect(parseChunks([pending, chunk], { maxBufferedBytes: 1024 })).resolves.toBe(121);
    });

    it('should parse a string larger than the default limit', async () => {
        const row = `${'a'.repeat(1023)}\n`;
        const rowCount = DEFAULT_MAX_BUFFERED_BYTES / row.length + 1;
        const parsed = await new Promise((resolve, reject) => {
            parseString(row.repeat(rowCount))
                .on('data', () => {})
                .on('error', reject)
                .on('end', resolve);
        });
        expect(parsed).toBe(rowCount);
    });

    it.each([
        ['an unterminated quoted field', `a,b\n"${'x\n'.repeat(1024)}`],
        ['a row without a line break', `a,b\n${'x'.repeat(2048)}`],
    ])('should reject a single chunk that ends in %s over the limit', async (_, chunk) => {
        await expect(parseChunks([chunk], { maxBufferedBytes: 1024 })).rejects.toThrow(
            /buffered row exceeds maxBufferedBytes \(1024\)/,
        );
    });

    it('should truncate missing-quote error messages', async () => {
        const huge = 'x'.repeat(50_000);
        await expect(parseChunks([`"${huge}`], { maxBufferedBytes: 0 })).rejects.toThrow(
            /Parse Error: missing closing/,
        );
        try {
            await parseChunks([`"${huge}`], { maxBufferedBytes: 0 });
        } catch (e) {
            const err = e as Error;
            expect(err.message.length).toBeLessThan(500);
        }
    });

    it('defaults maxBufferedBytes to 4 MiB', () => {
        expect(new ParserOptions().maxBufferedBytes).toBe(DEFAULT_MAX_BUFFERED_BYTES);
    });
});
