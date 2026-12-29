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

Branch `t3/species-forme-item-nature-facts-3`, code at `8980c38`. Council: not run (round 0). `bun run golden --write` passes (full build from `.cache/sources`). `bun run typecheck` fails only in tests. Tests not run.

**Done:** forme flags, events, simulator encounters, boosts, klutz, nature fields, habitat, gender differences, fling fill, Berserk Gene (crosswalk, pret tables, sprite gap, limitations line), `hiddenAbilityMaleOnly` (39 formes), golden records rewritten. Build counts match: 1,467 events, 449 encounters, 202+1 `eventOnly`, 102 gender differences.

**Left, in order:**
1. Fix test call sites (`traitRows`, `fling`, `conflicts`, nature trait rows).
2. Appearances: Koraidon, Miraidon, `minior-meteor`, Xerneas `active`/`neutral`, `height`, Xerneas Active sprites, `tables/switchable-appearances.json` with `switchableAppearances`.
3. Pokéathlon adapter.
4. Check the 210 filled fling powers, `fixtures:trim`, golden records, ticket tests.
5. Docs per map Notes, `docs:schema`, schema fingerprint, `docs:check` (new exported types in `src/records.ts`, `src/exports.ts`).

**Notes for appearances:** `@pkmn` `baseForme` is empty on koraidon, miraidon and minior-meteor, so the crosswalk needs a way to name the default. Their form rows are drop entries in `crosswalk/crosswalk.json` (minior meteor colours are dropped as `pokemon` rows). Height is on the `pokemon` rows. The `pokemonForms` query has `form_name` but no English form name.

**Decisions so far (decided in auto mode):**
- Pokéathlon per-form stats are only in PokeAPI's CSV: a new adapter (like `pretSource.ts`) reads `data/v2/csv/pokemon_form_pokeathlon_stats.csv` at commit `acf7a9d3a061c6865648e8dc6ce970ae664962fc` (form id, stat id 1-5, min, base, max), joined through `pokemonForms` rows. Needs a manifest record, trust tier and fixture.
- The flower-sweet conflict entry has no `winner` field, because a PokeAPI winner must cite pret or PKHeX. The item transform reads the key.
- A filled fling power is told apart in `itemOverlays.ts` by differing from `@pkmn`'s Gen 9 power.

**Read first:** tickets 009 and 021 of `restore-omitted-data`, `scripts/build/species.ts`, `scripts/ids/crosswalk.ts`, `CONTRIBUTING.md` "Adding a field".
