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

Branch `t3/pkdex-public-docs-037`. Audit round: 0 (no council yet). Checklist items 1 done and committed (README, CHANGELOG with Unreleased Breaking lists). Left, in order: 2, 3, 4, 5, 6.

Facts found:
- `src/records.ts` has no `@source` tags yet and few TSDoc summaries. Item 2 adds a summary plus one `@source` (`pkmn`, `pokeapi`, `pkmn > pokeapi`, `derived`, `curated:<path>`; optional `@crosscheck`) to every field of the record interfaces, including `Keyed`. Field sources are in spec 6.2 to 6.6. Evolution, learnset, encounter, pokedex fields: PokeAPI plus the `tables/evolution-*.json` curated tables; check `scripts/build/*.ts` for the rest.
- Generator plan: `scripts/docs/schema.ts` parses `src/records.ts` with the TypeScript compiler API (no program), resolves `extends` by name, writes `docs/schema/<type>.md` for species, forme, move, ability, type, nature, item, pokedex, location, location-area, game, version-group, evolution-chain, learnset, meta. README's Docs table already links exactly those names. Also needs hand-written `docs/schema/README.md` (spec 15.3 list).
- All generated-region inputs are checked in: `tables/encounter-coverage.json` (versions[].status, notes, datasetNotes), `tables/pokedex-coverage.json`, `exceptions/sprite-gaps.json`, `absent-fields.json`, `text-redactions.json` (entries[].key `type:id:field`, reason). No `data/` read needed.
- README markers: `<!-- generated:begin coverage-summary -->` / `<!-- generated:end coverage-summary -->` (empty now). Use `generated:begin|end <name>` in limitations.md too.
- README `ts` blocks are self-contained; `<!-- no-run -->` precedes the one with no-run. Snippet check: extract blocks to a temp dir and run tsc with `paths: pkdex -> dist/index.d.ts` (needs `bun run compile`).
- No `ci.yml` exists (only publish.yml, rebuild-data.yml). Create it. No CHANGELOG in `package.json` `files` yet (038 owns that).
- 048: README no longer mentions `getSprites`; grep docs and snippets in item 5.

Read first: spec 15.3 to 15.8, `src/records.ts`, this ticket.
