---
type: grilling
blocked_by: [005-presence-per-game, 006-missing-mechanics, 007-history-fields, 017-field-mechanic-mapping]
claimed_by: wfm-all-generations-master-1796244066
assets: []
---

# Choose the storage layout for history

## Question

Separate files or embedded fields, per entity or per version group, differences or full records, differences from the snapshot or chained, how an absent value is marked, which indexes are added, and whether `schemaVersion` changes. Budgets today: 1 MB per file, 100 MB per tree. See the size numbers in [research-blast-radius.md](../assets/research-blast-radius.md).

Inputs from batch 3: [Decide how evolutions work per game](./008-evolution-history.md) leaves one new stored field for this ticket to place. [Decide how wild held items ship](./009-wild-held-items.md) leaves the physical place of `heldItemCoverage`. [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md) allows mechanic nulls and group-wide unsourced entries to be derived from the mechanics record. [Decide how evolutions work per game](./008-evolution-history.md) and [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md) ran in parallel and added the mechanics keys `evolution`, `breeding` and `effortYield`.
