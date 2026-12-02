---
type: task
blocked_by: [029-core-entities, 031-evolutions, 041-moves-and-abilities]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T11:55:00Z
assets: []
---

# Implement tags and the formes index region

## Question

Implement the settled rebuild spec for this slice, split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md section 6.6, 13.4 (formes index `region`). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement species tags from source flags and curated tables (PokeAPI `legendary`/`mythical`/`baby`, @pkmn `ultra-beast` and `paradox`, the 4-entry paradox additions table, `starter` from 27 roots expanded along evolution chains), the tag exceptions file, and the `region` field of the formes index. No heuristics, and no forme or pseudo-legendary tags. Tags declare evolutions as an input of the step graph.

Done: tags build, golden records cover a starter chain and a paradox species, and the tag exception entries load through the exceptions loader. Keep the repo's tests and type check green (`tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`).
