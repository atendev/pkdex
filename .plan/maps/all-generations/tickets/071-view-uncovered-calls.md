---
type: grilling
blocked_by: [018-game-view-and-strict-options]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Settle how a view answers Pokédex, location and catalog calls

## Question

A game view passes Pokédex, location, `locationAreas` list and `bySource`, catalog, `learnMethods`, `formes.species` and meta calls through unchanged, because no ticket stated an as-of rule for them. Decide what each should answer on a view. Found by [Build the game view and strict options](./018-game-view-and-strict-options.md).

## Answer

A view gives a call an as-of rule only where the shipped data states one per version group. Pokédexes get one, because every version group already lists its Pokédexes (`pokedexes`, from PokeAPI) and a cited `pokedexCoverage`. Evidence, from the cached PokeAPI `pokedexes` page (`pokedexversiongroups`): 30 of the 32 groups list at least one dex, and the other two, Colosseum and XD, are the `no-dex` groups. DLC groups list their own dex: `the-isle-of-armor` `isle-of-armor`, `the-crown-tundra` `crown-tundra`, `the-teal-mask` `kitakami`, `the-indigo-disk` `blueberry`, `mega-dimension` `hyperspace`. Of the 35 PokeAPI dexes, only `national` and `conquest-gallery` name no group, and the build drops the Conquest gallery (`tests/build/pokedex.test.ts:58`), so national is the one shipped dex with no group. Locations, location areas and the catalogs stay dataset-wide, and spec section 11 and the View docs name them. This amends the spec's "answers every call as of the group".

**Pokédexes on a view**

- A dex belongs to the group exactly when the group's `pokedexes` lists it (the same relation as the dex's `versionGroups`). A DLC group reads only its own list, so `the-isle-of-armor` has `isle-of-armor` and not `galar`. Base `sword-shield` already lists both DLC dexes. The View docs say so.
- `get` follows the entity rule. A dex in the group returns its record plus `presence: 'present'`. Any other known dex returns `{ id, name, presence }`: `future` when its `introducedIn` is a number above the group's generation, else `absent`. A `no-source` marker never reads as `future`. `undefined` still means an unknown ID.
- National is listed by no group and its `introducedIn` is a `no-source` marker. It is `unknown` in every group, except `absent` in `no-dex` groups (Colosseum, XD). On a view its entries keep every species that is not `future` there (species `introducedIn` at or below the group's generation). Absent species stay, because a national number is the species' `num`, not a roster.
- `future` is tested first, as spec section 6 and the entity rule do (`src/viewEntities.ts:37`). In a `not-in-sources` group (none today), the listed dexes are `present`, an unlisted dex whose `introducedIn` is above the group's generation is `future`, and every other known dex, national included, is `unknown`. A unit test covers it.
- A regional dex's fields and entries ship as the dex states. `versionGroups` stays the dex's full relation and is not trimmed. The build fails if a group's own dex, DLC groups included and national excluded, lists a species that is `future` in that group (zero rows on the cached full build). The build report lists, without failing, entries whose species is `absent` in the group. On the cached build that is 23 `champions` entries and no others.
- `list` holds present and unknown dexes with `presence` on each row and takes `presence` as a filter field. `bySource` keeps present or unknown IDs.
- `forSpecies` is derived from what `get` shows: rows of present or unknown dexes whose view entries name the species, national first. Rows keep today's shape `{ pokedex, number }` (`src/dex.ts:90`) and carry no `presence`, since every row is from a present or unknown dex and `list` or `get` gives its presence. It has no special case by species presence. A future species gets `[]`, and an absent species keeps its national row and any regional dex that lists it. In a `no-dex` group it is `[]`. An unknown species ID gives `undefined`.

**Dataset-wide on a view**

- `locations.get`, `list` and `bySource`, and `locationAreas.list` and `bySource`, stay dataset-wide. `locationAreas.get` keeps only the view's games' encounters, as today. `locationAreas.list` cannot leak another game's encounters, because `LocationAreaRow` holds only the head fields and `location` (`src/dex.ts:34`). No shipped field says which groups a location exists in. Filtering by encounters would hide towns and partly covered games. Filtering by region fails for HeartGold/SoulSilver and the Scarlet/Violet DLC. PokeAPI `game_indices` give only a generation. A gap row is added.
- `games`, `versionGroups`, `generations`, `learnMethods`, `formes.species` and `meta` stay dataset-wide. They describe the dataset and are needed to read view output, such as an encounter's `version` or a group ID for `dex.at`. `versionGroup.games` already names the view's games (`src/view.ts:57`, typed at `src/dex.ts:155`). A learn method record holds only `id` and `name` (`LearnMethodRecord`, `src/records.ts:1134`), and the build writes `learn-methods.json` from the fixed `LEARN_METHODS` list with no group (`scripts/build/versionGroups.ts:78`), so no record says which learn methods a group has. `formes.species` reads `Forme.species` (`src/records.ts:209-213`), which carries no `@history` tag, so it does not vary by group.

**Gap rows:** "Which games have a National Pokédex" and "Which locations exist in each version group" are added to [gaps.md](../assets/gaps.md).

**Excluded:** a DLC group reading its base group's dexes; trimming regional entries by presence; dropping absent species from national; `[]` from `forSpecies` for absent species; filtering locations by encounters, region or `game_indices`; filtering `games` or `learnMethods`.

**Follow-up:** one task ticket builds the view Pokédex namespace (typed like the other view lookups, plus `forSpecies`), the future-entry build check, the absent-entry report line, unit tests for the DLC, `no-dex` and `not-in-sources` cases, and the spec section 11 and View docs changes. A research ticket checks the 23 Champions dex species that the Champions roster has as absent, on fresh data. It does not block the build.

Decided in auto mode by the main thread and a grilling subagent over two rounds. Report: [071-view-uncovered-calls.md-report.md](../assets/071-view-uncovered-calls.md-report.md).

## Handoff

- Branch `t3/settle-view-call-auto-mode`; the wip commit holding this section is the head. The Answer and two gap rows in `assets/gaps.md` are written. Grilling is done after two rounds, every recommendation accepted (Q1 to Q14). The questions are in the Answer's reasons.
- Audit: round 1 used, full three-seat council. The next dispatch is round 2.
  - gpt: APPROVE 9, no problems.
  - claude: DISAPPROVE 6. Its blocking problem: the learnMethods decision cited no record. Minor: `formes.species` and `versionGroup.games` were uncited. All three are fixed in the catalog bullet of the Answer (it cites `src/records.ts:1134`, `209-213`, `src/view.ts:57`, `src/dex.ts:155`). Re-check the claude seat on that hunk.
  - gemini: DISAPPROVE 6. Its four problems are all open and need fixing or rebutting:
    1. Blocking: in a `not-in-sources` group, an unlisted dex reads `unknown` even when it is future. Fix: apply `future` first, as the spec's presence order does.
    2. Blocking: the claim that every group lists its dexes has no evidence. Rebut with the cached golden dump. All 32 groups have a non-empty `pokedexes` list except Colosseum and XD, which are `no-dex`. Teal Mask lists `kitakami`, Indigo Disk `blueberry` and Mega Dimension `hyperspace`. Put that list in the evidence.
    3. Blocking: `locationAreas.list` might leak other games' encounters. Rebut: `LocationAreaRow` holds only the head fields and `location` (`src/dex.ts:34`), and no encounters.
    4. Minor: say whether `forSpecies` rows carry `presence`. Proposed: no, they keep `{ pokedex, number }`.
- Left, in order: finish round 2, and up to round 5. Write the report to `assets/071-view-uncovered-calls.md-report.md`. Run the timing close, delete this section, commit, push, and open a PR against `wayfinder/all-generations-master`.
- Report for the master. Decisions line: a view gives Pokédexes an as-of rule from the group's `pokedexes` list (national is `unknown`, and `absent` in no-dex groups), and locations and the catalogs stay dataset-wide, with two gap rows. Surfaced: one task to build the view Pokédex namespace, its checks and the spec/docs changes (blocked by this ticket), and one research ticket to check the 23 Champions dex species absent from the Champions roster (not blocked).
- Read first: this ticket, `src/view.ts`, and `src/viewEntities.ts`.
