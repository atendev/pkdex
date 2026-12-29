---
type: task
blocked_by: [003-descriptions]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T10:55:33Z
---

# Add the new species, forme, item and nature facts

## Question

Finish, document and review what is already written: habitat, gender differences, the forme flags, simulator encounters, event fields, item boosts and `ignoresKlutz`, the filled fling power, nature fields, and Berserk Gene. Appearances and Pokéathlon stats are [ticket 036](./036-appearances-pokeathlon.md) (split agreed by the owner, 2026-12-29).

Draft: branch `t3/species-forme-item-nature-facts-4` at `f356a488`, with a `## Handoff` section in its copy of this ticket. Start from it and merge the build master branch into it. Contests, berries and Conquest are tickets 005 and 006.

Implements: [Which species and item facts get fields](../../restore-omitted-data/tickets/009-species-item-fields.md), [Items the positive-number filter drops](../../restore-omitted-data/tickets/021-dropped-items-filter.md). Read their Answers. Do not reopen them.

## Tests

- `genderDifferences` on 102 species; `eventOnly` on 202 formes; `habitat` filters `species.list`.
- 1,467 `@pkmn` events ship.
- Berserk Gene is an item; the CAP items stay out.

## Done when

- [ ] Each written field ships with schema page and golden records.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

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

**To know:** `docs:check` needs `PKDEX_DATA_DIR=$PWD/.cache/golden/data bun run compile` after `bun run golden --write --fixtures`; then revert `src/generated` and remove `dist`. `.cache/` is in this checkout.

**Read first:** this file, ticket 009 of `restore-omitted-data`.
