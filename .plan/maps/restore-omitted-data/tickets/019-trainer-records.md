---
type: grilling
blocked_by: [018-measure-places-shops-trainers]
assets: [../assets/019-trainer-records-report.md]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T23:05:47Z
---

# Trainer records

## Question

What shape do trainers take, including rematches, starter-dependent teams, double battles and za-textport's 3,557 Z-A trainers?

## Done when

- [x] Record shape chosen
- [x] Sources and gaps listed

## Answer

A trainer record is one **trainer battle**: who is fought, where, and every team they can bring. Starter, difficulty and rematch teams sit inside the battle, each with a structured condition. All choices were made in auto mode on 2026-12-27: (decided in auto mode) by the grilling stand-in, or (agent) while writing up. Options and reasons: [report](../assets/019-trainer-records-report.md). Terms are in `CONTEXT.md`; the source rule is in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md), third update of 2026-12-27.

### Shape

One file per version group, `trainers/{versionGroupId}.json`, outside the default import. A DLC group has its own file. A battle in games of two groups is written in both files. `trainers/classes.json` maps a class slug to its English label. There is no index by forme or place, because filtering the file gives it. [Package size and loading](./014-package-size.md) later split each file into `trainers/{versionGroupId}/index.json` and numbered parts. (decided in auto mode)

A field that is left out means "no source states it", and the field's description says so.

**`TrainerBattle`** (decided in auto mode, except where marked)

| Field | Meaning |
| --- | --- |
| `id` | `{place}-{class}-{name}`, with a number for identical grunts. `place` is the location, else the facility, else `no-place`. For two people the class and name of each follow in the page's order. A Z-A row with no name uses its first `sourceIds` value. A checked-in table fixes the numbers, so a rebuild never renumbers |
| `games` | the games that have the battle |
| `location?`, `area?` | pkdex location, and the floor or part where the page states one |
| `facility?` | slug for a fixed facility or tournament battle, such as `pokemon-world-tournament`. [Ticket 039](./039-cafe-buffet-rewards-shape.md) adds `battle-cafe`, `battle-buffet` and `mauville-food-court` |
| `multi?` | true when each side has two people |
| `condition?` | when the battle exists at all: weekday, time or story point |
| `unused?` | true for a trainer the game holds but nobody can fight |
| `trainers` | `[{class?, name?, role?, teams}]`; `role` is `partner` for someone who fights beside the player |

**`teams`** is `[{when?, games?, battleType?, prize?, picks?, items?, aiFlags?, megaEvolves?, sourceIds?, royaleRank?, prizeRate?, pools?, members}]`. Everything that can change with a rematch, a starter or a difficulty sits here: Roxanne in Emerald is a single battle with two Potions first, and a double battle with three Full Restores on rematches.

- `battleType` is `single`, `double`, `triple`, `rotation`, `sky` or `inverse`. Two people in one battle state it on each team.
- `items` are what the trainer uses in battle, and `aiFlags` how it chooses moves.
- `sourceIds`, `royaleRank`, `prizeRate` and `pools` are for Z-A only: the game's own IDs for this team, Royale rank number, raw money rate, and Hyperspace pools.
- `when` keys must all hold together: `starter`, `rivalEevee`, `tower` (the Isle of Armor choice), `difficulty` (`easy`, `normal`, `challenge`), `rematch` with `onwards?`, `before`, `after`, `round`, `rank`, `strong`. A new key needs a row in the checked-in condition table.
- A team without `when` applies only when no other team's `when` holds.
- Every condition gets a whole team, even when only one level changes, so nobody has to patch a team together.
- `prize` is `{amount, currency?}` with `Shop`'s currency names plus `poke-coupon`. A stated "none" is `{amount: 0}`, the only case without a currency. N/A, blank and partners have no `prize`.
- `picks` is how many of the listed Pokémon are used. [Ticket 034](./034-fixed-teams-shape.md) lets it vary by battle type, and adds `leads`, `edition`, `friendship`, the condition `eReaderCards` and the `when` keys `course`, `tournament` and `floors`.

**`members`** keeps the source's order, which is not promised to be the order sent out: `{forme, appearance?, level?, gender?, ability?, heldItem?, moves?, plusMoves?, defaultMoves?, nature?, ivs?, dvs?, evs?, ball?, teraType?, dynamax?, gigantamax?, shadow?, shiny?, alpha?, scale?}`.

- `ivs` is by stat or `{perfect: n}`, as in `SpecialEncounter`. Generation 1 and 2 values are `dvs`, on their own 0 to 15 scale.
- `defaultMoves: true` means the game picks the moves from the level. It appears only when no source lists the moves.
- A "random" or "unset" code is left out. `level` is missing for a facility team that scales.

### The four cases in the question

| Case | Result |
| --- | --- |
| Rematches | `when: {rematch: 2, onwards: true}` on a team of the same battle. A later fight at another place, or a rival's next story fight, is its own battle |
| Starter-dependent teams | `when: {starter: "tepig"}` |
| Double battles | `battleType: "double"` on the team, so a rematch can differ from the first fight. One person with one team has one entry in `trainers`; two people have two, each with their own teams. No stated type means no field, never "single". A false pret flag gives `single` only when there is one opponent |
| Z-A's 3,557 trainers | all but `00_test_data` ship. Rows equal in everything but ID become one team with several `sourceIds`, which leaves about 3,190. The 20 `dim_rank` groups become `pools` and go in the Mega Dimension file; the rest go in the Z-A file, except a row whose joined page names Mega Dimension |

Example, a Generation 5 Biker on two difficulties:

```json
{ "id": "unova-route-9-biker-zeke", "games": ["black-2", "white-2"], "location": "unova-route-9",
  "trainers": [{ "class": "biker", "name": "Zeke", "teams": [
    { "when": { "difficulty": "easy" }, "prize": { "amount": 1248, "currency": "pokedollar" }, "members": [{ "forme": "pawniard", "level": 39, "gender": "M" }] },
    { "when": { "difficulty": "challenge" }, "prize": { "amount": 1504, "currency": "pokedollar" }, "members": [{ "forme": "pawniard", "level": 47, "gender": "M" }] },
    { "prize": { "amount": 1376, "currency": "pokedollar" }, "members": [{ "forme": "pawniard", "level": 43, "gender": "M" }] }
  ] }] }
```

### Sources

| Source | Supplies |
| --- | --- |
| Bulbapedia location tables, all games: 9,476 rows, 608 pages | class, name, place, prize, forme, level, gender, held item |
| Bulbapedia team blocks for bosses, rivals and partners: 7,106 blocks, 4,535 distinct | the same, plus ability, moves, Tera type and conditions |
| pret, Generations 1 to 4: Red, Blue, Yellow, Gold, Silver, Crystal, Ruby, Sapphire, Emerald, FireRed, LeafGreen, Diamond, Pearl, Platinum, HeartGold and SoulSilver | what Bulbapedia lacks: items the trainer uses, AI flags, double battle flag, IVs or DVs, moves. Numbers and join keys only, never names |
| za-textport `Raw/trdata_array.json` at `0eb14d7`: 3,557 rows, 8,005 Pokémon | Z-A teams, rank, money rate, Mega and AI flags |

Rules (decided in auto mode):

- **Order.** Bulbapedia first, pret fills holes, and pret's number wins a conflict, as [ticket 016](./016-approved-no-licence-sources.md) says.
- **Joining pret.** By game, class, species and levels, only to add values to a Bulbapedia team. A row that joins nothing, or two things, is reported and does not ship.
- **The same battle on two pages, or in both kinds of table,** becomes one record when every value both state agrees. Otherwise pret decides where it covers the game; after that the character page wins for the team and the location page for the place. Each conflict is recorded, and an unrecorded one fails the build.
- **Z-A names and places** come only from a Bulbapedia block that joins by species and level. A class ID gets a class only when every block joined to it agrees. The ID suffixes for starter, partner and stronger teams go through a checked-in table, each proved by at least one joined block.
- **Conditions** go through a checked-in table and never ship as the page's text. The build fails on one it does not know. If it cannot be expressed, an uncertain value is dropped, and a team whose whole condition is uncertain is left out and listed.
- **IVs and AI flags** ship per game only once the conversion or the flag's meaning is confirmed for that game.
- **`shadow: true`** must match a `ShadowPokemon` row, or it is reported.
- **Coverage** per game is `none`, `partial` or `present`, as for encounters.

**Size:** about 620 KiB compressed, down from ticket 018's 790 KiB ceiling once repeats are merged. Row counts in this ticket are ticket 018's, except the team blocks, which were counted again by a simpler reader. This is an estimate, roughly ±25%, and leaves out what pret adds, which was not measured. Stadium and Battle Revolution blocks are still counted in it. (agent)

### Gaps, for `docs/limitations.md`

- Moves, abilities, IVs, AI flags and used items for ordinary trainers from Generation 5 on, Colosseum, XD, Let's Go, Brilliant Diamond and Shining Pearl. Bulbapedia's location tables do not have them, and pret has no trainer tables for these games. Pokemon-XD-Code has only tool code, no trainer data.
- Battle type wherever neither a page nor pret states it.
- Items a trainer uses where only Bulbapedia's prose names them.
- Z-A: names, classes and places for most rows. In a trial, 265 of 352 Bulbapedia blocks matched 182 of the 3,557 IDs. What `LastHandMega` means is not known: joined blocks do not settle it.
- pret rows that join no Bulbapedia row, and AI flags whose meaning is not confirmed.
- About 720 location rows and 140 team blocks that ticket 018's reader could not parse. The simpler recount here failed on 416 blocks, so 140 is the better reader's figure and not a ceiling. The build must read them or list them.
- Random facility pools, such as the Battle Frontier's, until a new research ticket sizes and sources them: "Battle facility pools". Platinum's are in pret (315 trainers, 951 Pokémon sets).

### Not shipped

| Item | Reason |
| --- | --- |
| Stadium, Stadium 2 and Battle Revolution teams | not pkdex games |
| Nicknames of trainers' Pokémon | nearly all are in Stadium |
| Max Moves | worked out from the moves and types |
| Trainer dialogue, page notes, picture names | text, or not data pkdex holds |
| Trainer names in pret and za-textport | ADR 0005 bars names from both |
