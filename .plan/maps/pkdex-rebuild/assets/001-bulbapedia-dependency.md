# 001: Bulbapedia dependency audit

Question: what does pkdex take from Bulbapedia today, can PokeAPI or @pkmn supply each piece, and what is Bulbapedia-only?

Short answer: Bulbapedia feeds only one build step, the evolution supplement. Every useful value that step adds is already in PokeAPI's per-form evolution rows, and @pkmn/dex has the same form-level links. Nothing pkdex uses is Bulbapedia-only. Dropping it loses only data that is wrong today.

Method: read the three named files and the cited reviews, introspected the live PokeAPI GraphQL schema, pulled all 702 `pokemonevolution` rows, checked one REST chain, ran @pkmn/dex 0.10.11 from `node_modules`, and compared the results with the committed `data/evolutions.json`. I did not run the repo build. Queries ran on 2026-12-01.

## 1. What pkdex takes from Bulbapedia

Only `scripts/build/evolutions.ts` uses Bulbapedia. `scripts/build/supplement.ts` imports only `@utils/pokeapi` (`supplement.ts:1`), so the pokemon and learnset supplements are pure PokeAPI. The ticket's file list overstates the dependency.

| Piece | Where | What it does |
|---|---|---|
| Fetch | `scripts/utils/bulbapedia.ts:5-45` | Two MediaWiki `action=parse` calls per chain for the "Evolution data" section of `<Name>_(Pokémon)`. That is 540 chains, so 1,080 requests per build. |
| Parse | `scripts/utils/bulbapedia.ts:129-234` | cheerio walks the tables into `EvoStep {from, to, condition, gender, items, note}`. The form label maps to a slug suffix through `FORM_SUFFIX_MAP` (`:49-62`). |
| Patch | `scripts/build/evolutions.ts:135-210` | Sets `requiredForme` on `evolutionDetails[0]` of an existing link (`:194-197`), or adds a new `ChainLink` for a form PokeAPI's species tree lacks (`:182-188`). |
| Condition text | `scripts/build/evolutions.ts:270-347` | Regex-parses Bulbapedia's English condition into typed fields and copies the raw text into `trigger.description` (`:344`). |
| Wiring | `scripts/index.ts:7,127`; `scripts/testing.ts:4` | Phase 7 runs it after `buildEvolutions`. The scratch file imports it too. |
| Package | `package.json:64` | `cheerio` is a runtime `dependency`, so npm consumers install it even though only the build uses it. |

What reaches `data/evolutions.json` from Bulbapedia (counted from the committed file):

- 501 `requiredForme` values. Only 27 differ from the tree parent, so the other 474 carry no information (also 02-ingestion-secondary.md F-05).
- 33 links with `trigger.name: "other"`, mostly nodes the supplement created (regional forms, gender splits, plus `melmetal` and `maushold`).
- 39 non-empty `trigger.description` strings. This is English prose taken from Bulbapedia.
- A few `timeOfDay`, `location`, `gender`, `item`, `knownMove` values from the regex parser. The review shows most of them are junk (`location: "night"`, `gender: "male"`, `item: "Fire Stone"`) (02-ingestion-secondary.md F-04).

Known defects in that output: `cascoon.requiredForme = "silcoon"` and `floette.requiredForme = "flab-b"` (01-ingestion-core.md #13). There are also bogus nodes `pyroar-male/female`, `unfezant-male/female`, `basculegion-male/female`, `meowstic-male/female` and `oinkologne-male/female`. None of these keys exist in `data/pokemon.json` (checked), and `sliggoo-hisui` sits under `sliggoo` instead of `goomy` (02-ingestion-secondary.md F-05).

## 2. Can PokeAPI supply it now? Yes

The live GraphQL type `pokemonevolution` (https://graphql.pokeapi.co/v1beta2, `__type(name: "pokemonevolution")`) exposes these fields:

- `required_pokemon_form` / `required_pokemon_form_id` (pokemonform)
- `evolved_pokemon_form` / `evolved_pokemon_form_id` (pokemonform)
- `versiongroup` / `version_group_id`, `region` / `region_id`
- `PokemonspecyByPartySpeciesId`, `PokemonspecyByTradeSpeciesId`, `TypeByPartyTypeId`, `party_species_id`, `trade_species_id`
- `usedmove` / `used_move_id`, `min_move_count`, `min_steps`, `min_damage_taken`, `needs_multiplayer`, `near_special_rock`, `nature_bitmask`, `percentage_chance`, `condition_expression`, `is_default`
- the older fields pkdex already queries (`min_level`, `time_of_day`, `item`, `move`, `type`, `gender_id`, `location_id`, and the rest)

The same columns are in PokeAPI's source CSV: https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_evolution.csv (header includes `region_id,required_pokemon_form_id,evolved_pokemon_form_id,used_move_id,minimum_move_count,minimum_steps,minimum_damage_taken,...`). REST returns them too: https://pokeapi.co/api/v2/evolution-chain/22/ gives Persian `{version_group: sun-moon, trigger: level-up, min_happiness: 160, required_pokemon_form: meowth-alola, evolved_pokemon_form: persian-alola}` and Perrserker `{version_group: sword-shield, min_level: 28, required_pokemon_form: meowth-galar}`.

pkdex's query requests none of the new fields (`scripts/utils/pokeapi.ts:228-258`). Its type comment says "party_species and trade_species not available in this schema" (`pokeapi.ts:78`), which is no longer true.

Live data, all 702 rows: 128 have `required_pokemon_form` and 178 have `evolved_pokemon_form`. Every row has a `versiongroup`, 13 have `region`, and 89 have `time_of_day`. Rows exist for `legends-arceus`, `scarlet-violet`, `the-teal-mask`, `the-indigo-disk` and `legends-za`.

Coverage check: I matched every Bulbapedia-derived target in `data/evolutions.json` (the 27 informative `requiredForme` pairs and the 33 `other` links) against the PokeAPI (required form, evolved form) pairs. Results:

- Matched: all regional pre-evolution pairs (Rattata, Sandshrew, Vulpix, Diglett, Meowth to Persian and to Perrserker, Geodude, Grimer, Growlithe, Voltorb, Ponyta, Slowpoke to Slowbro and to Slowking, Farfetch'd, Mr. Mime to Mr. Rime, Corsola, Zigzagoon, Linoone, Darumaka, Yamask, Zorua, Qwilfish, Sneasel, Wooper, Basculin to Basculegion). Also all region-gated evolutions with no regional pre-evolution (Raichu, Exeggutor and Marowak in Alola, Weezing and Mr. Mime in Galar, Typhlosion, Samurott, Decidueye, Lilligant, Braviary, Sliggoo, Goodra and Avalugg in Hisui), the gender splits (Meowstic, Oinkologne, Basculegion), and Melmetal.
- Missed by PokeAPI, but wrong in pkdex anyway: `silcoon -> cascoon` and `flab-b -> floette` (scraper bugs), and `pyroar-*` / `unfezant-*` (cosmetic gender nodes with no pokemon.json entry).
- Naming only: `maushold`. PokeAPI uses `maushold-family-of-four` and `-family-of-three`, and pkdex already maps `-family-of-four` in `DEFAULT_FORM_SUFFIXES` (`supplement.ts:24`).

PokeAPI also covers more than the scraper ever did: Lycanroc Dusk (`rockruff-own-tempo`, `time_of_day: dusk`), all Vivillon, Spewpa, Floette, Florges, Sawsbuck, Gastrodon, Wormadam and Gourgeist forms, the Alcremie spins, Toxtricity, Urshifu, Polteageist, Sinistcha and Dudunsparce.

Cost of switching: PokeAPI form names differ from pkdex slugs in places (`darmanitan-galar-standard`, `meowstic-male`, `toxtricity-amped`, `lycanroc-midday`, `gourgeist-average`, `rockruff-own-tempo`). The build needs the same kind of name map that `supplement.ts:17-92` keeps, and that map should be explicit rather than suffix-stripping (01-ingestion-core.md #7).

License: PokeAPI is BSD-3-Clause (https://github.com/PokeAPI/pokeapi/blob/master/LICENSE.md). That is compatible with pkdex's MIT `package.json` license.

## 3. Can @pkmn supply it? Yes, as a cross-check and for prose

`@pkmn/dex` 0.10.11 (`node_modules/@pkmn/dex/package.json`) stores evolutions per forme. Output from `Dex.species.get(...)`:

- `Persian-Alola` has `prevo: "Meowth-Alola"`, `evoType: "levelFriendship"`.
- `Perrserker` has `prevo: "Meowth-Galar"`, `evoLevel: 28`.
- `Raichu-Alola` has `prevo: "Pikachu"`, `evoItem: "Thunder Stone"`, `evoRegion: "Alola"`.
- `Marowak-Alola` has `evoLevel: 28`, `evoCondition: "at night"`, `evoRegion: "Alola"`.
- `Sliggoo-Hisui` has `prevo: "Goomy"`, and `Goodra-Hisui` has `prevo: "Sliggoo-Hisui"`.
- `Basculegion` / `Basculegion-F` have `prevo: "Basculin-White-Striped"` and `evoCondition: "Receive 294+ recoil without fainting"`.
- `Lycanroc-Dusk` has `prevo: "Rockruff-Dusk"`.

`evoCondition` is short English prose under MIT. It can replace Bulbapedia's text in `trigger.description` without the NC-SA license problem. @pkmn has no per-game or per-version-group data and no structured fields for coins, steps or move counts, so it fits as the forme-graph cross-check, not as the main evolution source. That matches the map's split: game data from PokeAPI, battle data from @pkmn.

## 4. What is Bulbapedia-only, and what losing it costs

Nothing pkdex ships today is Bulbapedia-only. The remaining Bulbapedia features pkdex either throws away or does not use:

| Bulbapedia-only content | Used by pkdex? | Cost of losing it |
|---|---|---|
| Per-game availability badges in the condition cell | No, stripped at `bulbapedia.ts:84` (`sup.noexcerpt`) | None. PokeAPI `versiongroup` per row gives the same thing in structured form. |
| Free-text notes under form headings (`h4 + p`) | Parsed into `EvoStep.note` but never written (`evolutions.ts:170,224`, unused destructures per 02 review) | None today. |
| Long-form English condition wording | 39 `trigger.description` strings | Low. @pkmn `evoCondition` and PokeAPI structured fields cover it, and this text is the CC BY-NC-SA content pkdex has no right to ship under MIT. |
| Cosmetic gender evolution splits (Pyroar, Unfezant) | Creates bogus nodes | Negative cost. Removing them fixes data. |
| Freshness after a new game launches | Implicit | The real trade-off. Bulbapedia editors usually document a new game's evolutions before PokeAPI's CSVs catch up. pkdex would lag until PokeAPI merges. Today PokeAPI already has `legends-za` rows, so there is no current gap. |

Benefits of dropping it:

- 1,080 sequential requests leave the build. They have no status check or retry, so one 429 kills phase 7 (01-ingestion-core.md #13; 02-ingestion-secondary.md S-4).
- The markup-fragile parser goes away.
- The `cheerio` runtime dependency goes away.
- The CC BY-NC-SA content leaves an MIT package. Bulbapedia's own terms say "Original Bulbapedia content is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike license" (https://bulbapedia.bulbagarden.net/wiki/Bulbapedia:Copyrights). The repo has no Bulbapedia attribution: `grep -i bulbapedia README.md` finds nothing.

## Excluded

- I did not check Bulbapedia's live markup. It does not matter if the scraper is removed.
- I did not check PokeAPI correctness for each row against the games. I compared coverage only.
- The other evolution defects (unmapped `time_of_day`, party and trade species, F-02/F-03) are PokeAPI mapping bugs, not Bulbapedia questions. The new query fixes them along the way.
