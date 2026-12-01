---
type: grilling
blocked_by: [009-tag-sources, 018-item-data-scope]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:39:15Z
assets: []
---

# Item tags

## Question

Do items carry tags, and if so which ones and from what source? [Tag sources](./009-tag-sources.md) gave item tags to Item data scope, and [Item data scope](./018-item-data-scope.md) gave them back to Tag sources, so neither decided. Today's `itemTags.ts` declares tags of which 25 never appear, and its load isn't awaited (F-07).

Apply the Tag sources policy (a source flag or a curated table, never a heuristic). Decide whether item tags ship at all or whether PokeAPI `category`, `pocket` and `attributes` plus @pkmn fields already cover what clients filter by. If tags ship, list them with a source each, and say whether they appear in the items index.
