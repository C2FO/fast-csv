export const PARSE_ERROR_PREVIEW_MAX = 128;

/** Short, bounded preview for parse errors (no large hostile input in messages). */
export function formatParsePreview(text: string): string {
    const normalized = text.replace(/\r\n/g, '\\n').replace(/\r/g, '\\r').replace(/\n/g, '\\n');
    if (normalized.length <= PARSE_ERROR_PREVIEW_MAX) {
        return normalized;
    }
    return `${normalized.slice(0, PARSE_ERROR_PREVIEW_MAX)}…`;
}
