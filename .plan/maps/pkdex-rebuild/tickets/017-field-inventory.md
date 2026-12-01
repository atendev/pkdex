---
type: grilling
blocked_by: [006-id-scheme]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:11:48Z
assets: []
---

# Field inventory per entity

## Question

For each entity in the domain model (Species, Forme, Appearance, and the related records), which fields are kept, dropped or derived, and where does each one come from? Known cases: `maxMove`, `babyTriggerItem`, EV yield, egg data. Also settle:
- the fields a Trigger carries (item, ability, move or condition)
- which entity carries the Availability field
- whether a forme may override a species field, and which ones

Evidence: [004 report](../assets/004-domain-model-report.md), [ADR 0001](../../../../docs/adr/0001-species-and-forme-split.md), [CONTEXT.md](../../../../CONTEXT.md).
