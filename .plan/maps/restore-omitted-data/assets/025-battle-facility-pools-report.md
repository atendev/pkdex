# Battle facility pools: decision report

Auto mode, child of wayfinder-master, 2026-12-27. Findings: [025-battle-facility-pools.md](./025-battle-facility-pools.md).

## Decisions

All by the agent.

| Question | Options | Choice |
| --- | --- | --- |
| Japanese Stadium | add to the total, or list only | list it, leave it out: not an English game |
| Fixed teams (Trainer Hill and Tower, World Tournament, Black Tower bosses, rental teams, Battle Now, Quick Battle, Rank 1 opponents) | count as pools, or as trainer records | trainer records, listed apart and left out of the total |
| Research subagent | start one, or research directly | directly: the brief said to act as it |

## Audit

Council, two seats. The gpt seat was skipped: Copilot had 17 credits left.

| Round | claude (claude-opus-5-6) | gemini (gemini-4-neon) |
| --- | --- | --- |
| 1 | Disapprove, 5 | Disapprove, 6 |
| 2 | Approve, 9 | Approve, 8 |

Fixed after round 1: added the Legends: Arceus Eternal Battle Reverie pool and Platinum's Battle Hall source; cited why ordinary Black Tower and White Treehollow pools cannot be had; recorded Bulbapedia-first source order; corrected totals; confirmed Arcade and Castle use the Frontier tables; added the fields each source gives. After round 2: joined a split table row.

Declined: none.

## Limits

- Sizes are compressed measurements of throwaway record shapes, not the final shape.
- The two sources' values were not compared, except the counts for Crystal.
- The first Bulbapedia reads waited 0.6 seconds between requests instead of 5; later reads waited 5.
