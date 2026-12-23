const fs = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const { setImmediate } = require('node:timers/promises');
const { parse } = require('@fast-csv/parse');

function importBatches(source, save) {
    return pipeline(source, parse({ headers: true }), async (rows) => {
        let batch = [];
        for await (const row of rows) {
            batch.push(row);
            if (batch.length === 2) {
                await save(batch);
                batch = [];
            }
        }
        // Parsing has finished, but the last batch may still need saving.
        if (batch.length) {
            await save(batch);
        }
    });
}

if (require.main === module) {
    const file = path.join(__dirname, '..', 'assets', 'routes.csv');
    const save = async (batch) => {
        await setImmediate(); // Stand in for an asynchronous write.
        console.log(batch.map((row) => row.route).join(' | '));
    };

    importBatches(fs.createReadStream(file), save)
        .then(() => console.log('All batches finished'))
        .catch((error) => {
            console.error(error);
            process.exitCode = 1;
        });
}

module.exports = importBatches;

// Output:
// Airport, express | Harbor
// Old Town
// All batches finished
