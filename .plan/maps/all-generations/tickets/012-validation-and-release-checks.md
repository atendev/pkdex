---
type: grilling
blocked_by: [010-storage-and-schema-version, 008-evolution-history, 009-wild-held-items]
claimed_by:
assets: []
---

# Decide validation and release checks for history

## Question

Which build checks, golden records, shrink rules, bump-detector rules and generated docs cover historical data? The release tooling has known blind spots listed in [research-blast-radius.md](../assets/research-blast-radius.md).

Inputs from batch 3: [Decide how evolutions work per game](./008-evolution-history.md) adds regression cases, and [Decide how wild held items ship](./009-wild-held-items.md) adds six build checks. Both are listed in those answers.
