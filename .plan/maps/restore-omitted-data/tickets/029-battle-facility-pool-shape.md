---
type: grilling
blocked_by: [025-battle-facility-pools]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T00:55:36Z
assets: [../assets/029-battle-facility-pool-shape-report.md]
---

# How battle facility pools ship

## Question

What record shape do the pools found by [ticket 025](./025-battle-facility-pools.md) take, and how are pret's facility tables named in ADR 0005?

## Done when

- [x] Record shape chosen
- [x] ADR 0005 wording settled

## Answer

Each pool ships as one file, `battle-facilities/{id}.json`, that holds its sets once and says which trainers or stages draw from them, and when. pret's facility tables get their own update in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md). Every choice was made in auto mode on 2026-12-27: (decided in auto mode) by the grilling stand-in, or (agent) while writing up. Options, reasons and the trial: [report](../assets/029-battle-facility-pool-shape-report.md). Terms are in `CONTEXT.md`.

### Files

Outside the default import, 15 files. `battle-facilities/index.json` is generated from them: `[{id, usedBy, sets, coverage}]`, where `sets` is a count. [Package size and loading](./014-package-size.md) may still change how they load. (decided in auto mode; the list is the agent's)

| `id` | Games | Main source |
| --- | --- | --- |
| `battle-tower-crystal` | Crystal | Bulbapedia; pret for DVs and stat experience |
| `battle-tower-ruby-sapphire` | Ruby, Sapphire | Bulbapedia |
| `battle-frontier-emerald`, with Pyramid and Pike wild Pokémon and the apprentices | Emerald | Bulbapedia |
| `battle-tents-emerald` | Emerald | pret; Bulbapedia for Slateport's rental sets |
| `battle-tower-diamond-pearl` | Diamond, Pearl | Bulbapedia |
| `battle-frontier-platinum-hgss` | Platinum, HeartGold, SoulSilver | Bulbapedia; pret decides which of the 93 differing trainer lists belongs to which game |
| `battle-hall` | the same three | Bulbapedia |
| `battle-subway` | both pairs of Generation 5 | Bulbapedia |
| `battle-maison` | X, Y, Omega Ruby, Alpha Sapphire | Bulbapedia |
| `battle-tree`, with the Battle Agency bosses | Sun, Moon, Ultra Sun, Ultra Moon | Bulbapedia |
| `battle-royal-dome` | the same four | Bulbapedia |
| `battle-tower-sword-shield` | Sword, Shield | Bulbapedia |
| `restricted-sparring` | Sword, Shield (Isle of Armor) | Bulbapedia |
| `battle-tower-bdsp` | Brilliant Diamond, Shining Pearl | Bulbapedia |
| `eternal-battle-reverie` | Legends: Arceus | Bulbapedia |

pret is also the check wherever it has the same pool, and its number wins a conflict.

### Shape

`{id, usedBy, coverage, sets, pools, ivs?, apprentices?, apprenticeMoves?}`

| Field | Meaning |
| --- | --- |
| `usedBy` | `[{facility, games, course?}]`: every facility that draws from this file. `battle-subway` lists the Rental Master Tournament with `course: "super"`, and `battle-tree` lists the Battle Agency |
| `coverage` | `partial` or `present`. A facility with no file is in `docs/limitations.md` |
| `sets` | `{key: FacilitySet}`. The key is `{forme}-{n}`, counted in the source's order. It links only inside this file and may change between releases |
| `pools` | `[{when?, trainers?, rental?, wild?, sets}]`, or `teams` in place of `sets`. The trainers in one pool share one set list |
| `ivs` | `[{facility?, trainers?: {min, max}, ranks?: {min, max}, battles?, streakOf?, ivs}]`: the IVs every opponent's Pokémon has, by trainer number, rank or battle number. `ivs` is by stat, as on a trainer's Pokémon. A row with no other key covers the whole file (Restricted Sparring: 15 in each stat). In a file that several facilities use, every row names its `facility`. Emerald's Battle Factory goes by battle number, and its code counts the Battle Tower's Level 50 streak by mistake, so its rows have `streakOf: "battle-tower"` |
| `apprentices` | Emerald's 16: `[{number, class, name, formes}]`, the Pokémon they may ask about. The player picks the item and moves, so there is no set |
| `apprenticeMoves` | the moves an apprentice may ask about, from pret's table of allowed moves |

**`FacilitySet`** uses the names of a trainer's Pokémon from [ticket 019](./019-trainer-records.md): `{forme, appearance?, level?, gender?, ability?, heldItem?, moves, nature?, unusedNature?, dvs?, evs?, statExperience?, stats?, effortLevels?, levelBelow?}`.

- A field left out means no source states it. `heldItem: null` means the source says it holds nothing. Where `evs` exists, a stat left out is 0.
- `level` is a number or `{min, max}`. `levelBelow` is `{min, max, floor}`, for Open Level wild Pokémon: how far below the player's highest level it is, and the level it never goes under. The build turns pret's raw offsets into these two forms and never ships an offset as a level.
- `statExperience` is `{hp, atk, def, spe, special}`, because Generation 2 has one shared Special value. `stats` and `effortLevels` are by the six stats, named as in `evs`.
- `statExperience` is Crystal's. `effortLevels` is Legends: Arceus's. `stats` are the finished stats of Brilliant Diamond and Shining Pearl, which give no EVs. The level they were worked out at ships only if the page states it, and is otherwise a gap.
- `unusedNature` replaces `nature` in Diamond and Pearl. Bulbapedia says the game stores these natures and then picks random ones. The build does not ship it as `nature` unless pret's code shows the page is wrong.

**`when`** keys must all hold together: `facility`, `games`, `course` (`normal`, `super`, `master-class`, and the Battle Royal Dome's named ranks such as `hyper` and `master`), `battleType`, `level` (a number or `open`), `group`, `battles` and `ranks` as `{min, max?}`, `round`, `floors`, `before`, `after`. They use ticket 019's checked-in condition table, and an unknown one fails the build.

**`trainers`** is `[{number?, class?, name?, battles?, ranks?, dynamaxes?}]`.

- `battles` is `[{min, max?, last?}]`: the battle numbers of a win streak at which the trainer can appear. `last: "only"` means only as the last battle of a round, `"never"` means never then.
- `ranks` is `{min, max}` in Sword and Shield. `dynamaxes` lists the formes a trainer with a Dynamax Band Dynamaxes.
- `number` is the source's number for the trainer. `class` is a slug of `trainers/classes.json`.

**`teams`** is for Brilliant Diamond and Shining Pearl, whose trainers have several fixed teams per stage and bring one at random: `[{sets: [key], secondSets?: [key]}]`. In Master Class double battles the pool has two `trainers`, and `secondSets` belongs to the second. The rule for the border with ticket 019: if the game draws the Pokémon or the team at random, it is here. If a known opponent has a known team, it is a trainer battle. [Ticket 034](./034-fixed-teams-shape.md) replaced this rule: a list that belongs to one known opponent is a trainer battle even when only some of it is drawn. It also adds `picks`, `always`, `every`, `dynamaxLevel`, team names and `pyramidItems`.

**`wild: true`** marks Battle Pyramid and Battle Pike Pokémon, which cannot be caught. Repeated slots are kept. `rates?` on the pool gives the percent chance of each entry of `sets`, in the same order. Bulbapedia states it for the Battle Pike (26, 26 and 48). **`rental: true`** marks sets offered to the player. Slateport's tent has such a pool. Restricted Sparring's sets are its opponents'. The Battle Factory and Battle Agency rent out sets of their file's ordinary pools, so `usedBy` says it.

```json
{ "id": "battle-frontier-emerald",
  "usedBy": [{ "facility": "battle-tower", "games": ["emerald"] }],
  "coverage": "present",
  "sets": { "caterpie-1": { "forme": "caterpie", "heldItem": "focus-band", "moves": ["tackle", "string-shot"],
    "nature": "quirky", "evs": { "hp": 255, "atk": 255 } } },
  "pools": [{ "trainers": [{ "number": 1, "class": "youngster", "name": "Brady", "battles": [{ "min": 1, "max": 7 }] }],
    "sets": ["caterpie-1"] }],
  "ivs": [{ "facility": "battle-tower", "trainers": { "min": 1, "max": 100 }, "ivs": { "hp": 3, "atk": 3, "def": 3, "spa": 3, "spd": 3, "spe": 3 } }] }
```

### Build rules

- **Joining.** Wherever both sources have a pool, a set joins on forme and moves, and then on item. A row that joins nothing or two things is reported, and an unrecorded conflict fails the build. Emerald is the only game compared so far.
- **EVs in Generations 3 and 4.** Bulbapedia's lists write 252 where Emerald's and Platinum's code gives 255 (510 divided by the number of trained stats, at most 255 in Platinum). One recorded rule turns 252 into 255 for each game whose own code confirms it, with a count per game. A row that does not fit fails the build, and a set with one trained stat is checked by itself.
- **pret-only tables.** The Verdanturf and Fallarbor tent sets and the tent trainers have no Bulbapedia list, so pret supplies whole sets. Those trainers have a `number`, and a `class` only where a checked-in table joins pret's class number to a class Bulbapedia names. They have no `name`.
- **Diamond and Pearl IVs.** The page gives none for trainers 201 to 220. They stay a gap unless pret's code gives them.

- **Emerald's Level 50 lists.** The game never picks a set above its high-tier mark at Level 50 (`FRONTIER_MONS_HIGH_TIER` in `src/battle_tower.c`). A trainer whose list crosses the mark gets two pools, `level: 50` and `level: "open"`.

### Not shipped

| Item | Reason |
| --- | --- |
| Dynamax Adventure's 273 sets | already `Raid` rows ([ticket 012](./012-places-encounters-prices.md)) |
| Stadium, Stadium 2 and Battle Revolution pools | not pkdex games, as in ticket 019 |
| FireRed's copy of Ruby's sets, HeartGold's copy of the Diamond and Pearl tables | duplicates |
| Speech, and rules in code such as swapping a repeated item | text, or not a pool |

**Size:** about 325 KiB compressed, which is [ticket 025](./025-battle-facility-pools.md)'s 330 KiB less Dynamax Adventure. In the trial, Emerald's sets and trainers came to 32 KiB. (agent)

### Correction to ticket 025

It said pret alone had several pools. Bulbapedia also has Diamond and Pearl's, Ruby and Sapphire's trainers, the Battle Pyramid and Battle Pike lists, the 16 apprentices, Crystal's trainers and Slateport's rental sets. Page revisions are in the [report](../assets/029-battle-facility-pool-shape-report.md). Streak ranges from the trainer tables now ship, which that ticket left out.

### Gaps, for `docs/limitations.md`

- Ordinary Black Tower and White Treehollow trainers' pools.
- Names of the Battle Tent trainers.
- Slot rates of Battle Pyramid wild Pokémon, unless the build finds them stated.
- IVs, and the level behind the stats of Brilliant Diamond and Shining Pearl, where no source gives them.

### Surfaced

"Fixed facility teams and Battle Pyramid items" (research): whether ticket 019's sources already reach these, and a source and size for what they miss. It covers Trainer Hill, Trainer Tower, the World Tournament, Black Tower and White Treehollow bosses, Sword and Shield's rental teams, Leon's rosters and Star Tournament, the Academy Ace Tournament, Colosseum's Battle Now and XD's Quick Battle.
