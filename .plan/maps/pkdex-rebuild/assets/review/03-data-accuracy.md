# 03 — Data accuracy audit (`data/*.json`)

Reviewer scope: the shipped JSON as a consumer sees it, with `src/types/*.ts` as the contract. Review only; no repo files were changed.
Tools: `jq 1.x`, `bun`, and the repo's own `@pkmn/dex` (from `node_modules`) for cross-checks. Helper scripts used for the longer checks are in `/tmp/pkaudit/` (`refs.ts`, `evo.ts`, `garbage.ts`). The key parts are quoted inline below.

Date of audit: 2026-12-01. Data snapshot: working tree at `aa59c47`.

---

## Coverage table

| File | Top-level shape | Count | Notes |
|---|---|---|---|
| pokemon.json | object keyed by slug | **1469** | 1025 base species (nums 1–1025, no gaps or dupes) + 444 formes. Tags: mega 100 (49 of them Legends Z-A / Mega Dimension "Future"), gmax 34, totem 12, cosmetic 89, regional 60, battle-only 126 |
| moves.json | object keyed by slug | **892** | 838 regular + 35 Z-moves + 19 Max moves. No G-Max moves, no LGPE moves, and 6 Gen-9 "Unobtainable" moves are missing (Cut, V-create, …) |
| abilities.json | object keyed by slug | **310** | Matches @pkmn/dex Gen 9 standard + Past. The 6 Z-A "Future" abilities are excluded |
| items.json | object keyed by slug | **532** | Showdown battle items only. No medicine, key items, TMs/HMs, or evolution-only items like Peat Block or Linking Cord |
| item-sprites.json | object keyed by item slug | 437 | 95 items have no sprite (mostly TRs) |
| evolutions.json | object keyed by **numeric** chain id | 540 chains | 199 single-species chains |
| learnsets.json | object keyed by species slug | 1150 species | 90,275 species×move keys, 1,188 distinct move keys, 405,369 records. 319 pokemon have no learnset (megas, gmax, cosmetic, Future) |
| locations.json | object keyed by slug | **95** | Kanto 50 + Johto 45 only. Games red/blue/yellow/gold/silver/crystal only. 163 areas, 5,843 encounters |
| natures.json | object | 25 | All correct |
| types.json | object | **18** | No Stellar |
| games.json | **array** | 53 | Includes Legends Z-A, Mega Dimension, Champions. `releaseDate` is never set |
| pokedexes.json | object | 39 | Includes Kitakami, Blueberry, Hisui, Lumiose, Hyperspace, Champions, plus 4 synthetic `regional-*` dexes |
| sprites.json | object keyed by pokemon slug | 1469 (60,137 refs) | Every pokemon has ≥2 refs. ~50% of refs are mislabelled (see B4) |

Gen 9 DLC coverage: Teal Mask and Indigo Disk species (Ogerpon forms, Terapagos forms, Archaludon, Hydrapple, Gouging Fire, Raging Bolt, Iron Boulder/Crown, Pecharunt, Loyal Three), moves (Matcha Gotcha, Blood Moon, Tera Starstorm, Upper Hand, Thunderclap, …), abilities, and the Kitakami and Blueberry dexes are all **present**. Legends Arceus Hisuian forms, moves and the Hisui dex are **present**. CAP species: **none leaked**. Nonstandard entries that did leak in, with no flag on the record: 49 `Future` megas, 2 `LGPE` starters (`pikachu-starter`, `eevee-starter`), 1 `Custom` (`xerneas-neutral`), 12 totems (these are tagged `totem`).

**Good news, verified:** every pokemon backed by a standard or Past @pkmn/dex entry (1,361 records) matches @pkmn/dex exactly on base stats, types and abilities. The only mismatches are the 49 Future megas and the 2 LGPE starters (B2). The type chart matches the Gen 6+ chart exactly. All 25 natures are correct.

---

## Findings, verified (sorted by severity)

### BROKEN

#### B1. learnsets.json: every move has two keys, and the PokeAPI half stops at Drowzee (#96) after exactly 100,000 rows
- **File:** learnsets.json (built by `scripts/build/learnsets.ts`, then `buildLearnsetSupplement` in `scripts/build/supplement.ts`; the query is `LEARNSET_SUPPLEMENT_QUERY` in `scripts/utils/pokeapi.ts`)
- **Evidence:**
  ```
  bun -e '... for each record: fields[Object.keys(r).sort().join()]++ ...'
  { "games,generation,method": 239215,
    "games,generation,level,method,versionGroup": 100000,   <-- exactly 100,000
    "games,generation,level,method": 66154 }

  species with any versionGroup record: 96; last = "drowzee#96"
  drowzee version groups present: red-blue … black-2-white-2 (no x-y onward: truncated mid-species)

  distinct learnset move keys 1188 | direct match in moves.json 593 | match only after stripping '-' 587 | no match 8
  hyphenated keys 361, and every one of them also exists in plain form for the same species
  bulbasaur.moves.vinewhip   -> [{level-up gen9 lvl3, games:[]}, …]      (from @pkmn, no games)
  bulbasaur.moves["vine-whip"] -> [{level-up gen1 red-blue lvl13, …}]     (from PokeAPI, has games)
  ```
- **Why it matters:**
  - The main learnset keys are Showdown IDs (`vinewhip`), but `moves.json` keys are slugs (`vine-whip`). **47,816 species×move pairs point to no record in moves.json.** A consumer joining `learnsets → moves` gets `undefined` for about half the moves.
  - For the 96 species that got PokeAPI data, the same move is split across two keys with different detail levels.
  - Per-game data exists for #1–96 only, and Drowzee's is cut off partway. The unpaged GraphQL query hits PokeAPI's Hasura row cap (exactly 100,000 is the tell).
- **Fix:** slugify the learnsets keys the same way `moves.ts` does (`slugify(Dex.moves.get(id).name)`, not `slugify(id)`), then merge the PokeAPI records into that one key. Page the PokeAPI query (`limit`/`offset` or a `where: {pokemon_id: …}` per batch) and assert the row count is not a round number.

#### B2. All 49 Legends Z-A / Mega Dimension megas have the base species' stats, types and abilities
- **File:** pokemon.json (the FormeIndex fallback in `scripts/build/pokemon.ts` around L105–130: "fallback to base stats")
- **Evidence:**
  ```
  gen9 megas 49 | BST delta vs base == 0: 49   (every Mega adds +100 BST)
  clefable-mega   data: Fairy, 95/70/73/95/90/60, [cute-charm, magic-guard, unaware]
                  @pkmn/dex: Fairy/Flying, 95/80/93/135/110/70, Magic Bounce
  dragonite-mega  data: 91/134/95/100/100/80, [inner-focus, multiscale]
                  @pkmn/dex: 91/124/115/145/125/100, Multiscale
  garchomp-mega-z data: Dragon/Ground, 108/130/95/80/85/102, [sand-veil, rough-skin]
                  @pkmn/dex: Dragon, 108/130/85/141/85/151, Sand Force
  pikachu-starter / eevee-starter (LGPE): stats are base Pikachu/Eevee's, not the Partner stats
  ```
- **Canonical:** a Mega Evolution always adds 100 to base stat total and has exactly one ability.
- **Why it matters:** these records look authoritative but are wrong on every battle field. They also carry `growthRate: "Erattic"`, `catchRate: 0`, `baseExp: 0` and have no learnset.
- **Fix:** either drop `Future`/`LGPE` formes consistently (moves and abilities already drop them, so `piercing-drill`, `dragonize`, `mega-sol` and the new megastones such as `clefablite` don't exist), or include them from `Dex.species.get(formeName)` data and tag them `future`/`nonstandard`. Never copy base stats onto a non-cosmetic forme.

#### B3. All 444 alt formes carry build placeholders as if they were real values
- **File:** pokemon.json (placeholders at `scripts/build/pokemon.ts` L115–130 and L146–154; `supplement.ts` only fills base species)
- **Evidence:**
  ```
  category "Pokemon" ×444 | catchRate 0 ×444 | hatchSteps 0 ×444 | flavorTextEntries [] ×444
  baseExp 0 ×185 (all formes) | evolutionChain 0 ×341 formes (no chain "0" exists)
  growthRate "Erattic" (typo, not in GrowthRate union) ×104
  formes whose growthRate != their base species: 403  e.g. raichu-alola Erratic vs raichu Medium Fast,
      venusaur-mega Erratic vs Medium Slow, rattata-alola Erratic vs Medium Fast
  evYield {} on ALL 1469 records
  ```
- **Canonical:** Alolan Raichu is "Mouse Pokémon", catch rate 75, Medium Fast growth, 3 Speed EVs. Forme growth rate always equals the base species'. Every Pokémon yields ≥1 EV.
- **Why it matters:** `0`, `"Pokemon"` and `{}` are valid-looking values, so consumers can't tell them from real data. Sorting by catch rate or filtering by growth rate silently returns garbage. `evYield` is empty on every record, so the field is effectively unimplemented.
- **Fix:** inherit species-level fields (category, catchRate, growthRate, eggGroups, hatchSteps, baseFriendship, evolutionChain) from the base species for formes. Make the fields optional, or omit them, when the source has no value. Fill `evYield` from PokeAPI `pokemon_stats.effort`.

#### B4. sprites.json: about half of all sprite refs are mislabelled variants pointing at the wrong image
- **File:** sprites.json (`scripts/build/sprites.ts`)
- **Evidence:**
  ```
  jq '.ivysaur[] | select(.source=="showdown" or .source=="gen1")'
  showdown back            https://play.pokemonshowdown.com/sprites/dex/ivysaur.png   (front sprite)
  showdown back-shiny      .../sprites/dex/ivysaur.png                                (front, not shiny)
  showdown female-shiny    .../sprites/dex/ivysaur.png
  gen1 shiny               .../sprites/gen1/ivysaur.png    (Gen 1 had no shinies)
  gen1 female              .../sprites/gen1/ivysaur.png    (Gen 1 had no gender)

  refs whose URL duplicates another ref of the same mon: 29,974 of 60,137
  ```
  Every Showdown source emits all 8 variants for every mon (e.g. `showdown/female` ×1277, `gen1/female` ×150), regardless of whether the variant exists. Spot-checked URLs do return HTTP 200, but they are the wrong picture.
- **Why it matters:** `getSprite(id, {variant:'back'})` returns a front sprite, and shiny returns non-shiny. The bugs are silent and visual.
- **Fix:** emit a variant only when a distinct URL exists (Showdown has `dex-shiny`, `gen5-back`, `ani-back`, `ani-shiny`, …). Emit female only for species with `hasGenderDifferences`. Never emit gen1 shiny or female. The two `home` sources (Showdown `home-centered` and PokeAPI `other/home`) collide on `source+variant`, so rename one.

#### B5. evolutions.json: ID fields hold display names, numeric IDs and free text; key conditions are missing
- **File:** evolutions.json (`scripts/build/evolutions.ts`)
- **Evidence (refs.ts):**
  ```
  evo.location -> locations     27 dangling: "night", "10", "379", "629", …,
                                 "least 294 HP from recoil damage (male) without fainting"
  evo.heldItem -> items         20 dangling: "198","210","298","580" (PokeAPI numeric ids)
  evo.item -> items             11 dangling: "Ice Stone","Fire Stone","Galarica Cuff","peat-block","black-augurite","scroll-of-darkness"
  evo.knownMove                  "Mimic" (display name) next to "mimic"
  evo.knownMoveType              "fairy" (lowercase; PokemonType is "Fairy")
  evo.gender                     "male"/"female" in addition to "M"/"F"
  evo.requiredForme              "flab-b" (slugify mangled Flabébé)
  evo.species / allSpecies       10 dangling: unfezant-male/-female, basculegion-male/-female, pyroar-*, meowstic-*, oinkologne-*
  trigger "gimmighoul-coins"     but the contract union says "gimmmighoul-coins" (typo in src/types/evolution.ts:37)
  ```
  Missing conditions (`bun /tmp/pkaudit/evo.ts …`):
  ```
  eevee->espeon   [{level-up, minHappiness:160}]   eevee->umbreon [{level-up, minHappiness:160}]   <- identical, no timeOfDay
  wurmple->silcoon [{level-up, minLevel:7}]        wurmple->cascoon [{level-up, minLevel:7}]       <- identical
  mantyke->mantine [{level-up}]                    (needs partySpecies remoraid)
  karrablast->escavalier [{trade}]                 (needs tradeSpecies shelmet)
  pancham->pangoro [{level-up, minLevel:32}]       (needs a Dark type in party)
  primeape->annihilape [{use-move}]                (no usedMove rage-fist / minMoveCount 20)
  basculin->basculegion [{recoil-damage}]          (no minDamageTaken 294; the text went into `location`)
  farfetchd->sirfetchd                             (no requiredForme farfetchd-galar)
  feebas->milotic trade heldItem "580"             (prism-scale)
  timeOfDay appears exactly once in the whole file; partySpecies, partyType, tradeSpecies, needsMultiplayer never appear
  babyTriggerItem is null on all 540 chains (canonical: 9 incense babies, e.g. Munchlax/Full Incense, Azurill/Sea Incense)
  ```
- **Canonical:** Espeon evolves at high friendship by day, Umbreon at night. Mantyke needs a Remoraid in the party. Karrablast must be traded for a Shelmet. Pancham needs a Dark-type in the party. Annihilape needs Rage Fist used 20 times.
- **Fix:** map PokeAPI numeric location and item IDs to slugs. Map `time_of_day`, `party_species`, `party_type`, `trade_species`, `needs_multiplayer`, `baby_trigger_item`. Normalize gender to `M`/`F` and types to TitleCase. Validate every ID field against its target file at build time.

#### B6. 623 `maxMove.id` values point at moves that don't exist
- **File:** moves.json (`scripts/build/moves.ts`: `slugify(\`max-${move.name}\`) // best approximation`)
- **Evidence:** `moves.maxMove.id->moves 623 dangling: absorb:max-absorb, thunderbolt:max-thunderbolt, 10-000-000-volt-thunderbolt:max-10-000-000-volt-thunderbolt …` Z-moves also get a `maxMove` with `basePower: 1`.
- **Canonical:** Thunderbolt becomes **Max Lightning**, Absorb becomes Max Overgrowth, and status moves become Max Guard. Z-moves have no Max Move.
- **Fix:** derive the ID from the move type (Electric → `max-lightning`, …), use `max-guard` for Status, and omit `maxMove` on Z-moves and Max moves.

#### B7. `pokemon.evolutionChain` is a number but the contract says a string slug
- **File:** pokemon.json, evolutions.json
- **Evidence:** `typeof evolutionChain: number ×1365, undefined ×104`. The evolutions keys are `"1".."549"` with numeric `id`, and 341 formes have `evolutionChain: 0` (dangling). The `EvolutionChain` JSDoc example says `id: 'charmander'`. `arceus-ice`, `silvally-ice` and `calyrex-ice` reference chains that don't list them.
- **Fix:** pick one representation (a string slug such as `"charmander"` matches the docs). Have formes inherit their base's chain.

### INACCURATE

#### I1. `sliggoo-hisui` is placed as an evolution of Sliggoo; `goodra-hisui` and the Lycanroc formes are absent from the chains
- **Evidence:** `362 {"from":"sliggoo","to":"sliggoo-hisui","d":[{"t":"other","desc":"Level 40 in Hisui"}]}` and chain 362 `allSpecies: ["goomy","sliggoo","goodra","sliggoo-hisui"]`. Chain 383 is `["rockruff","lycanroc"]` with three identical `minLevel:25` details. Goomy→Sliggoo and Sliggoo→Goodra each have a duplicated identical detail.
- **Canonical:** Goomy evolves into Hisuian Sliggoo at Lv 40 in Hisui, which evolves into Hisuian Goodra. Rockruff evolves into Midday (day), Midnight (night) or Dusk (Own Tempo Rockruff, 5–6 pm) Lycanroc.

#### I2. Mega stones are categorized `evolution`; evolution stones are `hold`
- **File:** items.json (`scripts/build/items.ts` / `lib/itemMap.ts`)
- **Evidence:** `category=="evolution"` → gengarite, gardevoirite, … (47, all mega stones). `category=="hold"` with "Evolves" in the effect → fire-stone, thunder-stone, metal-coat, prism-scale, sweet-apple, galarica-cuff, masterpiece-teacup … (45). The categories `medicine`, `tm-hm`, `key`, `treasure` and `ingredient` are never used.

#### I3. Species tags: `pseudo-legendary` is badly over-assigned and `paradox` is under-assigned
- **File:** pokemon.json (`scripts/build/tags/pokemonTags.ts`)
- **Evidence:**
  ```
  pseudo-legendary: … latias, latios, jirachi, deoxys, heatran, phione, manaphy, darkrai, victini, landorus,
    meloetta, genesect, zygarde, diancie, hoopa, volcanion, necrozma, magearna, marshadow, zeraora, meltan,
    melmetal, zarude, pecharunt  (51 total)  — and goomy/sliggoo/goodra are MISSING
  paradox (16): missing gouging-fire, raging-bolt, iron-boulder, iron-crown (all have category "Paradox Pokémon")
  ```
- **Canonical:** the pseudo-legendaries are the 3-stage, 600-BST, Slow-growth lines: Dratini, Larvitar, Bagon, Beldum, Gible, Deino, **Goomy**, Jangmo-o, Dreepy, Frigibax. Gouging Fire, Raging Bolt, Iron Boulder and Iron Crown are Paradox Pokémon (Indigo Disk).

#### I4. `growthRate` is wrong for Arceus, Silvally and Calyrex
- **Evidence:** `base Erratic … arceus, silvally, … calyrex`. These three also have `flavorTextEntries: []`. The likely cause is a PokeAPI name mismatch (`arceus` vs `arceus-normal`, etc.) followed by a default.
- **Canonical:** Arceus, Silvally and Calyrex are all in the Slow experience group.

#### I5. `gmax` formes are typed `other` in FormeIndex; Shaymin-Sky and Pikachu-Original are typed `origin`
- **Evidence:** `gmax typed other: venusaur-gmax, charizard-gmax, … (24 of 34)`. `origin typed: pikachu-original, shaymin-sky, tornadus-therian, …`. Cap Pikachus are `type: "other", hasBattleDifferences: true`.
- **Why:** `getFormes({type:'gmax'})`-style filters miss most G-Max formes.

#### I6. Location area names say "Road N"
- **Evidence:** `kanto-route-1 → name "Route 1", areas ["Road 1"]`, `johto-route-29 → ["Road 29"]`, `"Road 2 (south, towards Viridian City)"`.
- **Canonical:** the in-game name is "Route N". This is probably a PokeAPI `locationareanames` row in the wrong language, or a translated fallback.

#### I7. 26 encounters have `maxLevel: 100` placeholders
- **Evidence:** `blackthorn-city:dodrio:30-100, cerulean-city:jynx:23-100, cinnabar-island:electrode:3-100, …` These are trades and gifts (method `other`).

### INCOMPLETE

#### N1. moves.json drops Gen-9-"Unobtainable" moves that learnsets still reference
- **Evidence:** `cut, v-create, burn-up, corrosive-gas, hold-back, hold-hands` are absent. `Dex.moves.get('cut').isNonstandard === 'Unobtainable'`. The filter in `moves.ts` L56 keeps only `Past`. Learnsets reference all of them (`corrosive-gas` on Vileplume/Gengar…, `burn-up` on Arcanine). G-Max moves are dropped too, but the 34 `-gmax` formes are kept.
- **Fix:** keep `Unobtainable` (and arguably G-Max) moves with a `nonstandard` marker.

#### N2. No per-generation modelling anywhere, and it isn't stated
- **Evidence:** Clefable `types: ["Fairy"]` (it was Normal in Gens 1–5). Butterfree SpA 90 (80 before Gen 6). Thunderbolt power 90 (95 in Gens 1–5). Charm is Fairy (Normal before Gen 6). types.json has no pre-Gen-6 chart (Steel resisted Ghost/Dark) and `generation: 0` on all 18 types (the contract says a `Generation` of 1–9; Dark/Steel are Gen 2, Fairy Gen 6).
- **Why:** everything is a Gen 9 snapshot from `@pkmn/dex` defaults. That is fine if documented, but `LearnRecord.generation` invites per-gen use, and the base data then contradicts older-gen learnsets.
- **Fix:** document "values are current-gen (SV)", or build `Dex.forGen(n)` deltas (`past: [{gen, power, …}]`).

#### N3. No nonstandard/availability flag on moves, items or species
- **Evidence:** Pursuit, Hidden Power and Return are in moves.json with no marker that they're absent from SV. `prz-cure-berry` (Gen 2 only) has nothing distinguishing it. The 49 Future megas, LGPE starters and `xerneas-neutral` (Custom) are unflagged.
- **Note:** learnsets do respect Dexit. Pursuit has no gen-9 records (`absol.pursuit → 7,6,5,4`). Only 6 gen-9 records exist for SV-nonstandard moves, all from Z-A (`train`) or Floette-Eternal. Garchomp learns Earthquake in Gen 9 via TM (`{"method":"tm","generation":9}`) ✓.

#### N4. Learnset records: `games` is empty for 305,369 of 405,369 records; no `machineNumber`; methods outside the contract
- **Evidence:** methods `tm` 165,559 and `machine` 60,071 are two vocabularies for the same thing. `xd-purification` (92) and `stadium-surfing-pikachu` (4) are not in `LearnMethod`. `level: 0` appears on egg/machine/tutor/train records (74k). `machineNumber` is never set. `generation: 9` mixes SV and Legends Z-A (`train` records). 942 exact duplicate records exist (e.g. `bulbasaur.vine-whip` sun-moon level 7 and level 9).

#### N5. Locations cover Gen 1–2 games only
- **Evidence:** regions `{Johto:45, Kanto:50}`. games `red, blue, yellow, gold, silver, crystal`. `LOCATION_QUERY` filters `version.name _in [red…crystal]`. Evolution `location` therefore can't reference Mt. Coronet etc.

#### N6. items.json has battle items only
- **Evidence:** `potion, rare-candy, ability-patch, tera-orb, exp-share, peat-block, black-augurite, linking-cord, scroll-of-darkness, leaders-crest, gimmighoul-coin, tm01, hm01, z-ring, clefablite, dragoninite` are all absent. Several are referenced by evolutions.

#### N7. types.json has no Stellar type
- **Evidence:** 18 types. `PokemonType` includes `'Stellar'`, and `@pkmn/dex` has `stellar`. There are no offensive matchups (only defensive lists), so consumers must invert.

#### N8. games.json and pokedexes.json have contract gaps
- **games:** `releaseDate` is never set. `regions` is lowercase (`"kanto"`), but the `Region` type is `'Kanto'`. Colosseum, XD, Legends Z-A, Mega Dimension and Champions have `regions: []`. Teal Mask (Kitakami) and Indigo Disk (Unova/Blueberry) are tagged `paldea`.
- **pokedexes:** `national` and `conquest-gallery` lack `region`/`generation`/`versionGroup`. `regional-alola` lacks `generation`/`versionGroup`/`games`. Kitakami and Blueberry use `versionGroup: scarlet-violet` and games `scarlet|violet`, while Crown Tundra uses `the-crown-tundra`. Isle of Armor uses `sword-shield`. That is inconsistent.
- **pokedexes:** `flabébé` with an accent is used as an entry ID in 8 dexes (dangling; the pokemon key is `flabebe`). The Galar and Crown Tundra dexes list battle-only `darmanitan-galar-zen` as a dex entry sharing #368/#104.

### ORGANIZATION

- **O1. Ability IDs contain parentheses:** `as-one-(glastrier)`, `as-one-(spectrier)`, `embody-aspect-(teal|wellspring|hearthflame|cornerstone)`. Every other slug is `[a-z0-9-]`. These need URL-encoding and break the slug convention.
- **O2. `baseForme` uses Showdown IDs in 2 places:** `mr-mime-galar.baseForme = "mrmime"`, `kommo-o-totem.baseForme = "kommoo"` (dangling). `toxtricity-low-key-gmax` and `urshifu-rapid-strike-gmax` exist as records but aren't listed in any base `formes` index.
- **O3. `genderRatio` is a fraction, not a percentage:** `{"M":0.875,"F":0.125}`, but the JSDoc says `{ M: 87.5, F: 12.5 }` ("percentages that sum to 100").
- **O4. Egg group strings outside the `EggGroup` union:** `"Field"` (253+) and `"Grass"`, while the union has `'Ground'` and `'Plant'`. The data matches the canonical names; the type is wrong.
- **O5. Region casing differs by file:** FormeIndex `region: "alola"` and games `regions: ["kanto"]` are lowercase. pokedexes and locations use `"Alola"`/`"Kanto"`, as the type does.
- **O6. Absent optional slots serialize as `null`:** `abilities` are always 4-tuples padded with `null` (`[1,null,"H",null]` ×409). The type is `[AbilitySlot, AbilitySlot?, …]`, which allows `undefined` but not `null`.
- **O7. `requiredForme` is set on 468 details to the pre-evolution's own species** (`ivysaur.requiredForme = "bulbasaur"`). It's redundant and hides the cases where it matters (regional formes). `trigger.description` is `""` on 546 of 582 details.
- **O8. Encounters are per raw PokeAPI slot, not aggregated:** Route 1 (Red) lists Pidgey 6× at different single levels and rates, with no aggregation by species/method/condition. `EncounterMethod 'static'` is never used; legendaries come through as `other`.
- **O9. Inconsistent naming:** dex entry names like `"Rattata Alola"` vs pokemon name `"Rattata-Alola"`. games.json is an array while every other file is a keyed object.
- **O10. Raw flavor text control characters:** 14,255 strings contain `\n` or `\f` from the cartridge text (`"A strange seed was\nplanted on its\nback at birth.\fThe plant sprouts…"`), plus 6 with double spaces and 3 with trailing spaces. Moves `power-trip`/`stored-power` have the shortEffect `" + 20 power…"` with a leading space. No HTML entities, wiki markup, `undefined` or `NaN` were found in any file (`/tmp/pkaudit/garbage.ts`).

### NIT

- `heightm` is missing on 55 cosmetic formes (Unown letters, Furfrou trims, …), while `weightkg` is present on all.
- `baseFriendship` mixes eras: 70 for old species (Bulbasaur, Snorlax) and 50 for Gen 8+ species. SV uses 50 for nearly everything.
- Max moves are listed as `category: "Physical", power: 10, pp: 10` (Showdown placeholders). Real Max Move category, power and PP derive from the base move.
- Showdown effect text writes "Pokemon" without the accent. PokeAPI flavor text uses "POKéMON".
- 12 Gen-2 berries share `num` with their Gen-3 counterparts (`prz-cure-berry`/`cheri-berry` = 149). This is Showdown's convention, but `num` is not unique.

---

## Size analysis: learnsets.json (55.9 MB)

```
on-disk 55,852,561 B   (2,752,684 lines, 2-space pretty-printed)
minified 26,033,082 B   -> whitespace alone is 53.4% of the file
repeated field names ("method":,"generation":,"games":,"versionGroup":,"level":) = 14.99 MB = 57.6% of the minified bytes
"games": [] on 305,369 / 405,369 records
gzip(on-disk) 1.50 MB   gzip(minified) 0.97 MB
drop empty games, level:0 on non-level-up records, and the redundant speciesId:   21.9 MB  (gz 0.89 MB)
Showdown-style string encoding, one key per move, deduped
  e.g. "vinewhip": ["9L3","8L3","7L9","red-blueL13",…]:                           4.58 MB  (gz 0.44 MB)
```

Structure:

```
{ species: { speciesId, moves: { moveKey: [ {method, generation, games[], versionGroup?, level?} ] } } }
```

The waste comes from four places:
1. Pretty-printing.
2. Verbose object records repeated 405k times.
3. Empty `games` arrays.
4. Two keys per move for the 96 PokeAPI species.

**Warning:** the file is currently only "small" because the PokeAPI supplement is truncated at 100k rows (B1). About 1,040 PokeAPI rows per species × ~1,150 species would mean ~1.2M more records. In the current format that would push the file to roughly **150–250 MB pretty-printed**.

Recommendation:
- Minify all shipped JSON. That halves every file: pokemon.json 4.3 MB and sprites.json 11.3 MB benefit too.
- Encode learn sources as compact strings (`"9L3"`, `"sv:M"`) or as a columnar table (moveIndex, methodCode, vgCode, level) with lookup tables. That gives a ~10–12× reduction before gzip.
- Split learnsets per generation or per species (`learnsets/<species>.json`) so consumers don't load 55 MB to look up one mon.
- sprites.json is similar. URLs are 4.1 MB of the 8.7 MB minified, and about half the refs are bogus duplicates (B4). Store a URL template per source plus a slug and a variant bitmask instead.

---

## Uncertain findings (my recollection of canonical data may be off)

- **Terapagos `genderRatio {M:0.5,F:0.5}`.** I believe Terapagos is unusual in having a 50/50 ratio rather than being genderless, so this is probably correct. Not counted as a finding.
- **Hatch steps formula.** Values like 5355 = 255×(20+1) follow PokeAPI's `hatch_counter` convention. Bulbapedia lists Bulbasaur at 20 cycles ≈ 5,140 steps (Gen 8+, 257/cycle) or 5,120 (Gen 2–7). The field may be off by one cycle depending on the generation intended. It needs a documented formula.
- **Loyal Three tagged `legendary`.** Showdown/Bulbapedia classification of Okidogi, Munkidori and Fezandipiti varies (often "sub-legendary" or not legendary). Worth a deliberate decision.
- **Bulbasaur `vine-whip` has both sun-moon L7 and L9 records.** These come from PokeAPI. Bulbapedia's Gen 7 learnset says L9. The L7 row may be a PokeAPI artifact, and it is one of the 942 duplicates.
- **Dipplin growth rate.** Hydrapple and Applin are `Erratic` and Dipplin was not listed as Erratic. I believe the whole Applin family is Erratic, but I didn't confirm Dipplin's value.
- **Kanto Route 1 (Red) rates** sum to Pidgey 50% / Rattata 50%. Bulbapedia's RB table, as I remember it, gives Pidgey 55% / Rattata 45%. This may come from how PokeAPI slot rows are split.

---

## Suggested build-time guards (cheap, would have caught most of this)

1. A referential-integrity pass (like `/tmp/pkaudit/refs.ts`) that fails the build on any dangling ID.
2. Schema validation of each file against `src/types` (e.g. generate Zod/TypeBox schemas from them). That would catch `Erattic`, `Field`, `male`, numeric `evolutionChain`, `null` slots, fractions and lowercase regions.
3. Sentinel checks: fail on `catchRate === 0`, `category === "Pokemon"`, empty `evYield`, a `-mega` forme whose BST equals its base, or a query result count equal to a round number.
4. Sprite check: fail when one mon has two variant labels that share a URL.
