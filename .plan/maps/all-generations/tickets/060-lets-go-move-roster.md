---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Fix the Let's Go move roster

## Question

The Let's Go move roster lists 724 moves, including Fling and Natural Gift. Fix it so it lists only the moves in Let's Go. Surfaced by [Build ability and item history](./029-ability-item-history.md).

## Answer

Built. Let's Go lists a move when the `@pkmn/mods` gen7letsgo learnsets hold it, plus Struggle through a cited entry in `exceptions/presence-unknown.json`: 227 moves instead of 724, without Fling or Natural Gift, so Let's Go items read `fling` as `did-not-exist`. A new `presence:lets-go-listing` check fails when PokeAPI teaches a move the roster lacks. A hand-written move list was excluded.

Council: APPROVE in round 1 (claude 8, gemini 10, gpt 9). Details in the [decision report](../assets/060-lets-go-move-roster-report.md).

Timing: wall 8m, active 8m, user 0s, wait 45s, blocked 0s | setup 1m, implement 4m, audit 2m (1 round) | tools 69 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 146k | cost $1.69 sonnet-5-5 + $0.01 haiku-5-5
