# npm trusted publishing (OIDC) from GitHub Actions, for never-published `pkdex`

Researched 2026-12-01.

## 1. Versions, permissions, provenance
- npm CLI >= 11.5.1 and Node >= 22.14.0. "Trusted publishing requires npm CLI version 11.5.1 or later and Node version 22.14.0 or higher." https://docs.npmjs.com/trusted-publishers
- Node 22 bundles an older npm, so upgrade npm in the workflow first (`npm i -g npm@latest`); otherwise publish can fail with a misleading 404. Source: third-party PR comment only (unverified): https://github.com/saucam/codeoid/pull/25
- Workflow needs `permissions: id-token: write` (reusable workflows via `workflow_call`: caller and callee both). https://docs.npmjs.com/trusted-publishers
- Provenance is automatic over OIDC: "you don't need to add the `--provenance` flag". Only for public repo + public package; cloud-hosted runners only (no self-hosted). https://docs.npmjs.com/trusted-publishers , https://github.blog/changelog/2025-07-31-npm-trusted-publishing-with-oidc-is-generally-available/
- `package.json` `repository.url` must exactly match the GitHub repo. Config is not validated on save; errors surface at publish time. https://docs.npmjs.com/trusted-publishers

## 2. Never-published package
- Trusted publisher config needs an existing package: "The package you're configuring must already exist on the npm registry." https://docs.npmjs.com/cli/v11/commands/npm-trust . No PyPI-style "pending publisher" found on npm (secondary source: https://dev.to/jurijtokarski/npm-publish-without-tokens-4692, unverified).
- So the first version needs a non-OIDC path. Options:
  a. Manual first publish locally with `npm login` (session token, 2h, 2FA enforced), then register the trusted publisher. https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/
  b. `npm stage publish` creates a new package from automation using a local session or granular token (stage-only token possible); the version is held until a maintainer promotes it; trusted publishing is configured after creation. https://github.blog/changelog/2026-10-02-npm-staged-publishing-now-supports-creating-new-packages (details of the staged flow not read in the primary docs: unverified)
- A new trusted-publisher config must complete a first successful publish within 2 days or it expires (cannot be edited or reused). https://docs.npmjs.com/trusted-publishers (also https://github.blog/changelog/2026-10-02-unvalidated-npm-trusted-publishing-configurations-now-expire, title only, unread)
- Tokens: only granular tokens exist since Nov 2025 (classic removed). Write tokens max 90 days. "Bypass 2FA" is an opt-in flag on write tokens (default false) for CI. Min expiry is 1 day out. https://docs.npmjs.com/about-access-tokens , https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/ (default lifetime not stated: unverified)
- `npm trust github --file <name>.yml [--env <env>] [--repo owner/repo]` can set the config from the CLI. https://docs.npmjs.com/cli/v11/commands/npm-trust

## 3. bun publish
- `bun publish` cannot generate provenance: `--provenance`, `--provenance-file`, `publishConfig.provenance`, `NPM_CONFIG_PROVENANCE`, and `.npmrc provenance=true` are errors. `--no-provenance` is allowed. https://bun.sh/docs/cli/publish
- Docs mention only the `NPM_CONFIG_TOKEN` env var for CI; no OIDC or trusted-publishing support is documented (absence of docs, not a confirmed statement; bun issue tracker not checked: unverified). https://bun.sh/docs/cli/publish
- Usual pattern: `bun install` / `bun run build` (optionally `bun pm pack` to resolve `workspace:`/`catalog:` protocols), then publish with npm (`npm publish`, or `npm publish <tarball>`) on Node >= 22.14 with npm >= 11.5.1. Pack-then-npm-publish advice is from a third-party page only (unverified): https://smithery.ai/skills/joelhooks/publish-package-cicd

## 4. Workflow filename, environment, workflow_dispatch
- Register on npmjs.com: org/user, repo, workflow filename (filename only, with `.yml`/`.yaml`, file in `.github/workflows/`), optional environment. All case-sensitive and exact. https://docs.npmjs.com/trusted-publishers
- `workflow_dispatch` is not prohibited. Docs warn that for `workflow_call` / `workflow_dispatch` setups, validation uses the calling workflow's name, which can cause mismatches. https://docs.npmjs.com/trusted-publishers
- Up to 10 trusted publishers per package (docs page; see also https://github.blog/changelog/2026-09-03-multiple-trusted-publishing-configurations-for-npm, unread).

## 5. GITHUB_TOKEN tag pushes
- "events triggered by the `GITHUB_TOKEN` will not create a new workflow run"; exceptions: `workflow_dispatch` and `repository_dispatch` always create runs. So a tag pushed with GITHUB_TOKEN will not trigger a tag-triggered publish workflow. Use a PAT or GitHub App token for the push, or call the publish workflow via `workflow_dispatch`/`workflow_call` from the same job. https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow

## Open gaps
- Exact `npm stage publish` flow and its fit with later OIDC (not read in primary docs).
- Whether bun has an open/closed issue on OIDC (tracker not checked).
- Default granular token lifetime.
