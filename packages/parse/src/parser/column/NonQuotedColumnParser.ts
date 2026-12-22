import { ParserOptions } from '../../ParserOptions';
import { ColumnFormatter } from './ColumnFormatter';
import { Scanner } from '../Scanner';

export class NonQuotedColumnParser {
    private readonly parserOptions: ParserOptions;

    private readonly columnFormatter: ColumnFormatter;

    public constructor(parserOptions: ParserOptions) {
        this.parserOptions = parserOptions;
        this.columnFormatter = new ColumnFormatter(parserOptions);
    }

    public parse(scanner: Scanner): string | null {
        if (!scanner.hasMoreCharacters) {
            return null;
        }
        const { parserOptions } = this;
        const { line, cursor, lineLength } = scanner;
        let columnEnd = cursor;
        while (columnEnd < lineLength) {
            const charCode = line.charCodeAt(columnEnd);
            if (line[columnEnd] === parserOptions.delimiter || charCode === 0x0d || charCode === 0x0a) {
                break;
            }
            columnEnd += 1;
        }
        scanner.advanceTo(columnEnd);
        return this.columnFormatter.format(line.slice(cursor, columnEnd));
    }
}
