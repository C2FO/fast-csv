/**
 * Mitigate spreadsheet formula injection when untrusted strings are opened in Excel-like apps.
 * See https://owasp.org/www-community/attacks/CSV_Injection and node-csv PR 387.
 */
export const prefixFieldIfFormulaInjectionRisk = (value: string): string => {
    if (value.length === 0) {
        return value;
    }
    switch (value[0]) {
        case '-':
            return `'${value}`;
        case '=':
        case '+':
        case '@':
        case '\t':
        case '\r':
        case '\uFF1D': // Unicode '='
        case '\uFF0B': // Unicode '+'
        case '\uFF0D': // Unicode '-'
        case '\uFF20': // Unicode '@'
            return `'${value}`;
        default:
            return value;
    }
};
