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

