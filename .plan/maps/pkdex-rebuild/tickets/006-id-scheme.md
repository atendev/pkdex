---
type: grilling
blocked_by: [004-domain-model]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:46:02Z
assets: []
---

# Canonical ID scheme

## Question

Which single ID format do all entities and cross-references use: Showdown ids (`swordsdance`), PokeAPI slugs (`swords-dance`), or a pkdex-owned slug? Then:
- how are formes and regional variants named
- are alternate IDs from other sources stored for lookup
- what does the build do with a reference it can't resolve

Today 47,816 learnset move keys don't resolve, and mismatched formes break sprite URLs.

Evidence: [03-data-accuracy.md](../assets/review/03-data-accuracy.md), [04-packaging-api.md](../assets/review/04-packaging-api.md), [01-ingestion-core.md](../assets/review/01-ingestion-core.md).
