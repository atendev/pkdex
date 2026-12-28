---
type: research
blocked_by: []
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T00:55:36Z
assets: [../assets/028-aprijuice-pokebean-data.md, ../assets/028-aprijuice-pokebean-data-report.md]
---

# Aprijuice and Poke Beans food data

## Question

Which allowed source has the Aprijuice and Poké Beans food data, and how big is it compressed? Surfaced by [ticket 026](./026-cooking-data.md).

## Done when

- [x] Each has a source with licence, shape and size, or a cited reason it cannot be had

## Answer

Both come from Bulbapedia (CC BY-NC-SA 2.5; numbers, names and game text only), about 1.4 kB compressed together. Full findings: [assets/028-aprijuice-pokebean-data.md](../assets/028-aprijuice-pokebean-data.md).

- Aprijuice: Apricorn taste effects, flavor-to-stat pairs, limits, boost constants and 13 rows of taste messages, about 1 kB. Mixing is a calculation and stays out.
- Poké Beans: 15 beans, their affection, fullness, exchange and crate values, limits, and 8 species that cannot eat them, about 0.4 kB.
- Gaps: 8 taste phrases are only fragments; Bulbapedia and Serebii give no number for the Aprijuice stand price and no flavor values for its default drinks.
- Excluded: PKHeX's save layouts (not approved and not needed). pret showed no decompiled blender, so nothing was compared with the game.
