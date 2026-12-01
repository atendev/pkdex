# 018 Item data scope: grilling log

Auto-mode run. The main thread writes questions, options and a recommendation. A grilling subagent (sonnet) answers each one. The council audits the result.

## Evidence

Measured on 2026-12-01 with [census.ts](./018-item-data-scope-scripts/census.ts) against @pkmn/dex 0.10.11 (Gen 9, CAP and Custom excluded) and one PokeAPI GraphQL dump of the `item` table (query in the scripts README).

- PokeAPI has 2,223 item rows. Every row has a category (54 categories in 8 pockets) and a non-null default sprite. 2,221 have English flavor text, 2,221 an English name (Hopo Berry and Roseli Berry have none), 955 an English effect text, 248 any attribute, 672 a fling power and 24 price rows. 338 rows are machines (TM, HM, TR) and 119 are held by some pokemon.
- @pkmn has 580 non-CAP items: 249 standard, 283 Past, 45 Future and 3 Unobtainable. 530 match a PokeAPI row by slug. Of the other 50, 29 Z-crystals match PokeAPI's `<name>--held` rows, Leek is PokeAPI `stick` and Pretty Feather is `pretty-wing`. That leaves 19 @pkmn items with no PokeAPI row: 6 Z-crystals, Gen 2 `mail`, 10 Gen 2 berries and the two Gen 2 bows. All 19 are `Past`.
- PokeAPI has two `roseli-berry` rows (ids 723 and 2279), so 530 @pkmn items match 531 rows. 1,692 PokeAPI rows have no slug match; 31 of them are crosswalk renames, which leaves 1,661 PokeAPI-only rows (the counts below include the 31). The large categories among them: all-machines 238, dynamax-crystals 300, tm-materials 222, unused 122, plot-advancement 99, picnic 80, species-candies 80, gameplay 79, sandwich-ingredients 59, vitamins 48, all-mail 36, data-cards 27.
- PokeAPI fixes the itemMap categories: all 92 @pkmn mega stones are in `mega-stones`, and Thunder Stone, Peat Block, Linking Cord, the sweets, Syrupy Apple, Metal Alloy and both teacups are in `evolution`. Some evolution items sit elsewhere: Gimmighoul Coin in `tm-materials`, Auspicious Armor and Leader's Crest in `picnic`, Galarica Cuff in `collectibles`, Scroll of Darkness in `gameplay`.
- Every evolution item the Evolution model names (Peat Block, Linking Cord, Gimmighoul Coin, the Alcremie sweets) has a PokeAPI row with a sprite.
- @pkmn and PokeAPI fling power differ on 17 shared items, mostly Gen 9 items where PokeAPI has none (Booster Energy, Loaded Dice) and Flower Sweet (0 vs 10).
- Effect text is missing on 1,268 PokeAPI rows. Among PokeAPI-only rows, 1,076 have none (dynamax crystals, machines, TM materials, picnic and candy items).
- PokeAPI flavor text is not a usable availability signal: 2,163 of 2,223 rows have text in a Gen 9 version group.
- Game indices are missing on 49 rows: 45 Legends Z-A mega stones, Oak's Parcel, Metal Alloy, Hopo Berry and Roseli Berry.

## Round 1

### Q1. Which items get a record?
- A. Every PokeAPI item row plus every non-CAP @pkmn item (580 @pkmn items plus the 1,661 PokeAPI-only rows: 2,241 records; the first draft said 2,242).
- B. Every @pkmn item plus only the PokeAPI items another record references (machines, held items, evolution conditions, triggers, incense).
- C. Option A minus PokeAPI's `unused` category (122 rows).
- Recommendation: A. It needs no curation list, every item reference resolves by construction, and Distribution shape and Client API contract already sized items at about 2,100. B drops Potion, Rare Candy and Escape Rope, which @pkmn lacks. C is curation by category, and the category already tells a reader the item is unused.

### Q2. Item IDs and the crosswalk
- A. Follow the Canonical ID scheme as written: @pkmn items take the @pkmn-name slug, PokeAPI-only items their PokeAPI name. The crosswalk maps the 29 `*-z--held` rows, `stick` → `leek` and `pretty-wing` → `pretty-feather`. The 19 @pkmn-only items have no PokeAPI source ID.
- B. Same, but keep the PokeAPI name as the ID for the renamed items.
- Recommendation: A. It is the existing rule, applied.

### Q3. Category scheme
- A. Ship PokeAPI's item category slug as `category` and its pocket as `pocket`, verbatim. Both are closed sets in the schema, taken from PokeAPI at the snapshot, so an unknown value from a new PokeAPI release is a build error until the schema adds it. The 19 @pkmn-only items get a category from a checked-in table keyed by item ID, using an existing PokeAPI category. No override table for PokeAPI's own misfilings (Auspicious Armor in `picnic`); those are reported upstream.
- B. Same as A, plus a checked-in override table with a cited source per row for PokeAPI misfilings.
- C. A pkdex-owned enum of about 10 values, mapped from PokeAPI categories through a table.
- D. Keep today's 10-value enum derived from @pkmn flags.
- Recommendation: A. It is the game's own pocket classification with a single source, and it fixes both named bugs. B starts a curation table for a field nothing else depends on, since evolution conditions reference items by ID, not by category. C loses detail. D is the bug.

### Q4. Field sources
Proposed record, field by field:
- `id`, `sourceIds` (Canonical ID scheme).
- `name`: @pkmn name, else PokeAPI English name. Hopo Berry has neither, so it takes one exceptions entry.
- `category`, `pocket`: Q3.
- `availability`: Q5.
- `generation`: @pkmn `gen`, else the lowest generation in PokeAPI game indices, else an exceptions entry (Oak's Parcel, Metal Alloy, Hopo Berry).
- `effect`, `shortEffect`: @pkmn `desc` and `shortDesc`. PokeAPI-only items take PokeAPI's English `effect` and `short_effect` (PokeAPI prose under BSD-3, not game text). The field is optional on items. The validator reports items without it and fails if an @pkmn item lacks it.
- `flavorText`: decided by Copyrighted content. If flavor text ships, items take PokeAPI item flavor text per version group in the same shape as species. If not, no item has it.
- `fling`: `{power, effect?}` from @pkmn only (battle data per the source policy). PokeAPI's fling power on PokeAPI-only items is not used.
- `naturalGift`: `{power, type}` from @pkmn.
- `attributes`: PokeAPI's raw attribute names (holdable, consumable and the rest). Tag sources decides any tags drawn from them, from category, or from @pkmn flags.
- Dropped: `num` (sourceIds cover lookups and PokeAPI-only items have none), PokeAPI prices (24 rows, per-game shop data), PokeAPI fling effect, and every @pkmn handler key.
- Options: A. this list. B. this list plus @pkmn's raw boolean flags (isBerry, isGem, isChoice, ignoreKlutz and the rest) as raw `flags`, the way moves keep raw flags.
- Recommendation: A. Category already covers berry, ball, gem and mega stone, so raw booleans mostly duplicate it.

### Q5. Availability on items without an @pkmn entry
Field inventory says items store availability from @pkmn Gen 9 `isNonstandard`. 1,661 records have no @pkmn entry.
- A. `availability` is present only on items @pkmn has. It means battle availability in Gen 9. PokeAPI-only items carry none, and the schema documents that.
- B. Derive a value for PokeAPI-only items from PokeAPI version-group data.
- C. Mark every PokeAPI-only item `standard`.
- Recommendation: A. PokeAPI has no availability signal (flavor text covers Gen 9 for 2,163 rows), and C would call Dynamax Crystals and Gen 3 mail current.

### Q6. Battle links on items
- A. The item stores only what no other record holds: `type` for plates, memories, drives and type Z-crystals (@pkmn `onPlate`, `onMemory`, `onDrive`, `zMoveType`), and `users` from @pkmn `itemUser` (Light Ball, Thick Club, signature orbs), as forme IDs. Mega stone and trigger links stay on the forme trigger. Holders stay on the forme's `heldItems`.
- B. Also store the reverse links (`megaEvolves`, `heldBy`) on the item.
- Recommendation: A. One stored direction per link. The Client API can derive the reverse through an index.

### Q7. Item sprites
- A. Use the Sprite model as decided: one `default` stem from the PokeAPI item row at the pinned sprite commit. An item with no sprite (the 19 @pkmn-only items, or a key that is null or missing from the tree) goes on the sprite gap list and does not fail the build. `itemMap.ts`, `item-sprites.json` and the pokesprite and pokepaste URLs are deleted.
- B. Same, but a missing sprite on an item with a PokeAPI row fails the build.
- Recommendation: A. It is the forme gap-list pattern the Sprite model already set.

### Q8. Reference checks
- A. Every item reference resolves through the referential-integrity pass: trigger `items`, `heldItems`, evolution `heldItem`, `useItem` and `itemCount`, `babyTriggerItem`, machines, move `zCrystal` and event `ball`. With Q1 A, a miss means a pipeline bug.
- Recommendation: A.

### Round 1 answers (grilling subagent)

- Q1: A accepted. The Canonical ID scheme already admits unmatched PokeAPI items when this ticket does.
- Q2: A accepted, with a guard against silent duplicates (refined in Round 2).
- Q3: A accepted. The closed sets are generated from the PokeAPI snapshot, and each row of the 19-row table carries a cited reason. B's override table has no consumer, because evolution conditions reference items by ID.
- Q4: A accepted with corrections. `effect` and `shortEffect` must not use a "reported" absence. They need a stated predicate, the way Field inventory handles move `power`. Hopo Berry's missing name needs one exceptions entry. Raw @pkmn flags (B) are rejected.
- Q5: A accepted. An absent `availability` means "not classified by @pkmn", never `standard`, and the Client API must not default it.
- Q6: A accepted. `users` and `type` join the reference checks.
- Q7: A accepted. A null or missing key on a PokeAPI row is also a gap-list entry.
- Q8: A accepted, extended with item `users`, item `type`, and `category` and `pocket` against their closed sets.
- New: the Legends Z-A mega stones have no game index; machine items and their move; `pocket` versus `category`; localized names.

Main-thread checks on those answers:
- Roseli Berry, Metal Alloy and all 45 Legends Z-A mega stones are @pkmn items (`gen` 6, 9 and 9; the megas are `Future`). Their names and `introducedIn` come from @pkmn, so the game-index gap affects only Oak's Parcel and Hopo Berry. Hopo Berry is the only item with no name in either source.
- Field inventory renamed `generation` to `introducedIn` (from @pkmn `gen`, else PokeAPI) and set display names to English only. Both apply to items.

## Round 2

### R2-Q1. `introducedIn` fallback
- A. @pkmn `gen`, else the lowest generation among the PokeAPI row's game indices, else an exceptions entry. Today that is two entries: Oak's Parcel and Hopo Berry.
- B. Same, but the last fallback is the generation of the earliest version group with flavor text.
- Recommendation: A. Flavor text version groups lag the item's debut on many rows, and two exceptions entries are cheap.

### R2-Q2. Machine items
- A. TM, HM and TR items are ordinary item records with category `all-machines`. The move a machine teaches lives only in `machines.json` (keyed by version group), so the item record has no move field.
- B. The item also carries `{versionGroup: moveId}`.
- Recommendation: A. TM numbers map to different moves per version group, and Distribution shape already stores that link in `machines.json`.

### R2-Q3. `pocket`
- A. Store `category` and `pocket` on the record. The validator checks that `pocket` equals the pocket PokeAPI gives that category at the snapshot (a generated mapping, not a hand table).
- B. Store `category` only, and ship the category-to-pocket mapping as a closed set.
- Recommendation: A. A reader gets the pocket without a second lookup, and the check keeps the copy honest. B adds a closed set to the Client API for one string.

### R2-Q4. Absence rules
- A. `effect` and `shortEffect` are required except on a PokeAPI-only item whose PokeAPI row has no English effect text. That predicate is written in the schema and checked by one validator rule, so no exceptions entries are needed. An @pkmn item without them fails the build. `fling`, `naturalGift`, `type` and `users` are conditional fields, present only when @pkmn gives a value, like move `power`.
- Recommendation: A.

### R2-Q5. Duplicate guard
- A. The checked-in table that gives the 19 @pkmn-only items their category is also the list of @pkmn items allowed to have no PokeAPI row. An @pkmn item that has no exact or crosswalk match and no table row fails the build. That catches a new @pkmn item whose PokeAPI row is named differently, which would otherwise ship twice under two IDs.
- B. A fixed count check on the crosswalk (31 map rows).
- Recommendation: A. It names the failing item instead of a count, and it still allows PokeAPI-only rows as the Canonical ID scheme requires.

### Round 2 answers (grilling subagent)

- R2-Q1: A accepted. A wrong value from flavor text is worse than an absent one with an exceptions entry.
- R2-Q2: A accepted, plus a check that every `all-machines` item appears in `machines.json`. The census found all 338 machine rows linked today.
- R2-Q3: A accepted. `pocket` is documented as a derived copy, the mapping is generated from the snapshot and not checked in, and any mismatch fails the build.
- R2-Q4: A accepted. The predicate is: no @pkmn entry and no English PokeAPI effect text. The schema doc lists every conditional field with its predicate, `availability` included.
- R2-Q5: A accepted, and the check runs both ways: a table row whose item now has a match also fails, so the list can't go stale. Each crosswalk row must resolve to both an @pkmn item and a PokeAPI row.
- New questions: none. The grilling ends here.

## After the audit

- The Answer gives `fling` @pkmn's own shape, `{power, status?, volatileStatus?}`, in place of Q4's `{power, effect?}`.
- Council round 1 found the duplicate `roseli-berry` row, which corrects the counts to 2,241 records and 1,661 PokeAPI-only items, and adds one crosswalk merge row.
