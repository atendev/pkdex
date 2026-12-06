# Decision report: Mark the unreleased hidden abilities @pkmn leaves out

Grilling ticket, auto mode. The main thread wrote the questions after checking `@pkmn` 0.10.15 in node_modules and querying live PokeAPI GraphQL. A sonnet grilling subagent answered two rounds and accepted every recommendation. Audit: council-audit, full mode (claude, gemini, gpt).

| # | Question | Options | Choice | Made by | Audit |
|---|---|---|---|---|---|
| 1 | What drives the `hiddenAbilityUnreleased` mark? | flag only; curated seven; both | Flag only: the mark ships where the group's resolved `@pkmn` entry has `unreleasedHidden: true`. Counts (38/6/3 base, 164/18/11 mods) describe 0.10.15 and set no rule | main thread recommendation, grilling subagent | see verdict line |
| 2 | Koffing, Weezing, Tapus | keep `@pkmn` none; PokeAPI wins with a `no-source` mark; PokeAPI wins with no mark | Keep `@pkmn` none under rule 4. The 10 excused conflicts stay, and their reasons drop the unsourced "games hold an unreleased one" claim | main thread, grilling subagent | |
| 3 | Gap row | remove; reword; keep | Remove: PokeAPI supplies the value, so this is a settled conflict, not a gap | main thread, grilling subagent | |
| 4 | Milotic Gen 5 | no mark; `no-source` mark | Cute Charm ships with no mark; `base.test.ts` unchanged | main thread, grilling subagent | |
| 5 | A `'Past'` or other flag value | fail build; read as true; read as false | Fail the build (no case today) | main thread, grilling subagent | |
| 6 | Where the work lands | spec, exceptions and gaps now, field in 028; also code in the 023 layer | Spec rule 6 and row 89, 10 reasons, gap row; 028 builds the field and the equality check | main thread, grilling subagent | |
| 7 | Ticket 028 body | add pointer; leave | Add one line naming the flag read, the `'Past'` failure and the equality check | grilling subagent | |
| 8 | Stale research rows (research-sources 167, asset 002 row 183) | leave; add superseded pointer | Add a pointer and keep the text | grilling subagent | |
| 9 | Non-reference groups (BW, XY, SM) | nothing; add entries | Nothing: entries exist only at reference groups, and the mods leave these species alone | grilling subagent | |

Key finding: none of the seven species named in spec rule 6 carries `unreleasedHidden` in any generation. The list came from research that mixed up PokeAPI-vs-`@pkmn` hidden ability disagreements with the flag.

Files: `spec.md` (rule 6, row 89), `exceptions/history-conflicts.json` (10 reasons), `assets/gaps.md` (row removed), `assets/research-sources.md`, `assets/002-version-group-history-sources.md`, `tickets/028-forme-species-history.md`, the ticket's `## Answer`. Tests: `bun test tests/history`, 34 pass.
