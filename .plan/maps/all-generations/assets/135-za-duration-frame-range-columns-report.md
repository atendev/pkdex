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

## Audit

Two seats (auto: claude, gemini; gpt skipped, Copilot credits 17).

- Round 1: claude DISAPPROVE 7, gemini APPROVE 8.
  - claude: the "frames" unit claim was unsupported. Rebutted and cited: the page's header over the two columns is `Frames` (revision 4682830).
  - gemini: stale field docs, the docs generator not quoting `za-textport`, and the four `MoveVariant` fields optional though always set. All three fixed.
- Round 2: APPROVE. claude 8, gemini 9.
- Declined (2, claude): the ADR's "where the variant ships" wording (it is accurate, a shipped variant carries all four); the frames header cannot be checked from the diff (the main thread read it in the fetched wikitext).
