# Say which edition card trainers and other lists belong to: decision report

Auto mode, as a child of a wayfinder-master. "Stand-in" is the grilling subagent that answers for the owner.

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| What `edition` means for a list outside the cartridge | cartridge only; also the card's or download's release | also the release | stand-in |
| Values for cards | by release, or all `japan` | by release, as in the ticket's Answer | stand-in |
| A Gym Leader with one Japan-only list | second battle; `edition` on a team; docs only | `edition` on a team, as `games` works | stand-in |
| One list in tournaments of two editions | merge; keep two teams | two teams. None exists today | stand-in |
| You Challenge the Unova League Too! | `japan`; gap; a `korea` value | gap | stand-in |
| How the build knows | page-name rules; checked-in table | table, and a missing entry fails the build | stand-in |
| Entries of the table that match nothing | fail the build; fail a test | a test, because fixture builds read fewer pages | builder |
| Saying that a battle needs a card | here; new ticket | new ticket, with a line in `docs/limitations.md` | stand-in |
| World Finalist Abel | both editions; `international` | `international`: Japanese games kept his first list | builder, after the audit |

## Sources

Bulbapedia's API, one request for 17 pages on 2027-01-01, made after the other ticket's fetch had ended: Pokémon Battle e, its Series 1, Series 2 and promo pages, Card e Room, Trainer Tower, Trainer Hill, Pokémon World Tournament and World Championships Tournament. That the Unova League download also went to Korea comes from a search result for a Bulbanews page, which was not opened. Serebii's download page, read by a subagent, also lists it under Japan only.

## Checks

- Two full offline builds, before and after, from a copy of the source cache that the live-build ticket had filled. 14,076 battles both times, with the same IDs. Only `edition` differs: `japan` on 545 battles and 12 teams, `international` on 3 battles.
- `bun test tests`: 2,301 pass, 12 skip, 0 fail. This checkout has no built `data/` folder; why each skipped test skips was not looked up. Type check and `bun run docs:check` pass.
- No live build was run.

## For the live-build ticket

Bulbapedia changed the order of a Colosseum team, so a build from today's pages fails until `tables/trainer-ids.json` has the new order for `phenac-city-miror-bpeon-trudly`. For both builds here the entry was added by hand and then removed. It is not committed.

## Audit

Council approved in round 2. `claude` is `claude-opus-5-6`. `gpt` is GitHub Copilot's default model, because `gpt-6.1-sol` is no longer offered. `gemini` was skipped: weekly quota used up.

| Round | claude | gpt |
| --- | --- | --- |
| 1 | disapprove, 7: the Abel list, and a guard in `towerValues.ts` that hid unmatched rows | approve, 9 |
| 2 | approve, 8 | approve, 9 |

Declined, minor: a Japanese facility row whose floor cannot be read would be skipped without a report. No such row exists.
