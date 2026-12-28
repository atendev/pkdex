# Create the build map: decision report

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Release | one release; staged releases | one release | owner |
| Licence and limitations docs | one file each; split limitations | one file each | owner |
| New lookup names, `dex.eateries` added | keep; change | keep | owner |
| Ticket list | approve; change | approve | owner |
| How to slice | by data family; by source | by data family, so each ticket ships data with its tests and docs | agent |
| Name for the eateries lookup, left open by ticket 037 | `dex.eateries` | `dex.eateries` | agent, seen by owner |

## Audit

Council passed in round 2. Claude (claude-opus-5-6) 9, Gemini (gemini-4-neon) 10. GPT skipped: 17 Copilot credits left.

Round 1 found missing blockers between build tickets, the missing Pokéwalker same-read check, and the ticket 016 source rule missing from the map Notes. All fixed.

Declined: splitting the trainer and shop tickets further (one seat, minor). A build session hands off at its context limit, so a large ticket costs a handoff, not a failure.
