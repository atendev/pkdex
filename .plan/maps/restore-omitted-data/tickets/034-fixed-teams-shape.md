---
type: grilling
blocked_by: [030-fixed-facility-teams]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T03:03:06Z
assets: [../assets/034-fixed-teams-shape-report.md]
---

# How rental teams, random rosters, Pyramid items and Japanese tower rows ship

## Question

What shape do the rental teams, random rosters, Pyramid item tables and Japanese-version tower rows found by [ticket 030](./030-fixed-facility-teams.md) take, and which pret tower fields does ADR 0005 add?

## Done when

- [x] Record shapes chosen
- [x] ADR 0005 wording settled

## Answer

Leon's rosters, the rental teams and the Pyramid item tables go into two pool files that [ticket 029](./029-battle-facility-pool-shape.md) already planned. World Tournament lists and the Japanese-version tower rows stay [ticket 019](./019-trainer-records.md) trainer battles, with a few new fields. [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) names both pret tower files and their fields. Every choice was made in auto mode on 2026-12-27: (decided in auto mode) by the grilling stand-in, or (agent) while writing up. Options and checks: [report](../assets/034-fixed-teams-shape-report.md). Terms are in `CONTEXT.md`.

### The border between the two shapes (decided in auto mode)

A list that belongs to one known opponent is a trainer battle, even if the opponent brings only some of it. A list whose sets are shared with the rest of the facility is a pool. This replaces ticket 029's sentence that sends every random draw to the pools.

### Leon's rosters: `battle-tower-sword-shield` (decided in auto mode)

His 98 rows are 39 sets, and all 39 are already in that file's 922-row source. Only which tier uses which set is new. Each of the five tiers is one pool:

```json
{ "trainers": [{ "class": "pokemon-trainer", "name": "Leon", "ranks": { "min": 3, "max": 3 },
    "battles": [{ "last": "only" }], "dynamaxes": ["charizard-gmax"] }],
  "picks": { "single": 3, "double": 4 }, "always": ["charizard-1"], "sets": ["charizard-1", "rhyperior-1", "seismitoad-1"] }
```

| Field | Meaning |
| --- | --- |
| `picks?` on a pool | how many Pokémon the opponent brings: a number, or an object by battle type |
| `always?` on a pool | keys of sets that are always brought. It does not say they are sent out first |
| `dynamaxes` | a Gigantamax forme ID means the Pokémon Gigantamaxes; any other ID means it Dynamaxes |
| `battles[].every?` | the trainer appears each time this many battles are won. `min` becomes optional |

- The first four pools have `ranks` 3, 6, 9 and 10 and `last: "only"`: the last battle before the next tier. The fifth has the top rank and `battles: [{ "every": 10 }]`, counted in wins at that rank. The source's MAX is rank 11, because the page counts eleven ranks. (agent, for the number)
- The page puts every battle under Flat Rules. Bulbapedia's [Flat Battle](https://bulbapedia.bulbagarden.net/wiki/Flat_Battle) table gives those as 3 Pokémon in a Single Battle and 4 in a Double Battle. Its column is for Generations 5 and 6, and no allowed source we checked restates it for Sword and Shield. (agent, after the audit)
- Two sets, a Seismitoad and a Mr. Rime, have EVs that differ between tiers on Leon's page. The 922-row list agrees with one version of each, so its value ships and both cases are recorded.

### Rental teams: the same file (decided in auto mode)

One pool, `{ "rental": true, "teams": [{ "name": "Basic Team", "sets": [six keys] }] }`, with the five teams. `name?` is new on a team. The 30 sets join the file's `sets` with a new `dynamaxLevel?` (10). `nature` and `evs` are left out: the page says only that natures are neutral, and gives no EVs.

### World Tournament lists: trainer battles (decided in auto mode)

- `picks` on a team is a number, or an object by battle type: `{ "single": 3, "double": 4, "rotation": 4, "triple": 6 }`. The object is allowed only on a team without `battleType`.
- `leads?` is one forme ID: the Pokémon always sent out first.
- A level 25 and a level 50 version of a list are two whole teams.

### New `when` keys on a trainer's team (decided in auto mode)

| Key | Meaning |
| --- | --- |
| `course` | a facility's mode: `normal`, `variety`, `unique`, `expert` in Trainer Hill; `single`, `double`, `knockout`, `mixed` in Trainer Tower. Same name as in the pools |
| `tournament` | slug of a World Tournament tournament, such as `driftveil` |
| `floors` | `{min, max}`, as in the pools |

`course` and `tournament` take one value or a list, so an identical team is written once. Each value needs a row in the checked-in condition table. The modes of one trainer are teams of one battle, and `area` is left out when the floor differs between them. (agent, for the last sentence)

### Japanese-version tower rows (decided in auto mode)

All 14 ship. `edition?` on a trainer battle is `japan` or `international`: the edition whose cartridge holds the battle. Left out means every edition. The 32 international Trainer Hill rows and 52 Trainer Tower rows get `international`, and the field text says a Japanese game could load those teams from e-Reader cards.

| Rows | Count | Notes |
| --- | --- | --- |
| Trainer Hill, default | 4 | pret adds moves and training |
| Trainer Hill, replacement | 4 | `condition: { "eReaderCards": 1 }`, or 3, 5 or 7: the number of cards scanned. No moves in any source |
| Trainer Tower, default | 6 | class, species and gender only. No English name exists, so `name` is left out and the ID is the class plus a fixed number |

[Ticket 030](./030-fixed-facility-teams.md) counted ten Trainer Tower rows here. Four of them are ordinary trainers outside the tower, Rodette and Dario twice each, and get no `edition`.

### Pyramid items: `battle-frontier-emerald` (decided in auto mode)

`pyramidItems: { rounds, floorChances, pickupChances, roundsAfterLast: { floor: "wrap", pickup: "last" } }`

- `rounds` is 20 lists of ten item IDs, for rounds 1 to 20. `floorChances` is 7 lists of ten percentages, for floors 1 to 7. `pickupChances` is one list of ten. A chance belongs to the item at the same position.
- After round 20 the floor items start again at round 1, and Pickup keeps round 20's items. Level 50 and Open Level share the tables.
- The build fails if a chance row does not total 100, or if a cell differs from pret.

### pret's tower fields (decided in auto mode)

- **Ship:** moves, held item, IVs, EVs, nature, the ability the ability number resolves to, and a new `friendship?` on a member, which sets the power of Return and Frustration.
- **Only a check:** the personality value and trainer ID. They give the nature, and must agree with Bulbapedia's gender and shininess.
- **Not taken:** level, which the game replaces with the player's highest, and names, nicknames and speech.
- **Join:** mode, floor, class and species, in any member order, to exactly one pret team, using only the Pokémon the game's slot tables pick for that floor. The usual join by level cannot work here. If two teams on a floor still tie, held items decide. (agent, after the audit)
- **Class:** pret's class number is read only to pick a class Bulbapedia already names, through a checked-in table. Some names cover two pret classes, one per gender, such as Swimmer.
- **Held item differs:** pret's ships and `exceptions/history-conflicts.json` records it, as ADR 0005 already rules for pret.
- **No match:** the row ships from Bulbapedia alone and is reported.

In a trial, all 36 joinable Trainer Hill rows and all 52 international Trainer Tower rows matched one team each. Held items decided one pair, Kimberly and Francisco in Variety Mode. Held items differ in two rows, both on floor 7 of Knockout Mode:

| Trainer | Bulbapedia | pret, ships |
| --- | --- | --- |
| Priscilla's Goldeen | Apicot Berry | Sitrus Berry |
| Charlotte's Qwilfish | Persim Berry | Quick Claw |

The page gives both as male. pret's picked Pokémon are male, and the ones holding the page's items are female, so the page's items are the error.

**Size:** about 3 KiB compressed for Leon, the rentals and the Pyramid tables, from ticket 030's 3.3 KiB. The tower rows and World Tournament lists were already counted there. (agent, estimate)

### Excluded

Pyramid items as `ItemPickup` rows, because they cannot leave the Pyramid; a file of its own for rentals or Pyramid items; a `gigantamax` flag beside `dynamaxes`.

### Gaps, for `docs/limitations.md`

- Rental natures and EVs.
- Moves of the 4 replacement and 6 default Japanese trainers, and the 6's names and items.
- Trainer Hill pairs marked "potential" double battle ship as two battles, without saying they can join up. Ordinary trainers have the same gap. (agent)

## Handoff

Branch `t3/fixed-teams-auto-mode-shape`, answer first committed at 07ba1d2. The answer, report, ADR 0005 update, `CONTEXT.md` terms and pointers in tickets 019 and 029 are written. Until round 2 approves, this ticket is not settled. The owner gave no answers; the stand-in's are in the report.

**Round 1 (last round used: 1 of 5).** claude claude-opus-5-6 DISAPPROVE 6; gemini gemini-4-neon DISAPPROVE 6; gpt skipped (Copilot credits 17 <= 20). Nothing declined or rebutted. No fix is made yet.

| # | Seat | Kind | Problem and planned fix |
| --- | --- | --- | --- |
| 1 | claude (blocking), gemini (minor) | blocking | The two Mixed Mode rows do join pret; their two Pokémon are in the other order. Remove that gap, and say the join ignores member order |
| 2 | claude (minor), gemini (blocking) | blocking | The join must also use mode and floor, in the ticket and ADR 0005. Correct the trial figures in ticket and report |
| 3 | gemini | blocking | `picks: 3` for Leon is wrong in Double Battles, said to be 4. Use the object by battle type. Leon's page does not state 4: find a source first |
| 4 | gemini | blocking | ADR 0005 must allow reading the trainer class number, through a checked-in table, as the facility update does |
| 5 | gemini | minor | `leads`: say it is one forme ID |
| 6 | gemini | minor | Ticket 019's pointer: add `eReaderCards` |

**New trial, with mode and floor fixed and order ignored:** 50 of 52 match exactly one team, all 12 Mixed rows included. The misses are now Knockout Mode floor 7, Priscilla (Tuber) and Charlotte (Lady). Priscilla's team matched pret on some floor when the floor was not fixed, so check for a page error or a floor mix-up before calling it a gap. 32 classes were matched; Swimmer, Cool Trainer and Pokemon Ranger each cover two pret classes, by gender.

**Left, in order:** check the two misses, fix 1 to 6, run round 2 with both seats, fill in the report's Audit, delete this section, commit, push, return `DONE`. No tickets surfaced.

**Decisions line:** Leon's rosters, the rental teams and Pyramid items join two pool files; World Tournament lists and all 14 Japanese tower rows are trainer battles, marked by `edition`; ADR 0005 names pret's tower fields; about 3 KiB compressed (estimate).

**Read first:** this ticket, its report, the last section of ADR 0005. Downloaded pages and the trial script `join3.py` (run it inside `src/`) are in `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-303b8e36-73ae4143fa6d3573/5137305c-e662-47f0-88e4-4d39ebc11181/scratchpad/`.
