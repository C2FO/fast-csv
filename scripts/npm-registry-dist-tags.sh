#!/usr/bin/env bash
# Repair npm dist-tags after manual publishes or before latest-5 exists from CI.
# Requires: npm login as a maintainer (2FA / TOTP on each dist-tag write if enabled).
set -euo pipefail

if ! npm whoami >/dev/null 2>&1; then
  echo "Run: npm login" >&2
  exit 1
fi

set_tag() {
  local pkg=$1 ver=$2 tag=$3
  if npm view "${pkg}@${ver}" version >/dev/null 2>&1; then
    echo "dist-tag ${pkg}@${ver} -> ${tag}"
    npm dist-tag add "${pkg}@${ver}" "${tag}"
  else
    echo "skip ${pkg}@${ver} (not on registry)" >&2
  fi
}

# Default install path: 6.x on all publishable packages.
set_tag fast-csv 6.2.2 latest
set_tag @fast-csv/parse 6.2.2 latest
# format may trail umbrella version; highest published 6.x wins for latest.
if npm view @fast-csv/format@6.2.2 version >/dev/null 2>&1; then
  set_tag @fast-csv/format 6.2.2 latest
else
  set_tag @fast-csv/format 6.2.1 latest
fi

# 5.x line pointer (CLI-safe name; not "5.x").
set_tag fast-csv 5.1.3 latest-5
set_tag @fast-csv/parse 5.1.3 latest-5
set_tag @fast-csv/format 5.1.3 latest-5

echo "Done. Current tags:"
npm view fast-csv dist-tags
npm view @fast-csv/parse dist-tags
npm view @fast-csv/format dist-tags