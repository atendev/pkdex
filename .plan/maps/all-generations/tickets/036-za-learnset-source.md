---
type: grilling
blocked_by: [013-assemble-the-spec]
claimed_by:
assets: []
---

# Settle where Z-A learnsets come from

## Question

[Decide source authority for historical values](./004-source-authority-and-conflicts.md) allows upstream Showdown for `gen9legends`, named as "Z-A and Mega Dimension presence, learnsets and three mega stat overrides". The same answer rules that game data, learnsets included, is "PokeAPI only, as before". [Model what exists in each game](./005-presence-per-game.md) reads the mod for Z-A and Mega Dimension formes and moves.

Settle these:
- Do the mod's learnsets only feed presence, or may they also ship, fill gaps or check PokeAPI's `legends-za` rows?
- Mega Dimension is a DLC group, and [Model what exists in each game](./005-presence-per-game.md) says DLC groups have no learnset rows. [Find sources for side game values](../assets/001-side-game-sources.md) says all 132 Hyperspace species have a `legends-za` learnset. Confirm what Mega Dimension ships.

## Answer

The user decided this in an interview on 2026-12-02.

### Facts

- PokeAPI `legends-za` has 23,776 raw learnset rows. `mega-dimension` has 0. All 132 Hyperspace species have `legends-za` learnsets.
- Showdown `gen9legends` at commit `3d2b7c4d040a68d4c7790ba594699fa02ccbf070` (MIT) against PokeAPI: 390 shared formes, 15,139 shared forme-move pairs, 208 pairs in PokeAPI only, 1 in the mod only, and all 5,120 shared level-up levels equal.
- `@pkmn/mods` 0.11.0 has no `gen9legends`.

### Decision

- Showdown's `gen9legends` mod is read only for presence. PokeAPI's learnsets ship.
- The build fails if PokeAPI `legends-za` lists a forme or move that the mod marks absent, unless an exception excuses it. Nihil Light is in PokeAPI `legends-za` but in no mod learnset, so it needs a cited exception as present.
- Mega Dimension ships no learnsets of its own for now. Its presence, dex and 53 machines ship, and learnsets stay under `legends-za`. A gap row records this. It can be filled later by hand or from a new source.

### Reason

PokeAPI stays the one source of learnsets, as for every other game, and the mod still catches a disagreement about presence. PokeAPI has no `mega-dimension` learnset rows.

### Excluded

- Shipping the mod's learnsets, or filling gaps in PokeAPI's from them.
- Copying `legends-za` learnsets into `mega-dimension`.

### Supersedes

- [Decide source authority for historical values](./004-source-authority-and-conflicts.md): `gen9legends` "for Z-A and Mega Dimension presence, learnsets and three mega stat overrides". Its learnsets are read for presence and never ship. The same answer's "PokeAPI only" for game data stands.
