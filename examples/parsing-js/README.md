`@fast-csv/parse` javascript parsing examples.

## Usage

To run all examples

```sh
npm run all-examples
```

To see a list of all available examples

```sh
npm run list
```

To run a specific example

```sh
npm run example -- {example_name}
```

## Wait for asynchronous batches

An `async` listener on `data` can still be working when the parser emits `end`.
[This example](examples/async_batches.example.js) uses `pipeline` with an async
iterator to wait for one batch at a time. Three rows form a batch of two and a
final batch of one. If a write rejects, the pipeline rejects and the completion
message is skipped. The pipeline cannot roll back earlier writes.

To use your own writer, pass a readable stream and a function that returns a
promise to the example’s `importBatches(source, save)` export.

```sh
npm run example -- async_batches
```
