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
- [ ] 2 Schema page generator from `@source`-tagged record types + generated pages
- [ ] 3 `docs/limitations.md` with generated regions
- [ ] 4 CONTRIBUTING and `docs/maintaining.md`
- [ ] 5 ci.yml freshness, snippet and link checks (no ci.yml exists; publish.yml and rebuild-data.yml do; release.yml is ticket 038)
- [ ] 6 Audit and report

## Handoff

Branch `t3/pkdex-public-docs-037-h1` (from 8f765aa). Audit round: 0 (no council yet). Checklist items 1 and 2 done and committed (2 at 7c13644).

Done in item 2: `src/records.ts` has TSDoc plus one `@source` on every field of the page interfaces. `scripts/docs/records.ts` (TS-API parser, lint) and `scripts/docs/schema.ts` (`bun run docs:schema`, `--check`) write `docs/schema/*.md` (15 pages) and lint gate 2. `docs/schema/README.md` is hand-written. `tests/docs/schema.test.ts` covers lint and freshness. `api/pkdex.d.ts` regenerated (comments only). `bun run docs:schema` is exported as `package.json` script.

Left, in order: 3 `docs/limitations.md` (hand part per spec 15.4, plus generated regions `<!-- generated:begin|end <name> -->`: encounter-coverage, sprite-gaps, absent-values, text-redactions, pokedex-coverage; and the README `coverage-summary` region from the same generator, `scripts/docs/regions.ts`, deterministic, sorted; heading `## Text redactions` and `## Absent values` anchors are already linked from schema docs); 4 CONTRIBUTING.md and docs/maintaining.md (spec 15.7); 5 `.github/workflows/ci.yml` plus `scripts/docs/check.ts`: fingerprint-style schema freshness (`bun run docs:schema --check`), region marker check, snippet typecheck (extract README/docs `ts` blocks, tsc with `paths pkdex -> dist/index.d.ts`, needs `bun run compile`), link and anchor check with GitHub slug rules, grep that no `getSprites`/`getAllSprites` remains in docs/snippets (closes 048); 6 audit (council-audit single-mode) and report to `.plan/maps/pkdex-rebuild/assets/037-public-docs-report.md`, then record resolution in the ticket (Timing close, delete this section).

Setup: worktree has node_modules (bun install) and `.cache/sources` copied. After any `bun run build`, `git checkout -- manifests`.

Read first: this ticket, spec 15.4, 15.7, 15.8 (grep, not full), `scripts/docs/schema.ts`, `tables/encounter-coverage.json`, `tables/pokedex-coverage.json`, `exceptions/sprite-gaps.json`, `absent-fields.json`, `text-redactions.json`.
