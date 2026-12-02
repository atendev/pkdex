---
type: grilling
blocked_by: []
assets: []
---

# Prevo egg move resolution

## Question

Who resolves prevo egg moves, and where? [Learnset model](./007-learnset-model.md) says it is "a query-time option over the evolution chain, which the evolution model ticket owns". [Evolution model](./008-evolution-model.md) and [Client API contract](./014-client-api-contract.md) never define it, so `learnsets.get` has no such parameter. See `spec.md` section 14.6, reconciliation item G1.

Candidates: an option on `learnsets.get`, a separate client call, or leaving it to callers through `evolution.evolvesFrom`. Decide one, and say what it needs from the data tree and indexes.
