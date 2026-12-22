import { ColumnFormatter } from './ColumnFormatter';
import { ParserOptions } from '../../ParserOptions';
import { formatParsePreview } from '../../parsePreview';
import { Scanner } from '../Scanner';
import { Token } from '../Token';

interface DataBetweenQuotes {
    foundClosingQuote: boolean;
    col: string;
}

export class QuotedColumnParser {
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
        const originalCursor = scanner.cursor;
        const { foundClosingQuote, col } = this.gatherDataBetweenQuotes(scanner);
        if (!foundClosingQuote) {
            // reset the cursor to the original
            scanner.advanceTo(originalCursor);
            // if we didnt find a closing quote but we potentially have more data then skip the parsing
            // and return the original scanner.
            if (!scanner.hasMoreData) {
                throw new Error(
                    `Parse Error: missing closing: '${
                        this.parserOptions.quote || ''
                    }' in line: at '${formatParsePreview(scanner.lineFromCursor)}'`,
                );
            }
            return null;
        }
        this.checkForMalformedColumn(scanner);
        return col;
    }

    private gatherDataBetweenQuotes(scanner: Scanner): DataBetweenQuotes {
        const { parserOptions } = this;
        const { line, lineLength } = scanner;
        const { quote, escapeChar } = parserOptions;
        const characters: string[] = [];

        // The public parser compares individual UTF-16 code units to quote characters. Preserve that behavior for
        // non-single-character options rather than allowing indexOf to match them as a sequence.
        if (typeof quote !== 'string' || quote.length !== 1) {
            scanner.advanceTo(lineLength);
            return { col: this.columnFormatter.format(''), foundClosingQuote: false };
        }

        const startingQuote = line.indexOf(quote, scanner.cursor);
        if (startingQuote === -1) {
            scanner.advanceTo(lineLength);
            return { col: this.columnFormatter.format(''), foundClosingQuote: false };
        }

        let cursor = startingQuote + 1;
        let valueStart = cursor;
        let foundClosingQuote = false;
        let hasEscapes = false;

        while (cursor < lineLength) {
            const character = line[cursor];
            if (escapeChar === quote && character === quote) {
                if (line[cursor + 1] === quote) {
                    characters.push(line.slice(valueStart, cursor), quote);
                    hasEscapes = true;
                    cursor += 2;
                    valueStart = cursor;
                    continue;
                }
                foundClosingQuote = true;
                break;
            }
            if (typeof escapeChar === 'string' && escapeChar.length === 1 && character === escapeChar) {
                const characterFollowingEscape = line[cursor + 1];
                if (characterFollowingEscape === quote || characterFollowingEscape === escapeChar) {
                    characters.push(line.slice(valueStart, cursor), characterFollowingEscape);
                    hasEscapes = true;
                    cursor += 2;
                    valueStart = cursor;
                    continue;
                }
                cursor += 1;
                continue;
            }
            if (character === quote) {
                foundClosingQuote = true;
                break;
            }
            cursor += 1;
        }
        if (foundClosingQuote) {
            scanner.advanceTo(cursor + 1);
            if (hasEscapes) {
                characters.push(line.slice(valueStart, cursor));
            }
        }
        if (!foundClosingQuote) {
            scanner.advanceTo(lineLength);
        }
        const col = hasEscapes ? characters.join('') : line.slice(startingQuote + 1, cursor);
        return { col: this.columnFormatter.format(col), foundClosingQuote };
    }

    private checkForMalformedColumn(scanner: Scanner): void {
        const { parserOptions } = this;
        const { nextNonSpaceToken } = scanner;
        if (nextNonSpaceToken) {
            const isNextTokenADelimiter = Token.isTokenDelimiter(nextNonSpaceToken, parserOptions);
            const isNextTokenARowDelimiter = Token.isTokenRowDelimiter(nextNonSpaceToken);
            if (!(isNextTokenADelimiter || isNextTokenARowDelimiter)) {
                // if the final quote was NOT followed by a column (,) or row(\n) delimiter then its a bad column
                // tldr: only part of the column was quoted
                const linePreview = formatParsePreview(scanner.lineFromCursor);
                throw new Error(
                    `Parse Error: expected: '${parserOptions.escapedDelimiter}' OR new line got: '${nextNonSpaceToken.token}'. at '${linePreview}'`,
                );
            }
            scanner.advanceToToken(nextNonSpaceToken);
        } else if (!scanner.hasMoreData) {
            scanner.advancePastLine();
        }
    }
}
