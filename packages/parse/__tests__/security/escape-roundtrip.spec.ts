import { writeToString } from '../../../format/src';
import { collectData } from '../__fixtures__/helpers';
import { parseString } from '../../src';

describe('format escape round-trip (GHSA-3q6c)', () => {
    it('should not shift columns when escape differs from quote', async () => {
        const rows = [{ name: 'eve,\\', note: ',x,admin,y', role: 'user' }];
        const csv = await writeToString(rows, { escape: '\\', headers: ['name', 'note', 'role'] });

        const parsed = await collectData(
            parseString(csv, {
                escape: '\\',
                headers: true,
                discardUnmappedColumns: true,
            }),
        );

        expect(parsed.rows).toEqual([{ name: 'eve,\\', note: ',x,admin,y', role: 'user' }]);
    });
});