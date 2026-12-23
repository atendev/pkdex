# Ticket 135 decision report: Legends: Z-A duration, frame and range columns

Auto mode, no grilling subagent (a build task). Decisions were made by the main thread (implementer) and audited by the council.

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Does the dump hold the columns? | no (as ticket 126 recorded); yes | Yes. `Raw/waza_param_array.json` holds all seven number columns. Page revision 4682830 and dump `0eb14d7` agree on every column of 340 base, 340 Plus Move and 105 Rogue rows | implementer |
| 2 | Which columns become fields? | duration, wind-up, execution, range; frames only; none | All: `duration`, `windUpFrames`, `executionFrames`, `range {min,max,effective}`. All agree. Duration and range ship without a unit, as cooldown does | implementer |
| 3 | Where do the values come from? | the page, checked against the dump; the dump | The dump, a higher tier. The page extractor is unchanged | implementer |
| 4 | Variants? | base only; base and variants | Both. `MoveVariant` carries the four fields where the variant ships; the 7 Rogue markers stay | implementer |
| 5 | A zero in the dump | ship 0; omit; marker | Ship 0 | implementer |
| 6 | Cooldown, now that a higher tier holds it | leave; check against the dump; source from the dump | Check: a cooldown ships only where page and dump agree. No shipped value changes. Sourcing it from the dump is surfaced as a task | implementer |

Checks: `bun test tests` 1664 pass, 12 skip, 0 fail. Typecheck clean. `docs:check` passes all but the snippet typecheck, which needs a compiled `dist`. Golden moves rewritten from the fixture build. `tables/side-game-fields.json` is not regenerated (it needs a real build), as in ticket 126. No full live build was run.

Bulbapedia: one `robots.txt` read and one API request, 2026-12-23.
