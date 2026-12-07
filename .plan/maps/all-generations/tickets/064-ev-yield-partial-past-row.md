---
type: task
blocked_by: [056-require-forme-numeric-fields]
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/056-require-forme-numeric-fields-report.md]
---

# Fix forme EV yield history where a past stat row drops one stat

## Question

A PokeAPI past stat row with `effort: 0` can still drop one of several EV stats from a forme's `evYield` history (Delcatty, 12 overlays in the fixture). Real past efforts exist (Blissey, Dusclops), so the rows cannot be ignored. Make the overlay keep the right yield. Found by [Make forme height, evYield and baseExperience required](./056-require-forme-numeric-fields.md).
