# 017 Field inventory: grilling log

Auto mode. The main thread wrote the questions and recommendations. A Sonnet grilling subagent answered them. Measurements ran on 2026-12-01 against @pkmn/dex 0.10.11 Gen 9 (CAP and Custom excluded) and PokeAPI GraphQL `v1beta2`. Scripts: [017-field-inventory-scripts/](./017-field-inventory-scripts/).

## Facts measured

- **@pkmn species entries (1,416).** Every entry has num, name, types, baseStats, abilities, weightkg, eggGroups, genderRatio, gen and isNonstandard. There is no `heightm` and no `color` in @pkmn/dex. Other keys: prevo/evos/evo* (554), forme (391), gender (381), changesFrom (232), tags (217), requiredItem(s) (148), battleOnly (126), cosmeticFormes (50), canGigantamax (41), requiredAbility (18), requiredTeraType (11), requiredMove (3), maxHP (1, Shedinja). Simulator and legality keys: tier, doublesTier, natDexTier, nfe, canHatch, mother, unreleasedHidden, maleOnlyHidden, gmaxUnreleased, cannotDynamax.
- **Triggers in @pkmn.** 174 formes carry a `required*` key. Megas and primals use requiredItem plus requiredItems (98). Castform, Cherrim, Darmanitan-Zen and others use requiredAbility (18). Rayquaza-Mega, Meloetta-Pirouette and Keldeo-Resolute use requiredMove (3). Dialga-Origin, Genesect drives and others use items and changesFrom (24), and the Arceus types use requiredItems with plates plus Z-crystals (17). The Ogerpon and Terapagos formes use requiredTeraType, and three Ogerpon formes combine it with a mask item. The 3 Z-A megas Absol-Mega-Z, Garchomp-Mega-Z and Lucario-Mega-Z have items but no battleOnly.
- **63 formes have `changesFrom` or `battleOnly` but no `required*` key.** These are every Gmax forme, the Pikachu caps, Deoxys formes, Rotom appliances, Shaymin-Sky, the Therians, Kyurem-Black/White, Zygarde-10%, Hoopa-Unbound, the Oricorio styles, Necrozma-Dusk-Mane/Dawn-Wings, and Calyrex-Ice/Shadow. Eternatus-Eternamax has neither link in @pkmn. The domain model's kind table supplies its `revertsTo`.
- **@pkmn isNonstandard values in Gen 9.** Species: std 911, Past 454, Future 49, LGPE 2. Moves: std 685, Past 207, Gigantamax 33, LGPE 13, Unobtainable 12, Future 1. Abilities: std 310, Future 6, Past 1. Items: std 249, Past 284, Future 45, Unobtainable 3. `Gigantamax` is not in the Availability enum.
- **@pkmn moves (951).** Battle fields everywhere: basePower, accuracy, pp, priority, category, type, target, flags, critRatio, desc/shortDesc (934). Structured effects: secondaries (208), self (88, 17 with boosts), boosts (72), multihit (31), drain (13), recoil (12), heal (7), ohko (4), status, volatileStatus, weather, terrain, sideCondition, selfSwitch, forceSwitch. Close Combat stores its drops in `self.boosts`, and Flame Charge stores its raise in `secondaries[].self.boosts`. zMove (829) is basePower, boost or effect. maxMove (679) is basePower only. 33 G-Max moves have `isMax` naming their species (Charizard), and Max and G-Max moves carry the placeholder basePower 10. 35 Z-moves have `isZ` naming the crystal.
- **@pkmn eventData.** 1,467 events on 524 formes. Keys: generation (all), level (all), moves (all), pokeball 920, shiny 462 (`true` means always shiny and `1` means it may be shiny), gender 329, nature 286, isHidden 186, abilities 173, ivs 117, perfectIVs 60, source 55, emeraldEventEgg 19.
- **PokeAPI pokemon (1,351).** All have height. Weight is 0 only on eternatus-eternamax. **49 rows have null base_experience and no EV yield. They are exactly the 49 Legends Z-A megas** (clefable-mega, raichu-mega-x, absol-mega-z and the rest). @pkmn has no EV yield or base experience at all.
- **@pkmn weight is 0 on 35 formes**, every Gmax forme plus Eternamax. The games list these weights as unknown.
- **PokeAPI pokemonspecies (1,025).** capture_rate, base_happiness, hatch_counter, growth_rate and shape are never null. Habitat is null on 639 (it exists only through Gen 3). Genus (category), flavor text and color exist only per species, never per forme.
- **PokeAPI pokemonitem** has 5,448 held-item rows, each with a version and a rarity.
- **Forme vs species differences in @pkmn.** Egg groups differ on 27 formes. Most are `Undiscovered` on event-only formes (Pikachu caps, Eevee-Starter, Greninja-Bond/Ash, Floette-Eternal, the Antique and Masterpiece Sinistea/Poltchageist lines). Clefable-Mega, Gardevoir-Mega and Gallade-Mega show what look like data slips. Gender differs on 22 Pikachu formes (fixed F for the cosplay line, fixed M for the caps), which `fixedGender` already covers.
- **enhancement_level** sits on Legends: Arceus and Legends: Z-A level-up rows (plus 194 Z-A reminder rows), always above the learn level. Pikachu in Legends: Arceus learns Thunderbolt at 29 with enhancement 40, and in Z-A at 25 with enhancement 28. It is the level at which the move is mastered (Legends: Arceus) or becomes a plus move (Legends: Z-A).

## Round 1
Questions sent to the grilling subagent. Each has options and the main thread's recommendation (➡️).

**Q1 Forme fields and their sources.** types, baseStats, abilities (slots `0`, `1`, `H`, `S`) and introducedIn come from @pkmn. Weight comes from @pkmn because moves such as Low Kick read it, with a report-only cross-check against PokeAPI. Height comes from PokeAPI (metres). EV yield and base experience come from PokeAPI. The 49 Z-A megas have no EV yield or base experience anywhere. Options: (a) both fields are optional, absent on exactly those formes, and each absence is an exceptions-file entry with a reason, so a new gap fails the build; (b) copy the default forme's values (ADR 0001 rejects this); (c) fail the build until PokeAPI fills them. The 35 formes with @pkmn weight 0 (Gmax, Eternamax) follow the same rule.
➡️ (a). Absent with an excuse, never 0 and never copied.

**Q2 Species fields.** num and name come from @pkmn. From PokeAPI: category (English genus), catchRate, growthRate (PokeAPI names), eggGroups (with a report-only cross-check against @pkmn), hatchCycles (`hatch_counter`, stored as cycles because steps per cycle change by generation), baseFriendship, color and shape. Habitat is dropped (Gen 3 only, null on 639). isBaby, isLegendary and isMythical go to Tag sources. Flavor text keeps its shape `[{game, text}]`, with control characters normalized, and Copyrighted content decides whether it ships. Gender ratio shape: (a) @pkmn `{M, F}` decimals or `"genderless"`; (b) PokeAPI `gender_rate` as a bare integer with -1 for genderless; (c) `"genderless" | {female: 0..8}` in eighths.
➡️ The list as given, with (c): eighths are exact, the games store them, and there's no sentinel.

**Q3 Forme overrides of species fields.** Options: (a) no overrides in this snapshot; ADR 0001 already allows adding one later as an optional field; (b) an eggGroups override for the 21 event-only formes @pkmn marks `Undiscovered`; (c) a general override mechanism now.
➡️ (a). No source gives forme-level category, flavor text, catch rate or growth rate. @pkmn's `Undiscovered` is a legality convention, and its mega egg groups look like slips. `fixedGender` already covers the gender case.

**Q4 Availability carrier.** Options: (a) formes, moves, abilities and items store it from @pkmn, and species store none (a species is usable when any forme is standard); (b) species store their default forme's value; (c) species store the best value of their formes. Also, @pkmn uses `Gigantamax` on 33 G-Max moves, which the enum lacks. Map it to `past` (Dynamax exists only in SwSh, and @pkmn already marks the Max moves Past), or add a sixth value.
➡️ (a), and map `Gigantamax` to `past`.

**Q5 Trigger fields.** The shape on the forme that is changed into: `trigger: {items?: ItemId[] (any one), ability?, move?, teraType?, condition?}`. Several keys may combine (Ogerpon-Wellspring-Tera needs its mask and Terastallizing). Sources: (a) @pkmn `required*` only, with no trigger on the 63 formes that lack one; (b) @pkmn plus a checked-in trigger table keyed by forme ID, like the kind table, for those 63 (Gracidea, Reveal Glass, DNA Splicers, Rotom appliances, Zygarde Cube, nectars, Gmax); references are validated, and a forme with `changesFrom` or `revertsTo` and no trigger fails the build; (c) free text. `condition` is a closed enum that the table grows, starting with `gigantamax` and `fusion` (with a `partner` species ID).
➡️ (b).

**Q6 Other forme fields.** Keep: id, name, formeName, sourceIds, kind, region, changesFrom, revertsTo, fixedGender, availability, learnsetFrom, events, heldItems, appearances, defaultAppearance, and `fixedMaxHp` for Shedinja's 1 HP. Not stored: battle-only (derived from revertsTo), canGigantamax (the Gmax forme's changesFrom shows it), isMega/isPrimal (kind), formeOrder (the order of the species' forme list). Dropped: tier, doublesTier, natDexTier, nfe, canHatch, mother, unreleasedHidden, maleOnlyHidden, gmaxUnreleased, cannotDynamax, spriteNum, evolutionChain (the species-chain index covers it).
➡️ As listed.

**Q7 Held items.** Options: (a) forme field `heldItems: [{item, game, rarity}]` from PokeAPI, one entry per game, with the SwSh hole recorded as a coverage gap citing PokeAPI `#1697`; (b) attach them to encounters; (c) drop them.
➡️ (a). PokeAPI stores them per pokemon and version, not per encounter. Item references must resolve, which assumes Item data scope covers every held item.

**Q8 Event fields.** Keep generation, level, moves, shiny (`"always"` for `true`, `"possible"` for `1`, absent for never), gender, nature, abilities, hiddenAbility (from isHidden), ivs, perfectIvs and ball. Drop source (Showdown-internal) and emeraldEventEgg. Also drop @pkmn learnset `encounters` (gift encounters that PokeAPI encounters cover better) and `eventOnly` (derivable from the forme having no other learn source).
➡️ As listed.

**Q9 enhancementLevel.** Meaning: the level at which the forme masters the move (Legends: Arceus) or gets its plus version (Legends: Z-A). Rule: it appears only in those two version groups, and on level-up rows it must exceed `level`. Otherwise the build fails.
➡️ Confirm.

**Q10 Move fields (and the map's "Move data gaps" fog).** From @pkmn: id, name, num, introducedIn, availability, type, category, pp, priority, target, critRatio, flags (raw @pkmn flag names; Tag sources decides tags), effect and shortEffect (@pkmn desc and shortDesc).
- `power` is absent on status moves and on moves whose @pkmn basePower is a placeholder (Max, G-Max, generic Z-moves). Variable-power moves (Low Kick) keep @pkmn's value and their desc explains it.
- `accuracy` is a number or `"always"`.
- `statChanges: [{stat, stages, target: "user" | "target", chance?}]` reads `boosts`, `self.boosts`, `secondaries[].boosts` and `secondaries[].self.boosts`. That fixes the dropped self drops.
- `ailments: [{status | volatile, target, chance?}]`, plus drain, recoil and heal as fractions, multihit, and ohko.
- `zMove: {power? | boost? | effect?}`, and `maxMove: {power, move}`, where `move` is derived from the type (Status gives max-guard). That fixes the invented max-move IDs. Z-moves name `zCrystal`, and G-Max moves name `gmaxForme`. Z, Max and G-Max moves have no zMove or maxMove.
- Every non-CAP move ships, including Unobtainable (Cut, V-create), LGPE and G-Max. That fixes the missing moves.
- Dropped: handler and simulator keys, the variablePower and variableAccuracy text, and PokeAPI contest data.
Options: (a) this list, after which the fog needs no ticket; (b) a minimal set (power, accuracy, pp, type, category) plus text; (c) every @pkmn key verbatim.
➡️ (a).

**Q11 Ability fields.** id, name, num, introducedIn, availability, effect and shortEffect from @pkmn desc, and flags (breakable, cantsuppress and the rest, raw). Showdown's `rating` and the handlers are dropped.
➡️ As listed.

**Q12 Small records and names.** Types: id, name, introducedIn, and the damage taken from each attacking type, from @pkmn's chart. Natures: id, name, increased and decreased from PokeAPI; berry flavors are dropped. Games and version groups come from PokeAPI. Items belong to Item data scope. Display names are English only in this snapshot. Every keyed entity carries `introducedIn`, which replaces `generation` so it can't be read as the value's generation.
➡️ As listed.

### Round 1 answers (grilling subagent)

All twelve recommendations were accepted (Q10 by picking option (a)), with these notes:
- Q1: absent weight on the 35 formes too. Weight readers (Low Kick and similar) must handle an absent weight.
- Q2: the field is `hatchCycles`. isBaby, isLegendary and isMythical belong to Tag sources. Flavor text shipping depends on Copyrighted content.
- Q4: "a species is usable when any forme is standard" is derived and never stored. `past` for Gigantamax describes availability, not a generation.
- Q5: `partner` is present only when `condition` is `fusion`. Eternamax needs a table or exceptions entry. Trigger `items` depend on Item data scope.
- Q6: kind and region use the CONTEXT.md vocabulary. `fixedMaxHp`, `learnsetFrom` and `defaultAppearance` are omitted when unused.
- Q9: the build fails on `enhancementLevel` outside the two version groups, or when it is not above `level` on a level-up row.
- Q10: the type-to-max-move table is a checked-in artifact. `zCrystal` is an item reference. The check that every non-CAP move ships has `error` severity.
- Q12: `introducedIn` is an entity-level fact, not an overlay.

The subagent raised five new questions: the unit of `introducedIn`, the keying of the exceptions file, the appearance shape, Eternamax's trigger, and where the dropped tiers go. These became Round 2.

## Round 2

- **R2-Q1 introducedIn.** (a) a generation number 1 to 9 from @pkmn `gen`; (b) a version group; (c) a game. ➡️ (a).
- **R2-Q2 Missing-field exceptions.** (a) one entry per absence, keyed (entity type, ID, field) in the pipeline ticket's exceptions-file format: 49 megas × 2 fields, plus Eternamax's weight. One validator rule allows an absent weight on kind `gmax`. (b) one entry per forme and field, including Gmax; (c) an allowlist with no reasons. ➡️ (a).
- **R2-Q3 Appearances.** `appearances: [{id, name}]` in @pkmn `cosmeticFormes` order, plus the PokeAPI-only rows the crosswalk maps to an appearance. `defaultAppearance: {id, name}` appears only on formes that have appearances. ➡️ Confirm.
- **R2-Q4 Eternamax and the cosplay Pikachus.** (a) add trigger conditions `scripted` (Eternamax) and `costume` (the Pikachu-Cosplay outfits); (b) "no trigger" exceptions; (c) a generic `other`. ➡️ (a).
- **R2-Q5 Showdown tiers and legality flags.** (a) drop them with no hand-off and list them under Out of scope; (b) open a new competitive-metadata ticket; (c) keep only `tier`. ➡️ (a).

### Round 2 answers (grilling subagent)

All five were accepted. Notes: the Gmax weight rule excuses weight only (checked: the 35 weight-0 formes are 34 Gmax formes plus Eternamax). `defaultAppearance` must be one of the forme's appearances. Each trigger condition gets a one-line definition, and adding a value takes a reviewed commit. The trigger schema allows `condition` alone. No new questions, so the frontier is empty.
