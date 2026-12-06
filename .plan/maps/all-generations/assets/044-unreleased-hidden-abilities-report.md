# Decision report: Mark the unreleased hidden abilities @pkmn leaves out

Grilling ticket, auto mode. The main thread wrote the questions after checking `@pkmn` 0.10.15 in node_modules and querying live PokeAPI GraphQL. A sonnet grilling subagent answered two rounds and accepted every recommendation. Audit: council-audit, full mode (claude, gemini, gpt). The repo defines no ticket loop of its own, so the runner's gate applies.

| # | Question | Options | Choice | Made by | Audit |
|---|---|---|---|---|---|
| 1 | What drives the `hiddenAbilityUnreleased` mark? | flag only; curated seven; both | Flag only: the mark ships where the group's resolved `@pkmn` entry has `unreleasedHidden: true`. Counts (38/6/3 base, 164/18/11 mods) describe 0.10.15 and set no rule | main thread recommendation, grilling subagent | approved round 2 |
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

## Audit

Verdict: APPROVE in round 2. Scores: claude 8, gemini 8, gpt 9.

- Round 1: gpt APPROVE 9. Claude DISAPPROVE 7, one blocking problem: the Answer said Koffing and Weezing have "no past rows", but PokeAPI has a slot 2 Gen 7 row. Fixed. The Answer now says there is no slot 3 past row, and the only past row removes Neutralizing Gas from slot 2. Gemini was cancelled before it replied.
- Round 2: all three seats saw the full diff, and all three approved.

Minor problems handled without a fix:

| Seat | Problem | Handling |
|---|---|---|
| claude | The 6 and 3 counts were not split by generation | Rebutted. `Dex.forGen(n).species.all()` filtered on `unreleasedHidden` gives 38, 6 and 3 for Gens 5, 6 and 7 |
| claude | "Every flagged species has an H ability" cites no evidence | Rebutted. The same query finds no flagged species without `abilities.H` in Gens 5 to 7 |
| claude | The flags of the seven species were not checked | Rebutted. None of Milotic, Koffing, Weezing or the four Tapus has the flag in Gens 5 to 7. Milotic's H is Cute Charm, and the other six have no H |
| gemini | The superseded pointer at research-sources row 167 calls every listed species a PokeAPI-vs-`@pkmn` H disagreement, but Milotic agrees in both sources | Declined. The pointer only redirects readers to this ticket, whose Answer handles Milotic on its own |
| gemini | Spec row 89 does not mention the `no-source` and `none-in-this-game` states of the field | Declined. The old row left them out too, and sections 4.2 and 12.2 already define them. This ticket changed only the mark rule |
