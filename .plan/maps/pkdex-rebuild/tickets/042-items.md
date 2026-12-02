---
type: task
blocked_by: [028-ids-and-schemas]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T08:00:00Z
assets: []
---

# Implement items

## Question

Implement the settled rebuild spec for this slice, split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md sections 6.5, 6.6 (items), 3.2 (redaction list), 13.2 (item sprites note only). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the item transform step: all 2,241 items (every PokeAPI row and every @pkmn item) with the 31-rename crosswalk and the Roseli Berry merge, PokeAPI `category`/`pocket`/`attributes`, @pkmn `name`, `effect`, fling, natural gift, type, users and `availability`, and the `machines` join point (the move comes only from `machines.json`, owned by 030). Apply the redaction list. Delete `scripts/build/lib/itemMap.ts`, `data/item-sprites.json`, `scripts/build/tags/itemTags.ts`, `ItemTag`, `ITEM_TAGS` and `ItemFilter.tags`. Items get no `tags` field.

Done: items build from the cache, pass the schema and the section 6.5 invariants, and golden records exist. Keep the repo's tests and type check green (`tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`).
