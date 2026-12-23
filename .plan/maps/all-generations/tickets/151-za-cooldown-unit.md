---
type: research
blocked_by: []
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/134-za-plus-and-rogue-move-variants-report.md, ../assets/151-za-cooldown-unit-web.md, ../assets/151-za-cooldown-unit-dump.md, ../assets/151-za-cooldown-unit-report.md]
---

# Settle the unit of the Z-A cooldown

## Question

[Add Legends: Z-A move cooldown values](./126-za-move-cooldowns.md) ships `Move.cooldown` and [Add the Plus Move and Rogue Mega Evolution variants of Z-A moves](./134-za-plus-and-rogue-move-variants.md) ships a cooldown on each variant, but Bulbapedia's page states no unit. Find a source that gives the unit (seconds, frames or turns) and say whether the field's docs can name it.

## Answer

The cooldown is in seconds, on community evidence only (no official source), and the field's docs can name it with that qualifier.

- The za-textport dump does not settle it. `WazaRecastTime` carries no unit, the repo has no schema, and no English text gives one. Its values (integers, 0 to 60) only make seconds likely. ([dump findings](../assets/151-za-cooldown-unit-dump.md))
- A disassembly of the game settles it. Lusamine's gist on version 2.0.0 shows the move's cooldown loaded as a float (Perish Song: 20, the dump's `WazaRecastTime`) and reduced each update by 1/30 s at 30 FPS. Another author's timed test on Smogon (moves of base reload 3 to 20, stated error +/- 0.3 s) suggests a base value in seconds less 0.03 s per Speed point; its result table is an image and was not read. ([outside sources](../assets/151-za-cooldown-unit-web.md))
- The docs should say: the base cooldown in seconds, before Speed and status. Speed above 25 takes 0.03 s per point off, down to 3 s, and Drowsy halves what each update takes off, which doubles the wait. Those rules get no field.
- The source is community analysis, not official and not a build input. The docs must say so. No value is taken from it.
- `plusMove.cooldown` and `rogueMega.cooldown` are the same column of the same table (rows numbered 1000 and 2000 above the base move, `scripts/history/zaTextportSource.ts`), so seconds is an inference for them. Their docs already say "the unit of `Move.cooldown`", and the follow-up keeps that wording.
- Excluded: the units of `duration` and `range`. Nothing read here states them.

Surfaced: Name seconds as the unit of the Z-A cooldown in the docs.

Council: round 3 approved, claude 8, gemini 9 (gpt skipped). Three minor problems declined. [Report](../assets/151-za-cooldown-unit-report.md).

Timing: wall 7m, active 6m, user 0s, wait 1m, blocked 0s | research 7m | tools 93 (46 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 140k | cost $1.07 sonnet-5-6 + $0.07 haiku-5-5
