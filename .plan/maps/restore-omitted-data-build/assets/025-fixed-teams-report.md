# Ship fixed facility teams and Pyramid items: decisions

Every choice was made by the agent. No new product decision was needed beyond [ticket 034](../../restore-omitted-data/tickets/034-fixed-teams-shape.md).

| Question | Options | Choice |
| --- | --- | --- |
| pret conflicts for tower teams had no place in `history-conflicts.json` | new file; new `trainer` kind | new `trainer` kind, keyed `trainer:<facility-name>:<field>:<version group>` |
| pret's Double Battle floors are two trainers with one Pokémon each | join each alone; join as one | one opponent, as Bulbapedia writes them |
| pret class keys for pairs would need a hand-made slug | derive a slug; use pret's constant | the constant as pret writes it |
| Trainers written with a form letter (Unown and others) were dropped from the build | fix only Unown; fix all | fix all: 25 battles now ship, among them the two Variety Mode Pokéfans ticket 034 counts |
| e-Reader `(Battle e)` card pages got `facility: trainer-hill`, so Hill teams shipped twice | merge; drop the facility | no `facility` for them in Trainer Hill, as before this ticket. Trainer Tower card pages keep theirs |
| 82 `trainer-hill-*` IDs added and then unused | keep; remove | removed: never released |
| Which fixture pages to refresh | all; only those needed | the facility pages and the Trainer Tower page |

## Audit

`claude` (claude-opus-5-6) alone. `gemini` skipped: weekly quota used up. `gpt` skipped: Copilot credits low.

| Round | Verdict | Score |
| --- | --- | --- |
| 1 | disapprove | 5 |
| 2 | disapprove | 6 |
| 3 | approve | 9 |

Declined, minor: `foldTeams` ignores `rematch` and `onwards` when it compares lists. No wrong case is in the output (all 15 rematch teams are Driftveil), and dropping the keys on a merge would be wrong for the lists a trainer's own page repeats.

## Checked

- `bun test tests`: 2230 pass. Type check clean. `bun run docs:check` passes after `tsc -p tsconfig.build.json`.
- A build from live sources passes only with the golden check off: golden item records gain shop prices from live data. 40 Trainer Hill battles: 32 international, 8 Japanese. All 36 joinable Hill rows and 52 international Tower rows take pret's values. The 4 replacement Hill and 6 default Tower Japanese rows do not.
- `bun run generate` and so `bun run compile` were not run to the end (the script exits 1 here).
- `manifests/` still need a fresh-source build.
