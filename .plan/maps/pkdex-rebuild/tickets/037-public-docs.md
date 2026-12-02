---
type: task
blocked_by: [036-client-api]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T15:00:00Z
assets: [../assets/037-public-docs-report.md]
---

# Implement the public docs set

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 15. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Rewrite the README around `createDex` (tag-pinned links in the packed copy, drop `Dex.load()`), generate schema pages from `@source`-tagged record types, write `docs/limitations.md` with generated regions, add CONTRIBUTING and `docs/maintaining.md`, and add the ci.yml freshness, snippet and link checks.

Done: docs generate deterministically, ci.yml doc gates pass locally, and only README, CHANGELOG and notice files ship. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Carried over from earlier tickets

- The README still documents `regional-*` dexes and `includeDLC` (045). Rewrite it around the 34 PokeAPI-name dexes and `createDex`.

## Checklist

- [x] 1 README rewrite around `createDex` (also clears the stale `getSprites`/`getAllSprites` docs: ticket 048)
- [x] 2 Schema page generator from `@source`-tagged record types + generated pages
- [x] 3 `docs/limitations.md` with generated regions
- [x] 4 CONTRIBUTING and `docs/maintaining.md`
- [x] 5 ci.yml freshness, snippet and link checks (no ci.yml exists; publish.yml and rebuild-data.yml do; release.yml is ticket 038)
- [x] 6 Audit and report

## Answer

The public docs set is implemented to spec section 15. The README is rewritten around `createDex` and the 34 PokeAPI-name dexes (no `Dex.load()`, `regional-*` or `includeDLC`), which also clears the stale `getSprites`/`getAllSprites` docs and closes ticket 048. `bun run docs:schema` generates `docs/schema/<type>.md` from the `@source`-tagged record types, with a `--check` mode, and `docs/limitations.md` holds five generated regions from `bun run docs:regions`. CONTRIBUTING and `docs/maintaining.md` are written, and `package.json` `files` now includes CHANGELOG.md. A new `.github/workflows/ci.yml` runs the tests and the doc gates (`bun run docs:check`: schema freshness and TSDoc lint, region markers, `ts` snippets typechecked against built declarations, relative links and anchors, no removed sprite methods).

The audit found that absent-value reasons on twelve Z-A mega entries named Ogerpon, so those reasons are corrected. Internal spec citations no longer reach the generated limitations page or the shipped TSDoc, and tests guard both. Local: typecheck clean, `bun test tests` 508 pass, `bun run docs:check` all ok. Not done: release.yml gates 6 to 9 and the packed README link rewrite (ticket 038). Audit: single mode, three rounds (6, 7, then APPROVE 8).

Decisions: [Implement the public docs set](./tickets/037-public-docs.md) — README rewritten around `createDex`, schema pages and limitations regions generated and checked in the new `ci.yml`, CONTRIBUTING and maintaining added, ticket 048 closed.

Timing: wall 1h48m, active 17m, user 0s, wait 29m, blocked 1h00m | setup 1h30m, implement 11m, audit 4m (3 rounds), fix 38s | tools 148 (14 subagent) | limits 1 (5-hour limit), compactions 0, handoffs 3 | ctx peak 119k | cost $5.06 sonnet-5-5 + $0.02 haiku-5-5
