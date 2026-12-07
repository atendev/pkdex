---
type: task
blocked_by: [038-manual-fill-file]
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/062-manual-fill-roster-absence-report.md]
---

# Match manual fill to rosters the way the item builder does

## Question

`present()` in `manualFill.ts` treats a group with no roster as absent, unlike the item history builder. A top level fill of an item history field would also change Colosseum, XD, Let's Go, Legends: Arceus, Z-A and Mega Dimension where they have no overlay for it. The only such top level markers today are `naturalGift: did-not-exist`. Found while merging [Build the manual fill file](./038-manual-fill-file.md) and [Build ability and item history](./029-ability-item-history.md).

## Answer

`present()` in `manualFill.ts` now uses the history builder's rule, `hasOverlayPlace`: a group with no roster of the kind holds the record from its `introducedIn` on. A top-level fill leaves those groups reading what they read before, and a `:<versionGroup>` key now applies in them. This covers items in the six rosterless groups, and formes and species in Colosseum and XD. Types keep `typePresentAt`. Copying the roster test into `manualFill.ts` was rejected, so the two cannot drift. See the [report](../assets/062-manual-fill-roster-absence-report.md).

Timing: wall 11m, active 11m, user 0s, wait 0s, blocked 0s | implement 7m, audit 3m (1 round) | tools 61 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 147k | cost $1.74 sonnet-5-5 + $0.01 haiku-5-5
