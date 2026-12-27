# Z-A move cooldown unit: what outside sources state

Read 2026-12-23. The dump's side is in [151-za-cooldown-unit-dump.md](./151-za-cooldown-unit-dump.md). None of these sources is a build input, and no value is taken from them.

## The answer: seconds

The strongest source is Lusamine's gist "LZA 2.0.0 - Move Cooldown Calculation", a disassembly of the game: <https://gist.github.com/Lusamine/4658887c1df5edbb656e58398e9411cb> (raw file fetched and searched).

- "the move will use the full cooldown visible on the information screen" (Speed too low for a reduction).
- "Absol is using Perish Song which has a base cooldown of 20 seconds." The assembly loads `s4 = 20 (base cooldown)`. The dump's `WazaRecastTime` for Perish Song (`WazaId` 195) is 20.
- Speed over 25 is divided by -100, multiplied by 3 and added to the base, floored at 3. That is 0.03 s per point.
- "My testing was on a Switch 1 which runs at 30 FPS. I observed that each update decreases the cooldown by 1/30th of a second." Observed values: 5.5999994, 5.566666, 5.533333.
- Drowsy halves the decrement (1/60 s per frame).

## Supporting

- Smogon "Legends: Z-A Mechanics Research", Anubis, post #110, <https://www.smogon.com/forums/posts/10826737> (page fetched and searched): "an initial cooldown of 0x40b33332 = 5.5999994 seconds", with the same steps. It points to the gist, so it is the same analysis, not a second one.
- Same thread, Vinc2612, post #28, <https://www.smogon.com/forums/posts/10751748> (page fetched and searched): a timed test. "I tried moves of base reload 3, 6, 9, 12, 15 and 20 to the slowest Quick Attack user and 7 Pokémon with a speed stat multiple of 50. Up there is the table (I estimated my error margin to be +/- 0.3s)." and "It is most likely -0.03s/point from the 26th one." The table and graph are images and were not read. This is the one check by another author.
- Same thread, Vinc2612, post #74, <https://www.smogon.com/forums/posts/10761213> (page fetched and searched): "it will use the default cooldown (10s for Stone Edge, 7 for Brick Break and Ice Punch)". The dump holds 10, 7 and 7.
- Same thread, Anubis, post #75, <https://www.smogon.com/forums/posts/10765766> (page fetched and searched): "25 speed using a 6 second cooldown move starts with a cooldown of exactly 6 seconds", and the stored value was watched going "5.97 -> 5.9366665 -> 5.903333". Same author as #110.

## Not settling it

- Official pages read (Nintendo's "12 tips and tricks", legends.pokemon.com gameplay) state no unit.
- Serebii's Plus Move table has a "Cooldown" column with no unit.
- Rotom Labs' calculator (<https://rotomlabs.net/legends-z-a/move-cooldown>) converts to frames at an assumed 30 FPS; Dittobase labels base cooldown "20s". Neither cites a source of its own for the unit.
- Bulbapedia's battle and Cooldown pages answered HTTP 403 and were not read.

## Open

- No official statement of the unit.
- The number is the base cooldown. Speed (and Drowsy) change how long the wait lasts in play.
- The analysis is of version 2.0.0; its author reports no earlier change. The dump pkdex reads is 2.0.2.
- Variant rows (Plus Move, Rogue) were not tested separately. They are the same column of the same table, so the same unit is an inference.
