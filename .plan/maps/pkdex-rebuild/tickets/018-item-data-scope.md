---
type: grilling
blocked_by: [006-id-scheme, 010-sprite-model]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:27:01Z
assets: [018-item-data-scope-grilling.md, 018-item-data-scope-scripts/, 018-item-data-scope-report.md]
---

# Item data scope

## Question

Where does item data come from, and what does an item record hold? `itemMap.ts` is a frozen pokesprite copy with no Gen 9 items, and its categories are wrong: mega stones are tagged "evolution" and evolution stones "hold". Should pkdex derive items from PokeAPI (and @pkmn for battle effects), curate them, or drop item sprites?

The Evolution model needs every item an evolution condition references, including Peat Block, Linking Cord, Gimmighoul Coin and the Alcremie sweets, and today's `items.json` has none of them. Item IDs follow the Canonical ID scheme. Whether item sprites stay depends on the Sprite model.

Decide the item source per field, the category scheme, coverage (every item, or only items other records reference), and how item sprites are handled.

## Answer

Decided in auto mode. The main thread wrote two grilling rounds and a Sonnet grilling subagent answered them. Facts were measured on @pkmn/dex 0.10.11 Gen 9 and one PokeAPI GraphQL dump of the item table. The facts, questions and answers are in the [grilling log](../assets/018-item-data-scope-grilling.md), the census script is in [018-item-data-scope-scripts/](../assets/018-item-data-scope-scripts/), and the reasoning is in the [decision report](../assets/018-item-data-scope-report.md).

**Coverage.** Every PokeAPI item row and every non-CAP @pkmn item gets a record: 580 @pkmn items plus 1,661 PokeAPI-only items, 2,241 today. PokeAPI's 2,223 rows split into 531 exact matches (Roseli Berry has two rows), 31 crosswalk rows and 1,661 PokeAPI-only rows. Every item reference then resolves by construction. Distribution shape and Client API contract estimated about 2,100 items. 2,241 is 7% over that and stays far inside the 100 MB tree and 1 MB file limits, and the 2,241-entry index is still one small file. PokeAPI's `unused`, `dynamax-crystals` and `data-cards` rows ship too, labelled by their category. No curation list exists.

**IDs.** The Canonical ID scheme applies unchanged. @pkmn items take the @pkmn-name slug and PokeAPI-only items their PokeAPI name. The crosswalk gets 32 item rows. 31 map a renamed row: the 29 `<name>--held` Z-crystal rows, `stick` → `leek` and `pretty-wing` → `pretty-feather`. One merges PokeAPI's duplicate `roseli-berry` row (id 2279, keyed by PokeAPI id) into `roseli-berry`. Each crosswalk row must resolve to both an @pkmn item and a PokeAPI row.

**@pkmn-only items.** 19 @pkmn items have no PokeAPI row, all `Past`: 6 Z-crystals, Gen 2 `mail`, 10 Gen 2 berries and the two Gen 2 bows. A checked-in table keyed by @pkmn item ID lists them, with a category (an existing PokeAPI category) and a cited reason per row. It is also the duplicate guard, checked both ways. An @pkmn item with no exact or crosswalk match and no table row fails the build, so an item PokeAPI names differently can't ship twice. A table row whose item now has a match also fails, so the list can't go stale.

**Category.** `category` is PokeAPI's item category slug and `pocket` its pocket, verbatim. Both are closed sets generated from the PokeAPI snapshot, so a new PokeAPI value fails the build until the schema adds it. `pocket` is a derived copy: the validator checks it against the category-to-pocket mapping generated from the snapshot, which is not checked in. That check guards the transform step, not the source. This fixes both named bugs: all 92 mega stones are in `mega-stones`, and the evolution stones, Peat Block, Linking Cord, the sweets and the teacups are in `evolution`. PokeAPI's own misfilings (Auspicious Armor and Leader's Crest in `picnic`, Gimmighoul Coin in `tm-materials`) ship as PokeAPI has them and are reported upstream. No override table exists, because evolution conditions reference items by ID, not by category.

**Fields.**

| Field | Source |
|---|---|
| `id`, `sourceIds` | Canonical ID scheme. The 19 @pkmn-only items have no PokeAPI source ID. |
| `name` | @pkmn name, else PokeAPI English name. English only. Hopo Berry has neither and takes one exceptions entry. |
| `introducedIn` | @pkmn `gen`, else the lowest generation in the PokeAPI row's game indices. Oak's Parcel and Hopo Berry have neither and take exceptions entries. |
| `category`, `pocket` | PokeAPI, as above |
| `availability` | @pkmn Gen 9 `isNonstandard` |
| `effect`, `shortEffect` | @pkmn `desc` and `shortDesc` (Field inventory), else PokeAPI's English `effect` and `short_effect`. PokeAPI's effect entries are PokeAPI's own prose, not game text, and ship under the BSD-3 credit that Data licensing put in NOTICE. |
| `fling` | `{power, status?, volatileStatus?}` from @pkmn `fling` |
| `naturalGift` | `{power, type}` from @pkmn `naturalGift` |
| `type` | the type a plate, memory, drive or type Z-crystal sets (@pkmn `onPlate`, `onMemory`, `onDrive`, `zMoveType`) |
| `users` | forme IDs from @pkmn `itemUser` (Light Ball, Thick Club, the signature orbs) |
| `attributes` | PokeAPI's raw attribute names (holdable, consumable and the rest) |

**Conditional fields.** The schema doc lists each one with its predicate, and one validator rule per field checks it. None of these needs exceptions entries.
- `availability`: present exactly when @pkmn has the item, so absent on the 1,661 PokeAPI-only items. It means battle availability in Gen 9 per @pkmn. Absent means "not classified by @pkmn", never `standard`, and the Client API must not default it.
- `effect` and `shortEffect`: absent only when the item has no @pkmn entry and its PokeAPI row has no English effect text (1,076 rows today: Dynamax Crystals, machines, TM materials, picnic and candy items). An @pkmn item without them fails the build.
- `fling`, `naturalGift`, `type` and `users`: present only when @pkmn gives a value, like move `power`. PokeAPI-only items never have them, and PokeAPI's own fling power is not used.
- `attributes`: absent when PokeAPI lists none (1,975 rows), never an empty array.

**Machines.** TM, HM and TR items are ordinary records in category `all-machines`. The move a machine teaches lives only in `machines.json`, because one TM number teaches different moves in different version groups. The validator fails on an `all-machines` item missing from `machines.json`.

**Sprites.** The Sprite model applies as decided. An item has one `default` stem from its PokeAPI row at the pinned sprite commit. An item with no sprite (the 19 @pkmn-only items, or a PokeAPI key that is null or missing from the tree) goes on the sprite gap list with a reason and does not fail the build, the same pattern as formes. All 2,223 PokeAPI rows have a non-null key today.

**Reference checks.** The referential-integrity pass covers every item reference: trigger `items`, `heldItems`, evolution `heldItem`, `useItem` and `itemCount`, `babyTriggerItem`, `machines.json`, move `zCrystal` and event `ball`. It also checks the item's own `users` (forme IDs) and `type` (type ID), and `category` and `pocket` against their closed sets. With full coverage, a miss means a pipeline bug.

**Assumptions for the open tickets.**
- Tag sources owns item tags. It may derive them from `category`, `attributes` or @pkmn fields. Today's `itemTags.ts` and its 25 unused tags are its call.
- Copyrighted content decides whether item flavor text ships. If it does, items take PokeAPI item flavor text per version group in the shape species use (2,221 rows have English text). If not, no item has it.
- The effect source is settled here and in Field inventory. Some @pkmn `desc` lines repeat game text (Master Ball). If Copyrighted content rules that such lines can't ship, that ruling removes lines from the output. It doesn't change which source the field reads.

**Excluded.**
- `num` (`sourceIds` covers lookups, and PokeAPI-only items have none), PokeAPI prices (24 rows of per-game shop data), PokeAPI fling power and fling effect, and @pkmn handler keys and raw boolean flags (category covers berry, ball, gem and mega stone).
- Reverse links on the item (`megaEvolves`, `heldBy`). Trigger `items` and forme `heldItems` hold the one stored direction, and the Client API may index the reverse.
- A pkdex-owned category enum, a category override table, and today's 10-value enum.
- `scripts/build/lib/itemMap.ts`, `data/item-sprites.json` and the pokesprite and pokepaste URLs. They are deleted when the spec is implemented.
- Referenced-only coverage, which would drop Potion, Rare Candy and Escape Rope.

Timing: wall 10m, active 10m, user 0s, wait 0s, blocked 0s | grill 6m, implement 35s, audit 2m (3 rounds) | tools 61 (13 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 144k | cost $2.97 opus-5-5 + $0.02 haiku-5-5 + $0.17 sonnet-5-5
