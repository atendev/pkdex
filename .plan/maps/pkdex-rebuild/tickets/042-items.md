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

## Handoff

Branch `t3/pkdex-rebuild-042-items`. Audit round 0 of 5 (no council run yet). Only the fetch widening is done (see the wip commit): `ITEM_SELECTION` in `scripts/pipeline/sources.ts` now fetches `id`, English `itemnames`, `itemeffecttexts`, `itemgameindices`, ordered attributes and `itemcategory.itempocket`. `RawItemSupplement` matches. The `items` step has `inputs: ['rawItems']` and still runs the legacy `buildItems()`. The cache in `.cache/sources` is already refreshed (2,223 rows; copy from the t3-cc495242 worktree or refetch).

Facts found:
- @pkmn set: `Dex.forGen(9).items.all()` minus CAP/Custom and `num <= 0` gives 580. IDs are `toId(name)`.
- PokeAPI has 54 categories, 8 pockets, one pocket per category. Rows 723 and 2279 are both `roseli-berry` (no English name). Merge rows `[723, 2279]`, primary 723, key by id, because `resolveRow` matches by exact name first.
- Spec mismatch: 35 `<z>--held` rows exist, not 29. The six Ultra ones (solganium, lunalium, ultranecrozium, mimikium, lycanium, kommonium) sit in category `unused`. The spec calls those six Z-crystals "@pkmn-only". Chosen: map all 35 (so 37 `map` rows plus one merge) and keep 13 @pkmn-only items. Total becomes 2,235, not 2,241. Surface this to the master.
- @pkmn-only (13): `mail`, 10 Gen 2 berries, `pink-bow`, `polkadot-bow`. Hopo Berry and Roseli's duplicate have no English name; Oak's Parcel and Hopo Berry need `introducedIn` exceptions.

Left, in order:
1. Add item crosswalk entries to `crosswalk/crosswalk.json` (fix the merge count in `tests/ids/crosswalk.test.ts`).
2. Write the @pkmn-only table, the redaction list (Master Ball `effect`) and `exceptions/absent-fields.json`.
3. Closed `ITEM_CATEGORIES`/`ITEM_POCKETS` enums in the schema, `name` and `introducedIn` optional in `ItemSchema`.
4. Rewrite `scripts/build/items.ts` as a pure transform plus `validateItems` for the 6.5 invariants. Skip `sprites` (ticket 032 owns it) and the `machines.json` check (030; export a helper).
5. Delete `itemMap.ts`, `tags/itemTags.ts`, `item-sprites.json`, `ItemTag`, `ITEM_TAGS`, `ItemFilter.tags`, `buildItemSprites`, `getItemSprites*` and the README parts. Drop the item-tags step and the `item-sprites` step and output. Edit `tests/cases/items.ts` tag and sprite cases.
6. Golden records and unit tests, then `tsc` and `bun test`, `git checkout data manifests`, the audit, the report, and the Timing close.

Read first: spec 6.5 and 3.2, `scripts/ids/crosswalk.ts`, `scripts/pipeline/steps.ts`.

## Contradictions found (second thread, branch `t3/pkdex-042-items-rebuild`)

Measured offline from the cache (2,223 PokeAPI rows, 580 @pkmn items). Nothing built yet. Branch is the handoff commit plus this note.

1. **71 PokeAPI-only item names break the ID charset.** Spec 5.2 gives PokeAPI-only items their PokeAPI name verbatim "checked against the charset", and 6.5 lists no crosswalk rows for them. But 71 names contain `--` and fail `^[a-z0-9]+(-[a-z0-9]+)*$`: 35 `<x>--bag` (Z-crystal bag rows), `contest-costume--jacket`, `bike--green`, `meteorite--2`, `dna-splicers--merge` and similar. They are not the 35 `--held` rows. Spec 5.5/6.5 would need 71 more `map` rows (or a looser charset). Collapsing `--` to `-` collides with no other item name or @pkmn ID (checked).
2. **`stick` to `leek` cannot be a crosswalk row.** @pkmn has both `stick` (Gen 2, Past) and `leek` (Gen 8, Past; both num 259). PokeAPI has `stick` and no `leek`, so `stick` matches @pkmn `stick` exactly, and `checkCrosswalk` fails an entry that also matches exactly. Measured result if the entry is dropped: `leek` becomes a 14th @pkmn-only item and the total is 2,236 (14 @pkmn-only, 36 `map` rows, 1 merge).
3. Master decision already applied: 35 `--held` rows map, 13 (now 14) @pkmn-only.

Needs a master decision on (1): `map` entries collapsing `--` (recommended, 71 entries, no collisions) or a charset change; and on (2): accept `leek` as @pkmn-only (recommended). Then resume from the `## Handoff` steps; the fetch widening is done.
