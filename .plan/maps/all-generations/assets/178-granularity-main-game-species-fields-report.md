# Decision report: name the table-sourced species fields in `granularity` for the main games

All decisions by the implementer unless noted. This was a task ticket, so no grilling ran.

| Question | Options | Choice and why |
|---|---|---|
| How to list them? | A second list for main games; drop the side-game gate | Drop the gate. Any group whose PKHeX or XD row holds a field now lists it, on the same rules as 176. |
| Gen 1 species fields | Keep the species loop from Gen 2; start at Gen 1 | Start at Gen 1. The tables supply catch rate and growth rate there. Egg group comparison still starts at Gen 2. |
| Gen 2 base friendship, which the tables lack | Leave inferred; count pret's constant | Count it. `buildFormeHistory` already takes it from pret, the game's own engine value. |
| Japanese groups' catch rate, taken from the Red and Blue table | List it; leave it out | Leave it out. The table belongs to another group, and granularity means a source specific to the group. |
| Fields a game does not ship from its table | Same rules as 176 | Abilities are left out where the mechanic is absent; effort yield is listed only where a row yields. |

## Evidence

Full builds before and after from one source cache differ only in `version-groups.json` and `manifest.json`. Every main group with a PKHeX table (`red-blue` to `the-indigo-disk`) gains keys and none is lost. The side games, `mega-dimension` and the Japanese groups are unchanged. Regenerating `tables/side-game-fields.json` leaves it as it was.

1713 tests pass, 12 skip. Type check and `docs:check` are clean.

## Audit

Council approved in round 2 (auto mode, two seats): claude 8, gemini 9, gpt skipped (Copilot credits 17, not over 20). No minor problems declined.

Round 1 had claude at 6. Both points were rebutted and dropped in round 2: Gen 1 and 2 tables have no effort yield, so none is listed there, and granularity records that a source has a row, not that an overlay is written.
