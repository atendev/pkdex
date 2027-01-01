---
type: task
blocked_by: [031-release-docs, 038-real-build-golden-records]
assets: [assets/034-fresh-source-manifests-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T18:52:02Z
---

# Rebuild from fresh sources and commit the manifests

## Question

The committed `manifests/` lack the new PokeAPI queries and Bulbapedia pages, because the local source cache was partly stale. Run a build with fresh sources and commit what it writes. Bulbapedia: its API only, one request every 5 seconds.

Then run `bun run release fingerprint`: the new folders' file patterns, such as `shops/*.json` and `side-features/*.json`, appear only once the build manifest lists them.

## Done when

- [x] `manifests/` comes from a fresh-source build and no pin moved back.
- [x] Tests, type check and `bun run docs:check` pass

## Answer

`manifests/` now comes from a build that started with an empty source cache. The release fingerprint lists the new folders, and the description gap table and `docs/limitations.md` follow the build.

Reason: the old cache was partly stale, so the committed manifests lacked the new queries and pages.

No source pin moved back. The package is 12.2 MB to download, over the 12 MB warning and under the 15 MB failure line. Excluded: publishing anything, and changing code or data rules.

Details: [report](../assets/034-fresh-source-manifests-report.md).
