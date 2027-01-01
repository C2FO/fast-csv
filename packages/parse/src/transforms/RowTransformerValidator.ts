import {
    Row,
    RowTransformFunction,
    RowValidatorCallback,
    isSyncValidate,
    RowValidate,
    isSyncTransform,
    AsyncRowTransform,
    RowTransformCallback,
} from '../types';

type RowValidator<R extends Row> = (row: R, cb: RowValidatorCallback<R>) => void;

export class RowTransformerValidator<I extends Row, O extends Row> {
    private static createTransform<I extends Row, O extends Row>(
        transformFunction: RowTransformFunction<I, O>,
    ): AsyncRowTransform<I, O> {
        if (isSyncTransform(transformFunction)) {
            return (row: I, cb: RowTransformCallback<O>): void => {
                let transformed: O | null = null;
                try {
                    transformed = transformFunction(row);
                } catch (e) {
                    return cb(e);
                }
                return cb(null, transformed);
            };
        }
        return (row: I, cb: RowTransformCallback<O>): void => {
            let cbCalled = false;
            try {
                transformFunction(row, (err, transformedRow): void => {
                    if (cbCalled) {
                        return;
                    }
                    cbCalled = true;
                    cb(err, transformedRow);
                });
            } catch (e) {
                if (cbCalled) {
                    throw e;
                }
                cbCalled = true;
                cb(e);
            }
        };
    }

    private static createValidator<R extends Row>(validateFunction: RowValidate<R>): RowValidator<R> {
        if (isSyncValidate(validateFunction)) {
            return (row: R, cb: RowValidatorCallback<R>): void => {
                let isValid = false;
                try {
                    isValid = validateFunction(row);
                } catch (e) {
                    return cb(e);
                }
                return cb(null, { row, isValid });
            };
        }
        return (row: R, cb: RowValidatorCallback<R>): void => {
            let cbCalled = false;
            try {
                validateFunction(row, (err, isValid, reason): void => {
                    if (cbCalled) {
                        return;
                    }
                    cbCalled = true;
                    if (err) {
                        cb(err);
                        return;
                    }
                    if (isValid) {
                        cb(null, { row, isValid, reason });
                        return;
                    }
                    cb(null, { row, isValid: false, reason });
                });
            } catch (e) {
                if (cbCalled) {
                    throw e;
                }
                cbCalled = true;
                cb(e);
            }
        };
    }

    private _rowTransform: AsyncRowTransform<I, O> | null = null;

    private _rowValidator: RowValidator<O> | null = null;

    public set rowTransform(transformFunction: RowTransformFunction<I, O>) {
        if (typeof transformFunction !== 'function') {
            throw new TypeError('The transform should be a function');
        }
        this._rowTransform = RowTransformerValidator.createTransform(transformFunction);
    }

    public set rowValidator(validateFunction: RowValidate<O>) {
        if (typeof validateFunction !== 'function') {
            throw new TypeError('The validate should be a function');
        }
        this._rowValidator = RowTransformerValidator.createValidator(validateFunction);
    }

    public transformAndValidate(row: I, cb: RowValidatorCallback<O>): void {
        return this.callTransformer(row, (transformErr, transformedRow): void => {
            if (transformErr) {
                return cb(transformErr);
            }
            if (!transformedRow) {
                return cb(null, { row: null, isValid: true });
            }
            return this.callValidator(transformedRow, (validateErr, validationResult): void => {
                if (validateErr) {
                    return cb(validateErr);
                }
                if (validationResult && !validationResult.isValid) {
                    return cb(null, { row: transformedRow, isValid: false, reason: validationResult.reason });
                }
                return cb(null, { row: transformedRow, isValid: true });
            });
        });
    }

    private callTransformer(row: I, cb: RowTransformCallback<O>): void {
        if (!this._rowTransform) {
            return cb(null, row as unknown as O);
        }
        return this._rowTransform(row, cb);
    }

    private callValidator(row: O, cb: RowValidatorCallback<O>): void {
        if (!this._rowValidator) {
            return cb(null, { row, isValid: true });
        }
        return this._rowValidator(row, cb);
    }
}
