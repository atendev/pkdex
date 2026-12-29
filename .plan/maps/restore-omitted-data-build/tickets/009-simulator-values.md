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

Branch `t3/simulator-values-moves-types-species-items-2` (cut from `...-items` at `1265471`; use this one), base `7447070`. `bun install` and the `wayfinder-no-publish` touch are needed per worktree. Field tables: `restore-omitted-data/tickets/010-simulator-fields.md`.

Done: step 1, Moves (`scripts/build/moveValues.ts`, `lib/simulatorTags.ts`, schema, `records.ts`, history lists, `missing.ts` places, incl. `PokemonType: ['immuneTo']`). Type check passes. Tests 1788 pass, 12 fail.

Left, in order:

1. `records.ts`/schema: type `immuneTo`, `hiddenPower` (none added yet, so the `PokemonType` missing place has no field), `TypeImmunity` type. `immuneTo` from `@pkmn/sim` in `history/typeOverlays.ts` (add `@history`, mechanicTable row) and `build/types.ts`; `hiddenPower` from `Dex.data.Types[id].HPivs/HPdvs` (16 entries).
2. Species: `canHatch` (`Dex.species.get(baseForme).canHatch`), tags `restricted-legendary`, `sub-legendary` (`build/tags.ts`, `SPECIES_TAGS`, `SpeciesTag`); forme `simulatorTags` (`build/species.ts`); item `zMoveBase` (`zMoveFrom` to move ID), `locksMove` (`isChoice`), `simulatorTags` (`build/items.ts`).
3. Failing tests: find the 4 build errors (`bun test tests` log, curated renames suite); "Shadow move overlay" test (Move now has `weather`); goldens; `bun run docs:schema`; `bun run api-report`. Then the ticket's tests, fingerprint, CHANGELOG, NOTICE, LICENSE-DATA, limitations, ADR 0005.
4. Verify the spec's counts for move fields (turns: 24 field, 30 ailment, 29 `effectTurns`), and that the XD effect check in `history/xdCode.ts` still passes.

Decisions (agent):
- `ignoreImmunity`, `noPPBoosts`: raw `data.Moves` entry with the mod entry over it.
- A mod's `condition` is merged into the base one.
- Turns: `@pkmn/sim` conditions.
- New move fields in Arceus and Z-A: `no-source` only where the move has a value.
- Type `immuneTo` in those groups: `no-source` on every type. Gen 1 drops `sandstorm`. Gen 9 gives 13 entries.
- `weather` now also lands in XD's settled values for Shadow moves (left as is).

Council: not started (round 0).
