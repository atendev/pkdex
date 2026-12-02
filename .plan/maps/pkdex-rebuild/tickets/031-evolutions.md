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

Branch `t3/pkdex-031-evolutions`, WIP commit on top of 2cca9dd. Audit round: 0 (no council yet). Setup: `.cache/sources` copied from t3-b4445f8f (gitignored); the new `pokemonEvolutions` source and the changed chain selection need ONE online fetch (`bun run build --only evolutions`, network works), then `--offline`. Restore `data/` and `manifests/` after test builds, except commit `manifests/source-manifest.json` only if the master wants it (ticket does not say; default restore).

**Done**
- `sources.ts`/`rawTypes.ts`: new paged source `pokemonEvolutions` (table `pokemonevolution`, nested names and ids, `RawEvolutionRow`); `evolutionChains` selection slimmed to `item{id name}` + species `{id name evolves_from_species_id}`.
- `scripts/build/evolutionExpression.ts`: RPN parser (spin, individualChance, unknown fails).
- `tables/evolution-implied-conditions.json` (all 17 events), `evolution-rocks.json` (leafeon moss, glaceon ice), `evolution-form-conditions.json` (rockruff-own-tempo → ability own-tempo).

**Left, in order**
1. Rewrite `scripts/build/evolutions.ts` (drop old `buildEvolutions`): input rows, chains, rawNatures, crosswalk, `formResolutions` (form row id → Resolution), known sets (species, formes→species, items, moves, abilities, types and natures from @pkmn Dex). Row → method (event = trigger name; conditions in catalogue order; nature_bitmask bit k = PokeAPI nature id k+1; relative_physical_stats 1/0/-1 → atk>def/=/<; gender 1=F 2=M; used move + min_move_count → moveUsed). Edge key from>to, merge equal event+conditions with sorted versionGroups (by version group id), `current` = any `is_default`. From = required form resolution else evolves-from species default forme; to = evolved form resolution else species default forme; `drop` resolution skips the row with a note. Chain key = root species, species list root first. Milcery sweet check (evolved form row name ends `-<heldItem name>`), table stale checks, throw on errors, parse with `EvolutionChainSchema`.
2. `species.ts`: return `formResolutions` (record by form row id) from the form loop (~line 211); `species-formes` step outputs it.
3. `steps.ts`: seed `rawPokemonEvolutions`, new `evolutions` step, adapt legacy `tagStep` input (`{allSpecies: chain.species}` projection), keep edits append-only.
4. Schema: `EVOLUTION_EVENTS` has `other`; live PokeAPI has `in-battle-level-up` (17 triggers, `unclassified` unused). Replace `other` with `in-battle-level-up`, fix schema tests.
5. `scripts/checks/evolutions.ts` called from `stubValidate` in `build.ts`: event→conditions matrix (spin only on spin; moveUsed only on use-move and the two style events; one useItem on use-item; spin event needs one spin + one heldItem), individualChance sums to 100 per (from forme, version group), ≥1 current method per Evolution unless exception `evolution-current-method`, @pkmn `prevo` cross-check with exception `evolution-prevo` (key `from>to`), incense baby check (nine babies), every species in exactly one chain.
6. Delete `scripts/utils/bulbapedia.ts`, its import in `scripts/testing.ts`, `cheerio` in package.json and lockfiles (`buildEvolutionSupplement` is already gone).
7. Tests: transform unit tests, golden records (`tests/golden/evolutions.json`: Eevee branch, Milcery→Alcremie, Wurmple), checks tests. `NODE_OPTIONS=--max-old-space-size=12000 tsc`, `bun test`.
8. Council audit (single-mode), decision report `assets/031-evolutions-report.md` (unslop), ticket resolution, `wf-time.py close`, commit, push.

**Spec notes to record in the report**: spec 8.2's rockruff ability condition is kept through the form-conditions table although the crosswalk already maps the form to forme `rockruff-dusk`; the `other` trigger enum value was wrong versus live PokeAPI.

Read first: `scripts/build/species.ts` 118-250, `scripts/ids/crosswalk.ts` 112-160, `scripts/schema/evolution.ts`, `scripts/ids/integrity.ts` (chain part), `/tmp/evo/rows.json` is gone-safe (refetch via the new source).
