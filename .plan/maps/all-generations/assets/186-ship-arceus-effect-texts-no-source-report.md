# Ticket 186: ship `no-source` effect texts for the 24 Legends: Arceus moves

## Decisions

| Question | Choice | Who |
| --- | --- | --- |
| How to let the two text fields through for a move with no `@pkmn` entry | `buildMoveHistory` now skips only fields outside `UNSOURCED_MOVE_FIELDS` (plus `styles` and `hpCut`). The old `isEffectField` and `ARCEUS_FIELDS` checks are subsets of that set, so only `effect` and `shortEffect` change | main thread, as ticket 174 trialled |
| Which golden fact | Shelter `shortEffect.missing` in `legends-arceus`, whose Scarlet and Violet text contradicts the game | implementer |
| Version bump | None, release is on hold | main thread |

## Checks

- Fixture builds before and after differ in 24 move files and `manifest.json`. Each move differs only by `effect` and `shortEffect` in `legends-arceus`. All 177 moves of the roster now hold `no-source` for both.
- With the new golden fact and the old builder, the fixture build fails validation.
- `bun test tests` 1740 pass, 0 fail. Typecheck, `tsc -p tsconfig.build.json`, `docs:check` and `release fingerprint --check` pass.
- The full (network) build was not run. CI was not started (GitHub billing).

## Audit

Council, single mode, Claude seat (haiku), round 1: APPROVE 8. Gemini and GPT skipped (no quota).

Declined minor problems:

1. The golden row pins only `shortEffect`: the unit test pins both fields.
2. "As for the other 153 moves" not visible in the diff: the fixture build shows all 177 marked.
3. `UNSOURCED_MOVE_FIELDS` not visible in the diff: it is at `scripts/history/moveOverlays.ts:53`.
