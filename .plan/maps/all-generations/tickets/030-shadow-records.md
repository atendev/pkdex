---
type: task
blocked_by: [013-assemble-the-spec, 027-move-history]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build Shadow moves and the Shadow type

## Question

Ship the 18 Shadow moves and the Shadow type, the `Move` and `PokemonType` unions, `tables/pokeapi-move-targets.json`, the removed drop predicates with the id-over-10000 assertion, the `no-source` markers at the top level of the Shadow records and at `damageTaken.shadow` in Colosseum and XD, the `by-type` exception and the Shadow history facts. Read [spec.md](../spec.md) section 3.1 and 9.2, and Appendix A section F.

## Handoff

Branch `t3/shadow-moves-auto-mode-4b`, at its head. The build is finished (code head `3cfa872`): 1008 tests pass, tsc, docs:check, build:fixtures and the fingerprint check pass.

Council round 1 on `f5e977d..3cfa872`: gpt APPROVE 9, claude APPROVE 8 (one minor, declined, see the report), gemini no reply in two attempts.

**Left:** get the gemini seat's verdict (or the user's two-seat answer), then the timing close, the resolution and deleting this section.

Report: `../assets/030-shadow-records-report.md`.
