import * as csv from '../../src';
import { collectData, expectParsed } from '../__fixtures__';

describe('Issue #1335 - https://github.com/C2FO/fast-csv/issues/1335', () => {
    it('should keep a BOM that starts the last row when there is no final new line', () => {
        return expectParsed(collectData(csv.parseString('a\n\ufeffb')), [['a'], ['\ufeffb']]);
    });

    it('should keep a BOM that starts the last row when there is a final new line', () => {
        return expectParsed(collectData(csv.parseString('a\n\ufeffb\n')), [['a'], ['\ufeffb']]);
    });

    it('should only strip the first BOM when the input starts with two BOMs', () => {
        return expectParsed(collectData(csv.parseString('\ufeff\ufeffa')), [['\ufeffa']]);
    });
});
