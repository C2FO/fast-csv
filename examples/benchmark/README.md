# Parser benchmarks

Run on Node.js 22 or later, from the repository root:

```sh
pnpm --filter @fast-csv/parse build
pnpm --filter fast-csv-benchmarks run benchmarks
```

To compare with an unpacked published parser package (for example, `@fast-csv/parse@6.2.3`), pass its package directory and check every output row before timing:

```sh
pnpm --filter fast-csv-benchmarks run benchmarks -- --baseline /path/to/node_modules/@fast-csv/parse --verify-all
```

An entry file and a path relative to the current working directory are also accepted. `--runs N` controls the number of timed runs per version (default `7`).

The benchmark reuses the bundled quoted and unquoted CSV assets at all five row counts, plus a generated 1,000-row scenario with long quoted fields and escaped quotes. Each input is read once and split into shared 64 KiB `Buffer` chunks; both parsers use the same `headers: true` options, and the benchmark measures parsing without a row transform. Both parsers are warmed before runs are interleaved, with the first version reversed on alternating runs. Results report the per-version median and the baseline-to-current throughput ratio.

With `--baseline`, the default check compares the row count and first and last data rows for each scenario. `--verify-all` compares every parsed row outside the timed runs and stops at the first mismatch. The script prints results to stdout and does not overwrite this README or any input asset.
