# Ticket 168 decision report: name seconds as the unit of the Z-A cooldown

Task ticket, no grilling, auto mode.

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Where is the unit named? | TSDoc only; limitations only; both | Both, plus the two unreleased CHANGELOG lines that said the unit was unstated. `docs/schema/move.md` and `api/pkdex.d.ts` are regenerated | implementer |
| 2 | How is the source qualified? | plain "seconds"; qualifier without links; qualifier with links | Community analysis, not official, with links to the disassembly gist and the Smogon timed test in `docs/limitations.md`, as ticket 151's report planned. Neither is a build input | implementer |
| 3 | Speed and Drowsy rules | new field; docs note | Docs note in `docs/limitations.md`. Drowsy already has `cooldownMultiplier`, Speed has no field (ticket 151) | implementer |
| 4 | Stale Drowsy note ("the cooldown of each move has no field here") | leave; fix | Fixed, `Move.cooldown` ships | implementer |
| 5 | ADR 0005 | add an update; leave | Left. No source or build rule changed | implementer |

## Audit

Council in auto mode, two seats (claude, gemini; gpt skipped, Copilot credits 17). APPROVE at round 1: claude 8, gemini 8.

Declined:
- claude: Drowsy's doubling is named as `cooldownMultiplier` while ticket 151 says the rules get no field. That field already existed; 151 means no new field.
- gemini: `MoveVariant.cooldown` does not repeat that seconds is an inference for variants. Ticket 151 decided its docs keep "the unit of `Move.cooldown`"; the inference is stated in `docs/limitations.md`.

Deslop ran after the audit, not before it. It changed nothing.

## Checks

`bun run typecheck`, `tsc -p tsconfig.build.json`, `bun run docs:check` pass. `bun test tests`: 1702 pass, 12 skip, 0 fail. `bun run generate` needs a built `data/` tree and was not run; no generated client input changed.
