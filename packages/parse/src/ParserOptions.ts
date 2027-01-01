import { HeaderArray, HeaderTransformFunction } from './types';

// TODO(major): use native RegExp.escape once engines require Node >=24 (available since Node 24)
/** Escape special characters for use in a RegExp. */
const escapeRegExp = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

export interface ParserOptionsArgs {
    objectMode?: boolean;
    delimiter?: string;
    quote?: string | null;
    escape?: string;
    headers?: boolean | HeaderTransformFunction | HeaderArray;
    renameHeaders?: boolean;
    ignoreEmpty?: boolean;
    comment?: string;
    strictColumnHandling?: boolean;
    discardUnmappedColumns?: boolean;
    trim?: boolean;
    ltrim?: boolean;
    rtrim?: boolean;
    encoding?: string;
    maxRows?: number;
    /** Max bytes for an incomplete row held in memory while streaming (default 4 MiB). */
    maxBufferedBytes?: number;
    skipLines?: number;
    skipRows?: number;
}

export const DEFAULT_MAX_BUFFERED_BYTES = 4 * 1024 * 1024;

export class ParserOptions {
    public readonly escapedDelimiter: string;

    public readonly objectMode: boolean = true;

    public readonly delimiter: string = ',';

    public readonly ignoreEmpty: boolean = false;

    public readonly quote: string | null = '"';

    public readonly escape: string | null = null;

    public readonly escapeChar: string | null = this.quote;

    public readonly comment: string | null = null;

    public readonly supportsComments: boolean = false;

    public readonly ltrim: boolean = false;

    public readonly rtrim: boolean = false;

    public readonly trim: boolean = false;

    public readonly headers: boolean | HeaderTransformFunction | HeaderArray | null = null;

    public readonly renameHeaders: boolean = false;

    public readonly strictColumnHandling: boolean = false;

    public readonly discardUnmappedColumns: boolean = false;

    public readonly carriageReturn: string = '\r';

    public readonly NEXT_TOKEN_REGEXP: RegExp;

    public readonly encoding: BufferEncoding = 'utf8';

    public readonly limitRows: boolean = false;

    public readonly maxRows: number = 0;

    public readonly maxBufferedBytes: number = DEFAULT_MAX_BUFFERED_BYTES;

    public readonly skipLines: number = 0;

    public readonly skipRows: number = 0;

    public constructor(opts?: ParserOptionsArgs) {
        Object.assign(this, opts || {});
        // The scanner compares single-character tokens against these options, so an
        // empty or multi-character value can never match (an empty delimiter makes
        // NEXT_TOKEN_REGEXP match the empty string and the parser never advances).
        const singleCharacterOptions: [string, string | null][] = [
            ['delimiter', this.delimiter],
            ['quote', this.quote],
            ['escape', this.escape],
            ['comment', this.comment],
        ];
        for (const [name, value] of singleCharacterOptions) {
            const isInvalid = name === 'delimiter' ? value?.length !== 1 : value != null && value.length !== 1;
            if (isInvalid) {
                throw new Error(`${name} option must be one character long`);
            }
        }
        this.escapedDelimiter = escapeRegExp(this.delimiter);
        this.escapeChar = this.escape ?? this.quote;
        this.supportsComments = this.comment != null;
        this.NEXT_TOKEN_REGEXP = new RegExp(`([^\\s]|\\r\\n|\\n|\\r|${this.escapedDelimiter})`);

        if (this.maxRows > 0) {
            this.limitRows = true;
        }
    }
}
