---
type: grilling
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Decide whether Mega Dimension serves the Z-A learnsets

## Question

Surfaced by [Check Fortelle/pokemon-learnsets as a learnset source](./058-fortelle-learnsets-source.md); read its report first. [Settle where Z-A learnsets come from](./036-za-learnset-source.md) ships no learnsets for Mega Dimension and gives it a gap row. Decide whether that stands or Mega Dimension serves the Z-A learnsets.

## Answer

Decided in auto mode on 2026-12-06: the main thread wrote the questions and a grilling subagent answered them. Details: [findings](../assets/061-mega-dimension-za-learnsets.md) and [decision report](../assets/061-mega-dimension-za-learnsets-report.md).

### Facts

- PokeAPI (commit `5787c890`): `legends-za` has 23,776 learnset rows and 160 machines. `mega-dimension` has 0 rows and 53 machines (TM108 to TM160), each identical in number, item and move to a `legends-za` machine.
- The other four DLC groups also have 0 learnset rows. Every Teal Mask and Indigo Disk machine is in the `scarlet-violet` table. Isle of Armor and Crown Tundra have no machines.
- Fortelle reads the ROMs and has no DLC split for Z-A 2.0.0, Sword/Shield 1.3.0 or Scarlet/Violet 3.0.0. A game's final patch has one learnset table for the base game and its DLC.

### Decision

- Mega Dimension serves the Z-A learnsets, and so does every DLC group: a learnset or move-learner query that names a DLC group reads its base game's rows (Isle of Armor and Crown Tundra from `sword-shield`, Teal Mask and Indigo Disk from `scarlet-violet`, Mega Dimension from `legends-za`). Nothing is copied.
- It applies to the plain `learnsets.get` and `moves.learners` with an explicit `versionGroup`, and so to a game view, which passes its group through. `machines.get` keeps the DLC group's own table. Every other group still never falls back.
- The result's `versionGroup` names the group whose rows answered, such as `legends-za`. No schema change.
- The mapping ships in `version-groups.json`, written by the build from `DLC_BASE`, so there is one list. The field name follows `CONTEXT.md`, avoids "base game" and gets a glossary entry.
- The build fails if a DLC group has PokeAPI learnset rows of its own, or if a DLC machine (number, item, move) is not in its base game's table. A new upstream split reopens this decision.
- The Mega Dimension learnset gap row is dropped. The learnset docs say a DLC group's learnsets are its base game's final patch.
- Built by [Serve DLC learnsets from the base game](./063-dlc-learnsets-read-through.md) (task, surfaced).

### Reason

The games have no DLC learnset table, so no source can supply one and the gap row's "fill later from a new source" cannot happen. An empty answer for Mega Lucario in Mega Dimension is wrong, while the `legends-za` rows are the ones that game uses. Presence already copies the base game for all five DLC groups, so learnsets now match it.

### Excluded

- Keeping the empty result and the gap row.
- Copying rows into the DLC groups at build time (036's exclusion stands).
- Letting a DLC group's own rows win at query time. The build assertion would make that branch dead code.
- A new field naming the requested group, and two separate mapping lists.
- Folding the work into [Build the game view and strict options](./018-game-view-and-strict-options.md): the change is in the plain calls.

### Supersedes

- [Settle where Z-A learnsets come from](./036-za-learnset-source.md): "Mega Dimension ships no learnsets of its own for now ... A gap row records this. It can be filled later by hand or from a new source." That answer covered Mega Dimension only; this one covers all five DLC groups.
- Spec section 6 (the Mega Dimension learnset bullet) and section 11 ("A `mega-dimension` view has no learnsets of its own"). The task ticket rewrites both.

Timing: wall 8m, active 6m, user 0s, wait 2m, blocked 0s | grill 4m, audit 4m (1 round) | tools 63 (5 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 136k | cost $2.66 opus-5-5 + $0.01 haiku-5-5 + $0.13 sonnet-5-5
