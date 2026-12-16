# Ticket 152 decision report: ship `Move.plusMove` power for the 253 damaging Z-A moves

Build ticket, auto mode, no grilling. Audit: council two-seat (gpt skipped, Copilot credits 18), approved in round 2: claude 8, gemini 10.

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | What does a Plus Move value ship as? | page power; dump variant power | `{ power: dump variant power, cooldown: page cooldown }`, per ticket 150 | implementer |
| 2 | How is the page checked against the dump? | float compare; integer compare | Integer: `page * 10 === dump * 12`, no float rounding. Rogue keeps `page === dump` | implementer |
| 3 | What happens on a mismatch? | fail the build; `no-source` marker | Marker, as the Rogue conflicts already do. Source drift then shows as a gap, not a broken build | implementer |
| 4 | Is the 1.2 a field? | field; docs limitation | Docs limitation only (ticket 150). `docs/limitations.md` records 1.2 and 1.3 and that they rest on Bulbapedia alone | ticket 150 |
| 5 | Where do the field docs live? | edit `docs/schema/move.md` | Edit the JSDoc in `src/records.ts`, then run `docs:schema` and `api-report` (gemini found the doc is generated) | council seat, fixed |
| 6 | Gap rows | remove both; split | The 253-move part of the gap row is removed. The 7 Rogue markers stay as their own row | implementer |

Check against live data: not run. Bulbapedia and the dump are unreachable from this worktree. Ticket 150 ran the same extractor against revision 4682830 and dump `0eb14d7` and found 253 of 253 equal. The unit tests cover Water Shuriken (page 90, dump 75), a conflict, and a power-free move.

## Audit

Round 1: claude APPROVE 8, gemini DISAPPROVE 7.
- Fixed (blocking, gemini): `docs/schema/move.md` is generated from `src/records.ts`; the text now lives there, with the doc and `api/pkdex.d.ts` regenerated.
- Fixed (blocking, gemini): the CHANGELOG said "equals" for Plus; it now says the page is 1.2 times the dump's.
- Fixed (minor, gemini): ADR opening sentence; a test case for a Plus conflict (`pound`) restores the `no-source` assertion.
- Rebutted (minor, claude): committed data might hold old markers. No committed table holds `plusMove` values; only `manifests/schema-fingerprint.json` lists the field name.
Round 2: gemini APPROVE 10, claude APPROVE 8.
- Declined (minor, claude): `@source bulbapedia` on `plusMove` while the power comes from the dump. The field is read from both and the cooldown is Bulbapedia's; changing the tag ripples through the fingerprint for no data change.
- Declined (minor, claude): the dump's Plus row repeats base in 339 of 340, so the check is page = 1.2 x dump and not independent sourcing. The ADR and limitations already disclose it.

Skipped gates: Jev audit (parent ran it), unslop, commit question, CI (billing block).

Surfaced: none.
