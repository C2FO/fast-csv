import { ParserOptions, ParserOptionsArgs } from '../../../src';
import { ColumnFormatter } from '../../../src/parser/column/ColumnFormatter';

describe('ColumnFormatter', () => {
    it.each(['', 'a', 'id-0123456789-abcdefghijklmnop', ' café 東京🙂 ', '\ud800value\udc00', '\0\r\n\t'])(
        'should preserve every UTF-16 code unit in %j',
        (value) => {
            expect(new ColumnFormatter(new ParserOptions()).format(value)).toBe(value);
        },
    );

    it.each<[ParserOptionsArgs, string]>([
        [{ trim: true }, '東京🙂'],
        [{ ltrim: true }, '東京🙂  '],
        [{ rtrim: true }, '  東京🙂'],
        [{ trim: true, ltrim: true, rtrim: true }, '東京🙂'],
    ])('should apply %j before copying the field', (options, expected) => {
        const formatter = new ColumnFormatter(new ParserOptions(options));

        expect(formatter.format('  東京🙂  ')).toBe(expected);
    });
});
