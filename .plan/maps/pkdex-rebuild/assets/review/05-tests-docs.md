# Review 05: tests and documentation

Scope: `tests/`, `README.md`, cross-checked against `src/dex/index.ts` and `src/types/*.ts`.
Every README example was run with Bun against `src/index.ts`. Every README filter object was type-checked with `tsc` against `src/types/index.ts`. The scratch files are in `/tmp/pkdex-review/`, outside the repo.

## Test run

`bun test` (bun 1.4.2): **73 pass, 1 fail**, 198 `expect()` calls, 74 tests, 311 ms.

```
(fail) learnsets > getAllLearnsets - filter by generation
  tests/utils.ts:56  expect(result.length).toBeGreaterThanOrEqual(100)
  Expected: >= 100
  Received: 96
```

The failure points to a real data regression, not a flaky test. See B1.

---

## Verified findings

### BROKEN

**B1. Gen 1 learnset data is missing for Pokédex #97 onward, and the failing test has gone unnoticed for months**
- `tests/cases/learnsets.ts:56`, `data/learnsets.json`
- Evidence: of the 148 base gen-1 species, 54 have no generation-1 learn record. They form an unbroken run from Hypno (#97) to Mew (#151): hypno, krabby, ..., lapras, magikarp, ditto, eevee, snorlax, articuno, dragonite, mewtwo, mew. Bulbasaur has records for gens 1-9, so the gap is specific to gen 1. Earlier commits show the same problem: `b4b75e0` (2026-06-03) and `94c25cf` have 97 learnsets with gen-1 records, and `a03fb10` has 96. The test has been red since at least June.
- Why it matters: `getLearnset('lapras', { generation: 1 })` returns an empty move list, which is wrong. A clean cutoff at #96 looks like pagination or a batch limit in the learnset build. That belongs to another reviewer's scope, but the test caught it and nothing acted on the result.
- Fix: find the truncation in `scripts/build/learnsets.ts` (PokeAPI paging). Then replace `minCount: 100` with a specific assertion such as "every species with num 1-151 has at least one gen-1 record", plus a spot check of `lapras`.

**B2. CI never runs the tests**
- `.github/workflows/publish.yml`, `.github/workflows/rebuild-data.yml`
- Evidence: neither workflow calls `bun test`. `publish.yml` runs `bun install`, then `compile`, then `bun publish`. `rebuild-data.yml` rebuilds the data, bumps the version, tags and pushes, with no test gate. There is no PR or push workflow at all.
- Why it matters: this is how B1 shipped across several automated data rebuilds (v0.1.x). A public data package with no test gate will publish bad data.
- Fix: add a `test.yml` on push and PR that runs `bun test`. Add `bun test` before `bun publish` in `publish.yml` and before the commit step in `rebuild-data.yml`.

**B3. `Dex.load()` does not exist, so every README example fails**
- `README.md:36-45`, `README.md:50-56`, and every `dex.` call through line 476
- Evidence: `Dex.load` → `TypeError: Dex.load is not a function`. `src/dex/index.ts:41-42` declares `class Dex { private constructor() {} ... static ... }`, and its own JSDoc (lines 30-39) says "All methods are static — no instantiation needed."
- Why it matters: the Quick Start throws on its first line. A new user cannot run any example as written.
- Fix: rewrite the README to use `Dex.getPokemon(...)` and so on, and delete the `Dex.load()` section. Or add `static load() { return Dex; }` if the instance style is wanted, though that is awkward with a private constructor.

**B4. `getLearnset(species, generation)` is documented with the wrong signature, and the wrong call fails silently**
- `README.md:282`, `README.md:286-288`, `README.md:305`; `tests/cases/learnsets.ts:20-25`
- Evidence: the real signature is `getLearnset(species, options?: { generation?, game?, method?: LearnMethod | LearnMethod[], versionGroup? })` (`src/dex/index.ts:472`), changed in commit `8a1ff68`. `Dex.getLearnset('charizard', 1)` returns all 209 moves because `(1).generation` is undefined and the function falls through to the unfiltered result (line 480). `getLearnset('charizard', { generation: 1 })` returns 35. The test "charizard gen 1 learnset is not null" passes `['charizard', 1]` and only asserts `notNull`, so it passes against the old signature and checks nothing.
- Why it matters: users get the wrong data with no error. TypeScript users get a compile error. JS users get the full learnset quietly.
- Fix: update the README signature and document all four options, including the `LearnMethod[]` support added in `fba03d2`. Change the test to `{ generation: 1 }` and assert on the content, for example that `flamethrower` is absent and `ember` is present for gen 1.

**B5. README array filters on scalar fields always return `[]`**
- `README.md:131` (`generation: [1,2,3,4,5]`), `README.md:247` (`generation: [2..9]`)
- Evidence: `_evaluate` (`src/dex/index.ts:125-137`) applies AND across the array entries. A move cannot have generation 1 AND 2 AND 3, so both examples return 0 results. The README's own Filter Syntax table (line 487) says arrays are AND, so the examples contradict the README.
- Why it matters: OR is the most natural use of an array filter, and it cannot be expressed at all. The obvious workaround, `{ not: ... }`, only negates one value.
- Fix: decide the semantics. The usual convention is top-level array = OR and nested array = AND, which the JSDoc already claims (see I1). Then fix the code or the examples to match.

**B6. Every `tags` filter in the README fails type-checking**
- `README.md:131, 154, 157, 160, 182, 185, 188`; `src/types/tag.ts:4-9`
- Evidence: `const a: AbilityFilter = { tags: 'set-weather' }` → `TS2322: Type 'string' is not assignable to type 'never[]'`, and the same for Move and Item tags. `SpeciesTag`, `MoveTag`, `ItemTag` and `AbilityTag` are branded `string & As<...>`, and `FilterValue<T>`'s conditional type collapses on them. They run fine at runtime.
- Why it matters: TypeScript users cannot write the documented tag queries without `as any` or an `as MoveTag` cast. The README never shows that cast.
- Fix: make the tag types string-literal unions derived from the `*_TAGS` constants (`(typeof MOVE_TAGS)[keyof typeof MOVE_TAGS]` without the `as MoveTag` casts). Add a type-level test (see M3).

**B7. `PokedexFilter.includes` is required**
- `src/types/filters.ts:276`; `README.md:445`, `README.md:455, 458, 464`
- Evidence: `includes: FilterField<SpeciesId>;` has no `?`. `{ isDLC: true }` → `TS2741: Property 'includes' is missing`. Three of the five README `getAllPokedexes` examples fail to compile.
- Fix: `includes?:`.

### INACCURATE

**I1. The JSDoc contradicts the code and the README on array semantics**
- `src/types/filters.ts:43-62`, `src/dex/index.ts:159-161`
- Evidence: the JSDoc says `{ type: ['Fire', 'Water'] }` means "Fire OR Water" and that a nested array means AND. At runtime `['Fire','Water']` returns 1 Pokémon (an AND match), and `['Fire','Flying']` and `[['Fire','Flying']]` both return 8. The code treats both forms as AND.
- Fix: settle one convention, align the code, JSDoc and README with it, and test both forms.

**I2. The README tag and enum value lists do not match the data**
Values were collected from the live data.
| README location | README says | Data / types actually have |
|---|---|---|
| `:74` eggGroup | `'Field'`, `'Grass'` | data uses `Field` and `Grass`, but the `EggGroup` type has `'Ground'` and `'Plant'` and rejects the README values (`TS2322`). The type is wrong. |
| `:76` species tags | no `origin` | data and `SPECIES_TAGS` include `origin` |
| `:114` move tags | `signature` | no move has `signature` |
| `:148` item categories | 10 values | data has only `ball, hold, other, berry, evolution`. `medicine, tm-hm, key, treasure, ingredient` match nothing. |
| `:149` item tags | 36 values incl. `holdable, consumable, medicine, tm, tr, choice, held-plate, key, fossil, ...` | data has only `pokeball, tossable, drive, berry, berry-natural-gift, ignore-klutz, plate, boosting, gem, mega-stone, z-crystal, memory`. The README example `{ tags: 'holdable', generation: 2 }` (`:160`) returns 0. |
| `:177` ability tags | `suppress-weather` | data uses `suppresses-weather` |
| `:296` learn methods | `hm`, `tr`, no `machine`/`train` | data has `tm, event, egg, machine, transfer, tutor, level-up, train, form-change, xd-purification, stadium-surfing-pikachu, reminder`. There is no `hm` or `tr`. `xd-purification` and `stadium-surfing-pikachu` are not in the `LearnMethod` type. |
| `:73` types | includes `Stellar` | no Pokémon has `Stellar`. The type also has `'???'`, which the README omits. |
| `:205` StatKey | 6 values | type has 8 (`accuracy`, `evasion`) |
- Why it matters: users copy values from these tables and get empty results.
- Fix: generate these tables from the exported constants, or link to them, and validate the data against them (see M2).

**I3. The `babyTriggerItem` filter and its README example cannot match anything**
- `README.md:264, 274`
- Evidence: all 540 chains have `babyTriggerItem: null`. `{ babyTriggerItem: 'lax-incense' }` returns 0. Munchlax/Snorlax should match.
- Fix: repair the data, or remove the field from the docs until it is populated.

**I4. Type `generation` is 0 for every type, so the type `generation` filter is dead**
- `README.md:234, 247`; `data/types.json`
- Evidence: all 18 types have `generation: 0`, which is not a valid `Generation` (1-9). Steel, Dark (gen 2) and Fairy (gen 6) cannot be filtered out.
- Fix: populate the field, and add a schema test that `generation ∈ 1..9`.

**I5. The coverage claims overstate the data**
- `README.md:5` ("pre-built data for all generations covering ... locations"), `README.md:328` (lists 10 regions for locations)
- Evidence: `getAllLocations()` returns 95 locations, all in Kanto or Johto. Seventy-five percent of learnset records (305,369 of 405,369) have `games: []`, so the `game` filter in `getLearnset` and `getAllLearnsets` skips them. For example, Charizard's gen-9 `tm` records carry no game.
- Fix: add a coverage table per entity: generations, regions and games covered, and which fields come from which source. State the known gaps.

**I6. Wrong package size**
- `README.md:7` "~44 MB"
- Evidence: `du -sh data` is 72 MB, and `pkdex-0.1.11.tgz` unpacks to 75.5 MB. `learnsets.json` alone is 55.8 MB.
- Fix: correct the number, or better, generate it in CI. The size is a real adoption cost and worth stating plainly.

**I7. The `Pokedex` return shape does not match its type**
- `src/types/pokedex.ts:10-23`, `README.md:425`
- Evidence: `getPokedex('national')` has no `region`, `generation` or `versionGroup`, and `regional-alola` also lacks `generation` and `versionGroup`. All three fields are required on `Pokedex`. A consumer doing `dex.region.toLowerCase()` crashes.
- Fix: make the fields optional, or fill them in, and add a schema test.

**I8. The boolean filters behave inconsistently, and the README hides it**
- `README.md:440-441`; `src/dex/index.ts:744-745`, `:242-243`
- Evidence: Pokémon `isLegendary: false` excludes legendaries. Pokédex `isDLC: false` and `isMainSeries: false` do nothing and return all 39 dexes. `maxPower: 0` is ignored because `filter.maxPower && ...` is falsy, so it returns all 892 moves instead of only the 0- or null-power moves. `minPower: 0` is also ignored, which happens to be harmless.
- Fix: use `!== undefined` checks throughout and document `false`.

**I9. Lookup case sensitivity and not-found values are inconsistent and only half documented**
- `README.md:63, 103-319`
- Evidence: `getPokemon('Charizard')` works but `getMove('Flamethrower')`, `getType('Fire')` and `getEvolution('Charizard')` return `null`. `getLearnset` and `getSprites` lowercase their input. `getPokemon` and `getPokedex` return `undefined` for unknown IDs, and everything else returns `null`. The README shows the return types but never mentions case sensitivity.
- Fix: normalize every lookup and use one sentinel (`null` or `undefined`), or at least document the rule.

**I10. Wrong examples in code-level JSDoc, which ships as `.d.ts` hover text**
- `src/dex/index.ts:38` `getAllLocations({ generation: 1 })`: `LocationFilter` has no `generation` field and it is silently ignored (returns all 95). `:275` `{ category: 'Berries' }`: the category is `'berry'`, so this returns 0. `:172` uses the nested-array form, which differs from the README. `:610-614` has a typo ("Presecence") and duplicate "2." numbering. `:617` says "or `null` if not found" but the function returns `''`.
- Fix: correct them. These show up in users' IDE hovers.

**I11. `getAllLearnsets({ versionGroup })` alone is ignored**
- `src/dex/index.ts:528`; `src/types/filters.ts` `LearnsetFilter.versionGroup`
- Evidence: the record loop only runs when `move || method || generation || game` is set. `{ versionGroup: 'red-blue' }` returns all 1,150 learnsets. The field is also missing from the README table (`:292-298`).
- Fix: add `filter.versionGroup` to the guard, and document it.

**I12. `LICENSE` holder does not match the package author**
- `LICENSE:3` "Copyright (c) 2026 NateDev"; `package.json` author "aten.dev"
- Fix: use one legal name or handle.

### MISSING

**M1. No attribution or data license for redistributed third-party data (blocker for a public release)**
- `README.md:502-504` says only "MIT". There is no NOTICE or ATTRIBUTION file.
- Evidence of sources, from `scripts/` and `src/`: `@pkmn/dex` / `@pkmn/data` (Pokémon Showdown-derived), `graphql.pokeapi.co` (PokeAPI), `bulbapedia.bulbagarden.net` (`scripts/utils/bulbapedia.ts`), `play.pokemonshowdown.com` sprite URLs, `pokepast.es` item images, `raw.githubusercontent.com/msikma/pokesprite`, and `raw.githubusercontent.com/nationalpokedex/phms` (`src/dex/index.ts:655`). `pokemon.json` ships official Pokédex flavor text verbatim (`flavorTextEntries`, for example Bulbasaur's Red/Blue entry). That is Nintendo, Creatures and Game Freak text.
- Bulbapedia: content is CC BY-NC-SA. About 39 evolution details carry Bulbapedia-derived condition strings such as `"Level 20 at night"` and `"Thunder Stone in Alola"`. These are short factual strings, so the copyright risk is low, but the build depends on scraping Bulbapedia, and Bulbapedia's license requires attribution with share-alike and forbids commercial use. Relicensing anything substantive as MIT is not compatible.
- Why it matters: the MIT line implies all shipped content is MIT, and it is not. The package also has no Pokémon trademark or "not affiliated" disclaimer.
- Fix: add a "Data sources & licensing" section and a `NOTICE` file listing each source, its license (check each one's current terms before stating it), what fields it contributes, and the fact that sprites are hotlinked rather than redistributed. Add the trademark disclaimer. Say the MIT license covers the code only. Decide whether to keep Bulbapedia-derived strings, or reduce them to structured facts with credit. Consider whether to ship flavor text at all.

**M2. No schema validation of `data/*.json`**
- Evidence: the type-to-data mismatches found above (I2, I3, I4, I7, `games.json` stored as an array so `getGame('red')` always returns `null`, and learn methods outside `LearnMethod`) would all have been caught by one validation pass. `tsc --noEmit -p tsconfig.json` runs out of memory at 4 GB heap on the 55 MB JSON import, so even the cast `as unknown as Record<string, X>` (`src/dex/index.ts:16-28`) gets no structural check.
- Fix: write a zod, valibot or hand-rolled validator per file, run it as a test and as the last build step, and have it check enum membership against the exported constants.

**M3. Large parts of the public API have no tests**
- No tests at all for `getSprites`, `getAllSprites`, `getSpriteUrl`, `getIconSpriteUrl`, `getItemSprites`, `getItemSpriteUrl`, `getGame`, `getAllGames`, `getVersionGroups`. `getGame('red')` is broken today (returns `null` because `games.json` is keyed "0", "1", ...), and `getVersionGroups({ game: 'red' })` ignores its documented `game` filter (returns all 32).
- `getLearnset` options (`game`, `method`, `method[]`, `versionGroup`) have no tests, including the `LearnMethod[]` change from the last feature commit `fba03d2`. Neither does the form-to-base-forme fallback.
- `getPokedex(id, true)` (DLC merge), the `regional-*` dexes, and `getPokedex('unknown')` are untested.
- Untested filter fields: Pokémon `name`, `baseSpecies`, `eggGroup`, `tags`, `isParadox`, `isCosmetic`. Move `name`, `tags`, `target`, `maxPower`. Item `name`. Type `type`, `generation`. Evolution `babyTriggerItem`. Learnset `method`, `game`, `versionGroup`. Pokédex `generation`, `parentPokedex`, `versionGroup`, `games`, `isMainSeries`.
- The `{ not: x }` object negation and negation on non-string fields (`generation: { not: 1 }`) are untested.
- Forms have almost no coverage. Only `charizard-mega-x` appears, in one `includes` check. Nothing covers regional forms, gmax, alternate formes, or gender forms.
- There are no type-level tests. `tests/runner.test.ts:33` casts `Dex` to `Record<string, (...args: unknown[]) => unknown>`, so arguments are `unknown[]` and a signature drift like B4 can never fail at compile time.
- Fix: add one test per public method. Add `expectTypeOf` or `tsd`-style compile tests for the README snippets, or extract the README code blocks and type-check them in CI.

**M4. Tests barely check canonical values**
- Evidence: a single-record field check happens only for flamethrower (`type/category/power`), adamant (`increased/decreased`), pallet-town (`region`), galar (`region/isDLC`), and bulbasaur (`generation`). There are no checks on base stats (for example Bulbasaur 45/49/49/65/65/45), Pokémon types or abilities, move accuracy/PP/priority, type-chart entries for a given type (only filters are tested), evolution chain structure (only `baseSpecies` is checked, never `evolvesTo`, `minLevel: 16/32` or items), encounter rates or levels, or learnset level numbers. Most list tests use `minCount` floors (`>=200` abilities against 310 actual, `>=800` moves against 892, `>=50` locations against 95) that would not catch a 30% data loss.
- Fix: add a "golden" fixture of 20-30 well-known records (starters, Eevee, Pikachu, Rotom forms, Alolan Raichu, a few moves and items) with full expected values. Tighten the counts to exact values, or to ranges kept up to date by the data rebuild.

**M5. Nothing tests the build scripts**
- Evidence: `scripts/build/*` (13 builders, 4 taggers), `scripts/utils/bulbapedia.ts` (HTML parsing with cheerio), `slugify.ts`, `pokeapi.ts`: none are tested. `scripts/testing.ts` is a manual dev script. The HTML parser and the taggers are exactly the code most likely to break when upstream changes.
- Fix: unit-test `slugify`, the tag rules, and `parseEvolutionSection` against saved HTML fixtures. Add a smoke test for each builder against a small recorded PokeAPI response.

**M6. Public API that the README does not mention**
- `getSpriteUrl`, `getIconSpriteUrl`, `getGame`, `getAllGames`, `getVersionGroups`, `GameFilter`, `VersionGroupFilter`, the exported constants (`SPECIES_TAGS`, `MOVE_TAGS`, `ITEM_TAGS`, `ABILITY_TAGS`, `PARENT_DEXES`, `EXPANSION_DEXES`, `REGIONAL_OVERRIDES`, `REGION_MAP`, `SPRITE_VARIANTS`, ...) and helpers (`isSpeciesTag`, `toMoveTag`, ...). `SpriteRef` in the README (`:357-362`) leaves out `animated?`. `getItemSprites` and `getItemSpriteUrl` have no JSDoc.
- The README documents no return types at all (`Pokemon`, `Move`, `EvolutionChain`, `Learnset`, `Location`, ...), and these are the main product of a data library.

**M7. Documentation gaps for a public release**
- No CONTRIBUTING guide covering how to run the build, its phases (`build:p1..p4`), network needs, rate limits, run time, and how to add a source or tag.
- No CHANGELOG. The tags show only `v0.1.0` locally while the package is at `0.1.11`, and rebuilds bump the patch version with no notes on what data changed.
- No schema or field reference doc, and no per-field provenance (which source wins for each field when Showdown and PokeAPI disagree).
- No known-limitations section (location coverage, empty `games` on learnset records, `babyTriggerItem`, type generation, case sensitivity, bundle size and memory use).
- No update-cadence statement. The daily cron was disabled in `aa59c47`, so data refreshes are now manual. The README never promised daily updates, but it should say how often data is refreshed and how to request a rebuild.
- No runtime requirements. The package imports JSON with `with { type: "json" }` and loads about 72 MB into memory on import. There is no note on Node version, bundlers, or browser suitability.
- No versioning policy (whether a data rebuild counts as a patch, and when the schema is allowed to change).

### ORGANIZATION

**O1. The test DSL hides failures and checks arrays by position**
- `tests/utils.ts:24-34` `partialMatch` compares arrays by index. `tests/cases/locations.ts:61` `includes: [{ games: ['red'] }]` therefore means "some location whose `games[0] === 'red'`", not "contains red". Most locations list `blue` or `yellow` first.
- `matches` failures report `expected true, received false` with no diff (`utils.ts:50-52`).
- `isNull` uses `== null` (`utils.ts:37-40`), so the test named "unknown returns undefined" (`pokemon.ts:20`) cannot tell `null` from `undefined`, which is the inconsistency in I9.
- Fix: use `expect(result).toMatchObject(partial)` and `expect.arrayContaining`. They give real diffs and set semantics. Or write plain `test()` blocks with typed calls. The table-driven indirection buys little here.

**O2. The tests import source through a path alias, never the built package**
- `tests/runner.test.ts:2` `import { Dex } from '@pkdex'` → `src/dex/index`. Nothing checks that `dist/` (the published artifact) imports and works under Node.
- Fix: add a packed-artifact smoke test (`npm pack`, install into a temp dir, `node -e "import('pkdex')..."`).

**O3. The README buries the main design choice**
- The API is a static singleton with all data loaded eagerly. That is the most important fact for a consumer (memory, cold start, tree-shaking), and the README never states it. "Data is bundled at import time" appears under the nonexistent `Dex.load()`.

### NIT

- `README.md:3`: the GitHub Release badge depends on releases that the rebuild flow may not create (see S1).
- `README.md:298, 329`: `GameId` examples are fine, but nothing tells the user where to find the valid IDs (`getAllGames()`).
- `tests/cases/pokedexes.ts:1` imports `"../utils"` without the `.ts` extension, unlike the other files, and uses double quotes.
- `src/dex/index.ts:713` `let dexes = []` is implicitly `any[]`.
- The README mixes "Pokémon" and "Pokemon", and "Pokédex" and "Pokedex".

---

## Suspicions (not verified)

- **S1. Releases may not be created after automated rebuilds.** `rebuild-data.yml` pushes the tag with the default `GITHUB_TOKEN`. GitHub does not start other workflows from events created by `GITHUB_TOKEN`, so `publish.yml` (on tag push) may never run for bot tags, and npm and Releases would fall behind the repo. Only `v0.1.0` is visible locally, but tags may simply not be fetched. Check the Actions history and npm versions.
- **S2. `bun run compile` might hit the same out-of-memory error as `tsc --noEmit`.** I did not run it because it writes `dist/`. `dist/` exists, so it worked at least once, perhaps with more heap.
- **S3. Node `>=18` in `engines` may be too low.** Import attributes (`with { type: "json" }`) need Node 18.20+ or 20.10+. Not tested under Node.
- **S4. Gen-1 `tags`: 51 of the 151 gen-1 entries carry `other-form`, but Hypno and Lapras have empty tags.** The tag counts look odd. Worth a look by the data reviewer.
- **S5. Sprites are hotlinked from play.pokemonshowdown.com, pokepast.es and raw.githubusercontent.com.** Each host may have bandwidth or hotlink policies that a public library would be pushing traffic onto. Worth checking their terms before release.
