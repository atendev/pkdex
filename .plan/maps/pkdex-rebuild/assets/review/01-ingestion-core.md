# Review 01: core ingestion pipeline

Scope: `scripts/index.ts`, `scripts/testing.ts`, `scripts/utils/*.ts`, `scripts/build/{pokemon,moves,abilities,items,learnsets,types,natures,games}.ts`, `scripts/build/lib/itemMap.ts`, `.github/workflows/rebuild-data.yml`. Supplement, evolutions, tags and sprites appear only where they interact with these files.

All data checks ran against the committed `data/*.json` (built with @pkmn/dex 0.10.11) using `bun -e` scripts. Two single PokeAPI GraphQL requests and one fetch of pokesprite's `item-map.json` confirmed the external facts.

## How the pipeline works

`scripts/index.ts` runs seven numbered phases in a fixed order. `--phase N [M ...]` selects a subset, and each phase reads the previous phases' JSON from `data/` and overwrites files in place.

1. Phase 1 ("@pkmn/dex (local)") builds pokemon, moves, abilities, items, natures and types from `@pkmn/dex`. It also builds games and pokedexes, and those two call PokeAPI GraphQL, so the phase is not local.
2. Phase 2 merges PokeAPI species data into `pokemon.json` (`supplement.ts`) and builds locations.
3. Phase 3 rewrites `tags` on pokemon, moves, items and abilities. Pokemon tags read `evolutions.json`.
4. Phase 4 builds learnsets from `Dex.learnsets`, then appends PokeAPI `pokemonmove` rows to the same arrays.
5. Phases 5 and 6 build sprite URLs and check each one with a HEAD request.
6. Phase 7 builds evolutions from PokeAPI, then patches them with Bulbapedia HTML scraped through cheerio.

Every PokeAPI dataset comes from one unpaginated GraphQL query (`utils/pokeapi.ts`). The client has no retry, timeout or rate limiting. Bulbapedia makes two sequential MediaWiki API calls per evolution chain. Keys come from `slugify(name)`, which turns display names into PokeAPI-style slugs. `showdownSlugify` converts those slugs back to Showdown sprite ids. `writeDataFile` pretty-prints JSON without sorting keys.

CI (`rebuild-data.yml`) is manual-only now (the cron is commented out). It rebuilds only when `@pkmn/dex` or `@pkmn/data` has a newer npm version, then bumps the patch version, commits, tags and pushes.

---

## Verified findings

### 1. [BROKEN] PokeAPI learnset supplement is silently truncated to 100,000 of 665,810 rows

`scripts/utils/pokeapi.ts:337-353`, `fetchLearnsetSupplements` at :462.

```graphql
query LearnsetSupplements {
  pokemonmove { pokemon { name } move { name } movelearnmethod { name } ... }
}
```

The query has no `limit`, `offset` or `order_by`. The server caps a response at 100,000 rows.

Evidence:
- `pokemonmove_aggregate { count }` returns **665810** (live request).
- The PokeAPI-sourced records in `learnsets.json` add up to exactly 100,000: egg 5604, machine 60071, tutor 7172, level-up 26021, train 1036, xd-purification 92, stadium-surfing-pikachu 4.
- Only **96 species** (Bulbasaur #1 through Drowzee #96) have any record with a `versionGroup`. The other 1,054 learnsets have no game-level data at all.

Why it matters: per-game learnsets (`getLearnset(..., { versionGroup })`) are empty for about 92% of species, and nothing reports it. The build log shows nothing wrong. The `matched` count is the only clue.

Fix: page with `order_by: {id: asc}, limit: 50000, offset: n` (or keyset on `id`) until a page returns short. Assert `fetched === aggregate.count`. Apply the same pagination helper to every query in `pokeapi.ts`. The others are under the cap today (pokemon 1351), but they will fail the same silent way if the cap drops or the tables grow.

### 2. [BROKEN] Learnset move keys use Showdown ids, so half the move keys don't exist in moves.json, and each move appears twice

`scripts/build/learnsets.ts:67`

```ts
for (const [moveId, sources] of Object.entries(learnsetData.learnset)) {
  const moveSlug = slugify(moveId) as MoveId;   // moveId is already "swordsdance"
```

`Dex.learnsets` keys are Showdown ids (`swordsdance`). `slugify` cannot add the dashes back. `supplement.ts:261` then adds the PokeAPI slug (`swords-dance`) as a second key.

Evidence:
- `bulbasaur.moves` has both `swordsdance` (3+ @pkmn records) and `swords-dance` (18 PokeAPI records). The same is true for `leechseed`/`leech-seed`, `razorleaf`/`razor-leaf` and others.
- Learnsets contain 1,188 distinct move keys, and **595** of them are not keys in `moves.json` (`bodyslam`, `doubleedge`, `energyball`, ...).

Why it matters: a join from a learnset to `moves.json` fails for every multi-word move. Results are also split, so a consumer looking up `swords-dance` sees only the PokeAPI half.

Fix: map through the move object, using `slugify(Dex.moves.get(moveId).name)`, the same path `moves.ts` uses. Add a build assertion that every learnset move key exists in `moves.json`.

### 3. [INACCURATE] Showdown learn-source letters are decoded wrongly: egg moves are labelled "event"

`scripts/build/learnsets.ts:21-32`

```ts
case 'E': ... method: 'event'      // E = egg move
case 'S': ... method: 'event'      // S = event (correct)
case 'R': return { ..., method: 'reminder' };    // R = restricted (Rotom appliance moves etc.)
case 'D': return { ..., method: 'form-change' }; // D = Dream World (5D only)
```

Showdown defines `M` as TM, `T` as tutor, `L` as level-up, `R` as restricted, `E` as egg, `D` as Dream World, `S` as event, `V` as VC or LGPE transfer, and `C` as a fake marker that is not a real source.

Evidence:
- Raw `Dex.learnsets.get('Bulbasaur').learnset.petaldance` is `["9E","8E","7E","7V",...]`. The data has `{"method":"event","generation":9}` and similar records.
- About 16,142 `E` sources became `event`.
- `Rotom-Wash.hydropump` is `["9R",...]`, and the data says `reminder`.
- `Dratini.waterpulse` is `"5D"`, and the data says `form-change`.

The parser also reads `eventIndex` and then throws it away (`:44-50`), so event records cannot link back to their event.

Fix: map `E` to `egg`, `D` to `dream-world` (add it to `LearnMethod`), `R` to `form-change` or `special`, and skip `C` on purpose. Keep `eventIndex` on the record, or drop the parsing.

### 4. [BROKEN] Phase order: pokemon tags read evolutions.json, which is built 4 phases later

`scripts/index.ts:86-129`, `tags/pokemonTags.ts:10`, which returns `['pokemon', 'evolutions']`.

Phase 3 runs `PokemonTagBuilder`, which loads `evolutions.json`, but phase 7 writes that file. In a full build, tags use the previous run's evolutions. On a fresh clone without `data/` the build crashes with ENOENT. A change to evolution data needs two full builds to reach the tags.

There are more hidden dependencies between phases:
- Phase 1 rewrites `pokemon.json` with placeholder zeros (see #6) and resets tags. So `bun run build:p1` alone leaves the shipped data broken until phases 2 and 3 run again.
- Phase 2 alone is not idempotent. `supplement.ts:225-231` pushes onto `flavorTextEntries`, which it just read from disk, so a second `--phase 2` run doubles every flavor text.
- Bare `--phase` with no number runs all phases (`index.ts:32`), which is an easy accident for a 1-hour network build.

Fix: order phases by data dependency (pokemon, supplement, evolutions, then tags), or declare inputs and outputs per step and sort them. Make each step rebuild from source instead of mutating the last output, or at least clear `flavorTextEntries` before appending. Reject `--phase` with no numbers.

### 5. [INACCURATE] Stub formes ship the base species' types, stats and abilities (Legends Z-A megas, LGPE starters)

`scripts/build/pokemon.ts:105-131`

```ts
if (!result[formeId] && formeSpecies.name !== species.name) {
  result[formeId] = { ... types: species.types, baseStats: remapStats(species.baseStats), abilities, ...
    growthRate: 'Erattic' as GrowthRate, // placeholder
```

The main loop skips species whose `isNonstandard` is not `'Past'` (`:49`). That includes 49 `Future` species (the Legends Z-A megas), 2 `LGPE` and 19 `Custom`. But the forme loop walks `formeOrder` and creates a stub for any forme without an entry. So the formes the filter meant to drop come back with the base species' data.

Evidence: 104 entries carry the stub marker `growthRate: "Erattic"`.
- **9 have wrong types**: `clefable-mega` is Fairy but pkmn says Fairy/Flying, `staraptor-mega` is Normal/Flying but pkmn says Fighting/Flying, `garchomp-mega-z`, `absol-mega-z`, and more.
- **34 have the wrong slot-1 ability**: `raichu-mega-x` has `static` but pkmn says Electric Surge, `dragonite-mega` has `inner-focus` but pkmn says Multiscale.
- **45 have wrong stats**: `raichu-mega-x` has atk 90 but pkmn says 135. `pikachu-starter` has atk 55 but pkmn says 80.
- The other 55 stubs are cosmetic formes (Unown letters and others). Their data is right, but they have no `heightm` and no `evolutionChain` key.

`'Erattic'` is also a typo and not a valid `GrowthRate`. It reaches consumers because of the `as GrowthRate` cast.

Fix: build stubs from `formeSpecies`, not `species`. Better, decide once whether `Future` and `LGPE` content ships. If it does, let them through the main loop. If it doesn't, skip them in `formeOrder` too. Remove the cast and use the real `'Erratic'` literal so `tsc` catches typos like this.

### 6. [INACCURATE] 441 of 444 non-base formes ship placeholder species data (catchRate 0, growth "Erratic", category "Pokemon")

`scripts/build/pokemon.ts:148-171` writes placeholders. `supplement.ts:197` (`if (species && !entry.baseForme)`) fills species-level fields only on base entries.

Evidence: `raichu-alola`, `ninetales-alola`, `meowth-galar`, `tauros-paldea-combat` and `urshifu-rapid-strike` all have `{growthRate:"Erratic", catchRate:0, hatchSteps:0, baseFriendship:0, category:"Pokemon", evolutionChain:0, flavorTextEntries:[]}`. 441 of 444 formes have `catchRate: 0`.

Why it matters: these are real, wrong values, not missing values. A form looks uncatchable and erratic-growth. Consumers cannot tell a placeholder from data.

Fix: copy species-level fields from the base entry onto each forme after the supplement runs, or make them optional and leave them unset. Never write sentinel values that look real (`0`, `'Erratic'`, `'Pokemon'`).

### 7. [INACCURATE] Default-form suffix `-ice` sends Arceus, Silvally and Calyrex species data to the wrong entry

`scripts/build/supplement.ts:22, 134-137, 199`

`DEFAULT_FORM_SUFFIXES` contains `'-ice'` for Eiscue. `normalizedToSlug` maps every key ending in that suffix back to the bare name, and the last key wins. So `normalizedToSlug.get('calyrex')` returns `calyrex-ice`, and the same happens for arceus and silvally. Their catch rate, growth rate and evolution chain go to the Ice forme.

Evidence: `calyrex.catchRate = 0` and `calyrex-ice.catchRate = 3, growthRate "Slow"`. `arceus`, `silvally` and `calyrex` are the only base species with `catchRate 0` and `evolutionChain 0`.

Fix: use explicit PokeAPI-to-pkdex pairs (`eiscue-ice` to `eiscue`) instead of suffix stripping. Or only strip a suffix when the stripped slug does not already exist as its own key.

### 8. [INACCURATE] baseForme uses the Showdown id, so 2 formes point at missing entries

`scripts/build/pokemon.ts:141`

```ts
...(isBase ? {} : { baseForme: Dex.species.get(species.baseSpecies).id as SpeciesId }),
```

Stubs use `baseForme: id`, which is the slug (`:110`). Real formes use the Showdown id.

Evidence: `mr-mime-galar.baseForme = "mrmime"` and `kommo-o-totem.baseForme = "kommoo"`. Neither key exists in `pokemon.json`. Every species with a non-alphanumeric base name and a forme breaks this way.

Fix: `slugify(species.baseSpecies)`.

### 9. [INACCURATE] Forme type inference mislabels several formes

`scripts/build/pokemon.ts:21-41`

- Urshifu-Rapid-Strike and Toxtricity-Low-Key are typed `gmax`, because `canGigantamax` is checked before anything else and those formes can Gigantamax.
- `pikachu-original` (Original Cap) is typed `origin`, because `'original'.includes('origin')` is true.
- `pikachu-alola` (Alola Cap) is typed `regional` with `region: "alola"`, from the substring match on line 99.
- The `gender` type is never emitted. The check is `forme === '-f'`, but Showdown's forme string is `'F'`. So `meowstic-f`, `indeedee-f`, `basculegion-f` and `oinkologne-f` are all `other`. Data: `gender-typed []`.
- `raticate-alola-totem` is `regional`, not `totem`, because of check order.

Fix: use exact forme-name tables, not substrings, and check the forme's own fields (`species.forme === 'Gmax'`) instead of `canGigantamax`. A small explicit map from forme name to type is shorter and easier to check.

### 10. [INACCURATE] Moves: self stat drops are missing, and every maxMove.id points at a move that doesn't exist

`scripts/build/moves.ts:70-92, 103-108`

- Only `move.boosts` and `move.secondary.boosts` are read. `move.self.boosts` (16 moves, e.g. Close Combat, Draco Meteor, Superpower, Armor Cannon) and `move.secondary.self.boosts` (18 moves, e.g. Flame Charge) are dropped. `moves.json['close-combat']` has no `statChanges`.
- `secondaries` with more than one entry (4 moves, e.g. Fire Fang) are ignored, so `fire-fang` has no `effectChance`.
- `maxMove.id = slugify('max-' + move.name)` gives `max-thunderbolt`, `max-close-combat` and so on. **0 of 623** maxMove ids exist in `moves.json`. Max moves are named by type (Max Lightning). Also, all 33 G-Max moves are filtered out as `Gigantamax`, even though the Gmax pokemon ship.

Fix: read `self.boosts` and `secondary.self.boosts` with target `user`, and loop over `secondaries`. Derive the max move from the type (Fighting gives Max Knuckle, Status gives Max Guard). Or drop `id` and keep only `basePower`.

### 11. [INACCURATE] Every type has generation 0

`scripts/build/types.ts:34` uses `generation: type.gen`, and @pkmn does not set `gen` on types.

Evidence: `bug:0 dark:0 ... steel:0 fairy:0`. Steel and Dark should be 2, Fairy 6, the rest 1.

The chart is also the current one only. Gen 1 and Gen 2-5 matchups (Ghost vs Psychic, Steel resisting Ghost/Dark) are missing, so a Gen 1 query gets the wrong answer.

Fix: use a fixed table for the introduction generation. Use `Generations` from `@pkmn/data` to emit per-gen charts if you need them.

### 12. [FRAGILE] showdownSlugify breaks species whose base name has a dash

`scripts/utils/slugify.ts:40-46`

It keeps the first dash and removes the rest, but Showdown sprite ids are `toID(base) + '-' + toID(forme)`. So `great-tusk` stays `great-tusk`, and the real id is `greattusk`. The override table only covers 7 names.

Evidence: `curl -I .../sprites/dex/greattusk.png` returns 200, and `.../great-tusk.png` returns 404. `sprites.json` has no Showdown URLs for `great-tusk` or `chi-yu`. `tapu-koko`, `ho-oh` and `kommo-o` keep only a couple of legacy `ani-*` URLs. All paradox Pokémon, the Treasures of Ruin, Tapus, Ho-Oh, Porygon-Z and the -o line are affected.

Fix: build the sprite id from @pkmn directly (`Dex.species.get(name).spriteid`, or `toID(baseSpecies)` plus `-` plus `toID(forme)`) instead of reverse-engineering it from the slug.

### 13. [FRAGILE] Bulbapedia scraper: no status check, no retry, and branch parents are recorded wrong

`scripts/utils/bulbapedia.ts`

- `:21-24, :39-42` call `fetch` and then `.json()` without checking `res.ok`. A 429 or 5xx HTML page throws a SyntaxError. Nothing catches it in `buildEvolutionSupplement`, so phase 7 kills a full build after about an hour of earlier phases. Missing sections return `null` silently.
- `:193` claims `lastFrom` is "set once ... never overwrite with 'to'", but the loop sets it on every pair. On a branching row (Wurmple to Silcoon to Beautifly, then a rowspan row to Cascoon), the branch takes the last `from`, not the first. Evidence: `evolutions.json` has `cascoon.requiredForme = "silcoon"`. The rowspan branch also handles only one pair, so Cascoon to Dustox gets no patch.
- `toSlug` (`:64`) is a second slugger that disagrees with `slugify`. `Farfetch'd` becomes `farfetch-d`, `Sirfetch'd` becomes `sirfetch-d`, `Nidoran♀` becomes `nidoran` and `Flabébé` becomes `flab-b`. Evidence: `sirfetchd` has no `requiredForme`, so the Galarian Farfetch'd link the supplement exists to add never landed.
- The parser depends on exact markup: section title `'Evolution data'`, `h4 .mw-headline` (newer MediaWiki releases changed heading markup and dropped this span; not checked against live Bulbapedia), `sup.noexcerpt`, and the `Male_icon` image src. Any Bulbapedia skin or MediaWiki upgrade silently returns 0 steps.
- `FORM_SUFFIX_MAP` lacks Paldean Tauros breeds, Bloodmoon and others.

Fix: use one shared `fetchWithRetry` (status check, backoff, timeout, User-Agent) for both sources. Initialise `lastFrom` from the first pokemon cell only. Use `slugify`, then pass the result through a name map. Add a fixture test with a saved HTML page for Wurmple, Meowth and Farfetch'd, and fail the build if the parser returns 0 steps for a chain known to branch.

### 14. [FRAGILE] PokeAPI client has no timeout, retry, User-Agent or deterministic order

`scripts/utils/pokeapi.ts:5-23` and the queries.

- A plain `fetch` with no `AbortSignal.timeout` can hang a CI job until GitHub's 6-hour limit. One transient 502 fails the build with no retry.
- `GAME_QUERY`, `LEARNSET_SUPPLEMENT_QUERY`, `SPRITE_QUERY` and `POKEDEX_QUERY` have no `order_by`, so output order follows database order. Evidence: `games.json` order is red, blue, ..., colosseum(9), xd(10), ..., red-japan(1), ..., the-isle-of-armor-shield(23) at the end. It is not sorted by `sortOrder`. Commit `a03fb10` (same @pkmn 0.10.11 as `94c25cf`) changed `learnsets.json` by 22,402 lines.
- Every row type is hand-written (`sprites: object`), and callers cast results again (`games.ts:8 as RawGameVersion[]`).

Fix: add a single `gql` wrapper with timeout, 3 retries with backoff on 429/5xx, and a UA header. Add `order_by` to every query. Sort output keys before `writeDataFile`.

### 15. [FRAGILE] The CI rebuild only fires on @pkmn bumps, and its tag push cannot trigger the publish workflow

`.github/workflows/rebuild-data.yml:24-45, 61-66`

- The gate compares only `@pkmn/dex` and `@pkmn/data` versions. PokeAPI and Bulbapedia changes never trigger a rebuild, and `workflow_dispatch` also skips the build when @pkmn is current. Evidence: `a03fb10` and `94c25cf` were both built against @pkmn 0.10.11 and still changed games, items, learnsets, pokedexes and pokemon (the DLC split into per-game entries and new pokedex entries came from PokeAPI).
- The workflow pushes the tag with `GITHUB_TOKEN`. GitHub does not start new workflow runs for events created by `GITHUB_TOKEN`, so `publish.yml` (`on: push: tags`) will not run. The bot bumps the version and tags it, but nothing reaches npm.
- No `bun test` runs before the commit, tag and push, so a broken build like #1 or #2 can ship.

Fix: add a `force` input to `workflow_dispatch`. Or rebuild on a schedule and commit only when `git diff --quiet data/` fails. Run tests before committing. Push with a PAT or deploy key, or call the publish job directly (`workflow_call`).

### 16. [ORGANIZATION] Two learn-method vocabularies in one array, plus casts that hide bad values

`supplement.ts:276-281` and `learnsets.ts:79-85`.

@pkmn records use `tm`, have no `versionGroup` and have `games: []`. PokeAPI records use `machine`, have `versionGroup` and carry `level: 0` for machine and egg rows. PokeAPI also emits `xd-purification` and `stadium-surfing-pikachu`, which are not in `LearnMethod`, and the `as LearnMethod` cast hides that. Every move therefore has duplicate records in two shapes, and `learnsets.json` is 55 MB.

Fix: normalise PokeAPI method names to the same enum (`machine` to `tm`) or the reverse. Decide which source owns which generations. Store `level` only for level-up rows.

### 17. [ORGANIZATION] Phase-1 tag logic in moves.ts and items.ts is dead, and item categories are mostly "hold"

- Phase 3 replaces `moves[*].tags` and `items[*].tags` wholesale (`moveTags.ts:16`, `itemTags.ts:76`). So `tagsFromFlags` (`moves.ts:8-34`) and `tagsFromItem` (`items.ts:6-40`) never reach the output. Evidence: `sitrus-berry.tags = ["berry","berry-natural-gift","tossable"]`, and none of the `berry-healing`/`berry-pinch` tags from items.ts appear.
- `categoryFromItem` returns `hold` for any item with `fling` data (`items.ts:51`), which is nearly every item. That leaves 372 `hold` and 0 `medicine` or `tm-hm`. `fire-stone` and `rare-bone` are `hold`. The name checks below line 51 never run.

Fix: delete the dead tag code, or move it into the tag builders. Take the category from PokeAPI's `itemcategory`, which `fetchItemSupplements` already fetches.

### 18. [ORGANIZATION] itemMap.ts is a frozen copy of pokesprite's item-map.json, including its bugs

`scripts/build/lib/itemMap.ts` (906 lines).

- It has 904 entries, the same count as `msikma/pokesprite/data/item-map.json`. The largest key is 1785, so no Gen 9 item can map. 103 of 532 items have no entry, including all 17 SV items (`booster-energy#1880`, `ability-shield#1881`, ...) and most TRs.
- It inherits upstream errors. Waterium Z (#778) maps to `primarium-z--held`, Grassium Z (#780) to `decidium-z--held`, and the reverse for #798 and #800 (checked against Showdown nums and the upstream file). Those items get the wrong sprite.

Fix: fetch `item-map.json` at build time (or vendor it as JSON with a source and commit note). Keep a small override table for known fixes. Mark unmapped items explicitly. pokesprite stopped updating after Gen 8, so the PokeAPI item sprite URL may be the better fallback for Gen 9.

### 19. [NIT] Smaller issues

- `slugify.ts:6` uses `/['']/`, which is two identical straight apostrophes. `’` is handled on line 14, so this works, but the comment suggests the class was meant to hold both quote styles. Parentheses are not stripped. Evidence: `abilities.json` has `as-one-(glastrier)`, `embody-aspect-(teal)` and more, while PokeAPI uses `as-one-glastrier`.
- `pokemon.ts:62-67` stores abilities as a positional 4-tuple with `null` holes (`[{slot:1},null,{slot:"H"},null]` on 1,468 pokemon). `slot1!` asserts something it never checks.
- `pokemon.ts:154` uses `evolutionChain: 0 as any`. `pokemon.ts:196` uses `require.main === module`, a CommonJS idiom in an ESM package. No other build file has it.
- `pokemon.ts:92` sets `formName = formeId.split('-')[1]`, which gives `paldea` for `tauros-paldea-combat`.
- `pokemon.ts:188` sorts with `localeCompare`, so key order depends on the machine's locale. Use a plain `<` compare.
- `games.json` is an array while every other file is a keyed object.
- `write.ts` writes non-atomically with no trailing newline. A crash mid-write leaves truncated JSON that the next phase reads.
- `logger.ts` opens and appends the file once per line. Several callers drop the promise (`sprites.ts:238`, `evolutions.ts:158,190,199`), so log lines can arrive out of order and write errors go unhandled.
- `read.ts`, `write.ts` and `logger.ts` each repeat the same `__dirname` and data-dir setup.
- `scripts/testing.ts` is a scratch file with 4 unused imports, and it is wired to `bun run dev`.
- `package.json` has `build:p1` through `build:p4` but no scripts for phases 5 to 7.
- `package-lock.json` sits next to `bun.lock`, and CI uses only bun.
- The `isNonstandard !== 'Past'` filter is repeated in 6 files (pokemon, moves, abilities, items, learnsets, sprites). Put it in one helper so the policy for Future/LGPE/Gigantamax content (#5, #10) lives in one place.

---

## Suspicions (not fully confirmed)

- **The learnset supplement will drop default-form species once pagination is fixed.** `buildLearnsetSupplement` maps names through `POKEAPI_SLUG_MAP` only and never calls `normalizeSlug` (`supplement.ts:260`). So PokeAPI `deoxys-normal`, `giratina-altered`, `shaymin-land`, `tornadus-incarnate`, `keldeo-ordinary` and others would miss `learnsets['deoxys']`. The truncation in #1 hides this today, because no species past #96 is fetched.
- **ItemTagBuilder race.** `itemTags.ts:58-61` starts `loadSupplements()` in the constructor without awaiting it. `buildTags` may run before the PokeAPI item data arrives, and a failed fetch becomes an unhandled rejection. Whether the race actually loses depends on timing. I did not run phase 3.
- **319 pokemon have no learnset entry** (megas, gmax, cosmetic formes). This may be intended if the library falls back to the base species. I did not check `src/dex`.
- **Phase 1 drops Legends Z-A content.** Phase 1 filters out `Future` items (45, mostly Z-A mega stones), moves and abilities (6, e.g. Mega Sol and Dragonize). Meanwhile `games.json` has `legends-za` and `mega-dimension` from PokeAPI. Whether Z-A content should ship is a product decision, but right now coverage differs by file.
