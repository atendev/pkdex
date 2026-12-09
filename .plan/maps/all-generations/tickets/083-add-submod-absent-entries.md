---
type: task
blocked_by: [078-submod-later-debut-formes]
claimed_by: wfm-all-generations-master-1796784492
assets: [../assets/078-submod-later-debut-formes-report.md, ../assets/078-proposed-entries.json]
---

# Add the six sub-mod absent entries

## Question

Build what [Check the sub-mod formes PokeAPI says debut later](./078-submod-later-debut-formes.md) decided: add the six `absent` entries from `assets/078-proposed-entries.json` to `exceptions/presence-unknown.json`, with the full PKHeX file paths and lines given in the report.

## Answer

The six `absent` entries are in `exceptions/presence-unknown.json`: Deoxys Attack, Defense and Speed in Ruby-Sapphire, Deoxys Speed in FireRed-LeafGreen, Keldeo-Resolute in Black-White and Totem Togedemaru in Sun-Moon. The Keldeo and Togedemaru reasons carry full PKHeX paths and lines, plus the B2W2 record size. Golden cases cover the four groups, and the full offline build passes with 0 errors.

Excluded: the manifests the build rewrote, and any change to the debut-group rule.

Decision report: [083 report](../assets/083-add-submod-absent-entries-report.md).

Timing: wall 9m, active 9m, user 0s, wait 0s, blocked 0s | implement 6m, audit 3m (1 round) | tools 49 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 128k | cost $1.20 sonnet-5-5 + $0.01 haiku-5-5
