---
type: research
blocked_by: []
claimed_by:
assets: [assets/002-version-group-history-sources.md]
---

# Find what can be split by version group

## Question

`@pkmn` gives one end-of-generation value per generation. For each field with history (types, base stats, abilities, move values, type chart, items, effect text), which source can tell version groups apart inside one generation, how complete is it, and how would a per-version-group value be derived and checked? Include the cases where the two sources disagree, and the unverified items: the `V` learnset code, Mind Reader, Struggle and Take Heart PP, and Bide's Gen 1 type.

Start from [research-sources.md](../assets/research-sources.md).

## Answer

PokeAPI can split a generation by version group only for move values, ability and move effect prose, in-game text and 24 item prices. Species types, stats, abilities and the type chart are keyed by generation. `@pkmn` splits a few cases through version mods.

Game data shows few splits: Hypnosis in Diamond/Pearl, Let's Go moves, Legends: Arceus PP, Scarlet/Violet patches, and in Z-A Growth's type and two Attack stats.

Derive from the `@pkmn` generation value, apply PokeAPI only as a difference from the generation's reference group, then apply mods. Resolving PokeAPI alone gives wrong PP.

`@pkmn` is right on Mind Reader (5), Struggle in Gen 1 (10) and Take Heart (15). PokeAPI is right that Bide is Normal in Gen 1. `V` marks Virtual Console or Let's Go transfers.

Details, checks, limits and gap rows are in the [findings](../assets/002-version-group-history-sources.md).
