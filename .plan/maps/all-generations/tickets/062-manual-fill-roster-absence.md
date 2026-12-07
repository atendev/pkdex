---
type: task
blocked_by: [038-manual-fill-file]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Match manual fill to rosters the way the item builder does

## Question

`present()` in `manualFill.ts` treats a group with no roster as absent, unlike the item history builder. A top level fill of an item history field would also change Colosseum, XD, Let's Go, Legends: Arceus, Z-A and Mega Dimension where they have no overlay for it. The only such top level markers today are `naturalGift: did-not-exist`. Found while merging [Build the manual fill file](./038-manual-fill-file.md) and [Build ability and item history](./029-ability-item-history.md).
