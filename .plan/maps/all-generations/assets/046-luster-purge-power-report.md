# Decision report: Luster Purge power in Generations 5 to 7

Audit: APPROVE in round 3. claude 8, gemini 8, gpt 9. Rounds: r1 claude 6, gemini 7, gpt 9; r2 claude 8, gemini 8; r3 gpt 9 (confirming).

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | Is there a check source for 70 in Gen 5 to 7? | pret-style decompilation; official data; veekun history; none | Haiku research found no decompilation. The main thread re-opened veekun/pokedex (PokeAPI's ancestor) and read its git history: row 295 is 70 and its rips and Sun/Moon import leave it | main thread |
| 2 | How strong is each group's check? | all "checked"; graded | graded: B/W, X/Y, Sun/Moon checked; B2W2, ORAS, USUM only by the earlier pair | claude and gemini seats forced the downgrade (ORAS, B2W2) |
| 3 | Is the Sun/Moon check independent of Showdown? | assume; prove | importer script 698a2115 loads power from game-extracted moves.yaml; link to CSV commit marked inferred | main thread after claude seat |
| 4 | Where does 95 come from? | recorded value; PokeAPI omission | PokeAPI e5b310ea edited the base without a change row; Mist Ball got one | main thread |
| 5 | Change the Sword/Shield reason ("Showdown alone", ticket 004)? | change; leave and surface | left, surfaced as a ticket | main thread |
| 6 | Change values or winners? | yes; no | no, only the three reasons | main thread |

Declined minor problems: claude: dangling report path in assets (file written after approval); "checked" wording firmer than B/W and X/Y commit-message evidence (the ticket bullet states the basis); Sword/Shield wording (ticket 004, surfaced). gemini: research line 22 omits the X/Y rip from the post-sync list (the table already shows it).
