# Decision report: name the Z-A timing, range and variant move fields in `granularity`

Status: approved by a single Claude seat. All decisions by the implementer unless noted.

| Question | Options | Choice and why |
|---|---|---|
| Which fields? | Timing, range and variants only; also the datamine's other move fields | The seven timing, range and variant fields. A before and after build shows both Z-A groups already list `critRatio`, `drain`, `heal`, `power`, `recoil` and `type`. |
| Which groups? | `legends-za` only; both Z-A groups | Both. The overlay builder gives Mega Dimension the same dump values. |
| A field or variant that is a missing marker | Note it; skip it | Skip, as in ticket 179. |
| Where to note them? | In the resolver; in the move overlay builder | The builder, where each value is taken. |
| Side-game inferred fields table | Leave; regenerate | Regenerated `tables/side-game-fields.json` and `docs/limitations.md` from the new build. |

## Evidence

Two builds from one source cache, before and after, differ only in `version-groups.json` and `manifest.json`. In `version-groups.json` only `granularity` differs: `legends-za` and `mega-dimension` gain `move.cooldown`, `duration`, `executionFrames`, `plusMove`, `range`, `rogueMega` and `windUpFrames`. The first build of the copied cache failed validation with 5 errors, and refreshing PokeAPI cleared them, as in ticket 179.

1744 tests pass, 11 skip. Type check and `docs:check` pass.

## Audit

Round 1, single mode. claude: APPROVE 8. gemini and gpt: skipped (no quota).

Declined, minor: claude said the timing guard (`!== undefined`) and the `??` fallback would disagree on a `null` timing. `ZaTiming` holds only numbers and a range object, so no field can be `null`.
