---
type: grilling
blocked_by: [001-side-game-sources, 002-version-group-history-sources]
claimed_by: wfm-all-generations-master-1796240009
assets: []
---

# Define the history key and vocabulary

## Question

History is kept per version group, side games included. The old spec and `CONTEXT.md` define an overlay per (entity, generation), so what is the new unit? Settle how a value known only per generation maps onto its version groups, how DLC groups and side games sit in the order (a side game is not "after" or "before" a mainline group in value terms), what the Gen 9 snapshot is relative to, and the terms in `CONTEXT.md`. Supersede the overlay ADR where needed.

## Answer

History is keyed by (entity, version group). The [ADR 0002](../../../../docs/adr/0002-history-keyed-by-version-group.md) supersedes the generation-overlay consequence of ADR 0001 and rebuild spec line 12, and `CONTEXT.md` carries the terms.

- **Unit.** One value per entity per version group, for the 32 groups pkdex ships. Not per generation, because values change inside one (Hypnosis in Diamond/Pearl, Let's Go, Z-A). Not per game, because a group's games share data.
- **Generation values.** A value a source gives only per generation applies to every version group of that generation, side games and DLC groups included. A group's generation is PokeAPI's `generation`, as shipped.
- **Resolution.** Each group resolves on its own: the `@pkmn` value for its generation, then a source difference for that group, then its mods (the order research ticket 002 found). PokeAPI's version-group rows are read against the generation's reference group. An entity absent from the reference group still takes the generation's `@pkmn` value.
- **Order.** Version groups have no order in value terms. No group inherits from another, so a side game is neither before nor after a mainline group. PokeAPI's `versiongroup.order` is used only inside the PokeAPI difference step and for display.
- **DLC groups** are version groups of their own. **Patched games** carry their final patch. Earlier patch states (`gen9predlc`, `gen9dlc1`) are not modelled. So scarlet-violet, The Teal Mask and The Indigo Disk all take the final-patch Gen 9 values, and the two DLC groups get an overlay only where a source gives them a value of their own. The Isle of Armor and The Crown Tundra take the Gen 8 values as Sword-Shield does, and Mega Dimension resolves like Legends: Z-A.
- **Snapshot.** The top-level values are scarlet-violet's, the Gen 9 reference group, in its final patch. An entity absent from scarlet-violet keeps its last `@pkmn` Gen 9 values. A version group overlay holds the history fields whose value in a group differs from the snapshot, each replacing the whole value. Overlays never chain.
- **Presence.** A group holds a value only for an entity present in it. The presence rule is [Model what exists in each game](./005-presence-per-game.md)'s.
- **Value granularity.** Each (history field, version group) is `version-group` when a source specific to that group has at least one row or override for the field there, else `generation`. It records how a value was sourced, never that it was checked.
- **Unchanged.** `introducedIn`, `availability`, the event distribution `generation` and every shipped record keep their meaning.
- **Terms.** Removed: Generation overlay. Added: History field, Version group overlay, Generation value, Reference group, Value granularity, Side game (Colosseum, XD, Let's Go, Brilliant Diamond-Shining Pearl, Legends: Arceus, Legends: Z-A, Champions, as ticket 001 used it), DLC group (The Isle of Armor, The Crown Tundra, The Teal Mask, The Indigo Disk, Mega Dimension). Redefined: Snapshot, Game, Version group.

**Excluded:** generation overlays with version-group exceptions, a per-game key, an ordered chain where each group inherits the last, parent links from side games or DLC groups to a mainline group, patch states as groups or as a second key, and a granularity marker on each value.

**Left to other tickets:** where overlays and the granularity marker are stored, and whether overlays are stored as differences or in full ([Choose the storage layout for history](./010-storage-and-schema-version.md)); a VersionGroup `order` field for display, never for inheritance ([Prototype asking the client about a game](./011-client-api-for-games.md)); which source wins per field ([Decide source authority for historical values](./004-source-authority-and-conflicts.md)); which fields are history fields ([Choose which fields carry history](./007-history-fields.md)).

Every decision, with its options and who made it, is in the [decision report](../assets/003-history-key-and-vocabulary-report.md).

Timing: wall 6m, active 6m, user 0s, wait 0s, blocked 0s | grill 3m, implement 54s, audit 1m (2 rounds), gate 31s | tools 49 (7 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 130k | cost $2.31 opus-5-5 + $0.01 haiku-5-5 + $0.12 sonnet-5-5
