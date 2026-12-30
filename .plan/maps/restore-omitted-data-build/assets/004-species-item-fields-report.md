# Decision report: the new species, forme, item and nature facts

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Split the ticket? | one ticket, or appearances and Pokéathlon stats apart | split into ticket 036 | owner, 2026-12-29 |
| Should `fling` count as coming only from `@pkmn`? | keep the check, or drop `fling` from it | dropped, because PokeAPI fills it | auto mode |
| Where is `switchableAppearances` written? | here, or ticket 036 | ticket 036 | auto mode |
| Rerun `fixtures:trim`? | rerun, or commit only this ticket's three fixtures | not rerun: the source cache misses a Bulbapedia response the master build asks for | auto mode |
| Golden items that need rows the trimmed set lacks | fail, or skip in `items.test.ts` | five skipped there; the fixture build checks them | auto mode |
| `flower-sweet` conflict entry | with or without `winner` | without | auto mode |
| Male-only hidden ability before Gen 5 | follow `@pkmn`'s inherited flag, or Gen 5 only | Gen 5 only, as ticket 009 says | agent |
| Source tag of `Item.fling` | `pkmn`, or `pkmn > pokeapi` | `pkmn > pokeapi`, as ticket 009 says | agent |
| Type of `SimulatorEncounter.hiddenAbility` | `boolean`, or `true` or left out | `true` or left out | agent, from the council |
| Golden records for history fields | change what golden forme files hold, or add history facts | facts in `tests/golden/history-facts.json` | agent |
| New lines in `LICENSE-DATA`? | add, or none | none: it holds licence texts, and no source is new | agent |

## Audit

Council, approved in round 2. `gpt` was skipped (Copilot credits 17).

| Seat | Round 1 | Round 2 |
| --- | --- | --- |
| claude (claude-opus-5-6) | disapprove, 7 | approve, 9 |
| gemini (gemini-4-neon) | disapprove, 7 | approve, 10 |

Blocking and fixed: no golden record for `hiddenAbilityMaleOnly` (both) or for an appearance's `eventOnly` (gemini).

Minor and fixed: `maxEggMoves` without a golden record, counts not asserted, `hiddenAbility` typed `boolean`, filled `fling` history not pinned. None declined.
