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

- [ ] 1 README rewrite around `createDex` (also clears the stale `getSprites`/`getAllSprites` docs: ticket 048)
- [ ] 2 Schema page generator from `@source`-tagged record types + generated pages
- [ ] 3 `docs/limitations.md` with generated regions
- [ ] 4 CONTRIBUTING and `docs/maintaining.md`
- [ ] 5 ci.yml freshness, snippet and link checks (no ci.yml exists; publish.yml and rebuild-data.yml do; release.yml is ticket 038)
- [ ] 6 Audit and report
