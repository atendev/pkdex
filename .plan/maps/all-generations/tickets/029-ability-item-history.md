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
