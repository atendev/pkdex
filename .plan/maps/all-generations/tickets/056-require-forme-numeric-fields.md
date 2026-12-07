---
type: task
blocked_by: [028-forme-species-history]
claimed_by: wfm-all-generations-master-1796607065
assets: [assets/039-mark-todays-holes-report.md]
---

# Make forme height, evYield and baseExperience required

## Question

[Mark the missing values in today's data](./039-mark-todays-holes.md) typed forme `weight`, `height`, `evYield` and `baseExperience` as `T | Missing`, but left `height`, `evYield` and `baseExperience` optional on `Forme`, because nothing needed them required yet. Make each of the three required (a value or a marker) once [Build forme and species history](./028-forme-species-history.md) lands, update the schema, the builds, the goldens and the tests, and regenerate the schema fingerprint. See the 039 decision report for the markers already in place.

## Handoff

Branch `t3/forme-required-auto-mode`. Code commit `a271dd2`. Reason: context limit (152k).

Done: implementation, tests, fingerprint, API report, schema docs. Council round 1 of 5: APPROVE (claude 8, gemini 9, gpt 9), no open problems, 2 minors declined. Decision report written at `assets/056-require-forme-numeric-fields-report.md`.

Left, in order:
1. Run the Timing close (runner "Timing" section).
2. Add `## Answer` to this ticket, list the report in `assets:`, delete this section.
3. Commit with `[skip ci]`, push, return DONE. No more audit, no CI, no map.md edit.

Answer gist: the three fields are required (value or marker); where a past game shows no EVs at all, no overlay is written and the snapshot yield stands.

Decisions line: `- [Make forme height, evYield and baseExperience required](./tickets/056-require-forme-numeric-fields.md): all three are required, a value or a marker, and `weight` stays optional. `evYield` history no longer writes `none-in-this-game`; where PokeAPI shows no effort at all, the snapshot yield stands.`

Surfaced: `Fix forme EV yield history where a past stat row drops one stat | task | blocked by Make forme height, evYield and baseExperience required` (Delcatty Speed).

Read first: the decision report. Nothing else is needed.
