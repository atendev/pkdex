---
type: task
blocked_by: [028-ids-and-schemas]
claimed_by:
claimed_at:
assets: []
---

# Implement species, formes, moves, abilities, items and tags

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 4, 6.2 to 6.6, 3.2 (redaction list), 19.3. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the transform steps for species, formes (kind, battle-only flag, availability, forme-change triggers, no overrides), types, natures, moves, abilities, items (2,241 with the 31-rename crosswalk and the Roseli merge, `machines` join point) and tags (source flags and curated tables, `starter` expansion, move/ability raw flags and `gimmick`). Apply the text redaction list, drop `flavorText`, `habitat`, `spriteNum`, `evolutionChain`. Delete `scripts/build/lib/itemMap.ts`, `data/item-sprites.json`, `scripts/build/tags/itemTags.ts`, `ItemTag`, `ITEM_TAGS`, `ItemFilter.tags`.

Done: every entity in this ticket's scope builds from the cache, passes its schema and the section 4/6 invariants, and golden records exist for each entity type. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.
