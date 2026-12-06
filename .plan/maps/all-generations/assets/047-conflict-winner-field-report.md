# 047 Let a conflict entry name PokeAPI as the winner: decision report

Ticket: [047](../tickets/047-conflict-winner-field.md). Builds what [045](../tickets/045-conflicts-against-checks.md) decided. Council audit: round 1 (full, three seats) claude 8, gemini 8, gpt 9, all APPROVE; round 2 on the hunks changed since claude 8, gemini 9, gpt 9, all APPROVE. `bun test tests` 741 pass, 0 fail; `tsc --noEmit` clean.

## What shipped

- `winner: "pokeapi"` on `exceptions/history-conflicts.json` entries, parsed in `scripts/pipeline/exceptions.ts`. Allowed only in that file, one value.
- Gates in `scripts/history/conflicts.ts`: `history:conflict-prefix`, `history:conflict-citation`, `history:conflict-reference` (new), and the existing stale check, which now also fails an override once PokeAPI and `@pkmn` agree.
- Resolver: an `override` layer in `resolveValue` (`scripts/history/resolve.ts`) and a deferred swap pass at the end of `resolveHistory` (`scripts/history/compare.ts`). Wiring in `scripts/pipeline/steps.ts`.
- Three entries flipped: Nature Power accuracy (Gen 3, key at firered-leafgreen), Toedscool and Toedscruel egg groups (Gen 9, key at scarlet-violet). Spec 2.2 amended.

## Decisions

| # | Question | Options | Choice | By |
| --- | --- | --- | --- | --- |
| 1 | Which files may carry `winner`? | any exceptions file; `history-conflicts` only | `history-conflicts` only, through a `WINNER_FILES` set; any other file reports `unknown field "winner"` | implementer |
| 2 | What does the prefix and citation gate match? | exact text; regex on the shape | regexes: `PokeAPI wins with <value>; @pkmn gives <value>.` and `pret/<repo> <sha>` or `PKHeX <sha>` with 7 to 40 hex digits. A bare "PKHeX" with no sha fails. | implementer, per 045 row 4 |
| 3 | A reason that opens `PokeAPI wins` with no `winner` field | allow; error | error (`history:conflict-prefix`), so the field and the prose cannot drift apart | implementer |
| 4 | Where does the swap happen, given a generation's reference group can be read after its other groups? | swap inside the per-group pass; collect and swap after every group is read | collect swaps in `apply`, resolve them after all groups, in `resolveHistory`. Every group of the generation starts from PokeAPI's reference-group value, then takes its own PokeAPI difference, then its mod. | implementer |
| 5 | How does the override go stale? | drop the `@pkmn` comparison for overridden places; keep it | keep it. The comparison at the reference group still runs on `@pkmn`'s value, so `checkConflicts` excuses the entry only while the sources disagree. | implementer, per 045 row 3 |
| 6 | An override keyed to a non-reference group | allow; error | error (`history:conflict-reference`, `checkOverrideKeys`). No comparison runs at a non-reference group, so the entry would never go stale, and a mod comparison could excuse it. Raised by gemini in round 1; fixed; both gemini and the other two seats re-checked in round 2. | gemini (found), implementer (fixed) |
| 7 | Reason text for the Teal Mask and Indigo Disk grass claim | state as fact; state as inference | state as inference, as 045 row 18 does. PKHeX keeps no separate table for those two games. | implementer, per 045 |
| 8 | Do mods still go last? | yes; override beats mods | yes (tested in `tests/history/resolve.test.ts`) | 045 row 8 |

## Audit

| Round | claude | gemini | gpt | Verdict |
| --- | --- | --- | --- | --- |
| 1 | 8 | 8 | 9 | APPROVE |
| 2 (changed hunks: `checkOverrideKeys`, the `steps.ts` wiring, new tests) | 8 | 9 | 9 | APPROVE |

Problems raised and how they were handled:

- claude, minor: the Teal Mask / Indigo Disk grass claim rests on an inference, and `personal_za` is cited with no file. **Declined**, in both rounds. The reason text says it is an inference, 045 row 18 labels it so, and the build never fetches the check.
- claude, minor: no stale test for a non-reference key. **Fixed**: `fails as stale when keyed to a group that is not the reference group` in `tests/history/compare.test.ts`.
- claude, minor: the stale-agree fixture was unclear. **Fixed** with a comment on the fixture's `@pkmn` value.
- gemini, minor: a non-reference key could be excused through a mod comparison. **Fixed** by `checkOverrideKeys` (decision 6).

Minor problems declined: 1 (repeated in round 2).

## Tests

`tests/history/sources.test.ts`: valid override, missing citation (no citation, and "See PKHeX" with no sha), bad prefix, a PokeAPI reason with no winner field, stale once the sources agree, non-reference key, `pokeapiOverrides` places, `winner` parse rules. `tests/history/compare.test.ts`: Nature Power `always` in Ruby-Sapphire, Emerald and FireRed-LeafGreen; Toedscool Grass in Scarlet-Violet, The Teal Mask and The Indigo Disk; stale at a non-reference group; stale when the sources agree. `tests/history/resolve.test.ts`: override swaps the base, the difference and the mod still apply.

## Not done

- Ran no `generate`. The three flipped values reach `src/generated` only on the next real build of `data/`.
