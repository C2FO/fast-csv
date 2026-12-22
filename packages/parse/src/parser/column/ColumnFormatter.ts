import { ParserOptions } from '../../ParserOptions';

export class ColumnFormatter {
    public readonly format: (col: string) => string;

    public constructor(parserOptions: ParserOptions) {
        if (parserOptions.trim) {
            this.format = (col: string): string => {
                return col.trim();
            };
        } else if (parserOptions.ltrim) {
            this.format = (col: string): string => {
                return col.trimLeft();
            };
        } else if (parserOptions.rtrim) {
            this.format = (col: string): string => {
                return col.trimRight();
            };
        } else {
            this.format = (col: string): string => {
                return col;
            };
        }

        // On V8, join creates a flat copy; the nonempty separator prevents its single-value fast path.
        // Removing the prefix can only retain this field, rather than the input buffer, even after trimming.
        const format = this.format;
        this.format = (col: string): string => {
            return ['', format(col)].join(' ').slice(1);
        };
    }
}
