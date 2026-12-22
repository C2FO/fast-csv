---
title: Benchmarks
---

[Source in github](https://github.com/C2FO/fast-csv/tree/master/examples/benchmark)

## Reproducing a comparison

The figures below are historical reference measurements, not cross-machine performance targets. To measure the current parser, run the [benchmark harness](https://github.com/C2FO/fast-csv/tree/master/examples/benchmark) on Node.js 22 or later. It streams identical input chunks through each parser, alternates their run order, and reports median timings. Regular scenarios use 64 KiB chunks; comment-heavy scenarios also use a whole buffer to check scanning behavior. Compare with a published parser and verify every parsed row outside the timed runs with:

```sh
pnpm --filter @fast-csv/parse build
pnpm --filter fast-csv-benchmarks run benchmarks -- --baseline /path/to/node_modules/@fast-csv/parse --verify-all
```

## Quoted

A csv with quoted columns.

This is benchmark is important because quoted columns require additional logic to parse.

| Type   | Row Count | No. Runs | Avg     |
| ------ | --------- | -------- | ------- |
| quoted | 1000      | 5        | 10.8ms  |
| quoted | 10000     | 5        | 70.8ms  |
| quoted | 20000     | 5        | 144.2ms |
| quoted | 50000     | 5        | 356.6ms |
| quoted | 100000    | 5        | 712.2ms |

## Non-quoted

A csv without quoted columns.

Non-quoted fields require less logic to be parsed, and should be faster.

| Type      | Row Count | No. Runs | Avg     |
| --------- | --------- | -------- | ------- |
| nonquoted | 1000      | 5        | 15ms    |
| nonquoted | 10000     | 5        | 62ms    |
| nonquoted | 20000     | 5        | 102.2ms |
| nonquoted | 50000     | 5        | 259ms   |
| nonquoted | 100000    | 5        | 513ms   |
