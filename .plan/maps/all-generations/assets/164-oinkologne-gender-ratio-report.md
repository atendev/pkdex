# Decision report: the Oinkologne gender ratio

Oinkologne ships `genderRatio: { female: 4 }`, one to one. It shipped 0 (all male) before.

## Evidence

Checked 2026-12-23 on the committed fixtures (PokeAPI rows, PKHeX at `cd20cbed`) and `@pkmn/dex` 0.11.2.

| Finding | Where |
| --- | --- |
| PokeAPI gives Oinkologne 0 and Lechonk, its pre-evolution, 4 | `gender_rate` in `tests/fixtures/pipeline/species.json.gz` |
| PokeAPI gives Meowstic, Indeedee and Basculegion, the three other species with a male and a female forme, 4 | same file |
| PKHeX's Scarlet and Violet table holds a share per forme: gender byte 0 on the male row and 254 on the female row for all four species, 127 on Lechonk's | `sv` rows in `tests/fixtures/pipeline/pkhex.json.gz` |
| The build already leaves that share unread for the four species | `unread` in `tables/pkhex-formes.json` |
| `@pkmn` fixes `oinkologne` to M and `oinkologne-f` to F, and gives Lechonk as the pre-evolution of both | `Dex.species` |
| Bulbapedia gives 4 | [ticket 129's findings](./129-bulbapedia-list-cross-check.md) |

No source states a ratio for the species from the game's files. The value 4 rests on Lechonk's ratio and on the rule that evolution keeps a Pokémon's gender, and Bulbapedia agrees with it.

## Decisions

The main thread recommended each choice and the grilling subagent accepted it.

| # | Question | Options | Choice |
| --- | --- | --- | --- |
| 1 | Which value ships? | 4; 0; `no-source` | 4. The field describes the species, and 0 forbids the female forme that ships beside it |
| 2 | How does the build get it? | a rule that takes the pre-evolution's ratio; a curated row; Lechonk's PKHeX row; docs only | the rule, in `scripts/build/species.ts`. It applies only when a species has a male and a female forme and PokeAPI's ratio is 0 or 8. The number stays sourced, and the rule stops applying when PokeAPI fixes its row |
| 3 | What of the `oinkologne-f` entry in `exceptions/forme-fixed-gender.json`? | remove; keep | remove. The contradiction is gone, and the check now guards against its return |
| 4 | Do the per-forme shares ship? | no; a new field | no, `fixedGender` says it |
| 5 | Build here or in a task ticket? | here; a new ticket | here, it is one small rule |
| 6 | File the error with PokeAPI? | no; yes | no. It is outward-facing, and the user declined to file the Feebas error. Left to the user |

## Checks

A fixture build changes one golden record, `species:oinkologne`, and reports the rule for Oinkologne only. The fixture holds every species. Type check and docs check pass. Tests: 1707 pass, 12 skip, 0 fail. The full data build was not run.

## Audit

Council in auto mode with two seats (gpt skipped: 17 Copilot credits left). Round 1: claude 8, gemini 10, both APPROVE.

- Declined: `?? undefined` called redundant (claude). PokeAPI's `gender_rate` can be `null`, and the function returns `undefined` for no rate.
- Declined: claude did not open ticket 129's findings. Line 43 of that file gives Bulbapedia's 4.
