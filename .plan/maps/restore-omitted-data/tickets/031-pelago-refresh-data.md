---
type: research
blocked_by: []
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T01:23:23Z
assets: [../assets/031-pelago-refresh-data.md, ../assets/031-pelago-refresh-data-report.md]
---

# Poke Pelago and Pokemon Refresh data beyond beans

## Question

Which allowed source has the Poké Pelago and Pokémon Refresh data other than Poké Beans, and how big is it compressed? Surfaced by [ticket 028](./028-aprijuice-pokebean-data.md).

## Done when

- [x] Each has a source with licence, shape and size, or a cited reason it cannot be had

## Answer

Bulbapedia (CC BY-NC-SA 2.5; numbers, names and game text only) has the data, about 4 kB compressed, or about 10 kB with Mohn's lines. Full findings: [assets/031-pelago-refresh-data.md](../assets/031-pelago-refresh-data.md).

- Poké Pelago: Isle Abeens visitors (0.5 kB), Isle Aphun items (0.3 kB), island phase constants (0.3 kB), relaxation messages (0.3 kB), Mohn's lines (5.9 kB). Aplenny berries are already covered by [022](./022-later-contest-berry-shape.md).
- The shipped Abeens encounters are nearly empty (one row per game, from PokeAPI, matching Bulbapedia after rounding), so the rest of the visitor table is a real gap.
- Pokémon Refresh: points per action, affection levels, petting effects, high-five species and affection messages, about 2.3 kB.
- Serebii checks the numbers; Bulbapedia wins where they differ.
- Cannot be had: favored and disfavored petting spots (only in Bulbapedia's own words), full lists of what calls for each care tool, numeric Aphun item chances, and Evelup drink descriptions and names beyond the Level Boost Drink.
