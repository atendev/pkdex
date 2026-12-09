# Decision report: Check the Champions dex species the Champions roster has as absent

Date: 2026-12-08. Research ticket, auto-mode. No code changed.

## Decisions

1. **Which is wrong: the dex, the roster or neither?** Options: dex, roster, neither. Choice: the roster, because its pinned source predates update 1.3.0. Made by: main thread, from the evidence in [the findings](./080-champions-absent-species.md).
2. **Change anything here?** Options: add `present` exceptions now, bump the pins now, or leave the fix to a task. Choice: a task. A pin bump needs a reviewed output diff (the rule from ticket 015), and 23 hand-written exceptions would be undone by it. Made by: main thread.
3. **Version to move to.** Options: stay on 0.10.15, 0.11.2. Choice: 0.11.2. This supersedes the version number in ticket 004. Only `mods` was inspected at 0.11.2. Made by: main thread.
4. **Gap row for the learnsets?** Options: none, since the mod has them; or a row. Choice: a row, because no source the build reads has them. Made by: council claude seat, accepted by main thread.
5. **Six species with `present` battle formes.** Options: investigate here, or surface. Choice: surface. It is a different set from the 23. Made by: main thread.

## How the checking went

- The research subagent (haiku) could not name the 23 and found no failing source. The main thread finished the work: the offline build on a sibling cache, a fresh PokeAPI dex fetch, `@pkmn/mods` 0.11.2, upstream Showdown and a press list.
- Serebii returned 404 and Bulbapedia 403, so the game's roster rests on a press source and Showdown, not an official page.
- PokeAPI learnsets were read from cache, not fetched fresh.
- Fetching for this ticket was outside the repo and read only. `npm pack` wrote the 0.11.2 tarball into the session scratchpad.

## Audit

Full council. The verdict and scores are in the runner's final report. Problems and their handling:

| Seat | Problem | Handling |
|---|---|---|
| claude | No gaps row for the learnsets (blocking) | fixed |
| claude | 0.11.2 presence stated as fact | fixed |
| claude | Answer left out the six species | fixed |
| claude, gpt | Ticket linked this report before it existed | fixed by writing it |
| gemini | Other `@pkmn` packages unverified at 0.11.2 | fixed |
| gemini | Learnsets for newly present species | fixed |
| gemini | Cramorant formes misnamed | fixed |

## Timing

See the ticket file.
