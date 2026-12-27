# Research: per-generation data from @pkmn and PokeAPI

Date: 2026-12-02. Versions: `@pkmn/dex`, `@pkmn/data` 0.10.11 (installed). `@pkmn/mods` and `@pkmn/sim` 0.11.0 were read from npm tarballs in temp dirs (not installed in the repo, not executed).
Evidence is from `bun -e` runs at repo root unless noted. "std" means `isNonstandard` is null.

## 1. @pkmn

### 1.1 Entity counts per generation

`new Generations(Dex).get(g)` (filtered to what exists in that gen):

| gen | species(+formes) | moves | abilities | items | types | natures |
|---|---|---|---|---|---|---|
| 1 | 151 | 165 | 0 | 9 | 15 | 0 |
| 2 | 251 | 267 | 0 | 62 | 18* | 0 |
| 3 | 392 | 370 | 76 | 106 | 18* | 25 |
| 4 | 526 | 483 | 123 | 210 | 18* | 25 |
| 5 | 694 | 575 | 164 | 239 | 17 | 25 |
| 6 | 834 | 634 | 191 | 284 | 18 | 25 |
| 7 | 984 | 725 | 233 | 339 | 18 | 25 |
| 8 | 771 | 665 | 267 | 354 | 18 | 25 |
| 9 | 876 | 685 | 310 | 249 | 19 | 25 |

*Type counts for gens 2-4 include the `???` type; check before using as the real chart. Gen 8/9 counts are lower than 7 because of Dexit: absent entities are dropped, not given "last values".

`Dex.forGen(g).species.get()` returns every entity ever (1517 species rows) with `isNonstandard` = `Future` / `Past` / `Unobtainable` / `CAP` / `Custom` / `LGPE` / `Gigantamax`. It is not filtered. `@pkmn/data` filters.

The nine Gen-1 items are only balls and evolution stones: Leaf/Thunder/Fire/Moon/Water Stone, Poke/Great/Ultra/Master Ball.

### 1.2 Species fields: what actually changes

Entities present on both sides of each boundary (1>2 ... 8>9), count of changed values:

| field | changes per boundary | note |
|---|---|---|
| baseStats | 111,0,0,0,29,26,2,5 | 1>2 is the Special split |
| types | 2,0,0,5,22,0,0,0 | 5>6 is Fairy; 4>5 is formes |
| abilities | -,0,0,442,23,17,17,7 | 4>5 is Hidden Abilities |
| eggGroups | only 8>9 (12) | no earlier egg group history |
| evos | only 8>9 (1) | |
| evoType / evoCondition | 4>5 (1), 7>8 (5-7) | very sparse |
| weightkg, genderRatio, gender, prevo, evoLevel, evoItem, num | never | latest value copied into every gen |
| tier | changes everywhere | Smogon data, not game data |

Examples (verified):
- Pikachu: G1 def 30 / spa=spd 50; G2-5 def 30, spd 40; G6+ def 40, spd 50.
- Clefairy: Normal G1-5, Fairy G6+. Magnemite: Electric G1, Electric/Steel G2+. Marill: Water G2-5, Water/Fairy G6+.
- Gengar: abilities `Levitate` through G6, `Cursed Body` G7+. SpD 130 in G1 (Special), 75 after.
- Butterfree SpA 80 -> 90 at G6.
- Zapdos hidden ability: Lightning Rod (G5), Static (G6).
- Milotic evoType: `levelExtra` (Beauty) G3-4, `trade` G5+. Leafeon: "near a Moss Rock" G4, `useItem Leaf Stone` G9.

### 1.3 Traps: inherited ghost values (verified)

`Dex.forGen(1|2)` carries later-gen values for fields that did not exist:
- all 151 Gen-1 species report abilities (e.g. Pikachu `Static`), egg groups (151), some `gender` (25). `@pkmn/data` blanks abilities to `{"0":""}` and gender, but still returns egg groups (Gen 1 Gengar -> `["Amorphous"]`).
- `Dex.forGen(1|2)` raw: Eevee `evos` lists Leafeon/Glaceon/Sylveon. `@pkmn/data` G1 filters to the 3 real ones.
- Gen 1 `spa === spd` for all 151: Special is encoded as two equal fields. No `spc` field.
- Presence/absence must come from `@pkmn/data` (or `isNonstandard` + `gen`), never from `exists`.
- Formes by gen via `@pkmn/data`: Charizard-Mega-X gens 6,7 only; Groudon-Primal 6,7; Giratina-Origin 4-9; Aegislash 6-8; Meowstic-F 6-9; Palafin-Hero 9. Megas absent in 8/9 are `Past`.

### 1.4 Fields @pkmn/dex does not have at all
No `height`, `color`, `catchRate`, `evs` (EV yield), `baseFriendship`, `growthRate`, `hatchCycles`, base experience, genus/category, flavour text (checked key presence on Clefairy). Only `weightkg`, never varying.

### 1.5 Moves, abilities, items, types, natures

Move field changes per boundary:
- type 5,0,0,1,3,0,0,0; category 1,0,70,0,0,1,0,0 (3>4 physical/special split); basePower 12,1,10,20,66,7,11,5; accuracy 4,4,11,19,11,3,5,0; pp 1,0,6,8,16,1,7,7; priority 2,7,1,4,4,1,1,0; target 12,1,1,2,2,0,2,1; flags 2,10,16,38,41,10,7,17; secondary 11,2,2,2,3,1,0,0; critRatio 5,8 then never; shortDesc/desc change at every boundary.
- Bite: G1 Normal/Physical, G2-3 Dark/Special, G4+ Dark/Physical; flinch 10% G1, 30% G2+.
- Tackle: 35/95 (G1-4), 50/100 (G5-6), 40/100 (G7+). Fire Blast 120 -> 110 at G6, burn 30% (G1) -> 10%.
- Charm Normal -> Fairy (G6); Sand Attack Normal -> Ground (G2); Gust Normal -> Flying (G2); Curse `???` (G2-4) -> Ghost (G5).
- G1-3 `category` is derived from type. `zMove`/`maxMove` are computed values and appear in change counts for gens where the mechanic does not exist; drop them outside G7/G8.
- Flags are Showdown mechanic flags (e.g. `nonsky`, `metronome`, `minimize`), so flag "history" is partly simulator bookkeeping.

Abilities: names never change; desc changes at 3>4 onward. Sturdy and Lightning Rod effects are visibly versioned. Gens 1-2: none.

Items: desc, fling, naturalGift vary (naturalGift 64 changes at 5>6). Gen 2 has real held items incl. `Berry`, `Berry Juice`, with `num` ids; descriptions prefixed "(Gen 2)". Item set is battle-relevant items only (G9 249); key items, TMs, medicine etc. are not covered (inference from counts; the project already uses PokeAPI for the full list).

Type chart (`types.get(def).damageTaken[atk]`, 0 neutral, 1 weak, 2 resist, 3 immune): Steel resists Ghost and Dark G2-5, neutral G6+. G1: Ghost->Psychic immune; Bug->Poison super-effective; Poison->Bug super-effective; Ice->Fire neutral. Dragon, Fairy etc. handled per gen. `@pkmn/data` G1 type list is the correct 15.

Natures: `@pkmn/data` has 0 in G1-2, 25 from G3. No per-gen variation. Gen 1/2 stat experience and DVs: types carry `HPdvs`/`HPivs` for Hidden Power only.

### 1.6 Learnsets

- `Dex.forGen(1).learnsets` and `forGen(2)` return a dataset with only `1x` and `2x` sources. `forGen(3)` through `forGen(9)` return one identical merged list with `3x`-`9x` sources (Pikachu: identical counts for G3..G9). Per-gen learnsets for 3-9 = filter by source prefix. G1/G2 need `forGen(2)`.
- Source codes: L level (with level), M machine, T tutor, E egg, S event (index into `eventData`), D dream world (G5), R restricted, V (G7 7631 entries, G8 3119: transfer/virtual-console style sources; exact meaning UNVERIFIED).
- Coverage, std species with no own-gen source: G3 6, G4 28, G5 42, G6 116, G7 148, G8 50, G9 92 (formes only in sampled names: Castform, Deoxys, megas etc.; they inherit from the base species). All 151/251 std species in G1/G2 have learnsets.
- No learnset has level data for move reminder vs evolution distinctly; level 0/1 semantics UNVERIFIED.
- Also supplied per species: `eventData`, `eventOnly`, `encounters` (a handful of static/gift entries; Pikachu has 2-3), not wild encounter tables.

### 1.7 Side games and sub-game mods

Not reachable through `@pkmn/dex` ("only mainstream generations", README line 54). 
- `@pkmn/mods` 0.11.0 build dirs: champions, championsregmb, gen1jpn, gen1stadium, gen2stadium2, gen3frlg, gen3rs, gen4pt, gen5bw1, gen6xy, gen7letsgo, gen7sm, gen8dlc1, gen9dlc1, gen9predlc. `gen7letsgo` has pokedex, moves, formats-data, learnsets (173 species with `learnset:`).
- README line 51: `gen8bdsp` and `gen8legends` ship only in `@pkmn/sim`. In 0.11.0: gen8bdsp has abilities, items, moves, pokedex overrides, formats-data, learnsets (524); gen8legends has only pokedex (890 bytes), formats-data, learnsets (253). No PLA move data (power/accuracy/PP differ in-game; none modelled).
- Legends: Z-A: no mod in either tarball. Z-A megas are in base gen 9 data as `isNonstandard: "Future"` (49 rows). No Z-A learnsets or Z-A move values found.
- LGPE: main dex only has `Pikachu-Starter`, `Eevee-Starter` flagged `LGPE`.
- Version-group differences (RS vs E vs FRLG, XY vs ORAS, SM vs USUM) exist only as these sub-mods, and none for GS vs C, DP vs HGSS (only gen4pt), BW vs B2W2 (only gen5bw1), RB vs Y.
- Version note: mods/sim 0.11.0 vs installed dex 0.10.11; compatibility UNVERIFIED.

## 2. PokeAPI

Queried live: `https://graphql.pokeapi.co/v1beta2` (User-Agent `pkdex-data-build`, 2026-12-02). The local cache `.cache/sources/pokeapi` holds none of the history tables (`scripts/pipeline/sources.ts` has no reference to `pokemontypepast`/`movechange` etc.). Cached deploy hash `a0bad27a1c9d`; that the live deploy is the same is UNVERIFIED.

### 2.1 History tables and size

| table | rows | scope |
|---|---|---|
| pokemontypepast | 36 | complete for tests tried (10 rows on non-default formes) |
| pokemonstatpast | 235 | incl. 151 Gen-1 `special` rows; 7 non-default; 27 rows with nonzero effort |
| pokemonabilitypast | 569 | by gen: 3=89, 4=420, 5=24, 6=15, 7=2, 8=19; `ability: null` = slot did not exist; 13 non-default |
| typeefficacypast | 6 | complete (see 3.1) |
| movechange | 198 (168 moves) | only power 115, accuracy 47, pp 43, type 8, effect chance 11, effect id 9. By version group: GS 20, RS 2, DP 19, Pt 1, BW 40, XY 83, SM 11, LGPE 5, SwSh 16, SV 1 |
| moveeffectchange | 28 | only GS 14, DP 6, BW 8 |
| abilitychange | 52 | only Emerald 19, DP 13, Pt 1, BW 19 |
| pokemonevolution | 702 | every row has `version_group_id`; includes per-game locations, beauty, items |
| pokemonmove | 665,810 | per version group with method and level |
| encounter | 117,585 | per version |
| pokemonitem (wild held) | 5,448 | per version |
| pokemongameindex | 25,392 | per version |
| itemgameindex | 7,296 | per generation (items indexed: G1 130, G2 207, G3 309, G4 514, G5 624, G6 762, G7 1042, G8 1583, G9 2125) |
| pokemonformgeneration | 4,986 | G1-G8 only; zero G9 rows |
| typegameindex | 159 | per generation |
| moveflavortext / itemflavortext / abilityflavortext / speciesflavortext | 94,626 / 164,674 / 26,683 / 142,348 | English move text from Gold/Silver on (no G1); item text from Ruby/Sapphire on; species text every version incl. Z-A |

Semantics (derived from the test cases below):
- `*past.generation_id` = LAST generation the old value applied. Resolve gen g: per field/slot, smallest `generation_id >= g`, else current. Types resolve as a whole list.
- `movechange.version_group_id` = group that introduced the NEW value; row holds the old one. Resolve per field: first later change (by `versiongroup.order`) with non-null value. LGPE rows are part of the same linear chain (Absorb: LGPE row 20, SwSh row 40); dropping them corrupts G1-7; the LGPE value differs from USUM and SwSh.
- Hidden slot: `pokemonabilitypast` does NOT null it for every species before G5. Zapdos has only a `@5` Lightning Rod row, so a naive resolver gives G3/G4 Zapdos a hidden ability. Rule "no slot 3 before G5, no abilities before G3" must be hard-coded.
- Gen 1: use the `special` stat for spa and spd.

### 2.2 Test cases (PokeAPI raw -> resolved)
- Clefairy `@5=normal` (Fairy G6+). Magnemite `@1=electric`.
- Pikachu `special@1=50`, `defense@5=30`, `special-defense@5=40`.
- Gengar `@6 slot1 levitate` (Cursed Body G7+); `special@1=130`.
- Bite: `until gold-silver type=normal, chance=10`. No past damage class (derive from type for G1-3).
- Steel: `@5 ghost->steel 50`, `@5 dark->steel 50`; `@1` poison->bug 200, bug->poison 200, ghost->psychic 0, ice->fire 100.
- Tackle: pow 35 acc 95 until BW; pow 50 until SM. Hypnosis: acc 60 until DP, 70 until Platinum (intra-G4 difference).

### 2.3 Version-group coverage
- `pokemonmove` species counts: RB/Y 151, GS/C 251, RS/E 389, FRLG 390, DP 501, Pt/HGSS 508, BW 667, B2W2 673, XY 784, ORAS 811, SM 944, USUM 959, LGPE 188, SwSh 750, BDSP 508, PLA 261, SV 870, Z-A 512, Champions 319, Colosseum/XD 389. DLC groups have 0 rows (only machines). Existing spec already ships every version group (`.plan/maps/pkdex-rebuild/spec.md` line 399).
- Encounters: dense G1-G4, BW/B2W2, SwSh (~10.8k/version); thinner XY 1470, ORAS 526, SM ~890, USUM 1216, LGPE 693 (completeness of these UNVERIFIED); ZERO for BDSP, PLA, SV, Z-A.
- Wild held items: only G3-G7 mainline (ruby 132 ... ultra-sun 362) plus Colosseum/XD. ZERO for G1, G2, LGPE, SwSh, BDSP, PLA, SV, Z-A.
- Game indices: up to SwSh/BDSP/PLA/SV/Z-A for pokemon; none for Champions.
- Sprites: `pokemonsprites.sprites.versions` has generation-i ... generation-ix keys with per-game sets (RB, Y; G/S/C; RS/E/FRLG; DPPt/HGSS; BW; XY/ORAS; USUM/LGPE; SwSh/BDSP/PLA; SV/Z-A/Champions). Checked on Pikachu keys only; per-species file coverage UNVERIFIED.

### 2.4 No history in PokeAPI (schema has flat columns only)
Species: gender_rate, capture_rate, base_happiness, growth rate, egg groups, hatch counter, color/shape/habitat. Pokemon: height, weight, base_experience. Moves: priority, target, damage class, flags/meta. Items: no change table at all (only text and indices). Natures: none needed.

## 3. Cross-source comparison

Method: resolve PokeAPI to end of each gen (reference groups RB/Y order 4, C 6, FRLG 11, HGSS 14, B2W2 16, ORAS 18, USUM 20, SwSh 22, SV 29; Colosseum/XD excluded) and diff against `@pkmn/data` for the same gen. Species = default forme only (151/251/386/493/649/721/807/664/733). Moves = names that match (165/251/354/467/559/618/727/665/685). Scripts were temporary.

### 3.1 Agreement
- Type chart: 0 mismatches in all nine gens (225-324 cells each).
- Types of default formes: 0 mismatches in all gens.
- Gen-1 Special and all other base stats: only two differences (below).
- Forme history spot checks agree: Aegislash-Blade atk 150 (G7) / 140 (G8+), Zacian 130/120, Zacian-Crowned 170/150.
- Learnset membership (species,move; L/M/T/E only): G1 3881 shared, 5 PokeAPI-only, 3 @pkmn-only; G2 8821/12/3; G4 28750/7/23; G9 40325/9/22. A large part is the `vice-grip`/`visegrip` naming. Levels and methods were NOT compared.

### 3.2 Conflicts

| field | cases | likely authority |
|---|---|---|
| Cryogonal atk/def G5-6 | PokeAPI 30/50, @pkmn 50/30 | @pkmn (PokeAPI past row looks put on the wrong stat; from background knowledge, UNVERIFIED against a game source) |
| Minior | artifact: PokeAPI default = Meteor, @pkmn base = Core stats | mapping, not a conflict |
| Hidden abilities unreleased at the time (Koffing/Weezing G5-7, Tapu Koko/Lele/Bulu G7, Milotic G5 slot) | PokeAPI lists, `@pkmn/data` omits | policy choice; superseded by [ticket 044](../tickets/044-unreleased-hidden-abilities.md): these are PokeAPI-vs-`@pkmn` H disagreements, not `unreleasedHidden` flags |
| Move power | Luster Purge 95/70 (G3-8), Grassy Glide 55/70, Wicked Blow 75/80, Glacial Lance 120/130 (G8) | @pkmn: PokeAPI lacks SV-era change rows |
| Move PP | Recover/Soft-Boiled/Rest/Milk Drink/Slack Off/Roost/Shore Up show 5 (SV value) in older gens vs @pkmn 10; 7 per gen in G7-8 | @pkmn: same missing SV rows |
| Move PP other | Mind Reader 40 vs 5 (G2-3 and more); Struggle 1 vs 10 (G1); Take Heart 10 vs 15 (G9) | UNVERIFIED |
| Accuracy | Mimic, Struggle, Bide, Mind Reader null vs 100; Nightmare 100 vs true; 3 new G9 moves 0 vs true | encoding / simulator semantics |
| Bide type G1 | PokeAPI Normal, @pkmn `???` | UNVERIFIED |
(PP/accuracy counts per gen: accuracy G1 2, G2 8, G3 9, G9 3; PP G1 3, G2 4, G3 5, G4 7, G5-6 6, G7-8 7, G9 1.)

### 3.3 Suggested authority per field
- Types, type chart, base stats: either; @pkmn primary, PokeAPI as cross-check.
- Abilities: @pkmn primary (complete HA slots, release-aware).
- Move power/accuracy/pp/type/priority/target/category/flags/secondary: @pkmn. PokeAPI `movechange` is sparse and stale for SV changes. Exception: flags and secondary are simulator-shaped.
- Ability/item/move effect prose per gen: @pkmn desc/shortDesc (all gens); PokeAPI flavour text for in-game wording.
- Learnsets per game: PokeAPI (version-group granularity, level, method). @pkmn: gen granularity, event moves.
- Evolution method per game: PokeAPI (versioned rows with locations). @pkmn is nearly flat across gens.
- Encounters, wild held items, game indices, item presence in G1-2, sprites, flavour text, dex numbers: PokeAPI only.

## 4. Holes: neither source supplies per gen

1. Species: catch rate, base friendship, growth rate, egg groups (only @pkmn 8>9), hatch cycles, gender ratio, height, weight, base experience history. EV yield history only 27 PokeAPI rows (completeness UNVERIFIED). Gen 1-2 stat experience/DV model is not data in either.
2. Move priority/target/category history: @pkmn only (single source). Z-A and PLA move values: PokeAPI has no change rows for them; @pkmn has no PLA move overrides in gen8legends and no Z-A mod.
3. Items: no structured effect, price, pocket or fling history in PokeAPI; @pkmn covers only battle items (G1: 9). Prices per gen: none.
4. TM/HM numbering exists in PokeAPI `machine` per version group; tutor locations/costs: none.
5. Encounters BDSP, PLA, SV, Z-A: none. Wild held items G1, G2, G8, G9: none.
6. Abilities in LGPE/PLA/Z-A (no abilities in those games): no source marks "mechanic absent"; must be a rule.
7. Mechanics flags per gen (physical/special by type G1-3, no HA before G5, no natures before G3, no held items G1): rules to encode.
8. Dex presence per game for Dexit titles: derive from `isNonstandard`, `pokemondexnumber`, learnset rows; no single authoritative flag per game.
9. Regional/version names of the same value within a generation (DP vs Pt, XY vs ORAS, SM vs USUM, SwSh vs BDSP vs PLA): generation overlays cannot express them. PokeAPI rows are version-group keyed; @pkmn has only partial sub-mods.

## 5. Open decisions

- D1. Overlay key: generation (current spec, line 12) or version group? Intra-gen differences exist (Hypnosis G4, LGPE Absorb, BDSP/PLA).
- D2. Side games (LGPE, BDSP, PLA, Z-A, Champions) in scope as generation data, separate rulesets, or excluded? Needs adding `@pkmn/sim` or `@pkmn/mods` (0.11.0 vs pinned 0.10.11).
- D3. Absent entities: omit per gen, or keep "last values" as the snapshot does?
- D4. Fields without history (section 4.1): omit overlays, mark "latest only", or hand-curate?
- D5. Nonexistent mechanics (G1 abilities/egg groups/gender, G1 Special): null, omit, or new `special` field? Spec says no field may encode a generation.
- D6. Unreleased hidden abilities: include or omit.
- D7. Evolutions: spec line 483 says no generation overlays; all-gen scope may reopen it.
- D8. Learnsets: stay PokeAPI version-group (already shipped) or add @pkmn event/gen sources.
- D9. Per-gen effect text: ship @pkmn prose for every gen (changes at every boundary) or not.
