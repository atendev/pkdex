# Build held item coverage: decision report

Branch `t3/held-item-coverage-auto-mode-3`, built across two handoffs. Council: round 2 APPROVE, claude 8, gemini 9, gpt 9.

## What shipped

- `tables/held-item-coverage.json`: 53 games, 24 `present`, 6 `absent`, 23 `not-in-sources`, each with source, reason and notes. Colosseum (14 rows) and XD (21 rows) carry notes that cite only PokeAPI `pokemonitem`.
- `heldItemCoverage: { status, notes? }` on every game in `games.json`, in the schema, `docs/schema/game.md` and `api/pkdex.d.ts`. `Forme.heldItems` doc rewritten.
- `scripts/build/heldItems.ts` with the build checks: 68 (one row per game), 69 (rows only for present games, every present game has rows), 70 (absent exactly when the version group's mechanics say so), one status per version group, 71 (unique forme/item/game, rarity 1 to 100, per-game sum at most 100) and 73 (dropped Pokémon rows must repeat on a kept forme of the same species). Check 72 (an item that resolves to a drop or to nothing fails the build; mapped items counted) lives in `scripts/build/species.ts`.
- A `held-items` pipeline step, a sort of `heldItems` by game order then item ID, build report counts (mapped items, carried Minior rows), goldens (Diamond and Pearl differ on Electirizer and Magmarizer), and a refreshed schema fingerprint.
- `tests/build/heldItems.test.ts` (19 tests); full suite 748 pass at handoff, typecheck clean, `release fingerprint --check` current.

## Decisions

1. **Where check 74 lives.** Question: does the expected-count check (24/6/23, 14 Colosseum, 21 XD) need a build-time check? Options: build check, or regression test. Choice: regression test, because spec Appendix A row 74 names its kind "golden/regression". The build already enforces checks 68 to 70. Made by the main thread. The claude seat raised it as blocking in round 1; it was rebutted with the spec's kind, and the seat approved in round 2.
2. **Row count 5,451 against 5,424.** Question: why does the shipped dataset hold 5,451 held item rows when the earlier figure was 5,424? Answer: 27 extra rows come from Arceus and Silvally type formes copying their parent's rows. Existing behaviour; no check fails. The spec's source fact is 5,448 PokeAPI rows. Made by the main thread, reported only.
3. **Branch.** The first handoff branch was held by an old worktree, so the work continued on a new branch cut from its last commit. Master has moved on since the branch was cut; the master merges.
4. **Schema fingerprint.** `fingerprint --check` failed, so the fingerprint was regenerated; it needed no real build, and the only diff is the new `heldItemCoverage` field. `generate` was not run.
5. **CONTEXT.md and gaps.** The Wild held item and Held item coverage terms already exist; gap row 62 already exists. No new rows.

## Audit

- Round 1: gpt 9 approve, no problems; gemini 8 approve, three minors; claude 7 disapprove, one blocking and two minors.
- Fixes: copy the shared games fixture before sorting (raised by claude and gemini); remove a vacuous platinum-versus-diamond assertion and assert the exact six Diamond-only and six Pearl-only rows instead (claude and gemini).
- Rebutted: check 74 has no build-time form (spec kind is golden/regression).
- Declined (minor, one seat, one line): a test for a crosswalk-dropped item. Dropped and unresolved items share one error branch at `scripts/build/species.ts:268-275`, and the unresolved case is tested.
- Round 2: claude 8, gemini 9, gpt 9, all approve with no problems.

## Left for others

- The final gap report drops the two older wild held items gap rows that row 62 supersedes.
