---
type: task
blocked_by: [9]
claimed_by: wfm-deepening-master-1798100375
---

# Settle move values in the resolver

## Question

Settle every move field that has a rival source: the XD, Z-A, Legends: Arceus and Champions values, the `@pkmn` effect fields and the `UNSOURCED_MOVE_*` lists. Settle type and category first and pass them to the Arceus readers. The raw Champions mod `pp` keeps feeding today's comparisons. The disagreements between the two Arceus pages, which `moves-history` reports today, come from the resolver with the same key and finding. `buildMoveHistory` keeps redaction, `styles`, the Z-A timings and the variants. Derive move `granularity` from the winning layers, the XD Shadow moves included, and delete the hand lists and `onOwnValue` for settled fields.

Done when:

- `buildMoveHistory` chooses between sources for no field, and Z-A type and power are read in one place.
- Tests cover the order on XD, Z-A, Legends: Arceus (fill, and `no-source` with no fill) and Champions PP, and an optional field its winning source lacks (`none-in-this-game`).
- The same before and after build comparison as the first ticket, with the Arceus veto and style findings unchanged.
- Typecheck, `bun test tests` and `docs:check` pass.

## Handoff

Branch `t3/settle-move-values-resolver`, latest `wip:` commit (base `5306bf7`). `bun install` done. No audit round run yet.

Done: new `scripts/history/settleMoves.ts` (`settleMoves`, called by `resolveHistory`); writer `moveOverlays.ts` only compares, keeps styles, timings, variants; vetoes go `arceusVetoes` bag key; Arceus page conflicts are in resolver `comparisons`; move hand lists gone; tests use `buildMoves` in `tests/history/fixture.ts`; typecheck clean, `bun test tests/history` 594 pass.

Left, in order:
1. Full `bun test tests` 1768 pass, fingerprint current, `api-report` no diff. `bun run compile` FAILS in `generate` (so `docs:check` fails on missing `dist`): find out why, and whether `5306bf7` fails too (it may need built `data/`).
2. Before/after `bun run build --offline --cache <copy of a filled cache> --out <dir>` against `5306bf7`: `data/`, manifests (`granularity`) and report findings must match, Arceus veto and style findings included. Filled cache: `/tmp/claude-1000/-home-aten-projects-pkdex/8e9da3ca-02ea-4e09-b4b4-8a9fff2211ca/scratchpad/cache` (copy it). Check the `scripts/checks/history.ts` skip of the `history` output: it was added because the fixture build failed on a move marker in that bag value; find out why forme markers never tripped it.
3. Ticket "Done when": add a test for `none-in-this-game` from a winning source if missing (Z-A variable power test covers it). Check `tests/history/compare.test.ts` covers nothing stale. Grep for "onArceusVeto", `XD_MOVE_FIELDS` comments, and the `onOwnValue` doc.
4. `deslop` (base `wayfinder/deepening-master`), council audit, decision report `assets/010-settle-move-values-in-resolver-report.md`, timing close, `## Answer`, delete this section, push, PR against `wayfinder/deepening-master`, `[skip ci]`.

Read first: `scripts/history/settleMoves.ts`, `git diff 5306bf7 --stat`.
