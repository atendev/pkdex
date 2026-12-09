---
type: task
blocked_by: [084-upgrade-pkmn-for-champions]
claimed_by: wfm-all-generations-master-1796786119
assets: [../assets/084-upgrade-pkmn-for-champions-report.md]
---

# Read the Champions mod's ability marks in presence

## Question

Presence does not read the Champions mod's ability marks, so seven older abilities read wrong there. Read them. The mod has no entry for Special Order and so marks it `Future`, although the three Tatsugiri Megas carry it, so Special Order needs its own rule. Found by [Move the @pkmn packages to 0.11.2 and redate the Champions mod](./084-upgrade-pkmn-for-champions.md); see "For the new ticket" in its report.

## Handoff

Branch `t3/champions-ability-marks-presence`. Work is `efc8b88` (fix, tests, exception, coverage row, gap row); the `wip:` commit after it adds the report and this section.

Done: build and all checks pass (1165 tests, typecheck, fingerprint, docs:check). Council round 1 (last round used: 1): claude APPROVE 8, gemini APPROVE 8, gpt APPROVE 9, no blocking problem.

Open:
- Two seats (claude, gemini): the 81 count had no evidence. Fixed by the last line of the report (399 present formes, 237 carried, 318 present). Needs the confirming round, all three seats.
- Declined, claude: Special Order is a cited exception, not code (report decision 2). Declined, claude: the test does not assert "three" Megas.
- Declined, gemini: the test reads abilities from `Dex.forGen(9)`; the Champions mod has no species table.

Left, in order:
1. Round 2. The diff since round 1 is the report only; evidence file `.cache/council-086.diff`.
2. Add the audit table and declined problems to the report.
3. Replace this section with `## Answer` (draft below), run the Timing close (slug all-generations, ticket 086), commit, push, open a PR against `wayfinder/all-generations-master`, link it, return DONE.

Answer draft: Champions ability presence reads the mod's dex (seven abilities become present). Special Order has the cited entry `ability:special-order:champions:present`. All 318 abilities read present, and `champions.granularity` gains `presence.abilities`. Excluded: a carrier-derived code rule.

Surfaced: "Decide whether Champions reads abilities no present forme has" (grilling); "Read the BDSP mod's ability marks in presence" (task; nine `Past` marks unread, e.g. As One reads present).

Read first: the report, `scripts/presence/sources.ts`.
