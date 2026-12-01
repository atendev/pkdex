---
type: grilling
blocked_by: [003-data-licensing, 005-full-learnset-fetch, 006-id-scheme]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:57:19Z
assets: []
---

# Distribution shape

## Question

How do consumers get the data? Options:
- per-entity static JSON under a versioned path (`/v1/pokemon/{id}.json`) on GitHub Pages or jsDelivr
- an npm package
- both

Then: what file layout, precomputed indexes (e.g. move to learners) and compact encoding (learnsets are 55.9 MB, about 4.6 MB compact)? What do npm and the CDN each carry?

Evidence: [04-packaging-api.md](../assets/review/04-packaging-api.md) ("Recommended distribution shape"), [03-data-accuracy.md](../assets/review/03-data-accuracy.md).
