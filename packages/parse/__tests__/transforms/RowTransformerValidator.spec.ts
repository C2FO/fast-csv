import { Row, RowArray, RowValidationResult } from '../../src';
import { RowTransformerValidator } from '../../src/transforms';

describe('RowTransformerValidator', () => {
    const createRowTransformerValidator = <I extends Row, O extends Row>() => {
        return new RowTransformerValidator<I, O>();
    };

    const transformAndValidate = <I extends Row, O extends Row>(
        row: I,
        transformer: RowTransformerValidator<I, O>,
    ): Promise<RowValidationResult<O>> => {
        return new Promise((res, rej) => {
            transformer.transformAndValidate(row, (err, results) => {
                if (err) {
                    return rej(err);
                }
                if (!results) {
                    return rej(new Error('No error or results found'));
                }
                return res(results);
            });
        });
    };

    describe('#transformAndValidate', () => {
        it('should return a valid row if validator and transform are not defined', async () => {
            const row = ['a', 'b'];
            const transformer = createRowTransformerValidator();
            await expect(transformAndValidate(row, transformer)).resolves.toEqual({ row, isValid: true });
        });

        describe('#rowTransform', () => {
            it('should throw an error if the transform is not a function', () => {
                const transformer = createRowTransformerValidator();
                expect(() => {
                    // @ts-ignore
                    transformer.rowTransform = 'foo';
                }).toThrow('The transform should be a function');
            });

            it('should transform a row synchronously', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator<RowArray, RowArray>();
                transformer.rowTransform = (r: RowArray<string>): RowArray => {
                    return r.map((col) => {
                        return col.toUpperCase();
                    });
                };
                await expect(transformAndValidate(row, transformer)).resolves.toEqual({
                    row: ['A', 'B'],
                    isValid: true,
                });
            });

            it('should resolve with an error if the transform throws an error', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator();
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                transformer.rowTransform = (r: Row) => {
                    throw new Error('Expected error');
                };
                await expect(transformAndValidate(row, transformer)).rejects.toThrow('Expected error');
            });

            it('should transform a row asynchronously', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator<RowArray, RowArray>();
                transformer.rowTransform = (r: RowArray<string>, cb) => {
                    setImmediate(() => {
                        cb(
                            null,
                            r.map((col) => {
                                return col.toUpperCase();
                            }),
                        );
                    });
                };
                await expect(transformAndValidate(row, transformer)).resolves.toEqual({
                    row: ['A', 'B'],
                    isValid: true,
                });
            });

            it('should resolve with an error if an error is provided to the callback', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator<RowArray, RowArray>();
                transformer.rowTransform = (r: Row, cb) => {
                    setImmediate(() => {
                        cb(new Error('Expected error'));
                    });
                };
                await expect(transformAndValidate(row, transformer)).rejects.toThrow('Expected error');
            });

            it('should pass synchronous throws from an async transform to the callback', () => {
                const row = ['a', 'b'];
                const expectedError = new Error('Async transform sync error');
                const transformer = createRowTransformerValidator<RowArray, RowArray>();
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                transformer.rowTransform = (r: Row, cb) => {
                    throw expectedError;
                };
                const cb = jest.fn();
                transformer.transformAndValidate(row, cb);
                expect(cb).toHaveBeenCalledTimes(1);
                expect(cb).toHaveBeenCalledWith(expectedError);
            });

            it('should ignore a late callback after an async transform throws synchronously', async () => {
                const row = ['a', 'b'];
                const expectedError = new Error('Async transform sync error');
                const transformer = createRowTransformerValidator<RowArray, RowArray>();
                transformer.rowTransform = (r: RowArray, next) => {
                    setImmediate(() => {
                        next(new Error('Late async transform error'));
                    });
                    throw expectedError;
                };
                const cb = jest.fn();
                transformer.transformAndValidate(row, cb);
                await new Promise((resolve) => {
                    setImmediate(resolve);
                });
                expect(cb).toHaveBeenCalledTimes(1);
                expect(cb).toHaveBeenCalledWith(expectedError);
            });

            it('should rethrow errors thrown by the downstream callback after an async transform invokes it', () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator<RowArray, RowArray>();
                transformer.rowTransform = (r: RowArray, cb) => {
                    cb(null, r);
                };
                const cb = jest.fn(() => {
                    throw new Error('Downstream error');
                });
                expect(() => {
                    transformer.transformAndValidate(row, cb);
                }).toThrow('Downstream error');
                expect(cb).toHaveBeenCalledTimes(1);
            });
        });

        describe('#rowValidator', () => {
            it('should throw an error if the validator is not a function', () => {
                const transformer = createRowTransformerValidator();
                expect(() => {
                    // @ts-ignore
                    transformer.rowValidator = 'foo';
                }).toThrow('The validate should be a function');
            });

            it('should validate a row synchronously', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator();
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                transformer.rowValidator = (r: Row) => {
                    return false;
                };
                await expect(transformAndValidate(row, transformer)).resolves.toEqual({
                    row,
                    isValid: false,
                    reason: undefined,
                });
            });

            it('should validate a row asynchronously', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator();
                transformer.rowValidator = (r: Row, cb) => {
                    setImmediate(() => {
                        cb(null, false);
                    });
                };
                await expect(transformAndValidate(row, transformer)).resolves.toEqual({
                    row,
                    isValid: false,
                    reason: undefined,
                });
            });

            it('should validate a row asynchronously with a reason', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator();
                transformer.rowValidator = (r: Row, cb) => {
                    setImmediate(() => {
                        cb(null, false, 'just because');
                    });
                };
                await expect(transformAndValidate(row, transformer)).resolves.toEqual({
                    row,
                    isValid: false,
                    reason: 'just because',
                });
            });

            it('should resolve with an error if the validate throws an error', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator();
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                transformer.rowValidator = (r: Row) => {
                    throw new Error('Expected error');
                };
                await expect(transformAndValidate(row, transformer)).rejects.toThrow('Expected error');
            });

            it('should resolve with an error if an error is provided to the callback', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator();
                transformer.rowValidator = (r: Row, cb) => {
                    setImmediate(() => {
                        cb(new Error('Expected error'));
                    });
                };
                await expect(transformAndValidate(row, transformer)).rejects.toThrow('Expected error');
            });

            it('should pass synchronous validator throws to the callback instead of throwing synchronously', () => {
                const row = ['a', 'b'];
                const expectedError = new Error('Sync validator error');
                const transformer = createRowTransformerValidator();
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                transformer.rowValidator = (r: Row) => {
                    throw expectedError;
                };
                const cb = jest.fn();
                transformer.transformAndValidate(row, cb);
                expect(cb).toHaveBeenCalledTimes(1);
                expect(cb).toHaveBeenCalledWith(expectedError);
            });

            it('should pass synchronous throws from an async validator to the callback', () => {
                const row = ['a', 'b'];
                const expectedError = new Error('Async validator sync error');
                const transformer = createRowTransformerValidator();
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                transformer.rowValidator = (r: Row, cb) => {
                    throw expectedError;
                };
                const cb = jest.fn();
                transformer.transformAndValidate(row, cb);
                expect(cb).toHaveBeenCalledTimes(1);
                expect(cb).toHaveBeenCalledWith(expectedError);
            });

            it('should ignore a late callback after an async validator throws synchronously', async () => {
                const row = ['a', 'b'];
                const expectedError = new Error('Async validator sync error');
                const transformer = createRowTransformerValidator();
                transformer.rowValidator = (r: Row, next) => {
                    setImmediate(() => {
                        next(new Error('Late async validator error'));
                    });
                    throw expectedError;
                };
                const cb = jest.fn();
                transformer.transformAndValidate(row, cb);
                await new Promise((resolve) => {
                    setImmediate(resolve);
                });
                expect(cb).toHaveBeenCalledTimes(1);
                expect(cb).toHaveBeenCalledWith(expectedError);
            });

            it('should pass sync validator throws after an async transform to the callback', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator<RowArray, RowArray>();
                transformer.rowTransform = (r: RowArray, cb) => {
                    setImmediate(() => {
                        cb(null, r);
                    });
                };
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                transformer.rowValidator = (r: Row) => {
                    throw new Error('Validator after async transform');
                };
                await expect(transformAndValidate(row, transformer)).rejects.toThrow('Validator after async transform');
            });

            it('should pass async validator sync throws after an async transform to the callback', async () => {
                const row = ['a', 'b'];
                const transformer = createRowTransformerValidator<RowArray, RowArray>();
                transformer.rowTransform = (r: RowArray, cb) => {
                    setImmediate(() => {
                        cb(null, r);
                    });
                };
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                transformer.rowValidator = (r: Row, cb) => {
                    throw new Error('Async validator after async transform');
                };
                await expect(transformAndValidate(row, transformer)).rejects.toThrow(
                    'Async validator after async transform',
                );
            });

            it('should rethrow errors thrown by the downstream callback after a validator invokes it', () => {
                const row = ['a', 'b'];
                const syncTransformer = createRowTransformerValidator();
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                syncTransformer.rowValidator = (r: Row) => {
                    return true;
                };
                const syncCb = jest.fn(() => {
                    throw new Error('Downstream sync validator error');
                });
                expect(() => {
                    syncTransformer.transformAndValidate(row, syncCb);
                }).toThrow('Downstream sync validator error');
                expect(syncCb).toHaveBeenCalledTimes(1);

                const asyncTransformer = createRowTransformerValidator();
                asyncTransformer.rowValidator = (r: Row, cb) => {
                    cb(null, true);
                };
                const asyncCb = jest.fn(() => {
                    throw new Error('Downstream async validator error');
                });
                expect(() => {
                    asyncTransformer.transformAndValidate(row, asyncCb);
                }).toThrow('Downstream async validator error');
                expect(asyncCb).toHaveBeenCalledTimes(1);
            });
        });
    });
});
