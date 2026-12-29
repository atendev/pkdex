---
type: task
blocked_by: []
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T04:38:00Z
---

# Add simulator values to moves, types, species and items

## Question

The ordinary fields in ticket 010's Moves and Types, species, items tables.

Implements: [Which simulator values get fields](../../restore-omitted-data/tickets/010-simulator-fields.md). Read their Answers. Do not reopen them.

## Tests

- `thunder-wave` `typeImmunity` is `applies`; `thousand-arrows` is `{ignored: ['ground']}`.
- Baddy Bad's Reflect lasts 5 turns.
- A species with both `restricted-legendary` and `sub-legendary` fails the build.
- Type immunities in Arceus and Z-A groups are `no-source` until ticket 015.

## Done when

- [ ] Every field in both tables ships as history or plain fact as the table says.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/simulator-values-moves-types-species-items`, base `7447070`. No code changed. Investigation done; next is implementation. `bun install` and the `wayfinder-no-publish` touch are done. Field tables: `restore-omitted-data/tickets/010-simulator-fields.md`, "### Moves" and "### Types, species, items".

Left, in order:

1. Moves: `scripts/build/moves.ts` (`moveEffectFields`), `scripts/schema/moves.ts`, `src/records.ts` (`@source pkmn`, `@history`, `@mechanic none`), `MOVE_HISTORY_FIELDS` in `history/settleMoves.ts`, `mechanicTable.ts`, `MOVE_KEYS` in `versionGroupGranularity.ts`, `src/missing.ts` places.
2. Types: `immuneTo` in `history/typeOverlays.ts`, `hiddenPower` in `build/types.ts`.
3. Species `canHatch` and tags (`build/tags.ts`, `SPECIES_TAGS`), forme `simulatorTags` (`build/species.ts`), item `zMoveBase`, `locksMove`, `simulatorTags` (`build/items.ts`).
4. Tests, goldens, `docs:schema`, fingerprint, CHANGELOG, NOTICE, LICENSE-DATA, limitations, ADR 0005.

Decisions (agent):
- `ignoreImmunity`, `noPPBoosts`: read the raw `Dex.forGen(n).data.Moves` entry with the mod entry over it; the Move object fills defaults.
- Merge a mod's `condition` into the base one (champions overrides omit `duration`).
- `turns`: `@pkmn/sim` `Dex.forGen(n).conditions`; Gen 1 Reflect has none.
- New move fields in Arceus and Z-A groups: `no-source` only where the move has a value (marking every move would bloat the data).
- Type `immuneTo` in those groups: `no-source` on every attacking type. Gen 1 drops `sandstorm`.
- Immunities and Hidden Power come from `@pkmn/sim` (`@pkmn/dex` strips status keys; 16 `TypeChart` entries have `HPivs`/`HPdvs`).

Checked in data: `canHatch` of the base species gives 426; Gen 9 immunities give 13.

Council: not started (round 0).
