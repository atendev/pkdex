---
type: grilling
blocked_by: [003-history-key-and-vocabulary]
claimed_by: wfm-all-generations-master-1796240009
assets: [006-missing-mechanics-report.md]
---

# Represent mechanics that did not exist yet

## Question

How are values shaped where a mechanic differs or is missing: the Gen 1 Special stat, no abilities, natures or held items in early games, no physical/special split by move before Gen 4, and Legends mechanics? A strict schema must tell "no such thing in this game" from "no source".

## Answer

Decided in auto mode: the main thread asked two rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The full record is in [the decision report](../assets/006-missing-mechanics-report.md). The terms Mechanic, Mechanic state and Unsourced field are in `CONTEXT.md`.

### Two markers, two meanings

An overlay field that is absent means "same as the snapshot", so neither "no such thing" nor "no source" can be shown by leaving a field out.

- **`null` means no such thing in this game.** An overlay writes `null` for a history field whose governing mechanic is `absent` in that group. For example, Gengar's `abilities` is `null` in gold-silver, not `{}`, because `{}` breaks the slot-0-required shape and reads as "no ability".
- **The overlay's `unsourced` list means no source.** It names history fields whose mechanic exists in the group but whose value no allowed source supplies, such as Legends: Arceus move power. This refines ticket 004's "absent in that group": the field is named in `unsourced`, never left out and never filled from the base.

[Choose the storage layout for history](./010-storage-and-schema-version.md) decides where both markers sit physically. This ticket fixes what they mean.

### The mechanics record

Each version group carries a `mechanics` record, the one authority for "does this game have it". It comes from a curated table, `tables/mechanics.json`, in the style of `tables/pokedex-coverage.json`.

- **Closed list of six keys.** `abilities`, `hiddenAbilities`, `natures` and `heldItems` take `present | absent | not-in-sources`. `specialStat` takes `split | combined | not-in-sources`, and `moveCategory` takes `per-move | by-type | not-in-sources`. Adding a key is a schema change.
- **One explicit row per group.** All 32 groups have a row with every key, and no row inherits from another. red-green-japan and blue-japan have Gen 1 rows of their own.
- **Citation.** Every row has a `source` (the allowed source's name) and a `check` (the id of the build check that proves it), plus `reason` and `added`, as in the coverage table. Allowed sources are those of ticket 004: PokeAPI, `@pkmn` (dex, data, mods, sim) and upstream Showdown for `gen9legends`. pret and PKHeX may only corroborate. A row the build cannot cite becomes `not-in-sources`, so `not-in-sources` means unsourced, never "probably present" or "probably absent".
- **Side games follow ticket 004's rule 5.** A side game's row takes its generation's base state, and cites that generation's check, unless the game is known to differ. A state known to differ that no allowed source shows is `not-in-sources`. So Let's Go natures are `present`, cited by the Gen 7 base check that natures are standard, because nothing shows Let's Go differs. Let's Go held items are `not-in-sources`, because the game is known to lack them and no allowed source says so. This is how ticket 004's rule 5 reads under this ticket's terms. There, "absent in that group" means the value is not shipped and goes on the gap list. Here that is `not-in-sources` (or `unsourced` for a field). The mechanic state `absent` is a stronger claim: the game has no such thing and an allowed source shows it. Marking Let's Go held items `absent` with no source would be the hand-filling the map rules out. Default rows (`present`, `split`, `per-move`) cite their generation's base check like any other row.

### Expected rows

The build task confirms each citation.

| Key | Non-default rows | Evidence |
|---|---|---|
| `abilities` | `absent`: red-blue, yellow, red-green-japan, blue-japan, gold-silver, crystal, lets-go-pikachu-lets-go-eevee. `not-in-sources`: legends-arceus, legends-za, mega-dimension. | `Dex.forGen(1\|2)` has only the placeholder ability standard. The Let's Go mod's `Scripts.init()` sets "No Ability". Colosseum and XD take the Gen 3 base, and Champions has its mod's abilities. |
| `hiddenAbilities` | `absent`: every group where `abilities` is absent, plus all Gen 3 and 4 groups, Colosseum and XD included. `not-in-sources` where `abilities` is. | No species has an H slot in `Dex.forGen(3\|4)`. From Gen 5 on (BDSP and Champions included) it is `present`. |
| `natures` | `absent`: the six Gen 1 and 2 groups. | Every nature is `Future` in `Dex.forGen(1\|2)`. |
| `heldItems` | `absent`: the four Gen 1 groups. `not-in-sources`: lets-go-pikachu-lets-go-eevee, legends-arceus, legends-za, mega-dimension. | The only standard items in `Dex.forGen(1)` are balls and evolution stones, and Leftovers is `Future`. No allowed source states the side-game rows, even where the game plainly lacks the mechanic. |
| `specialStat` | `combined`: the four Gen 1 groups. | `Dex.forGen(1)` base stats have `spa === spd`. |
| `moveCategory` | `by-type`: every Gen 1 to 3 group, Colosseum and XD included. | The `@pkmn` Gen 1 to 3 category follows the move's type (Crunch and Thunder Punch are special in Gen 3, physical in Gen 4). |

### Shapes

- **Gen 1 Special stat.** The six-key stat table stays. `spa` and `spd` both hold Special, as `@pkmn` gives them, and `specialStat: combined` tells the reader they are one stat.
- **Category before Gen 4.** The group's category is `@pkmn`'s type-derived value, the one the game used, with `moveCategory: by-type`. Status moves stay `status`. Category changes from Gen 4 on are ordinary history values under `per-move`.
- **Leaks.** The mechanics table drives the stripping of `@pkmn` values that leak a later feature into an older group: abilities in Gens 1 and 2, the H slot before Gen 5, and natures in Gens 1 and 2. A leak that neither a mechanics row nor the simulator-devices table explains fails the build. "Drop anything `Future`" is not used.
- **Wild held items.** `heldItems: absent` means no wild held entries may exist for that group's games. Where the mechanic is present but no source has rows, [Decide how wild held items ship](./009-wild-held-items.md) sets the marker, with the same meaning as `unsourced`.

### Validation

The build fails when any of these breaks:

1. A field is `null` exactly when its governing mechanic is `absent` in that group.
2. No field is both `null` and listed in `unsourced`.
3. Every `unsourced` entry and every `not-in-sources` row has a matching row in [gaps.md](../assets/gaps.md). An `absent` row must have none, because no such thing is not a gap.
4. `spa === spd` on every forme in a `combined` group.
5. In a `by-type` group, every damaging move of one type has the same category in the shipped values. This checks against `@pkmn`'s own data, so no curated type-class table is needed.
6. A mechanic that is `absent` has no entities of its kind (abilities, natures) present in that group, checked against the presence output of [Model what exists in each game](./005-presence-per-game.md).
7. Each cited row's check holds. Examples: no forme has an H slot in a Gen 3 or 4 group, and some forme has one in every group where `hiddenAbilities` is `present`.

### Game-only mechanics

Legends: Arceus styles, effort levels, frostbite and drowsy, Z-A move cooldowns and Let's Go awakening values get no field and no mechanic key, because no allowed source supplies their data. They go on the gap list now, and the build adds them to `docs/limitations.md`. Champions' stat formula is in its mod's code, so a source has it, but it is a rule and not a record value. It gets no field, is not a gap, and goes only into `docs/limitations.md`. Champions' PP cap is already a value from its mod and ships as the PP.

### Gap rows added

[gaps.md](../assets/gaps.md) gains five rows. Three are mechanic states no allowed source shows: held items (Let's Go, Legends: Arceus, Z-A, Mega Dimension), gender (Gen 1) and breeding. The other two are EV yield by game with the other effort systems, and the game-only mechanics above. A row names a state no source shows, never a claim that the thing is absent. The existing ticket 001 row for abilities in Legends: Arceus, Z-A and Mega Dimension is retitled the same way and now covers hidden abilities too, so every `not-in-sources` row in the expected table has a gap row.

### Left to other tickets

- [Model what exists in each game](./005-presence-per-game.md): which types exist in each group (no Dark or Steel in Gen 1, no Fairy before Gen 6), and the presence of abilities, natures and items as entities. This ticket only requires that an absent mechanic means none of its entities are present.
- [Choose which fields carry history](./007-history-fields.md): the type chart per group, and whether `genderRatio`, `eggGroups`, `hatchCycles` or `evYield` become history fields. If one does, that ticket adds its mechanic key with cited rows, or says how its Gen 1 and 2 value is marked. Until then the gap rows carry it. It also maps each history field to its governing mechanic (for example `abilities` to `abilities` and `hiddenAbilities`, `baseStats` to `specialStat`, and move `category` to `moveCategory`).
- [Choose the storage layout for history](./010-storage-and-schema-version.md): where `null`, `unsourced` and the mechanics record sit.
- [Decide how wild held items ship](./009-wild-held-items.md): the marker for groups that have held items but no rows.

### Excluded

- Inline sentinels without a version group record, and a record without overlay markers.
- `{}` for absent abilities.
- An `spc` stat key, or `spd: null`, in Gen 1.
- `null` category or a curated type-class table before Gen 4.
- Mechanic rows from general knowledge, Bulbapedia, pret or PKHeX.
- Gender, breeding and effort-value keys whose early rows could only say `not-in-sources`.
- Mechanic keys for Legends-only systems.
- Rows per generation with group overrides.

Timing: wall 8m, active 8m, user 0s, wait 0s, blocked 0s | grill 5m, implement 30s, audit 1m (3 rounds), fix 43s | tools 51 (10 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 133k | cost $2.60 opus-5-5 + $0.03 haiku-5-5 + $0.13 sonnet-5-5
