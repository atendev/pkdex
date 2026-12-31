---
type: task
blocked_by: [031-release-docs, 038-real-build-golden-records]
assets: []
---

# Rebuild from fresh sources and commit the manifests

## Question

The committed `manifests/` lack the new PokeAPI queries and Bulbapedia pages, because the local source cache was partly stale. Run a build with fresh sources and commit what it writes. Bulbapedia: its API only, one request every 5 seconds.

## Done when

- [ ] `manifests/` comes from a fresh-source build and no pin moved back.
- [ ] Tests, type check and `bun run docs:check` pass
