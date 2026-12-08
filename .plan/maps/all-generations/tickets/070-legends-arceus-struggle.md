---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Check Struggle in the Legends: Arceus move roster

## Question

Check whether the Legends: Arceus move roster holds Struggle. No learnset lists Struggle, so a roster built from learnsets can drop it, as the Let's Go roster would have without its cited entry. Fix the roster if the sources or the game's rules put Struggle in it. Found by [Fix the Let's Go move roster](./060-lets-go-move-roster.md).

## Answer

The roster did not hold Struggle, and now does. PKHeX `MoveInfo8a.cs` leaves unflagged exactly the 176 moves the `gen8legends` learnsets hold plus Struggle (1 PP), so a cited entry in `exceptions/presence-unknown.json` adds it: 177 moves. Struggle's Legends: Arceus values read `no-source` like other moves there. A rule that adds Struggle to every learnset-built roster was excluded.

Council: APPROVE in round 1 (claude 8, gemini 9, gpt 9). Details in the [decision report](../assets/070-legends-arceus-struggle-report.md).

Timing: wall 6m, active 6m, user 0s, wait 3s, blocked 0s | setup 1m, implement 3m, audit 1m (1 round) | tools 60 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 137k | cost $1.61 sonnet-5-5 + $0.01 haiku-5-5
