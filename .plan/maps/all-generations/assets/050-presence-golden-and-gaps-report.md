# Add the presence golden and gap rows: decision report

Branch `t3/presence-golden-and-gaps`. Council: approved in round 1 (claude 8, gemini 8, gpt 10). Repo ticket loop: none beyond the runner; the runner's gates applied, with CI left to the master.

## Decisions

1. **Where the golden's data comes from.**
   Options: (a) record the real build's rosters, (b) cut a small fixture over the real `@pkmn` sources, (c) hand-write rosters.
   Chosen: (b), main thread. The fixture (`tests/presence/fixture.ts`) uses real `@pkmn` Dex data through `createVerdict`, so the golden fails when a `@pkmn` source changes a verdict, and it needs no network. It covers 9 groups: three reference groups (Yellow, Crystal, Sword/Shield, Scarlet/Violet), XD (`partial` moves, two `not-in-sources` kinds), both DLC kinds, Legends: Z-A and Mega Dimension, a PokeAPI-only item, a `@pkmn`-listed item PokeAPI does not index, one `unknown` exception and one cited `present` exception (Nihil Light).
   Audit: all three seats approved.

2. **Golden is unit-tested, not in the gate set.** Added `presence` to `UNIT_TESTED` in `tests/gate/pipeline.test.ts` and to the comment in `scripts/checks/golden.ts`. Same treatment as learnsets and pokedexes, since a fixture is smaller than the real roster. Main thread.

3. **Fixture lives in its own file** (`tests/presence/fixture.ts`) so the test and any later check test can share it. Main thread.

4. **What the `buildPresence` test pins besides the golden:** the output schema, DLC rosters byte-equal to their base, `not-in-sources` kinds having no key, the `presence.<vg>.<kind>` counts, one real item conflict (`leftovers` at Crystal: `@pkmn` lists it, PokeAPI indexes only Gen 8-9), one `presence:item-indexed-only` report, and the exception findings (unknown record, DLC key, `not-in-sources` cell, bad group, duplicate cell). Main thread.

5. **Gap rows 24 and 34.** All three already existed from ticket 005 (appearance presence, forme presence with no learnset rows, Colosseum/XD non-Shadow moves). Options: add duplicate rows, or rewrite the three in place. Chosen: rewrite in place, so each row names the Appendix A row it carries and the way it reads in the roster (`unknown`), with status left `reported` because no real build ran. Main thread.

## Minor problems declined

- claude: "inherit from their forme" has no fixture evidence. Declined: the wording is the spec's own (check-inventory row 11, "appearances inherit"), and presence gap rows carry no test.
- claude: spec rows cited are outside the diff. Declined: spec.md lines 413 and 423 hold rows 24 and 34 as cited.
- gemini: two exception tests do not assert `severity`. Declined: the first filters on the check ID, and `error()` in `build.ts` sets severity and check in one literal.

## Not done

No `generate` or real build was run, so the golden is a fixture check, not a statement about the real rosters. Checks 20 to 31 stay with [Build the presence checks](../tickets/049-presence-checks.md). `scripts/checks/presence.ts` untouched.
