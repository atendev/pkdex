---
type: grilling
blocked_by: [010-storage-and-schema-version, 008-evolution-history, 009-wild-held-items]
claimed_by: wfm-all-generations-master-1796244066
assets: []
---

# Decide validation and release checks for history

## Question

Which build checks, golden records, shrink rules, bump-detector rules and generated docs cover historical data? The release tooling has known blind spots listed in [research-blast-radius.md](../assets/research-blast-radius.md).

Inputs from batch 3: [Decide how evolutions work per game](./008-evolution-history.md) adds regression cases, and [Decide how wild held items ship](./009-wild-held-items.md) adds six build checks. Both are listed in those answers.

Inputs from batch 4: [Choose the storage layout for history](./010-storage-and-schema-version.md) adds build checks and the bump to schema version 2.

Overlap from batch 4: [Choose the storage layout for history](./010-storage-and-schema-version.md) and [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md) ran in parallel. Storage defines `unsourced` as a list of field names, and a field may appear in only one of a value, `unsourced` or `unset`. The Shadow answer requires `unsourced` entries that can be key paths, such as `damageTaken.shadow` beside a `damageTaken` value. Settle the key-path form and how the canonical-form checks treat it.
