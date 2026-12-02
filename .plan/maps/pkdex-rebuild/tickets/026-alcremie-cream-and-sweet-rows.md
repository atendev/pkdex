---
type: grilling
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-02T04:28:18Z
assets: []
---

# Alcremie cream and sweet rows

## Question

How do PokeAPI's 63 Alcremie cream-by-sweet rows map onto pkdex appearances? [Default appearance identity](./023-default-appearance-identity.md) settled that a forme's base look is a default appearance, but left Alcremie open: Milcery's evolution edges to the 63 Alcremie rows, the default row among them, wait on this ticket. Alcremie's look is two independent axes (cream and sweet), which doesn't fit a single appearance list the way Burmy's cloaks do.

Decide how the cream and sweet axes are encoded in the Canonical ID scheme, which row is the default appearance, how the crosswalk maps the 63 rows, how Milcery's evolution edges name them (the sweets are item conditions, see [Evolution model](./008-evolution-model.md)), and how sprites name them ([Sprite model](./010-sprite-model.md)). Then update `spec.md` for the sections it touches.
