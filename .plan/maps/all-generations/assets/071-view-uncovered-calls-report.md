# Decision report: Settle how a view answers Pokédex, location and catalog calls

Audit: council APPROVE, round 3, full mode. Claude 8, Gemini 9, GPT 9. One minor problem declined. Rounds and fixes are in the audit section below.

Mode: auto. The main thread wrote two rounds of questions (Q1 to Q14) with options and a recommendation for each. A grilling subagent decided each one and accepted every recommendation. The thread that ran the grilling handed off after council round 1, so the per-round transcript is not kept. Each decision below gives the options and the choice, which is also the main thread's recommendation.

## Decisions

1. **Which calls get an as-of rule on a view?**
   Options: (a) every call, as the spec's "answers every call as of the group" says; (b) only calls whose shipped data states a per-group relation; (c) none, all pass through.
   Choice: (b). Pokédexes qualify, because each version group lists its dexes (`pokedexes`, from PokeAPI) and carries a cited `pokedexCoverage`. Nothing else does. This amends the spec wording. Evidence: the cached PokeAPI `pokedexes` page lists at least one dex for 30 of the 32 groups. The other two, Colosseum and XD, are `no-dex` in `tables/pokedex-coverage.json`.

2. **Which dexes belong to a group, and do DLC groups inherit?**
   Options: the group's own `pokedexes` list; the list plus the base group's dexes for DLC groups.
   Choice: the group's own list only. `the-isle-of-armor` has `isle-of-armor` and not `galar`. Base `sword-shield` already lists both DLC dexes. Excluded: a DLC group reading its base group's dexes.

3. **What does `pokedexes.get` return for a dex outside the group?**
   Choice: the entity rule. A dex in the group returns its record plus `presence: 'present'`. Any other known dex returns `{ id, name, presence }`: `future` when its numeric `introducedIn` is above the group's generation, else `absent`. A `no-source` marker is never `future`. `undefined` still means an unknown ID.

4. **How does national read?**
   Options: present everywhere; unknown everywhere; absent everywhere.
   Choice: `unknown` in every group, and `absent` in the `no-dex` groups. No group lists national, and its `introducedIn` is a `no-source` marker. Of the 35 PokeAPI dexes, only `national` and `conquest-gallery` name no group, and the build drops the Conquest gallery. A gap row records the missing fact.

5. **Which national entries does a view keep?**
   Options: every entry; entries whose species is not `future`; entries whose species is present.
   Choice: every species that is not `future` in the group. Absent species stay, because a national number is the species' `num`, not a roster. Excluded: dropping absent species from national.

6. **How does a `not-in-sources` group read?** (none today)
   Choice: `future` is tested first, as spec section 6 and `src/viewEntities.ts:37` do. Listed dexes are `present`. An unlisted dex with `introducedIn` above the group's generation is `future`. Every other known dex, national included, is `unknown`. A unit test covers it. Changed in council round 2 (see below).

7. **Are regional entries trimmed by presence?**
   Options: trim entries whose species is absent or future; ship as the dex states with a build check.
   Choice: ship as the dex states. `versionGroups` stays the full relation. The build fails if a group's own dex (DLC included, national excluded) lists a species that is `future` there; zero rows on the cached full build. The build report lists entries whose species is `absent` there, without failing: 23 `champions` entries and no others. Excluded: trimming regional entries by presence.

8. **What do `list` and `bySource` return?**
   Choice: present and unknown dexes, with `presence` on each `list` row and `presence` as a filter field. `bySource` keeps present or unknown IDs.

9. **What does `forSpecies` return?**
   Choice: rows of present or unknown dexes whose view entries name the species, national first, derived from what `get` shows. Rows keep `{ pokedex, number }` and carry no `presence`. A future species gets `[]`. An absent species keeps its national row and any regional dex that lists it. A `no-dex` group gives `[]`. An unknown species ID gives `undefined`. Excluded: `[]` for absent species.

10. **Do locations and location areas get an as-of rule?**
    Options: filter by encounters; by region; by PokeAPI `game_indices`; stay dataset-wide.
    Choice: dataset-wide for `locations.get`, `list`, `bySource`, and `locationAreas.list` and `bySource`. `locationAreas.get` keeps only the view's games' encounters, as today. No shipped field says which groups a location exists in. Encounters hide towns and partly covered games. Region fails for HeartGold/SoulSilver and the Scarlet/Violet DLC. `game_indices` give only a generation. A gap row records it.

11. **Do the catalogs get an as-of rule?**
    Choice: `games`, `versionGroups`, `generations`, `learnMethods`, `formes.species` and `meta` stay dataset-wide. They are needed to read view output. A learn method record holds only `id` and `name`, and no record says which learn methods a group has. `Forme.species` has no history, so `formes.species` does not vary by group. Excluded: filtering `games` or `learnMethods`.

12. **Follow-up work.**
    Choice: one task ticket for the view Pokédex namespace, the future-entry build check, the absent-entry report line, unit tests for the DLC, `no-dex` and `not-in-sources` cases, and the spec section 11 and View docs changes. One research ticket checks the 23 Champions dex species the Champions roster has as absent, on fresh data. It does not block the build.

## Audit

- **Round 1** (full council). GPT APPROVE 9, no problems. Claude DISAPPROVE 6: blocking, the learn method decision cited no record; minor, `formes.species` and `versionGroup.games` were uncited. Gemini DISAPPROVE 6: blocking, a `not-in-sources` group read an unlisted future dex as `unknown`; blocking, no evidence that every group lists its dexes; blocking, `locationAreas.list` might leak other games' encounters; minor, whether `forSpecies` rows carry `presence`.
- **Fixes after round 1.** The catalog bullet cites `src/records.ts:1134`, `src/records.ts:209-213`, `src/view.ts:57` and `src/dex.ts:155`. `future` is tested first in a `not-in-sources` group. The Answer gives the per-group dex evidence from the cached PokeAPI page. Rebuttal: `LocationAreaRow` holds only the head fields and `location` (`src/dex.ts:34`). `forSpecies` rows keep `{ pokedex, number }` (`src/dex.ts:90`).
- **Round 2** (dissenters). Gemini APPROVE 9, no problems. Claude APPROVE 8, minor: `learn-methods.json` could not be found in the worktree. Fixed: it is a build output, and the bullet now cites `scripts/build/versionGroups.ts:78`.
- **Round 3** (confirming, all three). Claude APPROVE 8, Gemini APPROVE 9, GPT APPROVE 9.

## Declined

- Claude, round 3, minor: the cited line builds the in-memory object, not the write to `learn-methods.json`. Declined: the function's doc comment (`scripts/build/versionGroups.ts:33`) says it builds `learn-methods.json`, and `scripts/pipeline/layout.ts:83` maps `learnMethods` to that file. The decision rests on the record shape, which the seat confirmed.
