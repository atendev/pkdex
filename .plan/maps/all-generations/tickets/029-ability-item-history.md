---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core]
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/029-ability-item-history-report.md]
---

# Build ability and item history

## Question

Ship overlays for ability `effect`, `shortEffect` and `flags`, and item `effect`, `shortEffect`, `fling`, `naturalGift` and the new `price`, with the snapshot `naturalGift` as a `did-not-exist` marker, the `no-source` and `none-in-this-game` markers, ability numbers from PokeAPI and text redaction across overlays. Read [spec.md](../spec.md) section 3.1, 4, 10 and 12.2.

## Answer

Built. Abilities carry per-game `effect`, `shortEffect` and `flags`, and take `num` from PokeAPI. Items carry per-game `effect`, `shortEffect`, `fling`, `naturalGift` and `price` (PokeAPI `itemprice`, snapshot from Scarlet/Violet). Redaction applies to every overlay.

- `fling` and `naturalGift` follow the move roster. A group with no move roster, or one that does not know the move, leaves the field alone.
- A Gen 9 item `@pkmn` holds only as `Future` keeps the snapshot `fling`.
- Spec Appendix A row 55 now reads 67 Natural Gift items in Gen 7: the 12 unobtainable berries are present.
- The Let's Go move roster lists Fling and Natural Gift, so Let's Go items hold values for them until that roster is fixed.

Council: APPROVE in round 4 (claude 8, gemini 9, gpt 8). Details in the [decision report](../assets/029-ability-item-history-report.md).

Timing: wall 48m, active 44m, user 0s, wait 3m, blocked 0s | setup 37s, implement 30m, audit 15m (4 rounds), handoff 52s | tools 328 (10 subagent) | limits 0, compactions 0, handoffs 3 | ctx peak 164k | cost $6.97 sonnet-5-5 + $0.04 haiku-5-5
