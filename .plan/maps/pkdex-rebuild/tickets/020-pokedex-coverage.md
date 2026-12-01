---
type: grilling
blocked_by: [006-id-scheme, 017-field-inventory]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:39:15Z
assets: []
---

# Pokédex coverage

## Question

Which Pokédexes does the snapshot carry, and how are dex numbers modelled? The national dex is given. Regional dexes have their own numbering per game, and some games have several (Paldea, Kitakami, Blueberry). Legends Z-A dexes may or may not exist in the sources yet.

Decide whether regional dexes ship, which source supplies them (PokeAPI `pokedex` rows vs @pkmn), whether a dex entry points at a species or a forme, how Pokédex IDs follow the Canonical ID scheme, and how a dex the sources don't cover yet is marked.

## Answer

Decided in auto mode. The main thread wrote two grilling rounds and a Sonnet grilling subagent answered them. Facts were measured on PokeAPI GraphQL and @pkmn/dex 0.10.11 Gen 9 on 2026-12-01. The facts, questions and answers are in the [grilling log](../assets/020-pokedex-coverage-grilling.md), the script is in [020-pokedex-coverage-scripts/](../assets/020-pokedex-coverage-scripts/), and the full reasoning is in the [decision report](../assets/020-pokedex-coverage-report.md). Terms: [CONTEXT.md](../../../../CONTEXT.md) "Pokédex", "Pokédex entry", "Pokédex coverage".

**What ships.** Every PokeAPI `pokedex` row except `conquest-gallery`: 34 dexes. That covers the National dex, every regional and DLC dex, Legends: Z-A (`lumiose-city`, 232, and `hyperspace`, 132) and the `champions` roster.
- Paldea's three dexes (`paldea`, `kitakami`, `blueberry`) and Galar's three are separate records. DLC shows in each dex's version groups (`kitakami` lists `scarlet-violet` and `the-teal-mask`). There is no parent link.
- `conquest-gallery` is a crosswalk `drop` (reason: no version group or region; Conquest content is dropped elsewhere).
- Excluded: the national dex alone, dropping `champions`, and the synthetic `regional-alola`-style dexes. "All Alolan formes" is a formes filter on `region`.

**Source.** PokeAPI `pokedex` and `pokemon_dex_number` only. @pkmn has no regional dex data, and its `num` serves only as a check on the National dex.
- `pokedex` joins the closed crosswalk resources. A new PokeAPI dex either ships or needs a `drop` entry, or the build fails. A dex-number row whose species doesn't resolve also fails the build.
- Today all 1,025 species named in dex rows match a canonical species ID exactly, so dex rows need no crosswalk entries.

**Entries point at species.** An entry is `{species, number}`, with `species` a species ID, in number order. PokeAPI numbers species, not formes.
- Which forme a game's dex shows (Paldean Wooper in the Paldea dex) is per-game fidelity and stays out of scope. A dex's region (Kitakami is in Paldea) is not a forme's region tag.
- Deleted: `REGIONAL_OVERRIDES`, `PARENT_DEXES`, `EXPANSION_DEXES` and the synthetic dexes. Excluded: a curated forme list per dex, and matching a dex's region to forme region tags, which is a heuristic.

**IDs.** The PokeAPI name verbatim, per the Canonical ID scheme rule for entities @pkmn lacks: `national`, `original-johto`, `letsgo-kanto`, `lumiose-city`. `sourceIds.pokeapi` holds the same name. The build checks each ID against the slug pattern.

**Record.** `pokedexes/{id}.json` holds:

| Field | Value |
|---|---|
| `id`, `name`, `sourceIds` | PokeAPI name, PokeAPI English name (`Original Johto`, `Lumiose`) |
| `introducedIn` | lowest generation among its version groups. `national` has none, so it gets an exceptions-file entry. |
| `region` | PokeAPI region name. Optional: absent on `national` and `champions`, which have no region. |
| `versionGroups` | PokeAPI's list. Empty on `national`. |
| `isMainSeries` | PokeAPI. `false` only on `champions`. |
| `entries` | `[{species, number}]` in number order |

Dropped: `description` (PokeAPI's own note, which repeats the name and version groups), `isDLC`, `parentPokedex`, `expansions`, `games` (derivable from version groups) and `generation`. Excluded: a curated `introducedIn` for `national`, and making `introducedIn` optional on pokedexes.

**National dex.** `national` ships like every other dex. The build asserts its entries and species `num` agree both ways. Today all 1,025 match.

**Reverse lookup.** A derived index `indexes/species-pokedexes.json` maps each species ID to `[[pokedexId, number]]` (7,810 pairs, 164 KB minified). The client gets `pokedexes.forSpecies(speciesId)`, which resolves to `[{pokedex, number}]` with `pokedex` as an ID, in pokedexes-index order (PokeAPI id order, `national` first). An unknown species gives `undefined`. An empty array is allowed by the contract and can't happen while the National dex is complete. Excluded: no reverse data (34 fetches per species page) and a `pokedexNumbers` field copied into species records.

**Index.** `pokedexes/index.json` carries `id`, `name`, `sourceIds`, `region` and `versionGroups`. `pokedexes.list({ versionGroups: { all: ['scarlet-violet'] } })` finds a game's dexes. A `region` filter skips `national` and `champions`. `isMainSeries` stays out of the index.

**Region vocabulary.** Pokedex, location and forme `region` values share one vocabulary, PokeAPI's region names. The build checks every value against PokeAPI's `region` table, not a hardcoded list. No `regions` closed set ships. Adding one later is additive.

**Uncovered dexes.** Each version-group record in `version-groups.json` gets `pokedexCoverage`: `present`, `no-dex` (the game has no Pokédex) or `not-in-sources` (it has one, PokeAPI lacks it).
- `present` is derived: some shipped dex lists the group. The other two come only from a curated `pokedex-coverage` table in the encounter-gap format (key, status, reason, citation, date added).
- A group with no dex and no table entry fails the build. An entry for a group that now has a dex is stale and reported.
- Today 30 groups are `present`, `colosseum` and `xd` are `no-dex` (cited to those games having no Pokédex), and none is `not-in-sources`.
- Excluded: placeholder pokedex records with no entries, which break the no-placeholder rule, and status on game records, since dexes link to version groups.

**Validation (all errors).**
- A duplicate number or species within one dex.
- A numbering gap after a dex's first number. Unova starts at 0 and passes. `champions` has an exceptions entry ("roster numbered by national dex"), and instead each of its numbers must equal the species `num`.
- `national` disagreeing with species `num`, either way.
- An unresolved entry species, through the referential-integrity pass.
- A non-dropped PokeAPI dex row missing from the output, and an invalid region value.
- Every pokedex file and the reverse index fall under the 1 MB file cap. The largest, `national`, has a 36 KB entries list (measured, minified).
- A dex with fewer entries than the game but no numbering gap can't be detected from the sources. The spec says so.

**Per-gen room.** Entries are scoped by their dex, and each dex is scoped by version groups, so later generation overlays don't touch them. The National dex holds the Gen 9 snapshot.

**Assumptions.** Public docs set and Item tags are being decided in parallel, and nothing here depends on them. This answer assumes the version-group closed set ships every PokeAPI version group (32 today), including `colosseum` and `xd`. It adds one field to version groups and one derived index and client call to the Distribution shape and Client API contract answers. Spec assembly folds those in. The species index field the Client API contract calls `nationalDex` is the Field inventory's `num`, and spec assembly settles that name.

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | grill 4m, implement 36s, audit 1m (2 rounds) | tools 54 (9 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 130k | cost $2.47 opus-5-5 + $0.01 haiku-5-5 + $0.13 sonnet-5-5
