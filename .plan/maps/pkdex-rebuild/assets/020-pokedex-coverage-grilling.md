# 020 Pokédex coverage: grilling log

Auto mode. The main thread wrote the questions and a Sonnet grilling subagent answered them. Facts were measured on 2026-12-01 against PokeAPI GraphQL (`graphql.pokeapi.co/v1beta2`) and @pkmn/dex 0.10.11 Gen 9 with [020-pokedex-coverage-scripts/census.ts](./020-pokedex-coverage-scripts/census.ts).

## Facts

- PokeAPI has 35 `pokedex` rows (ids 1 to 36, id 10 unused) with 8,010 `pokemon_dex_number` rows in total.
- Every row points at a `pokemon-species`, never at a `pokemon` (forme). PokeAPI has no forme-level dex numbers.
- All 1,025 distinct species named in dex rows match a canonical species ID exactly (`toId` of the @pkmn name). No crosswalk entry is needed.
- National dex: 1,025 entries, numbers 1 to 1,025, and each number equals @pkmn `num` for the species with that ID. No mismatches.
- No dex has a duplicate number or a duplicate species.
- Every dex except `champions` is numbered contiguously from its first number. Unova dexes start at 0 (Victini).
- `champions` (231 entries, version group `champions`, `is_main_series` false) uses national numbers (3 Venusaur, 6 Charizard, ...). It is a roster, not a regional numbering.
- `conquest-gallery` (200 entries, `is_main_series` false) has no version group and no region. Conquest content is already dropped elsewhere (Conquest-only abilities are a crosswalk drop under the Canonical ID scheme).
- Legends: Z-A is covered: `lumiose-city` (232, version group `legends-za`, region kalos) and `hyperspace` (132, version groups `legends-za` and `mega-dimension`).
- Paldea has three dexes: `paldea` (400), `kitakami` (200, `scarlet-violet` + `the-teal-mask`) and `blueberry` (243, `scarlet-violet` + `the-indigo-disk`). Galar likewise: `galar`, `isle-of-armor`, `crown-tundra`. DLC is expressed by version groups, not by a parent link.
- PokeAPI has 32 version groups. 30 link to at least one dex. `colosseum` and `xd` link to none (those games have no Pokédex). `x-y`, `scarlet-violet` link to 3, `sun-moon` and `ultra-sun-ultra-moon` to 5.
- Each dex has one English name (`Original Johto`, `Lumiose`, `Let’s Go Kanto`) and one English description written by PokeAPI ("Gold/Silver/Crystal Johto dex—called the \"New\" Pokédex in-game"). Descriptions are PokeAPI prose, not game text.
- Measured sizes, minified: the national entries list (`[{species, number}]`, 1,025 entries) is 36,492 bytes. A species → `[[pokedexId, number]]` reverse index over the 34 shipped dexes is 7,810 pairs and 164,406 bytes.
- @pkmn/dex has no regional dex data. Its only dex number is `num`, the national number.
- A species sits in at most 28 dexes besides the national dex (29 with it).
- The current builder adds a curated `REGIONAL_OVERRIDES` table that swaps species for regional formes, `PARENT_DEXES`/`EXPANSION_DEXES` tables, and synthetic `regional-alola`-style dexes.
- Already decided: Distribution shape ships `pokedexes/index.json` + `pokedexes/{id}.json`. Client API contract has a `pokedexes` namespace with `get`/`list` and a `region` index field. The species index carries the national number. Tag sources gives the formes index a `region` field. Field inventory names the species field `num`.

## Round 1

Questions, options and the main thread's recommendation.

**Q1. Which dexes ship?** (a) all 35 rows; (b) all except `conquest-gallery`, which becomes a crosswalk `drop` (no version group, Conquest content is dropped elsewhere); (c) (b) minus `champions`; (d) the national dex only. Recommend (b): every in-game dex, Legends: Z-A and the Champions roster are game data the version groups already ship.

**Q2. Source.** (a) PokeAPI `pokedex` + `pokemon_dex_number` only, with `pokedex` added to the closed crosswalk resources so a new PokeAPI dex either ships or needs a `drop` entry; (b) the same but `pokedex` stays open (unmatched rows are ignored); (c) a curated table. Recommend (a): @pkmn has no regional data, and a closed resource means a new dex can't be missed silently.

**Q3. Does an entry point at a species or a forme?** (a) species only, `{species, number}`, as the source gives it; (b) species plus a curated per-dex forme list (today's `REGIONAL_OVERRIDES`); (c) a forme derived by matching the dex region to the forme's region tag. Recommend (a). (c) is a heuristic, which Tag sources rules out. (b) is per-game fidelity, which is out of scope. "All Alolan formes" is already a formes filter on `region`. The override tables and the synthetic `regional-*` dexes are deleted.

**Q4. Pokédex IDs.** (a) the PokeAPI name verbatim, per the Canonical ID scheme rule for entities @pkmn lacks (`original-johto`, `letsgo-kanto`, `lumiose-city`, `national`), with `sourceIds.pokeapi`; (b) shorter pkdex names (`johto-gsc`). Recommend (a).

**Q5. Record fields.** Proposed: `id`, `name` (PokeAPI English name), `sourceIds`, `introducedIn`, `region` (optional; absent for `national` and `champions`), `versionGroups` (PokeAPI's list), `isMainSeries`, `entries` (`[{species, number}]` in number order). Dropped: `description` (PokeAPI's own note, repeats name and version groups), `isDLC`, `parentPokedex`, `expansions` (version groups say which DLC), `games` (derived from version groups), `generation`. `introducedIn` is the lowest generation among its version groups. `national` has no version groups: (i) exceptions-file entry for the absent `introducedIn`; (ii) set it to 1 in a curated value; (iii) make `introducedIn` optional on pokedexes. Recommend the field list and (i).

**Q6. National dex and species `num`.** (a) `national` ships as a pokedex record, and the build asserts its entries equal species `num` both ways; (b) `national` is dropped and `num` is the only home. Recommend (a): the client gets `pokedexes.get('national')` like every other dex, and the check costs nothing.

**Q7. Reverse lookup (a species' dex numbers).** (a) none; the client composes `pokedexes.list()` and 34 `get`s; (b) a derived index `indexes/species-pokedexes.json` (speciesId → `[[pokedexId, number]]`, 7,810 pairs, 164 KB minified as measured) and a client call `pokedexes.forSpecies(id)`; (c) a `pokedexNumbers` field copied into each species record. Recommend (b): a species page shows its dex numbers, and (c) puts the same fact in two places.

**Q8. Marking a dex the sources don't cover.** (a) each version group gets `pokedexCoverage`: `present` (some PokeAPI dex lists it), `no-dex` (the game has no Pokédex) or `not-in-sources` (it has one, PokeAPI lacks it). Any value other than `present` needs an entry in a curated, cited coverage table, a version group with no dex and no entry fails the build, and a stale entry is reported. (b) nothing; an empty list means unknown; (c) placeholder pokedex records with no entries. Recommend (a), the same shape as encounter coverage. Today: 30 `present`, `colosseum` and `xd` `no-dex`, none `not-in-sources`. (c) breaks the no-placeholder rule.

**Q9. Validation.** Proposed errors: a duplicate number or species within one dex; an entry species that doesn't resolve (referential-integrity pass); a numbering gap after the first number unless an exceptions entry covers the dex (`champions` gets one: national numbers); `national` ≠ species `num`; a non-dropped PokeAPI dex row missing from the output. A dex that has fewer entries than the game but no gap can't be detected from the sources, and the spec says so. Recommend all of these as errors.

**Q10. Index fields.** The pokedexes index carries `id`, `name`, `sourceIds`, `region` (from Client API contract) and `versionGroups`, so `pokedexes.list({ versionGroups: { all: ['scarlet-violet'] } })` finds a game's dexes. Recommend adding `versionGroups`; `isMainSeries` stays out of the index.

### Round 1 answers (grilling subagent)

- Q1: accept (b). Z-A and Champions are game data tied to shipped version groups. Conquest has no version group or region and its content is dropped elsewhere. Champions needs the Q9 numbering exception.
- Q2: accept (a). A closed resource fails on unmatched rows, and @pkmn has no regional data.
- Q3: accept (a). The spec should say formes are reached through the formes index `region` filter, and that a dex's region (Kitakami is in Paldea) is not a forme region.
- Q4: accept (a). Add a check that each pokedex ID satisfies the slug pattern.
- Q5: accept, option (i). `introducedIn` stays required with an exceptions entry for `national`. (ii) fakes a fact and (iii) breaks the every-record rule. `champions` gets generation 9 from its version group. `description` adds nothing.
- Q6: accept (a). State that `national` has an empty `versionGroups`.
- Q7: accept (b). The build asserts the 1 MB cap on the index like any file. The client method is a thin read of that index.
- Q8: accept (a). Keep `not-in-sources` in the enum. Cite Colosseum and XD for having no Pokédex.
- Q9: accept, all errors. Contiguity counts from the first number, so Unova's 0 passes.
- Q10: accept. `national` and `champions` have no `region`, so a region filter excludes them.
- Extra: (1) pokedex, location and forme `region` values must share one vocabulary. (2) Assert the file cap on every pokedex file. (3) Say in the spec that version-group scoping already gives per-gen room. (4) A `pokemon_dex_number` row whose species doesn't resolve must also fail the build.

## Round 2

Questions (main thread recommendation in brackets):

- R2-Q1. Region vocabulary: (a) PokeAPI region names with no shipped closed set, checked at build time; (b) a `regions.json` closed set and client namespace; (c) leave it to spec assembly. [a]
- R2-Q2. Champions numbering: (a) ship as given, with the contiguity exception; (b) a `numbering` field on every pokedex; (c) drop its numbers. [a]
- R2-Q3. `pokedexes.forSpecies(speciesId)` resolves to `[{ pokedex, number }]` in index order, `undefined` for an unknown species, national included, read from `indexes/species-pokedexes.json`. [accept]
- R2-Q4. A curated `pokedex-coverage` table in the encounter-gap format; `pokedexCoverage` on version-group records; Colosseum and XD cited. Alternative: status on game records. [accept]

### Round 2 answers (grilling subagent)

- R2-Q1: accept (a). Check against PokeAPI's `region` table, not a hardcoded list, so a new region fails loudly.
- R2-Q2: accept (a). Reason text: "roster numbered by national dex". Add an error check that each `champions` number equals the species `num`, since that is the claim.
- R2-Q3: accept. `pokedex` is an ID string, not an embedded record. The contract allows an empty array, though national completeness makes it unreachable today.
- R2-Q4: accept. Version groups, not games: dexes link to version groups, and Colosseum and XD each have their own. The table holds only `no-dex` and `not-in-sources` (`present` is derived), and an entry for a group that now has a dex is stale.
- Extra: none. No questions remain.
