---
type: task
blocked_by: [034-validation-gate-and-tests]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T13:10:00Z
assets: []
---

# Implement the distribution layout and notices

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 13, 3.1, 3.2 (notices). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Write the `data/` tree per section 13.2 (per-entity files, `index.json` per type, precomputed indexes, `machines.json`, `renames.json` empty), minified encoding, the 1 MB per-file and 100 MB tree limits as build errors, root NOTICE and LICENSE-DATA copied into `data/` and checked byte-equal, license field `MIT AND BSD-3-Clause`, and take `data/` out of git (gitignore, keep the build manifest committed).

Done: a fresh build writes the layout, budgets are enforced, notices are byte-equal, and `npm pack --dry-run` lists the right files. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Carried over from earlier tickets

- Shard `locationAreas` (24.7 MB) and the forme-encounters output (29.8 MB) so every file stays under 1 MB (033).
- The item total is 2,236, not 2,241 (042). Check any budget figure against it.
- Sprite file encoding is still open (spec 19.2 G2), shared with 032.

## Checklist

- [x] notices: root `NOTICE`, `LICENSE-DATA`, LICENSE holder `aten.dev`, `package.json` license `MIT AND BSD-3-Clause`, `files` adds both
- [x] gitignore `/data`, `git rm -r --cached data` (no guard hold)
- [ ] `scripts/pipeline/layout.ts`: data bag -> `OutputFile[]` per spec 13.2 (see Handoff design)
- [ ] shard `locationAreas` -> `location-areas/{id}.json`, `formeEncounters` -> `indexes/forme-encounters/{formeId}.json`
- [ ] `index.json` per type with fields from spec 14.4 table
- [ ] indexes: forme-species, species-chain, species-pokedexes, move-learners
- [ ] `machines.json` (already an output), `renames.json` (`{}`), `meta.json`, `manifest.json`
- [ ] copy NOTICE/LICENSE-DATA into `data/`, byte-equal check
- [ ] budgets: 1 MB file, 100 MB tree, reserved stems, 20,000-file warning; report records file count, size
- [ ] legacy `pokemon` output and `src/dex` static imports (see Handoff)
- [ ] tests, `tsc`, `npm pack --dry-run`, fresh-build check, report, audit

## Handoff

Branch `t3/distribution-layout`. Done: first two checklist items (committed). Context hit ~125k reading; nothing else built yet.

Findings for the next thread (saves re-reading):

- Writer is `scripts/pipeline/build.ts` "Write" stage: maps `OUTPUT_FILES` (steps.ts:302) name -> file via `serializeJson` (2-space). Replace with a layout function. Keep `OUTPUT_FILES` as the gate's output-name list. Tests pass custom `outputFiles` (`{moves:'moves.json'}`), so keep the legacy name->file path when `env.outputFiles` is given and use the new layout only for the default. Spec 13.5 wants minified JSON (`JSON.stringify(x)`), fixed key order.
- Manifests: `manifests/source-manifest.json` is committed, no `build-manifest.json` yet. `BuildManifest.files` is path->sha256 and `entities` counts are per bag output name (shrink check keys), so keep entity names stable. `scripts/checks/output.ts` `checkOutput(outDir, manifest)` lists the whole dir recursively; it works with a nested layout. Add a notices byte-equal check there (pass root dir). `data/manifest.json` (spec 13.5: path, bytes, sha256 for every file except itself) is separate from the committed build manifest, which should also list the new files.
- Bag outputs and sizes (current flat build, 1043 files): `abilities, evolutions(541 chains keyed by root species), games, items, learnsets (31 MB, keyed by forme), locationAreas (24.7 MB), locations, formeEncounters (29.8 MB, keyed by forme), moves, natures, pokedexes, speciesPokedexes, pokedexCoverage, pokemon (legacy), species, formes, sprites/ (1,025 per-species files, already `sprites/{id}.json`), types, machines, formesIndex`. `species` records list `formes` ids. `SpeciesFileSchema` (`scripts/schema/species.ts:85`) is `{species, formes: Forme[]}`; formes already embed `appearances` and `events`.
- Layout inputs missing: `version-groups.json`, `generations.json`, `learn-methods.json` have no producer. `VersionGroupSchema` exists (`scripts/schema/world.ts:36`: generation, region?, versions, pokedexes, pokedexCoverage). The games source (`sources.ts:166`) has `versiongroup{name order generation{id} versiongroupregions{region{name}}}`; `scripts/build/encounters.ts` (games loop ~line 62-96) drops generation and region. Plan: have that step also output `versionGroups` records (name from the group's game names joined, pokedexes and coverage from `pokedexCoverage`), add `generations` (`{id, name, versionGroups}`) and `learnMethods` (from `LEARN_METHODS` in `scripts/schema/learnset.ts`) in the layout, with small zod schemas in `world.ts`.
- `formes` filter index: spec 14.4 needs it, 13.2 omits it. Write `formes/index.json` from `formesIndex` (an index only, no per-forme files) and surface the spec 13.2 gap. 13.2 index rows: ID, name, `sourceIds` plus the 14.4 fields (species: `num, introducedIn, formes, tags`; moves: `type, category, power, accuracy, pp, flags, gimmick`; items: `category, pocket, attributes, availability, introducedIn`; abilities: `introducedIn, flags`; pokedexes: `region, versionGroups`; locations: `region`; evolution chains: `species`).
- `move-learners/{moveId}.json`: `{versionGroups:{vg:{method:[formeId]}}, events:[[formeId,eventIndex]]}` derived from `learnsets` (include borrowed copies) and formes' `events` (an event's moves). `species-chain`: species -> root species from `evolutions`.
- Legacy: bag output `pokemon` (steps `pokemon`, `pokemon-supplement`, `pokemon-final`, `scripts/build/pokemon.ts`, `supplement.ts`) only feeds the old static client `src/dex/index.ts`, which imports `data/{pokemon,moves,items,evolutions,abilities,learnsets,natures,types,locations,pokedexes}.json`. Spec 13.2 has no `pokemon.json`, so the layout must drop it, which breaks `tsc` (and `prepack` compile) on a clean checkout. Ticket 036 deletes `src/dex`. Suggested bridge: an ambient `src/dex/legacy-data.d.ts` (`declare module "*/data/*.json"`) removed by 036, or stub the file. Decide in the next thread and record it.
- Build to a temp dir while developing: `NODE_OPTIONS=--max-old-space-size=12000 bun run build --offline --out /tmp/pk035/data` (took ~20s). `bun install --frozen-lockfile` was needed in the worktree. `.cache/sources` is copied in (gitignored).
- Staging: never `git add` generated data. Commit `manifests/build-manifest.json` only after the final fresh build.

Council: not started (round 0).
