# Blast radius: per-generation values (generation overlays)

Researched 2026-12-02 on `wayfinder/pkdex-rebuild-master` (e9508e4), `@pkmn/dex` 0.10.11, pkdex 0.1.11. No source files changed. Probe scripts ran from `/tmp/tmp.O39ShRF3ML` (`probe.ts`, `probe2.ts`, `size.ts`). Paths below are relative to the repo root. `rebuild/` means `.plan/maps/pkdex-rebuild/`.

## 1. What was promised

| Where | Statement |
|---|---|
| `rebuild/map.md:5` | "the schema leaves room to add per-gen values later without breaking" |
| `rebuild/map.md:18` | Gen 9 snapshot; per-gen values are a later effort, "every schema decision must leave room for them" |
| `rebuild/map.md:98` | Out of scope: "types, stats and move data by generation. The schema must allow them" |
| `rebuild/spec.md:11` | Records hold Gen 9 values, or last values for entities absent from Gen 9; snapshot generation declared once |
| `rebuild/spec.md:12`, `rebuild/tickets/004-domain-model.md:63-67` | Overlays are "sparse whole-field replacements keyed by (entity, generation)" for any entity, including the type chart. No field may encode a generation. Every gen-variable field must be replaceable as a whole value. Building them is out of scope |
| `rebuild/spec.md:13` | "The schema may break freely. Nothing depends on pkdex yet", version stays 0.x until the spec is implemented |
| `rebuild/spec.md:15` | Out of scope: building per-gen values, full per-game fidelity |
| `rebuild/spec.md:398-399,443`, `rebuild/tickets/007-learnset-model.md:29` | Learn records are per version group, never store a generation; generation- or game-scoped records excluded. This does not conflict with the overlay rule |
| `rebuild/spec.md:483`, `rebuild/tickets/008-evolution-model.md:49` | "Evolutions take no generation overlays"; version-group tags and `current` carry the game-specific fact |
| `rebuild/spec.md:554`, `rebuild/tickets/011-locations-scope.md:23` | Encounters are per-game facts, not per-gen values |
| `rebuild/spec.md:627`, `rebuild/tickets/020-pokedex-coverage.md:72` | Dexes are scoped by version groups, so overlays don't touch them; National dex is the Gen 9 snapshot |
| `rebuild/spec.md:703` | "The validator is not parameterized by generation. Later generation overlays get their own schemas." No non-golden check may hard-code a Gen 9 value for a gen-variable field |
| `docs/adr/0001-species-and-forme-split.md:17` | Overlays can sit on species or forme records; neither encodes a generation in its fields |
| `CONTEXT.md:45-51` | Snapshot = Gen 9. Generation overlay = "sparse set of whole-field replacements for one entity in one earlier generation, applied over the snapshot" |
| `rebuild/assets/004-domain-model-report.md:21` | Rationale: chosen over `{gen: value}` wrappers; build deferred |
| `rebuild/assets/017-field-inventory-grilling.md:77` | `introducedIn` is an entity fact, not an overlay |
| `docs/limitations.md:7` | Public statement: "There are no per-generation values" (must change) |

Not specified anywhere searched: file layout, record shape, source, client API, how to express "field absent in gen N", whether an overlay inherits from the next generation. `CONTEXT.md:50` ("applied over the snapshot") implies each generation diffs against the snapshot, not a chain.

"Without breaking" is a design goal on the schema. `spec.md:13` explicitly allowed free breaks at that time. No compatibility contract for overlays was written.

## 2. The one safety fact, run against real code

**Overlays shipped as new files (or as new optional fields) do not break the shipped client and do not force a `schemaVersion` bump. Overlay fields put inside records fail today's build until the zod schemas change.** Proven by running (`probe.ts`, plus line A from `probe2.ts`; output condensed):

```
1 baseline ACCEPT ACCEPT ACCEPT
2 forme+generations REJECT unrecognized_keys generations
3 move+generations REJECT unrecognized_keys generations
4 speciesFile+overlays REJECT unrecognized_keys overlays
5 learnset+generations REJECT unrecognized_keys generations
6 Gen 0 / Gen 10 false false
7 client forme types ["fairy"], extra forme/move/meta fields pass through
8 index row extra field passes through
9 formes.get(id, {generation:1}) silently ignored -> ["fairy"] (Gen 1 value is normal)
10 formes.list({generation:1}) -> bad-argument unknown filter field
11 overlay files read by client: none
12 old client + schemaVersion 2 -> schema-mismatch
13 new path overlays/*.json + new record -> breaking 0, additive 2 -> patch 0.1.12
14 optional field on Forme -> breaking 0, additive 1 -> patch 0.1.12
15 field type string changed -> breaking, errors unless schemaVersion goes up
16 field becomes optional -> breaking, same error
A createDex({generation:1}) -> bad-argument unknown createDex option
```

The client does no zod validation: `src/loader.ts:50-75` parses JSON and freezes it. Strictness is build-side only (`scripts/checks/schema.ts`). The only runtime gate is `meta.schemaVersion !== SCHEMA_VERSION` (`src/loader.ts:81-90`).

Limit of the proof: it covers old client + new data. A new overlay-aware client on an old mirror at the same `schemaVersion` would see a missing overlay file as "no change" and serve Gen 9 values (reasoned from `Loader.maybe`, not run). `meta.json` needs to advertise overlay coverage.

## 3. What changes, by area

| Area | Today | Needed | Breaking? |
|---|---|---|---|
| Zod schemas `scripts/schema/{primitives,species,moves,item,sprite}.ts` | all `.strict()`; no overlay type | New overlay schemas (`spec.md:703`), per entity kind, partial + a way to say "absent" | No if separate files |
| `scripts/schema/index.ts` `OUTPUT_SCHEMAS` | unbound outputs are not parsed (`scripts/checks/schema.ts`), and `layout.ts` writes only named outputs | Bind overlay outputs, else they pass unvalidated or never get written | No |
| `src/records.ts` (types, `@source` tags), `tests/schema/schema.test.ts:59` | one sample per entity schema | Overlay interfaces, `@source` tags, samples | Additive |
| IDs `scripts/ids/*`, `manifests/ids.json`, `renames.json` | ID is generation-free | Keep keys = canonical ID. `scripts/ids/integrity.ts` must walk overlay refs (types, abilities, moves). Renames must cover overlay files. A new `overlays/` dir becomes a new ID type (probe 17: `{"overlays":["gen1","gen1/clefable"]}`), so removing an overlay later counts as a breaking ID removal | Additive now, sticky later |
| Learnsets `scripts/build/learnsets.ts`, `src/learnsets.ts` | already per version group; 27 of 32 groups have data (missing are 5 DLC groups) | No overlay data. Need a gen to version group rule: gen 7 has SM/USUM/LGPE, gen 8 SwSh/BDSP/PLA, gen 9 SV/Z-A/Champions. `includePrevoEggMoves` walks all evolution edges (`src/learnsets.ts:98-115`) | No |
| Evolutions `scripts/build/evolutions.ts`, `scripts/schema/evolution.ts` | `versionGroups` + `current`, no overlays | The promised rationale does not give a per-gen view: 643/653 methods are tagged with exactly one version group and 490/549 evolutions have no Gen 9 tag (Vaporeon: `["red-blue"]`, `current: true`). A "chain in gen N" needs an inference rule (species `introducedIn` + method tags) or completed tags | Redefining `versionGroups` meaning is a silent semantic break (same type string, fingerprint blind) |
| Sprites `scripts/build/sprites.ts` | sets already keyed by game/gen (gen 1 to 9 sets in `tables/sprite-vocabulary.json`) | Nothing, beyond a gen to set helper if wanted | No |
| Availability / `introducedIn` | `Availability` is Scarlet/Violet-relative (`CONTEXT.md:41-43`); 503/1378 formes are non-standard. `introducedIn` is only a lower bound | Per-gen presence (dex cuts, megas gone, items removed) is new data. Reusing the enum per gen changes what `past`/`future` mean | New field additive; reinterpreting the enum is a semantic break |
| Gen-encoding fields | `introducedIn`, `FormeEvent.generation`, `VersionGroup.generation`, `Pokedex.introducedIn`, availability | These are facts or snapshot-relative. Decide which an overlay may replace | - |
| Sources `scripts/build/*`, `scripts/pipeline/{graphql,sources,steps}.ts` | only `Dex.forGen(9)` used explicitly (`scripts/build/items.ts:39`); no PokeAPI past tables fetched | New overlay build step; clean-up rules for `@pkmn` (below); new GraphQL queries, source manifest and fixtures if PokeAPI past data is used | No |
| Layout `scripts/pipeline/layout.ts` | fixed path list; caps 1 MB/file, 100 MB tree, warn 20,000 files | New paths; maybe `INDEX_FIELDS` or per-gen indexes; `meta.json` coverage field | Additive |
| Gate `scripts/checks/{gate,core,evolutions,golden}.ts`, `exceptions/` | not generation-parameterized | Overlay checks (refs, no-op diffs, entity existed in gen N), gen-keyed exceptions, golden facts (Gen 1 Clefable is Normal), shrink counts | No |
| Fingerprint `scripts/release.ts:37-45`, `scripts/release/diff.ts` | built from `records.ts` interfaces that have `@source` fields; compares type strings | Tag overlay interfaces or they are invisible. Widening a type alias or enum (`Availability`, `Generation`) keeps the same string and is not detected (from code, not run) | - |
| Bump `scripts/release/bump.ts` | pre-1.0: additive = patch, breaking = minor | Overlays publish as a patch unless forced | - |
| API report diff `scripts/release/diff.ts:166-171` | compares a set of unique lines | Run: changing one of the 2 identical `get(id: Id, options?: CallOptions)` lines reports removed 0; changing a unique line reports removed 1. A signature change can slip through | Blind spot |
| Client `src/{options,dex,core,entities,learnsets,evolution,filters,loader}.ts` | no generation concept | `createDex` option or `dex.gen(n)` view; merge must copy (loader deep-freezes); `list` filters run on index rows, so gen-aware filtering needs per-gen indexes or loading all overlays; `types` is a closed set. Beware probe 9: per-call unknown keys are ignored, so an old client given `{generation:1}` returns Gen 9 | Additive if new view/options |
| Docs `scripts/docs/schema.ts` `PAGES`, `docs/schema/*`, `docs/limitations.md:7`, README, `api/pkdex.d.ts`, `CHANGELOG.md` | 15 generated pages | New pages and regeneration | No |

## 4. `@pkmn` per-generation data: traps (run)

- `Dex.forGen(n)` leaks concepts that did not exist. Formes whose `forGen(n)` abilities include one that did not exist in gen n: gen1 151/151, gen2 251/251, gen3 89, gen5 1. Gen 1 Gengar has Levitate; gen 1-3 Clefable has Magic Guard. Egg groups and gender ratio are also returned for gen 1.
- `abilities` is required with slot `0` (`scripts/schema/species.ts`). Gens 1-2 have no abilities, so the overlay needs a null/absent marker or a rule that the client drops them.
- `forGen(n)` returns later entities as `exists: true, isNonstandard: "Future"`. Presence must filter on `gen <= n`.
- 1656 of 2236 items have no `@pkmn` match, so they get no `@pkmn` overlay.
- `@pkmn` species have no `catchRate`, `baseFriendship`, `evs`, `growthRate`. PokeAPI past tables would be needed; which of these PokeAPI records historically is **unverified**.
- LGPE, BDSP and PLA value differences are probably not in `@pkmn/dex` generation mods (**unverified**). An (entity, generation) key cannot express two values inside one generation.
- Whether `@pkmn` Gen 9 values for past entities equal their true last values is **unverified**.
- Older-gen name differences for moves/abilities in `@pkmn`: none found.

## 5. Size

Baseline: `data/` 64.28 MB apparent, 11,917 files; data tar.gz -9 5.15 MB; `npm pack --dry-run` 5.8 MB packed, 64.6 MB unpacked, 12,031 files. `manifest.json` 1.53 MB (cap-exempt), about 129 bytes per file.

Method (`size.ts`): for gens 1-8, each pkdex record mapped by `sourceIds.showdown`, entity counted if it exists and `gen <= n`, compared to `forGen(9)`. Fields: species eggGroups, genderRatio; forme types, baseStats, abilities, weight, height; move type, category, power, accuracy, pp, priority, target, critRatio, flags, secondary, boosts, drain, recoil, heal, multihit, effect, shortEffect; ability flags and text; item fling, naturalGift, text; type chart. Raw `@pkmn` values, including the leaks in section 4.

Records changed vs Gen 9 / present, per gen:

| kind | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| species | 0/151 | 0/251 | 6/386 | 7/493 | 7/649 | 12/721 | 12/809 | 0/898 |
| formes | 148/151 | 242/251 | 359/392 | 458/526 | 112/695 | 56/835 | 26/996 | 11/1155 |
| moves (text-only) | 125/165 (24) | 184/251 (44) | 239/354 (55) | 260/467 (82) | 228/559 (84) | 142/621 (99) | 129/724 (87) | 95/841 (65) |
| abilities | - | - | 46/76 | 66/123 | 51/164 | 57/191 | 51/233 | 30/267 |
| items | 2/10 | 26/62 | 67/128 | 76/225 | 89/262 | 13/325 | 11/388 | 2/514 |
| types | 7/15 | 6/17 | 4/17 | 4/17 | 4/17 | 0/18 | 0/18 | 0/18 |

Changed field counts that dominate: forme abilities (g1-g8: 146, 242, 356, 449, 45, 29, 23, 6; mostly hidden-ability slots absent before gen 5 plus leaks), baseStats (115, 30, 41, 44, 55, 29, 3, 5), move power (36, 37, 54, 61, 56, 10, 13, 5), move category (18, 35, 54, then about 0), types (7, 13, 18, 25, 22, 0, 0, 0).

| Representation | Added files | Added MB | Largest file | Added tar.gz | Tree after |
|---|---|---|---|---|---|
| Sparse vs snapshot, one file per entity | 1,206 | 0.55 | 8 KB | 0.10 MB | ~65.0 MB (incl. ~0.16 manifest) |
| Sparse vs snapshot, one file per (gen, kind) | 40 | 0.57 | 67 KB | 0.11 MB | ~64.9 MB |
| Sparse chained (store only change points) | 1,206 | 0.37 | 5 KB | 0.09 MB | ~64.8 MB |
| Sparse vs snapshot, no effect text | 923 | 0.14 | 1 KB | 0.04 MB | ~64.5 MB |
| Sparse chained, no effect text | 923 | 0.06 | 0.4 KB | 0.03 MB | ~64.5 MB |
| Full per-gen records, sprites/events/appearances stripped | 16,446 | 8.9 | 3 KB | 1.7 MB | ~75.3 MB (incl. ~2.1 manifest), ~28.4k files |
| Full per-gen records, copied as-is | 16,446 | 10.1 | 9 KB | 2.0 MB | ~76.5 MB, ~28.4k files |

All fit the 100 MB and 1 MB caps. Full records break the 20,000-file warning if one file per record, and add 30-40% to the tarball. Not included: per-gen indexes, availability data, PokeAPI-only fields, extra learnset or sprite data. Manifest increments are estimates.

## 6. Risks, ranked

1. **Wrong old-gen data shipped as fact** (likely, high). Raw `forGen` diffs include nonexistent abilities. Check: golden facts per gen and a gate rule `ability.introducedIn <= n`.
2. **Silent Gen 9 answers** (likely, high). Unknown per-call options are ignored and a missing overlay reads as unchanged. Check: validate options, advertise coverage in `meta.json`.
3. **Per-gen evolutions cannot be derived** (certain if asked for). Reopen `spec.md:483` or document it as unsupported.
4. **Availability and presence** (certain). Overlays alone cannot answer "which Pokémon existed in gen N".
5. **Release tooling misses breaks** (possible, medium). Alias widening, untagged interfaces, duplicate API lines.
6. **Generation key too coarse** (certain for LGPE, BDSP, PLA, Z-A, Champions).

Cleared: old clients reading data with extra files or fields (run); size caps (measured); learnset and sprite shapes (already scoped by game).

## 7. Open decisions

1. Layout: separate overlay files vs embedded optional fields; per entity vs per (gen, kind); full records vs sparse.
2. Semantics: diff vs snapshot (matches `CONTEXT.md:50`) or chained; how to express "field/concept absent in gen N".
3. Key: generation only, or also version group for same-gen variants.
4. Presence: a new per-gen presence/availability model, and what `availability` means in gen N.
5. Evolutions: keep "no overlays" (and say gen views are unsupported), infer, or curate.
6. Sources and field scope: `@pkmn` only vs plus PokeAPI past tables; effect text in or out (text is about 75% of sparse bytes).
7. Client API: `createDex({generation})`, `dex.gen(n)`, or per-call option; gen-aware `list` filters.
8. Compatibility: keep `schemaVersion` 1 (additive, publishes as patch) or bump; whether to force a minor.

Cheapest pre-merge test: load the new tree with the 0.1.11 client (probe 7 and 11 pattern), assert Gen 1 Clefable is Normal with no abilities, Gen 3 Clefable has no Magic Guard, and `bun test tests` plus `bun run release fingerprint` show only additive diffs. `bun test` was not run for this research.
