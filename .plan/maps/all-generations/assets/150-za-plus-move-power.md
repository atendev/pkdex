# Ticket 150 findings: Plus Move power of the 253 damaging Z-A moves

Read 2026-12-16 UTC. Sources: Bulbapedia API (numbers and rules only) and the pinned za-textport dump (`0eb14d7`, `Raw/personal_waza_param_array.json`). PKHeX was searched for the multiplier and has none (see below).

## Rule found

Bulbapedia `Plus Move` (revision 4663448), section Effects: "Super effective Plus Moves deal 30% additional damage; other Plus Moves deal 20% additional damage." It also says a multistrike Plus Move can fire extra projectiles, and that Water Shuriken becomes one projectile "that has the combined power of five". That is a damage multiplier applied in battle, stated as a rule of the Plus Move, and not a property of the power column.

## Checks against the data

- Bulbapedia `List of moves in Pokémon Legends: Z-A` (revision 4682830), read with the repo's `extractZaMoves`: for the 253 damaging Plus rows, page Plus power equals the page's base power times 1.2 exactly in 252. The one other is move 594 (Water Shuriken): base 15, page Plus 90 = 15 x 5 x 1.2.
- Dump `ExtentionType` 1 rows against the move's `ExtentionType` 0 row: 339 of 340 repeat the base `Power`. The one that differs is move 594: base 15, Plus 75 = 15 x 5. This matches the page's "combined power of five" rule with no 1.2 in it.
- So the dump holds the pre-multiplier power, including the one case where the Plus Move changes the power (x5), and the page holds that power times the neutral 1.2. Page and dump agree on every damaging move once the rule is applied: 253 of 253.
- Other columns of the dump's Plus row that differ from base: `IsMamoruEnable` 249 times (the "hit through protection" effect), `Category` 2, `HpRecoverRatio` 6 (the Recover family's 30 to 40 percent), `Power` 1 (594), plus a few rank, crit and drain fields. The variant rows hold the move's own changed parameters, and the damage bonus is not among them.

## Which value is the Plus Move power

This is an inference from the evidence above, since no source states the meaning of the dump's `Power` field for a variant row. It rests on three facts: the dump repeats base power, it differs only where the Plus Move rule changes the power (Water Shuriken), and the page figure equals it times the documented multiplier.

The Plus Move power is the dump's variant-row power. It is the game's data field, is a repeat of the base power except where the move itself changes it (Water Shuriken), and the page's figure is that power times a damage multiplier that depends on the matchup (1.2 neutral, 1.3 super effective). A fixed 1.2 figure is neutral-only and mixes a battle rule into a power field.

## Direct cross-source check

Page Plus power against the dump's `ExtentionType` 1 `Power` times 1.2 (page revision 4682830, dump commit `0eb14d7`): 253 of 253 equal, no exception. Page base power against the dump's `ExtentionType` 0 `Power`: 253 of 253 equal.

## Higher-tier sources searched

- PKHeX (`kwsch/PKHeX`, code search for `PlusMove`, `ExtentionType`): only Plus record legality (`IPlusRecord`, `LegendsZAVerifier`, `PlusRecordApplicator`: which moves a Pokémon may carry as Plus Moves). No damage calculation or power data.
- pret (the Game Boy Advance and DS decompilations) and XD-Code (Colosseum and XD) are decompilations of other games by scope, so they cannot hold Z-A battle rules. No search was run in them.
- za-textport holds the move parameter table and no battle formulas.
So no source above Bulbapedia states the multiplier.

## Count check

Dump, usable moves with an `ExtentionType` 1 row: 340. Base `Power` above 1: 253. Base `Power` of 0 or 1: 87. The page's 253 damaging Plus rows and 87 power-free rows match the dump's split.

## Limit

The 20 and 30 percent figures are a Bulbapedia rule with no pret, PKHeX or dump source. The dump has no column for them. The decision therefore ships the dump power only, and records the multiplier as a cited rule, not as shipped data.

## Meaning for the 253 markers

The `no-source` markers on `Move.plusMove` for the 253 damaging moves are no longer needed: ship `{ power: <dump variant power>, cooldown: <page cooldown> }`. Rule for the build: the page's Plus power must equal the dump's variant-row power times 1.2, else the build fails. That holds for all 253 with no exception, because the dump's variant row for Water Shuriken is already 75. Gap row for the 253 goes. The 7 Rogue markers stay.
