---
type: grilling
blocked_by: [001-side-game-sources, 002-version-group-history-sources]
claimed_by: wfm-all-generations-master-1796240009
assets: []
---

# Decide source authority for historical values

## Question

Which source wins for each historical field, and how are conflicts recorded? Cover the SV-era move changes PokeAPI lacks, the Cryogonal Gen 5 and 6 stats, unreleased hidden abilities, `@pkmn` values that leak later features into old generations, and whether to add `@pkmn/mods` or `@pkmn/sim`. Also settle whether upstream Showdown is an allowed source (the only Z-A mod), whether to move `@pkmn` to 0.10.15 (untested, and it moves `@pkmn/types` from 4 to 5), and whether game-data projects such as pret and PKHeX may be used as checks only, as the version group research did. See [side game sources](../assets/001-side-game-sources.md) and [version group history sources](../assets/002-version-group-history-sources.md).

## Answer

Decided in auto mode: the main thread asked two rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The full record is in [the decision report](../assets/004-source-authority-and-conflicts-report.md).

### Who decides each value

1. **Battle values** (species types, base stats, abilities, type chart, and move power, PP, accuracy, type, priority, target and category). The research 002 derivation applies in this order:
   1. The base is `@pkmn` for the version group's generation, read with `Dex.forGen(n)`.
   2. A PokeAPI version-group row applies only as a difference from the generation's reference group.
   3. `@pkmn` or Showdown mods go on last.
   
   Where a mod and a PokeAPI difference set the same value, the mod wins. A disagreement between them is a history conflict (see below). Today the six Let's Go values agree, and Teleport's priority comes only from the mod.
2. **Game data** (in-game flavour text, effect-change prose from `abilitychange` and `moveeffectchange`, prices, learnsets, evolutions, encounters, dexes): PokeAPI only, as before. If [the history fields ticket](./007-history-fields.md) ships per-generation `@pkmn` `desc` or `shortDesc`, it goes in a separate field and is never merged with PokeAPI prose.
3. **Ability numbers** come from PokeAPI as a field rule. `@pkmn` gives Tablets of Ruin and Beads of Ruin both as 284. `@pkmn` decides only whether an ability is present and its slot.
4. **Presence and missing mechanics come first.** What [presence per game](./005-presence-per-game.md) and [missing mechanics](./006-missing-mechanics.md) decide overrides every source value. Source authority applies only to values that exist in that group. This covers `@pkmn` data that leaks later features into old generations, such as `Future` entries, abilities in Gens 1 and 2, and hidden slots before Gen 5.
5. **Side games with no override** take the generation's base value, unless research shows the game's value differs. A value known to differ that no source supplies is absent in that group and goes on the gap list. It is never filled from the base. That covers Legends: Arceus and Z-A move values as a whole, Meditite and Medicham Attack in Z-A, Growth's type in Z-A, and abilities in Let's Go, Legends: Arceus and Z-A. A table in the docs lists, per side game, which fields are taken from the base, so a reader knows they are inferred.
6. **Unreleased hidden abilities** (Milotic in Gen 5, Koffing and Weezing in Gens 5 to 7, the four Tapus in Gen 7) ship in their slot and are marked unreleased in that group. The mark comes from the `unreleasedHidden` flag in `@pkmn/dex` and the mods, because `@pkmn/data` drops these abilities. [The history fields ticket](./007-history-fields.md) sets the field shape.

### How conflicts are recorded

- **History conflicts.** At every reference group, the build compares the PokeAPI value with the `@pkmn` value, and each mod with the PokeAPI difference. Any disagreement is an `error`. An entry in a new exceptions file, `exceptions/history-conflicts.json`, excuses one known conflict. Its key is `entity:field:version-group`, in whatever key form [the history key ticket](./003-history-key-and-vocabulary.md) settles. Its reason names the source that wins and the evidence for it. The data ships one value and carries no source per value.
- **Conflicts known today**, one entry each. `@pkmn` wins all of them:
  - PP of Recover, Soft-Boiled, Rest, Milk Drink, Slack Off, Roost and Shore Up: PokeAPI lacks the SV change rows. Evidence is PKHeX and pret.
  - Mind Reader PP 5 (pret, PKHeX), Struggle Gen 1 PP 10 (pret, PKHeX), Take Heart SV PP 15 (PKHeX), and Cryogonal Gen 5 and 6 Attack and Defense (PKHeX).
  - The Gen 8 power of Grassy Glide, Wicked Blow and Glacial Lance. The reason must say these rest on Showdown alone. The Gen 8 power of Luster Purge is not in this group: `veekun/pokedex` holds 70 after its Sword/Shield import, so its reason cites that as a check (ticket 048) and does not say Showdown alone.
- **Simulator devices.** A value `@pkmn` holds because the simulator needs it is not a conflict about the game. A closed table, with a source cited for each row, lists the field, what `@pkmn` holds, and what ships: the PokeAPI value or a normalisation. Bide's Gen 1 `???` type ships as PokeAPI's Normal. `accuracy: true`, `null` and `100` are normalised by one transform rule. The build fails on any device-shaped `@pkmn` value missing from the table, such as a `???` type, `accuracy: true` or a `Future` entry. Nothing is detected by heuristic.
- **Not a conflict:** Minior's stats. The two sources map to different formes, and the crosswalk handles that.

### Sources and dependencies

- **Upstream Showdown is allowed.** It is used only for mods that no `@pkmn` package ships, which today means `gen9legends` (Z-A and Mega Dimension presence, learnsets and three mega stat overrides). Its data files are fetched at a pinned commit into the source cache, recorded in the source manifest, and parsed as data, never executed. Where a package ships the same mod, the package wins. The npm `pokemon-showdown` package is not used. The map's Out of scope line about upstream Showdown is now lifted for this case.
- **Mods that rest on Showdown alone are allowed.** These are `gen9predlc` and `gen9dlc1` (the SV patch states: Grassy Glide 60, Luster Purge 70, Mist Ball 70, and Shiftry's Early Bird) and `gen1jpn` (Blizzard's 30% freeze chance and Swift's 100 accuracy). All three ship in `@pkmn/mods`, but no second source confirms their values ([version group history sources](../assets/002-version-group-history-sources.md) sections 3.1, 3.2 and 4). Each conflict entry they touch says the value has a single source. `gen1jpn` applies to `red-green-japan` only, because no source names Japanese Blue, and its entries note that it has a single source. `blue-japan` takes the Gen 1 base value. Its Blizzard and Swift values go on the gap list, because no source shows them for Japanese Blue.
- **Add `@pkmn/mods` and `@pkmn/sim` as devDependencies.** pkdex keeps zero runtime dependencies. `@pkmn/sim` is the only source of the BDSP and Legends: Arceus mods.
- **Move off 0.10.11 and pin every `@pkmn` package to exactly 0.10.15.** [Side game sources](../assets/001-side-game-sources.md) section 6 shows that 0.10.15 is the newest version inside today's `^0.10.11` range. It has the same Champions roster as 0.11.0 (349 formes, 231 species) and identical Let's Go, BDSP and Legends: Arceus data. Pinning every package to one version keeps a single copy of `dex-types`. 0.10.15 moves `@pkmn/types` from 4 to 5, as 0.11.0 would. 0.10.11 has the older Champions data and no `gen8legends` pokedex. The move to 0.10.15 is untested, so it lands as its own task before any history work, with a reviewed diff of the output, and every changed value needs a recorded reason. The evidence shows nothing that 0.11.0 adds, so moving to it later is an ordinary upgrade with its own reviewed diff.
- **Champions** values come from the pinned `@pkmn/mods` `champions` mod. The source manifest dates it (0.10.15) and states that Champions is a live game, so the data is a dated snapshot. Roster differences with PokeAPI or upstream Showdown are a question for [presence per game](./005-presence-per-game.md). They are not filled from upstream.
- **pret and PKHeX are checks only.** They are cited as evidence in exception reasons and research, never used as a value source, and nothing from them is copied into the repo. The values only they show (Legends: Arceus PP, Growth's type in Z-A, Meditite Attack) stay gaps. [The validation ticket](./012-validation-and-release-checks.md) decides whether checks run against them automatically. Superseded in part by [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md): raw game data (PKHeX personal and wild, Pokemon-XD-Code, pret) may be a value source as numbers and ids only. Citing them in exception reasons stays valid.

### Excluded

- PokeAPI as the base for battle values: it puts SV-era PP errors into every older group.
- A vote between sources.
- Shipping both values, or a source for each value.
- Conflict checks that only report.
- pret or PKHeX as a value source.
- The npm Showdown package.
- Staying on 0.10.11, and jumping to 0.11.0 with no gain shown.
- Applying `gen1jpn` to Japanese Blue.
- Dropping or hiding unreleased hidden abilities.
- Filling a value known to differ from the generation base.

Timing: wall 6m, active 6m, user 0s, wait 0s, blocked 0s | grill 3m, audit 2m (3 rounds), fix 40s | tools 53 (15 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 140k | cost $2.58 opus-5-5 + $0.01 haiku-5-5 + $0.13 sonnet-5-5
