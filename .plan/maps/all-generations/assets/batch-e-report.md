# Batch E report: history, Champions, rules and pret prices

Checked on 2026-12-10, branch `wayfinder/batch-e`, stacked on `wayfinder/batch-d`. Every request used the client name `pkdex-data-build` and waited at least three seconds between requests. Fetched files were kept outside the repository and treated as data. No source was added as a build input in E1 to E4, so the source manifest has no new entry for them.

## Access and terms

| Source | `robots.txt` | Terms | Verdict |
|---|---|---|---|
| veekun (GitHub `veekun/pokedex`, commit `cc483e18`, 2021-06-22) | none for raw files (404) | MIT code; README: data belongs to Nintendo, Creatures and Game Freak, use "at your own legal risk" | Read, compared, nothing added |
| Serebii Champions pages | disallows `/hidden/ranch/`, `/crossword/` | copyright notice only; user approved Serebii as `community-compiled`, numbers only | Read by hand, nothing fills a gap |
| op.gg | allows all for generic bots | terms prohibit "scraping or data mining" and "automated scripts to collect information" | Refused. One abilities page was fetched before the terms were found (they are linked from the LoL pages only), discarded unread |
| dittobase | not touched | forbids bots (batch C) | Refused |
| Smogon `rby_gsc_stats` | no rule against it | rule text read by hand | Rules only |

No site answered 403 or 429.

## E1 veekun

PokeAPI's `data/v2/csv/move_changelog.csv` and `ability_changelog.csv` are the tables pkdex's GraphQL reads, and they descend from veekun's. Compared by move and version group identifier:

| | veekun | PokeAPI |
|---|---|---|
| move rows | 197 | 204 |
| identical in all 8 value columns | 196 | 196 |
| only here | 1 (Mind Reader, PP 40, Black/White) | 8 (7 Scarlet and Violet rows, Mind Reader accuracy 100 at Diamond/Pearl) |
| ability rows | 52 | 52, identical |

Mind Reader's PP is 5 in every `@pkmn` generation, so veekun's row is an error that PokeAPI fixed. The priority, target and effect columns equal PokeAPI's, and pkdex takes those from `@pkmn` per generation. The ability rows are `(ability, version group)` pairs and the change itself is prose (`ability_changelog_prose.csv`), so no number fills a field. Veekun's data ends at Sword and Shield. Nothing to add, nothing to record as a conflict (no build input reads it).

Schema option, not built: a bare `changedIn` list of version groups on an ability record (52 rows, from veekun or PokeAPI equally).

## E2 Champions

Pages read: Serebii `items`, `newabilities`, `megaabilities`, `updatedattacks`, `giftpokemon`, `moves`, `pokemon` and the index (8 requests), op.gg robots, one abilities page (discarded) and the terms page.

| Page | Result against what we hold |
|---|---|
| new abilities | 8 abilities, exactly the 8 the `@pkmn` Champions mod unmarks |
| Mega abilities | 43 rows; 37 read cleanly and agree with the Generation 9 dex on type and ability; 6 rows (Froslass, Glimmora, Tatsugiri) sit in a layout my check could not split |
| usable moves | 509 moves; the mod's learnsets name 520; the difference is Pound and Struggle on the page and slug spellings |
| species | 250 species on the page; the mod's learnsets have 288 entries (formes). Not used for presence |
| updated attacks | 30 moves. Type and accuracy equal the mod for 30 of 30. Power equal for 28: Crush Grip 120 and Hard Press 100 on the page, no fixed power in the mod. PP differs for 28 of 30 (the page gives Champions its own PP; the mod holds PP for Beak Blast only, 5 against the page's 8) |
| items | prices in Victory Points; items the build already knows |
| gifts | species, ability, nature, stat points, four moves, dates: no record |

None of this fills a named `no-source` marker. The only Champions `no-source` is `item.price` of TM01 and TM02, which are not on the page. The Champions PP finding is the one real problem: the shipped PP of a Champions move the mod does not name is the Generation 9 value, with no marker. Options for the user: (a) read Serebii's PP for the 28 as `community-compiled` (Beak Blast would conflict with the mod, which wins); (b) mark Champions `pp` `no-source` where the mod is silent (a large number of markers); (c) leave it.

The 315 against 215 ability count: op.gg and dittobase are both refused, and no higher tier states a count. We hold 318 abilities in the dex, 237 carried by present formes, 90 `unknown`. Not settled, no side picked.

## E3 rules

Written in `docs/limitations.md` ("Rules with no field (batch E)"): stat experience for Generations 1 and 2 (Smogon), Arceus effort levels (Serebii), Let's Go awakening values and happiness (Serebii). Rules only, no tables. All single source.

## E4 gen1jpn and Japanese Blue

The pinned mod (`@pkmn/mods` 0.11.2) holds `Moves` (blizzard `secondary` 30% freeze, swift `accuracy` 100, substitute `condition` code), `Conditions` (invulnerability), `Rulesets` (NC 1997 legality), `Scripts` and `Formats`. It has no pokedex, items, abilities or learnsets. Its text says "Japanese versions of Gen 1" and names no game. pkdex applies it to `red-green-japan` only (ticket 004); `blue-japan` shows the Generation 1 values. So Blue (Japan)'s Blizzard (10% or 30%) and Swift accuracy are unverified, not known to be different. No source names Blue.

## A5 pret item prices

Not built. The five tables were fetched at the pinned commits into a scratch directory, parsed with a throwaway script and compared with PokeAPI's price rows of the same games (the cached 291-row `itemPrices` table). Result:

| | Red/Blue | Gold/Silver | Crystal | Emerald | FireRed/LeafGreen |
|---|---|---|---|---|---|
| table entries with a price above 0 (before any id map) | 95 | 190 | 190 | 240 | 241 |
| PokeAPI buy price, table agrees | 4 of 4 | 3 of 3 | 3 of 3 | 8 of 8 | 7 of 7 |
| PokeAPI has no buy price, table price above 0 | 0 | 8 | 8 | 3 | 4 |

So the tables give a base price, not a shop price, and PokeAPI's null buy price means "no shop sells it". Gen 2's `$9999` is a placeholder on 38 entries. In Red and Blue, 36 of 95 priced items appear in a shop list. Details, the five schema options and the work a build would need are in [ticket 110](../tickets/110-pret-item-prices.md). No code, table, manifest entry or fixture was changed.

## Counts, fixture build

No build input changed in batch E, so the fixture build is unchanged: `no-source` markers 10,085 before and after.

