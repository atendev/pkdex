# Decision report: Read the Champions mod's ability marks in presence

Auto mode. The ticket is a `task`, so there was no grilling. Gates used: the runner's council audit and the master brief's commit rule (commit without asking, no merge, no CI run). Skipped gates: the step 5 commit question and steps 6 and 7.

## Decisions

All were made by the implementer.

| # | Question | Options | Choice and reason |
|---|---|---|---|
| 1 | Where Champions ability presence comes from | the mod's dex, a hand list of seven entries | The mod's dex, as formes, moves and items already do. Spec section 6 says Champions reads its mod. `hasOwnPresenceSource` mirrors it, so `champions.granularity` gains `presence.abilities`. |
| 2 | The rule for Special Order | a cited `present` entry in `presence-unknown.json`; a code rule that makes any ability a present forme carries present | The cited entry. It is the existing way to settle one cell, and the build reports it stale once the mod agrees. A code rule would serve one case. A test fails if a second ability is carried but read absent. |
| 3 | The coverage cell's source | keep `@pkmn/data`, change to `@pkmn/mods` | Changed, with the reason that the mod marks no ability absent. |
| 4 | The abilities Champions lacks | fix here, gap row and new ticket | Gap row and new ticket. The question is about the mod's marks, and 81 abilities that no present forme has read present before and after. |
| 5 | The `gen8bdsp` mod's nine ability marks | read here, new ticket | New ticket. This ticket is about Champions. |

## Output

Full offline builds of `4536fb9` and of the change, from the same cache. Both passed, with no stale exception after. Three files differ:

- `presence/champions.json`: Aura Guard, Dragonize, Eelevate, Fire Mane, Mega Sol, Piercing Drill, Spicy Spray and Special Order become present. All 318 abilities now read present there.
- `version-groups.json`: `champions.granularity` gains `presence.abilities: version-group`.
- `manifest.json`: the two hashes and sizes.

## Checks

`bun test --timeout 30000 tests`: 1165 pass, 12 skip, 0 fail. Typecheck, `release.ts fingerprint --check` and `docs:check` exit 0. The two new tests failed before the code change. `build:fixtures` was not run; the full offline build above covers the same path.

The 81 count, checked on the built output: 399 formes are present in Champions, they carry 237 abilities, and 318 abilities are present.
