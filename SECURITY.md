# Security Policy

This policy covers `fast-csv`, `@fast-csv/parse`, and `@fast-csv/format`.

## Supported Versions

| Version | Supported          | Node.js (`engines`)                 |
| ------- | ------------------ | ----------------------------------- |
| 6.x     | :white_check_mark: | `^22.0.0 \|\| ^24.0.0 \|\| ^26.0.0` |
| 5.x     | :white_check_mark: | `>=20.0.0`                          |
| < 5.0   | :x:                |                                     |

Security fixes ship as **patch** releases on the supported line you use (for example **5.1.x** on 5.x, **6.2.x** on 6.x), matching each package's `engines` field.

Release process for maintainers: [docs/releasing.md](./docs/releasing.md).

Published advisories: [GHSA-5c2q-v5mr-xv2r](https://github.com/C2FO/fast-csv/security/advisories/GHSA-5c2q-v5mr-xv2r) (parse), [GHSA-3q6c-qv9x-gxgm](https://github.com/C2FO/fast-csv/security/advisories/GHSA-3q6c-qv9x-gxgm) (format).

## Reporting a Vulnerability

- **Email:** [security@c2fo.com](mailto:security@c2fo.com), with `fast-csv` in the subject line, or
- **GitHub:** [private vulnerability reporting](https://github.com/C2FO/fast-csv/security/advisories/new)

Please include:

- affected package(s) and version(s), and your Node.js version
- the parser or formatter options needed to trigger the issue
- steps to reproduce, ideally a minimal script and sample input
- the impact, meaning what an attacker could achieve and under what conditions

## Scope

**In scope:** vulnerabilities in the published packages that crafted CSV _data_ can trigger, for example:

- denial of service (ReDoS, excessive CPU or memory)
- format/parse round-trip injection
- prototype pollution
- sensitive data leaked through error messages

**Out of scope:**

- dev-only dependencies that aren't shipped in the packages
- issues that require attacker-controlled _options_
- spreadsheet formula injection (CWE-1236) by default — use the opt-in formatter option `escapeFormulas` or application-level sanitization when exporting untrusted data (see [formatting options](https://c2fo.github.io/fast-csv/docs/formatting/options#escapeformulas))
- unsupported versions
- the documentation site
