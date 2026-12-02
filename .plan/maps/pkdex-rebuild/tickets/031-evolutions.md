---
type: task
blocked_by: [029-core-entities, 042-items]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: []
---

# Implement evolution chains

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 8, 5.5 (Alcremie merges), 19.3. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement chain records keyed by root species with flat forme-to-forme evolutions (either end may name an appearance), OR-ed methods with the closed event and condition sets, version groups and the `current` flag, the Milcery nine-Evolution rule with the sweet `heldItem` check, the @pkmn `prevo` edge cross-check, and the event-to-condition matrix check. Delete `buildEvolutionSupplement` and `cheerio`.

Done: chains build, the matrix and prevo checks run in the validator, golden records cover a branching chain and Milcery. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Handoff

Branch `t3/pkdex-031-evolutions-1`, WIP commit on top of bbcabb0. Audit round: 0 (no council yet). Setup: copy `.cache/sources` from the previous worktree (`git worktree list`, e.g. `t3-bd63c44d`; the cache now holds every fetch), `bun install`, build with `--offline`. Restore `data/` and `manifests/` with `git checkout` after test builds.

**Done** (full `bun run build --offline` passes, tsc clean, 291 tests pass)
- `scripts/build/evolutions.ts` rewritten (`buildEvolutions(EvolutionInputs)` returns `{chains, notes}`); `species.ts` returns `formResolutions` (keyed by form row NAME, not id); `steps.ts` has the `rawPokemonEvolutions` seed, the new `evolutions` step and a tag-step projection; `sources.ts` nature selection fixed the same way as ticket 044 (aliases).
- `EVOLUTION_EVENTS`: `other` replaced by `in-battle-level-up` (master ruling 1). Still to do: fix the event list wording in `spec.md` 8.3 ("closed enum of 17 values, from `level-up` to `meltan-candies`" names none, so add the list with `in-battle-level-up`), and any other spec spot.
- `scripts/checks/evolutions.ts` (matrix, individualChance sums, current method, prevo cross-check, incense babies, one chain per species) wired into `stubValidate` in `pipeline/build.ts`; `exceptions/evolution-prevo.json` has 4 entries (rockruff-dusk>lycanroc-dusk, rockruff>lycanroc-dusk, spewpa>vivillon-fancy, meltan>melmetal).
- `bulbapedia.ts` and `cheerio` deleted.
- Result: 541 chains, 549 edges. PokeAPI chain 250 (Phione and Manaphy, two roots) becomes two single-species chains, so 541 not the spec's 540 (surface: spec 8.1 wording "540 chains"). 38 Scatterbug/Spewpa/Vivillon pattern rows dropped via crosswalk drops (notes). Every edge has a current method. Milcery: 9 edges with 7 methods each.

**Left, in order**
1. Tests: `tests/build/evolutions.test.ts` (transform unit tests from small synthetic inputs: merge of equal methods, current flag, drop, Milcery sweet check failing, unknown trigger, stale table entries), `tests/build/evolutionChecks.test.ts` (matrix, chance sum, current exception, prevo, incense), parser test for `evolutionExpression.ts`, schema test for the new event, golden `tests/golden/evolutions.json` (Eevee branch, Milcery to Alcremie, Wurmple; see how `tests/golden` is used by other tickets).
2. Spec: add the event list to 8.3 with `in-battle-level-up`; note Rockruff tension (spec 8.2 says form becomes an ability condition, crosswalk maps `rockruff-own-tempo` to forme `rockruff-dusk`; the table keeps the condition) and the 541 chains.
3. `tsc` (`NODE_OPTIONS=--max-old-space-size=12000`), `bun run test`.
4. Council audit single-mode, then decision report `assets/031-evolutions-report.md` (unslop), ticket Answer, `wf-time.py close`, commit, push. Report Surfaced: spec 8.2 Rockruff wording, spec 8.1 chain count.

Read first: `scripts/build/evolutions.ts`, `scripts/checks/evolutions.ts`, `tests/build/species.test.ts` (style).
