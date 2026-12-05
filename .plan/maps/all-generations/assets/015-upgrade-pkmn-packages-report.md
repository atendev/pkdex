# Decision report: upgrade @pkmn to 0.10.15 and add @pkmn/mods and @pkmn/sim

The value-by-value record is [015-changes.md](./015-changes.md). Checks: [015-upstream-check.mjs](./015-upstream-check.mjs) and [015-output-diff.py](./015-output-diff.py).

## Decisions

| Question | Options | Choice and reason | Who |
|---|---|---|---|
| Which version | 0.10.11, 0.10.15, 0.11.0 | 0.10.15 for `data`, `dex`, `mods`, `sim`, `dex-types` | ticket 004 |
| `sets`, `streams`, `types` | force 0.10.15, follow their own lines | own lines (6.0.0, 1.1.0, 5.0.0), locked by `bun.lock`. No 0.10.15 release of them exists | implementer, raised by the claude seat |
| How to pin `dex-types` | direct devDependency, `overrides`, lockfile only | `overrides`, since pkdex does not depend on it directly | implementer |
| `realMove` renamed `placeholderFor` | filter on the new field, filter by name | new field. Without it 16 duplicate Hidden Power moves ship | implementer |
| `isNonstandard` `Gigantamax` renamed `Gmax` | map to `past`, new value | `past`, as before | implementer |
| New `isNonstandard` `Legends` (Black Augurite, Blank Plate, Legend Plate, Peat Block) | `past`, new availability value, drop the items | `past`. They are Gen 8 Legends: Arceus items that Gen 9 does not have | implementer |
| Three Z megas gain `battleOnly` | drop the table rows, relax the build check | drop the `revertsTo` rows. Output is unchanged | implementer |
| Aura Guard now exists in `@pkmn` | remove the crosswalk drop row, keep it | remove. The row was stale | implementer |
| Paradox additions table | remove, keep | keep. 0.10.15 still gives the four species no tags; evidence rechecked | implementer |
| Items had their own availability map | keep it, share one | share `scripts/build/lib/availability.ts` | implementer |
| Species still had its own map, without `Legends` | reuse the shared one, decline | reuse. The error for an unknown value no longer names the species | main thread, raised by the claude seat |
| Effect text changes (351 values) | accept, override | accept. Each equals the old `@pkmn` value before and the new one after | implementer |

## Verification

On `504a647`: typecheck; `bun test tests` 594 pass, 1 skip; generate and api-report leave no change; schema fingerprint, declarations and docs gates pass; the offline build reproduces the committed manifests; the upstream check explains all 351 text values; the fixture build passes. The preview pack step compiled and then stopped because `zip` is not installed on this machine. CI was not run.

## Audit

Round 1 (commit `786d20b`): not approved. gpt APPROVE 9, claude DISAPPROVE 7, gemini gave no reply before the handoff. Claude's problems were two blocking gaps in the record (no reason for `sets`, `streams`, `types`; none for the `dex-types` override), an untracked record, a no-op replace in the check script and the duplicate species availability map. All five were fixed.

Round 2 (commit `504a647`, three seats): **APPROVE**. claude 8, gemini 8, gpt 10. No blocking problems.

Declined minor problems, each from one seat:

| Seat | Problem | Why declined |
|---|---|---|
| claude | no recorded command for the empty Paradox tags on 0.10.15 | rechecked by the main thread with `Dex.species.get` on the installed 0.10.15: all four give `[]` |
| claude | the "not output changes" claims have no named check | the field-level output diff shows no changed field beyond those listed |
| claude | `sets`, `streams` and `types` are not exact 0.10.15 pins | no such releases exist; the Packages table says so |
| claude | the shared availability error no longer names the species | moves, abilities and items already use the same error |
| gemini | the weather-name summary in the record omits `Snowscape` to `Snow` | it is in the check script's bucket; noted here |
| gemini | the record omits that `sprites.files` moves from 107790 to 107982 | follows from the sprites commit the record names, and alters no record; noted here |

## Gates skipped

The commit gate was not put to the user and CI was not run or watched, as the master's brief says. The branch is not merged.
