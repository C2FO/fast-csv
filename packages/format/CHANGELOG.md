# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [5.1.2](https://github.com/C2FO/fast-csv/compare/v5.1.1...v5.1.2) (2026-12-16)

### Bug Fixes

- **format:** preserve custom escapes around embedded quotes and with quoting disabled ([#1343](https://github.com/C2FO/fast-csv/issues/1343)) ([cd56cd7](https://github.com/C2FO/fast-csv/commit/cd56cd70444ef53f2ab03de6e6ece55d75ae4f94)), closes [#1342](https://github.com/C2FO/fast-csv/issues/1342)
- **format:** preserve varying widths in headerless key-value rows ([#1354](https://github.com/C2FO/fast-csv/issues/1354)) ([ccb5705](https://github.com/C2FO/fast-csv/commit/ccb5705bbba4b74d9a2bffa0c02fd161cd7b76c3))

## [5.1.1](https://github.com/C2FO/fast-csv/compare/v5.1.0...v5.1.1) (2026-12-15)

### Bug Fixes

- **format:** stop spurious quoting for pipe and multi-char delimiters ([#1351](https://github.com/C2FO/fast-csv/issues/1351)) ([1ac0c3e](https://github.com/C2FO/fast-csv/commit/1ac0c3e583c22db177fb9b990816d467bc523df6)), closes [#787](https://github.com/C2FO/fast-csv/issues/787) [#787](https://github.com/C2FO/fast-csv/issues/787) [#1253](https://github.com/C2FO/fast-csv/issues/1253) [#1318](https://github.com/C2FO/fast-csv/issues/1318)

# [5.1.0](https://github.com/C2FO/fast-csv/compare/v5.0.9...v5.1.0) (2026-12-15)

### Bug Fixes

- **ci:** move escapeFormulas fuzz test to fast-csv package, fix prettier ([96b77ae](https://github.com/C2FO/fast-csv/commit/96b77aea8d0d745ba3d64c5f7dc7d90b77deb8b6))
- **format:** guard non-numeric stringifiables, header test, safer docs example ([d8f9de0](https://github.com/C2FO/fast-csv/commit/d8f9de0fb355d5b2365bf474410df6a210c1fbd3))
- **format:** only escape string fields for escapeFormulas; add fuzz tests ([833226b](https://github.com/C2FO/fast-csv/commit/833226b738ce18d7e5fae9a6f5e02ef6703c671b))

### Features

- **format:** add opt-in escapeFormulas spreadsheet guard ([a8abb9c](https://github.com/C2FO/fast-csv/commit/a8abb9c9e93e3833c93ad759b8daa64d2c38a289))

## [5.0.9](https://github.com/C2FO/fast-csv/compare/v5.0.8...v5.0.9) (2026-12-15)

### Bug Fixes

- **security:** cap parse buffer, truncate errors, fix format escape ([4fc6149](https://github.com/C2FO/fast-csv/commit/4fc614925ad4c13c08ecfd8833217303c34d8ad0))

## [5.0.8](https://github.com/C2FO/fast-csv/compare/v5.0.7...v5.0.8) (2026-10-05)

**Note:** Version bump only for package @fast-csv/format

## [5.0.7](https://github.com/C2FO/fast-csv/compare/v5.0.2...v5.0.7) (2026-05-06)

**Note:** Version bump only for package @fast-csv/format

## [5.0.5](https://github.com/C2FO/fast-csv/compare/v5.0.2...v5.0.5) (2025-08-04)

**Note:** Version bump only for package @fast-csv/format

## [5.0.2](https://github.com/C2FO/fast-csv/compare/v5.0.1...v5.0.2) (2024-10-22)

**Note:** Version bump only for package @fast-csv/format

# [5.0.0](https://github.com/C2FO/fast-csv/compare/v4.3.6...v5.0.0) (2024-01-13)

### Bug Fixes

- **deps:** Fix up [@types](https://github.com/types) node package incorrectly involved in dependencies, closes [#774](https://github.com/C2FO/fast-csv/issues/774) ([#838](https://github.com/C2FO/fast-csv/issues/838)) ([83315a6](https://github.com/C2FO/fast-csv/commit/83315a6b5dea3bf1a355ca50527cfe05e2e1fe37))

## [4.3.5](https://github.com/C2FO/fast-csv/compare/v4.3.4...v4.3.5) (2020-11-03)

### Bug Fixes

- **formatting,#446:** Do not quote fields that do not contain a quote ([13e688c](https://github.com/C2FO/fast-csv/commit/13e688cb38dcb67c7182211968c794146be54692)), closes [#446](https://github.com/C2FO/fast-csv/issues/446)

## [4.3.4](https://github.com/C2FO/fast-csv/compare/v4.3.3...v4.3.4) (2020-11-03)

### Bug Fixes

- **formatter,#503:** Do not ignore rows when headers is false ([1560564](https://github.com/C2FO/fast-csv/commit/1560564819c8b1254ca4ad43487830a4296570f6)), closes [#503](https://github.com/C2FO/fast-csv/issues/503)

## [4.3.3](https://github.com/C2FO/fast-csv/compare/v4.3.2...v4.3.3) (2020-10-30)

**Note:** Version bump only for package @fast-csv/format

## [4.3.1](https://github.com/C2FO/fast-csv/compare/v4.3.0...v4.3.1) (2020-06-23)

**Note:** Version bump only for package @fast-csv/format

# [4.3.0](https://github.com/C2FO/fast-csv/compare/v4.2.0...v4.3.0) (2020-05-27)

**Note:** Version bump only for package @fast-csv/format

# [4.2.0](https://github.com/C2FO/fast-csv/compare/v4.1.6...v4.2.0) (2020-05-19)

### Features

- **parsing:** Less restrictive row parsing type [#356](https://github.com/C2FO/fast-csv/issues/356) ([87d74ec](https://github.com/C2FO/fast-csv/commit/87d74ecd2cb16f3700b1942ebbbec221afe38790))

## [4.1.5](https://github.com/C2FO/fast-csv/compare/v4.1.4...v4.1.5) (2020-05-15)

**Note:** Version bump only for package @fast-csv/format

## [4.1.4](https://github.com/C2FO/fast-csv/compare/v4.1.3...v4.1.4) (2020-05-15)

**Note:** Version bump only for package @fast-csv/format
