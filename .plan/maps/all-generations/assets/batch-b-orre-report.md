# Batch B report: Colosseum and XD web sources

Checked and built on 2026-12-10, branch `wayfinder/batch-b-orre`, stacked on `wayfinder/source-tiers`. Every request used the client name `pkdex-data-build`, waited three seconds between requests, and stayed under 50 pages per site. Fetched files were kept outside the repository and treated as data.

## Access and terms

| Source | `robots.txt` | Terms | Verdict |
|---|---|---|---|
| Almar's Guides | Disallows `/MembersOnly/` and `/Search/` only | Forbid reproducing design, layout, graphics and text. Silent on reading by program. | Unclear, so the user was asked and chose to keep it. Numbers only. |
| Altissimo (altissimo1.github.io) | None (404) | GPL-3.0 repository | Cross-check only. No data extracted. |
| Serebii | No restriction on these pages | Copyright notice only | Cross-check only, by hand. |
| Veekun, Smogon | No restriction on these pages | No terms page read | Rule text only, by hand. |

No site answered with a 403 or 429, and none was retried.

## B1 Almar's Guides

49 requests: all Colosseum list pages (species 10, moves 9, items 4, TMs, Shadow moves, Shadow Pokémon 2) and, for XD, items, TMs, Shadow moves, Shadow Pokémon and a sample of three species and three move pages. The extract holds numbers and join keys only, and the manifest holds the sha256 of each page's extracted numbers (41 pages).

What held up, checked against a higher tier:

- Colosseum's 386 species match PKHeX's Emerald table on every field read (stats, types, abilities, catch rate, base experience, friendship, gender, growth, effort yield). The XD sample (116 species) matches Pokemon-XD-Code exactly.
- 352 Colosseum moves and 118 XD moves match Pokemon-XD-Code or `@pkmn` Generation 3 on type, power, accuracy and PP, apart from the conflicts below.
- 230 of 230 item prices match pokeemerald. 50 of 50 TM-to-move pairs match PokeAPI for both games.

What it fills, only where a field had no value (fixture build):

- Item buy prices for both games, about 217 items each, through a fill-only buy source. `item.price` markers fall from 10 to 0 in each group.
- Colosseum base experience (377 species), base friendship (215) and catch rate (2: Groudon and Kyogre).
- Shadow Pokémon held items where PokeAPI lists none: Ariados with Silver Powder in Colosseum.

Overall `no-source` goes from 10,558 to 10,538. The full offline build cannot run on the trimmed cache, so all counts and conflicts come from the fixture build and from `@pkmn` Generation 3.

Conflicts (33 entries in `exceptions/history-conflicts.json`, all Colosseum, higher tier wins): 31 accuracies (the shipped value is `always`, Almar's gives 100, and Nature Power gives 95), Spit Up's power, and Shadow Rush's power. Shadow Rush is 90 in Colosseum in Almar's and in the Smogon guide, and 55 as shipped. In XD it is 55 in every source, including Almar's XD page.

## B2 Altissimo

Almar's and Altissimo agree on all 48 Colosseum rows and 72 of 83 XD rows (species, level, held item, moves). The 10 other XD rows differ on whether the fourth move is a Shadow move, and Togepi's level is 25 against 30. Held items agree everywhere. Nothing is extracted from Altissimo.

## B3 Serebii

Shadow attacks agree with the XD table on 16 of 18 (Shadow Panic accuracy is 100 against 60, and Shadow Sky is blank). TMs agree. The items page lists locations, not prices. Nothing added.

## B4 Shadow type rule

Veekun and the Smogon guide say the same: in XD a Shadow move is super effective against a non-Shadow Pokémon and not very effective against a Shadow Pokémon, and in Colosseum Shadow Rush is neutral. The rule and URLs are in `docs/limitations.md`. No multiplier table exists, so the 37 markers stay.

## Open decisions

1. The Shadow Pokémon rosters (species, level, four moves, purified moves, heart gauge, catch rate) have no record type.
2. Whether Colosseum's Shadow Rush power (shipped 55, Almar's and Smogon 90) and the 31 accuracies should flip to Almar's. The user decided to keep the higher-tier values.
3. PokeAPI gives Colosseum 18 Shadow moves. Almar's, Serebii and the Smogon guide list only Shadow Rush there, so the other 17 are unverified.
4. The 10 XD roster rows and Togepi's level where the two sources disagree.
5. A full online build should confirm the Colosseum conflict list.

## Files

`scripts/history/almarsSource.ts`, `scripts/history/almars.ts`, `tables/almars-names.json`, `tests/fixtures/pipeline/almars.json.gz`, `tests/history/almars.test.ts`, the manifest entries and the docs named above.
