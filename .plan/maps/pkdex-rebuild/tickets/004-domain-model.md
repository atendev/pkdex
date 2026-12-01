---
type: grilling
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796130306
claimed_at: 2026-12-01T13:05:34Z
assets: []
---

# Domain model and vocabulary

## Question

What are the core entities and how do they relate? Specifically:
- species vs forme vs "pokemon"
- which formes get their own entry: regional, mega, gmax, battle-only, cosmetic, totem, Z-A megas, LGPE starters
- what a forme inherits from its base species and what it overrides
- how a Gen 9 snapshot record leaves room for per-gen values later

Record the settled terms in `CONTEXT.md`.

Evidence: [03-data-accuracy.md](../assets/review/03-data-accuracy.md) (444 formes with placeholder values, 49 Z-A megas copying base data), [01-ingestion-core.md](../assets/review/01-ingestion-core.md).
