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
| A1 | Trust-tier fields on every source object (manifest and public API) | all sources | Added. `tier`, `updates`, `basis` per source in `manifests/source-manifest.json` (`trust`) and `meta.json` (`Meta.trust`); build check and tests; ADR 0006. Not stored per value. |
| A2 | za-textport `Raw/waza_param_array.json` `HitPer` | Z-A move accuracy (note: Z-A has no PP; check) | Not added. The file is `waza_param_array.json` (an animation table). `HitPer` is 100 for 337 of 340 usable moves, equals mainline accuracy only for Fire Blast 85, Air Slash 95, Focus Blast 70, and says 100 for Thunder 70, Fissure 30, Hypnosis 60; no never-miss sentinel. To cross-check at C4. PP stays `no-source`; `did-not-exist` fits in meaning but needs a PP governor in the mechanics table. |
| A3 | za-textport `Raw/item_data.json` Price, PriceMegaShard, MachineIndex | Z-A TM01/TM02 and Poké Ball prices, Mega Dimension | Added for the 12 Mega Dimension balls (buy only; `item.price` `no-source` 14 to 2 there, Z-A unchanged at 2). TM01 and TM02 stay `no-source`: the table prices them 0 (not sold) with no sell price. Mega Shard price is another currency and is not read. The 12 Z-A balls agree with PokeAPI; no conflict. |
| A4 | XD-Code `JSON/XD/Move Effects.json` (effects 214-217, 48, 198) | effect fields of Shadow End, Sky, Mist, Shed, Half | Partly added. 214 "harshly lowers foes evasion" gives Shadow Mist an evasion drop of 2 stages. Shadow End (48, "hit with 25% recoil", shared with Take Down and Struggle, whose base differs) stays; 215 (weather), 216 (screens) and 217 (half HP of all, recharge) have no structured field. 198 is Double-Edge's 33% recoil, used by no Shadow move. The file is invalid JSON (trailing comma). |
| A5 | pret `pokered data/items/prices.asm`, `pokecrystal data/items/attributes.asm`, and the equivalents in pokegold, pokeemerald, pokefirered | Gen 1-3 item prices, bag pockets | Not added; read only. Where read, pret equals PokeAPI (Ultra Ball 1200, Great Ball 600, TM01 3000, TM02 2000 in Red/Blue). PokeAPI prices only 14 items per group, so the real gain is new buy-only prices for hundreds of items per game. That needs an extractor for five formats (pokered 97 prices for 100 constants, Gen 2 256 entries for 250 labels) and an item map per game, and was not built. No bag pocket history field exists. The buy-only price type and the item price source (`itemPrices.ts`) it needs are in place. |

## Batch B: Colosseum and XD
| # | Item | Gap it fills | Result |
|---|---|---|---|
| B1 | Almar's Guides lists (Colosseum and XD: species, moves, items, TMs, abilities, Shadow moves, Shadow Pokémon) | Colosseum species/moves/items, presence, item prices, Shadow move values (Shadow Rush 90 vs 100 conflict) | Added as `community-compiled` (ticket 105). Colosseum item prices, base exp, friendship and catch rate filled; 33 conflicts, higher tier kept; Shadow Rush is 90 in Colosseum and 55 in XD (not 100). Presence not used. |
| B2 | Altissimo `Orre/Colosseum` and `Orre/XD` Shadow Pokémon (48, 83), held items | Shadow Pokémon rosters, held items, presence | Cross-check only. Agrees with Almar's on 48 of 48 and 72 of 83 rows. Rosters have no schema place: open. |
| B3 | Serebii XD pages (items, TMs, shadow attacks) | second source for B1 | Cross-check only. Adds nothing; Shadow Panic accuracy disagrees with the table. |
| B4 | Veekun Shadow type page, Smogon colosseum_xd_mechanics_guide | Shadow type rule text (no multipliers exist: record the rule, do not invent cells) | Rule text recorded in `docs/limitations.md`; the 37 markers stay. |

## Batch C: Legends: Arceus and Z-A extras
| # | Item | Gap it fills | Result |
|---|---|---|---|
| C1 | Serebii Legends: Arceus `attacks`, `movemastery`, `items`, `newitems`, `itemscarried` | Arceus move values (Agile/Strong), item effects, held/drop items | Added as `community-compiled` after the user's decision (ticket 106), with PKHeX's Arceus PP table. Fills `power`, `accuracy` of 174 moves and `pp` of 177; 3 category conflicts recorded (Spikes, Stealth Rock, Double Hit). Items are text; drop items and Strong/Agile have no schema place (open). |
| C2 | shacortes/project-arceus TSVs (pml_moves, pml_move_effects, item_effects, field_spawn_*) | Arceus moves, effects, items, spawns. Its own legal audit calls the status of its tables unresolved: DO NOT ADD, report to the user | hold: needs user. Not fetched. Flagged in the batch C report. |
| C3 | dittobase Z-A Mega pages (49) and Ogerpon Tera pages | Mega base exp, Ogerpon Tera base exp and EV yield | Not used. Its terms (section 12) forbid bots and scrapers. Only robots.txt, terms and privacy read. The dump gives all 97 Z-A Mega formes their base form's EV yield; base experience stays `no-source`. |
| C4 | Serebii Z-A moves/items | cross-check of A2/A3 | Cross-check only. Page has cooldown and power, no PP, no accuracy: rule recorded in `docs/limitations.md`. Power equals the dump on 334 of 337, type on 337 of 337. Items have no price. Nothing added. |

## Batch D: encounters and held items
| # | Item | Gap it fills | Result |
|---|---|---|---|
| D1 | pokemondb `/location/paldea-<area>` | Scarlet/Violet encounters with rate, level, time | Not used. pokemondb's about page: "Can I use some content from your site? In general, no." robots.txt allows `/location/`, but the answer is a refusal. No data page fetched (ticket 107). |
| D2 | Serebii `/pokearth/sinnoh/<route>` | BDSP encounters with rate and level | Sampled, not added. 7 pages, 387 of 387 rows inside PKHeX's BD and SP ranges. Full records are possible, but a game cannot hold encounter rows and wild level rows, rows need a PokeAPI area join, and a full pull is about 75 pages. The user chose to do nothing for now; four options in the report (ticket 107). |
| D3 | Serebii BDSP `holditems`, Scarlet/Violet per-Pokémon pages | wild held items for BDSP, SV | Added to the `serebii` source (`community-compiled`). BDSP: 179 rows each for BD and SP (162 species; 10 same-item species and the page's 90% left out). Scarlet and Violet: 40 rows each (Oricorio left out). Those four games are `present` for held item coverage. BDSP structure matches PKHeX's item slots; SV has no second check (ticket 107). |
| D4 | Serebii Z-A `wildzones`, Arceus `massoutbreaks` | Z-A wild zones (species only), Arceus outbreaks | Added as the new `WildZone` record (user decision, ticket 108): Z-A 20 zones and 171 species, Arceus 5 areas and 148 species, 450 rows for 291 formes. Nine Hisuian-only species go to their Hisuian forme, Vivillon in two Z-A zones is left out as ambiguous. Every species is in PKHeX's file. |
| D5 | Hematite BDSP Grand Underground sheet, PowerPyx Indigo Disk | Grand Underground, Indigo Disk (unverified: sheet cells not seen) | Not used. Hematite's readable tab is notes only, its area mapping is a fan theory and its data is PKHeX's. PowerPyx's terms forbid copying without permission and the data is 243 pages (ticket 107). |

## Batch E: history, Champions, rules
| # | Item | Gap it fills | Result |
|---|---|---|---|
| E1 | veekun `move_changelog.csv`, `ability_changelog*.csv` | compare with the PokeAPI changelog we use; add only what PokeAPI lacks | |
| E2 | Serebii Champions (items, updated attacks, abilities, gifts), op.gg and dittobase Champions abilities | Champions ability count (315 vs 215 conflict), items, move changes | |
| E3 | Smogon `rby_gsc_stats` (stat experience rule), Serebii effort levels, Let's Go awakening | the rule behind the Gen 1-2, Arceus and Let's Go "effort" gaps: document as a rule, not data | |
| E4 | Showdown `gen1jpn` Blizzard/Swift (already pinned mod) vs Japanese Blue | recheck what the mod covers | |

## Not addable (recorded, no action)
Bulbapedia, Project Pokemon forums, and Serebii's `/pokearth/hisui/*` area pages returned 403 to automated fetches. Not used.
