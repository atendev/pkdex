---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/119-bulbapedia-source-report.md]
---

# Refresh the NOTICE and meta.json hashes in the build manifest

## Question

[Add Bulbapedia as a community-compiled source](./119-bulbapedia-source.md) changed `NOTICE` and the source manifest, and could not rebuild `meta.json` offline, so `manifests/build-manifest.json` holds a stale `NOTICE` hash and a stale `meta.json` hash (the `NOTICE` hash was already stale before that ticket). The master's CI build refreshes them. Confirm the refresh on the batch CI run, commit the refreshed manifest, and say whether any other hash moved. Needs a build with the full source cache, which this checkout does not have.

Ticket 122 adds to this: `manifests/build-manifest.json` `entities` and `files` lack `statusConditions` and `status-conditions.json`, and the `NOTICE`, `LICENSE-DATA` and `meta.json` hashes are stale. The same refresh covers them.

## Answer

Done in `9d903dc` from one full online build (0 errors). `manifests/build-manifest.json` now has current `NOTICE`, `LICENSE-DATA` and `meta.json` hashes and lists `statusConditions` and `status-conditions.json`. All 13926 file hashes match the built data.

Other hashes did move: 1098 files added, 1889 changed, none removed. Entity counts changed for six new and six existing entities. PokeAPI's formSprites, itemPrices and sprites queries changed upstream. Full counts are in [the decision report](../assets/130-refresh-notice-and-meta-hashes-report.md).

The same build needed two extractor fixes (BDSP division labels, Almar item markup) and refreshed fixtures, golden moves and the schema fingerprint. Confirmation on the batch CI run is left to the master.

Timing: wall 1h28m, active 1h20m, user 5m, wait 2m, blocked 0s | setup 4m, implement 1h18m, audit 4m (3 rounds) | tools 142 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 202k | cost $3.25 sonnet-5-6 + $0.01 haiku-5-5
