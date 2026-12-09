---
type: task
blocked_by: [087-champions-battle-forme-absence, 088-champions-unheld-abilities]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/088-champions-unheld-abilities-report.md, ../assets/090-champions-uncarried-abilities-unknown-report.md]
---

# Read Champions abilities no present forme carries as unknown

## Question

Build what [Decide whether Champions reads abilities no present forme has](./088-champions-unheld-abilities.md) decided: a `partial` champions abilities cell, so abilities outside its scope read `unknown`, with the `gaps.md` row 82 change its Answer describes.

## Answer

Built. The champions abilities cell in `tables/presence-coverage.json` is `partial`. Its scope follows the group's forme roster: an ability is in scope when a present or unobtainable forme of the roster carries it (read from the Champions mod dex), or when its Champions mod ability row sets a non-null `isNonstandard` (`createScope` in `scripts/presence/sources.ts`; `inScope` now takes the group's roster as a fourth argument, passed by `rosters.ts`, `build.ts` and `checks/presence.ts`). The seven abilities the mod adds and Special Order (a cited `presence-unknown.json` entry, applied before the scope test) read `present`; the other 90 read `unknown`. A Past row in the mod makes an uncarried ability `absent`. Other groups are unchanged.

`gaps.md` row 82 now says the 90 abilities ship `unknown` through a `partial` cell, with the three sources checked on 2026-12-09. CONTEXT.md, the `PresenceCoverage` TSDoc, `api/pkdex.d.ts` and `docs/schema/version-group.md` describe the scope. Tests: the "Champions abilities scope" block in `tests/presence/rosters.test.ts` (reads the real exceptions file and the mod dex) and `tests/build/presenceCoverage.test.ts`. Council approved in round 3 (claude 9, gemini 9, gpt 10). Details: [report](../assets/090-champions-uncarried-abilities-unknown-report.md).

Timing: wall 11m, active 9m, user 0s, wait 1m, blocked 0s | implement 7m, audit 2m (1 round) | tools 70 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 156k | cost $1.95 sonnet-5-5 + $0.01 haiku-5-5
