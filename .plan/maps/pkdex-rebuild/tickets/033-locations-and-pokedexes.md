---
type: task
blocked_by: [029-core-entities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:40:00Z
assets: []
---

# Implement locations and encounters

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 10 (Pokédexes, section 11, are split out to [045](./045-pokedexes.md)). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement Location, Location area and Encounter entities with one game per encounter, per-game encounter coverage status (`none`, `partial`, `present`) with cited gaps, the forme-encounters index data and the section 10.4 build checks. Do not build Pokédexes.

Done: locations, areas and encounters build, the section 10.4 checks run in the validator, golden records exist. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.
