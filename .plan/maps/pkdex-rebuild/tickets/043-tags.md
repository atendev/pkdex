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

Timing: wall 9m, active 9m, user 0s, wait 0s, blocked 0s | implement 6m, audit 2m (1 round), gate 36s | tools 82 (7 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 148k | cost $2.71 sonnet-5-5 + $0.02 haiku-5-5

## Answer

Built as specced. Species tags come from a new `species-tags` step that reads `speciesBase` and the evolutions. `legendary`, `mythical` and `baby` use the PokeAPI `species` seed (selection extended; the source cache needs a `species` refetch). `ultra-beast` and `paradox` use @pkmn plus a 4-entry additions table. `starter` expands the 27 roots in `tables/starter-roots.json` along evolution chains. `checkTags` enforces exclusive pairs and requires an `exceptions/tags.json` entry for a declared tag no record carries; the file ships empty and loads through the exceptions loader. `buildFormesIndex` adds `region` and copies no species tags. Cross-checks are report-only with no disagreements. Measured: starter 81, legendary 71, mythical 23, paradox 20, baby 19, ultra-beast 11. The Koraidon and Miraidon paradox cross-check exclusion is a documented constant, since it never feeds a tag. Legacy `scripts/build/tags/` is deleted. `data/` is tracked and stale, so it was not regenerated. Audit: council single mode, APPROVE round 2, score 8. Report: [043-tags-report.md](../assets/043-tags-report.md).
