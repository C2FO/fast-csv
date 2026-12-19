---
title: Options
---

All of the following options can be passed to any of the [formatting methods](methods.mdx).

## delimiter

**Type**: `string` **Default**: `','`

Specify an alternate field delimiter such as `;` or `\t`. [Example](./examples.mdx#alternate-delimiter)

:::note
When specifying an alternate `delimiter` you may only pass in a single character delimiter
:::

## rowDelimiter

**Type**: `string` **Default**: `'\n'`

Specify an alternate row delimiter (i.e `\r\n`). [Example](./examples.mdx#alternate-rowdelimiter)

With a multi-character row delimiter, the formatter quotes a final field if the delimiter could start
inside it. For example, with `rowDelimiter: '||'`, the last field `part|` is written as `"part|"` so its
trailing pipe stays in the field. A value like `a|b` needs no quotes.

## quote

**Type**: `string|boolean` **Default**: `'"'`

If provided as a string it will be used to quote fields that contain a delimiter. [Example](./examples.mdx#alternate-quote)

```
"first,name",last name`
```

If set to `true` the default quote will be used.

:::note
This is the same as not providing the option
:::

If set to `false` then quoting will be disabled
:::caution
If your field could contain a delimiter then you may end up with extra columns
:::

## escape

**Type**: `string` **Default**: `'"'`

The character used to escape an embedded quote. When `escape` differs from `quote`, the formatter also doubles each literal escape character inside quoted fields. [Example](./examples.mdx#alternate-escape)

`i.e`: `First,"Name"' => '"First,""Name"""`

## escapeFormulas

**Type**: `boolean` **Default**: `false`

When `true`, string values that start with characters spreadsheet programs treat as formulas (`=`, `+`, `-`, `@`, tab, carriage return, and common fullwidth Unicode equivalents) are prefixed with a leading single quote (`'`) before quoting runs. This reduces [CSV / formula injection](https://owasp.org/www-community/attacks/CSV_Injection) risk when end users open generated files in Excel or similar tools.

Numeric values (`number`/`bigint`, e.g. `-5`) are written as-is; everything else is stringified and guarded. Headers are guarded too. Note that the leading `'` is kept as literal data by most CSV consumers, so a negative-number _string_ such as `"-5"` will also be prefixed.

This option is **opt-in** and off by default; sanitizing exported data remains the application's responsibility. The behavior aligns with [node-csv `escape_formulas`](https://github.com/adaltas/node-csv/pull/387).

You can also sanitize in a [`transform`](#transform), for example:

```ts
transform: (row) => ({
    ...row,
    notes: /^[=+\-@\t\r]/.test(row.notes ?? '') ? `'${row.notes}` : row.notes,
}),
```

## includeEndRowDelimiter

**Type**: `boolean` **Default**: `false`

Set to `true` to include a row delimiter at the end of the csv.

## writeBOM

**Type**: `boolean` **Default**: `false`

Set to `true` if you want the first character written to the stream to be a utf-8 BOM character.

## headers

**Type**: `null|boolean|string[]` **Default**: `null`

If `true` then the headers will be auto detected from the first row. [Example](./examples.mdx#auto-discovery)

- If the row is a one-dimensional array then the `headers` will be the first row processed
- If the row is an object then the keys will be used.
- If the row is an array of two element arrays (`[ ['header', 'column'], ['header2', 'column2'] ]`) then the first element in each array will be used.

If there is not a headers row and you want to provide one then set to a `string[]`. [Example](./examples.mdx#provided-headers)

:::note

- If the row is an object the headers must match fields in the object, otherwise you will end up with empty fields
- If there are more headers than columns then additional empty columns will be added
  :::

## writeHeaders

**Type**: `boolean` **Default**: `true`

Set to false you dont want to write headers.

:::info
This option can be used to append to an existing csv.
:::
:::note

- If the **headers** option is set to **true** and the **writeHeaders** option set to **false** then any auto discovered headers will not be written in the output. [Example](./examples.mdx#do-not-write-headers)
- If **headers** is a **string[]** and **writeHeaders** is **false** then they will not be written. [Example](./examples.mdx#specify-column-order-without-headers)
  :::

## alwaysWriteHeaders

**Type**: `boolean` **Default**: `false`

Set to true if you always want headers written, even if no rows are written.

:::caution
This will throw an error if headers are not specified as an array.
:::

## quoteColumns

**Type**: `boolean|boolean[]|{[string]: boolean}` **Default**: `false`

If `true` then columns and headers will be quoted (unless `quoteHeaders` is specified).

- [Example](./examples.mdx#boolean)
- [Quote Columns NOT Headers Example](./examples.mdx#quote-columns-not-headers)

If it is an object then each key that has a true value will be quoted ((unless `quoteHeaders` is specified). [Example](./examples.mdx#object)

If it is an array then each item in the array that is true will have the column at the corresponding index quoted (unless `quoteHeaders` is specified). [Example](./examples.mdx#boolean-1)
:::note
If `quoteHeaders` is not specified this option will apply to both columns and headers.
:::

## quoteHeaders

**Type**: `boolean|boolean[]|{[string]: boolean}` **Default**: the `quoteColumns` value

If `true` then all headers will be quoted.

If it is an object then each key that has a true value will be quoted (see example below)

If it is an array then each item in the array that is true will have the header at the corresponding index quoted

## transform

**Type**: `(row) => Row | (row, cb) => void` **Default**: `null`

A function that accepts a row and returns a transformed one to be written, or your function can accept an optional callback to do async transformations.
