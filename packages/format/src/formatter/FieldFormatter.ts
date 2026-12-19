import { FormatterOptions } from '../FormatterOptions';
import { Row } from '../types';
import { prefixFieldIfFormulaInjectionRisk } from './escapeFormulas';

// TODO(major): use native RegExp.escape once engines require Node >=24 (available since Node 24)
/** Escape special characters for use in a RegExp. */
const escapeRegExp = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

export class FieldFormatter<I extends Row, O extends Row> {
    private readonly formatterOptions: FormatterOptions<I, O>;

    private _headers: string[] | null = null;

    private readonly REPLACE_REGEXP: RegExp;

    private readonly ESCAPE_REGEXP: RegExp;

    public constructor(formatterOptions: FormatterOptions<I, O>) {
        this.formatterOptions = formatterOptions;
        if (formatterOptions.headers !== null) {
            this.headers = formatterOptions.headers;
        }
        this.REPLACE_REGEXP = new RegExp(formatterOptions.quote, 'g');
        const escapePattern = [formatterOptions.delimiter, formatterOptions.rowDelimiter, '\r', '\n']
            .filter((value) => {
                return value.length > 0;
            })
            .map(escapeRegExp)
            .join('|');
        this.ESCAPE_REGEXP = new RegExp(escapePattern);
    }

    public set headers(headers: string[]) {
        this._headers = headers;
    }

    private shouldQuote(fieldIndex: number, isHeader: boolean): boolean {
        const quoteConfig = isHeader ? this.formatterOptions.quoteHeaders : this.formatterOptions.quoteColumns;
        if (typeof quoteConfig === 'boolean') {
            return quoteConfig;
        }
        if (Array.isArray(quoteConfig)) {
            return quoteConfig[fieldIndex];
        }
        if (this._headers !== null) {
            return quoteConfig[this._headers[fieldIndex]];
        }
        return false;
    }

    public format(field: string, fieldIndex: number, isHeader: boolean, isLastColumn = false): string {
        // skip numeric values (e.g. -5): they are legitimate data, not formulas. Anything else that
        // stringifies (strings, String objects, custom toString) is guarded.
        let preparedField = prefixFieldIfFormulaInjectionRisk(
            `${field ?? ''}`.replace(/\0/g, ''),
            this.formatterOptions.escapeFormulas,
            field,
        );
        const { formatterOptions } = this;
        const { quote, escape } = formatterOptions;
        if (quote === '') {
            return preparedField;
        }
        const hasEscape = escape !== quote && preparedField.indexOf(escape) !== -1;
        if (hasEscape) {
            // Double literal escapes before adding the escapes for embedded quotes.
            preparedField = preparedField.split(escape).join(escape + escape);
        }
        if (preparedField.indexOf(quote) !== -1) {
            return this.quoteField(preparedField.replace(this.REPLACE_REGEXP, formatterOptions.escapedQuote));
        }
        if (hasEscape || this.ESCAPE_REGEXP.test(preparedField) || this.shouldQuote(fieldIndex, isHeader)) {
            return this.quoteField(preparedField);
        }
        const { rowDelimiter } = formatterOptions;
        if (isLastColumn && rowDelimiter.length > 1) {
            // A delimiter can start inside the last field, e.g. "part|" followed by "||".
            const tail = preparedField.slice(1 - rowDelimiter.length);
            if ((tail + rowDelimiter).indexOf(rowDelimiter) < tail.length) {
                return this.quoteField(preparedField);
            }
        }
        return preparedField;
    }

    private quoteField(field: string): string {
        const { quote } = this.formatterOptions;
        return `${quote}${field}${quote}`;
    }
}
