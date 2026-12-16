import { writeToString } from '@fast-csv/format';
import { parseString } from '@fast-csv/parse';

const collectRows = (stream: ReturnType<typeof parseString>): Promise<unknown[]> => {
    return new Promise((resolve, reject) => {
        const rows: unknown[] = [];
        stream
            .on('data', (row: unknown) => {
                return rows.push(row);
            })
            .on('error', reject)
            .on('end', () => {
                return resolve(rows);
            });
    });
};

describe('format escape round-trip (GHSA-3q6c)', () => {
    it('should not shift columns when escape differs from quote', async () => {
        const rows = [{ name: 'eve,\\', note: ',x,admin,y', role: 'user' }];
        const csv = await writeToString(rows, { escape: '\\', headers: ['name', 'note', 'role'] });

        const parsed = await collectRows(
            parseString(csv, {
                escape: '\\',
                headers: true,
                discardUnmappedColumns: true,
            }),
        );

        expect(parsed).toEqual([{ name: 'eve,\\', note: ',x,admin,y', role: 'user' }]);
    });
});
