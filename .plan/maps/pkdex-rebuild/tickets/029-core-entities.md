---
type: task
blocked_by: [028-ids-and-schemas, 040-pokemon-form-default-rows]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T08:00:00Z
assets: [assets/029-core-entities-report.md]
---

# Implement species, formes, types and natures

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 4, 6.1 to 6.3, 3.2 (redaction list), 19.3. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the transform steps for species, formes (kind, battle-only flag, availability, forme-change triggers, no overrides), types and natures. Species and forme `tags` are owned by 043 and moves, abilities and items by 041 and 042, so leave those fields to them (the schemas from 028 already define them). Apply the text redaction list to species and forme prose, and drop `flavorText`, `habitat`, `spriteNum` and `evolutionChain`.

Also complete the crosswalk `map` entries until the supplement match counts recover (028 shipped a known dip: forms 1337 to 1262, learn records 610527 to 606492) and the closed `pokemon-form`/species resources have no unresolved rows, following the rule of 040 ([report](../assets/040-pokemon-form-default-rows-report.md)): write the `pokemon` crosswalk entries for the 80 default rows the report lists and for the seven `minior-<colour>` rows (target `minior`), and add the 54 explicit `pokemon-form` entries (1 Xerneas merge, `vivillon-poke-ball` appearance, 52 drops).

Done: species and forme builders register as the `species-formes` step, build from the cache, pass their schemas and the section 4/6.1 to 6.3 build invariants, and have unit tests; the crosswalk tests match the 54 entries from 040 and the supplement counts recover; the repo's tests and type check stay green. Types, natures, the exceptions file, the checks module and the golden records moved to ticket 044.

## Answer

**Species and forme builders are done and registered as the `species-formes` step.** The real build from the cache gives 1,025 species and 1,378 formes, every record passing its schema. Types, natures, the exceptions checks module and the golden records moved to [Types, natures and checks](./044-types-natures-and-checks.md).

- **Forme tables.** `tables/forme-kinds.json` holds the kind of every non-default forme and `tables/forme-triggers.json` the triggers @pkmn leaves blank. A forme missing from a table, or a stale table entry, fails the build.
- **Vivillon Poke Ball.** A crosswalk `appearance` entry whose `${forme}-${appearance}` is a non-cosmetic @pkmn species turns that species into an appearance of the forme. Vivillon-Fancy stays a forme.
- **Oinkologne-F.** PokeAPI gives `oinkologne` gender_rate 0 on both rows, which contradicts spec 4.5. One entry in `exceptions/forme-fixed-gender.json` keeps fixedGender F and the source ratio.
- **Defaults and absences.** @pkmn trigger fields on unlinked default formes are ignored. `height` is optional in `FormeSchema`, so the four Ogerpon Tera formes record an absence instead of failing. 044 adds their exceptions entries, and those for the 53 `evYield`/`baseExperience`, 35 `weight` and Eternamax absences.
- **Crosswalk.** The four stale tests now match the 54 entries from 040, and 55 pokemon-form rows were added to the fixtures. Report: [029-core-entities-report.md](../assets/029-core-entities-report.md).
- **Audit.** Council single mode (Claude seat): round 1 DISAPPROVE 7, round 2 APPROVE 8. Gemini and GPT not run.

Timing: wall 21m, active 20m, user 0s, wait 0s, blocked 0s | implement 17m, audit 1m (2 rounds), handoff 54s | tools 184 (6 subagent) | limits 0, compactions 0, handoffs 3 | ctx peak 163k | cost $6.79 sonnet-5-5 + $0.01 haiku-5-5
