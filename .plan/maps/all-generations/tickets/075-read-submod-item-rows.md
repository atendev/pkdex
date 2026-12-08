---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/066-unread-mod-item-presence-report.md]
---

# Read the item rows of the three version sub-mods in presence

## Question

Make the presence builder read the `Items` `isNonstandard` rows of the `gen3rs`, `gen3frlg` and `gen5bw1` mods, as [Check the unread item presence rows in three mods](./066-unread-mod-item-presence.md) decided: 6, 35 and 10 new marks, with no present or absent change.

## Answer

**Presence now reads the item rows of `gen3rs`, `gen3frlg` and `gen5bw1`.** The three groups are in `DEX_MOD_ITEMS`.

- A full offline build adds 6, 35 and 10 `unobtainable` item marks in Ruby-Sapphire, FireRed-LeafGreen and Black-White. No item changes between present and absent.
- `presence.items` is now `version-group` granularity for the three, and their rows in `tables/presence-coverage.json` name the mod.
- README, `CONTEXT.md` and the view type say `unobtainable` is `@pkmn`'s label, not a claim that no route exists.

**Excluded:** the `x-y` and `sun-moon` item rows, which would move items to absent. They are surfaced as a new ticket.

Decisions: [report](../assets/075-read-submod-item-rows-report.md).

Timing: wall 9m, active 9m, user 0s, wait 0s, blocked 0s | implement 6m, audit 2m (1 round) | tools 69 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 142k | cost $1.55 sonnet-5-5 + $0.00 haiku-5-5
