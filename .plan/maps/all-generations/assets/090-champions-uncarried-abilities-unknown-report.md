# Decision report: Read Champions abilities no present forme carries as unknown

Ticket 090, task, auto mode. Two threads: the first built the work and ran council round 1, then handed off at the context limit. This thread triaged round 1 and ran rounds 2 and 3 (the round count is 3 of 5).

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| 1 | How does the scope read the forme roster? | a global roster; the group's built roster as a 4th `inScope` argument | `inScope(group, kind, entity, roster)`; `createScope({formes, abilityRows?})` and `buildRosters` pass the group's roster, which a Champions abilities cell needs (it throws without it) | implementer |
| 2 | Where does the carrier set come from? | the Gen 9 dex; the Champions mod dex | the Champions mod dex (`buildModDex('champions')`), shared with the verdict | implementer |
| 3 | Which abilities are in scope? | carried only; carried plus mod-marked | carried by a present or unobtainable forme, or a mod ability row with a non-null `isNonstandard` (ticket 088 decision 6); every other ability reads `unknown` | decided by ticket 088, built by implementer |
| 4 | How do the seven mod-added abilities and Special Order read? | present through scope; exception entries | present through the scope (all carried); Special Order stays on its existing `presence-unknown.json` entry, which applies before the scope test | decided by ticket 088 |
| 5 | Which groups change? | all with a gap; champions only | champions only: `tables/presence-coverage.json` champions abilities `sourced` to `partial` | decided by ticket 088 |
| 6 | Round 1, claude blocking: schema docs sentence missing | fix; rebut | rebut: the sentence is in `docs/schema/version-group.md` (the diff file the seat read omitted it); regenerated again after the TSDoc change | main thread |
| 7 | Round 1, gemini blocking: no test against the real exceptions file | keep the synthetic Special Order entry; read the real file | read the real `exceptions/presence-unknown.json` champions entries, parsing each key's state (round 2 found two seats flagged the first draft's hardcoded `present`) | main thread |
| 8 | Round 1, gemini blocking: four hardcoded excluded ids | derive from the pkdex records; keep | keep: `noability`, `mountaineer`, `rebound` and `persistent` are @pkmn ids pkdex holds no record for, the built dataset is not available offline, and no seat raised it again in round 2 or 3 | main thread |
| 9 | Round 1, claude and gemini minor: `carriedBy` read the Gen 9 dex | fix; decline | fix: built from `Dex.mod` of the champions mod | main thread |
| 10 | Round 1, gemini minor: TSDoc omits the `isNonstandard` branch | fix; decline | fix: `PresenceCoverage.abilities` TSDoc extended; `api/pkdex.d.ts` and `docs/schema/version-group.md` regenerated | main thread |
| 11 | `gaps.md` row 82 | leave; rewrite | rewritten and dated 2026-12-09: the 90 abilities no present or unobtainable forme carries ship `unknown` through a `partial` cell, with three sources checked and tickets 086, 088, 090 | implementer |

## Audit

Council, three seats, full mode.

| Round | claude | gemini | gpt |
| --- | --- | --- | --- |
| 1 (prior thread) | DISAPPROVE 6 | DISAPPROVE 7 | APPROVE 9 |
| 2 | APPROVE 8 | APPROVE 8 | APPROVE 9 |
| 3 (confirming) | APPROVE 9 | APPROVE 9 | APPROVE 10 |

Round 2 minor problems: claude raised that every champions exception was mapped to `present` (fixed after gemini raised the same, so two seats) and that the `gaps.md` row showed no ticket reference (declined: the row ends with `ticket 086, ticket 088, ticket 090`; the seat read a line cut at 700 characters).

Declined minor problems: 1 (the `gaps.md` reference), plus the round 1 hardcoded ids (decision 8).

## Checks

Typecheck, `bun test --timeout 30000 tests` (1177 pass, 12 skip, 0 fail), `docs:check` and the release fingerprint `--check` pass.
