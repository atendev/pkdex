# Decision report: Move the @pkmn packages to 0.11.2 and redate the Champions mod

Auto mode. The ticket is a `task`, so there was no grilling. Gates used: the runner's council audit and the master brief's commit rule (commit without asking, no merge, no CI run). Skipped gates: the step 5 commit question and steps 6 and 7.

Full output record: [084-changes.md](./084-changes.md).

## Decisions

All were made by the implementer. The first thread made 1 to 6; the pickup thread made 7.

| # | Question | Options | Choice and reason |
|---|---|---|---|
| 1 | How to pin 0.11.2 | exact pins, ranges | Exact pins for `data`, `dex`, `mods`, `sim` and the `dex-types` override, as ticket 015 did. `@pkmn/sets` follows to 8.0.0. |
| 2 | Which date the Champions mod carries | npm publish date of 0.11.2, game update date (2026-12-02) | 2026-12-06, the publish date. The field records the mod release. |
| 3 | The `special-order` crosswalk drop row | keep, remove | Removed. 0.11.2 has the ability, so the row was stale. |
| 4 | Regenerate `manifests/` | regenerate, leave | Left. They were last written at `a22285b`, before later output changes, and this build's cache mixes two fetch dates. |
| 5 | The 0.10.15 citations | rewrite, keep | Dated exception reasons stay. `tables/paradox-additions.json` was rechecked on 0.11.2 and redated. |
| 6 | The Champions ability roster reading Generation 9 values | fix here, new ticket | New ticket. It is not caused by the upgrade for the seven older abilities. |
| 7 | The Special Order detail found after round 2 | edit the audited record, note it here | Noted here. The record's sentence is correct as written, and the detail matters to the new ticket. |

## For the new ticket

The Champions mod in 0.11.2 has no ability entry for Special Order, so the mod's own dex also gives it `isNonstandard: Future`, although the three Tatsugiri Megas carry it there. Reading the mod's ability marks would fix the seven older abilities and leave Special Order absent. The ticket needs a rule for it.

## Audit

Council with three seats.

| Round | claude | gemini | gpt |
|---|---|---|---|
| 1 | APPROVE 8 | APPROVE 8 | APPROVE 10 |
| 2 | APPROVE 8 | APPROVE 9 | APPROVE 10 |

Round 1 problems, fixed before round 2: the record claimed to cover the 18 changed files without listing them (claude, gemini), and said six abilities while naming seven (gemini).

Verdict: APPROVE in round 2.

## Declined minor problems

All from the claude seat.

1. The paradox table recheck is not shown in the diff (rounds 1 and 2). Rerun on 2026-12-08: `Dex.forGen(9).species.get(...).tags` is `[]` for all four on 0.10.15 and 0.11.2.
2. The ticket's "Adds" line omits the ability roster limit (round 1). The "Excluded" line states it.
3. "Those seven did so before this change" has no evidence in the diff (round 2). Checked on 2026-12-08: on both 0.10.15 and 0.11.2, all seven are `Future` in the Generation 9 dex and unmarked in the Champions mod.

## Checks on the pickup branch

Fresh `bun install`. `bun test --timeout 30000 tests`: 1160 pass, 11 skip, 0 fail. Typecheck, `release.ts fingerprint --check` and `docs:check` exit 0. The first thread also ran `build:fixtures` (exit 0) on `29c0e9b`; no code has changed since.
