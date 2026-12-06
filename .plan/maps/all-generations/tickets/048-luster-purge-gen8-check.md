---
type: task
blocked_by: [046-luster-purge-power]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/046-luster-purge-power-report.md, assets/046-luster-purge-power-research.md]
---

# Cite veekun as a check for the Gen 8 Luster Purge power

## Question

[Confirm Luster Purge power in Generations 5 to 7](./046-luster-purge-power.md) found that `veekun/pokedex` also holds 70 after its Sword/Shield import. The Sword/Shield conflict reason in `exceptions/history-conflicts.json` still says Showdown alone backs 70, which [Decide source authority for historical values](./004-source-authority-and-conflicts.md) requires. Cite veekun as a check in that reason, on the same terms as the three reasons the research ticket updated (a check only, nothing copied), and re-word the "Showdown alone" claim, amending the wording rule in 004 and the spec if they repeat it. Keep the value and the winner unchanged.

## Answer

The Sword/Shield reason for Luster Purge power now cites `veekun/pokedex` as a check, on the same terms as the other three reasons: a check only, nothing copied. veekun's `67d9e8a9` "Add Sword/Shield data" rewrites the power of other moves in `moves.csv` with changelog rows for the old values and leaves move 295 at 70 with no change row; `cc483e18` still stores 70. The commit holds only CSV files, so the data it came from, and whether it compared this move, are not shown, and the reason says so. "Showdown alone" is gone from this entry. The value stays 70 and `@pkmn` still wins.

[Decide source authority for historical values](./004-source-authority-and-conflicts.md) line 38 and spec row 86 now keep the "Showdown alone" rule for Grassy Glide, Wicked Blow and Glacial Lance only, and say the Luster Purge reason cites veekun as a check. The three other entries are unchanged.

Council: approved in round 4 (claude 8, gemini 10, gpt 10). Report: [decision report](../assets/048-luster-purge-gen8-check-report.md).

Timing: wall 5m, active 4m, user 0s, wait 32s, blocked 0s | implement 1m, audit 3m (4 rounds) | tools 46 (4 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 124k | cost $1.25 sonnet-5-5 + $0.01 haiku-5-5
