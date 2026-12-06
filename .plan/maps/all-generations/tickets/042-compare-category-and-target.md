---
type: task
blocked_by: [023-version-group-sources]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Compare move category and target by version group

## Question

Finish the comparison step of [Build the version group source layer](./023-version-group-sources.md): add `movedamageclass` and `movetarget` to `MOVE_VALUES_SELECTION`, compare move category and target (with a cited PokeAPI to `@pkmn` target map), refetch and retrim the fixtures without keeping the `meta` and `spriteTree` rewrites, and verify the Bide and Curse citations in `tables/simulator-devices.json`. Read [spec.md](../spec.md) section 2.2 and 12.2.

## Handoff

Branch `t3/compare-move-category-target-auto`, code at `e825495`.

Done: `movedamageclass` and `movetarget` selected; category and target compared at scarlet-violet only (PokeAPI keeps no history, same as priority); cited map `tables/pokeapi-move-targets.json` with `covers` for values PokeAPI cannot tell apart, read by `scripts/history/targets.ts` (unmapped and stale checks); 7 target conflicts excused, category had 0; fixtures refetched, only `moveValues.json.gz` changed in content; Bide (normal, no type change row) and Curse (ghost, `unknown` before black-white) citations match the fixtures, table unchanged. Offline build, typecheck, 668 tests pass. `.cache/sources` is filled.

Left: finish triage, further audit rounds, decision report (`assets/042-compare-category-and-target-report.md`), timing close, Answer, push, PR against `wayfinder/all-generations-master`.

Council round 1 of 5: gpt APPROVE 10, no problems. claude DISAPPROVE 6:
1. blocking: Bide/Curse check not shown in diff. Rebut with `moveValues`/`moveChanges` fixture rows.
2. blocking: fixture refetch is binary, claim unverifiable. Rebut with `git show --stat e825495`.
3. minor: `covers` reads PokeAPI as the held `@pkmn` value, so those cannot conflict; map built from counts. Decide.
4. minor: `reference` no longer wrapped in `defined()`. Likely false: both spread sources already return `defined()`.
gemini DISAPPROVE 7:
5. blocking: `covers` `allySide` under `user-and-allies` contradicts `users-field` = `allySide` and bypasses the exceptions file for magnetic-flux and gear-up. Likely fix: narrow `covers`, add conflicts (see also 3).
6. minor: category test uses `counter`, physical in every era; use a move whose category changed in Gen 4.
7. minor: the 7 new exception reasons cite only the two disagreeing sources; add a check or say `@pkmn` alone.

Read first: `scripts/history/targets.ts`, `scripts/history/compare.ts` (move loop), `tables/pokeapi-move-targets.json`.
