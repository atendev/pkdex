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

Branch `t3/build-ability-item-history`, from `582b229`. Context limit hit during investigation. No code changed, no audit run (next audit is round 1).

Done: investigation and design. Read [the notes](../assets/029-ability-item-history-notes.md) first; it lists the files, source facts and rules.

Left, in order:
1. Ability `num` from PokeAPI.
2. Ability overlays (`effect`, `shortEffect`, `flags`).
3. Item overlays for text, `fling`, `naturalGift` (snapshot marker) and the `none-in-this-game` check fix.
4. `itemprice` query, fixture, `price` field and overlays.
5. Record types, schema, docs, API report, gap rows, history facts, tests.
6. Council audit, decision report, Timing close.

Commit after each step.
