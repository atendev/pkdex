---
type: task
blocked_by: [028-forme-species-history]
claimed_by: wfm-all-generations-master-1796607065
assets: [assets/039-mark-todays-holes-report.md, assets/056-require-forme-numeric-fields-report.md]
---

# Make forme height, evYield and baseExperience required

## Question

[Mark the missing values in today's data](./039-mark-todays-holes.md) typed forme `weight`, `height`, `evYield` and `baseExperience` as `T | Missing`, but left `height`, `evYield` and `baseExperience` optional on `Forme`, because nothing needed them required yet. Make each of the three required (a value or a marker) once [Build forme and species history](./028-forme-species-history.md) lands, update the schema, the builds, the goldens and the tests, and regenerate the schema fingerprint. See the 039 decision report for the markers already in place.

## Answer

`height`, `evYield` and `baseExperience` are required on `Forme`, each a value or a marker. `weight` stays optional, since Gigantamax formes leave it out. The schema fingerprint, API report and `docs/schema/forme.md` are regenerated; the goldens already held all three fields.

`evYield` history no longer writes `none-in-this-game`, which a required field may not hold. Where a past generation shows no EVs at all, no overlay is written and the snapshot yield stands, because every case inspected was a hole in PokeAPI and not a real zero.

Excluded: writing `{}`, widening the marker code to `evYield`, and writing `no-source`. A past stat row can still drop one of several EV stats (Delcatty Speed); that predates this ticket and is surfaced as a new one.

Details are in the [decision report](../assets/056-require-forme-numeric-fields-report.md).

Timing: wall 26m, active 24m, user 0s, wait 45s, blocked 0s | grill 1m, implement 21m, audit 2m (1 round) | tools 80 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 154k | cost $2.12 sonnet-5-5 + $0.01 haiku-5-5
