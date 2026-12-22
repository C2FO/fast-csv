# Parser fuzz checks

From `packages/parse`, after building the package with Node.js 22 or later:

```sh
pnpm run fuzz
pnpm run fuzz --seed 42 --cases 10000 --baseline /path/to/node_modules/@fast-csv/parse
```

The default run checks 1,000 generated CSVs starting at seed `1355`. Each case starts with known rows and encodes them independently of fast-csv, varying delimiters, quoting, escaping and line endings. The script checks the parsed rows for both whole and randomly chunked UTF-8 input. Fixed cases also exercise one-byte chunks.

- `--seed` sets the first unsigned 32-bit seed. Each case increments the seed by one.
- `--cases` sets the positive number of generated cases.
- `--baseline` runs the same inputs through another built parser and compares its rows with the current build. Use an absolute path or a path relative to the working directory, pointing to the package directory or its entry file.

On failure the script exits nonzero and prints the mode, CSV, options and chunk sizes. To replay a generated case, run `pnpm run fuzz --seed <reported-seed> --cases 1` with the same `--baseline` if applicable. Fixed cases run every time.

## Retained-memory regression check

After building, run `pnpm run test:memory`. The script enables explicit GC and parses 64 rows containing a short ID and a 512 KiB field, keeping only the ID through a row transform. It checks unquoted, quoted, escaped, trimmed and UTF-16 inputs delivered in 64 KiB chunks. Keeping those IDs must retain less than 8 MiB after GC; a parser that returns slices of the entire input retains at least 32 MiB. This is a separate check because it needs `--expose-gc` and measures heap usage outside Jest.
