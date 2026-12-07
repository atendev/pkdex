---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core, 020-view-missing-fields]
claimed_by: wfm-all-generations-master-1796607065
assets: [027-move-history-report.md]
---

# Build move history

## Question

Ship overlays for every move history field, effect text included, with side-game `no-source` markers (Legends: Arceus, Z-A and Mega Dimension power, accuracy, PP and effects, and Growth's type in Z-A), `moveCategory` shapes, the simulator devices, Curse's `???` type and their history facts. Add the gap rows it finds. Read [spec.md](../spec.md) section 2.1, 3.1, 4 and 5.

## Answer

Move history ships. Each move carries `history: { [vg]: overlay }` for the groups where it is present or unknown, holding only the fields that differ from the snapshot. 618 of 935 moves have it, about 1.96 MB of overlays, and the largest move file is 29 KB.

- Resolver fields (type, category, power, accuracy, PP, priority, target) come from the history resolver. The rest, effect text included, come from the group's `@pkmn` entry with its mod laid over it.
- Legends: Arceus, Z-A and Mega Dimension hold `no-source` on power, accuracy, PP, crit ratio and effect fields, as does Growth's type in Z-A and Mega Dimension.
- Move overlays may mark fields the record type does not (`OVERLAY_MARKER_FIELDS`), so views must type those as `T | Missing`.
- Champions Curse keeps its ailment, since the mod only moved it into code. Japanese Red/Green Blizzard text says 10% against a shipped 30%, which has a gap row.
- Excluded: the Shadow Rush fact, which belongs to the Shadow ticket (030).

Details and declined audit minors: [decision report](../assets/027-move-history-report.md).

Timing: wall 29m, active 26m, user 0s, wait 1m, blocked 0s | setup 51s, implement 17m, audit 5m (2 rounds), fix 3m, handoff 39s | tools 225 (4 subagent) | limits 0, compactions 0, handoffs 3 | ctx peak 155k | cost $5.37 sonnet-5-5 + $0.02 haiku-5-5
