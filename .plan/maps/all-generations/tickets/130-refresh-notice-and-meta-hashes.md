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
