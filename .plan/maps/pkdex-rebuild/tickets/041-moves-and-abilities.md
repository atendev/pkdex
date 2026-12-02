---
type: task
blocked_by: [028-ids-and-schemas]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T08:00:00Z
assets: []
---

# Implement moves and abilities

## Question

Implement the settled rebuild spec for this slice, split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md sections 6.4, 6.6 (move and ability flags, `gimmick`), 3.2 (redaction list), 4.6. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the transform steps for moves and abilities with the field set of Field inventory per entity, including the move data gap fixes, raw @pkmn `flags`, and move `gimmick`. Apply the text redaction list to their prose. Do not touch species, formes, items or tags.

Done: moves and abilities build from the cache, pass their schemas and the section 6.4 invariants, and golden records exist for each. Keep the repo's tests and type check green (`tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`).
