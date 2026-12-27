# Decision report: read the item rows of the three version sub-mods in presence

## Decisions

| Question | Options | Choice | Who |
|---|---|---|---|
| How to read the rows | add the three groups to `DEX_MOD_ITEMS`; read the mod tables directly | Add them to `DEX_MOD_ITEMS`, as the research ticket said | research ticket, implementer |
| How to pin the counts | count in a unit test over real `@pkmn` sources; add the groups to the presence golden fixture | Unit test: 6, 35 and 10 marks added over the generation value, and any other change fails it | implementer |
| Coverage row source | keep `@pkmn/data`; say `@pkmn/mods` | `@pkmn/mods`, with the mod named, and `added` moved to 2026-12-08 | implementer |
| Which docs describe `unobtainable` | README, `CONTEXT.md`, the TSDoc on the view type, spec | The first three now say it is `@pkmn`'s label. The spec already says "from `@pkmn`" | implementer |
| Changelog line | add one; none | None. Presence has not been released, and the Unreleased entries already cover it | implementer |
| `x-y` and `sun-moon` item rows | read them here; new ticket | New ticket. Reading them moves items to absent, which this ticket rules out | implementer |

## Evidence

A full offline build of the base commit and of this change, on the same cached sources, differs in `manifest.json`, `version-groups.json` and the three rosters only.

| Group | `unobtainable` items | Present, unknown |
|---|---|---|
| ruby-sapphire | 10 to 16 | unchanged |
| firered-leafgreen | 10 to 45 | unchanged |
| black-white | 11 to 21 | unchanged |

`version-groups.json` gains `presence.items: version-group` for the three groups and changes nothing else.

The cache was copied from another session's scratchpad. PokeAPI was not refetched.

## Found while building

The `x-y` mod has 25 item `isNonstandard` rows and the `sun-moon` mod has 6, and presence reads none of them. Against the generation value, `x-y` would move 19 items from present to absent and mark 6 unobtainable, and `sun-moon` would move 6 to absent. These counts come from the mod rows alone, not from a build.

## Gates

No commit question and no CI run, as the master's brief says. No grilling. TDD was used: the test failed with 0 marks before the change.

## Audit

Council, full mode. **APPROVE in round 1.**

| Round | claude | gemini | gpt |
|---|---|---|---|
| 1 | APPROVE 8 | APPROVE 9 | APPROVE 9 |

Both problems were minor and from the claude seat.

- Fixed: no full test run was shown after the API report was regenerated. The rerun is 1115 pass, 11 skip, 0 fail.
- Declined: the 14 link-play berries are not checked by name. All 14 are among the 35 marks added in firered-leafgreen (figy, wiki, mago, aguav, pomeg, kelpsy, qualot, hondew, grepa, tamato, cornn, magost, rabuta, nomel), and the research ticket's decision to keep their marks needs no code of its own.

Typecheck, the release fingerprint check and docs:check pass.
