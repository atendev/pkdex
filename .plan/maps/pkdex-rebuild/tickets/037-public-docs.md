---
type: task
blocked_by: [036-client-api]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T15:00:00Z
assets: []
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
- [ ] 6 Audit and report

## Handoff

Branch `t3/pkdex-public-docs-037-h3` (from b8b48a0, h1 and h2 names taken). Audit round: 0 (no council yet). Checklist items 1 to 5 done and committed, tip 1b63aaf plus this handoff commit.

Done this thread: 3 `scripts/docs/regions.ts` (`bun run docs:regions`, `--check`), `docs/limitations.md` with five generated regions, README `coverage-summary` filled; 4 `CONTRIBUTING.md`, `docs/maintaining.md`; 5 `scripts/docs/check.ts` (`bun run docs:check`: schema freshness plus lint, region markers, ts snippet typecheck via `.cache/snippets` against `dist/index.d.ts`, link and anchor check, no `getSprites`/`getAllSprites` in README and docs), `.github/workflows/ci.yml` (jobs test and docs; docs builds declarations with `tsc -p tsconfig.build.json`, no data needed), `package.json` `files` now includes CHANGELOG.md. Tests: `tests/docs/{regions,check}.test.ts`. Local: `bun test tests` 506 pass 8 skip, typecheck clean, `bun run docs:check` all ok. Item 5 closes ticket 048.

Left, in order: 6 audit. Run `council-audit` with `single-mode`. Give the auditor `git diff wayfinder/pkdex-rebuild-master...HEAD -- . ':!data'`, this section, spec 15, and re-run `bun run typecheck`, `bun test`, `bun run docs:schema --check` yourself. Then write `.plan/maps/pkdex-rebuild/assets/037-public-docs-report.md` (unslop), commit, run the Timing close (`wf-time.py close --slug pkdex-rebuild --ticket 037 --name 'Implement the public docs set' --ticket-file <this file>`), delete this section, record Answer (note 048 closed), push, open a PR against `wayfinder/pkdex-rebuild-master` if the repo uses PRs, return DONE with Decision line and surfaced tickets. Leave map.md alone.

Known notes for the report: absent-values reasons in `exceptions/absent-fields.json` cite `spec 6.x`, and one Ogerpon group lists non-Ogerpon examples (data reason text is shared); `docs:check` needs `dist/` (the doc gates in ci.yml build it first); the doc snippet test skips when dist is missing. Not done on purpose: release.yml gates 6 to 9 and the packed README link rewrite (ticket 038).

Setup: bun install and `.cache/sources` already done in this worktree. After any `bun run build`, `git checkout -- manifests`.

Read first: this ticket, `scripts/docs/check.ts`, `scripts/docs/regions.ts`, `docs/limitations.md`, spec 15.4 and 15.8.
