# 02 — Secondary build scripts review

Scope: `scripts/build/{evolutions,locations,pokedex,sprites,supplement}.ts`, `scripts/build/tags/*.ts`, `src/types/{evolution,location,pokedex,sprite,tag}.ts`.
Method: read the source, then checked the committed `data/*.json` with jq and `bun -e`, plus a few curl calls to PokeAPI and the sprite hosts. I did not run the build.

## What each script produces

- **evolutions.ts / `buildEvolutions`**: PokeAPI GraphQL `evolutionchain` → `data/evolutions.json` (540 chains keyed by numeric id). Each chain is a species-level tree of `ChainLink` with `EvolutionDetail[]`.
- **evolutions.ts / `buildEvolutionSupplement`**: makes one Bulbapedia request per chain (540), regex-parses the "Evolution" section, adds regional or gendered nodes and sets `requiredForme`. It rewrites `evolutions.json` in place.
- **locations.ts**: PokeAPI `location` → `data/locations.json`: location → areas → encounters grouped by species, method, levels, rate and conditions.
- **pokedex.ts**: PokeAPI `pokedex` → `data/pokedexes.json` (40 dexes). It swaps base species for regional forms using `REGIONAL_OVERRIDES` and adds synthetic `regional-{alola,galar,hisui,paldea}` dexes.
- **sprites.ts / `buildSprites`**: for every pokemon.json key it sends a HEAD request to every Showdown URL candidate (8 sources × 8 variants) and adds the PokeAPI sprite URLs. Output is `data/sprites.json` (60,137 refs, 11.3 MB pretty-printed).
- **sprites.ts / `buildItemSprites`**: HEAD-checks pokepast.es and msikma/pokesprite URLs → `data/item-sprites.json` (437 of 532 items).
- **supplement.ts / `buildPokemonSupplement`**: patches pokemon.json with PokeAPI per-form stats, EVs, height, base exp, spriteNum, and species-level catch rate, friendship, hatch steps, growth rate, flavor text, category and chain id.
- **supplement.ts / `buildLearnsetSupplement`**: appends PokeAPI `pokemonmove` rows to learnsets.json.
- **tags/base.ts**: an abstract `TagBuilder` that loads the collections it needs, mutates them and writes them back.
- **tags/pokemonTags.ts**: Showdown `species.tags` plus heuristics (starter, pseudo, baby, regional, mega, and so on).
- **tags/moveTags.ts**: a direct copy of Showdown `move.flags`.
- **tags/itemTags.ts**: Showdown item properties plus PokeAPI category and attribute maps. The PokeAPI half never runs (F-07).
- **tags/abilityTags.ts**: Showdown flags plus regex heuristics over the ability's effect text.

---

## Verified findings (sorted by severity)

### BROKEN

#### F-01 [BROKEN] locations.json only covers Gen 1–2, but the README claims all generations
`scripts/utils/pokeapi.ts:312-317` (query used by `scripts/build/locations.ts:30`)
```graphql
encounters(where: { version: { name: { _in: ["red", "blue", "yellow", "gold", "silver", "crystal"] } } })
```
Data:
- `jq '[.[]|.games[]]|unique' locations.json` → `blue crystal gold red silver yellow`
- 95 locations total: Kanto=50, Johto=45.

README line 5 says the data covers "all generations covering ... locations". The filter has been there since the commit that added locations (`98f22d3`), so it looks like a dev shortcut that shipped. Nothing marks the data as partial. Even without the filter, PokeAPI has no encounter data for SwSh, LA, SV or Z-A, and the library does not say so anywhere.
**Fix:** remove the version filter. Add a `coverage`/`games` manifest, either in the README or as an exported constant, that lists which games have encounter data, so an empty result for SV reads as "no data" and not as "not found".

#### F-02 [BROKEN] Evolution `time_of_day` is fetched but never mapped, so Espeon and Umbreon look identical
`scripts/build/evolutions.ts:29-53` (the `time_of_day` field exists on `RawEvolution` at line 17 and is requested in `pokeapi.ts:243`)
```
espeon  <- [{"trigger":{"name":"level-up"},"minHappiness":160}]
umbreon <- [{"trigger":{"name":"level-up"},"minHappiness":160}]
```
`jq '[..|objects|select(has("timeOfDay"))]|length'` → 2. Both come from the Bulbapedia supplement and both are wrong (see F-04). No PokeAPI-sourced evolution has a time of day. This affects Espeon, Umbreon, Lycanroc, Tyrantrum, Aurorus, Gligar/Sneasel (+ held item at night), Riolu, Budew, Chingling, Happiny, Yungoos, Fomantis, Sneasler and others. PokeAPI REST returns `"time_of_day":"day"` for Espeon.
**Fix:** `if (raw.time_of_day) detail.timeOfDay = raw.time_of_day as 'day'|'night'`. `'dusk'` and `'full-moon'` also exist upstream, so widen the type.

#### F-03 [BROKEN] Evolution query drops trade partner, party species and party type
`scripts/utils/pokeapi.ts:236-253`, `evolutions.ts:29-53`
```
mantine    <- [{"trigger":{"name":"level-up"},"requiredForme":"mantyke"}]        // needs Remoraid in party
escavalier <- [{"trigger":{"name":"trade"},"requiredForme":"karrablast"}]        // needs trade for Shelmet
pangoro    <- [{"trigger":{"name":"level-up"},"minLevel":32,...}]               // needs Dark-type in party
```
`partySpecies`, `tradeSpecies` and `partyType` never appear anywhere in evolutions.json. `party_type_id` is fetched but never mapped. `trade_species_id` and `party_species_id` are not fetched at all. As a result, these evolutions look unconditional.
**Fix:** add the missing columns to the query and map them through the slug lookups.

#### F-04 [BROKEN] The Bulbapedia condition parser is case-sensitive and writes junk into typed fields
`scripts/build/evolutions.ts:270-347`
- `condition.includes('level')` (l.338) and `includes('trade')` (l.287) never match Bulbapedia's capitalised "Level 20" or "Trade". All 33 supplement-created links therefore get `trigger: "other"` and no `minLevel`.
- `else if (condition.includes('at'))` (l.333) matches "at night" and "at least":
  `jq '[..|objects|select(has("location"))|.location]|unique'` → includes `"night"`, `"least 294 HP from recoil damage (male) without fainting"`.
- `gender` from the step overrides the parsed `'M'|'F'` (l.237) → data has `"male"`/`"female"` 10 times. The type allows only `'M'|'F'`.
- `item` falls back to display names: `"Fire Stone"`, `"Ice Stone"`, `"Leaf Stone"`, `"Galarica Cuff"`, `"Galarica Wreath"`. `knownMove: "Mimic"`.
- `trigger.description` is `''` for every PokeAPI link but raw English for supplement links.

Examples:
```
raichu-alola   <- [{"trigger":{"name":"other"},"requiredForme":"pikachu"}]                     // no Thunder Stone
weezing-galar  <- [{"trigger":{"name":"other"},"requiredForme":"koffing"}]                     // no level 35
marowak-alola  <- [{"trigger":{"name":"other"},"timeOfDay":"night","location":"night",...}]  // no level 28
```
**Fix:** see F-05. Drop the scraper in favour of PokeAPI's per-form data. If you keep it, lowercase the input, anchor the regexes, map display names through `slugify`, and validate every output against the declared unions before writing.

#### F-05 [BROKEN] Regional evolution methods attach to the wrong node, and the Bulbapedia supplement is now redundant
`evolutions.ts:59-119`, `183-201`
PokeAPI gives one row per evolution method, but the tree is species-level. The regional row ends up as a second `evolutionDetails` entry on the *base-form* node, and the supplement then adds a separate regional node that lacks the real condition:
```
persian       <- [{level 28, requiredForme: meowth}, {"minHappiness":160}]   // 2nd entry is Alolan Meowth's method
persian-alola <- [{"trigger":{"name":"other"},"requiredForme":"meowth-alola"}]
darmanitan    <- [{level 35}, {"item":"ice-stone"}]                          // ice-stone is Galarian
slowbro       <- [{level 37}, {"item":"galarica-cuff"}]
decidueye     <- [{level 34}, {"minLevel":36}]                               // 36 is Hisuian
```
- The supplement only patches `evolutionDetails[0]` (l.195-197). It sets `requiredForme` to the plain parent on 474 of 522 links, so the field carries no information.
- It also creates bogus gender nodes that are not in pokemon.json: `basculegion-male/female`, `meowstic-male/female`, `oinkologne-*`, `pyroar-male/female`, `unfezant-male/female`. Pyroar and Unfezant only differ cosmetically, and the Basculegion chain now holds `basculegion`, `basculegion-male` and `basculegion-female`.
- `sliggoo-hisui` sits under `sliggoo` instead of `goomy`, and `goodra-hisui` is missing from every chain.

PokeAPI REST now returns `version_group`, `required_pokemon_form` and `evolved_pokemon_form` on each evolution detail. `evolution-chain/22` → the Persian row has `required_pokemon_form: meowth-alola, evolved_pokemon_form: persian-alola`. That is the data the scraper approximates.
**Fix:** pull `required_pokemon_form`/`evolved_pokemon_form`/`version_group` (or the matching GraphQL columns; check the names in the Hasura schema) and build form-level nodes from them. Then delete `buildEvolutionSupplement`, which costs 540 Bulbapedia requests per build.

#### F-06 [BROKEN] Half of the sprite refs are mislabeled copies of the default sprite
`scripts/build/sprites.ts:208-229`
Any `break` in the variant switch leaves `variantPath = ''`. `female*` has no case at all. The guard `if (!sourcePath && !variantPath) return ''` only catches the case where both are empty, so the default URL is returned with the requested variant label:
```
bulbasaur  showdown back        .../sprites/dex/bulbasaur.png      (front sprite)
bulbasaur  gen1     shiny       .../sprites/gen1/bulbasaur.png     (gen1 has no shiny)
bulbasaur  showdown female-back .../sprites/dex/bulbasaur.png
charizard-gmax  home  back-shiny / female / female-back-shiny  → same home-centered png
```
`jq '[.[]|group_by(.source)[]|group_by(.spriteUrl)[]|length-1]|add' sprites.json` → **29,974 of 60,137 refs** repeat a URL already present for the same slug and source. That accounts for half of the 11 MB, and a consumer asking for `variant: 'back'` gets a front sprite.
**Fix:** return `''` whenever a variant is not supported for the source. Add real female paths (Showdown uses a `-f` suffix on the slug) or drop female variants for Showdown sources.

#### F-07 [BROKEN] ItemTagBuilder's PokeAPI tags never apply (unawaited async in the constructor)
`scripts/build/tags/itemTags.ts:59-62`
```ts
constructor() { super(); this.loadSupplements(); }   // promise discarded
```
`run()` loads items.json from disk and calls `buildTags()` before the GraphQL fetch resolves, so `supplementMap` is empty. Tag histogram in items.json:
`berry boosting drive gem ignore-klutz mega-stone memory plate pokeball tossable z-crystal`
Not one tag from `ATTRIBUTE_TAG_MAP` or `CATEGORY_TAG_MAP` (holdable, consumable, medicine, evolution, choice, tm, key, fossil, incense, etc.) is present. 25 of the declared `ITEM_TAGS` are never produced. A rejected fetch would also surface as an unhandled rejection.
**Fix:** load supplements inside `buildTags()` or `requiredCollections`, and await the load.

#### F-08 [BROKEN] Supplement `-ice` suffix sends Arceus, Silvally and Calyrex species data to their Ice forms
`scripts/build/supplement.ts:22`, `134-137`, `199`
`'-ice'` (meant for Eiscue) is in `DEFAULT_FORM_SUFFIXES`, so `normalizedToSlug` maps `arceus → arceus-ice` (the later key wins). Species-level fields are then written to the form:
```
arceus      {cat:"Pokemon", ft:0, catchRate:0, evolutionChain:0, hatchSteps:0}
arceus-ice  {cat:"Alpha Pokémon", ft:14, catchRate:3, evolutionChain:254, ...}
silvally / silvally-ice, calyrex / calyrex-ice   (same pattern)
```
These three are the only base species with `catchRate: 0`.
**Fix:** match exact PokeAPI default-form names (`eiscue-ice`, `deoxys-normal`, ...) in an explicit map instead of suffix stripping. At minimum, refuse to overwrite an existing key in `normalizedToSlug`.

#### F-09 [BROKEN] Tags run before evolutions are built, so pokemon tags use stale or missing evolution data
`scripts/index.ts:86-95` vs `122-129`
Phase 3 `PokemonTagBuilder` needs `evolutions.json` (`pokemonTags.ts:10`), which Phase 7 writes. A clean build either crashes in `loadJson` because the file is missing, or computes baby and pseudo-legendary tags from the previous build's chains.
**Fix:** move evolutions before tags, or make the phases declare their dependencies.

### INACCURATE

#### F-10 [INACCURATE] Pseudo-legendary heuristic tags 20+ legendaries and mythicals and misses Goodra
`scripts/build/tags/pokemonTags.ts:115-129`
Rule: chain length ≤ 3, last member BST 600, Slow growth. Every single-stage legendary with 600 BST passes, and `allSpecies` order is not guaranteed to end at the final stage. Tagged as pseudo:
`latias latios jirachi deoxys heatran phione manaphy darkrai victini landorus meloetta genesect zygarde diancie hoopa volcanion necrozma magearna marshadow zeraora meltan melmetal zarude pecharunt`
Goodra is missing because the supplement pushed `sliggoo-hisui` and `goodra-hisui` into the chain (length > 3).
**Fix:** use a hardcoded list of the 10 pseudo lines. It is a closed set.

#### F-11 [INACCURATE] `mega` tag uses substring matching
`pokemonTags.ts:36`: `species.id.includes('mega')` → `meganium`, `yanmega`, `mr-mime-galar` (`mrmimegalar` contains "mega") are tagged `mega`.
**Fix:** use `species.isMega` / `forme.startsWith('Mega')`, or a regex on `-mega(-[xyz])?$`.

#### F-12 [INACCURATE] `regional` tag checks only the second slug segment
`pokemonTags.ts:135-143`
- False negative: `mr-mime-galar` (parts[1] = `mime`).
- False positive: `pikachu-alola` (Alola Cap Pikachu).
- Basculin White-Striped and Basculegion are not treated as Hisuian.
**Fix:** derive the tag from `REGIONAL_OVERRIDES` (which already lists every regional variant) or from Showdown `forme` ∈ {Alola, Galar, Hisui, Paldea*}.

#### F-13 [INACCURATE] `baby` heuristic tags Nidorina and Nidoqueen
`pokemonTags.ts:79-97`
Rule: "Undiscovered egg group and some chain member is not". Nidorina and Nidoqueen are Undiscovered, and Nidoran♀ is not.
Output: `nidorina nidoqueen pichu cleffa ...` (all 19 real babies plus these 2).
**Fix:** use PokeAPI `pokemon_species.is_baby`.

#### F-14 [INACCURATE] Four Paradox Pokémon untagged; tags rely only on Showdown `species.tags`
`pokemonTags.ts:17-23`
`gouging-fire`, `raging-bolt`, `iron-boulder` and `iron-crown` have `tags: []`. @pkmn/dex 0.10.11 has no tags for them (checked with `Dex.species.get('Gouging Fire').tags` → `[]`). Walking Wake and Iron Leaves are tagged. Without its own override list, the project inherits every upstream tagging gap.
**Fix:** keep a small override list, or cross-check with PokeAPI `is_legendary`/`is_mythical`.

#### F-15 [INACCURATE] Pokédex `games` and `versionGroup` keep only the first version group
`scripts/build/pokedex.ts:42-47` uses `pokedexversiongroups[0]`.
- `kanto` → `games: red,blue`, while PokeAPI lists `red-blue, yellow, firered-leafgreen, ...`
- `original-johto` misses `crystal`, and `hoenn` misses `emerald`.
- `hyperspace` is the Mega Dimension DLC dex (PokeAPI version groups `legends-za, mega-dimension`) but has `isDLC: false, parent: null`.
**Fix:** collect all version groups. Add `hyperspace → lumiose-city` to `PARENT_DEXES`.

#### F-16 [INACCURATE] Regional overrides remove base forms that are actually in those dexes
`pokedex.ts:57-77` with `src/types/pokedex.ts:54-74`
The overrides are applied to every dex in the region, including DLC dexes and the Alola island dexes, and they always *replace* the base form. Galar dex: Kantonian `meowth` is removed and only `meowth-galar` is kept. Kantonian Meowth is in SwSh (it has the Gigantamax form). The same applies to standard Darmanitan. Hisui is missing `basculin-white-striped`.
`regional-alola` has `generation/versionGroup/games = null` because `result['alola']` does not exist (the PokeAPI keys are `original-alola`/`updated-alola`, l.87).
**Fix:** add variants alongside the base form unless the base is confirmed absent. Store the list per dex, not per region.

#### F-17 [INACCURATE] Evolution detail IDs are mixed: numeric PokeAPI ids next to slugs
`evolutions.ts:43-44`
- `heldItem` values: `110, 198, 203, ..., 303 ...` (numeric strings), while `item` holds slugs.
- `location` values: `8, 375, 438 ...`. None of them exist as `locations.json` keys (which are slugs like `viridian-forest`).
- Both are cast through `as unknown as ItemId/LocationId`, so the types claim something the data does not deliver.
- Items `black-augurite`, `peat-block`, `scroll-of-darkness` and `scroll-of-waters` are referenced but missing from items.json.
**Fix:** fetch `item { name }` and `location { name }` relations, as the query already does for `item`/`move`.

#### F-18 [INACCURATE] Declared types do not match the emitted data
- `EvolutionTriggerName` has `"gimmmighoul-coins"` (three m's, `src/types/evolution.ts:37`). The data emits `"gimmighoul-coins"`.
- `EvolutionChainId` is a `SlugId` string brand (`src/types/index.ts:10`), but `id` is a number in all 540 chains. The doc example (`id: 'charmander'`, mega forms in `allSpecies`) matches neither.
- `babyTriggerItem` is hardcoded `null` (l.110) and never fetched. The docs promise `'lax-incense'` for Snorlax.
- `Pokedex.region/generation/versionGroup` are non-optional, but `national`, `conquest-gallery` and `champions` have `null`.
- `ITEM_TAGS.PLATE = 'held-plate'`, but the builder emits `'plate'` (itemTags.ts:91), which `isItemTag()` rejects.
- Abilities emit `suppresses-weather` (from `scripts/build/abilities.ts:10`), while `ABILITY_TAGS` declares `suppress-weather`. `stat-copy` and `signature` (move) are never produced.
**Fix:** add a build-time validator that checks every emitted value against the exported unions and constant sets, and fail the build on a mismatch.

#### F-19 [INACCURATE] Weather-suppressing abilities get the `item-suppress` tag
`scripts/build/tags/abilityTags.ts:18`: `if (showdownAbility.suppressWeather) ability.tags.push('item-suppress')`
Cloud Nine → `["suppresses-weather","item-suppress"]`. The line also duplicates breakable/cant-suppress/suppressWeather, which `abilities.ts` already sets.
**Fix:** delete lines 16-18. `abilities.ts` already handles them.

#### F-20 [INACCURATE] Ability regex tags have obvious false positives and negatives
`src/types/tag.ts` ABILITY_PATTERNS
- `set-weather` misses Primordial Sea, Desolate Land, Delta Stream and Sand Spit. The text says "the weather becomes…" or "the effect of Sandstorm begins".
- `type-immunity` misses Levitate (the text says "Ground-type attacks") and includes Scrappy.
- `speed-control` includes Lightning Rod, Storm Drain, Steadfast and Beast Boost.
**Fix:** for a public library, use a hand-curated id→tags table (about 310 abilities) instead of regexes. Alternatively, mark the tags as heuristic in the docs.

#### F-21 [INACCURATE] Encounter slots counted twice; rates not summed; most methods collapse to "other"
`scripts/build/locations.ts:49-75`
- 315 encounters have repeated games, e.g. `goldeen super-rod games:["blue","blue","red","red"] rate:17`. The real rate is 34%.
- PokeAPI has about 60 encounter methods. Only 9 are mapped, and `headbutt-low/normal/high` etc. become `other` (302 rows already).
- Conditions other than time and swarm-yes are dropped silently (radio, season, story progress, `swarm-no`), and the encounters they distinguish get merged.
**Fix:** sum `rate` for identical keys within one game, dedupe `games`, and widen the method and condition maps, or pass raw names through.

#### F-22 [INACCURATE] 207 sprite slugs get no PokeAPI sprites because of a slug-map mismatch
`sprites.ts:42-46, 74` keys `spriteMap` by raw PokeAPI name and looks it up by the pkdex id. `POKEAPI_SLUG_MAP` in `supplement.ts` is not reused.
207 slugs have zero PokeAPI refs, e.g. `tauros-paldea-combat` (PokeAPI `...-combat-breed`), `pikachu-alola` (`pikachu-alola-cap`), and every `unown-*`.
**Fix:** move `POKEAPI_SLUG_MAP` into `scripts/utils/` and share it between supplement, sprites and locations.

#### F-23 [INACCURATE] Pokédex entry id built from the English display name
`pokedex.ts:51`: `slugify(pokemonspeciesnames[0].name)` → `flabébé`, which is not a pokemon.json key (`flabebe`). It is currently the only mismatch.
**Fix:** use `pokemonspecy.name` and map it through the shared slug map.

### FRAGILE

#### F-24 [FRAGILE] Sprite output varies between runs, and every rebuild rewrites about 140k lines
`sprites.ts:58-85, 234-237`
- Keys are inserted in Promise completion order (the file starts with `"ivysaur"`, not `"bulbasaur"`).
- A failed HEAD request (`imageUrlExists` catches everything and returns false) silently drops a URL.
- Total refs per rebuild commit: `1376691: 59577`, `73f2694: 59419`, `b4b75e0: 59596`, `94c25cf: 60137`. For example, `ampharos` lost 17 refs between two rebuilds. Each `chore: rebuild data` commit changes about 140k lines of sprites.json.

Every build sends about 1,469 × ~40 HEAD requests to play.pokemonshowdown.com.
**Fix:** sort keys before writing. Retry transient failures, and keep the previous URL when a check fails with a network error rather than a 404. Better: generate Showdown URLs deterministically from the slug and validate them in a separate, opt-in step.

#### F-25 [FRAGILE] Supplement steps cannot be re-run safely
`supplement.ts:227` `flavorTextEntries.push(...)` and `285` `learnset.moves[...].push(record)` append to whatever is on disk. `bun run build --phase 2` (or `--phase 4` for the learnset supplement) without the earlier phase duplicates flavor text and learn records. `buildEvolutionSupplement` has the same problem.
**Fix:** rebuild these fields from scratch: assign the field, and dedupe on a key.

#### F-26 [FRAGILE] Species-level supplement fields skip every form, leaving forms with defaults
`supplement.ts:197` (`!entry.baseForme`). `charizard-mega-x` → `category:"Pokemon", flavorText:0, evolutionChain:0`. `persian-alola.evolutionChain = 0` and `meowth-galar.evolutionChain = 0`, so `getEvolution('persian-alola')` cannot resolve through the pokemon record.
**Fix:** copy species-level fields from the base entry into each forme when they are not form-specific.

#### F-27 [FRAGILE] Location species slugs are not mapped, which will break once the Gen 1-2 filter is removed
`locations.ts:53` uses `slugify(rawEnc.pokemon.name)`. After F-01 is fixed, names such as `basculin-red-striped`, `wormadam-plant`, `darmanitan-standard` and `minior-red-meteor` will not match pokemon.json keys. Today all of them resolve only because of the Gen 1-2 filter.
**Fix:** use the shared slug map (F-22).

### ORGANIZATION

#### F-28 [ORGANIZATION] sprites.json is 11 MB, and the library imports it statically
`src/dex/index.ts:11` imports `../../data/sprites.json`. `package.json` ships `data/`. Size breakdown:
- 11.28 MB pretty-printed (writeDataFile uses `JSON.stringify(data, null, 2)`)
- 8.75 MB minified
- 7.62 MB without the redundant `slug` field (`SpriteRef.slug` repeats the map key in every ref)
- about half of what remains is F-06 duplicates

`SpriteRef.animated` is declared but never set (`showdown-animated` is a separate source instead). `'home'` appears in both `SHOWDOWN_SOURCES` and `POKEAPI_SOURCES` (`src/types/sprite.ts:24,29`), so two refs with `source:"home", variant:"default"` and different hosts exist for one slug (10,984 Showdown-hosted vs 2,700 PokeAPI-hosted `home` refs).
**Fix:** store `{source → {variant → url}}` per slug, or derive URLs from templates at runtime (Showdown and PokeAPI URLs are fully predictable from slug and id). Rename the Showdown source to `showdown-home`, drop `slug`, and lazy-load sprites.

#### F-29 [ORGANIZATION] Slug maps and suffix lists are duplicated or misplaced
- `POKEAPI_SLUG_MAP` and `DEFAULT_FORM_SUFFIXES` live in `supplement.ts`, but sprites, pokedex and locations need them too.
- `REGIONAL_SUFFIXES` in evolutions.ts:124, the region list in pokemonTags.ts:140 and the `REGIONAL_DEX_REGIONS` in pokedex.ts:82 all encode the same set.
- `REGIONAL_OVERRIDES`, `PARENT_DEXES` and `EXPANSION_DEXES` are build-time config inside `src/types/pokedex.ts`, so they ship in the public type package.
- The map has identity entries (`'pikachu-starter': 'pikachu-starter'`, `'eevee-starter': 'eevee-starter'`).
**Fix:** move them to `scripts/build/lib/slugs.ts`.

#### F-30 [ORGANIZATION] Dead code and debug leftovers
- `evolutions.ts:226-228` leaves a `console.log` for annihilape. Unused destructures at 170 and 224 (`gender, items, note`), and the `requiredForme`, `region`, `baseForme`, `minSteps` etc. from `parseCondition` are never populated.
- `supplement.ts:214-224` computes `eggGroups` and discards it (never assigned to `baseEntry`).
- `pokedex.ts:10` `allSpecies` is unused. `15-19` `const dex = raw; if (!dex)` is dead.
- `moveTags.ts:27` `if (!showdownMove)` comes after `.flags` has been read, and `Dex.moves.get` always returns an object (check `.exists`). `_getShowdownTags` is needlessly async.
- `pokemonTags.ts:41` `other-form` is put on the species that *has* other formes (210 base species, including `meganium`). The name suggests the opposite.
- `itemTags.ts` `CATEGORY_TAG_MAP` maps `countable → usable-in-field`, `training → vitamin`, `mulch/flutes → 'other'` (not a declared tag).

#### F-31 [ORGANIZATION] Move tag names hide Showdown semantics, and useful flags are dropped
`moveTags.ts:31-52` maps Showdown flags one to one, so the names keep Showdown's meanings. `protect` means "blocked by Protect": 662 moves have it, but Protect itself has `tags: []`. `mirror` means "copyable by Mirror Move", and `metronome` means "callable by Metronome". A user filtering `tags: 'protect'` will get the wrong set. Several flags are not mapped: `slicing` (26 moves, needed for Sharpness), `reflectable` (Magic Bounce), `snatch`, `nonsky`. There is no `pivot`, `priority`, `recoil` or `multi-hit` tag, and the declared `signature` tag is never produced.
**Fix:** rename to `blocked-by-protect`, `mirror-move-copyable` and so on, or document them. Add the missing flags.

#### F-32 [ORGANIZATION] Tests barely cover these outputs
`tests/cases/evolutions.ts` only checks the Bulbasaur chain plus "minCount 400". Nothing would catch F-02 through F-06 or F-10 through F-14.
**Fix:** add golden assertions for the edge cases listed above (Eevee, Tyrogue, Meowth, Goomy, Basculin, Pyroar; Latias not pseudo; Meganium not mega; locations include SV or flag them absent; sprite variant URL ≠ default URL).

### NIT

- `pokedex.ts:73` names regional entries via `deSlugify` → `"Meowth Galar"`, `"Darmanitan Galar Zen"`. The battle-only Zen form is listed as a dex entry.
- Synthetic `regional-*` dexes are marked `isMainSeries: true` and use made-up entry numbers 1..n.
- `crown-tundra` has `versionGroup: the-crown-tundra` while `isle-of-armor` has `sword-shield` (an upstream PokeAPI inconsistency, passed through unchanged).
- `_isBaby` and `_isPseudoLegendary` run `Object.values(chains).find(...)` per species (O(n·m)). Build a species→chain map once.
- `legendary` merges Restricted and Sub-Legendary, so consumers cannot tell Mewtwo from Articuno.
- `set-hazard` regex `/(Toxic Spikes | Spikes) are set/` has stray spaces and matches only Toxic Debris.

---

## Suspicions (not fully verified)

- **S-1 Blueberry overrides:** `REGIONAL_OVERRIDES.blueberry` removes Kantonian Sandshrew, Vulpix, Geodude and Slowpoke. I believe the Blueberry dex includes both forms of several of these (for example Kantonian and Alolan Sandshrew in different biomes). I did not check this against Serebii or Bulbapedia.
- **S-2 Galar Slowpoke line:** the Galar dex override assumes only the Galarian Slowpoke line is in the base Galar dex. The Kantonian Slowpoke line availability in SwSh base and IoA needs checking.
- **S-3 GraphQL columns:** PokeAPI REST exposes `required_pokemon_form`/`evolved_pokemon_form`/`version_group` on evolution details (verified with curl). I did not confirm the matching Hasura column names in the GraphQL endpoint the build uses.
- **S-4 Bulbapedia rate limits:** `buildEvolutionSupplement` makes 540 sequential Bulbapedia requests per build. Rate limiting or HTML layout changes would quietly drop supplement data, because failures are only logged.
- **S-5 Showdown hotlinking:** the library ships about 30k direct play.pokemonshowdown.com URLs. Showdown has asked third parties not to hotlink sprites in the past. Check the policy before a public release.
- **S-6 `_isStarter` crash path:** `pokemonTags.ts:61-64` dereferences `species.baseForme` before the `!species` guard. It does not crash today because every pokemon.json key exists in Dex, but any PokeAPI-only form would throw.
