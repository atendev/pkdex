---
type: grilling
blocked_by: [001-descriptions-sources]
claimed_by:
claimed_at:
---

# How descriptions ship

## Question

One description per entity or one per version group, under which field, and what happens to the Master Ball redaction and the other effect prose?

From research: Shipping the Master Ball text breaks `tests/gate/pipeline.test.ts`. 11 `@pkmn` item strings already ship as exact copies of game text.

## Done when

- [ ] Field shape and game coverage chosen
- [ ] Redaction rule and risk note settled, replacing ADR 0007's scope
