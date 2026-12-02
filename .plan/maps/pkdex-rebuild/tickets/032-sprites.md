---
type: task
blocked_by: [029-core-entities, 042-items]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T11:55:00Z
assets: []
---

# Implement sprites

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 9, 13.2 (sprites path), 19.2 G2. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the sprite model: PokeAPI/sprites tree at the pinned commit as the only source, file stems per (set, variant) under the pkdex vocabulary, derived URLs, sprite-gap listing, item sprites from PokeAPI item rows, build checks 1 to 7, 9 and 10, and a compact on-disk encoding that keeps every file under 1 MB (record the choice in the ticket Answer). Delete the 11.3 MB `sprites.json` and `scripts/utils/sprites.ts` as they are replaced.

Done: sprite data builds, the checks run, no file exceeds 1 MB. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.
