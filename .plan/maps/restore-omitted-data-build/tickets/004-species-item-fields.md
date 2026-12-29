---
type: task
blocked_by: [003-descriptions]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T04:38:00Z
---

# Add the new species, forme, item and nature facts

## Question

Habitat, gender differences, the forme flags, simulator encounters, Pokéathlon stats, event fields, new appearances, item boosts and `ignoresKlutz`, the filled fling power, nature fields, and Berserk Gene. Contests, berries and Conquest are tickets 005 and 006.

Implements: [Which species and item facts get fields](../../restore-omitted-data/tickets/009-species-item-fields.md), [Items the positive-number filter drops](../../restore-omitted-data/tickets/021-dropped-items-filter.md). Read their Answers. Do not reopen them.

## Tests

- `genderDifferences` on 102 species; `eventOnly` on 202 formes; `habitat` filters `species.list`.
- 1,467 `@pkmn` events ship.
- The forme pictures of Xerneas show Active.
- Berserk Gene is an item; the CAP items stay out.
- An empty appearance `baseForme` still fails the build.

## Done when

- [ ] Each field in ticket 009's tables, apart from berry and contest, ships with schema page and golden records.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/species-forme-item-nature-facts`, code base 7447070. Handed off at about 160k context after research only. No code is written. Council: not run (round 0).

**Done:** `bun install`; copied `~/projects/pkdex/.cache/sources` into this worktree's `.cache/sources`; `wayfinder-no-publish` marker set.

**Decisions so far (decided in auto mode):**
- New PokeAPI GraphQL data goes in new paged queries, so no existing query is refetched: `pokemonspecies { name has_gender_differences pokemonhabitat { name } }`, `item { name fling_power }`, and `nature { name berryflavor BerryflavorByLikesFlavorId naturepokeathlonstats naturebattlestylepreferences }`. `BerryflavorByLikesFlavorId` is liked, `berryflavor` disliked, both null on neutral natures. Battle style has `low_hp_preference`, `high_hp_preference`, `movebattlestyle.name` (attack, defense, support).
- Pokéathlon stats per form are in neither GraphQL nor REST. They need a new source adapter (like `pretSource.ts`) reading `data/v2/csv/pokemon_form_pokeathlon_stats.csv` at PokeAPI commit `acf7a9d3a061c6865648e8dc6ce970ae664962fc` (columns form id, stat id 1-5, min, base, max). Join ids through the `pokemonForms` rows. It needs a manifest record, a trust tier and a fixture.

**Facts checked:** `@pkmn` `mother`, `cannotDynamax`, `maleOnlyHidden` (39 in gen 5 data), `boosts`, `ignoreKlutz` are on the Dex records; `eventOnly` and `encounters` are on `Dex.learnsets.get()` (test `exists`); event keys `source`, `emeraldEventEgg`. Pokeball and East Sea events are on their own `@pkmn` species.

**Left, in order:**
1. Simple fields: forme flags, events, simulator encounters, boosts, klutz (`build/species.ts`, `build/items.ts`, both schemas, `src/records.ts`).
2. Berserk Gene (`num > 0` in `pkmnItems`).
3. New queries, habitat (index, filter, `SpeciesRow`), nature fields, fling fill with history and conflict entry.
4. `hiddenAbilityMaleOnly` history (`formeOverlays.ts`, `mechanicTable.ts`).
5. Appearances (crosswalk, Xerneas Active sprites, heights, switchable table), Pokéathlon.
6. Fixtures, golden, tests, docs per map Notes, build.

**Read first:** tickets 009 and 021 of `restore-omitted-data`, `scripts/build/species.ts`, `scripts/pipeline/sources.ts`, `CONTRIBUTING.md` "Adding a field".
