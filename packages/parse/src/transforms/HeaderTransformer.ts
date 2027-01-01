import { ParserOptions } from '../ParserOptions';
import {
    HeaderArray,
    HeaderTransformFunction,
    Row,
    RowArray,
    RowMap,
    RowValidationResult,
    RowValidatorCallback,
} from '../types';

export class HeaderTransformer<O extends Row> {
    private readonly parserOptions: ParserOptions;

    headers: HeaderArray | null = null;

    private receivedHeaders = false;

    private readonly shouldUseFirstRow: boolean = false;

    private processedFirstRow = false;

    private headersLength = 0;

    private readonly headersTransform?: HeaderTransformFunction;

    public constructor(parserOptions: ParserOptions) {
        this.parserOptions = parserOptions;
        if (parserOptions.headers === true) {
            this.shouldUseFirstRow = true;
        } else if (Array.isArray(parserOptions.headers)) {
            this.setHeaders(parserOptions.headers);
        } else if (typeof parserOptions.headers === 'function') {
            this.headersTransform = parserOptions.headers;
        }
    }

    public transform(row: RowArray, cb: RowValidatorCallback<O>, skipDataRow = false): void {
        if (!this.shouldMapRow(row)) {
            return cb(null, { row: null, isValid: true });
        }
        return cb(null, this.processRow(row, skipDataRow));
    }

    private shouldMapRow(row: Row): boolean {
        const { parserOptions } = this;
        if (!this.headersTransform && parserOptions.renameHeaders && !this.processedFirstRow) {
            if (!this.receivedHeaders) {
                throw new Error('Error renaming headers: new headers must be provided in an array');
            }
            this.processedFirstRow = true;
            return false;
        }
        if (!this.receivedHeaders && Array.isArray(row)) {
            if (this.headersTransform) {
                this.setHeaders(this.headersTransform(row));
            } else if (this.shouldUseFirstRow) {
                this.setHeaders(row);
            } else {
                // dont do anything with the headers if we didnt receive a transform or shouldnt use the first row.
                return true;
            }
            return false;
        }
        return true;
    }

    private processRow(row: RowArray<string>, skipDataRow: boolean): RowValidationResult<O> {
        if (!this.headers) {
            return { row: row as O, isValid: true };
        }
        const { parserOptions } = this;
        if (!parserOptions.discardUnmappedColumns && row.length > this.headersLength) {
            if (!parserOptions.strictColumnHandling && !skipDataRow) {
                throw new Error(
                    `Unexpected Error: column header mismatch expected: ${this.headersLength} columns got: ${row.length}`,
                );
            }
            return {
                row: row as O,
                isValid: false,
                reason: `Column header mismatch expected: ${this.headersLength} columns got: ${row.length}`,
            };
        }
        if (parserOptions.strictColumnHandling && row.length < this.headersLength) {
            return {
                row: row as O,
                isValid: false,
                reason: `Column header mismatch expected: ${this.headersLength} columns got: ${row.length}`,
            };
        }
        return { row: this.mapHeaders(row), isValid: true };
    }

    private mapHeaders(row: RowArray<string>): O {
        const rowMap: RowMap = {};
        const { headers, headersLength } = this;
        for (let i = 0; i < headersLength; i += 1) {
            const header = (headers as string[])[i];
            if (header !== undefined) {
                const val = row[i];

                if (val === undefined) {
                    rowMap[header] = '';
                } else {
                    rowMap[header] = val;
                }
            }
        }
        return rowMap as O;
    }

    private setHeaders(headers: HeaderArray): void {
        const filteredHeaders = headers.filter((h): h is string => {
            return !!h;
        });
        if (new Set(filteredHeaders).size !== filteredHeaders.length) {
            // TODO(major): use Object.groupBy once engines require Node >=22 (available since Node 21)
            const grouped = filteredHeaders.reduce<Record<string, string[]>>((acc, header) => {
                (acc[header] ||= []).push(header);
                return acc;
            }, {});
            const duplicates = Object.keys(grouped).filter((dup) => {
                return grouped[dup].length > 1;
            });
            throw new Error(`Duplicate headers found ${JSON.stringify(duplicates)}`);
        }
        this.headers = headers;
        this.receivedHeaders = true;
        this.headersLength = this.headers?.length || 0;
    }
}
