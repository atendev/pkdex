# Restaurant, café and stall food, and sandwich piece limits

Findings for [ticket 035](../tickets/035-meals-stalls-data.md), checked 2026-12-27.

## Sources and licences

| Source | Licence | What may be taken |
| --- | --- | --- |
| Bulbapedia | CC BY-NC-SA 2.5 | Numbers, official names and game text. Its own writing stays out (map Notes) |
| Serebii | No licence; approved by [ticket 016](../tickets/016-approved-no-licence-sources.md) | New numbers only, never text |
| `cecilbowen/pokemon-sandwich-simulator` | No licence | Nothing |
| `iapetos163/sv-sandwich-builder` at `c12bd53` | MIT, but its README says the data is derived from the repo above | Nothing (see Piece limits) |
| `projectpokemon/za-textport` at `0eb14d7` | MIT | No café or shop file among its 155 paths |

## The places from memory

| Place | Exists? |
| --- | --- |
| Paldea eateries and stands | Yes, 19 places with menus |
| Alola malasada shops | Yes: Hau'oli City, Royal Avenue, Malie City |
| Alola cafés | Yes: Pokémon Center Cafés |
| Kalos Juice Shoppe | Yes, in X and Y. It is gone in Legends: Z-A |
| Z-A food | Yes: 17 cafés with menus, and 4 restaurants that sell battle courses. No dish list was found on the restaurant pages |

## What exists

Sizes are gzip -9 of compact JSON cut from the page wikitext. Built records with slugs will differ.

| Kind | Shape | Rows | gzip |
| --- | --- | --- | --- |
| Paldea meals (SV) | `{name, price, currency, mealPowers[{power, type, level}], text, places[]}` | 87 dishes | about 6.2 kB (86 measured at 6.1 kB, plus Kitakami Fried Noodles) |
| Z-A café menus | `{place, menu, name, price}` | 126 rows, 51 different names | 1.1 kB |
| Z-A café effect | every item heals the party and raises the lead Pokémon's friendship. No amount is given by Bulbapedia or Serebii's [cafés page](https://www.serebii.net/legendsz-a/cafes.shtml), so the amount is a gap | 1 rule | under 0.1 kB (estimate) |
| Z-A restaurant courses | `{restaurant, courses, fee, rewards[{item, count}]}` | 4 restaurants | under 0.3 kB (estimate) |
| Kalos Juice Shoppe (XY) | `{juice, stat or friendship or level raised, price}` (the pages' Effect column is wiki prose, so only the facts), Berry pairs, Berry groups by colour, strength tables, style needed | 10 juices | 1.1 kB |
| Alola flavored malasadas (SM, USUM) | `{flavor, price, shop}`, affection numbers, the Mythic Malasada's schedule (one week, back 31 days later) and the fullness limit (level 4 or more cannot eat one) | 6 kinds | 0.2 kB |
| Alola café drinks (SM, USUM) | `{name}`, `{location, drinks[3]}`, one price (198) | 6 drinks, 15 locations (13 table rows) | 0.8 kB (measured with other-language names, so English only is smaller) |
| Alola café daily bonus (the page does not name the games) | `{day, item, beanColor, count: 12}` | 7 | 0.3 kB |

Total: about 10 kB compressed. Big Malasada is already an item (`big-malasada`); its price is a shop row.

### Z-A restaurants

| Page (revision) | Courses | Fee | Reward for success |
| --- | --- | --- | --- |
| [Restaurant Le Nah](https://bulbapedia.bulbagarden.net/wiki/Restaurant_Le_Nah) (4671807) | 3 | 3,000 | 5 Tiny Mushroom, 3 Exp. Candy S |
| [Restaurant Le Yeah](https://bulbapedia.bulbagarden.net/wiki/Restaurant_Le_Yeah) (4671808) | 5 | 15,000 | 30 Tiny Mushroom, 4 Exp. Candy M |
| [Restaurant Le Wow](https://bulbapedia.bulbagarden.net/wiki/Restaurant_Le_Wow) (4675313) | 10 | 100,000 | 10 Pearl String, 10 Exp. Candy L |
| [Sushi High Roller](https://bulbapedia.bulbagarden.net/wiki/Sushi_High_Roller_(Lumiose_City)) (4671809) | 5 | 30,000 | 2 Big Nugget, 1 Seed of Mastery |

The course trainers belong to [ticket 019](../tickets/019-trainer-records.md)'s records.

### Paldea places

From the Bulbapedia pages in [Category:Restaurants](https://bulbapedia.bulbagarden.net/wiki/Category:Restaurants) and a search for pages naming Meal Powers with a price:

| Page (revision) | Dishes |
| --- | --- |
| [Sushi High Roller](https://bulbapedia.bulbagarden.net/wiki/Sushi_High_Roller_(Paldea)) (4671799) | 10 |
| [Sugar-N-Ice](https://bulbapedia.bulbagarden.net/wiki/Sugar-N-Ice) (4671798), [Candy Fruit Stand](https://bulbapedia.bulbagarden.net/wiki/Candy_Fruit_Stand) (4671794) | 6 each |
| [Treasure Eatery](https://bulbapedia.bulbagarden.net/wiki/Treasure_Eatery) (4671802), [Every Wich Way](https://bulbapedia.bulbagarden.net/wiki/Every_Wich_Way) (4671785), [Seafood Fresco](https://bulbapedia.bulbagarden.net/wiki/Seafood_Fresco) (4671791), [Seabreeze Café](https://bulbapedia.bulbagarden.net/wiki/Seabreeze_Caf%C3%A9) (4671771), [Go-For-Broke Grill](https://bulbapedia.bulbagarden.net/wiki/Go-For-Broke_Grill) (4671787), [Barato's](https://bulbapedia.bulbagarden.net/wiki/Barato%27s) (4671784), [Gastronomie en Famille](https://bulbapedia.bulbagarden.net/wiki/Gastronomie_en_Famille) (4671786), [Jade Palace Garden](https://bulbapedia.bulbagarden.net/wiki/Jade_Palace_Garden) (4671790), [Kofu Lounge](https://bulbapedia.bulbagarden.net/wiki/Kofu_Lounge) (4671774), [Shaved Ice Stand](https://bulbapedia.bulbagarden.net/wiki/Shaved_Ice_Stand) (4671793) | 5 each |
| [Blueberry Academy Cafeteria](https://bulbapedia.bulbagarden.net/wiki/Blueberry_Academy_Cafeteria) (4671781), priced in Blueberry Points | 4 |
| [Kanto Crepes](https://bulbapedia.bulbagarden.net/wiki/Kanto_Crepes) (4671775), [Smoochurro](https://bulbapedia.bulbagarden.net/wiki/Smoochurro) (4671797) | 3 each |
| [Chic Kebab](https://bulbapedia.bulbagarden.net/wiki/Chic_Kebab) (4671783), [Ice Cream Stand](https://bulbapedia.bulbagarden.net/wiki/Ice_Cream_Stand) (4671796) | 2 each |
| Fried Noodle Stand, on [Kitakami Hall](https://bulbapedia.bulbagarden.net/wiki/Kitakami_Hall) (4664549) | 1 |

### Z-A café pages

Each is `https://bulbapedia.bulbagarden.net/wiki/<name>`: Café Bataille (4664390), Café Woof (4664132), Café Soleil (4664133), Café Cyclone (4664096), Café Introversion (4692303), Café Kizuna (4664387), Café Action! (4664389), Café Classe (4664097), Café Pokémon-Amie (4664293), Shutterbug Café (4678122), Nouveau Café (4664100), Nouveau Café (Truck No. 2) (4678456), Nouveau Café (Truck No. 3) (4678121), Café Rouleau (4664294), Café Gallant (4664295), Café Triste (4664296), Café Ultimo (4664388).

### Other pages

[Juice Shoppe](https://bulbapedia.bulbagarden.net/wiki/Juice_Shoppe) (4664396), [Malasada](https://bulbapedia.bulbagarden.net/wiki/Malasada) (4690937), [Pokémon Center Café](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Center_Caf%C3%A9) (4608794).

## Sandwich piece limits: cannot be had

"Pieces" means two numbers per filling: how many toppings one pick puts in the tray, and how many may go on the plate. Both exist for 35 fillings (about 0.4 kB compressed), but no allowed source was found to hold them.

| Checked | Result |
| --- | --- |
| Bulbapedia [Sandwich](https://bulbapedia.bulbagarden.net/wiki/Sandwich) (4668725) | Says each ingredient "provides a certain number of toppings", with no numbers. Gives the limit of ten ingredients and seasonings, which ticket 027 already ships |
| Bulbapedia [Sandwich recipe](https://bulbapedia.bulbagarden.net/wiki/Sandwich_recipe) (4212003), [Ingredient](https://bulbapedia.bulbagarden.net/wiki/Ingredient) (4612440), the Lettuce and Tomato item pages, Picnic | No piece numbers |
| Serebii [sandwich](https://www.serebii.net/scarletviolet/sandwich.shtml), [ingredients](https://www.serebii.net/scarletviolet/sandwichingredients.shtml), [picnic](https://www.serebii.net/scarletviolet/picnic.shtml) and [Lettuce](https://www.serebii.net/itemdex/lettuce.shtml) pages | No piece numbers |
| [`cecilbowen/pokemon-sandwich-simulator`](https://github.com/cecilbowen/pokemon-sandwich-simulator) | `src/data/fillings.json` has `pieces` and `maxPiecesOnDish` for 35 fillings. No licence, so it stays out |
| [`iapetos163/sv-sandwich-builder`](https://github.com/iapetos163/sv-sandwich-builder) | MIT, and `source-data/fillings.json` has the same fields, but its README says its data is derived from the unlicensed repo above. An MIT notice cannot license another person's work |
| Other repos found by a GitHub code search for `maxPiecesOnDish` | Four copies of the same data or app; none was found to have a source of its own |

The repo licences were read through the GitHub API on 2026-12-27. pret does not cover Generation 9. So this goes to `docs/limitations.md`, unless the owner approves one of these repos.

## Not checked

- The Paldea meal descriptions read as game text and were not checked against a second source. The build ticket must, as for cooking data. Z-A menus have no descriptions.
- Serebii's numbers were not compared with any Bulbapedia menu.
- Places that serve food outside the ticket's list were seen in the category and not studied: Battle Café (SwSh), Battle Buffet (SM, USUM), Mauville Food Court (ORAS), Café Cabin (Moomoo Milk, a shop price), Outskirt Stand (Colosseum, XD).
- Where each Paldea chain has its branches is on the same pages and was not counted or measured.
