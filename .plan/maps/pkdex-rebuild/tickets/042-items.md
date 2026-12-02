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

Branch `t3/pkdex-042-items-rebuild` (pushed; the old `t3/pkdex-rebuild-042-items` worktree still exists). Second attempt after master rulings. Audit round 0 of 5 (no council yet; single mode, Claude seat only). Copy `.cache/sources` from this worktree (t3-a0037d3e) and build with `--offline`.

Master rulings (settled, tell the council): map all 35 `--held` rows; 71 `map` rows collapse `--` to `-` in PokeAPI-only names (no charset change); no `stick -> leek` row, `leek` is @pkmn-only. Measured: 2,223 PokeAPI rows, 580 @pkmn, 14 @pkmn-only, 1,656 PokeAPI-only, 2,236 items; 108 crosswalk rows (107 map + Roseli merge [723, 2279]); 1,087 PokeAPI-only items without effect (018 said 1,076). spec.md 5.2, 5.5, 6.5, 13.6, 17 (line ~848) and 19.3 are already corrected.

Done: crosswalk rows; `idEntry` in `scripts/ids/crosswalk.ts` (id-keyed entry beats exact match); `crosswalk/item-pkmn-only.json`; `exceptions/text-redactions.json` (Master Ball effect); `exceptions/absent-fields.json` (3 entries); closed enums in `scripts/schema/item.ts`; `scripts/build/items.ts` (`transformItems`, `validateItems`, `checkMachineItems`, `buildItems`); steps.ts rewired (`items` step outputs `items`; item-tags and item-sprites steps gone); deleted itemTags.ts, itemMap.ts, data/item-sprites.json. `bun run scripts/index.ts --only items --offline` passes.

Left, in order:
1. Fix tsc fallout: `src/types/item.ts` (match the schema Item shape), `ItemTag`/`ITEM_TAGS`/`isItemTag`/`toItemTag` in `src/types/tag.ts`, `ItemFilter.tags` in `src/types/filters.ts`, `getItemSprites*` and the item-sprites import in `src/dex/index.ts`, `ItemSpriteRef`/`buildItemSprites` in `scripts/build/sprites.ts`, README lines ~149 and ~395-417. `tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`; pipe output through `head`.
2. Edit `tests/cases/items.ts` tag and sprite cases; add unit tests for `transformItems`/`validateItems` (fixtures, not the cache) and golden records (master-ball, normalium-z, normalium-z-bag, roseli-berry, leek, hopo-berry).
3. `bun test`, full offline build, `git checkout data manifests`.
4. Council audit, report at `assets/042-items-report.md`, Timing close, resolution.

Observation for the report: PokeAPI `--bag` Z rows carry placeholder effect text ("XXX new effect for ..."), shipped as upstream.

Read first: this section, `scripts/build/items.ts`, `scripts/pipeline/steps.ts`.
