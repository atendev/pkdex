# 017 Field inventory: decision report

The ticket ran in auto mode. The main thread wrote two grilling rounds of questions, each with options and a recommendation, and a Sonnet grilling subagent answered them. A single-mode council audited the Answer with one Claude seat on Haiku. The Gemini and GPT seats were not run. The facts behind each decision were measured on @pkmn/dex 0.10.11 Gen 9 and PokeAPI GraphQL. The [grilling log](./017-field-inventory-grilling.md) lists them, and the [scripts](./017-field-inventory-scripts/) reproduce them.

Final audit verdict: APPROVE in round 4, score 9, no open problems. No minor problem was declined.

## Grilling decisions

Every decision below was recommended by the main thread and accepted by the grilling subagent unless the entry says otherwise.

### Round 1

**Q1. Forme fields and sources.** Types, base stats, abilities and `introducedIn` come from @pkmn. Weight comes from @pkmn because Low Kick and similar moves read it, with a report-only cross-check against PokeAPI. Height comes from PokeAPI, since @pkmn has none. EV yield and base experience come from PokeAPI. The 49 Legends Z-A megas have neither value in any source.
- Options: (a) leave the fields absent on those formes, each absence listed in the exceptions file with a reason; (b) copy the default forme's values; (c) fail the build until PokeAPI fills them.
- Choice: (a). ADR 0001 rules out copied values, and option (c) would block the build on an upstream gap. The subagent added that the 35 formes with @pkmn weight 0 follow the same rule, and that every weight reader must handle an absent weight.

**Q2. Species fields.** `num` and `name` come from @pkmn. Category, catch rate, growth rate, egg groups, hatch cycles, base friendship, color and shape come from PokeAPI. Habitat is dropped because it exists only through Gen 3 and is null on 639 species. The isBaby, isLegendary and isMythical flags go to Tag sources. Flavor text keeps the `[{game, text}]` shape, and Copyrighted content decides whether it ships.
- Gender ratio options: (a) @pkmn `{M, F}` decimals or `"genderless"`; (b) PokeAPI's integer with -1 for genderless; (c) `"genderless" | {female: 0..8}` in eighths.
- Choice: (c). The games store eighths, so the values are exact and need no sentinel. The subagent named the field `hatchCycles`, which replaces `hatchSteps`, because steps per cycle change by generation.

**Q3. Forme overrides of species fields.**
- Options: (a) no overrides in this snapshot, with ADR 0001 allowing an optional override field later; (b) an egg group override for the 21 event-only formes @pkmn marks `Undiscovered`; (c) a general override mechanism now.
- Choice: (a). PokeAPI keeps category, flavor text, catch rate, growth rate and friendship per species, so no source supplies a forme value. @pkmn's `Undiscovered` is a legality convention, and its mega egg groups look like data slips. `fixedGender` already covers the 22 Pikachu formes whose gender differs.

**Q4. Which entity carries Availability.**
- Options: (a) formes, moves, abilities and items store it from @pkmn, and species store none; (b) species store their default forme's value; (c) species store the best value of their formes.
- Choice: (a). The client derives "usable in Scarlet and Violet" for a species from whether any forme is `standard`. @pkmn's `Gigantamax` value on 33 G-Max moves maps to `past`. The other option was a sixth enum value. Dynamax exists only in Sword and Shield, and @pkmn already marks the Max moves `Past`, so the enum keeps five values.

**Q5. Trigger fields.** The trigger sits on the forme that is changed into, with the shape `{items?, ability?, move?, teraType?, condition?, partner?}`. Any one item is enough, and the keys combine with AND.
- Options: (a) @pkmn `required*` keys only, which leaves 63 linked formes with no trigger; (b) @pkmn plus a checked-in trigger table keyed by forme ID for the formes @pkmn leaves blank; (c) free text.
- Choice: (b). The table makes every linked forme carry a trigger, and the build checks every reference. The subagent added that `partner` appears only with `condition: fusion`, that Eternatus-Eternamax needs an entry, and that trigger items depend on Item data scope.

**Q6. Other forme fields.** The forme keeps its IDs and names, kind, region, `changesFrom`, `revertsTo`, `fixedGender`, availability, `learnsetFrom`, events, held items, appearances and `fixedMaxHp` for Shedinja. Battle-only status, canGigantamax, isMega, isPrimal and forme order are derived rather than stored. The Showdown tier and legality keys, `spriteNum` and `evolutionChain` are dropped.
- Choice: as listed. The subagent added that `fixedMaxHp`, `learnsetFrom` and `defaultAppearance` are omitted when unused.

**Q7. Held items.**
- Options: (a) a forme field `heldItems: [{item, game, rarity}]` from PokeAPI, one entry per game; (b) attach held items to encounters; (c) drop them.
- Choice: (a). PokeAPI stores held items per pokemon and version, not per encounter. The Sword and Shield hole is a coverage gap citing PokeAPI `#1697`.

**Q8. Event fields.** Events keep generation, level, moves, shiny, gender, nature, abilities, hidden ability, IVs, perfect IVs and ball. Shiny becomes `"always"` for @pkmn `true`, `"possible"` for `1`, and is absent otherwise. @pkmn's `source` and `emeraldEventEgg` are dropped, as are the learnset `encounters` and `eventOnly` keys.
- Choice: as listed.

**Q9. enhancementLevel.** It is the level at which a forme masters a move in Legends: Arceus or gets its plus version in Legends: Z-A.
- Choice: confirmed. The subagent made both rules build failures: the field outside those two version groups, and a value not above `level` on a level-up row.

**Q10. Move fields and the "Move data gaps" fog.**
- Options: (a) the full list in the Answer, which closes the fog with no new ticket; (b) a minimal set of power, accuracy, PP, type and category plus text; (c) every @pkmn key verbatim.
- Choice: (a). `statChanges` reads the `self` boosts that the old build dropped. Every non-CAP move ships, including Cut and V-create, and a missing move is an `error`. The round 1 answer kept a checked-in type-to-max-move table. Audit round 1 changed that to a derivation from @pkmn's own Max move entries, covered below.

**Q11. Ability fields.** Abilities keep `num`, availability, `effect`, `shortEffect` and raw flags. Showdown's `rating` and the handlers are dropped.
- Choice: as listed.

**Q12. Small records and names.** Types keep the damage taken from each attacking type, from @pkmn's chart. Natures keep `increased` and `decreased` from PokeAPI, and berry flavors are dropped. Games and version groups come from PokeAPI. Display names are English only. Every keyed entity carries `introducedIn`.
- Choice: as listed. The subagent noted that `introducedIn` is a fact about the entity, not a per-generation overlay.

### Round 2

The subagent raised five questions in round 1, and these became round 2. It accepted all five recommendations.

**R2-Q1. Unit of introducedIn.** Options: a generation number, a version group, or a game. Choice: a generation number from 1 to 9, from @pkmn `gen`.

**R2-Q2. Exceptions-file keying.** Options: (a) one entry per absence keyed by entity type, ID and field, plus one validator rule that excuses weight on kind `gmax`; (b) one entry per forme and field, Gmax included; (c) an allowlist with no reasons. Choice: (a). The 35 weight-0 formes are 34 Gmax formes plus Eternamax, so the Gmax rule covers 34 and Eternamax takes one entry. The subagent limited the Gmax rule to weight.

**R2-Q3. Appearance shape.** Choice: `appearances: [{id, name}]` in @pkmn `cosmeticFormes` order, plus the PokeAPI rows the crosswalk maps to appearances. The subagent added that `defaultAppearance` must be one of them.

**R2-Q4. Eternamax and Pikachu-Cosplay triggers.** Options: (a) new conditions `scripted` and `costume`; (b) "no trigger" exceptions; (c) a generic `other`. Choice: (a). The subagent required a one-line definition for each condition and a reviewed commit to add a value.

**R2-Q5. Showdown tiers and legality flags.** Options: (a) drop them and list them under Out of scope; (b) open a competitive-metadata ticket; (c) keep only `tier`. Choice: (a).

## Audit decisions

All rounds ran in single mode with one Claude seat on Haiku.

**Round 1. DISAPPROVE, score 6.**
- The missing decision report link was rebutted by the main thread, because the runner writes the report at the commit gate, after approval.
- Eternatus-Eternamax has no `changesFrom` or `battleOnly` in @pkmn, yet the kind table gives it `revertsTo`. The main thread fixed this by adding it to the trigger table, which brings the table to 64 entries.
- The 63-forme count was corrected to say all five Pikachu-Cosplay outfits fall inside @pkmn's 63.
- The seat flagged the max-move ID rule as hand-kept. The main thread replaced the checked-in table with a derivation: the one @pkmn move with `isMax: true` whose type matches, and `max-guard` for status moves.

**Round 2. DISAPPROVE, score 7.** Two minor problems, both fixed by the main thread.
- `maxMove.power` now comes from the base move's @pkmn `maxMove.basePower`, not from the Max move's placeholder 10.
- `max-moves.ts` was added as evidence. It prints 19 Max moves for 19 keys, one per type plus Max Guard.

**Round 3. APPROVE, score 8.** Before this round the main thread re-ran the counts and found that status moves have no `maxMove.basePower` and Struggle has no `maxMove`. It made `power` optional and added `max-power.mjs`. The seat then raised three minor problems, and the main thread fixed all three rather than decline them.
- The 679 and 85 counts had no script output. The script now prints them. The re-run also corrected the status count from 271 to 269, because Extreme Evoboost and Max Guard are themselves status Z and Max moves. The counts add up: 269 status base moves, 595 damaging base moves and 87 Z, Max and G-Max moves make 951 non-CAP moves.
- The Answer now states that `maxMove` is optional and when it is present.
- "Struggle can't be Dynamaxed" became "@pkmn gives Struggle no `maxMove`", which the script output shows.

**Round 4. APPROVE, score 9, no problems.** This was the confirming round after the round 3 fixes.

## Assumptions left to other tickets

- Item data scope covers every item that a trigger, held item, Z-crystal or mega stone references.
- Tag sources owns species, move and ability tags, and may derive them from raw flags.
- Copyrighted content decides whether `flavorText` ships. Move, ability and item effect text comes from @pkmn's MIT-licensed descriptions.
- Client API contract decides index fields, how derived values are exposed, and how events are keyed.
- Release and versioning decides how adding a field, such as a later forme override, is versioned.

## Map changes for the master

- Decision line: species and forme fields per source, no forme overrides, availability on formes, moves, abilities and items with Gigantamax as `past`, triggers from @pkmn plus a 64-entry table with a closed condition enum, and absent values only with exceptions.
- The "Move data gaps" fog is resolved by this ticket.
- Out of scope gains "Smogon tiers and format legality".
- No new tickets.
