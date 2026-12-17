# Releasing fast-csv

Operator guide for maintainers. Publishing uses **npm staged releases**, **OIDC trusted publishing**, and **GitHub environment** approval.

## Overview

1. Bump versions locally with Lerna (`pnpm run release` or `pnpm exec lerna version …`).
2. Push the release branch and the **`vX.Y.Z`** tag.
3. GitHub Actions runs **Publish npm** (checks, then stage with provenance).
4. A maintainer approves each staged package on npm (2FA / TOTP).
5. Add or edit GitHub Release notes; set **Latest** only on the current **6.x** tag.

Configure **npm Trusted Publishers** once per package (`fast-csv`, `@fast-csv/parse`, `@fast-csv/format`): [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) → repository `C2FO/fast-csv`, workflow file **`publish-npm.yml`**.

Do **not** run local `npm publish` or `pnpm run lerna:pub` for routine releases after trusted publishing is enabled.

## GitHub environment

Repository environment **`npm-publish`** (workflow `environment: npm-publish`):

- **Required reviewers** before the publish job runs.
- **Deployment branches / tags** restricted to `v*.*.*` (custom policies).
- No npm token in GitHub secrets; the job uses OIDC only.

Protect **`v*`** tags with the **`protect-release-tags`** ruleset so only release managers can create tags.

## Dist-tags

| Tag            | Meaning                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------- |
| **`latest`**   | Current **6.x** line (default `npm install fast-csv`). Set only from commits on **`main`**.   |
| **`latest-5`** | Current **5.x** backport tip (`npm install fast-csv@latest-5`). Set from **`release/5.0.x`**. |

CI chooses the tag automatically (`publish-npm.yml`). A **5.x** release must never move **`latest`** to an old major.

npm CLI **cannot** create or update a tag named **`5.x`** (it is treated as a semver range). Legacy **`5.x`** tags on the registry, if any, are maintained in the **npm website** only.

## Version bump

### 6.x (`main`)

```sh
git checkout main && git pull
pnpm run build
pnpm exec lerna version patch --yes --no-push
# Review changelogs, commit if needed, then:
git push origin main
git push origin vX.Y.Z
```

### 5.x (`release/5.0.x`)

The tagged commit must include `.github/workflows/publish-npm.yml` (merge from `main` before tagging).

```sh
git checkout release/5.0.x && git pull
pnpm run build
pnpm exec lerna version patch --yes --no-push
git push origin release/5.0.x
git push origin vX.Y.Z
```

## After CI stages packages

1. Open the **Publish npm** run → job **publish** → step summary lists staged versions and **`dist-tag`**.
2. On a machine logged into npm as a maintainer:

    ```sh
    npm stage list
    npm stage approve <stage-id>   # format, then parse, then fast-csv
    ```

    Each approve step may prompt for **2FA / TOTP**.

3. Confirm tags:

    ```sh
    npm view fast-csv dist-tags
    npm view @fast-csv/parse dist-tags
    npm view @fast-csv/format dist-tags
    ```

## GitHub release notes

```sh
gh release create vX.Y.Z --title vX.Y.Z --generate-notes
```

Mark **Latest** on the new **6.x** release only, not on **5.x** backports.

## One-time registry cleanup (manual)

If a package was published without the correct dist-tag, fix after `npm login`:

```sh
./scripts/npm-registry-dist-tags.sh
```

See the script header for what it sets and when to run it.

## Workflow safeguards

- Tag must match `lerna.json` version.
- Tagged commit must be on **`main`** or **`release/5.0.x`**.
- `workflow_dispatch` runs checks only; it does not publish.
- Dependencies install with `--ignore-scripts`; npm ≥ 11.5.1 for trusted publishing.

## Scripts

| Script                              | Purpose                                      |
| ----------------------------------- | -------------------------------------------- |
| `pnpm run release`                  | `build` + `lerna version`                    |
| `scripts/npm-registry-dist-tags.sh` | Idempotent dist-tag repair (maintainer, 2FA) |
