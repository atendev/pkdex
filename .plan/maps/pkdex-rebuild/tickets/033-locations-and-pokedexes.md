---
type: task
blocked_by: [029-core-entities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:40:00Z
assets: [assets/033-locations-and-pokedexes-report.md]
---

# Implement locations and encounters

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 10 (Pokédexes, section 11, are split out to [045](./045-pokedexes.md)). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement Location, Location area and Encounter entities with one game per encounter, per-game encounter coverage status (`none`, `partial`, `present`) with cited gaps, the forme-encounters index data and the section 10.4 build checks. Do not build Pokédexes.

Done: locations, areas and encounters build, the section 10.4 checks run in the validator, golden records exist. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Answer

Locations, areas and encounters are built from PokeAPI (spec section 10). Pokédexes stay with [045](./045-pokedexes.md).

- **Build.** `scripts/build/encounters.ts` builds 53 games, 1,104 locations, 1,541 areas, merged encounters (one per version, forme, appearance, method, condition set and level range, `rate` the summed rarity), the forme-encounters index data, the method and condition vocabulary and per-version row counts. It replaces `locations.ts` and `games.ts`. The Gen 1 and 2 filter on the location query is gone.
- **Coverage.** `tables/encounter-coverage.json` lists every version with rows. ORAS is `partial` (#1542, #1732), XY, SM and USUM are `present` with a #1454 note, Legends: Arceus is `none` (#1017), and #1451 and #695 attach to every game with rows.
- **Checks.** The section 10.4 fails run in the build: a `none` version gains rows, a curated version has zero rows, an unmapped pokemon, a version with no Game. Rates past 100 warn (40 groups). Per-version counts feed the manifest, and a count change in a `partial` version is flagged.
- **Pipeline.** `build.ts` gains four generic hooks: `warn` severity, any output named `*Findings` joins the findings, `countExtras` joins manifest entity counts, `reviewOnChange` flags changed counts.
- **Decisions.** Unnamed locations take the humanized PokeAPI name (8, reported). Doubled hyphens collapse through `toId`. Forme-encounter rows carry `area` and `location`. Crosswalk-dropped pokemon rows are skipped and reported (2 rows). A missing region is omitted, never null. Method and condition string unions are collected in `encounterVocabulary` but not yet generated into the public types.
- **Sizes.** `locationAreas` is 24.7 MB as one file and forme-encounters is 29.8 MB over all formes (largest forme file 0.77 MB). Layout and sharding belong to [035](./035-distribution-layout.md).
- **Audit.** Council single mode (Claude seat): round 1 DISAPPROVE 6, round 2 APPROVE 8. Gemini and GPT not run. 1 minor problem declined. Report: [033-locations-and-pokedexes-report.md](../assets/033-locations-and-pokedexes-report.md).
- **Checks run.** 311 tests pass, `tsc` clean, `build --offline --only encounters` gives 0 errors. A full offline build was not possible with this cache.

Timing: wall 11m, active 11m, user 0s, wait 0s, blocked 0s | implement 7m, audit 2m (2 rounds) | tools 85 (5 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 154k | cost $3.19 sonnet-5-5 + $0.01 haiku-5-5
