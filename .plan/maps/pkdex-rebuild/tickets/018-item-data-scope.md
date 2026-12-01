---
type: grilling
blocked_by: [006-id-scheme, 010-sprite-model]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:27:01Z
assets: []
---

# Item data scope

## Question

Where does item data come from, and what does an item record hold? `itemMap.ts` is a frozen pokesprite copy with no Gen 9 items, and its categories are wrong: mega stones are tagged "evolution" and evolution stones "hold". Should pkdex derive items from PokeAPI (and @pkmn for battle effects), curate them, or drop item sprites?

The Evolution model needs every item an evolution condition references, including Peat Block, Linking Cord, Gimmighoul Coin and the Alcremie sweets, and today's `items.json` has none of them. Item IDs follow the Canonical ID scheme. Whether item sprites stay depends on the Sprite model.

Decide the item source per field, the category scheme, coverage (every item, or only items other records reference), and how item sprites are handled.
