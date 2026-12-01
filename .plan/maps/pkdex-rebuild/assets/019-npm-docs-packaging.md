# 019 npm docs packaging: README/docs on publish and display

Checked 2026-12-01.

## 1. Always-included files (npm 10/11)
- Docs (https://docs.npmjs.com/cli/v11/configuring-npm/package-json#files): always included regardless of `files`: `package.json`, `README`, `LICENSE`/`LICENCE`, the `main` file, the `bin` file(s). "README & LICENSE can have any case and extension."
- npm-packlist source (https://raw.githubusercontent.com/npm/npm-packlist/main/lib/index.js), strict rules: `!/readme{,.*[^~$]}`, `!/copying{,.*[^~$]}`, `!/license{,.*[^~$]}`, `!/licence{,.*[^~$]}`. So COPYING is also always included (undocumented in the docs list).
- CHANGELOG and NOTICE: not always included. Neither string appears in npm-packlist; they must be in `files`.

## 2. README rendering and size
- npmjs.com renders README.md as GitHub Flavored Markdown; README must be at package root; changes show only after publishing a new version (https://docs.npmjs.com/about-package-readme-files). Docs state no size limit.
- Empirical (registry.npmjs.org, 2026-12-01): top-level packument `readme` for webpack is exactly 65536 chars, while the tarball README (jsDelivr webpack@5.113.0/README.md) is 80057 bytes. Per-version documents carry no `readme` (length 0). Inference: registry metadata README is truncated at 64 KiB (65536). Not documented by npm; npmjs.com closed source, so whether the site page shows the truncated copy is unverified (likely, since it is fed by packument).

## 3. Relative links/images on npmjs.com
- Not in docs.npmjs.com (page silent on it, silent on `repository`).
- Secondary only: https://github.com/orgs/community/discussions/189555 reports relative links and images are rewritten against the `repository` host and always point at the repo main branch (not tag/commit), and that the author found no official documentation. Other PR reports say `repository.directory` resolves one level too shallow, and images may not be reliable. Recommendation: use absolute URLs (versioned/tag or raw) in README. Unverified by primary source.

## 4. docs/ folder and jsDelivr
- npmjs.com only renders the root README. A `docs/` folder in `files` is shipped in the tarball but not rendered on npmjs.com (the page lists files in a tab, no rendering of md; the docs describe only README rendering). Not primary-confirmed beyond that absence.
- jsDelivr serves any file of any public npm package at `/npm/pkg@ver/path` and lists directories (https://github.com/jsdelivr/jsdelivr, README "npm" section). Limits there: packages over 150 MB, files over 20 MB (GitHub case) unsupported by default.
- Empirical: `curl -I https://cdn.jsdelivr.net/npm/lodash@4.17.21/README.md` returns `content-type: text/markdown; charset=utf-8` with `x-content-type-options: nosniff`; `LICENSE` returns `text/plain`. jsDelivr README says HTML is served as text/plain. Markdown is served as raw text/markdown, not rendered, so browsers typically download or show it as text.

## Open gaps
- No primary source for the 64 KiB README truncation or for relative-link rewriting (npmjs.com is closed source). jsdelivr.com/documentation did not load via fetch.
