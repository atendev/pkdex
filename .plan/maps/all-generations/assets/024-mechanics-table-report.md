# Decision report: Build the mechanics table

Task ticket, no grilling. Built in two threads (the second picked up the first's handoff at `68f6316`), audited in the third. Spec section 5 and Appendix A section C were the source of every row; the builder made the choices below where the spec left room.

| # | Question | Options | Choice | Made by | Audit |
|---|---|---|---|---|---|
| 1 | Where do the nine keys and their states live? | in `world.ts` beside `VersionGroupSchema`; in the check module | `MECHANIC_STATES` in `scripts/schema/world.ts`, one source for the table schema, the record type and the docs. `effortYield` has no `absent` state. | implementer | |
| 2 | How is each cited row proved? | one check per row; one named proof per `check` ID, shared by every row that cites it | `MECHANIC_PROOFS`: 17 named proofs. A row names its proof, and the table check rejects an unknown ID, a proof for another state or generation or group, and a source the proof does not read. A failed proof carries its own ID. | implementer | |
| 3 | What do the Gen 1 `hiddenAbilities` and `abilities` rows cite? | the placeholder ability check; a separate hidden-slot check | One proof, `abilities-placeholder`, proves both `absent` rows for Gens 1 and 2. Let's Go runs the mod's `Scripts.init` against a stub dex and expects "No Ability". | implementer | |
| 4 | Which source do side games use? | each side game gets its own proof; a side game takes its generation's proof unless known to differ | The generation's proof, as spec section 5 says. Only Let's Go has its own, and the Legends groups, Mega Dimension and Champions' `evolution` are `not-in-sources`. | spec, implementer | |
| 5 | How does `effortYield` count Pokémon? | any Pokémon with a nonzero yield; only Pokémon that learn a move in that generation | Only Pokémon with learn rows in that generation. The first version counted every Pokémon, so it could not fail. | implementer, found while writing the failing-data test | |
| 6 | How is `breeding` proved both ways? | `@pkmn` only; `@pkmn` and PokeAPI | Both: Gen 2 and later need an egg source in `@pkmn` and an egg row in PokeAPI. Gen 1 needs zero of each. | spec check 52 | |
| 7 | What goes on the version group record? | states and citations; states only | States only (`mechanics` on `VersionGroup`). Citations stay in `tables/mechanics.json` and the build report (one `report` finding per distinct citation). | spec check 58 | |
| 8 | Which spec checks does this ticket not build? | all of 35-58; only those whose data exists | Checks 38, 42, 43, 50, 54-56 wait for the history and presence tickets (028-030, 025). Check 41 on shipped species waits for history; `mechanics:special-combined` proves it on `@pkmn` now. | implementer | |
| 9 | New gap rows? | add; none | None. Every row check 57 names is already in `assets/gaps.md` (lines 23, 53-57, 62). | implementer | |
| 10 | `generate` after the build? | rerun; leave | Not rerun. The worktree has no built `data/`, and a run on fixture output shrinks `src/generated/encounters.ts`. The real build into a scratch directory passed every proof and put `mechanics` on all 32 groups. | implementer | |

## Audit

Round 1 (full council, all three seats had quota):

- gpt: APPROVE 10, no problems.
- claude (haiku): DISAPPROVE 6, two blocking and two minor problems.
- gemini: APPROVE 8, two minor problems. One fixed (a `pastEfforts` unit test, `df271fe`), one declined (check 51's failing side is tested with a wild-held forme, and Gen 1 has no held data to feed the passing side).

| Problem | Seat | Handling |
|---|---|---|
| Check 44 had no failing-data test for `hidden-slot` or `no-hidden-slot`; only three proofs had one | claude, blocking | Fixed in `7918a1a`: every Dex-backed proof now fails when run against a generation it does not speak for, and holds on one it does. |
| `gaps.md` shows no edits for check 57 | claude, blocking | Rebutted: the file is outside the diff because the rows already stand. Abilities row line 23 names hidden abilities, breeding row line 55 drops Gen 1, EV row line 56 names `effortYield`. |
| `api/` is not in the diff, so the API report cannot be verified | claude, minor | Rebutted: `api/pkdex.d.ts` is +53 lines in the commit, excluded from the audit bundle for size. |
| `rawSpecies` may lack `effort` | claude, minor | Rebutted: `scripts/pipeline/sources.ts:53` already selects `effort` on species stats; the real build proof passed. |

Test status: `bun test tests` 696 pass, 11 skip, 0 fail before the fix (one test skips here for want of built `data/`); typecheck clean.

Round 2 (changed hunks only; the three seats saw the tests added since round 1):

- gpt: APPROVE 10, no problems.
- gemini: APPROVE 9, no problems.
- claude (haiku): DISAPPROVE 6, one blocking problem: checks 51, 52 and 53 were tested on their failing side only. Fixed in `d9ad51b` and `19e00c5`: each now also holds against matching evidence. One minor problem declined: the effort-yields failure case feeds zero Pokémon, which is the contradiction the check exists for.

Round 3 (all three seats, test-only diff since round 1's fixes): claude APPROVE 8, gemini APPROVE 9, gpt APPROVE 8. Minor problems declined:

| Seat | Problem | Handling |
|---|---|---|
| claude | Holding side of `held-items-none` runs with no wild-held formes | Declined: the wild-held branch is tested in `checkMechanics` (pikachu in yellow fails under the check's ID). |
| claude, gpt | A failing case uses a generation outside the proof's own list | Declined on purpose: the generation guard lives in the table check, and the test needs a generation whose data contradicts the proof. |
| gemini | Wild-held branch untested; no `pokeapiEggRows`-only failure | Declined: first as above; second is covered by the `egg-learns` fixture test with the egg rows removed. |

Verdict: APPROVE in round 3. Tests: `bun test tests/build/mechanics.test.ts` 60 pass, typecheck clean. Full suite was 696 pass, 11 skip, 0 fail before the added tests (one skip here is the missing built `data/`).
