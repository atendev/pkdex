---
type: task
blocked_by: [155, 157, 159, 160, 161, 162, 166, 169, 171, 175, 176, 177, 178, 179, 180, 181, 182, 183, 185, 186, 187, 188, 189, 191]
claimed_by:
assets: [../assets/130-refresh-notice-and-meta-hashes-report.md, ../assets/158-refresh-manifest-after-batch-5-report.md]
---

# Refresh the build manifest and check the side-game tables after batch 5

## Question

The batch 5 merge combined [the manifest refresh](./130-refresh-notice-and-meta-hashes.md) with the Shadow rosters and Arceus materials work, and no full build could run afterwards. `manifests/build-manifest.json` (and probably `source-manifest.json`) is stale, and `tables/side-game-fields.json` was merged by hand. Run a full build, commit the refreshed files and say whether any row moved. Do it after the other open build tickets, because each of them stales the manifest again.

## Answer

Both manifests are refreshed from a full online build that started with an empty source cache. **No side-game table row moved.** The build manifest has 95 files added, 885 changed and none removed. The entity moves come from merged tickets (Grand Underground wild zones, Legends: Arceus item presence and effect history, the accepted Colosseum move shrink). Four source hashes changed, all from extractor changes rather than upstream pages. The spent `presence.colosseum.moves:-17` shrink acceptance is removed. `ids.json` is left to the release workflow.

Audit APPROVE at round 2, claude seat only ([report](../assets/158-refresh-manifest-after-batch-5-report.md)).

Timing: wall 1h42m, active 1h42m, user 0s, wait 0s, blocked 0s | setup 1h40m, audit 2m (1 round) | tools 66 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 124k | cost $1.11 sonnet-5-6 + $0.01 haiku-5-5
