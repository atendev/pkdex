---
type: task
blocked_by: [155, 157, 159, 160, 161, 162, 166, 169, 171, 175, 176, 177, 178, 179, 180, 181, 182, 183, 185, 186, 187, 188, 189, 191]
claimed_by:
assets: [../assets/130-refresh-notice-and-meta-hashes-report.md]
---

# Refresh the build manifest and check the side-game tables after batch 5

## Question

The batch 5 merge combined [the manifest refresh](./130-refresh-notice-and-meta-hashes.md) with the Shadow rosters and Arceus materials work, and no full build could run afterwards. `manifests/build-manifest.json` (and probably `source-manifest.json`) is stale, and `tables/side-game-fields.json` was merged by hand. Run a full build, commit the refreshed files and say whether any row moved. Do it after the other open build tickets, because each of them stales the manifest again.
