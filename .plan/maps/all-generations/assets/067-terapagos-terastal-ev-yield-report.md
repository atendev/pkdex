# Ticket 067: Check Terapagos-Terastal's current EV yield. Decision report

## Result

Keep PokeAPI's value: 2 Defense and 2 Sp. Def, a total of 4. No shipped data, schema or exception changes. One cited golden fact pins the value.

## Decisions

| Question | Options | Choice | Who | Reason |
| --- | --- | --- | --- | --- |
| Is the total of 4 right? | keep; record a PokeAPI error | keep | main thread | The Scarlet and Violet personal table (PKHeX `e5c4bef4`) and Pokémon Database both give 2 Defense and 2 Sp. Def. |
| Which source settles it? | fan sites only; game-file dump plus one fan site | dump plus Pokémon Database | main thread | Bulbapedia answered the page fetch with 403. A search summary said it agrees, but the page was not read, so it is not cited. |
| Change anything in the repo? | ticket answer only; add a golden fact | add the fact | main thread | `tests/golden/history-facts.json` already pins cited values, and the build gate reads it. A later upstream change then fails the build. |
| Which group does the fact read? | the snapshot; `scarlet-violet` | the snapshot (`vg: ""`) | main thread | The ticket asks for the current yield. |

## Evidence not in the ticket

- Decoding all 1424 table entries gives these yield totals: 0 on one entry, 1 on 426, 2 on 600, 3 on 396 and 4 on one (entry 1422).
- Controls from the same decode: Bulbasaur 1 Sp. Atk, Pikachu 2 Speed, Alakazam 3 Sp. Atk, Delcatty 1 HP and 1 Speed.
- The fixture build ships `{ def: 2, spd: 2 }` for `terapagos-terastal`. With the fact's `spd` set to 1 it fails with `history:facts`.
- Checks: 1111 tests pass, 12 skipped, 0 fail. Typecheck, schema fingerprint and docs check pass.

## Audit

Council, full three seats, round 1: APPROVE. Claude 8, Gemini 10, GPT 9.

Declined minor problems, both from the Claude seat only:

1. The ticket states 1422 is the only entry totalling 4 without the scan output. Declined: the ticket gives the decode, and the counts are listed above.
2. Pokémon Database agrees with PokeAPI but is a secondary source. Declined: the game-file table carries the answer.

## Gates

Commit gate and CI were skipped under wayfinder-master rules. The master runs CI on the merged batch. No Jev audit, as the brief says.
