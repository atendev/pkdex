---
type: task
blocked_by: [114]
claimed_by:
assets: [../assets/serebii-fills-report.md, ../assets/115-swsh-held-slot-check.py, ../assets/serebii-survey-report.md]
---

# Add Sword and Shield wild held items from Serebii

## Question

The Serebii survey found one page of Sword and Shield wild held items (217 rows). Can it join the Serebii source like the Brilliant Diamond, Shining Pearl, Scarlet and Violet lists, with the rows confirmed against PKHeX's Galar item slots, and what happens to The Isle of Armor and The Crown Tundra?

## Answer

Yes, with nine species left out and the two DLC packs unchanged.

- Page: `/swordshield/holditems.shtml`, one request (the 160th of 170). 217 rows, each a national number, a species key, an optional form icon suffix and each item with its chance in percent.
- Forms: the icon marks Alolan (`-a`) and Galarian (`-g`) forms. `heldForms` in `tables/serebii-names.json` maps the 11 number and suffix pairs to formes. The parse fails if an icon's number differs from the row's.
- Check: PKHeX's `personal_swsh` has three item slots (50%, 5%, 100%). 208 of 217 rows agree on item count, chances and item (each item key maps to one item number and back). The other nine (Lapras, Snorlax, Mew, Shuckle, Miltank, Celebi, Jirachi, Munchlax, Volcarona) carry one item in two slots and the page says 100%, which the table does not confirm. They are skipped by name (`heldSkip`) and in the coverage notes. Script: `assets/115-swsh-held-slot-check.py`.
- DLC: the page has no Isle of Armor or Crown Tundra species (highest number 879) and no DLC row. Those four games stay `not-in-sources`.
- Result: 226 rows each for Sword and Shield (208 formes), both `present` in `tables/held-item-coverage.json`. `heldItemCoverage`: `present` 33, `not-in-sources` 14. No conflict: PokeAPI has no rows for the games. One item name needed a map entry (`prettyfeather` to Pretty Wing).
- Fixture build `no-source`: 9,935 before and after. The marker count does not change, because the held item gap was a coverage status and not a per-forme marker.

Details in [the report](../assets/serebii-fills-report.md) and [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-10-sword-and-shield-wild-held-items-from-serebii-ticket-115).
