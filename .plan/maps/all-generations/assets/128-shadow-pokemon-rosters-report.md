# Shadow Pokémon rosters: decision report (ticket 128)

`Forme.shadowPokemon` ships 134 rows (51 Colosseum, of which 3 e-Reader, and 83 XD) from Bulbapedia's List of Shadow Pokémon, checked against PKHeX's encounter lists.

## The XD rows where the sources differ

Almar's gives three Shadow moves and one normal move in slot 4, with three purification moves. Bulbapedia gives a fourth Shadow move there, and lists Almar's normal move as its fourth purification move. The purified set is the same either way, so PKHeX cannot say which side is right. Bulbapedia's row ships.

| Pokémon | Almar's fourth move | Shipped fourth move (purifies into Almar's move) |
|---|---|---|
| Electabuzz | Thunderbolt | Shadow Storm |
| Swellow | Facade | Shadow Mist |
| Lugia | Hydro Pump | Shadow Storm |
| Zapdos | Thunderbolt | Shadow Rush |
| Moltres | Flamethrower | Shadow Rush |
| Articuno | Ice Beam | Shadow Rush |
| Tauros | Body Slam | Shadow Sky |
| Rhydon | Earthquake | Shadow Hold |
| Exeggutor | Ancient Power | Shadow End |
| Dragonite | Earthquake | Shadow Storm |

Togepi: Almar's gives level 30, Bulbapedia and PKHeX 25 (shipped). Its two normal moves and two purification moves are swapped between Almar's (moves Tri Attack and Follow Me) and Bulbapedia (moves Ancient Power and Helping Hand, shipped). PKHeX holds only the purified set, which both match.

The ticket names the split as Almar's against Altissimo. Nothing is extracted from Altissimo (ADR 0005), so this table compares Almar's with Bulbapedia. Earlier research (`batch-b-orre-report.md`) records 10 XD rows on the fourth move and Togepi's level, which matches the count here; Altissimo's values were not re-read.

## Decisions

| Question | Options | Choice | Who | Audit |
|---|---|---|---|---|
| Where the record lives | on the forme; a new top-level record; on encounters | `Forme.shadowPokemon`, base forme | implementer | approved |
| Which source fills it | Bulbapedia; Almar's | Bulbapedia; Almar's differences are build reports | implementer | approved |
| What a PKHeX disagreement does | report; fail | fail the build (level, heart gauge, purified moves, species set) | implementer | approved |
| Japanese e-Reader rows | ship; drop | ship 3 rows with `eReader`; their heart gauge has no PKHeX check | implementer | approved |
| Suicune's Deep Colosseum Hydro Pump | ship a variant; drop | not shipped, reported | implementer | approved |
| PKHeX's second Murkrow entry (gauge 7000) | ship; ignore | ignored | implementer | approved |

No higher tier holds the Shadow moves or the catch rate, so those are checked only against Almar's (the same tier). Colosseum's catch rate is Bulbapedia alone.

## Audit

Two seats (claude, gemini); gpt was left out because Copilot had 17 credits. Scores are in the ticket's Answer.

Declined minor points:

- Bulbapedia rows Almar's lacks are not reported: the only extra rows are the 3 e-Reader ones.
- An extra purification value passes as a report when another PKHeX entry holds it: this is the documented Suicune case.
- The 10-row count was not visible in the audited diff: the table above lists the rows, read from the pinned fixtures.

Rebutted: the comment that e-Reader entries give no heart gauge is correct; all 3 carry `heartGauge` 0.

## Gates

Commit gate skipped as the parent told (commit every time). CI not run; the master runs it.
