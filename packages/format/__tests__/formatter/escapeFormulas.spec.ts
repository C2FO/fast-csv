import { prefixFieldIfFormulaInjectionRisk } from '../../src/formatter/escapeFormulas';

describe('prefixFieldIfFormulaInjectionRisk', () => {
    it.each([
        ['=1+1', "'=1+1"],
        ['+cmd', "'+cmd"],
        ['-unsafe', "'-unsafe"],
        ['@SUM(A1)', "'@SUM(A1)"],
        ['\ttab', "'\ttab"],
        ['\rcr', "'\rcr"],
        ['\uFF1Dfullwidth', "'\uFF1Dfullwidth"],
        ['\uFF0Bplus', "'\uFF0Bplus"],
        ['\uFF0Dminus', "'\uFF0Dminus"],
        ['\uFF20at', "'\uFF20at"],
    ])('prefixes %j', (input, expected) => {
        expect(prefixFieldIfFormulaInjectionRisk(input)).toBe(expected);
    });

    it('leaves safe values unchanged', () => {
        expect(prefixFieldIfFormulaInjectionRisk('hello')).toBe('hello');
        expect(prefixFieldIfFormulaInjectionRisk('')).toBe('');
        expect(prefixFieldIfFormulaInjectionRisk('123')).toBe('123');
    });
});
