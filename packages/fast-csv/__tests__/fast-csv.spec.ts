import * as csvFormat from '@fast-csv/format';
import * as csv from '../src';

describe('formatting function', () => {
    describe('format', () => {
        it('should expose the format function', () => {
            expect(csv.format).toBe(csvFormat.format);
        });
    });
});

describe('formatting and parsing with a custom escape', () => {
    it('preserves network paths in both quoted and unquoted fields', async () => {
        const options = { escape: '\\' };
        const row = [String.raw`\\server\finance,2026`, String.raw`\\server\finance`];
        const formatted = await csv.writeToString([row], options);
        await expect(csv.parseString(formatted, options).toArray()).resolves.toEqual([row]);
    });

    it('preserves an escape before a quote and at the end of a forced-quoted field', async () => {
        const options = { escape: '%', quote: "'", quoteColumns: true };
        const row = ["a%'b", 'end%'];
        const formatted = await csv.writeToString([row], options);
        await expect(csv.parseString(formatted, options).toArray()).resolves.toEqual([row]);
    });

    it('leaves custom escapes unchanged when quoting is disabled', async () => {
        const path = String.raw`\\server\finance`;
        const options = { escape: '\\', quote: false, quoteColumns: true };
        await expect(csv.writeToString([[path]], options)).resolves.toBe(path);
    });
});
