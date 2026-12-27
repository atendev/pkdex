---
type: task
blocked_by: [029-core-entities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: []
---

# Implement types, natures and the core entity checks

## Question

Split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md sections 4, 6.1 to 6.3, 12.4, 12.7 (golden fixtures). 029's branch holds the crosswalk entries, `resolveFormRow`, the `types` and `natures` PokeAPI sources, and a `

## Resolution

Done. Types (19, Stellar included, 18 attacking columns, `introducedIn` from PokeAPI) and natures (25, 5 neutral, PokeAPI stat effects checked against @pkmn) build from the cache and pass their schemas. `scripts/checks/core.ts` (`checkCore`) and `scripts/checks/golden.ts` (`checkGolden`) run in `stubValidate`: absent-field exceptions (111 entries), the 040 resolution counts, species and forme integrity, fixed gender via the shared exception set, types, natures, and report-only notes and missing effect text (Nihil Light is a report, not an error). Golden records exist for species, formes, types and natures. `bun test` 320 pass, `tsc` clean. Council single mode, approved in round 2, score 8. Report: [044 report](../assets/044-types-natures-and-checks-report.md).

Decisions: types chart from @pkmn with PokeAPI generations; natures from PokeAPI with @pkmn disagreement as an error; one exception session shared by steps and the gate; machine-item check left to 030.

Timing: wall 11m, active 11m, user 0s, wait 0s, blocked 0s | implement 7m, audit 3m (2 rounds) | tools 75 (5 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 154k | cost $2.89 sonnet-5-5 + $0.02 haiku-5-5
