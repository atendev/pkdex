# Decision report: places, encounters and prices to add

Ticket: [012](../tickets/012-places-encounters-prices.md). Auto mode was turned on before any question reached the owner, so no answer here is the owner's. An `opus` grilling stand-in answered one round of 17 questions on 2026-12-27. It marked none as needing the user.

## Decisions by the grilling stand-in

| Question | Options | Choice |
| --- | --- | --- |
| PKHeX C# tables | read numbers; leave out | read |
| One-time Pokémon | own record; plain encounter rows | own record, overlap stated, one `ivs` field |
| Spawns with no percent rate | widen `WildPlace` and `WildZone`; make `Encounter.rate` optional | widen; the second breaks the type for users |
| Seven Paldea places | own locations; skip | own locations, with a check |
| Raids and event outbreaks | all; permanent only; none | all. **Against the agent's recommendation** of permanent only: a missing date is no reason to drop sourced rows |
| Pokéwalker, Dream World, Dream Radar, Ranch | ship; skip | ship |
| DLC prices | game's row covers DLC; direct values only | covers |
| Shops | record for every game; fill `price` only | record, structured conditions |
| Generation 1 to 3 prices | Bulbapedia with pret as check; new base price field | the first |
| Items on the ground | all games; Paldea only; skip | all games, no `machine` field |
| Trainers | all games; rule out; Paldea only | all games, own folder, own ticket |
| Grand Underground levels | one lookup table; on each row | one table |
| 14.3% rates and Solaceon Ruins | drop; ship | ship |
| PokeAPI holes | fill from Bulbapedia | agreed, differences reported |
| 137 Arceus items | records with names | agreed, four settled one by one |
| Let's Go and Arceus held items | gap; ship | gap |
| Shadow variants | second rows | agreed |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| Where the 14.3% values go | `rareShare` on the zone row | Ticket 156 shows the rare rows sum to 100 per cave, so seven at 14.3% are shares of the rare spawns, not rates |
| Fixed spawns in Paldea | Serebii's rows stay, PKHeX checks and adds | Shipped data keeps its source (ticket 016) |
| Ordinary Sword and Shield dens, Max Lair | ship in `Raid` beside PokeAPI's rows (changed after audit round 1) | PokeAPI has their places and levels, not stars, Gigantamax, IVs, ability or Max Lair moves |
| Generation 3 events and New York eggs | with the Wonder Cards | same subject |
| Colosseum and XD prices | Almar's stay | ticket 016 |
| Champions prices, first lineup, teams and gifts | ship | Bulbapedia has the tables, and ticket 016 lets Serebii fill the gifts |
| Category of the new Arceus items | an existing PokeAPI category, in a checked-in table | the field is required, and drop materials already do this |
| Raid weights | ship `weight` with its `total` | a weight means nothing without its pool |
| Shadow Pokémon rematch | from PokeAPI only | PKHeX says it only in a comment |
| Size | new research ticket | nothing was measured, and the destination asks for a size |

## Checks run

- PokeAPI's `encounters.csv` at `acf7a9d3`, counted by game and method: trades, gifts and statics are there for every main game up to Sword and Shield, except trades in X, Y, Omega Ruby and Alpha Sapphire.
- The same file has `max-raid` rows for Sword, Shield and both DLCs (4,245 for Sword) and 270 `dynamax-adventure` rows for each Crown Tundra game. XD has 9 `pokespot` rows. Colosseum has 28 `snag-rematch` rows, Suicune's among them and Murkrow's not.
- PKHeX at `cd20cbe`: rows sampled in six encounter tables. Colosseum has Suicune three times and Murkrow twice, and no other Shadow Pokémon differs between its rows in gauge, level or moves.
- PKHeX record classes and files for raids and outbreaks, decoded in a scratch script: the outbreak file's place bits give 75 location numbers, 1,645 records fix a gender and 5,584 name a ribbon or mark. Without the den number, Sword's den rows fall from 2,156 to 1,447. Places were not joined to pkdex locations.
- Bulbapedia's "Shop (Champions)", "Roster Ranch" and "Pokéwalker" (revision 4690198) pages.
- Bulbapedia, through its API: nine pages read. Pages that use each template: `Catch/entry9` 53, `Catch/entryla` 89, `Catch/entryza` 57, `Shopitem` 385, `Itemlist` and `Trainerentry` more than 500 each.
- "List of items by index number in Generation VIII" (revision 4621403) has a row for each of the 137 Arceus numbers.

## Audit

`council-audit`, two seats. GPT was skipped: 17 Copilot credits were left, under the limit of 20.

| Round | Claude (claude-opus-5-6) | Gemini (gemini-4-neon) |
| --- | --- | --- |
| 1 | DISAPPROVE, 6 | DISAPPROVE, 6 |
| 2 | APPROVE, 9 | APPROVE, 9 |

Round 1 found six blocking problems, all fixed: raid fields left out, event outbreak places wrongly listed as a gap, no category for the new Arceus items, Sword and Shield dens left out without proof, Champions prices, Colorful Screw prices and the trainers' source not placed, and a glossary term that contradicted its record. The minor problems were fixed too. None was declined.
