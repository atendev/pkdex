---
type: task
blocked_by: [002-loading-and-limits, 009-simulator-values]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-30T08:56:15Z
---

# Ship CAP, Pokéstar and MissingNo. apart from ordinary data

## Question

`data/cap/`, `data/special/`, `dex.cap`, `dex.special`, and the build rule that keeps their IDs out of ordinary records.

Implements: [Which simulator values get fields](../../restore-omitted-data/tickets/010-simulator-fields.md). Read their Answers. Do not reopen them.

## Tests

- `dex.species.get('syclant')` is `undefined`; `dex.cap.species.get('syclant')` is a record.
- 83 CAP species and formes, 18 special records.
- The build fails if an ordinary record names a CAP or special ID, or an ID collides.

## Done when

- [ ] Ordinary counts and lists are unchanged.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-cap-pokestar-missingno-data`, base fe329949. Research and design done, no code yet. No council round run (0 of 5).

Done: `bun install`. `.git` holds `wayfinder-no-publish`.

Left, in order: schema and record types; build (`scripts/build/cap.ts`, `special.ts`, a step, `layout.ts`); id and collision checks; client `dex.cap` and `dex.special`; tests; "Adding a field" docs (CONTRIBUTING.md), CHANGELOG, NOTICE, LICENSE-DATA, limitations, ADR 0005; deslop; council; decision report; resolve, commit, push, `DONE`.

### Facts found in `@pkmn` 0.11.2

- CAP: 83 species with `isNonstandard === 'CAP'`, negative `num`, no cosmetic formes; other formes are Crucibelle-Mega, Venomicon-Epilogue, Ramnarok-Radiant. 3 moves, 3 abilities, 2 items (`num` below 0). 80 learnsets, 9 events. Moves and abilities have `gen: 0`.
- Special: exactly 18 = `Dex.species.all()` with `num <= 0` and not CAP (`isNonstandard` `Custom`). `xerneas-neutral` has a positive `num`, so it falls out.
- Events: 46 = 9 CAP + 35 on the 18 + 1 each on cosmetic `pokestargiant2` and `pokestargiantpropo2`, which belong on Pokestar Giant.
- MissingNo. is the only special learnset (26 moves, codes `3L1`).
- `@pkmn/dex` lacks `heightm` and `color`; `@pkmn/sim` `Dex.species.get` has both (already a build dependency).
- CAP evolutions come from `prevo`, `evoLevel`, `evoType`, `evoItem`, `evoMove`, `evoCondition` (41 edges). No ordinary species evolves from a CAP one.
- `ability rebound` (CAP) shares an ID with ordinary `move rebound`: collision and reference checks must be per type.
- `availabilityOf` throws on `CAP`/`Custom`. `buildSpecies` needs PokeAPI rows, so CAP needs its own builder. Reusable: `moveEffectFields`, `simulatorTagsOf`, `buildLearnsets` helpers, `buildMoveLearners` (not needed).

### Design (agent, auto mode)

- `data/cap/` mirrors the ordinary layout (`species/`, `formes/index.json`, `moves/`, `abilities/`, `items/`, `learnsets/`, `evolution-chains/`, `indexes/forme-species.json`, `indexes/species-chain.json`). `data/special/` is `index.json` plus `{id}.json`.
- Client: `dex.cap` reuses `buildEntities`, `buildLearnsets`, `buildEvolution` over a second `createCore` whose reader prefixes `cap/` except `meta.json`, `version-groups.json` and `machines.json` (`src/client.ts`). `dex.special` uses `lookup` with `dir: 'special'`. Neither exists on views.
- `dex.cap.tiers` waits for ticket 011, which builds the tier reader. Say so in the resolution and add it to 011's Question.
- CAP moves and abilities have no `introducedIn` rather than a made-up one.
- Special `learnset` is a list of move IDs. `versionGroups` comes from `tables/special-version-groups.json`.
- Also check `scripts/release/diff.ts` `collectIds`: it keys types by the first folder, so `cap/...` IDs need handling.

Read first: ticket 010 "Which simulator values get fields" (rule and shapes), `src/client.ts`, `src/entities.ts`, `scripts/pipeline/layout.ts`, `scripts/pipeline/steps.ts`, `scripts/build/species.ts` (lines 120-170 for event helpers).
