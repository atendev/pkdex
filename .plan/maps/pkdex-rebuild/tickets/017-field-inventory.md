---
type: grilling
blocked_by: [006-id-scheme]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:11:48Z
assets: []
---

# Field inventory per entity

## Question

For each entity in the domain model (Species, Forme, Appearance, and the related records), which fields are kept, dropped or derived, and where does each one come from? Known cases: `maxMove`, `babyTriggerItem`, EV yield, egg data. Also settle:
- the fields a Trigger carries (item, ability, move or condition)
- which entity carries the Availability field
- whether a forme may override a species field, and which ones

Evidence: [004 report](../assets/004-domain-model-report.md), [ADR 0001](../../../../docs/adr/0001-species-and-forme-split.md), [CONTEXT.md](../../../../CONTEXT.md).

## Answer

Decided in auto mode. The main thread wrote two grilling rounds and a Sonnet grilling subagent answered them. Facts were measured on @pkmn/dex 0.10.11 Gen 9 and PokeAPI GraphQL. The facts, questions and answers are in the [grilling log](../assets/017-field-inventory-grilling.md), the scripts are in [017-field-inventory-scripts/](../assets/017-field-inventory-scripts/), and the full reasoning is in the [decision report](../assets/017-field-inventory-report.md).

**Rules for every record.**
- Each keyed entity carries `id`, `name` (English display name), `sourceIds` and `introducedIn`.
- `introducedIn` is a generation number from 1 to 9, taken from @pkmn `gen` (PokeAPI when @pkmn lacks the entity). It replaces `generation` so it can't be read as the generation of the values.
- Display names are English only in this snapshot.
- A field that has no source value is never written as 0, null, `{}` or a copy of another record. A required field may be absent only with an exceptions-file entry keyed (entity type, ID, field), with a reason and the date added, in the pipeline ticket's format. A new absence fails the build, and a stale entry is reported.

**Species** (one per National Dex entry).

| Field | Source |
|---|---|
| `num`, `name` | @pkmn |
| `category` | PokeAPI English genus |
| `catchRate`, `baseFriendship` | PokeAPI `capture_rate`, `base_happiness` |
| `growthRate` | PokeAPI growth rate name |
| `eggGroups` | PokeAPI, with a report-only cross-check against @pkmn's base entry |
| `hatchCycles` | PokeAPI `hatch_counter`. Stored as cycles because steps per cycle change by generation, so the old `hatchSteps` is replaced. |
| `genderRatio` | `"genderless"` or `{female: 0..8}` in eighths, from PokeAPI `gender_rate` |
| `color`, `shape` | PokeAPI |
| `flavorText` | `[{game, text}]` from PokeAPI, with control characters normalized. Copyrighted content decides whether it ships. |
| `formes` | the species' formes in @pkmn `formeOrder` |

Dropped: `habitat` (Gen 3 only, null on 639 species), `spriteNum` (the sprite model replaces it) and `evolutionChain` (the species-chain index covers it). The isBaby, isLegendary and isMythical flags go to Tag sources, and species tags are that ticket's call. Species store no availability. "Usable in Scarlet and Violet" means any forme is `standard`, which the client derives.

**Forme.**

| Field | Source |
|---|---|
| `types`, `baseStats`, `abilities` (slots `0`, `1`, `H`, `S`) | @pkmn |
| `weight` (kg) | @pkmn, because battle mechanics read it, with a report-only cross-check against PokeAPI |
| `height` (m) | PokeAPI. @pkmn/dex has no height. |
| `evYield`, `baseExperience` | PokeAPI `effort` and `base_experience` |
| `formeName`, `kind`, `region`, `changesFrom`, `revertsTo`, `fixedGender` | the domain model's rules (kind table, @pkmn links) |
| `availability` | @pkmn `isNonstandard` |
| `trigger` | see below |
| `fixedMaxHp` | @pkmn `maxHP`. Only Shedinja has it. |
| `learnsetFrom` | the learnset model |
| `events` | @pkmn `eventData`, see below |
| `heldItems` | `[{item, game, rarity}]` from PokeAPI `pokemonitem`, one entry per game |
| `appearances`, `defaultAppearance` | `[{id, name}]` in @pkmn `cosmeticFormes` order, plus the PokeAPI rows the crosswalk maps to appearances. Both appear only on formes with appearances, and `defaultAppearance` must be one of them. |

- **Known absences.** The 49 Legends Z-A megas have no EV yield or base experience in any source, so those 98 values are absent with exceptions entries. Weight is absent on the 34 Gmax formes, where the games list it as unknown, and one validator rule excuses weight (and only weight) on kind `gmax`. Eternatus-Eternamax's weight is absent through one exceptions entry. Weight readers must handle an absent weight.
- **Held items.** The SwSh held-items hole is a coverage gap citing PokeAPI `#1697`.
- **Not stored, derived instead.** Battle-only status (`revertsTo` is set), canGigantamax (a Gmax forme's `changesFrom`), isMega and isPrimal (`kind`), and forme order (list order).
- **Dropped.** tier, doublesTier, natDexTier, nfe, canHatch, mother, unreleasedHidden, maleOnlyHidden, gmaxUnreleased, cannotDynamax, and @pkmn learnset `encounters` and `eventOnly`.

**No forme overrides of species fields in this snapshot.** No source gives a forme its own category, flavor text, catch rate, growth rate or friendship, because PokeAPI keeps those per species. @pkmn's egg groups differ on 27 formes, but 21 of them are the `Undiscovered` legality convention for event-only formes, and the mega values (Clefable-Mega `Field`) look like slips. `fixedGender` already covers gender formes. ADR 0001 still allows an optional override field later without breaking readers.

**Availability.** Formes, moves, abilities and items store it, from @pkmn Gen 9 `isNonstandard`. @pkmn's `Gigantamax` value (33 G-Max moves) maps to `past`, because Dynamax exists only in Sword and Shield and @pkmn already marks the Max moves `Past`. The enum keeps its five values.

**Trigger.** A trigger sits on the forme that is changed into, which is any forme with `changesFrom` or `revertsTo`.
- **Shape.** `{items?: ItemId[], ability?, move?, teraType?, condition?, partner?}`. Any one of the `items` is enough (Arceus accepts a plate or a Z-crystal). Keys combine with AND (Ogerpon-Wellspring-Tera needs its mask and Terastallizing). `condition` alone is valid. `partner` is a species ID and appears only with `condition: fusion`.
- **Sources.** @pkmn `requiredItem`, `requiredItems`, `requiredAbility`, `requiredMove` and `requiredTeraType` cover 174 formes. A checked-in trigger table keyed by forme ID, like the kind table, covers the 63 formes @pkmn leaves blank: Gracidea, Reveal Glass, DNA Splicers, Rotom appliances, Zygarde Cube, nectars, Prison Bottle, N-Solarizer and N-Lunarizer, Reins of Unity, Gmax, and the five Pikachu-Cosplay outfits (all in @pkmn's 63). The table also covers Eternatus-Eternamax, which @pkmn doesn't link at all: the domain model's kind table gives it `revertsTo: [eternatus]`, so it is a linked forme and needs a trigger like the rest. That makes 64 table entries.
- **Conditions.** `condition` is a closed enum, and adding a value takes a reviewed commit. It starts as:
  - `gigantamax`: Gigantamaxing in battle.
  - `fusion`: fusing with the `partner` species.
  - `scripted`: the game changes the forme in a story battle (Eternamax).
  - `costume`: an outfit change outside battle (Pikachu-Cosplay's five outfits).
- **Validation.** Every reference is checked. A linked forme with no trigger fails the build.

**Events** (Event distribution). Each event carries `generation`, `level`, `moves`, `shiny` (`"always"` for @pkmn `true`, `"possible"` for `1`, absent for never), `gender`, `nature`, `abilities`, `hiddenAbility`, `ivs`, `perfectIvs` and `ball`. @pkmn's `source` and `emeraldEventEgg` are dropped.

**enhancementLevel** (learn records) is the level at which the forme masters the move (Legends: Arceus) or gets its plus version (Legends: Z-A). Pikachu learns Thunderbolt at 29 and masters it at 40 in Legends: Arceus, and learns it at 25 with the plus version at 28 in Z-A. The build fails if it appears outside those two version groups, or if it is not above `level` on a level-up row.

**Move** (all from @pkmn).
- **Battle fields.** `num`, `availability`, `type`, `category`, `pp`, `priority`, `target`, `critRatio`, and `flags` (raw @pkmn flag names; Tag sources decides any tags drawn from them).
- **Text.** `effect` and `shortEffect` come from @pkmn `desc` and `shortDesc`.
- **Power.** `power` is absent on status moves and where @pkmn's basePower is a placeholder: Max and G-Max moves (10) and generic Z-moves (1). Variable-power moves keep @pkmn's value, and their effect text explains it.
- **Accuracy.** A number, or `"always"`.
- **Stat changes.** `statChanges: [{stat, stages, target: "user" | "target", chance?}]` reads `boosts`, `self.boosts`, `secondaries[].boosts` and `secondaries[].self.boosts`.
- **Other effects.** `ailments: [{status | volatile, target, chance?}]`, plus `drain`, `recoil` and `heal` as fractions, `multihit` and `ohko`.
- **Z and Max.** `zMove: {power? | boost? | effect?}`. `maxMove` is optional and present only on non-CAP base moves (not Z, Max or G-Max) that are status moves or have an @pkmn `maxMove`. Its shape is `{power?, move}`, where `move` is derived from @pkmn: the one move with `isMax: true` whose type matches (19 such moves, one per type plus Max Guard, all unique), and `max-guard` for every status move. There is no hand-kept table ([max-moves.ts](../assets/017-field-inventory-scripts/max-moves.ts) prints 19 moves for 19 keys, and [max-power.mjs](../assets/017-field-inventory-scripts/max-power.mjs) prints the power counts below). `power` is the base move's @pkmn `maxMove.basePower`, not the Max move's placeholder. It is present on 594 of the 595 damaging non-CAP base moves (all but Struggle), and absent on the 269 status base moves, which map to Max Guard (Max Guard has no power). @pkmn gives Struggle no `maxMove`, so it carries none. Z-moves name their `zCrystal` and G-Max moves their `gmaxForme`. Z, Max and G-Max moves carry no `zMove` or `maxMove`, though @pkmn gives 85 of these 87 a `maxMove.basePower` (679 non-CAP moves have one in all, and 269 + 595 + 87 = 951 non-CAP moves).
- **Coverage.** Every non-CAP @pkmn move ships, including Unobtainable (Cut, V-create), LGPE and G-Max. A missing move is an `error`.
- **Dropped.** Handler and simulator keys, the `variablePower` and `variableAccuracy` strings, and PokeAPI contest data.

**Ability.** `num`, `availability`, `effect` and `shortEffect` (@pkmn `desc` and `shortDesc`), and raw `flags`. Showdown's `rating` and the handlers are dropped.

**Small records.**
- **Type:** the damage taken from each attacking type, from @pkmn's chart.
- **Nature:** `increased` and `decreased` from PokeAPI. Berry flavors are dropped.
- **Games and version groups** come from PokeAPI.
- Items belong to Item data scope.

**Move data gaps (map fog), now resolved.** The Move fields above fix all three named gaps: `statChanges` reads the `self` boosts, max-move IDs come from @pkmn's own Max move entries instead of a `max-` + name slug, and every non-CAP move ships. No new ticket is needed.

**Assumptions for the open tickets.**
- Item data scope covers every item that a trigger, held item, Z-crystal or mega stone references.
- Tag sources owns species, move and ability tags, and may derive them from raw `flags`.
- Copyrighted content decides whether `flavorText` ships. Move, ability and item effect text comes from @pkmn's MIT-licensed prose, not from game text.
- Client API contract decides index fields, how derived values (battle-only status, species availability) are exposed, and how events are keyed. This ticket only fixes what is stored.
- Release and versioning decides how adding a field (such as a later forme override) is versioned.

**Excluded.**
- Smogon tiers and format legality (out of scope).
- Forme overrides.
- Species-level availability.
- Placeholder or copied values.
- Free-text triggers.
- `hatchSteps`.
- Habitat.
- Non-English names.

## Handoff

Branch `t3/field-inventory-auto-mode`, last work SHA `14101a2` (the handoff commit sits on top).

**Done.** Two grilling rounds with the Sonnet subagent, and the frontier is empty. The `## Answer` above is complete. Audit (single-mode, Claude seat on haiku): round 1 DISAPPROVE 6, round 2 DISAPPROVE 7.
- Round 1 problems: the missing report link was rebutted (the report is written at the gate), the Eternamax link and the 63-forme count were fixed, and the max-move ID now comes from @pkmn.
- Round 2 problems were both minor and fixed in `14101a2`: `maxMove.power` comes from the base move's @pkmn `maxMove.basePower`, and `max-moves.ts` was added as evidence.

**Left, in order.**
1. Audit round 3 (the last round is 5). Send the seat the `14101a2` hunks and its two round-2 rows marked fixed.
2. On APPROVE, write `assets/017-field-inventory-report.md` from the grilling log and this audit history, then run unslop on it.
3. Run the timing close, delete this section, commit, and push without forcing. Do not open a PR or start CI.
4. Report back to the master:
   - Decision line: "Field inventory per entity: species and forme fields per source, no forme overrides, availability on formes/moves/abilities/items with Gigantamax as past, triggers from @pkmn plus a 64-entry table with a closed condition enum, absent values only with exceptions."
   - Move data gaps fog: resolved here.
   - Out of scope: add "Smogon tiers and format legality".
   - Surfaced tickets: none.

**Read first.** This ticket's Answer, then `assets/017-field-inventory-grilling.md`.
