# 029 notes for the next thread (investigation done, no code yet)

Do not re-read spec 3, 4, 9.1, 10, 12.2 or the history modules. This file holds what matters.

## Files to touch

- `scripts/build/abilities.ts` (41 lines): `num` from the PokeAPI row.
- New `scripts/history/abilityOverlays.ts` and `itemOverlays.ts`, shaped like `typeOverlays.ts`.
- `scripts/pipeline/steps.ts`: new steps after `presence` (step `abilities` L134, `items` L140, `types-history` L451 is the pattern). `abilities` and `items` outputs feed `presence` and `history`, so rename the early outputs to `abilitySnapshots` / `itemSnapshots` (as `typeSnapshots` does) and update their inputs and `history-conflicts` consumers.
- `scripts/pipeline/sources.ts`: add `itemPrices` paged query (L356 `PAGED_QUERIES`, L355 `SourceRows` type), seed `rawItemPrices` in `steps.ts` `SEEDS`, and fixture `tests/fixtures/pipeline/itemPrices.json.gz` (see `scripts/trim-fixtures.ts`). Check `rawTypes.ts` and the lockfile or row-count tables that list queries.
- `src/records.ts`: Ability L593, Item L680.
- `scripts/schema/item.ts` (`ItemSchema`, strict): add `price`, `naturalGift: orMissing(...)`.
- `scripts/build/items.ts`: `transformItems` L62, `validateItems` L148 (its `fromPkmn` rule rejects `naturalGift` on PokeAPI-only items; must allow a marker).
- `scripts/checks/history.ts` L233: `none-in-this-game` check requires `!isMissing(row[name])`. Drop that clause (ticket 020 rule 2: the snapshot may hold a value or a marker).
- `scripts/history/mechanicTable.ts`: rows for every field already exist (`Item.price` is `none`).
- `tests/golden/history-facts.json` (additive), `gaps.md` (additive). Other tickets edit these too.

## Facts

- PokeAPI GraphQL `itemprice`: `item { name }`, `versiongroup { name }`, `purchase_price` (null = not sold), `sell_price`, `currency { name }`. 291 rows, all `poke-dollar`.
- Ability `num`: use the PokeAPI row `id` for the ability's `sourceIds.pokeapi`, else `@pkmn` num; tag `@source pokeapi > pkmn`. 20 abilities change (e.g. Tablets of Ruin 286, Beads 287; Embody Aspect variants all 303). `rawAbilities` rows already carry `id`. Check nothing else reads `num` from `@pkmn`.
- `@pkmn` per generation: `loadBase(gen).ability(id)` / `.item(id)` (`scripts/history/base.ts`); Future reads undefined. No empty `desc`/`shortDesc` anywhere. Abilities flags come from the same entry, sorted keys.
- Mods: only Champions overrides text (abilities `healer`, `unseenfist`; item `slowbronite`). Apply `PKMN_MODS[vg].data.Abilities/Items[showdownId]` `desc`, `shortDesc`, `flags`, `fling`, `naturalGift`.
- `@pkmn` lacks 4 items in gen 8 (adamantcrystal, griseouscore, lustrousglobe, strangeball). Gen 9 gaps are `Future` entries.
- Text redactions: `TextRedactions.text(type,id,field,value)` (`scripts/pipeline/redactions.ts`); items use `ExceptionSet.allows('item:id:field')`.

## Rules to build

- Overlay only for groups where the entity is present or unknown in `presence[vg].abilities|items` (no key = not-in-sources, still allowed), and `introducedIn <= generation` (marker `introducedIn` never future). Overlay holds only differences from the snapshot, fields in record order, keys in `version-groups.json` order.
- Text and flags: `@pkmn` generation value then mod. PokeAPI-only items get no text overlay. Redaction drops the field from snapshot and every overlay, no marker.
- Gen 8 `@pkmn`-lacking items present in legends-arceus: proposed `no-source` marker on `effect`/`shortEffect` plus a gap row (types need `| Missing`). Gen 9: snapshot applies.
- Ticket 020 line 69: the snapshot `naturalGift` is a `did-not-exist` marker on **every** item. Overlays: where Natural Gift (move `natural-gift`) is present: the `@pkmn` value, else `none-in-this-game`; where absent or future: equals snapshot, omit.
- `fling`: where move `fling` is absent or future, `did-not-exist` on every present item; where present: value if differs, `none-in-this-game` if the snapshot has one and the group none. Presence of the move comes from `presence[vg].moves`, never from item data. `unknown` governor already fails in `checkOverlays`.
- `price`: snapshot = scarlet-violet row. Group with row: `{buy?, sell}` if differs. No row but snapshot has one: `no-source` (ruling 3). Neither: nothing. Never `none-in-this-game`.
- Granularity: note `item.price` etc. only if the existing `GranularityRecord` is wired to output (check).
- Type checks: `naturalGift.type` must be present in the group (existing check).
- Client types: `Missing` on Item `naturalGift`, `fling`, `price`, so fix readers (`src/`, filters, indexes) and run `bun run docs:schema`, `bun run api-report`, `bun run release fingerprint --check` (changelog may need a bullet).
- Spec Appendix A rows 55 (counts: NG overlays gens 4-7 on 64, 64, 67, 55 items), 90 and 96 (10 items with no snapshot price) are the regression tests.

## Verify

`bunx tsc --noEmit`, `bun test tests`, `bun run release fingerprint --check`. `node_modules` is symlinked in this worktree (untracked, never commit it).
