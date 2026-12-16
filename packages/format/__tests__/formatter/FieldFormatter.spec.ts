import { FormatterOptions, FormatterOptionsArgs, Row } from '../../src';
import { FieldFormatter } from '../../src/formatter';

describe('FieldFormatter', () => {
    const createFormatter = <I extends Row, O extends Row>(formatterOptions: FormatterOptionsArgs<I, O> = {}) => {
        return new FieldFormatter(new FormatterOptions(formatterOptions));
    };

    describe('#format', () => {
        it.each(['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\'])(
            'should escape the literal quote character %p',
            (quote) => {
                const formatter = createFormatter({ quote });
                expect(formatter.format(`a${quote}b${quote}c`, 0, false)).toBe(
                    `${quote}a${quote}${quote}b${quote}${quote}c${quote}`,
                );
                expect(formatter.format('abc', 0, false)).toBe('abc');
            },
        );

        it('should preserve dollar signs in the escaped quote', () => {
            const formatter = createFormatter({ quote: '&', escape: '$' });
            expect(formatter.format('a&b&c', 0, false)).toBe('&a$&b$&c&');
        });

        describe('header columns', () => {
            it('should return the field not quoted if it contains no quotes', () => {
                const formatter = createFormatter();
                expect(formatter.format('header', 0, true)).toBe('header');
            });

            it('should quote the field and escape quotes if it contains a quote character', () => {
                const formatter = createFormatter();
                expect(formatter.format('hea"d"er', 0, true)).toBe('"hea""d""er"');
            });

            it('should quote the field and if it contains a rowDelimiter', () => {
                const formatter = createFormatter({ rowDelimiter: '\r\n' });
                expect(formatter.format('hea\r\nder', 0, true)).toBe('"hea\r\nder"');
            });

            it('should quote the field and if it contains a CR', () => {
                // set row delimiter to something else to ensure it will still quote
                const formatter = createFormatter({ rowDelimiter: '#' });
                expect(formatter.format('hea\rder', 0, true)).toBe('"hea\rder"');
            });

            it('should quote the field and if it contains a LF', () => {
                // set row delimiter to something else to ensure it will still quote
                const formatter = createFormatter({ rowDelimiter: '#' });
                expect(formatter.format('hea\nder', 0, true)).toBe('"hea\nder"');
            });

            it('should quote the field and if it contains a CRLF', () => {
                // set row delimiter to something else to ensure it will still quote
                const formatter = createFormatter({ rowDelimiter: '#' });
                expect(formatter.format('hea\r\nder', 0, true)).toBe('"hea\r\nder"');
            });

            it('should quote the field if quoteHeaders is true', () => {
                const formatter = createFormatter({ quoteHeaders: true });
                expect(formatter.format('header', 0, true)).toBe('"header"');
            });

            it('should quote the header if quote headers is an array and the index of the header is true in the quoteHeaders array', () => {
                const formatter = createFormatter({ quoteHeaders: [true] });
                expect(formatter.format('header', 0, true)).toBe('"header"');
            });

            it('should not quote the header if quote headers is an array and the index of the header is false in the quoteHeaders array', () => {
                const formatter = createFormatter({ quoteHeaders: [false] });
                expect(formatter.format('header', 0, true)).toBe('header');
            });

            it('should quote the header if quoteHeaders is an object and quoteHeaders object has true for the column name', () => {
                const formatter = createFormatter({ quoteHeaders: { header: true }, headers: ['header'] });
                expect(formatter.format('header', 0, true)).toBe('"header"');
            });

            it('should not quote the header if quoteHeaders is an object and quoteHeaders object has false for the column nam', () => {
                const formatter = createFormatter({ quoteHeaders: { header: false }, headers: ['header'] });
                expect(formatter.format('header', 0, true)).toBe('header');
            });

            it('should not quote the header if quoteHeaders is an object and quoteHeaders object does not contain the header', () => {
                const formatter = createFormatter({ quoteHeaders: { header2: true }, headers: ['header'] });
                expect(formatter.format('header', 0, true)).toBe('header');
            });
        });

        describe('non-header columns', () => {
            it('should return the field not quoted if it contains no quotes', () => {
                const formatter = createFormatter();
                expect(formatter.format('col', 0, false)).toBe('col');
            });

            it('should not quote the field if it only contains a pipe', () => {
                const formatter = createFormatter();
                expect(formatter.format('|', 0, false)).toBe('|');
            });

            it('should quote the field if it contains a pipe delimiter', () => {
                const formatter = createFormatter({ delimiter: '|' });
                expect(formatter.format('|', 0, false)).toBe('"|"');
            });

            it('should only quote the complete multi-character row delimiter', () => {
                const formatter = createFormatter({ rowDelimiter: '||' });
                expect(formatter.format('a|b', 0, false)).toBe('a|b');
                expect(formatter.format('a||b', 0, false)).toBe('"a||b"');
            });

            it('should quote the field and escape quotes if it contains a quote character', () => {
                const formatter = createFormatter();
                expect(formatter.format('c"o"l', 0, false)).toBe('"c""o""l"');
            });

            describe('custom escape', () => {
                it('doubles literal escapes before escaping embedded quotes', () => {
                    const formatter = createFormatter({
                        escape: '%',
                        quote: "'",
                        quoteColumns: true,
                    });
                    expect(formatter.format("a%'b", 0, false)).toBe("'a%%%'b'");
                    expect(formatter.format("it's", 1, false)).toBe("'it%'s'");
                    expect(formatter.format('end%', 2, false)).toBe("'end%%'");
                });

                it('does not mutate escapes when quoting is disabled', () => {
                    const formatter = createFormatter({
                        escape: '\\',
                        quote: false,
                        quoteColumns: true,
                    });
                    expect(formatter.format(String.raw`\\server\finance`, 0, false)).toBe(String.raw`\\server\finance`);
                });
            });

            it('should quote the field if it contains a rowDelimiter', () => {
                const formatter = createFormatter({ rowDelimiter: '\r\n' });
                expect(formatter.format('col\r\n', 0, false)).toBe('"col\r\n"');
            });

            it('should quote the field if quoteColumns is true', () => {
                const formatter = createFormatter({ quoteColumns: true });
                expect(formatter.format('col', 0, false)).toBe('"col"');
            });

            it('should quote the header if quote headers is an array and the index of the header is true in the quoteColumns array', () => {
                const formatter = createFormatter({ quoteColumns: [true] });
                expect(formatter.format('col', 0, false)).toBe('"col"');
            });

            it('should not quote the header if quote headers is an array and the index of the header is false in the quoteColumns array', () => {
                const formatter = createFormatter({ quoteColumns: [false] });
                expect(formatter.format('col', 0, false)).toBe('col');
            });

            it('should quote the header if quoteColumns is an object and quoteColumns object has true for the column name', () => {
                const formatter = createFormatter({ quoteColumns: { header: true }, headers: ['header'] });
                expect(formatter.format('col', 0, false)).toBe('"col"');
            });

            it('should not quote the header if quoteColumns is an object and quoteColumns object has false for the column nam', () => {
                const formatter = createFormatter({ quoteColumns: { header: false }, headers: ['header'] });
                expect(formatter.format('col', 0, false)).toBe('col');
            });

            it('should not quote the header if quoteColumns is an object and quoteColumns object does not contain the header', () => {
                const formatter = createFormatter({ quoteColumns: { header2: true }, headers: ['header'] });
                expect(formatter.format('col', 0, false)).toBe('col');
            });
        });

        describe('escapeFormulas', () => {
            it('prefixes formula metacharacters when enabled', () => {
                const formatter = createFormatter({ escapeFormulas: true });
                expect(formatter.format('=1+1', 0, false)).toBe("'=1+1");
            });

            it('prefixes before quoting when the field needs quotes', () => {
                const formatter = createFormatter({ escapeFormulas: true, quoteColumns: true });
                expect(formatter.format('=a,b', 0, false)).toBe(`"'=a,b"`);
            });

            it('guards headers and keeps quoteHeaders lookups by original name', () => {
                const formatter = createFormatter({
                    escapeFormulas: true,
                    headers: ['=h1', 'h2'],
                    quoteHeaders: { '=h1': true },
                });
                expect(formatter.format('=h1', 0, true)).toBe(`"'=h1"`);
                expect(formatter.format('h2', 1, true)).toBe('h2');
            });

            it('guards String objects and custom toString but not numbers', () => {
                const formatter = createFormatter({ escapeFormulas: true });
                expect(formatter.format(new String('=1') as unknown as string, 0, false)).toBe("'=1");
                expect(
                    formatter.format(
                        {
                            toString: () => {
                                return '@x';
                            },
                        } as unknown as string,
                        0,
                        false,
                    ),
                ).toBe("'@x");
                expect(formatter.format(-5 as unknown as string, 0, false)).toBe('-5');
                expect(formatter.format(BigInt(-5) as unknown as string, 0, false)).toBe('-5');
            });

            it('does not prefix when disabled', () => {
                const formatter = createFormatter();
                expect(formatter.format('=1+1', 0, false)).toBe('=1+1');
            });
        });
    });
});
