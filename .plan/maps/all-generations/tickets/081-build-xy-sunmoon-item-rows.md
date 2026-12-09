---
type: task
blocked_by: [076-xy-sunmoon-item-presence]
claimed_by: wfm-all-generations-master-1796782722
assets: [../assets/076-xy-sunmoon-item-presence-report.md, ../assets/076-xy-sunmoon-item-rows.md, ../assets/081-build-xy-sunmoon-item-rows-report.md]
---

# Read the item rows of x-y and sun-moon in presence

## Question

Build what [Check the unread item presence rows in the x-y and sun-moon mods](./076-xy-sunmoon-item-presence.md) decided: add both groups to `DEX_MOD_ITEMS`, say so in the items reason of `tables/presence-coverage.json`, pin 19 absent and 6 marks for `x-y` and 6 absent for `sun-moon` in a test, and note it in the changelog.

## Answer

**Done.** Presence reads the `Items` rows of the `gen6xy` and `gen7sm` mods.

- `x-y`: 19 items are absent (17 Mega Stones, Red Orb, Blue Orb) and 6 gain the `unobtainable` mark. Items present go from 763 to 744.
- `sun-moon`: 6 Z-Crystals are absent. Items present go from 1041 to 1035.
- `DEX_MOD_ITEMS`, the two items reasons in `tables/presence-coverage.json`, a test that pins the item IDs, and a changelog line under Unreleased.

An offline build before and after differs only in the two rosters, the 25 item records, `version-groups.json` and `manifest.json`.

Decisions: [report](../assets/081-build-xy-sunmoon-item-rows-report.md).

Timing: wall 6m, active 6m, user 0s, wait 12s, blocked 0s | implement 5m, audit 57s (1 round) | tools 54 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 131k | cost $1.24 sonnet-5-5 + $0.01 haiku-5-5
