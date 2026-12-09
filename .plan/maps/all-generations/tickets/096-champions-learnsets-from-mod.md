---
type: task
blocked_by: []
claimed_by:
assets: [../assets/source-hunt-2026-12-09.md]
---

# Read the Champions learnsets from the `@pkmn/mods` Champions mod

## Question

[Write the final gap report](./014-final-gap-report.md) area 9 lists 67 formes of 50 species with no `champions` learnset, because the build reads PokeAPI only for Champions learnsets. The [source hunt](../assets/source-hunt-2026-12-09.md) found the data in the `@pkmn/mods` 0.11.2 Champions mod, which `scripts/history/mods.ts` already imports. The installed mod and upstream Showdown `data/mods/champions` have identical key sets (288 learnset keys, 1,361 formats-data keys).

Of the 67 formes:

- 49 have their own `9M` learnset in the mod: all 23 species added in update 1.3.0 (37 to 83 moves each), 26 older species and some base formes.
- 13 inherit the base species' learnset in Showdown: baxcalibur-mega, golisopod-mega, heatran-mega, latias-mega, latios-mega, salamence-mega, squawkabilly-blue, squawkabilly-white, squawkabilly-yellow, tatsugiri-curly-mega, tatsugiri-droopy, tatsugiri-droopy-mega, tatsugiri-stretchy-mega.
- 5 have an empty entry and their base species has a learnset: greninja-bond, polteageist-antique, sinistcha-masterpiece, vivillon-fancy, tatsugiri-stretchy.

Make the build read them. This supersedes [Decide source authority for historical values](./004-source-authority-and-conflicts.md) for Champions learnsets only: PokeAPI rows still win where a forme has them, and the mod fills the formes PokeAPI has none for. Decide and build:

1. How a mod `9M` row maps to a pkdex learn record, and what the method is, since the mod carries one method letter only ("Learn method detail" in area 9 stays a gap).
2. The base-species fallback for the 18 formes, using the same rule the build already uses for cosmetic and battle-only formes.
3. The tests, the goldens, and the `sources.json` and `CONTEXT.md` lines naming the mod as a Champions learnset source.
4. Correct area 9 of the final gap report (the count, the cause, the closing source) and the matching `gaps.md` row, and remove the "What was not checked" bullet that this answers.

## Answer

Done. The build reads the `@pkmn/mods` 0.11.2 Champions mod's `Learnsets` table (`scripts/build/championsMod.ts`, merged in `buildLearnsets`), and PokeAPI rows still win wherever a forme has any `champions` row.

1. **Row mapping.** A mod `9M` row becomes one learn record in `champions` with method `train` and no level, order or enhancement level. `train` is the method all 19,810 PokeAPI Champions rows already use, and `machine` would need a `machines.json` row Champions has no TMs for. The mod's one letter adds no method detail, so "Learn method detail" in area 9 stays a gap. A key matching no pkdex forme is a report finding (none today), a move matching no pkdex move or any code other than `9M` fails the build (`learnset-mod-rows`).
2. **Fallback.** The nine megas the ticket lists need no new rule: they already borrow their base through `revertsTo`, and their bases now own mod rows. The other nine (greninja-bond, polteageist-antique, sinistcha-masterpiece, vivillon-fancy, tatsugiri-stretchy, tatsugiri-droopy, squawkabilly-blue, -white, -yellow) take their species' default forme's `champions` learnset, marked `borrowedFrom` with `learnsetFrom` on the forme, through a pointer scoped to the `champions` group. It reuses the build's pointer machinery (`targetsAt` in `buildLearnsets`) but cannot reuse the rule unchanged. It is scoped because a global pointer would also give greninja-bond Gen 6 rows it lacks, and it applies only to formes the mod's presence verdict lists (the same `createVerdict` rule the roster uses), so Pikachu caps, Totems and regional formes the game lacks stay empty. 5 + 1 + 3 = 9.
3. **Counts.** Of the 67 formes: 49 own mod rows, 18 by fallback (9 through the new rule, 9 megas through `revertsTo`), 0 empty. The 389-forme roster now has 322 PokeAPI formes, 49 mod formes and 18 fallback formes, and `presence:champions-learnsets` fails the build on a present or unobtainable forme with no `champions` learnset. Formes shipping a `champions` learnset go from 337 to 410: 389 in the roster, 21 outside it (the Gigantamax formes of 15 species did already, plus cinderace, inteleon, rillaboom, toxtricity and low-key toxtricity Gigantamax and greninja-ash, which follow the standing `revertsTo` rule now their bases have rows). 232 formes the mod also lists keep their PokeAPI rows; the build reports the figures as `learnset-champions-mod`.
4. **Tests and docs.** Eight unit tests in `tests/build/learnsets.test.ts`, three for the roster check in `tests/presence/championsLearnsets.test.ts`, the pipeline manifest count 1,225 to 1,255 learnsets, `CONTEXT.md` (Learn method, Borrowed copy), the source manifest's Champions note and the regenerated build manifest. `docs/schema` pages are unchanged. Area 9 of the final gap report and the `gaps.md` row now say 18 formes ship their species' rows (inferred, not forme-specific, so the row stays `reported`). The report's "What was not checked" section holds no bullet on this, so none was removed. There is no `sources.json`; the source manifest is the file that names sources.

Excluded: reading the mod for formes PokeAPI already covers (no union, PokeAPI wins), a method letter per row (the mod has none), and adding the fallback to any other group.

