import { ParserOptions } from '../ParserOptions';
import { MaybeToken, Token } from './Token';

const isWhitespace = (charCode: number): boolean => {
    return (
        (charCode >= 0x09 && charCode <= 0x0d) ||
        charCode === 0x20 ||
        charCode === 0xa0 ||
        charCode === 0x1680 ||
        (charCode >= 0x2000 && charCode <= 0x200a) ||
        charCode === 0x2028 ||
        charCode === 0x2029 ||
        charCode === 0x202f ||
        charCode === 0x205f ||
        charCode === 0x3000 ||
        charCode === 0xfeff
    );
};

export interface ScannerArgs {
    line: string;
    parserOptions: ParserOptions;
    hasMoreData: boolean;
    cursor?: number;
}

export class Scanner {
    public line: string;

    private readonly parserOptions: ParserOptions;

    public lineLength: number;

    public readonly hasMoreData: boolean;

    public cursor = 0;

    public constructor(args: ScannerArgs) {
        this.line = args.line;
        this.lineLength = this.line.length;
        this.parserOptions = args.parserOptions;
        this.hasMoreData = args.hasMoreData;
        this.cursor = args.cursor || 0;
    }

    public get hasMoreCharacters(): boolean {
        return this.lineLength > this.cursor;
    }

    public get nextNonSpaceToken(): MaybeToken {
        const { line, lineLength, parserOptions } = this;
        let startCursor = this.cursor;
        while (startCursor < lineLength) {
            const charCode = line.charCodeAt(startCursor);
            if (charCode === 0x0d || charCode === 0x0a) {
                const isCarriageReturn = charCode === 0x0d;
                const isCrLf = isCarriageReturn && line.charCodeAt(startCursor + 1) === 0x0a;
                const token = isCrLf ? '\r\n' : isCarriageReturn ? '\r' : '\n';
                return new Token({ token, startCursor, endCursor: startCursor + token.length - 1 });
            }
            if (line[startCursor] === parserOptions.delimiter || !isWhitespace(charCode)) {
                break;
            }
            startCursor += 1;
        }
        if (startCursor >= lineLength) {
            return null;
        }
        return new Token({
            token: line[startCursor],
            startCursor,
            endCursor: startCursor,
        });
    }

    public get nextCharacterToken(): MaybeToken {
        const { cursor, lineLength } = this;
        if (lineLength <= cursor) {
            return null;
        }
        return new Token({
            token: this.line[cursor],
            startCursor: cursor,
            endCursor: cursor,
        });
    }

    public get lineFromCursor(): string {
        return this.line.slice(this.cursor);
    }

    public advancePastLine(): Scanner | null {
        const { line, lineLength } = this;
        const carriageReturnIndex = line.indexOf('\r', this.cursor);
        const lineFeedIndex = line.indexOf('\n', this.cursor);
        if (carriageReturnIndex === -1 && lineFeedIndex === -1) {
            if (this.hasMoreData) {
                return null;
            }
            this.cursor = lineLength;
            return this;
        }
        const delimiterIndex =
            carriageReturnIndex !== -1 && (lineFeedIndex === -1 || carriageReturnIndex < lineFeedIndex)
                ? carriageReturnIndex
                : lineFeedIndex;
        const isCarriageReturn = line.charCodeAt(delimiterIndex) === 0x0d;
        this.cursor = delimiterIndex + (isCarriageReturn && line.charCodeAt(delimiterIndex + 1) === 0x0a ? 2 : 1);
        return this;
    }

    public advanceTo(cursor: number): Scanner {
        this.cursor = cursor;
        return this;
    }

    public advanceToToken(token: Token): Scanner {
        this.cursor = token.startCursor;
        return this;
    }

    public advancePastToken(token: Token): Scanner {
        this.cursor = token.endCursor + 1;
        return this;
    }

    public truncateToCursor(): Scanner {
        this.line = this.lineFromCursor;
        this.lineLength = this.line.length;
        this.cursor = 0;
        return this;
    }
}
