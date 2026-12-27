---
type: research
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/059-version-group-granularity-report.md, ../assets/066-unread-mod-item-rows.md, ../assets/066-unread-mod-item-presence-report.md]
---

# Check the unread item presence rows in three mods

## Question

The `ruby-sapphire`, `firered-leafgreen` and `black-white` mods have `Items` `isNonstandard` rows that the presence builder never reads. Only `champions` and BDSP items use the mod. Does a source support those rows, and should presence read them? Found by [Write version group granularity to version-groups.json](./059-version-group-granularity.md).

## Answer

**Yes to both. Presence should read the three mods' item rows.** The change is a build task, surfaced as "Read the item rows of the three version sub-mods in presence".

- **Source.** The pinned `@pkmn/mods` is the source. [Model what exists in each game](./005-presence-per-game.md) already says `gen3rs`, `gen3frlg` and `gen5bw1` give their group its own presence, and that the unobtainable mark comes from `@pkmn`. Skipping their items is a gap in the build, not a decision.
- **Effect.** No item changes between present and absent. The marks added are 6 in Ruby-Sapphire, 35 in FireRed-LeafGreen and 10 in Black-White.
- **What the mark means.** `unobtainable` means "`@pkmn` labels this item Unobtainable for the group". It is not a pkdex claim that no route exists. Neither Showdown nor `@pkmn` documents the criterion.
- **Checks.** The pret reading and PokeAPI wild held items found no single-player way to get any Gen 3 row. 14 FireRed-LeafGreen berries can be got through link play or Wonder News. They keep the mark: it is `@pkmn`'s label as [Model what exists in each game](./005-presence-per-game.md) defines it, pret is a check and not a value source, and a `present` entry in `presence-unknown.json` is for presence findings, not for overruling a label. They stay present either way.
- **Black-White.** All ten ship marked. No primary source exists. Serebii's grid marks Custap Berry and Soul Dew "Yes" for Black and White, but it also marks Soul Dew "Yes" for FireRed-LeafGreen, which has no in-game source for it, so the grid does not show an in-game route.
- **For the task.** Add the three groups to `DEX_MOD_ITEMS`; `hasOwnPresenceSource` then also makes `presence.items` `version-group` granularity for them, and the items reason in `tables/presence-coverage.json` needs to say so. Ship a test that pins the three mark counts. Where the docs describe `unobtainable`, say it is `@pkmn`'s label.

**Excluded:** leaving the rows unread; hand-removing marks for the link-play berries; implementing the change in this research ticket.

Evidence: [findings](../assets/066-unread-mod-item-rows.md). Decisions: [report](../assets/066-unread-mod-item-presence-report.md).

Timing: wall 12m, active 11m, user 0s, wait 46s, blocked 0s | research 5m, audit 5m (2 rounds) | tools 143 (63 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 156k | cost $2.14 sonnet-5-5 + $0.09 haiku-5-5
