# Decision report: Read the BDSP mod's ability marks in presence

Auto mode, child of wayfinder-master. The ticket is a `task`, so there was no grilling. Gates used: the runner's council audit and the master brief's commit rule (commit without asking, no merge, no CI run). Skipped gates: the step 5 commit question and steps 6 and 7.

## Decisions

All were made by the implementer.

| # | Question | Options | Choice and reason |
|---|---|---|---|
| 1 | Where BDSP ability presence comes from | the `gen8bdsp` mod's Abilities table, a hand list of nine | The mod, the same way ticket 086 did for Champions. `PKMN_MODS` already loads the table, so the change is the group's entry in `DEX_MOD_ABILITIES`. `hasOwnPresenceSource` follows the same set. |
| 2 | The coverage cell's source | keep `@pkmn/data`, change to `@pkmn/sim` | Changed, since the mod now decides the cell. The mod marks nine abilities `Past` and nothing else. |
| 3 | The BDSP formes that carry the nine abilities | fix here, new ticket | New ticket. Formes presence reads FormatsData marks only (3 `Past` rows), so Galar and Crown Tundra species BDSP lacks (Calyrex, Urshifu, Regieleki, Slowbro-Galar and others) still read present, although the mod's 524 Learnsets rows omit them. The ticket is about ability marks. Legends: Arceus reads a forme only when the mod's FormatsData has a row for it and reads the rest `unlisted` (`scripts/presence/sources.ts:117-120`); BDSP has no such branch, so a species with no FormatsData row falls through to Generation 8 and reads present. |
| 4 | A gap row for decision 3 | add one, none | None. A source supplies the answer (the mod's learnsets), so it is a build fix and not missing data. |
| 5 | What the test asserts about carriers | every carrier is read absent as a forme, none of the carriers is in the mod's Learnsets | The second. The first is false today because of decision 3. Asserting the carriers sit outside the mod's learnsets shows the nine marks are right for BDSP without leaning on the broken forme reading. |

## Output

A full offline build of the change, with `--offline`, from a source cache merged from sibling worktrees' caches, so nothing was fetched. It passed. `presence/brilliant-diamond-shining-pearl.json` lists 258 present abilities, which is the 267 Generation 8 abilities less the nine. None of the nine appears. The only code and data changes are `scripts/presence/sources.ts`, the BDSP abilities cell of `tables/presence-coverage.json` and `tests/presence/rosters.test.ts`.

## Checks

`bun test --timeout 30000 tests`: 1185 pass, 1 skip, 0 fail. Typecheck, `release.ts fingerprint --check` and `docs:check` exit 0. The new test failed before the code change (the nine read present). `build:fixtures` was not run; the full offline build covers the same path. The build wrote `data/`, `.cache/` and `logs/` (all ignored) and rewrote two manifests, which were restored with `git checkout`.

## Council audit

Three seats, round 1.

| Round | claude | gemini | gpt |
|---|---|---|---|
| 1 | APPROVE 8 | APPROVE 8 | APPROVE 10 |

Fixed minor problems:

- The claim that Legends: Arceus reads formes through its learnsets was wrong (gemini): corrected under decision 3 and in the surfaced ticket.

Declined minor problems:

- A `gaps.md` row for the BDSP formes reading (claude, round 1): the learnsets supply the answer, so it is a build fix, filed as a new ticket under decision 3.
