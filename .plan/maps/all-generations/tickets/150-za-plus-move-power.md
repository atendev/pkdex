---
type: research
blocked_by: []
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:56:40Z
assets: [../assets/134-za-plus-and-rogue-move-variants-report.md, ../assets/150-za-plus-move-power.md, ../assets/150-za-plus-move-power-report.md]
---

# Decide the Plus Move power for the 253 damaging Z-A moves

## Question

[Add the Plus Move and Rogue Mega Evolution variants of Z-A moves](./134-za-plus-and-rogue-move-variants.md) ships a Plus Move power only where Bulbapedia and the za-textport dump agree. On all 253 damaging Z-A moves Bulbapedia's Plus power is 1.2 times the dump's variant row, and neither source says which is right, so each ships a `no-source` marker. Find a rule or a higher-tier source that settles which value is the Plus Move power, and say what it means for the 253 markers.

## Answer

The Plus Move power is the dump's variant-row power. The 1.2 is a Plus Move damage rule, not part of the power.

- Bulbapedia's Plus Move page states the rule: other Plus Moves deal 20% additional damage, super effective ones 30%. The list page's Plus power is the dump's variant row times 1.2 for 253 of 253 damaging moves, and its base power equals the dump's base row for 253 of 253. So the two sources do not disagree: the page folds the neutral 1.2 into its figure.
- The dump's variant row is the pre-multiplier power. It repeats the base power in 339 of 340 rows. The one exception is Water Shuriken (move 594): base 15, Plus 75, which is the page rule that it fires one projectile with the combined power of five. The page's 90 is 75 x 1.2. A fixed 1.2 figure holds only for a neutral hit (1.3 when super effective), so it does not belong in a power field.
- That the dump's `Power` means the pre-multiplier power is an inference from those three facts. No source above Bulbapedia states the 20 and 30 percent: PKHeX holds only Plus record legality, and pret and XD-Code cover other games. The multiplier is therefore a cited rule and ships as no data.
- For the 253 markers: they are not needed. A build ticket ships `Move.plusMove` as `{ power: <dump variant power>, cooldown: <page cooldown> }` for the 253 moves, checks the page's Plus power equals the dump's variant power times 1.2 (all 253, no exception), and removes the gap row for the 253. The 7 Rogue markers stay. The 1.2 and 1.3 multipliers go in a docs limitation, not in the data.
- Findings: [150-za-plus-move-power.md](../assets/150-za-plus-move-power.md). Report: [150-za-plus-move-power-report.md](../assets/150-za-plus-move-power-report.md).

Timing: wall 4m, active 4m, user 0s, wait 29s, blocked 0s | setup 4m | tools 49 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 117k | cost $1.35 sonnet-5-5 + $0.01 haiku-5-5
