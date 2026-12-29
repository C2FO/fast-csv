import { Scanner } from './Scanner';
import { ColumnParser } from './column';
import { ParserOptions } from '../ParserOptions';
import { RowArray } from '../types';
import { MaybeToken, Token } from './Token';

const EMPTY_STRING = '';

export class RowParser {
    static isEmptyRow(row: RowArray): boolean {
        return row.join(EMPTY_STRING).replace(/\s+/g, EMPTY_STRING) === EMPTY_STRING;
    }

    private readonly parserOptions: ParserOptions;

    private readonly columnParser: ColumnParser;

    public constructor(parserOptions: ParserOptions) {
        this.parserOptions = parserOptions;
        this.columnParser = new ColumnParser(parserOptions);
    }

    public parse(scanner: Scanner): RowArray<string> | null {
        const { parserOptions } = this;
        const { hasMoreData } = scanner;
        const currentScanner = scanner;
        const columns: RowArray<string> = [];
        let currentToken = this.getStartToken(currentScanner, columns);
        while (currentToken) {
            if (Token.isTokenRowDelimiter(currentToken)) {
                currentScanner.advancePastToken(currentToken);
                // if ends with CR and there is more data, keep unparsed due to possible
                // coming LF in CRLF
                if (
                    !currentScanner.hasMoreCharacters &&
                    Token.isTokenCarriageReturn(currentToken, parserOptions) &&
                    hasMoreData
                ) {
                    return null;
                }
                currentScanner.truncateToCursor();
                return columns;
            }
            if (!this.shouldSkipColumnParse(currentScanner, currentToken, columns)) {
                const item = this.columnParser.parse(currentScanner);
                if (item === null) {
                    return null;
                }
                columns.push(item);
            }
            currentToken = currentScanner.nextNonSpaceToken;
        }
        if (!hasMoreData) {
            currentScanner.truncateToCursor();
            return columns;
        }
        return null;
    }

    private getStartToken(scanner: Scanner, columns: RowArray<string>): MaybeToken {
        const currentToken = scanner.nextNonSpaceToken;
        if (currentToken !== null && Token.isTokenDelimiter(currentToken, this.parserOptions)) {
            // the first column may hold spaces only, which are part of its value
            columns.push(this.columnParser.nonQuotedColumnParser.parse(scanner) as string);
            return scanner.nextNonSpaceToken;
        }
        return currentToken;
    }

    private shouldSkipColumnParse(scanner: Scanner, currentToken: Token, columns: RowArray<string>): boolean {
        const { parserOptions } = this;
        if (Token.isTokenDelimiter(currentToken, parserOptions)) {
            scanner.advancePastToken(currentToken);
            // if the delimiter is at the end of a line
            const nextToken = scanner.nextCharacterToken;
            if (!scanner.hasMoreCharacters || (nextToken !== null && Token.isTokenRowDelimiter(nextToken))) {
                columns.push('');
                return true;
            }
            if (nextToken !== null && Token.isTokenDelimiter(nextToken, parserOptions)) {
                columns.push('');
                return true;
            }
        }
        return false;
    }
}
