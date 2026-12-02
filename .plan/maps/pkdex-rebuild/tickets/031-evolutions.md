---
type: task
blocked_by: [029-core-entities, 042-items]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: []
---

# Implement evolution chains

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 8, 5.5 (Alcremie merges), 19.3. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement chain records keyed by root species with flat forme-to-forme evolutions (either end may name an appearance), OR-ed methods with the closed event and condition sets, version groups and the `current` flag, the Milcery nine-Evolution rule with the sweet `heldItem` check, the @pkmn `prevo` edge cross-check, and the event-to-condition matrix check. Delete `buildEvolutionSupplement` and `cheerio`.

Done: chains build, the matrix and prevo checks run in the validator, golden records cover a branching chain and Milcery. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Answer

Evolution chains build: 541 chains and 549 evolutions, keyed by root species, with flat forme-to-forme edges (either end may name an appearance), OR-ed methods, version groups, the `current` flag, the Milcery nine-Evolution rule with the sweet `heldItem` check, and the 17-event closed set (`in-battle-level-up` replaces `other`). The matrix, `individualChance`, current-method, incense and @pkmn `prevo` checks run in the validator, with four exceptions in `exceptions/evolution-prevo.json`. Locations, regions and table references are checked against PokeAPI. `buildEvolutionSupplement`, `bulbapedia.ts` and `cheerio` are gone.

Spec edits (master rulings): 8.1 now says 541 chains and 549 evolutions (PokeAPI chain 250 has two roots, Phione and Manaphy, and splits in two); 8.2 describes the Rockruff Own Tempo form as the crosswalk mapping to `rockruff-dusk` plus a small condition table; 8.3 lists the 17 events.

Tests: unit tests with synthetic rows, parser, checks, and golden records for Eevee, Wurmple and Milcery from a real-row fixture. 320 tests pass, tsc clean, full offline build passes.

Audit: council single mode (Claude seat), round 2 APPROVE 8. Gemini and GPT not run. Report: [031-evolutions-report.md](../assets/031-evolutions-report.md).

Timing: wall 19m, active 18m, user 0s, wait 0s, blocked 0s | implement 13m, audit 3m (2 rounds) | tools 136 (6 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 157k | cost $5.34 sonnet-5-5 + $0.02 haiku-5-5
