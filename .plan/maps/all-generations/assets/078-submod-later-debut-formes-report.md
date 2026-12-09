# Decision report: the sub-mod formes PokeAPI says debut later

Ticket: [Check the sub-mod formes PokeAPI says debut later](../tickets/078-submod-later-debut-formes.md). Run on 2026-12-08, auto mode. Research ticket, so no code or data changed.

## Decisions

| Question | Options | Choice | By |
|---|---|---|---|
| Does each game hold the forme? | yes, no | No, in all six cells. Evidence is in the [research notes](./078-submod-later-debut-research.md). | main thread |
| What does each cell need? | `presence-unknown.json`, `history-conflicts.json`, nothing | A cited `absent` entry in `presence-unknown.json`. A `history-conflicts.json` entry would change no cell. | main thread |
| Apply the entries here or in a task ticket? | here, task ticket | Task ticket, as 068 and 073 did. The entries are drafted and tried. | main thread |
| Extend the debut-group rule to sub-mod groups? | yes, no | No. 074 stands. | main thread |
| Start a research subagent? | subagent, main thread | Main thread, as the brief asked this thread to act as the research agent. | main thread |

## Check on the answer

A full `bun run build` with the six entries passed with 0 errors, on a cache of 2026-12-05 plus 8 fetched queries. The edit, `data/` and the manifests were reverted. The test suite was not run, since nothing it reads changed.

## Audit

Council APPROVE in round 1: claude 8, gemini 8, gpt 10. Two minor problems declined:

- Claude seat: the trial build's claim rests on a cached copy, not a fresh fetch. The notes name the cache, and the build task reruns the build.
- Gemini seat: the Keldeo and Togedemaru entries name `PersonalInfo5BW.cs` and `PersonalInfo7.cs` without a path or lines. The build task should write them as `PKHeX.Core/PersonalInfo/Info/PersonalInfo5BW.cs:50` and `PKHeX.Core/PersonalInfo/Info/PersonalInfo7.cs:51` (the `FormCount` property), with record sizes `0x3C` and `0x54` (line 11 and 12).
