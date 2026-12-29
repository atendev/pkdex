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

Branch `t3/species-forme-item-nature-facts-1`, code at `cebba62`, cut from 7447070. Council: not run (round 0). Draft schema work only: source type checks, no test or build has run.

**Done:** forme flags, events (`versionGroup`, `emeraldEgg`), appearance events, simulator encounters, boosts, klutz, Berserk Gene, queries `natureTraits`, `speciesTraits`, `itemFling`, habitat, gender differences, nature fields, fling fill plus flower-sweet conflict entry.

**Left, in order:**
1. Pass `traitRows`, `fling`, `conflicts` and nature trait rows in the tests (`bun run typecheck` lists them).
2. `hiddenAbilityMaleOnly` history (`formeOverlays.ts`, `mechanicTable.ts`; `@pkmn` `maleOnlyHidden`, 39 in gen 5).
3. Appearances: crosswalk looks for Koraidon, Miraidon, `minior-meteor`, Xerneas `active`/`neutral`, `height`, Xerneas Active sprites, `tables/switchable-appearances.json` with `switchableAppearances`.
4. Pokéathlon adapter.
5. `bun run build` (fetches the three new queries), check 210 filled fling powers and 1,467 events, `fixtures:trim`, golden records, ticket tests.
6. Docs per map Notes, `docs:schema`, schema fingerprint.

Check `docs:check` accepts the new exported types in `src/records.ts` and `src/exports.ts` (`Habitat`, `SimulatorEncounter`, `BerryFlavor`, `PokeathlonStat`, `BattleStylePreference`).

**Decisions so far (decided in auto mode):**
- Pokéathlon per-form stats are only in PokeAPI's CSV: a new adapter (like `pretSource.ts`) reads `data/v2/csv/pokemon_form_pokeathlon_stats.csv` at commit `acf7a9d3a061c6865648e8dc6ce970ae664962fc` (form id, stat id 1-5, min, base, max), joined through `pokemonForms` rows. Needs a manifest record, trust tier and fixture.
- The flower-sweet conflict entry has no `winner` field, because a PokeAPI winner must cite pret or PKHeX. The item transform reads the key.
- A filled fling power is told apart in `itemOverlays.ts` by differing from `@pkmn`'s Gen 9 power.

**Read first:** tickets 009 and 021 of `restore-omitted-data`, `scripts/build/species.ts`, `scripts/pipeline/adapters.ts`, `CONTRIBUTING.md` "Adding a field".
