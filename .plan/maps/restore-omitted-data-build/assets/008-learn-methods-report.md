# Decision report: Add Dream World, Pokéwalker and Alpha learn methods

Auto mode. The council seated Claude and Gemini. GPT was skipped: Copilot credits 17, at or under 20.

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Female Mega Meowstic's alpha move | shared dump row, or its own `personal_za` row 678:3 | own row, through `ownRows` | implementer |
| Battle Bond Greninja and species 1011-1016 | map, or list unmapped | listed unmapped with reasons | implementer |
| An alpha row holding move 0 (Mega Raichu Y) | a difference that fails the build, or no statement | no statement; the borrowed Raichu row ships and `docs/limitations.md` says so | implementer |
| `@source` of `method` | `pkmn > pokeapi`, or add `pkhex` | `pkmn > pkhex > pokeapi` | council finding |
| Step cycle: `learnsets` needed the `pkhex` step, which needs `learnsets` | reorder, or read the raw extract | `learnsets` reads `rawPkhex` | implementer |
| Shadow moves reuse main series move numbers | filter them out of the number map | filtered, with a test (alpha rows had shipped as `shadow-panic` errors) | implementer |
| Fixture learnsets are trimmed to every 40th move | trim the PKHeX fixture, or drop the check's findings in fixture builds | drop `learnset-extra-rows` there, as presence check 22 does; unit tests cover it | implementer |

## Audit

Round 1. Claude (`claude-opus-5-6`) approved, 8. Gemini (`gemini-4-neon`) approved, 8. No blocking problems.

| Problem | Seat | Outcome |
| --- | --- | --- |
| `@source` omits PKHeX | Gemini | fixed |
| Alpha gaps missing from `docs/limitations.md` | Claude | fixed |
| `rowIndex` comment above the wrong function | Claude | fixed |
| A zero alpha row is dropped without a list entry or a build failure | Claude | declined: 0 means the game table states no move, ticket 011's rule is about differing moves, and the gap is now documented |

## Checks

- Full build passes. Source pair counts: 702 Dream World, 511 Pokéwalker, 513 alpha.
- Compile, `bun run docs:check` and type check pass. `bun test tests` passed 1838, failed 0 without `data/`.
- With a local `data/` build, one real-data test fails: no `home` sprite URL. The cached PokeAPI sprite tree holds 6616 files and none under `other/home`, here and in the main checkout. This ticket changes no sprite code.
