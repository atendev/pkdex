# Ship contest values and berry values by game: decisions

## Building (all decided in auto mode, by the agent)

| Question | Options | Choice |
| --- | --- | --- |
| Where do ORAS move pages come from? | category pages; the numbered `List of moves` table | the table, up to move 621 |
| Is a Berry with a `growthXY` value in BDSP? | yes; decide per page | `buildBerry` treats it as in BDSP |
| Source of curry rarity | each Berry page; the `Berry` page table | the table |
| Spectacular effect spellings | 39 effects as ticket 022 says; merge | 38 spellings merge into 36 effects |
| `dex.contests.get()` | one entry per id; the whole file | the whole file, `undefined` on a view of a game with no system |
| `dex.farmHarvests` outside `legends-arceus` | error; empty | empty |
| A Berry with no PokeAPI size or firmness | marker; omit | omit |
| A pret value that differs from what ships (ticket 022: "its number ships") | substitute pret's number; fail the build | fail the build. Nothing differs at the pins, so substitution code would never run |
| pret check for FireRed | read it; skip | skip: pokefirered has no Berry stat table |
| Pairing Generation 4 moves with ours | by folder name; by place in `generated/moves.txt` | by number, because folders use old names |
| Spectacular effect sentences in the fixture's prose check | shorten; exempt | exempt, as game text (ADR 0008) |

## Audit

Council, three rounds. Seats: claude (opus) and gemini (gemini-4-neon). The gpt seat was skipped: 17 Copilot credits left.

| Problem | Raised by | Status |
| --- | --- | --- |
| Roseli shipped BDSP markers for values its page holds | claude | fixed, with a test on the real page |
| Required limitations entries were missing | both | fixed |
| Missing exception rows in the growth-time check passed silently | gemini | fixed |
| Maranga's own page was untested | both | fixed |
| No direct tests of `dex.contests`, `dex.farmHarvests` or `buildFarmHarvests` | gemini | declined: short reads, covered by type check and the pipeline tests' output check |
| The limitations fix broke the pret-check bullet | both | fixed |

Final round: both approve, 9 out of 10.

## Not done

- The `deslop` pass ran on no part of this diff; context ran short.
- A real build fails on five golden records (venusaur, weakness-policy, macho-brace, antidote, flower-sweet). Commit fe329949, before this ticket, fails on the same five.
