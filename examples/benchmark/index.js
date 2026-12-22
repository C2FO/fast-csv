'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const { isDeepStrictEqual, parseArgs } = require('node:util');
const { performance } = require('node:perf_hooks');
const current = require('../../packages/parse');

const CHUNK_SIZE = 64 * 1024;

function getScenarios() {
    const scenarios = [];
    for (const type of ['nonquoted', 'quoted']) {
        for (const rows of [1000, 10000, 20000, 50000, 100000]) {
            const file = path.join(__dirname, 'assets', `${rows}.${type}.csv`);
            scenarios.push({ name: `${type} ${rows}`, rows, data: fs.readFileSync(file) });
        }
    }

    const quotedValue = `${'long quoted field, '.repeat(128)}${'with escaped "quotes" '.repeat(64)}`;
    const escapedValue = `"${quotedValue.replaceAll('"', '""')}"`;
    const longCsv = `large,tag\n${Array.from({ length: 1000 }, (_, index) => `${escapedValue},row-${index}`).join('\n')}\n`;
    scenarios.push({ name: 'long-quoted 1000', rows: 1000, data: Buffer.from(longCsv) });
    for (const [label, eol] of [
        ['LF', '\n'],
        ['CR', '\r'],
        ['CRLF', '\r\n'],
    ]) {
        const data = Buffer.from('a,b' + eol + ('#comment' + eol).repeat(100000) + '1,2' + eol);
        const scenario = { rows: 1, data, options: { headers: true, comment: '#', ignoreEmpty: true } };
        scenarios.push({ ...scenario, name: 'comments-' + label + ' 100000 (64KiB)' });
        scenarios.push({ ...scenario, name: 'comments-' + label + ' 100000 (whole)', chunks: [data] });
    }

    return scenarios.map((scenario) => ({
        ...scenario,
        options: scenario.options || { headers: true },
        chunks:
            scenario.chunks ||
            Array.from({ length: Math.ceil(scenario.data.length / CHUNK_SIZE) }, (_, index) =>
                scenario.data.subarray(index * CHUNK_SIZE, Math.min((index + 1) * CHUNK_SIZE, scenario.data.length)),
            ),
    }));
}

function parseAll(parser, chunks, options) {
    return parser.parseStream(Readable.from(chunks), options).toArray();
}

function countRows(parser, chunks, options) {
    return new Promise((resolve, reject) => {
        let count = 0;
        parser
            .parseStream(Readable.from(chunks), options)
            .on('data', () => {
                count += 1;
            })
            .on('error', reject)
            .on('end', () => resolve(count));
    });
}

function median(values) {
    const sorted = [...values].sort((left, right) => left - right);
    return sorted[Math.floor(sorted.length / 2)];
}

async function measure(parser, chunks, expectedRows, options) {
    const start = performance.now();
    const count = await countRows(parser, chunks, options);
    const elapsed = performance.now() - start;
    if (count !== expectedRows) {
        throw new Error(`Row count mismatch: expected ${expectedRows}, received ${count}`);
    }
    return elapsed;
}

function verifyRows(scenario, currentRows, baselineRows, verifyAll) {
    if (currentRows.length !== scenario.rows || baselineRows.length !== scenario.rows) {
        throw new Error(
            `${scenario.name}: row count mismatch (expected ${scenario.rows}, current ${currentRows.length}, baseline ${baselineRows.length})`,
        );
    }
    const indexes = verifyAll
        ? Array.from({ length: scenario.rows }, (_, index) => index)
        : [...new Set([0, scenario.rows - 1])];
    for (const index of indexes) {
        if (!isDeepStrictEqual(currentRows[index], baselineRows[index])) {
            throw new Error(
                `${scenario.name}: output mismatch at data row ${index + 1}\ncurrent: ${JSON.stringify(currentRows[index])}\nbaseline: ${JSON.stringify(baselineRows[index])}`,
            );
        }
    }
    return indexes.length;
}

function formatMs(value) {
    return `${value.toFixed(2)} ms`;
}

async function main() {
    if (Number(process.versions.node.split('.')[0]) < 22) {
        throw new Error(`Node.js 22 or later is required; received ${process.version}`);
    }
    const { values } = parseArgs({
        options: {
            baseline: { type: 'string' },
            runs: { type: 'string', default: '7' },
            'verify-all': { type: 'boolean', default: false },
        },
    });
    const runs = Number(values.runs);
    if (!Number.isSafeInteger(runs) || runs < 1 || runs > 31) {
        throw new Error('--runs must be an integer between 1 and 31');
    }
    if (values.baseline === '') {
        throw new Error('--baseline must be a package directory or entry file');
    }
    const baseline = values.baseline ? require(path.resolve(values.baseline)) : null;
    const scenarios = getScenarios();
    const resultRows = [];

    for (const scenario of scenarios) {
        if (baseline) {
            const currentRows = await parseAll(current, scenario.chunks, scenario.options);
            const baselineRows = await parseAll(baseline, scenario.chunks, scenario.options);
            const verifiedRows = verifyRows(scenario, currentRows, baselineRows, values['verify-all']);
            console.log(
                `${scenario.name}: verified ${verifiedRows}${values['verify-all'] ? '' : ' spot-check'} row(s)`,
            );
        }

        // Warm each parser before interleaving timed runs so JIT and first-read effects are shared by both.
        await measure(current, scenario.chunks, scenario.rows, scenario.options);
        if (baseline) {
            await measure(baseline, scenario.chunks, scenario.rows, scenario.options);
        }
        const currentTimes = [];
        const baselineTimes = [];
        for (let run = 0; run < runs; run += 1) {
            const parsers = baseline && run % 2 === 0 ? [baseline, current] : [current, baseline].filter(Boolean);
            for (const parser of parsers) {
                // Deliberately interleave versions and reverse the first parser each run to reduce drift bias.
                // eslint-disable-next-line no-await-in-loop
                const elapsed = await measure(parser, scenario.chunks, scenario.rows, scenario.options);
                if (parser === current) {
                    currentTimes.push(elapsed);
                } else {
                    baselineTimes.push(elapsed);
                }
            }
        }
        const currentMedian = median(currentTimes);
        const baselineMedian = baseline ? median(baselineTimes) : null;
        resultRows.push({
            scenario: scenario.name,
            rows: scenario.rows,
            baselineMedian,
            currentMedian,
            speedup: baselineMedian === null ? null : baselineMedian / currentMedian,
        });
    }

    console.log(`\nInterleaved median of ${runs} timed run(s) per parser on Node ${process.version}`);
    console.log('| Scenario | Rows | Baseline median | Current median | Speedup |');
    console.log('| --- | ---: | ---: | ---: | ---: |');
    for (const result of resultRows) {
        console.log(
            `| ${result.scenario} | ${result.rows} | ${result.baselineMedian === null ? '—' : formatMs(result.baselineMedian)} | ${formatMs(result.currentMedian)} | ${result.speedup === null ? '—' : `${result.speedup.toFixed(2)}×`} |`,
        );
    }
}

main().catch((error) => {
    console.error(error.stack || error);
    process.exitCode = 1;
});
