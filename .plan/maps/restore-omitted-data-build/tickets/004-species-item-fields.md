---
type: task
blocked_by: [003-descriptions]
assets: [../assets/004-species-item-fields-report.md]
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T10:55:33Z
---

# Add the new species, forme, item and nature facts

## Question

Finish, document and review what is already written: habitat, gender differences, the forme flags, simulator encounters, event fields, item boosts and `ignoresKlutz`, the filled fling power, nature fields, and Berserk Gene. Appearances and Pokéathlon stats are [ticket 036](./036-appearances-pokeathlon.md) (split agreed by the owner, 2026-12-29).

Draft: branch `t3/species-forme-item-nature-facts-4` at `f356a488`, with a `## Handoff

Branch `t3/species-forme-item-nature-facts-5`, code at `c47ea3ca`, pushed. Council: not run (round 0). Stopped on the context limit.

**Done:** master merged, docs, golden records, count tests. All 1828 tests, type check and `docs:check` pass. The fixture build gives 102 `genderDifferences`, 202 `eventOnly` formes, 1,467 events, 449 encounters on 252 entries.

**Left, in order:**
1. `deslop` on `git diff wayfinder/restore-omitted-data-build-master...HEAD`.
2. `council-audit`, then the decision report `assets/004-species-item-fields-report.md`.
3. Tick `## Done when`, add the Answer, delete this section, commit, push, return `DONE`.

**Decisions (decided in auto mode):**
- `fling` is left out of the "comes only from @pkmn" item check, because PokeAPI fills it.
- `switchableAppearances` was never written; it is noted in ticket 036.
- `fixtures:trim` was not rerun: the source cache misses a Bulbapedia response that master's build asks for. The three fixtures of this ticket are committed.
- `items.test.ts` skips five golden items that need rows its trimmed set lacks; the fixture build checks them.
- `flower-sweet` conflict entry has no `winner` field.

- [x] Each written field ships with schema page and golden records.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Every field in the question ships, with schema pages, golden records and count tests. Appearances, Pokéathlon stats of formes and `switchableAppearances` are [ticket 036](./036-appearances-pokeathlon.md). Choices are in the [report](../assets/004-species-item-fields-report.md).

Counts from the fixture build: 102 species with `genderDifferences`, 386 with `habitat`, 202 `eventOnly` formes, 1,467 events, 449 simulator encounters, 13 items with `boosts`, 8 with `ignoresKlutz`, 39 species with `hiddenAbilityMaleOnly` in the two Gen 5 groups.

Not checked: a fresh-source build, and `fixtures:trim` (the source cache misses a Bulbapedia response).
