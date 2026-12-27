# Z-A move cooldown unit: what za-textport settles

Source: projectpokemon/za-textport @ 0eb14d75de5282f33b783854e1a5aca8c168d83c (Update to 2.0.2). Blobless depth-1 clone in the session scratchpad. Nothing from the repo was executed.

## Stated by the dump

- No README, schema, or doc file in the repo. Top-level non-data files are only `LICENSE` and `.gitattributes`.
- `Raw/waza_param_array.json` holds 908 move-param rows, each with a `WazaId` key (keys listed at line 1-47 region; row example at lines 47-66). The `.x.txt` TSV (`Raw/waza_param_array.x.txt`, line 1 header) has the same 908 rows and the same `WazaRecastTime` values. No unit is written in either file.
- Field names that carry a unit: `ChargeFrame`, `AttackLoopFrame` (both "Frame"). `WazaRecastTime` and `EffectTime` carry no unit suffix.
- English text has no move cooldown description. `English/abilities.txt:60` only matches "cast" inside "Forecast". `English/ZukanA.txt:257` and `:1082` use "second(s)" in Pokedex flavor text about Pokemon speed, not move cooldowns. No `English/*.txt` mentions cooldown, recast, or a wait time in seconds, frames, or turns.

## Value distributions (computed from the JSON, verified against the TSV)

- `WazaRecastTime`: all integers, range 0 to 60. Most common: 0 (177 rows), 6 (135), 10 (131), 8 (121), 12 (87), 7 (83). Median 8. Values 30 and 60 are rare (5 and 2 rows). Example rows: line 66 (value 7, WazaId 7), line 9657 (value 30, WazaId 601), line 10394 (value 60, WazaId 748).
- `ChargeFrame`: integers 0 to 500, median 15, mostly multiples of 5 (10 appears 175 times, 20 appears 147 times).
- `AttackLoopFrame`: integers 0 to 380, median 20 (line 49 for WazaId 7 has 20).
- `EffectTime`: 0 to 45, median 0 (677 rows are 0). Six rows are non-integer, e.g. line 8223 (value 5.1, WazaId 527) and line 9822 (value 4.5, WazaId 612).
- `ImpactMotionSpeed` and `PlayedMotionSpeed`: multipliers (0 to 2), not time.

## Mapping WazaId to move name (inferred)

`English/moves.txt` line 1 is a placeholder; WazaId N sits on line N+1 (check: WazaId 1 = "Pound", WazaId 8 = "Ice Punch", line 88 of the JSON is WazaId 8). Examples: WazaId 601 = Geomancy (recast 30), WazaId 748 = No Retreat (recast 60). This mapping is inferred from line position, not stated by the dump.

## Inferred (not stated by the dump)

- The dump does not state the unit of `WazaRecastTime`. The name has no "Frame" suffix while the two named frame fields do, which points away from frames. `EffectTime` has fractional values (5.1, 4.5), which looks like seconds, and it also has no suffix.
- Magnitude: if the unit were frames at 60 fps, the typical 6 to 10 value would be about 0.1 to 0.17 s, which is too short for a cooldown. Read as seconds, 6 to 12 s is a plausible cooldown and 60 s is a plausible long one. This favors seconds, but it is a magnitude argument only.
- "Turns" is less likely: the values are integers up to 60 and most are 6 to 12, which fits a time count better than a turn count. This is weak.

## Open gaps

- No schema or unit label in the dump. The answer rests on naming and magnitude, not on a stated unit.
- No English description text tells the player a cooldown in seconds, so the in-game unit cannot be confirmed from this repo's text.
- The WazaId to move mapping depends on line position in `English/moves.txt`; ids above 1000 (e.g. 1601, 1748) were not mapped.
- To settle it: a labeled source (an in-game move description giving a second count for a move with a known recast value), or a Z-A data file that names the field's unit.

## Rows checked against outside sources

By `Raw/waza_param_array.json` line:

- Ice Punch (`WazaId` 8): `WazaRecastTime` 7, line 107.
- Perish Song (`WazaId` 195): `WazaRecastTime` 20, line 3919.
- Brick Break (`WazaId` 280): `WazaRecastTime` 7, line 5230.
- Stone Edge (`WazaId` 444): `WazaRecastTime` 10, line 7771.
