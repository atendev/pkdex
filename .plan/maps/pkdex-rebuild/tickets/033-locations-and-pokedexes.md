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

## Handoff

Branch `t3/locations-areas-encounters-033`, thread tag `wfm-pkdex-rebuild-033-1796188013`. Audit round 0 (no council yet). Timing phase so far: implement.

Done (WIP commit):
- `scripts/build/encounters.ts` (replaces deleted `locations.ts`, `games.ts`): `buildEncounters` builds games (coverage status + notes), locations, areas, merged encounters (rate = summed rarity), `formeEncounters`, vocabulary, per-version counts, 10.4 findings. `CoverageTableSchema`, `partialVersions`.
- `tables/encounter-coverage.json` (curated; XY/SM/USUM `present` + #1454 note, ORAS `partial`, Legends: Arceus `none` + #1017, dataset notes #1451/#695 appended to games with rows).
- `FormeEncounterSchema` in `scripts/schema/world.ts`; `warn` severity in `report.ts`; `build.ts` hooks: any output `*Findings` joins findings, `countExtras` joins manifest entities, `reviewOnChange` flags changed counts.
- `steps.ts`: `encounters` step replaces `games`/`locations`; OUTPUT_FILES gains `locationAreas`, `formeEncounters`.
- `sources.ts`/`rawTypes.ts`: location query drops the Gen 1/2 version filter, adds `id` for locations, areas, games; page size 100. Source cache refetched in this worktree.
- `bun run build --only encounters` runs: 0 errors, 40 rate-sum warns, 8 unnamed-location reports (fallback = humanized PokeAPI name), 1 dropped-pokemon report.

Left, in order:
1. `bunx tsc` with `NODE_OPTIONS=--max-old-space-size=12000`; fix types (check `@build/encounters` alias exists in tsconfig/bunfig).
2. Test fixture: small subset extract from cache into `tests/fixtures/sources/encounter-rows.json` (locations: viridian-forest, a `--` name like `alola-route-1--hauoli-outskirts`, `kanto-pokemart` unnamed, a no-area location, an ORAS and a Sword location; all 53 games). Write `tests/transform/encounters.test.ts` (schema, merging, 10.4 error cases, order) and `tests/golden/encounters.json` via UPDATE_GOLDEN.
3. Run `bun test` and a full offline build (`bun run build --offline --out /tmp/w33/out --manifests /tmp/w33/mf`), check file sizes (spec 13: files over 1 MB are 035's concern; report sizes), then `git checkout -- data manifests`.
4. Check `tests/ids/integrity.test.ts` still passes. Update CONTEXT.md only if a term changes (probably not).
5. Council audit `single-mode`, up to five rounds. Then decision report `assets/033-locations-and-pokedexes-report.md` (unslop), Timing close, resolution in ticket (delete this section), push, PR to `wayfinder/pkdex-rebuild-master`.

Decisions to record: XY/SM/USUM stay `present` with a note (spec says only ORAS is partial); coverage table lists every versions with rows (unlisted version with rows is an error, so a `none` gaining rows fails); dataset-wide notes attach to every game with rows; unnamed locations use humanized slug; `--` in names collapsed through `toId`; forme-encounters rows carry `area` and `location`; vocabulary string unions not generated into public types (surface ticket, blocked by client API).

Read first: `scripts/build/encounters.ts`, `scripts/pipeline/steps.ts` (encounters step), spec section 10.
