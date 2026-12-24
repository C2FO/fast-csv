import { StringDecoder } from 'string_decoder';
import { Transform, TransformCallback } from 'stream';
import { ParserOptions } from './ParserOptions';
import { HeaderTransformer, RowTransformerValidator } from './transforms';
import { Parser } from './parser';
import { Row, RowArray, RowTransformFunction, RowValidate, RowValidatorCallback } from './types';

export class CsvParserStream<I extends Row, O extends Row> extends Transform {
    private readonly parserOptions: ParserOptions;

    private readonly decoder: StringDecoder;

    private readonly parser: Parser;

    private readonly headerTransformer: HeaderTransformer<I>;

    private readonly rowTransformerValidator: RowTransformerValidator<I, O>;

    private lines = '';

    // Length of `lines` after the last parse that returned no rows, or 0 when that parse made progress.
    private stalledLength = 0;

    // Whether `lines` contains the quote character.
    private linesHaveQuote = false;

    private rowCount = 0;

    private parsedRowCount = 0;

    private parsedLineCount = 0;

    private endEmitted = false;

    private headersEmitted = false;

    public constructor(parserOptions: ParserOptions) {
        super({ objectMode: parserOptions.objectMode });
        this.parserOptions = parserOptions;
        this.parser = new Parser(parserOptions);
        this.headerTransformer = new HeaderTransformer(parserOptions);
        this.decoder = new StringDecoder(parserOptions.encoding);
        this.rowTransformerValidator = new RowTransformerValidator();
    }

    private get hasHitRowLimit(): boolean {
        return this.parserOptions.limitRows && this.rowCount >= this.parserOptions.maxRows;
    }

    private get shouldEmitRows(): boolean {
        return this.parsedRowCount > this.parserOptions.skipRows;
    }

    private get shouldSkipLine(): boolean {
        return this.parsedLineCount <= this.parserOptions.skipLines;
    }

    public transform(transformFunction: RowTransformFunction<I, O>): CsvParserStream<I, O> {
        this.rowTransformerValidator.rowTransform = transformFunction;
        return this;
    }

    public validate(validateFunction: RowValidate<O>): CsvParserStream<I, O> {
        this.rowTransformerValidator.rowValidator = validateFunction;
        return this;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public emit(event: string | symbol, ...rest: any[]): boolean {
        if (event === 'end') {
            if (!this.endEmitted) {
                this.endEmitted = true;
                super.emit('end', this.rowCount);
            }
            return false;
        }
        return super.emit(event, ...rest);
    }

    public _transform(data: Buffer, encoding: string, done: TransformCallback): void {
        // if we have hit our maxRows parsing limit then skip parsing
        if (this.hasHitRowLimit) {
            return done();
        }
        const wrappedCallback = CsvParserStream.wrapDoneCallback(done);
        try {
            const { lines } = this;
            const chunk = this.decoder.write(data);
            const newLine = lines + chunk;
            // Text over the limit may still hold complete rows, so parse it before deciding.
            if (this.shouldDeferParse(lines, chunk, newLine) && !this.exceedsBufferedLimit(newLine)) {
                this.lines = newLine;
                return wrappedCallback();
            }
            const rows = this.parse(newLine, true);
            this.assertWithinBufferedLimit(this.lines);
            this.stalledLength = rows.length === 0 ? this.lines.length : 0;
            return this.processRows(rows, wrappedCallback);
        } catch (e) {
            return wrappedCallback(e);
        }
    }

    public _flush(done: TransformCallback): void {
        const wrappedCallback = CsvParserStream.wrapDoneCallback(done);
        // if we have hit our maxRows parsing limit then skip parsing
        if (this.hasHitRowLimit) {
            return wrappedCallback();
        }
        try {
            const newLine = this.lines + this.decoder.end();
            this.assertWithinBufferedLimit(newLine);
            const rows = this.parse(newLine, false);
            return this.processRows(rows, wrappedCallback);
        } catch (e) {
            return wrappedCallback(e);
        }
    }

    private exceedsBufferedLimit(buffer: string): boolean {
        const { maxBufferedBytes, encoding } = this.parserOptions;
        return maxBufferedBytes > 0 && Buffer.byteLength(buffer, encoding) > maxBufferedBytes;
    }

    private assertWithinBufferedLimit(buffer: string): void {
        if (this.exceedsBufferedLimit(buffer)) {
            throw new Error(
                `Parse Error: buffered row exceeds maxBufferedBytes (${this.parserOptions.maxBufferedBytes})`,
            );
        }
    }

    private parse(data: string, hasMoreData: boolean): string[][] {
        if (!data) {
            return [];
        }
        const { line, rows } = this.parser.parse(data, hasMoreData);
        this.lines = line;
        const { quote } = this.parserOptions;
        this.linesHaveQuote = quote !== null && line.includes(quote);
        return rows;
    }

    // `lines` holds the start of a row that could not be completed yet. The parser always starts over from the
    // beginning of the text it is given, so parsing `lines` again on every chunk costs time quadratic in the size of
    // an unfinished row. Skip the parse when it cannot produce a row, and back off when it is unlikely to.
    private shouldDeferParse(lines: string, chunk: string, newLine: string): boolean {
        if (!lines) {
            return false;
        }
        const { quote } = this.parserOptions;
        this.linesHaveQuote = this.linesHaveQuote || (quote !== null && chunk.includes(quote));
        // A row only ends at a row delimiter. With none in the new text, and no CR at the end of the old text waiting
        // for a LF, parsing again gives the same result, so wait for more data.
        if (!/[\r\n]/.test(chunk) && !lines.endsWith('\r')) {
            return true;
        }
        // Without a quote in the pending text the line break ends the row, so parse now.
        if (!this.linesHaveQuote || this.stalledLength === 0) {
            return false;
        }
        // The line break may be inside a quoted field. Parse again only once the pending text has doubled since
        // the last parse that returned no rows, which keeps the total work linear. Rows still come out in order,
        // and _flush parses whatever is left.
        return newLine.length < 2 * this.stalledLength;
    }

    private processRows(rows: string[][], cb: TransformCallback): void {
        const rowsLength = rows.length;
        const iterate = (i: number): void => {
            const callNext = (err?: Error): void => {
                if (err) {
                    return cb(err);
                }
                if (i % 100 === 0) {
                    // incase the transform are sync insert a next tick to prevent stack overflow
                    setImmediate((): void => {
                        return iterate(i + 1);
                    });
                    return undefined;
                }
                return iterate(i + 1);
            };
            this.checkAndEmitHeaders();
            // if we have emitted all rows or we have hit the maxRows limit option
            // then end
            if (i >= rowsLength || this.hasHitRowLimit) {
                return cb();
            }
            this.parsedLineCount += 1;
            if (this.shouldSkipLine) {
                return callNext();
            }
            const row = rows[i];
            this.rowCount += 1;
            this.parsedRowCount += 1;
            const nextRowCount = this.rowCount;
            return this.transformRow(row, (err, transformResult): void => {
                if (err) {
                    this.rowCount -= 1;
                    return callNext(err);
                }
                if (!transformResult) {
                    return callNext(new Error('expected transform result'));
                }
                if (!transformResult.isValid) {
                    this.emit('data-invalid', transformResult.row, nextRowCount, transformResult.reason);
                } else if (transformResult.row) {
                    return this.pushRow(transformResult.row, callNext);
                }
                return callNext();
            });
        };
        iterate(0);
    }

    private transformRow(parsedRow: RowArray, cb: RowValidatorCallback<O>): void {
        try {
            this.headerTransformer.transform(parsedRow, (err, withHeaders): void => {
                if (err) {
                    return cb(err);
                }
                if (!withHeaders) {
                    return cb(new Error('Expected result from header transform'));
                }
                if (!withHeaders.isValid) {
                    if (this.shouldEmitRows) {
                        return cb(null, { isValid: false, row: parsedRow as O, reason: withHeaders.reason });
                    }
                    // skipped because of skipRows option remove from total row count
                    return this.skipRow(cb);
                }
                if (withHeaders.row) {
                    if (this.shouldEmitRows) {
                        return this.rowTransformerValidator.transformAndValidate(withHeaders.row, cb);
                    }
                    // skipped because of skipRows option remove from total row count
                    return this.skipRow(cb);
                }
                // this is a header row dont include in the rowCount or parsedRowCount
                this.rowCount -= 1;
                this.parsedRowCount -= 1;
                return cb(null, { row: null, isValid: true });
            });
        } catch (e) {
            cb(e);
        }
    }

    private checkAndEmitHeaders(): void {
        if (!this.headersEmitted && this.headerTransformer.headers) {
            this.headersEmitted = true;
            this.emit('headers', this.headerTransformer.headers);
        }
    }

    private skipRow(cb: RowValidatorCallback<O>): void {
        // skipped because of skipRows option remove from total row count
        this.rowCount -= 1;
        return cb(null, { row: null, isValid: true });
    }

    private pushRow(row: Row, cb: (err?: Error) => void): void {
        try {
            if (!this.parserOptions.objectMode) {
                this.push(JSON.stringify(row));
            } else {
                this.push(row);
            }
            cb();
        } catch (e) {
            cb(e);
        }
    }

    private static wrapDoneCallback(done: TransformCallback): TransformCallback {
        let errorCalled = false;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (err: Error | null | undefined, ...args: any[]): void => {
            if (err) {
                if (errorCalled) {
                    throw err;
                }
                errorCalled = true;
                done(err);
                return;
            }
            done(...args);
        };
    }
}
