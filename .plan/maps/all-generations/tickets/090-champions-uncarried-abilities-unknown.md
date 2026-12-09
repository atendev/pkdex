---
type: task
blocked_by: [087-champions-battle-forme-absence, 088-champions-unheld-abilities]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/088-champions-unheld-abilities-report.md]
---

# Read Champions abilities no present forme carries as unknown

## Question

Build what [Decide whether Champions reads abilities no present forme has](./088-champions-unheld-abilities.md) decided: a `partial` champions abilities cell, so abilities outside its scope read `unknown`, with the `gaps.md` row 82 change its Answer describes.

## Handoff

Branch `t3/champions-uncarried-abilities-unknown`. Work committed as `wip:` (SHA in `git log -1`). Context limit hit at audit round 1.

Done: `createScope({formes, abilityRows?})` in `scripts/presence/sources.ts` takes the group roster as a 4th arg (`inScope(group, kind, entity, roster)` in `rosters.ts`, `checks/presence.ts`, `build.ts`). Champions abilities cell is `partial` in `tables/presence-coverage.json`. Tests in `tests/presence/rosters.test.ts` (describe "the Champions abilities scope": 90 unknown, seven new + Special Order present, Past row reads absent, scope needs roster) and `tests/build/presenceCoverage.test.ts`. CONTEXT.md, `src/records.ts` TSDoc, regenerated `api/pkdex.d.ts` and `docs/schema/version-group.md`, `gaps.md` row 82 (dated 2026-12-09, three sources). Checks green: typecheck, `bun test` 1177 pass, docs:check, fingerprint --check.

Council round 1 (full, auto): gpt APPROVE 9 none; claude DISAPPROVE 6; gemini seat (thread "council gemini 090 r1") was still running at handoff: check it with task_status, else count it unanswered and re-run it in round 2.
- claude blocking: schema docs sentence missing. Rebut: it is in `docs/schema/version-group.md` abilities row (diff file omitted it), from the `src/records.ts` TSDoc.
- claude minor: test's `carriedBy` uses the Gen 9 dex, scope uses the champions mod dex. Fix: build `carriedBy` from `Dex.mod` or drop it, or decline.

Left: triage, round 2 (rounds used: 1), then step 5 report to `.plan/maps/all-generations/assets/090-champions-uncarried-abilities-unknown-report.md`, push branch, PR vs `wayfinder/all-generations-master`, run Timing close, record resolution in ticket (delete this section), return DONE.

Read first: `scripts/presence/sources.ts` (createScope), the Champions describe block at the end of `tests/presence/rosters.test.ts`.

Gemini round 1 reply (arrived after the section above): DISAPPROVE 7.
- blocking: no golden test against real `exceptions/presence-unknown.json` and the built dataset; the new tests use a synthetic Gen 9 fixture with an inline Special Order entry and four hardcoded excluded ids. Fix: read the real exceptions file in the roster test, and derive the four excluded ids from the pkdex ability records rather than hardcoding (or run the real build count if cached data exists).
- minor: same `carriedBy` Gen 9 dex point as claude.
- minor: `src/records.ts:1018` TSDoc omits the "only champions abilities do so" rule and the non-null `isNonstandard` branch. Cheap fix: extend the TSDoc, then rerun `bun run api-report` and `bun run docs:schema`.
Round 1 verdicts: claude 6, gemini 7, gpt 9. Rounds used: 1.
