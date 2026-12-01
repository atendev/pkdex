---
type: grilling
blocked_by: [013-distribution-shape, 014-client-api-contract, 015-release-and-versioning]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:39:15Z
assets: []
---

# Public docs set

## Question

What docs ship with the first public release, and where does each live? Candidates: a README rewrite (the current one documents `Dex.load()`, which doesn't exist), schema docs per entity type, per-field provenance (which source fills each field, from Field inventory), known limitations (encounter coverage gaps, sprite gaps, Nintendo/TPC content shipped by tolerance), CDN pinning guidance (from Release and versioning), and CONTRIBUTING.

Decide which of these are generated from the build (schema fingerprint, field inventory, coverage statuses) and which are hand-written, which ship in the npm package versus stay in the repo, and what the release gate checks about them.
