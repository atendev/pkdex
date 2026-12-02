---
type: grilling
blocked_by: [005-presence-per-game]
claimed_by: wfm-all-generations-master-1796244066
assets: []
---

# Decide the shape of Shadow moves and the Shadow type

## Question

[Model what exists in each game](./005-presence-per-game.md) ships Shadow moves and the Shadow type as entities, present only in Colosseum and XD, under the existing ID rule. Settle their record shape, the type chart for the Shadow type, and which version groups list that type. [gaps.md](../assets/gaps.md) already records Shadow move PP and Shadow type effectiveness as having no source.

## Answer

Decided in auto mode: the main thread asked two rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The full record is in [the decision report](../assets/016-shadow-moves-and-type-report.md). The term Shadow move is in `CONTEXT.md`, and the Snapshot and Unsourced field terms are amended.

### Facts

PokeAPI GraphQL, read on 2026-12-02. `@pkmn` has no Shadow moves and no Shadow type.

- 18 Shadow moves, ids 10001 to 10018, generation 3, all of type `shadow`, priority 0. PokeAPI gives 5 physical (Rush, Blast, Blitz, Break, End), 7 special (Bolt, Chill, Fire, Rave, Storm, Wave, Half) and 6 status (Down, Hold, Mist, Panic, Shed, Sky). Power is null on Shadow Half and the status moves. Accuracy is null on Shadow Hold, Shed and Sky.
- PP is null on all 18. There are no `movemeta`, `movechange`, flavor text, machine or learnset rows. Each move has effect prose with no markup and no `$effect_chance` placeholder. Bolt, Chill and Fire carry an effect chance of 10.
- PokeAPI gives no version group split. Nothing says which Shadow moves Colosseum has and which XD has.
- Targets: `selected-pokemon` (8 moves), `opponents-field` (7) and `entire-field` (3). On moves both sources have, `opponents-field` is `@pkmn` `foeSide` 4 of 4 and `entire-field` is `all` 20 of 20. `selected-pokemon` is `normal` on 594 of 620, and on 233 of 245 in Gen 3.
- The `shadow` type (id 10002, generation 3) has no damage class, no type efficacy rows in either direction, no game indices and no Pokémon.
- No Shadow move name collides with an `@pkmn` move ID.

### Records

- **Where values sit.** A Shadow move or the Shadow type holds its PokeAPI values at the top level, at `generation` granularity. This is the one case where the snapshot comes from PokeAPI. A field no source supplies is left out of the top level and named in the Colosseum and XD overlays' `unsourced` lists, the only groups where these entities are present.
- **Types.** `Move` becomes `StandardMove | ShadowMove`, narrowed on `type === 'shadow'`. `ShadowMove` declares `num`, `pp`, `flags`, the other unsourced effect fields below and the gimmick fields as `?: never`, so none of them can appear on a Shadow move record. `StandardMove['type']` excludes `'shadow'`, so standard moves keep `num`, `pp` and `flags` required. `PokemonType` becomes `StandardType | ShadowType`, narrowed on `id === 'shadow'`, and `ShadowType` declares `damageTaken?: never`.
- **Shadow move fields.** ID and name follow the ID rule from PokeAPI. `introducedIn` is 3. `num` is absent and is not named in `unsourced`, because it is not a history field and no source has a game number for these moves. PokeAPI's 10001 and up is a database key, and `sourceIds.pokeapi` already names the row. The gimmick fields (`gimmick`, `zMove`, `maxMove`, `zCrystal`) are current-only under 017 and never `null`. They are left off Shadow move records because no Shadow move has a gimmick form in any source. `availability` is `past`, which meets 005's exact check because the moves are absent in scarlet-violet. `type` is `shadow`. `category` is PokeAPI's damage class. `power` comes from PokeAPI and is absent where it is null, as on standard moves. `accuracy` comes from PokeAPI, with null read as `always`. The build checks that reading against the moves both sources have. `priority` is 0. `target` comes from the target table below. `effect` and `shortEffect` are PokeAPI's move effect prose, verbatim, under the usual text-redaction rules. The moves have no learnset rows.
- **Unsourced on Shadow moves.** `pp`, `flags`, `critRatio`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit` and `ohko`. PokeAPI has no `movemeta` rows, and leaving these fields out would read as "none". The effect chance of 10 does not ship, because `ailments` is unsourced and a field for three moves is not worth adding.
- **Target table.** `tables/pokeapi-move-targets.json` maps the three PokeAPI targets the Shadow moves use: `selected-pokemon` to `normal`, `opponents-field` to `foeSide`, `entire-field` to `all`. Each row cites the share of Gen 3 moves in both sources that agree, and the build checks that the mapped value is the strict majority. The table notes that `opponents-field` is PokeAPI's own value for Shadow Rave, Storm and Wave, though PokeAPI uses `all-opponents` for spread moves such as Rock Slide.
- **Shadow type.** ID `shadow`, name and `introducedIn` 3 from PokeAPI, `sourceIds.pokeapi` only. Its own `damageTaken` is unsourced. `@pkmn` gave `???` an empty `{}` to normalise, and Shadow has nothing. `null` would claim a fact no source states.

### Presence and the type chart

- **Version groups.** Colosseum and XD read the same 18 moves with the same values, as 005 decided. The Shadow type is present exactly where a Shadow-type move is present. It is the one type whose presence does not follow from `introducedIn`, and the build checks it.
- **Type chart.** 017's rule that each type's `damageTaken` keys are exactly the attacking types present becomes: each present attacking type is either a key or named unsourced. In Colosseum and XD, every present type's overlay names `damageTaken.shadow` in `unsourced`, `???` included. **This supersedes part of [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md).** 017 normalises `???`'s empty `{}` to neutral "for every attacking type present". Read literally in Colosseum and XD, that would write `shadow: 1`, a value no source gives, because `@pkmn`'s `{}` says nothing about a type `@pkmn` does not have. The normalisation now covers only attacking types that `@pkmn` has. The rest of the Gen 3 chart in those groups stays as sourced.
- **Move category.** Colosseum and XD keep `moveCategory: by-type`. The by-type rule gives no class for the Shadow type, whose PokeAPI damage class is null, so Shadow moves take PokeAPI's per-move class. The two `moveCategory` rows in `tables/mechanics.json` keep `by-type` and add this exception to their `reason`. The build's by-type check skips the Shadow type, and the schema reference says why.

### Crosswalk and IDs

The `shadow` type drop and the "move id > 10000" drop predicate are removed, and the rows resolve by the ID rule. A build assertion fails on any PokeAPI move with an id over 10000 that is not one of the 18 Shadow moves. The existing check that fails two entities sharing one ID still applies.

### Gaps

[gaps.md](../assets/gaps.md) rewrites the Shadow PP row to cover PP, flags, structured effects and effect chance, plus Shadow type effectiveness in both directions. It gains four rows: which Shadow moves each game has, Shadow move values per game, which Pokémon know which Shadow moves, and Shadow Pokémon per game with Hyper Mode and purification. Shadow Pokémon are not modelled.

### Notes for open tickets

- [Choose the storage layout for history](./010-storage-and-schema-version.md) must store `unsourced` entries that may be key paths (`damageTaken.shadow`), and PokeAPI top-level values at `generation` granularity for entities `@pkmn` does not cover.
- [Prototype asking the client about a game](./011-client-api-for-games.md) must narrow `ShadowMove` and `ShadowType` and surface unsourced keys.

### Excluded

A separate Shadow record store or entity kind. Optional `num`, `pp`, `flags` or `damageTaken` on every record. PokeAPI's 10001 and up as `num`. A curated table that parses effect ids into structured effects. An `effectChance` field, or `ailments` holding only a chance. PokeAPI's raw target names. Splitting Shadow moves between Colosseum and XD from outside knowledge. A neutral or `null` Shadow `damageTaken`, `shadow: 1` keys, or naming the whole Gen 3 chart unsourced. Changing the Colosseum and XD `moveCategory` rows. Type presence from `introducedIn` for the Shadow type. A new ticket for the Shadow build, which goes to the task tickets that [Assemble the generations spec](./013-assemble-the-spec.md) creates.

Timing: wall 11m, active 11m, user 0s, wait 0s, blocked 0s | grill 8m, implement 44s, audit 1m (3 rounds) | tools 74 (8 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 145k | cost $3.19 opus-5-5 + $0.11 sonnet-5-5 + $0.01 haiku-5-5
