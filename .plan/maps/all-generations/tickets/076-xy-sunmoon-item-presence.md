---
type: research
blocked_by: []
claimed_by: wfm-all-generations-master-1796781429
assets: [../assets/075-read-submod-item-rows-report.md, ../assets/076-xy-sunmoon-item-rows.md, ../assets/076-xy-sunmoon-sources.md, ../assets/076-xy-sunmoon-item-presence-report.md]
---

# Check the unread item presence rows in the x-y and sun-moon mods

## Question

Should presence read the `Items` rows of the `x-y` and `sun-moon` mods? They hold 25 and 6 rows that the builder does not read, and reading them would move 19 and 6 items to `absent`. Found by [Read the item rows of the three version sub-mods in presence](./075-read-submod-item-rows.md).

## Answer

**Yes. Presence should read the `Items` rows of `x-y` and `sun-moon`.** The change is a build task, surfaced as "Read the item rows of x-y and sun-moon in presence".

- **Source.** The pinned `@pkmn/mods`, as for the three sub-mods in [Check the unread item presence rows in three mods](./066-unread-mod-item-presence.md). `x-y` and `sun-moon` already take their formes and moves from these mods; skipping items is a gap in the build.
- **Effect.** `x-y`: 19 items go from present to absent (17 ORAS Mega Stones, Red Orb, Blue Orb) and 6 gain the `unobtainable` mark (Custap, Jaboca, Micle and Rowap Berry, Latiasite, Latiosite). `sun-moon`: 6 Ultra Sun and Ultra Moon Z-Crystals go absent (Kommonium, Lunalium, Lycanium, Mimikium, Solganium and Ultranecrozium Z).
- **Why absent is right.** `@pkmn` labels the 25 `Future`, which is absent under [Model what exists in each game](./005-presence-per-game.md). PKHeX's per-game legality and pouch tables, a check and not a value source, are consistent with this: they lack all 25 in the earlier game and list them in the later one, which does not by itself show the game files lack them. The 19 also match the Mega and Primal formes `x-y` already reads as absent.
- **Orbs.** Red and Blue Orb read absent in `x-y` too, with no exception. PokeAPI's `x-y` flavor text is not evidence against it: it has orb text for `heartgold-soulsilver`, `black-white`, `sword-shield` and `legends-arceus` too, where the orbs trigger no Primal Reversion, so the text does not show the held item exists in a group. The positive statement is `@pkmn`'s `Future` label.
- **Marks.** The 6 ship as `@pkmn`'s label, not a claim that no route exists.
- **For the task.** Add both groups to `DEX_MOD_ITEMS`; say so in the items reason of `tables/presence-coverage.json`; pin 19 absent, 6 marks and 6 absent in a test; note it in the changelog. A trial offline build passes with the change and alters only the two rosters, `version-groups.json`, `manifest.json` and the 25 item records.

**Excluded:** leaving the rows unread; keeping the orbs present through an exception; implementing the change in this research ticket.

Evidence: [findings](../assets/076-xy-sunmoon-item-rows.md), [external sources](../assets/076-xy-sunmoon-sources.md). Decisions: [report](../assets/076-xy-sunmoon-item-presence-report.md).

Timing: wall 16m, active 11m, user 0s, wait 5m, blocked 0s | research 5m, audit 10m (5 rounds) | tools 99 (26 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $2.36 sonnet-5-5 + $0.06 haiku-5-5
