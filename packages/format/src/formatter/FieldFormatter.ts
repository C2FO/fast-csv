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

    public format(field: string, fieldIndex: number, isHeader: boolean): string {
        let preparedField = `${field ?? ''}`.replace(/\0/g, '');
        // skip numeric values (e.g. -5): they are legitimate data, not formulas. Anything else that
        // stringifies (strings, String objects, custom toString) is guarded.
        if (this.formatterOptions.escapeFormulas && typeof field !== 'number' && typeof field !== 'bigint') {
            preparedField = prefixFieldIfFormulaInjectionRisk(preparedField);
        }
        const { formatterOptions } = this;
        const { quote, escape } = formatterOptions;
        let mustQuote = false;
        if (quote !== '') {
            if (preparedField.indexOf(quote) !== -1) {
                preparedField = preparedField.replace(this.REPLACE_REGEXP, formatterOptions.escapedQuote);
                mustQuote = true;
            }
        }
        if (escape !== quote && preparedField.indexOf(escape) !== -1) {
            const escapeRegexp = new RegExp(escapeRegExp(escape), 'g');
            preparedField = preparedField.replace(escapeRegexp, `${escape}${escape}`);
            mustQuote = true;
        }
        if (mustQuote) {
            return this.quoteField(preparedField);
        }
        const hasEscapeCharacters = preparedField.search(this.ESCAPE_REGEXP) !== -1;
        if (hasEscapeCharacters || this.shouldQuote(fieldIndex, isHeader)) {
            return this.quoteField(preparedField);
        }
        return preparedField;
    }

    private quoteField(field: string): string {
        const { quote } = this.formatterOptions;
        return `${quote}${field}${quote}`;
    }
}
