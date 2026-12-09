# Decision report: x-y and sun-moon item rows

State: approved in council round 5 of 5: claude 8, gemini 9, gpt 9.

| Question | Options | Choice | Who |
|---|---|---|---|
| Read the two mods' item rows? | read; leave unread | read: `x-y` and `sun-moon` already take formes and moves from these mods | main thread |
| Red and Blue Orb in `x-y` | absent; present by exception | absent: `@pkmn` says `Future`, PKHeX's X/Y table lacks them | main thread |
| The six `Unobtainable` rows | ship the mark; drop it | ship it as `@pkmn`'s label, as decided for the three sub-mods | main thread |
| Implement here? | yes; surface a task | surface a task | main thread |

## Audit, round 1

- claude (haiku): APPROVE 8. Minor: the unread-mods claim had no count (fixed); the orb argument was not stated (fixed); the Z-Crystal support leans partly on a PKHeX missing row (declined: PKHeX is a check, the value comes from `@pkmn`, and PokeAPI has only Ultra Sun and Ultra Moon text).
- gpt (gpt-6.1-sol): APPROVE 8. Minor: 31 against 25 looked inconsistent (clarified).
- gemini: did not start. `gemini-4-argon-high`, named in the council-audit seat table, is not advertised by `antigravity`. No substitute was used. Earlier reports on this map name `gemini-4-neon`, which is still advertised.

## Audit, rounds 2 to 5

The gemini seat ran on `gemini-4-neon` after round 1.

- Round 2: claude raised "marks rest on the `@pkmn` label" (declined: the answer says the mark is `@pkmn`'s label, not a claim that no route exists, as decided for the three sub-mods). The round's other replies were not recorded in the handoff.
- Round 3: gemini APPROVE 9. Fixes from rounds 2 and 3 are in commit dfd471d.
- Round 4: claude DISAPPROVE 7, gpt APPROVE 9. Claude's four problems were fixed: the six marked items and six crystals named; PKHeX stated as consistent-with; forme check output added; orb flavor text lookup added.
- Round 5: claude APPROVE 8, gemini APPROVE 9, gpt APPROVE 9.

Declined minor problems (3, all claude):

1. Round 1: Z-Crystal support leans partly on a PKHeX missing row.
2. Round 2: the marks rest on the `@pkmn` label.
3. Round 5: "PKHeX lacks all 25" overclaims because the six marked items were not checked. Declined as a misreading: the 25 are the `Future` rows (19 in `x-y`, 6 in `sun-moon`), and the six marks are `Unobtainable` rows outside that count.

## Gates

Runner under wayfinder-master: commit without asking, no CI run, map.md left to the master. The Jev audit was run by the parent.
