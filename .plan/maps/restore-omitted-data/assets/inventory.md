# Omitted data inventory

Sweep of the auto-mode tickets, `docs/limitations.md`, ADRs and part of `exceptions/`, 2026-12-27. Not every cited ticket was opened and `exceptions/` was only sampled. R/NNN = `.plan/maps/pkdex-rebuild/tickets/NNN`, A/NNN = `.plan/maps/all-generations/tickets/NNN`, L = `docs/limitations.md`.

## Named earlier

- Move, ability and item descriptions (R/016, ADR 0007); Master Ball effect redaction (R/016, `exceptions/text-redactions.json`)
- Species habitat, Gen 3 only (R/017); contest data and berry flavours (R/017)
- CAP and Custom entries (R/004, R/018); Koraidon/Miraidon ride builds and extra Minior rows (R/004, dropped by crosswalk, check for repeats)
- Dream World and older-game transfer learnsets (R/007)
- Tiers, legality, ability ratings, simulator settings (R/017)
- Item tags (R/022, largely duplicate `category`, `pocket`, `attributes`)
- Pokémon Conquest (R/020)

## Found by the sweep

- Species baby/legendary/mythical flags (R/017; check whether they shipped)
- `nfe`, `canHatch`, `mother`, `maleOnlyHidden`, `gmaxUnreleased`, `cannotDynamax`, learnset `encounters` and `eventOnly`, event `source` and `emeraldEventEgg`, `variablePower`/`variableAccuracy` (R/017)
- PokeAPI fling power and effect; `@pkmn` item `boosts`, `ignoreKlutz`, other flags (R/018, R/022)
- `abilitychange` and `moveeffectchange` prose with Emerald and Platinum splits (A/007)
- Pre-DLC patch states `gen9predlc`, `gen9dlc1`, `gen8dlc1` (A/007)
- Losing values of source conflicts (A/004, A/045)
- Shadow move effect chance 10 (A/016); type-chart status, weather, ability and Tera effects (A/017)
- Alpha moves and Pokéwalker moves (A/058; only known source Fortelle has no licence)
- Legends: Arceus `itemscarried` (A/009; A/120 may have shipped it)
- pret item price tables, need shop tables too (A/110)
- DLC item prices, 56 values (A/116)
- Paldea places: seven pages with no PokeAPI location, trainers, items, Gimmighoul, raid dens (A/112, A/113)
- Suicune Hydro Pump in Deep Colosseum, PKHeX's second Murkrow (A/128)
- BDSP gifts, trades, eggs, fossils, forms, Backlot, Solaceon Ruins, one-row towns, Honey Tree "None", rates finer than half (A/127, A/146, A/147, A/154)
- Grand Underground rates, levels, story and statue effects (A/156, A/177)
- PKHeX wild: Grand Underground slot files, static/gift/trade, raid, outbreak, GO; species/form pairs with no forme (L)
- PKHeX tables: rows repeating another forme, Gen 5 height, Gen 2 imperial height and weight (L)
- Z-A: Hoopa Unbound and Galarian Stunfisk friendship, new Mega ability slots, legacy move table (L); Plus Move multiplier and disputed variants (A/134, A/150); Speed-to-cooldown rule (A/151)
- `hpCut` for Curse and crash moves (A/184; check against A/191)
- Arceus effects no field can express, vetoed values, obscured and primed states, Spikes/Stealth Rock/Double Hit (A/114, A/141, A/169); Shadow Rush recoil and crit (A/153)
- Rules with no field: stat experience, awakening values, stat formulas, Champions Victory Point prices and gifts, snow chances, cures by move, Shaymin reversion, Grit (A/122, A/124, L)
- 26 Hisuian material texts and sprites, Sootfoot offer (A/140); 136 Arceus bag numbers with no item record (A/157)

## Gaps with no source

Listed in `.plan/maps/all-generations/assets/gaps.md` and `final-gap-report.md`: stat and name history, Colosseum and Z-A holes, Champions values, location and National Dex presence. A/014 reconciles them.
