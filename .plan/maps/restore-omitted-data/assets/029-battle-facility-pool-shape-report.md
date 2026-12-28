# Decision report: how battle facility pools ship

Ticket: [029](../tickets/029-battle-facility-pool-shape.md). Auto mode: a grilling subagent (`opus`) answered one round of 14 questions in the owner's place on 2026-12-27 and marked none as needing the user.

## Decisions by the grilling stand-in

| Question | Options | Choice |
| --- | --- | --- |
| Files | per pool; per version group | per pool, with a generated index: pools cross version groups |
| Top shape | one shape; one per facility; sets inline | one shape. **Changed from the agent's proposal**: streak ranges sit on the trainer and conditions in `when` |
| Set keys | `{forme}-{n}`; positions | keys: positions break silently |
| Brilliant Diamond and Shining Pearl teams | here; trainer battles | here, because one is drawn at random. a second list replaces the agent's nested pair |
| Streaks, ranks, IVs, Dynamax | ship; leave out | ship table values |
| Set fields | ticket 019's names plus three | agreed, with `null` for a stated "no item" |
| Diamond and Pearl natures | file flag; drop; own field | `unusedNature`. **Against the agent's recommendation** of a flag, which a reader of one set would miss |
| 252 or 255 EVs | one rule; 695 entries | one rule, confirmed per game |
| pret-only tents | whole sets; leave out | whole sets, class only by join |
| Pyramid and Pike | same files; encounters | same files, `wild: true` |
| Apprentices | own list; leave out | own list |
| Not shipped | Max Lair, Stadium games, speech, code rules | agreed, plus the two duplicate tables |
| ADR 0005 | new update; edit the trainer update | new update that states its exception |
| Terms | facility set, facility pool | agreed. The old "Pool" becomes "Generator pool" |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| Trainer number | `number`, not the stand-in's `sourceIds` | the IV ranges refer to it, and `sourceIds` is for Z-A only in ticket 019 |
| IVs | a table per file, by trainer number or rank | the Generation 4 page gives other values for the Battle Factory and Battle Hall, so one value per trainer is wrong |
| Apprentice moves | `apprenticeMoves` | pret's table is one yes or no per move, not moves per apprentice |
| Fixed teams, Pyramid items | a new research ticket | not pools, and nobody checked whether ticket 019's sources reach them. Battle Point prizes are `Shop` rows in ticket 012 |

## Checks run

Pages were read through Bulbapedia's API with 5 seconds between requests.

- **Pages ticket 025 did not have** (revision): Battle Tower Pokémon in Diamond and Pearl, Group 1 (4552271; Group 2 seen in search only), and its Trainers (4684400); Battle Tower Trainers in Ruby and Sapphire (4597943); List of wild Pokémon in the Battle Pyramid (4684937); Battle Pike (4630530); Apprentice (4489496); Battle Tent (4663584); Battle Tower (Generation II) (4663520).
- **Emerald trial.** All 882 pret sets join Bulbapedia's list (4601386, 883 rows) on species and moves. Items, natures and move order agree on all 882. EVs differ on 695, always 252 against 255. One extra Bulbapedia row, a Gyarados, is the same set as another with a note.
- **EV code.** pokeemerald `src/pokemon.c`, `CreateMonWithEVSpread`: 510 divided by the number of trained stats. pokeplatinum `src/battle_tower_trainers.c`: the same with a cap per stat, and it keeps the set's nature. Ruby's, Diamond's and HeartGold's code was not read.
- **Size.** 300 Emerald trainers name 13,502 sets by this reader (ticket 025 counted 13,730) in 118 distinct lists. Gzipped: 31.9 KiB with keys, 25.7 with positions, 33.9 with one entry per trainer, 65.1 with sets inline. Streak ranges and IVs were stand-ins.
- **Diamond and Pearl natures.** The statement is Bulbapedia's (page above). It was not checked in pret's code.

## Audit

Two seats. GPT was skipped: Copilot had 17 credits left. Round 1: Claude (claude-opus-5-6) disapproved at 6, Gemini (gemini-4-neon) approved at 8.

| Problem | Seat | Kind | Result |
| --- | --- | --- | --- |
| Pyramid and Pike levels are ranges or relative to the player's level | Claude | blocking | fixed: `level` range and `levelBelow` |
| Restricted Sparring's sets are the opponents', not rentals | Claude | blocking | fixed |
| `ivs` could not hold Emerald's Battle Factory | Claude | blocking | fixed: `battles`, `streakOf`, and a facility on each row |
| High-tier sets never appear at Level 50 in Emerald | Claude | minor | fixed: two pools |
| Battle Pike rates are stated, and had no field | Claude | minor | fixed: `rates` |
| ADR 0005 left out IVs and form numbers | Gemini | minor | fixed |
| `partnerSets` clashed with "Partner trainer" | Gemini | minor | fixed: `secondSets` |
| Stat keys not stated | Gemini | minor | fixed |
| Battle Royal Dome's named ranks | Gemini | minor | fixed: `course` |

Round 2: both seats approved with no problems, Claude (claude-opus-5-6) at 9 and Gemini (gemini-4-neon) at 9. Nothing was declined.
