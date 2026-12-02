---
type: task
blocked_by: [029-core-entities, 041-moves-and-abilities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: []
---

# Implement learnsets and machines

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 7, 13.3 (grouping), 19.2 G1. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the learn record model per version group (27 groups, PokeAPI methods, `machine` attribute from the `machines` table), owned and borrowed learnsets through `revertsTo`/`changesFrom` with marked borrowed copies, egg and event handling, the mega-row rule, the report-only @pkmn Gen 9 cross-check with its allowlist, and `machines.json`. Remove the old `E`/`R`/`D` decode bug along with the old learnset code.

Done: learnsets build per forme, the machine join and mega-row checks are errors in the validator, the cross-check reports, golden records include a TM learn and a mega. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.
