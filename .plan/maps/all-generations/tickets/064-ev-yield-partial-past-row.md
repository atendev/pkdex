---
type: task
blocked_by: [056-require-forme-numeric-fields]
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/056-require-forme-numeric-fields-report.md]
---

# Fix forme EV yield history where a past stat row drops one stat

## Question

A PokeAPI past stat row with `effort: 0` can still drop one of several EV stats from a forme's `evYield` history (Delcatty, 12 overlays in the fixture). Real past efforts exist (Blissey, Dusclops), so the rows cannot be ignored. Make the overlay keep the right yield. Found by [Make forme height, evYield and baseExperience required](./056-require-forme-numeric-fields.md).

## Answer

A PokeAPI past stat row sets an effort only when it repeats the base stat that followed it. A row that records another base stat has an unreliable effort: Delcatty's Speed row reads 0, and Alakazam's Special Defense row reads 3, which would give 6 EVs. The rule lives in `pastEfforts`, so the overlay builder and the `effortYield` check share it. On the fixture build, `evYield` overlays remain only for Blissey, Dusclops, Duskull, Misdreavus, Roselia, Slowking and Yanma.

Excluded: ignoring only zero efforts (keeps Alakazam wrong) and a curated list of bad rows. A generation that changed a base stat and an effort at once would keep the later effort; no fixture row shows one. No full-data build was run. [Decision report](../assets/064-ev-yield-partial-past-row-report.md).

Timing: wall 9m, active 8m, user 0s, wait 45s, blocked 0s | setup 6m, audit 2m (1 round) | tools 65 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 130k | cost $1.49 sonnet-5-5 + $0.01 haiku-5-5
