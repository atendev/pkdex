# Shipped values against Bulbapedia's list pages (ticket 129)

Checked 2026-12-23. Nothing is filled or changed by this ticket.

## What was read

Five pages, through the MediaWiki API with `createRequester` (one request every 5 seconds, client `pkdex-data-build`). No wikitext is committed.

| Page | Revision |
| --- | --- |
| List of Pokémon by catch rate | 4609622 |
| List of Pokémon by base friendship | 4634970 |
| List of Pokémon by experience type | 4522809 |
| List of Pokémon by gender ratio | 4676937 |
| List of Pokémon in Pokémon Champions | 4687806 |

Shipped values are the records of the `formes-history` step (species) and the `presence` step, at commit `a57a221`, read as `history[group]` over the top level. A species is compared in a game only if it was introduced by that game's generation and, where the game has a presence list, is present. Higher tier used for checks: PKHeX personal tables (commit `cd20cbed`), za-textport `Raw/personal_array.json` (commit `0eb14d75`, "the dump" below) and, for Yellow, `pret/pokeyellow`.

## Result by field

| Field | Result |
| --- | --- |
| Experience type | No disagreement, all games. za-textport agrees too. |
| Gender ratio | One disagreement, Oinkologne. Gold/Silver and Crystal (251 species each) match. |
| Base friendship | Disagreements in Legends: Z-A (85) and Legends: Arceus (2). |
| Catch rate | Disagreements in Legends: Z-A, Japanese Red/Green and Blue (1), Yellow (2), Sun/Moon (1), Ultra Sun/Ultra Moon (4), Scarlet/Violet (1). |
| Champions roster | No species disagreement. |

**No-source values:** none of the four fields carries a `no-source` marker in any game. Legends: Z-A, Mega Dimension and Champions get them by inheriting the top-level value, with no marker (`docs/limitations.md`, side-game inferred fields). So in those three games the page holds values that are unsourced in effect, though unmarked: Z-A and Mega Dimension catch rate and friendship (below). Mega Dimension has no history entry of its own, so it ships the same values as Legends: Z-A; all 364 of its species have a row in the dump, and the Z-A counts below apply to it. Champions has no catch rate, friendship or experience in the pages read. Colosseum and XD are already sourced and match the species table.

## Disagreements

| Game | Value | Shipped | Page | Higher tier | Supports |
| --- | --- | --- | --- | --- | --- |
| red-green-japan, blue-japan | Raticate catch rate | 127 | 90 ("prior to Generation III") | PKHeX `rb` 90, pokeyellow 90; shipped red-blue is 90 | page |
| yellow | Pikachu catch rate | 163 | 190 (163 noted as the starter's) | pokeyellow 190; PKHeX `y` 163 | tiers disagree |
| yellow | Kadabra catch rate | 96 | 100 (96 noted as after capture) | pokeyellow 100; PKHeX `y` 96 | tiers disagree |
| sun-moon | Rayquaza catch rate | 45 | 3 (note omits Sun/Moon) | PKHeX `sm` 45 | shipped |
| ultra-sun-ultra-moon | Poipole, Naganadel catch rate | 45 | 3 | PKHeX `uu` 45 | shipped |
| ultra-sun-ultra-moon | Stakataka, Blacephalon catch rate | 30 | 3 | PKHeX `uu` 30 | shipped |
| scarlet-violet | Ursaluna catch rate | 20 | 5 | PKHeX `sv` 20 | shipped |
| legends-arceus | Sneasler, Enamorus friendship | 35, 90 | 50, 50 | PKHeX `la` 35, 90 | shipped |
| scarlet-violet | Oinkologne female eighths | 0 | 4 (species-wide) | PKHeX is per forme: male 0, female 254 (all female). Neither states a species-wide value; other gender-split species ship 4 | neither: open |
| xd | Teddiursa Shadow catch rate | 120 | "Always succeeds" (a capture rule, not a number) | none | open |
| colosseum | Makuhita Shadow catch rate | 255 | "Always succeed" (255 is consistent) | none | shipped |
| legends-za, mega-dimension | catch rate, 41 species | see below | 27 agree with the dump, 14 with the shipped value | za-textport | the dump on all 41 |
| legends-za, mega-dimension | friendship, 85 species | 70 | 50 | za-textport 50 | page and the dump |

The Z-A values were compared per species on the dump's form 0. The dump's other forms differ from form 0 only for Stunfisk (form 1 friendship 50, not 70), Hoopa (form 1 friendship 50, not 100) and Greninja (form 1 gender), which a species-level field cannot hold. The Legends: Arceus catch rate table matches all 241 rows.

## Tickets to surface

| Ticket | Type | Holds because |
| --- | --- | --- |
| Fill Legends: Z-A and Mega Dimension catch rate and friendship from za-textport | task | the dump is a higher tier than the inherited value; the page agrees on 27 catch rates and all 85 friendships |
| Fix Raticate catch rate in the Japanese groups | task | PKHeX, pokeyellow, the page and the shipped red-blue value all give 90 |
| Decide the Yellow Pikachu and Kadabra catch rate | grilling | PKHeX and pokeyellow disagree |
| Decide the Oinkologne gender ratio | grilling | no tier states a species-wide value |
| Decide what Champions catch rate and friendship should ship | grilling | the values are inherited and no page or tier read gives one |

## Shadow Pokémon catch rates

The catch rate page's Colosseum and XD notes agree with `Forme.shadowPokemon` wherever both give a number. Two notes say "Always succeeds" (Teddiursa XD, shipped 120; Makuhita Colosseum, shipped 255). Eight shipped rates that differ from the species have no note. These values come from Bulbapedia's own List of Shadow Pokémon, so this is not a higher-tier check. That page was not re-read for this ticket: the shipped values are the build's cached extract of it (`shadow-pokemon`, ticket 128).

## Champions roster

Species: 254 shipped, 254 on the page, the same set. The page's intro says 231 species and 79 Megas; its tables list 254 and 85, so the intro is out of date or counts differently. Megas: 88 shipped, 85 listed; the difference is Meowstic (M and F) and Tatsugiri (three forms), each one row on the page. Forms the page lists and pkdex has no record for are cosmetic (Vivillon patterns, flower colours, Furfrou trims, Alcremie creams, Pyroar female and the like). Floette (Eternal and Mega) is "transfer only" and "event only" on the page; both ship as present.

## How to reproduce

`bun run build` on a copy of the main checkout's `.cache` fails five `presence:22-no-learnset-row` checks (blue-japan, red-blue, gold-silver, emerald, diamond-pearl), so the records were printed with `--only formes-history` and `--only presence`. The likely cause is an old PokeAPI cache; it was not checked. The five failures are learnset presence checks and do not read these four fields, but the baseline is step output, not a validated build.

## Legends: Z-A catch rate (41 species)

The dump is the higher tier, so it outranks both the page and the shipped value on every row, including the 14 where the page repeats the shipped value.

| Species | Shipped | za-textport | Bulbapedia | Page agrees with the dump |
| --- | --- | --- | --- | --- |
| ekans | 255 | 250 | 255 | no |
| bellsprout | 255 | 250 | 255 | no |
| mewtwo | 3 | 20 | 20 | yes |
| spinarak | 255 | 250 | 255 | no |
| mareep | 235 | 204 | 235 | no |
| sableye | 45 | 90 | 45 | no |
| numel | 255 | 250 | 255 | no |
| swablu | 255 | 250 | 255 | no |
| beldum | 3 | 20 | 20 | yes |
| metang | 3 | 20 | 20 | yes |
| metagross | 3 | 20 | 20 | yes |
| latias | 3 | 45 | 45 | yes |
| latios | 3 | 45 | 45 | yes |
| kyogre | 3 | 45 | 45 | yes |
| groudon | 3 | 45 | 45 | yes |
| rayquaza | 3 | 45 | 45 | yes |
| heatran | 3 | 45 | 45 | yes |
| darkrai | 3 | 45 | 45 | yes |
| patrat | 255 | 250 | 255 | no |
| watchog | 255 | 250 | 255 | no |
| audino | 255 | 250 | 255 | no |
| venipede | 255 | 250 | 255 | no |
| vanillite | 255 | 250 | 255 | no |
| cobalion | 3 | 45 | 45 | yes |
| terrakion | 3 | 45 | 45 | yes |
| virizion | 3 | 45 | 45 | yes |
| keldeo | 3 | 45 | 45 | yes |
| meloetta | 3 | 45 | 45 | yes |
| genesect | 3 | 45 | 45 | yes |
| bunnelby | 255 | 250 | 255 | no |
| zygarde | 3 | 255 | 255 | yes |
| diancie | 3 | 20 | 20 | yes |
| hoopa | 3 | 45 | 45 | yes |
| volcanion | 3 | 45 | 45 | yes |
| magearna | 3 | 45 | 45 | yes |
| marshadow | 3 | 45 | 45 | yes |
| zeraora | 3 | 45 | 45 | yes |
| meltan | 3 | 45 | 45 | yes |
| melmetal | 3 | 45 | 45 | yes |
| kleavor | 15 | 20 | 20 | yes |
| baxcalibur | 10 | 20 | 10 | no |

## Legends: Z-A base friendship (85 species)

Shipped 70; za-textport and the page both say 50: weedle, kakuna, beedrill, pidgey, pidgeotto, pidgeot, zubat, golbat, abra, kadabra, alakazam, machop, machoke, machamp, farfetchd, onix, cubone, marowak, kangaskhan, staryu, starmie, mr-mime, pinsir, aerodactyl, crobat, steelix, mawile, electrike, manectric, roselia, kecleon, budew, roserade, mime-jr, patrat, watchog, purrloin, liepard, pansage, simisage, pansear, simisear, panpour, simipour, munna, musharna, audino, throh, sawk, venipede, whirlipede, scolipede, yamask, cofagrigus, trubbish, garbodor, vanillite, vanillish, vanilluxe, emolga, bunnelby, diggersby, pancham, pangoro, furfrou, honedge, doublade, aegislash, spritzee, aromatisse, swirlix, slurpuff, binacle, barbaracle, helioptile, heliolisk, tyrunt, tyrantrum, amaura, aurorus, pumpkaboo, gourgeist, wimpod, golisopod, drampa.
