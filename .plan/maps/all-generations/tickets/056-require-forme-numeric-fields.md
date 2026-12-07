---
type: task
blocked_by: [028-forme-species-history]
claimed_by: wfm-all-generations-master-1796607065
assets: [assets/039-mark-todays-holes-report.md]
---

# Make forme height, evYield and baseExperience required

## Question

[Mark the missing values in today's data](./039-mark-todays-holes.md) typed forme `weight`, `height`, `evYield` and `baseExperience` as `T | Missing`, but left `height`, `evYield` and `baseExperience` optional on `Forme`, because nothing needed them required yet. Make each of the three required (a value or a marker) once [Build forme and species history](./028-forme-species-history.md) lands, update the schema, the builds, the goldens and the tests, and regenerate the schema fingerprint. See the 039 decision report for the markers already in place.
