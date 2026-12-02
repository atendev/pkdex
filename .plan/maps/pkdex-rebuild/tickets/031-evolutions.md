---
type: task
blocked_by: [029-core-entities, 042-items]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: []
---

# Implement evolution chains

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 8, 5.5 (Alcremie merges), 19.3. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement chain records keyed by root species with flat forme-to-forme evolutions (either end may name an appearance), OR-ed methods with the closed event and condition sets, version groups and the `current` flag, the Milcery nine-Evolution rule with the sweet `heldItem` check, the @pkmn `prevo` edge cross-check, and the event-to-condition matrix check. Delete `buildEvolutionSupplement` and `cheerio`.

Done: chains build, the matrix and prevo checks run in the validator, golden records cover a branching chain and Milcery. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.
