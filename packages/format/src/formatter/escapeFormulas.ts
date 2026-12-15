/**
 * Mitigate spreadsheet formula injection when untrusted strings are opened in Excel-like apps.
 * See https://owasp.org/www-community/attacks/CSV_Injection and node-csv PR 387.
 */
export const prefixFieldIfFormulaInjectionRisk = (value: string, escapeFormulas = true, rawField?: unknown): string => {
    if (!escapeFormulas || value.length === 0 || typeof rawField === 'number' || typeof rawField === 'bigint') {
        return value;
    }
    switch (value[0]) {
        case '-':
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
