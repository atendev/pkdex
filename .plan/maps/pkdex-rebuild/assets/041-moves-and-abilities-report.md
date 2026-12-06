# Moves and abilities: decision report

Ticket: [Implement moves and abilities](../tickets/041-moves-and-abilities.md). Branch `t3/moves-abilities-rebuild-041`. Audit: council single mode (Claude seat only), approved in round 2, score 8. Gemini and GPT seats were not run.

## Decisions

1. **`power` when @pkmn `basePower` is 0, and on Max and G-Max moves.** Spec 6.1 says a field with no source value is never written as 0. Spec 6.4 says variable-power moves keep @pkmn's value. These conflict. Options: keep 0 (breaks 6.1), keep the 6.4 line, or omit. Choice: omit `power` when basePower is 0 and for every Max and G-Max move, including Max Flare (100) and G-Max Drum Solo, Fireball and Hydrosnipe (160). Made by the master, applied by the implementer. Effect: 112 non-status moves have no `power`. That is 43 with basePower 0 (42 plain moves such as Beat Up, Bide, Counter and Endeavor, plus the Z-move Guardian of Alola), 18 generic Z-moves (basePower 1) and 51 Max and G-Max moves. All 271 status moves have none either. Spec 6.4 should drop the "variable-power moves keep @pkmn's value" line.
2. **PokeAPI ability `aura-guard` (id 314).** @pkmn has no such ability and no ability field comes from PokeAPI. Choice: a crosswalk `drop` entry with a reason. Made by the master.
3. **Hidden Power.** @pkmn lists 17 entries; 16 are type variants whose `realMove` is "Hidden Power". Choice: ship the one entry without `realMove` (`hidden-power`, showdown id `hiddenpower`). Gives 951 non-CAP moves less 16 = 935. Implementer.
4. **Crosswalk entries (23).** `vice-grip` maps to `vise-grip`. 18 generic Z-moves merge their `--physical` (primary) and `--special` rows. One `drop` predicate for move id above 10000 (Shadow moves, 18 rows). `embody-aspect` splits into the four `embody-aspect-*` abilities. One `drop` row for `aura-guard`. One `drop` predicate for ability id above 10000 (Conquest, 60 rows). The checker confirms no row is unresolved and no entry is stale. Implementer, from the handoff.
5. **`statChanges` and `ailments` targets.** A top-level `boosts` entry has target `user` when the move's own target is `self`, `allySide` or `allyTeam`, otherwise `target`. `self.boosts` and `secondaries[].self.boosts` are `user`. Secondary boosts and statuses are `target` with the secondary's `chance`. Ailments read top-level `status` and `volatileStatus` plus each secondary. Top-level `volatileStatus` is copied raw, so volatiles such as `protect` appear as ailments. This follows the spec's "no heuristics" rule, at the cost of some entries a client may not call ailments. Implementer. Left for a later ticket if a client wants a narrower list.
6. **`maxMove` target.** `max-guard` for status base moves, else the one `isMax === true` damaging move of the same type. The build throws if two Max moves share a type. 847 moves carry `maxMove`: 578 with `power` and 269 `max-guard`. Struggle is the only damaging base move without one. Z, Max and G-Max moves carry no `zMove` or `maxMove`.
7. **Redaction list.** `TextRedactions` reads `exceptions/text-redactions.json` (missing file means no entries), keyed `type:id:field`. Only an unmatched entry of the step's own type throws, so the Master Ball item entry stays with the items ticket. The file does not exist yet and no move or ability needs a redaction.
8. **Nihil Light has no @pkmn `desc` or `shortDesc`.** `effect` and `shortEffect` are optional in the schema, so the fields are absent and no exceptions entry is needed. Noted for the validation ticket.
9. **Old wiring removed.** `moveTags.ts`, `abilityTags.ts`, the `move-tags` and `ability-tags` steps and the `movesBase` and `abilitiesBase` outputs are deleted. Steps `moves` and `abilities` now read `rawMoves` and `rawAbilities` and write `moves` and `abilities`. The species and item tag builders did not use them.

## Counts

935 moves: 685 standard, 224 past, 13 lgpe, 12 unobtainable, 1 future. 316 abilities: 310 standard, 6 future. 35 Z-moves with `zCrystal`, 52 Max-gimmick moves of which 33 have `gmaxForme`. 33 moves have no PokeAPI name (the G-Max moves). Every ability has a PokeAPI name.

## Verification

`bun run test`: 269 pass. `tsc` with the raised heap: clean. `bun run build --offline --only moves` and `--only abilities` build from the cache and wrote nothing. Golden records: `tests/golden/moves.json` (18 moves) and `tests/golden/abilities.json` (5 abilities), rewritten with `UPDATE_GOLDEN=1`.

## Audit

Round 1: DISAPPROVE, score 7. Blocking: the no-power breakdown looked inconsistent (19 Z against 18 generic). Rebutted and pinned: the 19th is Guardian of Alola, basePower 0. Minor, fixed: the Flamethrower flags assertion was a filter, now a literal array.
Round 2: APPROVE, score 8, one minor problem declined: the test does not assert that Guardian of Alola has basePower 0. The 112 total and the 42 plain moves are pinned, so the split cannot drift unnoticed.
Seat scores: claude 8, gemini not run, gpt not run.
