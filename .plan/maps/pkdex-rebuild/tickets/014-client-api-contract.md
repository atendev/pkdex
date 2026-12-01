---
type: grilling
blocked_by: [006-id-scheme, 013-distribution-shape]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:11:48Z
assets: []
---

# Client API contract

## Question

What does the runtime client promise?
- sync vs async (lazy loading)
- unknown-ID behavior (throw vs undefined)
- filter semantics (OR within an array, AND across fields, negation, case)
- ID typing (today the branded IDs collapse to `never`)
- immutability of returned objects
- supported runtimes, and a truthful `engines` value

Evidence: [04-packaging-api.md](../assets/review/04-packaging-api.md), [05-tests-docs.md](../assets/review/05-tests-docs.md).
