const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { Readable } = require('node:stream');
const { parseArgs } = require('node:util');
const current = require('..');

// Split these inputs at every byte boundary, including inside escapes, CRLF and UTF-8 sequences.
const fixtures = [
    {
        csv: '\uFEFF"a""b","東京,🙂"\r\n,"line\r\nbreak"',
        expected: [
            ['a"b', '東京,🙂'],
            ['', 'line\r\nbreak'],
        ],
    },
    {
        options: { delimiter: '\t', quote: "'", escape: '\\' },
        csv: "'it\\'s'\t'a\\\\b'\t\r",
        expected: [["it's", 'a\\b', '']],
    },
    {
        options: { delimiter: '|', quote: null, trim: true },
        csv: ' "literal" | a"b || end ',
        expected: [['"literal"', 'a"b', '', 'end']],
    },
];

function generate(seed) {
    // A separate PRNG per case lets a failing seed run in isolation.
    let state = Math.imul(seed, 0x9e3779b1);
    const random = (max) => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return Math.floor((state / 2 ** 32) * max);
    };
    const pick = (values) => values[random(values.length)];
    const delimiter = pick([',', ';', '\t', '|', '.', '+', ' ', '§']);
    const quote = pick(['"', "'"]);
    const escape = pick([quote, '\\']);
    const eol = pick(['\n', '\r', '\r\n']);
    const trim = random(4) === 0;
    const parts = ['abc', '42', ' café ', '東京', '🙂', quote, escape, delimiter, eol];
    const field = () => Array.from({ length: random(6) }, () => pick(parts)).join('');
    const width = 2 + random(6);
    const rows = Array.from({ length: 1 + random(6) }, () => Array.from({ length: width }, field));

    // Encode the generated values independently of both fast-csv packages.
    const encode = (value) => {
        if (!value.includes(delimiter) && !value.includes(quote) && !/[\r\n]/.test(value) && random(4)) {
            return value;
        }
        const text = escape === quote ? value : value.replaceAll(escape, escape + escape);
        return quote + text.replaceAll(quote, escape + quote) + quote;
    };
    const csv = rows.map((row) => row.map(encode).join(delimiter)).join(eol) + pick(['', eol]);
    const expected = trim ? rows.map((row) => row.map((value) => value.trim())) : rows;
    return { csv, expected, options: { delimiter, quote, escape, trim }, chunkSize: () => 1 + random(13) };
}

async function check({ csv, options, expected, chunkSize = () => 1 }, label, baseline) {
    const data = Buffer.from(csv);
    const chunks = [];
    for (let offset = 0; offset < data.length;) {
        const end = offset + chunkSize();
        chunks.push(data.subarray(offset, end));
        offset = end;
    }
    async function compare(parser, input, reference, mode) {
        try {
            const rows = await parser.parseStream(Readable.from(input), options).toArray();
            assert.deepStrictEqual(rows, reference);
            return rows;
        } catch (error) {
            console.error(`Failed: ${label} (${mode})`);
            console.error(JSON.stringify({ csv, options, chunkBytes: input.map((chunk) => chunk.length) }));
            throw error;
        }
    }
    const rows = await compare(current, [data], expected, 'current, whole');
    await compare(current, chunks, rows, 'current, chunked');
    if (baseline) {
        await compare(baseline, [data], rows, 'baseline, whole');
        await compare(baseline, chunks, rows, 'baseline, chunked');
    }
}

async function main() {
    const { values } = parseArgs({
        options: {
            seed: { type: 'string', default: '1355' },
            cases: { type: 'string', default: '1000' },
            baseline: { type: 'string' },
        },
    });
    const seed = Number(values.seed.trim() || NaN);
    const count = Number(values.cases);
    assert(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32, '--seed must be an unsigned 32-bit integer');
    assert(Number.isSafeInteger(count) && count > 0, '--cases must be a positive integer');
    assert(values.baseline !== '', '--baseline must be a package directory or entry file');
    const baseline = values.baseline ? require(resolve(values.baseline)) : null;
    for (const [index, fixture] of fixtures.entries()) {
        await check(fixture, `fixture ${index + 1}`, baseline);
    }
    for (let i = 0; i < count; i += 1) {
        const caseSeed = (seed + i) >>> 0;
        await check(generate(caseSeed), `--seed ${caseSeed} --cases 1`, baseline);
    }
    const mode = baseline ? 'current vs baseline' : 'current';
    console.log(`Passed ${fixtures.length} fixtures and ${count} generated cases (seed ${seed}, ${mode}).`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
