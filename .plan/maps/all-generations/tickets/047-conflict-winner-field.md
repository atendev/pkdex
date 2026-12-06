---
type: task
blocked_by: [045-conflicts-against-checks]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/045-conflicts-against-checks-report.md]
---

# Let a conflict entry name PokeAPI as the winner

## Question

Build what [Settle the history conflicts where a check contradicts the winner](./045-conflicts-against-checks.md) decided. Add the `winner: "pokeapi"` field to `exceptions/history-conflicts.json` entries and its gates: the reason prefix `PokeAPI wins with <value>; @pkmn gives <value>.`, a `pret/<repo> <sha>` or `PKHeX <sha>` citation, and a stale failure once PokeAPI and `@pkmn` agree at the reference group. In the resolver, swap the base for the keyed entity and field across the generation before the PokeAPI difference, with mods last. Flip the three entries (Nature Power accuracy in Generation 3, Toedscool and Toedscruel egg groups in Generation 9) and amend spec 2.2. Tests cover a valid override, a missing citation, a bad prefix, a stale override, Nature Power `always` in Ruby-Sapphire and Emerald, and Toedscool Grass in The Teal Mask and The Indigo Disk.

## Handoff

Branch `t3/conflict-entry-winner-auto-mode`. Tag `wfm-all-generations-047-1796511338` (continue with a new tag suffix from the master). Council rounds used: 1 (full, three seats).

Done (all in the wip commit): `winner` field parsed in `scripts/pipeline/exceptions.ts` (history-conflicts only); gates `history:conflict-prefix`, `-citation`, new `-reference` (`checkOverrideKeys`) and `pokeapiOverrides` in `scripts/history/conflicts.ts`; `override` layer in `resolve.ts`; deferred swap in `compare.ts` (`HistoryInput.overrides`); wiring in `steps.ts`; three entries flipped in `exceptions/history-conflicts.json`; spec 2.2 amended; tests in `tests/history/{sources,compare,resolve}.test.ts`. `bun test tests` 739 pass before the last two tests, `tests/history` 51 pass, tsc clean. `bun install --frozen-lockfile` was needed in the worktree.

Round 1 verdicts: claude APPROVE 8, gemini APPROVE 8, gpt APPROVE 9. Problems: claude minor 1 (Teal Mask/Indigo Disk grass rests on an inference, and `personal_za` is cited without a file) declined, since ticket 045 row 18 labels it an inference. Claude minor 2 (no non-reference stale test) fixed: compare.test.ts. Claude minor 3 (stale fixture unclear) fixed with a comment. Gemini minor (non-reference key excused through a mod comparison) fixed with `checkOverrideKeys`, added after round 1, so gemini and claude need to re-check that hunk.

Left, in order: 1. Run council round 2 on the hunks since round 1 (`checkOverrideKeys`, steps.ts line, tests). 2. Write `assets/047-conflict-winner-field-report.md`, with no unslop. 3. Run the timing close, then record the resolution in the ticket (delete this section), commit with `[skip ci]`. 4. Push, open a PR against `wayfinder/all-generations-master`. Decisions line for the master, plus no surfaced tickets so far.

Read first: `scripts/history/conflicts.ts`, `scripts/history/compare.ts` (swaps near the end of `resolveHistory`), `tests/history/compare.test.ts` (last describe).
