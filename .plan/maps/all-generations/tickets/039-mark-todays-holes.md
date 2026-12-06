---
type: task
blocked_by: [013-assemble-the-spec, 020-view-missing-fields, 026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Mark the missing values in today's data

## Question

Write a `no-source` marker wherever an `exceptions/absent-fields.json` entry now leaves a field out: forme `baseExperience`, `evYield`, `height` and `weight`, item `name` and `introducedIn`, and a Pokédex `introducedIn`. Type those fields `T | Missing`, copy the markers into index rows, and move every reader in the build and the client to `isMissing()`, presence checks and filters included. Gigantamax weight, text redactions, sprite gaps and the rebuild spec's own `null`s stay as they are. Add `gaps.md` rows for the holes that have none. Read [spec.md](../spec.md) section 3.1 and 10.3, and [Settle which fields a view may be missing](./020-view-missing-fields.md).
