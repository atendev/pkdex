---
type: decision
blocked_by: [115]
claimed_by:
assets: [../assets/serebii-fills-report.md]
---

# Should a DLC group take its base game's item price?

## Question

The survey (gap 3c) found 56 `item.price` values marked `no-source` for the four DLC version groups (The Isle of Armor, The Crown Tundra, The Teal Mask, The Indigo Disk). Are DLC and base prices (PokeAPI) equal wherever both are known, so that a narrow inheritance rule could fill them?

## Answer

Not established, so no rule was added and nothing was filled.

- The 56 values: 14 items per DLC group, the 12 Poké Balls PokeAPI prices in the base game (Premier, Timer, Ultra, Repeat, Luxury, Great, Nest, Dive, Quick, Net, Heal and Dusk Ball) and TM01 and TM02.
- Evidence asked for: DLC against base, both in PokeAPI. PokeAPI has no price row for any DLC group (0 rows each for the four, and for Mega Dimension). So there is no pair, and "equal wherever both are known" holds only because nothing is known. That is not evidence, so the rule was not added.
- A wrinkle for any rule: the snapshot's price is Scarlet and Violet's, but The Isle of Armor and The Crown Tundra belong to Sword and Shield. The two games disagree on the sell price of all 12 Poké Balls both price (Sword and Shield pays double, 400 against 200 for the Ultra Ball). A rule would have to name the base group per DLC group. Sword and Shield's TM01 has a buy price and TM02 none, Scarlet and Violet's TMs have a sell price only, so the TMs would stay `no-source` or need a separate decision.
- The one DLC and base pair in the data is Mega Dimension against Legends: Z-A (a different game): the Z-A dump agrees with PokeAPI on all 12 buy prices. It has no sell price. A hint only.
- Options for the user: (a) accept a rule per DLC group (Isle of Armor and Crown Tundra take Sword and Shield's row, Teal Mask and Indigo Disk take Scarlet and Violet's) for the 12 balls, with a build check and a test, and leave the TMs; (b) find a source that prices the DLC shops (no allowed one lists it); (c) leave the 56 `no-source`.
- Requests: none. Fixture build `no-source`: 9,935 before and after.

Details in [the report](../assets/serebii-fills-report.md) and [limitations](../../../../docs/limitations.md#dlc-item-prices-ticket-116-not-filled).
