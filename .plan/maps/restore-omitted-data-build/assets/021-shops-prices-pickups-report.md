# Shops, prices and items on the ground: decision report

Auto mode. Every choice below was made by the agent. None reopens ticket 012.

## Decisions

| Question | Options | Choice |
| --- | --- | --- |
| Which games a shop table is for | heading only; heading, counter title, sprite, then the page's infobox | the second, held to the games of the page's region. A table that still has none is left out and counted |
| A note that is no known condition | drop the line; ship it as unconditional; mark it | `condition.other: true`, with no words from the page |
| Currencies outside ticket 012's list | add them; leave out | left out and listed; `poke-coupon` is added, as trainers already use it |
| Gift or ground item | first word only; words of the whole row | gift, purchase, reward, trade and Berry tree wording excludes a row |
| Rows of several items, one of which appears | a row each; leave out | left out |
| Buy price where shops differ | most common; lowest; none | none, because a price is never estimated |
| DLC price | DLC shop only; DLC shop else the base game's record | the second, from ticket 012's "a game's price covers its DLC". The whole base record, sell included, is taken |
| Shop IDs | stable ID table; page name and position | page name and position; documented as able to change |
| Colorful Screw shop | wait for a Bulbapedia table; build from za-textport | za-textport, as Bulbapedia has no table. A price a page does list must match |
| Item page price tables | read; leave | not read; only shop tables price items. Listed as a gap |

| pret price check | leave out; read the item tables | read, as ticket 012 asks. It changes `Item.price` only, not the shop's own line |
| A note that names a game | drop the note; apply it to the whole table; apply it to that game | that game alone, so games with different lines get their own shop |
| A PokeAPI row with a sell price and no buy price | keep without buy; fill from the shop | filled |

## Audit

Council: claude (claude-opus-5-6) and gemini (gemini-4-neon). The gpt seat was skipped, with 17 Copilot credits left. It passed in round 2: claude 8, gemini 9.

Round 1 failed with claude 5 and gemini 6. Fixed: gifts shipped as ground items, game-named badge notes read wrongly, no pret price check, a PokeAPI row without a buy price ignoring the shop's price, `dex.shops.get('index')` returning the index, no client tests, hidden items marked "randomly hidden", recipe lines, spaces lost from page titles, two-digit badge counts.

Rebutted: missing League Point, Colorful Screw and sphere currency codes. No shop table in the saved pages uses them; the gap is in `docs/limitations.md`.

Declined: a shop line's sprite argument sets the games of a table that nothing else names games for.

## Not verified

- The extractor was written against pages saved on 2026-12-27, not a fresh read.
- `manifests/` were not rebuilt from fresh sources.
- Which rows are gifts was not checked row by row.
- The second round of fixes (more gift wordings, bullet rows) was tested but not reviewed again, being minor.
- The pret test fixture was re-read at the pinned commits, so `manifests/` will record new file hashes at the next fresh build.
