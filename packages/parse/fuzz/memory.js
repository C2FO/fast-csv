const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { setImmediate } = require('node:timers/promises');
const { parseStream } = require('..');

const ROWS = 64;
const FIELD_SIZE = 512 * 1024;
const MAX_RETAINED_BYTES = 8 * 1024 * 1024;

async function heapUsedAfterGC() {
    await setImmediate();
    global.gc();
    await setImmediate();
    global.gc();
    return process.memoryUsage().heapUsed;
}

async function retainIds(scenario) {
    const kept = [];
    for (let index = 0; index < ROWS; index += 1) {
        const id = 'id-' + String(index).padStart(30, '0') + scenario.suffix;
        const csv = scenario.encode(id) + ',' + 'x'.repeat(FIELD_SIZE) + '\n';
        const data = Buffer.from(csv, scenario.options.encoding);
        const chunks = [];
        for (let offset = 0; offset < data.length; offset += 64 * 1024) {
            chunks.push(data.subarray(offset, offset + 64 * 1024));
        }
        const rows = await parseStream(Readable.from(chunks), scenario.options)
            .transform((row) => ({ id: row[0] }))
            .toArray();
        assert.deepStrictEqual(rows, [{ id }]);
        kept.push(...rows);
    }
    return kept;
}

async function check(scenario) {
    const before = await heapUsedAfterGC();
    const kept = await retainIds(scenario);
    const retainedBytes = (await heapUsedAfterGC()) - before;
    assert.equal(kept.length, ROWS);
    assert(
        retainedBytes < MAX_RETAINED_BYTES,
        scenario.name + ': retained ' + (retainedBytes / 2 ** 20).toFixed(2) + ' MiB for ' + ROWS + ' short IDs',
    );
    console.log(scenario.name + ': retained ' + (retainedBytes / 2 ** 20).toFixed(2) + ' MiB');
}

async function main() {
    assert.equal(typeof global.gc, 'function', 'Run this check with node --expose-gc');
    const scenarios = [
        { name: 'unquoted', encode: (id) => id },
        { name: 'quoted', encode: (id) => '"' + id + '"' },
        { name: 'escaped', encode: (id) => '"' + id.replaceAll('"', '""') + '"', suffix: '-"東京🙂"' },
        { name: 'trim', encode: (id) => '"  ' + id + '  "', options: { trim: true } },
        { name: 'ltrim', encode: (id) => '  ' + id, options: { ltrim: true } },
        { name: 'rtrim', encode: (id) => id + '  ', options: { rtrim: true } },
        { name: 'UTF-16', encode: (id) => id, suffix: '-東京🙂-\ud800-\udc00', options: { encoding: 'utf16le' } },
    ];
    for (const scenario of scenarios) {
        await check({ suffix: '', options: {}, ...scenario });
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
