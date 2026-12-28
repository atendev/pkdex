# Decision report: fix the 88 wrong Z-A base experience values

## Decisions while building

All `(decided in auto mode)` by the implementing agent.

| Question | Options | Choice |
| --- | --- | --- |
| How much of `personal_za` to read | the whole table as a `PKHEX_GAMES` entry; base experience only | Base experience only (`zaBaseExp`), so za-textport still supplies every other Z-A field |
| The 49 `absent-fields.json` entries | remove; keep and reword | Keep and reword: the absent-field check runs before the fill |
| `manifests/source-manifest.json` | commit a local build's manifest; add the one hash by hand | Only the `personal_za` hash, by hand |

The side-game field table was also regenerated from a full local build. That moved `move.hpCut` in `legends-za` to "own source", which an earlier change had left stale.

## Council audit

Round 1: APPROVE. claude (claude-opus-5-6) 8, gemini (gemini-4-neon) 8. gpt skipped: Copilot credits 17, at or under 20.

| Problem | Seats | Kind | Outcome |
| --- | --- | --- | --- |
| Side-game field table still listed Z-A `forme.baseExperience` as inferred | claude | minor | fixed: table and docs region regenerated |
| `limitations.md` said the Z-A groups have no PKHeX table | claude | minor | fixed |
| No test compared built values in both groups, or the 49 top-level values, with `personal_za` | claude, gemini | minor | fixed: test over all 514 formes in `formeOverlays.test.ts` |

Declined: none.

## Checks

`bun test` 1783 pass, 11 skip, 0 fail. Type check and `bun run docs:check` pass. A full build showed 514 formes equal to `personal_za` in both groups; against the base commit the only value changes are 88 corrected and 49 filled, plus the two groups' `granularity`.
