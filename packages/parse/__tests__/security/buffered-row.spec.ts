import { CsvParserStream, DEFAULT_MAX_BUFFERED_BYTES, ParserOptions } from '../../src';

const parseChunks = (chunks: string[], opts: { maxBufferedBytes?: number } = {}): Promise<void> => {
    return new Promise((resolve, reject) => {
        const stream = new CsvParserStream<string[], string[]>(
            new ParserOptions({ maxBufferedBytes: opts.maxBufferedBytes ?? DEFAULT_MAX_BUFFERED_BYTES }),
        );
        stream
            .on('data', () => {})
            .on('error', reject)
            .on('end', () => {
                return resolve();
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
