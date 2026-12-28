# Decision report: Battle Café, Battle Buffet and Food Court rewards

Ticket: [038](../tickets/038-cafe-buffet-rewards.md). Findings: [038-cafe-buffet-rewards.md](./038-cafe-buffet-rewards.md).

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Run a separate research subagent? | subagent; this thread | This thread: the brief made it the research sub-agent | agent (auto mode) |
| Which source for the Café item lists, where they differ? | Bulbapedia; Serebii | Bulbapedia. Serebii may supply numbers only, and its Exp. Candy XL goes against Bulbapedia's item page | agent (auto mode) |
| Café drop odds | estimate; gap | Gap (map Notes: no estimates) | agent (auto mode) |
| Measure the places' trainers here? | here; leave to ticket 019 | Left to ticket 019's records; the ticket asks about rewards | agent (auto mode) |

## Audit

Round 1. claude `claude-opus-5-6[1m]` 8, APPROVE. gemini `gemini-4-neon` 8, APPROVE. gpt skipped: Copilot credits 17. No blocking problems.

| Minor problem | Seats | Result |
| --- | --- | --- |
| Buffet shape lacks the queen rules, servings scale and daily limits | claude, gemini | fixed |
| Food Court shape lacks the daily limit and course unlocks | claude | fixed |
| Food Court `allOneTurn` does not tell a random pick from a game split | gemini | fixed |
| Ticket overstates what Serebii confirms for the Buffet | claude | fixed |
| Berry and dish odds not marked as gaps for `docs/limitations.md` | gemini | fixed |

None declined.
