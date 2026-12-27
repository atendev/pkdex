# Decision report: Champions battle forme absence

Audit: council APPROVE, round 1. claude 8, gemini 8, gpt 10. Commit gate: master's brief says commit without asking. CI: left to the master.

## Decisions

| Question | Options | Choice | Who |
|---|---|---|---|
| Where the rule runs | in the source verdict; or in `build.ts` after exceptions | Source verdict (`createVerdict`, `champions` formes only). A presence entry for a parent therefore does not move its battle formes; none exists today. | implementer |
| How to test the list case | skip it; or an exported pure helper | `demoteBattleOnly`, unit tested. Every list-valued `battleOnly` forme has a mod row today. | implementer |
| Which groups | `champions` only; or every mod group | `champions` only, as the ticket says. | ticket 085 |
| Chained parents | read the parent's raw mod value; or apply the rule to the parent too | Apply it to the parent too. | implementer |
| Ability gap row (81) | leave; or update | Updated to 90. The ten formes were the only present carriers of nine abilities. | implementer |
| Spec | leave; or add the rule to section 6 | Added. | implementer |

## Evidence

- Full offline builds with and without the rule differ only in `manifest.json` (and the build manifest) and `presence/champions.json`: formes present 399 to 389, the ten removed, none added.
- Cramorant, Eiscue, Meloetta, Minior, Ogerpon and Terapagos have no present forme left.
- 1173 tests pass, 12 skip. Typecheck, release fingerprint `--check` and `docs:check` pass.

## Declined minor problems

1. An unknown `battleOnly` name would count as an absent parent without an error (claude). Names are upstream dex data, and the test pins the exact ten, so a new demotion fails it.
2. No test pins the count of 90 (claude). Gap rows are reconciled by hand, per the map Notes.
3. The list case has no real-data test (claude). No such forme exists.
4. An empty `battleOnly` list would demote (gemini). Showdown has no empty list.
