# Decision report: ship the Grand Underground caves as wild zone rows

Ticket: [Ship the Grand Underground caves as wild zone rows](../tickets/177-ship-grand-underground-wild-zones.md). It builds the Answer of ticket 156. No grilling.

## Decisions made while building (all by the implementer)

| Question | Options | Choice and reason |
| --- | --- | --- |
| Where does the underground data live in the PKHeX extract? | two more entries in `games`; a separate `underground` field | A separate field with national numbers only. `games` drives the wild level index, and ADR 0005 allows no level or table from these files. |
| Where is the rows builder? | inside `buildWildZones`; its own file | Its own file, `undergroundZones.ts`, merged in the `wild-zones` step. It has a different source and checks. |
| Row order within a forme | interleave by game; append | Serebii rows first, unchanged, then Brilliant Diamond and Shining Pearl. |
| Check names | reuse `serebii:zones-*`; new | `bdsp:zones-rows`, `bdsp:zones-roster`, `bdsp:zones-pkhex`. |
| `@source` of the `WildZone` fields | two tags; `serebii > bulbapedia` | The second. The docs check allows one tag. The two sources cover different games, so the order decides nothing. |
| Manifests | hand edit; leave | Left. `source-manifest.json` and `build-manifest.json` are written by a networked build and do not yet list the two files or the new counts. |

## Evidence

- `bun test tests`: 1735 pass. Typecheck, `docs:check` and `release fingerprint --check` pass.
- Fixture build: no errors, 1,482 zone rows for 203 formes (738 and 744).
- The fetched underground files match the hashes of ticket 156 (`39576591...`, `f23a620e...`). The other wild tables did not change.
- No live networked build was run.

## Audit

Council, single mode (claude seat, haiku): gemini weekly quota used up, Copilot credits 17 of 20 needed. Round 1: APPROVE, 8.

- Declined, minor: ADR 0005's 2026-12-09 update still says "Six files are read". It is a dated entry, and it links the 2026-12-23 update that adds the two.

## Gates

No commit question and no CI run, as the master's brief says.
