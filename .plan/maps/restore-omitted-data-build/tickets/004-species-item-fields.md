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

Branch `t3/species-forme-item-nature-facts-4`, code at `fee14bdf`. Council: not run (round 0). `.cache/` was copied from the `-3` worktree. `bun run typecheck` passes. Last full run had 10 failures; 7 were fixed (`tests/history`, `tests/build`, `tests/schema`: 428 pass). Left failing until docs: api-report, docs/schema pages, region fill. The determinism test's item count is updated but not rerun.

**Done:** as before, plus test call sites fixed and three new fixtures (`natureTraits`, `speciesTraits`, `itemFling`). Other fixtures changed by `fixtures:trim` were cache drift and were reverted; do the same next time.

**Left, in order:**
1. Appearances (design below, no code yet).
2. Pokéathlon adapter.
3. Check the 210 filled fling powers, `fixtures:trim`, golden records, ticket tests.
4. Docs per map Notes, `docs:schema`, `api-report`, schema fingerprint, `docs:check` (new exported types in `src/records.ts`, `src/exports.ts`).

**Appearance design (decided in auto mode):**
- Crosswalk `pokemon-form` `appearance` entries gain `default?: true`. A forme with such an entry takes its appearances from the entries, default first: koraidon (5), miraidon (5), minior-meteor (7), xerneas (`active` default, `neutral`; replaces the merge). The `pokemon-form` drop entries for the builds become these entries; `pokemon` drops stay. The cosmetic path keeps its empty-`baseForme` error.
- `defaultAppearance` comes from the list, not `s.baseForme` (empty on the new three).
- Name: `@pkmn`'s where it has one (`Active`, `Neutral`), else PokeAPI English form name: add `pokemonformnames(where: {language: {name: {_eq: "en"}}}) { name }` to `POKEMON_FORM_SELECTION`. `sourceIds.showdown` only where `@pkmn` has the entry.
- `height?` from the look's `pokemon` row, only where it differs.
- PokeAPI names all seven Minior meteor looks "Meteor Form". Ship that as decided and note it in the report.
- Xerneas forme sprites: `formSprites` `xerneas-active` uses `716-active.png`, `shiny/716-active.png`, `official-artwork/716-active.png`; `xerneas-neutral` uses `716-neutral.png` but official `716.png`. The forme reads the `pokemon` row (`716.png`); compare its sets in `.cache/sources` before choosing which to replace (`scripts/build/sprites.ts`, `formeSpriteRows`).

**Other decisions (decided in auto mode):**
- Pokéathlon per-form stats are only in PokeAPI's CSV: a new adapter (like `pretSource.ts`) reads `data/v2/csv/pokemon_form_pokeathlon_stats.csv` at commit `acf7a9d3a061c6865648e8dc6ce970ae664962fc` (form id, stat id 1-5, min, base, max), joined through `pokemonForms` rows. Needs a manifest record, trust tier and fixture.
- The flower-sweet conflict entry has no `winner` field.
- A filled fling power is told apart in `itemOverlays.ts` by differing from `@pkmn`'s Gen 9 power.

**Read first:** tickets 009 and 021 of `restore-omitted-data`, `scripts/build/species.ts` (appearances block), `scripts/ids/crosswalk.ts`, `CONTRIBUTING.md` "Adding a field".
