---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build ability and item history

## Question

Ship overlays for ability `effect`, `shortEffect` and `flags`, and item `effect`, `shortEffect`, `fling`, `naturalGift` and the new `price`, with the snapshot `naturalGift` as a `did-not-exist` marker, the `no-source` and `none-in-this-game` markers, ability numbers from PokeAPI and text redaction across overlays. Read [spec.md](../spec.md) section 3.1, 4, 10 and 12.2.

## Handoff

Branch `t3/build-ability-item-history-1`, code at `ae1d861` (second thread). No audit run yet (next is round 1).

Done: ability `num` and overlays (`976f67e`); item overlays, `price` query, fixture, field, schema, `none-in-this-game` check fix (`ae1d861`). `tsc` and `bun run build:fixtures` pass.

Left, in order:
1. `bun test tests`: 5 fail of 956. `abilities > golden records` (`tests/transform/moves-abilities.test.ts` compares the snapshot build to a golden that now has stench `history`; strip history there). API report and docs/schema stale (`bun run api-report`, `bun run docs:schema`). Two `real build >` tests (prevo egg move, sprite URL undefined): cause unchecked; check whether they fail on `582b229`.
2. `bun run release fingerprint --check` (changelog bullet).
3. Gap rows in `assets/gaps.md`: gen 8 items `@pkmn` lacks; three `itemprice` rows with null `sell_price` (tm01 ORAS and SwSh, beast-ball USUM) skipped because `price.sell` is required.
4. `tests/golden/history-facts.json` and unit tests for `itemOverlays.ts` (spec Appendix A rows 55, 90, 96). Golden check now strips item `history`.
5. Check `src/` readers of `naturalGift`/`fling`/`effect` handle `Missing`; check whether item granularity needs recording (notes).
6. Council audit, decision report, Timing close.

Choices to put in the report: `no-source` (not `none-in-this-game`) where `@pkmn` lacks the gen entry; `fling`/`naturalGift` left alone in groups with no move roster; `naturalGift` stays optional in the type so `none-in-this-game` is legal.

Read first: [notes](../assets/029-ability-item-history-notes.md), `scripts/history/itemOverlays.ts`, `entityGate.ts`. `git checkout src/generated/encounters.ts` and move `data/` out after tests.

## Handoff

Branch `t3/build-ability-item-history-2`, code at `d21655f` (third thread), pushed.

Done: everything in the earlier handoff's list (goldens, API report, schema docs, fingerprint, changelog, gap rows, facts, overlay tests, `src/` readers: none, granularity: no consumer). At `70bf3a8`: `tsc` clean, 957 tests pass, fingerprint current. After the `d21655f` fix only `tsc` and `tests/history/itemOverlays.test.ts` (11 pass) ran. The two `real build >` tests fail only when fixture `data/` is present (they need a full build).

Left, in order:
1. Full `bun test tests`.
2. Council round 2 (full three seats). Round 1: claude DISAPPROVE 6, gpt DISAPPROVE 7 (fixed in `d21655f`), gemini cancelled at handoff with no verdict. Claude's two blocking problems are rebutted in the report, not yet re-checked by that seat.
3. Finish [the decision report](../assets/029-ability-item-history-report.md), run the Timing close, write the Answer heading, delete this section.
4. Report Surfaced: "Fix the Let's Go move roster" (task; the roster lists 724 moves including Fling and Natural Gift).

Read first: the decision report. To give seats the diff: `git diff 582b229..HEAD -- scripts src tests/history tests/gate tests/transform tests/golden CHANGELOG.md` into a file, then move it out.
