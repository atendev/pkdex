# Source checklist: verify and add what holds up

Written 2026-12-10 from the five research reports of that day (web only, "opened" = fetched). The user's rule: check each source; if it holds up and has the info we need, add it. Agents tick a row when done and fill the Result column (added / not added and why / needs user). Evidence lives in each batch's report under `assets/`.

## Rules for every row
- A source "holds up" when: the data is readable and checkable against something we already trust (a pinned source or a second independent source), it fills a named gap, and its terms allow automated reading. A site that refuses automated fetches (403), forbids scraping in its terms or robots.txt, or whose own maintainers call its legal status unresolved does NOT hold up: record it and stop, never route around it.
- Numbers and ids only (ADR 0005). No game text, prose, files or code copied.
- A new source gets a tier (see batch A) in its manifest entry, a pin or retrieval date, a NOTICE/LICENSE-DATA entry, an ADR 0005 dated section, a fixture, tests, docs, and a ticket.
- Disagreements with an existing source are conflicts: record them, never override silently.

## Batch A: tier system, then files already inside pinned repos (no new source)
| # | Item | Gap it fills | Result |
|---|---|---|---|
| A1 | Trust-tier fields on every source object (manifest and public API) | all sources | |
| A2 | za-textport `Raw/waza_param_array.json` `HitPer` | Z-A move accuracy (note: Z-A has no PP; check) | |
| A3 | za-textport `Raw/item_data.json` Price, PriceMegaShard, MachineIndex | Z-A TM01/TM02 and Poké Ball prices, Mega Dimension | |
| A4 | XD-Code `JSON/XD/Move Effects.json` (effects 214-217, 48, 198) | effect fields of Shadow End, Sky, Mist, Shed, Half | |
| A5 | pret `pokered data/items/prices.asm`, `pokecrystal data/items/attributes.asm`, and the equivalents in pokegold, pokeemerald, pokefirered | Gen 1-3 item prices, bag pockets | |

## Batch B: Colosseum and XD
| # | Item | Gap it fills | Result |
|---|---|---|---|
| B1 | Almar's Guides lists (Colosseum and XD: species, moves, items, TMs, abilities, Shadow moves, Shadow Pokémon) | Colosseum species/moves/items, presence, item prices, Shadow move values (Shadow Rush 90 vs 100 conflict) | |
| B2 | Altissimo `Orre/Colosseum` and `Orre/XD` Shadow Pokémon (48, 83), held items | Shadow Pokémon rosters, held items, presence | |
| B3 | Serebii XD pages (items, TMs, shadow attacks) | second source for B1 | |
| B4 | Veekun Shadow type page, Smogon colosseum_xd_mechanics_guide | Shadow type rule text (no multipliers exist: record the rule, do not invent cells) | |

## Batch C: Legends: Arceus and Z-A extras
| # | Item | Gap it fills | Result |
|---|---|---|---|
| C1 | Serebii Legends: Arceus `attacks`, `movemastery`, `items`, `newitems`, `itemscarried` | Arceus move values (Agile/Strong), item effects, held/drop items | |
| C2 | shacortes/project-arceus TSVs (pml_moves, pml_move_effects, item_effects, field_spawn_*) | Arceus moves, effects, items, spawns. Its own legal audit calls the status of its tables unresolved: DO NOT ADD, report to the user | hold: needs user |
| C3 | dittobase Z-A Mega pages (49) and Ogerpon Tera pages | Mega base exp, Ogerpon Tera base exp and EV yield | |
| C4 | Serebii Z-A moves/items | cross-check of A2/A3 | |

## Batch D: encounters and held items
| # | Item | Gap it fills | Result |
|---|---|---|---|
| D1 | pokemondb `/location/paldea-<area>` | Scarlet/Violet encounters with rate, level, time | |
| D2 | Serebii `/pokearth/sinnoh/<route>` | BDSP encounters with rate and level | |
| D3 | Serebii BDSP `holditems`, Scarlet/Violet per-Pokémon pages | wild held items for BDSP, SV | |
| D4 | Serebii Z-A `wildzones`, Arceus `massoutbreaks` | Z-A wild zones (species only), Arceus outbreaks | |
| D5 | Hematite BDSP Grand Underground sheet, PowerPyx Indigo Disk | Grand Underground, Indigo Disk (unverified: sheet cells not seen) | |

## Batch E: history, Champions, rules
| # | Item | Gap it fills | Result |
|---|---|---|---|
| E1 | veekun `move_changelog.csv`, `ability_changelog*.csv` | compare with the PokeAPI changelog we use; add only what PokeAPI lacks | |
| E2 | Serebii Champions (items, updated attacks, abilities, gifts), op.gg and dittobase Champions abilities | Champions ability count (315 vs 215 conflict), items, move changes | |
| E3 | Smogon `rby_gsc_stats` (stat experience rule), Serebii effort levels, Let's Go awakening | the rule behind the Gen 1-2, Arceus and Let's Go "effort" gaps: document as a rule, not data | |
| E4 | Showdown `gen1jpn` Blizzard/Swift (already pinned mod) vs Japanese Blue | recheck what the mod covers | |

## Not addable (recorded, no action)
Bulbapedia, Project Pokemon forums, and Serebii's `/pokearth/hisui/*` area pages returned 403 to automated fetches. Not used.
