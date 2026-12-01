# pkdex rebuild spec

This is the settled rebuild spec, the destination of the [pkdex rebuild map](./map.md). It gathers the Answers of the resolved tickets into one implementation order. It makes no new decisions. Each section cites the ticket that decided it, and the ticket's Answer and decision report hold the full reasoning and evidence. Where two Answers disagree, the spec names the open ticket that settles it and does not pick a side.

Ticket links are relative to this folder. A section line such as "Source: [Domain model](./tickets/004-domain-model.md)" means every rule in that section comes from that ticket unless a line cites another.

## 1. Scope and ground rules

Source: [map Notes](./map.md#notes).

- **Snapshot.** The data is a Gen 9 snapshot. The dataset declares its snapshot generation (9) once. Records hold latest-known values: Gen 9 values, or the last values for entities absent from Gen 9 ([Domain model](./tickets/004-domain-model.md)).
- **Per-gen room.** Per-gen values arrive later as generation overlays: sparse whole-field replacements keyed by (entity, generation). They can target any entity, including species, formes, moves, abilities, items and the type chart. No field may encode a generation, and every gen-variable field must be replaceable as a whole value. Building overlays is out of scope ([Domain model](./tickets/004-domain-model.md)).
- **Breaking changes.** The schema may break freely. Nothing depends on pkdex yet, and the version stays 0.x until this spec is implemented.
- **Source policy.** @pkmn (Showdown) supplies battle data. PokeAPI supplies game data. Bulbapedia is dropped ([Bulbapedia dependency audit](./tickets/001-bulbapedia-dependency.md)).
- **Out of scope.** Building per-gen values, full per-game fidelity, Smogon tiers and format legality ([Field inventory](./tickets/017-field-inventory.md)), publishing the release itself, and implementing this spec (it follows the map).

### 1.1 Bug fixes that need no decision

These may land on their own commits at any time ([map Notes](./map.md#notes)):

- learnset `E` decoded as `event`, `R` as `reminder`, `D` as `form-change` (`scripts/build/learnsets.ts:21-31`)
- the `-ice` suffix rule (`scripts/build/supplement.ts:22`)
- the "Erattic" typo
- the `gimmmighoul-coins` typo
- item tags loaded without `await` (F-07, fixed during [Item tags](./tickets/022-item-tags.md))
- `Dex.load()` in the README

## 2. Sources

### 2.1 Bulbapedia is dropped

Source: [Bulbapedia dependency audit](./tickets/001-bulbapedia-dependency.md).

- Bulbapedia fed one step, `buildEvolutionSupplement` (`evolutions.ts:135-210`). That step and `cheerio` leave the build, which removes 1,080 requests and stops CC BY-NC-SA text shipping in an MIT package.
- PokeAPI's `pokemonevolution` rows (`required_pokemon_form`, `evolved_pokemon_form`, `versiongroup`, `region`, party, trade and used-move fields) and @pkmn's forme-level `prevo` and MIT `evoCondition` replace it. @pkmn serves as the cross-check and as the source of description text.
- The cost is freshness only: after a new game, Bulbapedia usually lists evolutions before PokeAPI's CSVs do.

### 2.2 PokeAPI access

Source: [PokeAPI coverage and limits](./tickets/002-pokeapi-coverage.md).

- PokeAPI GraphQL supplies the whole snapshot. Every table caps silently at 100,000 rows, so every query pages with `order_by: {id: asc}` plus `limit`/`offset`, and the fetch checks the row total against `_aggregate.count`.
- GraphQL allows 100 calls per hour per IP and resets daily at 01:00 UTC. A full snapshot fits in about 30 calls. Live REST is never better per dataset. The api-data repo clone is the fallback with no limits.
- Encounters exist for Gen 1 through Sword/Shield (with DLC). ORAS is partial. BDSP, Legends: Arceus, Scarlet/Violet (and DLC), Legends: Z-A, Mega Dimension and Champions have zero rows.
- Learnsets are per PokeAPI `pokemon` row, so regional and battle forms have their own. Cosmetic-only forms and Gigantamax do not.
- A sprite key is null exactly when the file is missing from the sprites manifest (`pokeapi.github.io/sprites/manifest.json.gz`), so no HEAD checks are needed.
- Change detection: `GET /api/v2/meta` (`hash`, `deploy_date`). GraphQL has no version signal and lagged REST for about 3 days in November 2026, so also check the api-data GraphQL reload workflow.

### 2.3 Full learnset fetch

Source: [Fetch the full PokeAPI learnset set](./tickets/005-full-learnset-fetch.md).

- PokeAPI has 665,810 `pokemonmove` rows covering 834 moves, fetched in 16 GraphQL calls (count, 14 pages of 50k, one lookup). `fetchLearnsetSupplements` already pages through `gqlPaged`.
- 1,317 of 1,351 PokeAPI `pokemon` rows have moves, and all 1,025 species are covered. The 34 without moves are all `-gmax`. Megas and default forms whose suffix pkdex used to drop (`deoxys-normal`, `giratina-altered`) are resolved by the ID crosswalk (section 5).
- 11 of 13 declared methods have rows. `train` exists only in `champions`. `order` and `enhancement_level` carry data and are modelled in section 7.
- 27 of 32 version groups have rows. The five DLC groups have none.
- In the old format the merged file would be 169 MB pretty, so no full data rebuild runs before the learnset model of section 7 is implemented.

## 3. Licensing and copyrighted content

### 3.1 Licensing research

Source: [Data licensing for redistribution](./tickets/003-data-licensing.md). This is not legal advice. Fair use, EU database rights and jsDelivr's terms were not settled.

- Code stays MIT. PokeAPI data (BSD-3) and @pkmn data (MIT) may be redistributed, including commercially, when their copyright notices and license texts ship with the package.
- Bulbapedia is CC BY-NC-SA 2.5, which cannot sit under MIT. Its evolution strings are rewritten as pkdex's own structured fields (section 8), and Bulbapedia is credited only as a reference.
- Flavor text, some item text and all sprites belong to Nintendo, Creatures, Game Freak and TPC, with no license. They ship by tolerance, with a copyright line, a trademark line and a "not affiliated, at your own risk" disclaimer.
- Blockers for a public package or CDN: labelling all data MIT, shipping copied Bulbapedia prose, re-hosting sprite images, and charging for access.
- The LICENSE holder ("NateDev" vs author "aten.dev") is the owner's call.

COPYRIGHT_016_PLACEHOLDER

## 4. Domain model

Source: [Domain model and vocabulary](./tickets/004-domain-model.md). The terms are in [CONTEXT.md](../../../CONTEXT.md) and the field split is [ADR 0001](../../../docs/adr/0001-species-and-forme-split.md).

### 4.1 Entities

- **Species** is one National Dex entry.
- **Forme** is a variant that @pkmn models as its own non-cosmetic entry. The default forme counts as one.
- **Appearance** is a visual-only variant. It has no record of its own, only an entry in its forme's list. It has an ID unique within its owning forme, a display name, and nothing battle-related.
- "Pokémon" is not a record name. A flat Pokémon record, a sparse override-only forme, copying species fields onto formes, and cosmetic variants as full records are all excluded.
- **Games.** Game is one release, Version group is the PokeAPI grouping, and Generation is 1 to 9.

### 4.2 Default forme

- Each species has exactly one default forme. It takes the species ID string, and species and formes keep separate namespaces.
- Its display forme name comes from @pkmn `baseForme` ("Altered", "Midday"). When `baseForme` is empty, so is the name (Urshifu, Basculin).

### 4.3 Which variants are formes

@pkmn decides.

- **Formes:** regional, mega, primal, gmax, totem, gender (Meowstic-F), battle-only transformations, the 49 Z-A megas, the LGPE partners, the Pikachu caps, the Arceus and Silvally types, and the Squawkabilly and Tatsugiri colours. Every forme gets its own data, and nothing is copied from the default forme. The Pikachu caps stay formes with no exceptions table.
- **Appearances:** @pkmn `cosmeticFormes` (Unown letters, Vivillon, Alcremie, Gastrodon East, Minior core colours).
- **PokeAPI-only rows** map to an appearance or are dropped, through the explicit crosswalk of section 5.4. PokeAPI's per-colour meteor rows (`minior-orange-meteor` and the rest) and the Koraidon/Miraidon builds are dropped. Minior-Meteor is a battle-only forme from @pkmn, and the six core colours are appearances of Minior.
- **Excluded:** CAP and Custom entries (`xerneas-neutral`).

### 4.4 Classification

- **Kind.** Each forme has one kind: `default`, `regional`, `gender`, `mega`, `primal`, `gmax`, `totem`, `transformation` or `alternate`. A table keyed by @pkmn forme name assigns it. Substring rules are not used.
- **Region.** A separate `region` field records the region (Darmanitan-Galar-Zen is kind `transformation` with region `galar`).
- **Links.** `changesFrom` comes from @pkmn `changesFrom`. `revertsTo` comes from @pkmn `battleOnly` and is an array, because Necrozma-Ultra reverts to two formes.
- **Battle-only.** A forme is battle-only exactly when `revertsTo` is set. Every mega, primal and Gmax forme is battle-only. For Gmax formes that only have `changesFrom` (Charizard-Gmax and others), the build derives `revertsTo = [changesFrom]`. Eternatus-Eternamax has neither field, so the kind table lists its revert target.
- **Trigger.** The item, ability, move or condition that changes a forme. Its fields are in section 6.3.

### 4.5 Field ownership

Source: [ADR 0001](../../../docs/adr/0001-species-and-forme-split.md) via [Domain model](./tickets/004-domain-model.md). Section 6 gives the full field inventory.

- **Species-only fields:** dex number, name, category, catch rate, growth rate, egg groups, hatch cycles, base friendship, gender ratio and species tags. (The Domain model Answer also listed flavor text. [Copyrighted content](./tickets/016-copyrighted-content.md) later dropped it, see section 3.2.)
- **Forme fields:** types, base stats, abilities, height, weight, EV yield, base experience, introduced generation, kind, region, links and `fixedGender`. Every forme holds all of them.
- **Rules.** `fixedGender` must be a gender the species ratio allows, so a genderless species has none. A required forme field with no source value fails the build. The build never writes a placeholder.
- A forme override of a species field may be added later as an optional field.

### 4.6 Availability

- One enum is shared by species, formes, moves, abilities and items: `standard`, `past`, `future`, `lgpe`, `unobtainable`. ([Field inventory](./tickets/017-field-inventory.md) puts it on formes rather than species, see section 6.1.)
- It mirrors @pkmn Gen 9 `isNonstandard`. `standard` means usable in Scarlet/Violet.
- All Future content ships, flagged `future`. That covers the 49 megas plus their abilities, moves and mega stones, so references resolve. Today's build drops Future moves and abilities; that changes.

## 5. ID scheme

Source: [Canonical ID scheme](./tickets/006-id-scheme.md). Terms are in [CONTEXT.md](../../../CONTEXT.md) under "Identity".

### 5.1 Format and `toId`

- pkdex owns its IDs. Every ID matches `^[a-z0-9]+(-[a-z0-9]+)*$` and is never all digits.
- One exported function, `toId(name)`, derives them: strip accents (NFD), lowercase, `♀` → `-f`, `♂` → `-m`, drop `' ’ . : % ( )`, turn whitespace and commas into `-`, drop any other character outside `[a-z0-9-]`, collapse and trim dashes.
- `toId` runs on the @pkmn display `name`, never on the Showdown `id`. A Showdown id found in source data (learnset keys, `prevo`, `changesFrom`, `battleOnly`) is first resolved with `Dex.*.get(id)`.
- Fixture tests pin it: `Nidoran-F` → `nidoran-f`, `Farfetch'd` → `farfetchd`, `Flabébé` → `flabebe`, `Mr. Mime` → `mr-mime`, `Type: Null` → `type-null`, `Zygarde-10%` → `zygarde-10`, `As One (Glastrier)` → `as-one-glastrier`.

### 5.2 Who owns an ID

- If @pkmn has the entity, its ID is `toId(@pkmn name)`. Otherwise it is the PokeAPI name verbatim, checked against the charset. This rule names things only. Which source supplies a field's value is section 6.
- "@pkmn has it" is defined per table: species, formes, moves, abilities, items, types and natures. Egg groups are the distinct values in @pkmn species data.
- Types (with `stellar`), natures and egg groups (`human-like`, `water-1`, `field`, `undiscovered`) take @pkmn names. Locations, location areas, games, version groups, growth rates and Pokédexes ([Pokédex coverage](./tickets/020-pokedex-coverage.md)) take PokeAPI names.
- PokeAPI types `unknown` and `shadow` are crosswalk `drop` entries. A PokeAPI egg group with no @pkmn counterpart needs an explicit entry.

### 5.3 Formes and appearances

- A forme ID is `toId` of the @pkmn forme name: `raichu-alola`, `charizard-mega-x`, `tauros-paldea-combat`, `urshifu-rapid-strike-gmax`, `raticate-alola-totem`. The default forme's ID is the species ID (`giratina`). Regional tags follow @pkmn: `alola`, `galar`, `hisui`, `paldea`.
- Each forme record stores its `species` ID, which is authoritative. The build asserts every forme ID equals its species ID or starts with `<species-id>-`.
- Typed Hidden Power: @pkmn lists 17 entries under the one id `hiddenpower`. The build dedupes moves by @pkmn id and ships one `hidden-power`.
- An appearance ID is `toId` of the @pkmn cosmetic suffix: `Unown-Exclamation` → `exclamation`, `Vivillon-Icy Snow` → `icy-snow`, `Gastrodon-East` → `east`. It is unique within its forme, and a reference is the pair (forme ID, appearance ID).
- All 13 Gen 9 cosmetic owners are default formes, so appearances attach to the default forme. The forme itself is the default look. There is no appearance record for it, and no appearance ID may equal `toId(baseForme)` (`meadow`, `a`). If @pkmn ever lists the base look in `cosmeticFormes`, the build drops that entry with a stated reason.

### 5.4 Namespaces, references and source IDs

- Each entity type has its own namespace. A reference field holds a bare ID, and the field's type names the target table (`moves: MoveId[]`). There are no typed prefixes. Learnset keys are forme IDs.
- Each record ships `sourceIds`:
  - `showdown`: the @pkmn id. Required on every entity built from @pkmn, appearances included (`vivillonicysnow`).
  - `pokeapi`: the one PokeAPI name it matched, from the fitting resource: species → `pokemon-species`, forme → `pokemon`, appearance → `pokemon-form`, other entities → the resource with the same name. A species and its default forme can differ (`giratina` and `giratina-altered`). It is absent when no PokeAPI row exists, as for Z-crystals.
- References never use source IDs. Lookup by source ID is in section 14.

### 5.5 Crosswalk

- @pkmn rows use the identity rule. PokeAPI rows use an exact name match, else an entry in a checked-in crosswalk table. There are no suffix-stripping rules and no fuzzy fallback.
- Entry kinds:
  - `map`: the row becomes an ID (`giratina-altered` → `giratina`, `vice-grip` → `vise-grip`).
  - `appearance`: the row becomes a (forme, appearance) pair (`minior-orange` → `minior`/`orange`).
  - `merge`: several rows become one ID, with exactly one primary for `sourceIds.pokeapi` (the Z-move `--physical` and `--special` rows).
  - `split`: one row becomes several IDs (`embody-aspect` becomes the four `embody-aspect-*` abilities).
  - `drop`: a reason is required. A drop can be a single row or a predicate ("ability id > 10000: Conquest-only", "move id > 10000: Shadow moves"). A predicate can only drop, never rename.
- Closed resources: `pokemon`, `pokemon-species`, `pokemon-form`, `move`, `ability`, `type`, `nature` and `egg-group`, plus `pokedex` ([Pokédex coverage](./tickets/020-pokedex-coverage.md)). Every PokeAPI row of a closed resource must match exactly or have an entry, or the build fails.
- `item`: the ID scheme left it open until the item scope was decided. [Item data scope](./tickets/018-item-data-scope.md) ships every PokeAPI item row, with a crosswalk of 31 renames and one merge; section 6.5 has the detail.
- Checks: an entry or predicate that matches no source row fails as stale; `sourceIds.pokeapi` is unique across records of one type, except `split` targets; a `merge` has exactly one primary.

### 5.6 Referential integrity

- After every phase has run, a referential-integrity pass checks every reference field against its target table: `species`, `prevo`, `evos`, `changesFrom`, `revertsTo`, evolution edges, learnset forme keys and move IDs, ability and item references, and appearance pairs. It reports every failure at once.
- Rows dropped on purpose are `drop` entries and never reach this pass.

### 5.7 Stability and legacy code

- IDs follow the source. A rename at @pkmn, including a display-name fix, changes the ID.
- Each build writes an ID diff (added and removed per type) against the previous snapshot as an artifact. The diff never fails the build. Section 16 says what a removal means for versioning.
- Deleted, not repaired: `slugify`, `deSlugify`, `toSlug`, `showdownSlugify`, `SHOWDOWN_SLUG_OVERRIDES`, `DEFAULT_FORM_SUFFIXES`, `POKEAPI_SLUG_MAP` and `normalizeSlug`. No other code may derive an ID by string manipulation, and a `toId` lint in the pipeline enforces it (section 12).
- Sprite file keys come from PokeAPI sprite fields (section 9), never from IDs.
- Excluded: Showdown ids and PokeAPI names as canonical IDs, a composite `{species, forme}` key, global appearance IDs, typed ID prefixes, suffix-stripping, 17 Hidden Power records, and a frozen renames table before 1.0.

## 6. Records and fields

Source: [Field inventory per entity](./tickets/017-field-inventory.md) unless a line cites another ticket. Scripts and counts are in [017-field-inventory-scripts/](./assets/017-field-inventory-scripts/).

### 6.1 Rules for every record

- Each keyed entity carries `id`, `name` (English display name), `sourceIds` (section 5.4) and `introducedIn`.
- `introducedIn` is a generation number from 1 to 9, from @pkmn `gen` (PokeAPI when @pkmn lacks the entity). It replaces `generation`, so it can't be read as the generation of the values.
- Display names are English only in this snapshot.
- A field with no source value is never written as 0, null, `{}` or a copy of another record. A required field may be absent only through an exceptions-file entry keyed (entity type, ID, field), with a reason and the date added (format in section 12.4). A new absence fails the build, and a stale entry is reported.
- `availability` (section 4.6) is stored on formes, moves, abilities and items, from @pkmn Gen 9 `isNonstandard`. @pkmn's `Gigantamax` value (33 G-Max moves) maps to `past`. Species store no availability: a species is usable in Scarlet/Violet when any of its formes is `standard`, and the client derives that.
- No forme overrides of species fields ship in this snapshot. ADR 0001 still allows an optional override field later.

### 6.2 Species

| Field | Source |
|---|---|
| `num`, `name` | @pkmn |
| `category` | PokeAPI English genus |
| `catchRate`, `baseFriendship` | PokeAPI `capture_rate`, `base_happiness` |
| `growthRate` | PokeAPI growth rate name |
| `eggGroups` | PokeAPI, with a report-only cross-check against @pkmn's base entry |
| `hatchCycles` | PokeAPI `hatch_counter`. Replaces `hatchSteps`. |
| `genderRatio` | `"genderless"` or `{female: 0..8}` in eighths, from PokeAPI `gender_rate` |
| `color`, `shape` | PokeAPI |
| `formes` | the species' formes in @pkmn `formeOrder` |
| `tags` | section 6.6 |

- Dropped: `flavorText` ([Copyrighted content](./tickets/016-copyrighted-content.md)), `habitat`, `spriteNum` (section 9 replaces it), `evolutionChain` (the species-chain index of section 13 covers it), and the isBaby, isLegendary and isMythical flags (now tags, section 6.6).

### 6.3 Forme

| Field | Source |
|---|---|
| `species` | the owning species ID (section 5.3) |
| `types`, `baseStats`, `abilities` (slots `0`, `1`, `H`, `S`) | @pkmn |
| `weight` (kg) | @pkmn, with a report-only cross-check against PokeAPI |
| `height` (m) | PokeAPI. @pkmn/dex has no height. |
| `evYield`, `baseExperience` | PokeAPI `effort` and `base_experience` |
| `formeName`, `kind`, `region`, `changesFrom`, `revertsTo`, `fixedGender` | section 4 |
| `availability` | @pkmn `isNonstandard` |
| `trigger` | below |
| `fixedMaxHp` | @pkmn `maxHP`. Only Shedinja has it. |
| `learnsetFrom` | section 7 |
| `events` | @pkmn `eventData`, below |
| `heldItems` | `[{item, game, rarity}]` from PokeAPI `pokemonitem`, one entry per game |
| `appearances`, `defaultAppearance` | `[{id, name}]` in @pkmn `cosmeticFormes` order, plus the PokeAPI rows the crosswalk maps to appearances. Both appear only on formes with appearances, and `defaultAppearance` must be one of them. |
| `sprites` | section 9 |

- **Known absences.** The 49 Legends: Z-A megas have no EV yield or base experience in any source, so those 98 values are absent with exceptions entries. Weight is absent on the 34 Gmax formes, and one validator rule excuses weight (and only weight) on kind `gmax`. Eternatus-Eternamax's weight is absent through one exceptions entry. Weight readers must handle an absent weight.
- **Held items.** The SwSh held-items hole is a coverage gap citing PokeAPI `#1697`.
- **Derived, not stored.** Battle-only status (`revertsTo` is set), canGigantamax (a Gmax forme's `changesFrom`), isMega and isPrimal (`kind`), and forme order (list order).
- **Dropped.** tier, doublesTier, natDexTier, nfe, canHatch, mother, unreleasedHidden, maleOnlyHidden, gmaxUnreleased, cannotDynamax, and @pkmn learnset `encounters` and `eventOnly`.

**Trigger.** A trigger sits on the forme that is changed into: any forme with `changesFrom` or `revertsTo`.

- Shape: `{items?: ItemId[], ability?, move?, teraType?, condition?, partner?}`. Any one of the `items` is enough (Arceus accepts a plate or a Z-crystal). Keys combine with AND (Ogerpon-Wellspring-Tera needs its mask and Terastallizing). `condition` alone is valid. `partner` is a species ID and appears only with `condition: fusion`.
- Sources: @pkmn `requiredItem`, `requiredItems`, `requiredAbility`, `requiredMove` and `requiredTeraType` cover 174 formes. A checked-in trigger table keyed by forme ID covers the 63 formes @pkmn leaves blank (Gracidea, Reveal Glass, DNA Splicers, Rotom appliances, Zygarde Cube, nectars, Prison Bottle, N-Solarizer and N-Lunarizer, Reins of Unity, Gmax, the five Pikachu-Cosplay outfits) plus Eternatus-Eternamax: 64 entries.
- `condition` is a closed enum, and adding a value takes a reviewed commit. It starts as `gigantamax`, `fusion` (with `partner`), `scripted` (Eternamax) and `costume` (Pikachu-Cosplay's outfits).
- Every reference is checked. A linked forme with no trigger fails the build.

**Events** (Event distribution). Each event carries `generation`, `level`, `moves`, `shiny` (`"always"` for @pkmn `true`, `"possible"` for `1`, absent for never), `gender`, `nature`, `abilities`, `hiddenAbility`, `ivs`, `perfectIvs` and `ball`. @pkmn's `source` and `emeraldEventEgg` are dropped.

### 6.4 Move, ability and small records

**Move** (all from @pkmn).

- Battle fields: `num`, `availability`, `type`, `category`, `pp`, `priority`, `target`, `critRatio`, `flags` (raw @pkmn flag names) and `gimmick` (section 6.6).
- Text: `effect` and `shortEffect` from @pkmn `desc` and `shortDesc`, behind the redaction list of section 3.2.
- `power` is absent on status moves and where @pkmn's basePower is a placeholder: Max and G-Max moves (10) and generic Z-moves (1). Variable-power moves keep @pkmn's value.
- `accuracy` is a number or `"always"`.
- `statChanges: [{stat, stages, target: "user" | "target", chance?}]` reads `boosts`, `self.boosts`, `secondaries[].boosts` and `secondaries[].self.boosts`.
- `ailments: [{status | volatile, target, chance?}]`, plus `drain`, `recoil` and `heal` as fractions, `multihit` and `ohko`.
- `zMove: {power? | boost? | effect?}`. `maxMove: {power?, move}` is present only on non-CAP base moves (not Z, Max or G-Max) that are status moves or have an @pkmn `maxMove`. `move` is the one `isMax: true` move whose type matches, or `max-guard` for every status move; there is no hand-kept table. `power` is the base move's @pkmn `maxMove.basePower` (present on 594 of the 595 damaging non-CAP base moves, all but Struggle). Z-moves name their `zCrystal` and G-Max moves their `gmaxForme`. Z, Max and G-Max moves carry no `zMove` or `maxMove`.
- Coverage: every non-CAP @pkmn move ships (951), including Unobtainable (Cut, V-create), LGPE and G-Max. A missing move is an `error`.
- Dropped: handler and simulator keys, the `variablePower` and `variableAccuracy` strings, and PokeAPI contest data.
- This closes the map's move data gaps: `statChanges` reads the `self` boosts, max-move IDs come from @pkmn's Max move entries, and every non-CAP move ships.

**Ability.** `num`, `availability`, `effect` and `shortEffect` (@pkmn `desc` and `shortDesc`), and raw `flags`. Showdown's `rating` and the handlers are dropped.

**Type.** The damage taken from each attacking type, from @pkmn's chart.

**Nature.** `increased` and `decreased` from PokeAPI. Berry flavors are dropped.

**Games and version groups** come from PokeAPI. A version group also carries `pokedexCoverage` (section 11) and each game an encounter coverage status (section 10).

**Learn records.** `enhancementLevel` is the level at which the forme masters the move (Legends: Arceus) or gets its plus version (Legends: Z-A). The build fails if it appears outside those two version groups, or if it is not above `level` on a level-up row. Section 7 has the rest of the learn record.

### 6.5 Item

Source: [Item data scope](./tickets/018-item-data-scope.md). Census script: [018-item-data-scope-scripts/](./assets/018-item-data-scope-scripts/).

- **Coverage.** Every PokeAPI item row and every non-CAP @pkmn item gets a record: 580 @pkmn items plus 1,661 PokeAPI-only items, 2,241 today. PokeAPI's `unused`, `dynamax-crystals` and `data-cards` rows ship too, labelled by their category. There is no curation list.
- **IDs.** Section 5 applies unchanged. The crosswalk gets 32 item rows: 31 `map` rows (the 29 `<name>--held` Z-crystal rows, `stick` → `leek`, `pretty-wing` → `pretty-feather`) and one `merge` of PokeAPI's duplicate `roseli-berry` row (id 2279, keyed by PokeAPI id). Each crosswalk row must resolve to both an @pkmn item and a PokeAPI row.
- **@pkmn-only items.** 19 @pkmn items have no PokeAPI row, all `Past`: 6 Z-crystals, Gen 2 `mail`, 10 Gen 2 berries and the two Gen 2 bows. A checked-in table keyed by @pkmn item ID lists them, each with a category (an existing PokeAPI category) and a cited reason. It is the duplicate guard, checked both ways: an @pkmn item with no exact or crosswalk match and no table row fails the build, and a table row whose item now has a match also fails.
- **Category and pocket.** `category` is PokeAPI's item category slug and `pocket` its pocket, verbatim. Both are closed sets generated from the PokeAPI snapshot, so a new PokeAPI value fails the build until the schema adds it. The validator checks `pocket` against the category-to-pocket mapping generated from the snapshot (not checked in). PokeAPI's own misfilings ship as PokeAPI has them and are reported upstream. There is no override table and no pkdex-owned category enum.

| Field | Source |
|---|---|
| `id`, `sourceIds` | section 5. The 19 @pkmn-only items have no PokeAPI source ID. |
| `name` | @pkmn name, else PokeAPI English name. Hopo Berry has neither and takes one exceptions entry. |
| `introducedIn` | @pkmn `gen`, else the lowest generation in the PokeAPI row's game indices. Oak's Parcel and Hopo Berry take exceptions entries. |
| `category`, `pocket` | PokeAPI, as above |
| `availability` | @pkmn Gen 9 `isNonstandard` |
| `effect`, `shortEffect` | @pkmn `desc` and `shortDesc`, else PokeAPI's English `effect` and `short_effect` (PokeAPI's own prose, shipped under the BSD-3 credit). Behind the redaction list of section 3.2. |
| `fling` | `{power, status?, volatileStatus?}` from @pkmn `fling` |
| `naturalGift` | `{power, type}` from @pkmn `naturalGift` |
| `type` | the type a plate, memory, drive or type Z-crystal sets (@pkmn `onPlate`, `onMemory`, `onDrive`, `zMoveType`) |
| `users` | forme IDs from @pkmn `itemUser` |
| `attributes` | PokeAPI's raw attribute names |
| `sprites` | one `default` stem (section 9) |

- **Conditional fields.** The schema doc lists each with its predicate, and one validator rule per field checks it. None needs exceptions entries.
  - `availability` is present exactly when @pkmn has the item, so absent on the 1,661 PokeAPI-only items. Absent means "not classified by @pkmn", never `standard`, and the client must not default it.
  - `effect` and `shortEffect` are absent only when the item has no @pkmn entry and its PokeAPI row has no English effect text (1,076 rows today). An @pkmn item without them fails the build.
  - `fling`, `naturalGift`, `type` and `users` are present only when @pkmn gives a value. PokeAPI's own fling power is not used.
  - `attributes` is absent when PokeAPI lists none, never an empty array.
- **Machines.** TM, HM and TR items are ordinary records in category `all-machines`. The move a machine teaches lives only in `machines.json` (section 13), because one TM number teaches different moves in different version groups. The validator fails on an `all-machines` item missing from `machines.json`.
- **Sprites.** An item has one `default` stem from its PokeAPI row at the pinned sprite commit. An item with no sprite goes on the sprite gap list with a reason and does not fail the build.
- **Reference checks.** The integrity pass covers every item reference: trigger `items`, `heldItems`, evolution `heldItem`, `useItem` and `itemCount`, `babyTriggerItem`, `machines.json`, move `zCrystal` and event `ball`. It also checks the item's own `users` and `type`, and `category` and `pocket` against their closed sets.
- **Excluded.** `num`, PokeAPI prices, PokeAPI fling power and fling effect, @pkmn handler keys and raw boolean flags, reverse links on the item (`megaEvolves`, `heldBy`; the client may index them), referenced-only coverage, and today's 10-value category enum. `scripts/build/lib/itemMap.ts`, `data/item-sprites.json` and the pokesprite and pokepaste URLs are deleted when the spec is implemented.

### 6.6 Tags, flags and gimmick

Source: [Tag sources](./tickets/009-tag-sources.md) and [Item tags](./tickets/022-item-tags.md). Scripts: [009-tag-sources-scripts/](./assets/009-tag-sources-scripts/), [022-item-tags-scripts/](./assets/022-item-tags-scripts/).

**Policy: no heuristics.** A tag comes from a source flag or from a checked-in curated table. Nothing is inferred from names, text, stats or substrings.

- A table is keyed by entity ID. Each entry has a reason, the date it was checked and its evidence: an official source (game text, official site) or a measured source field. Bulbapedia can't be cited.
- A table may name roots that expand along the stored evolution model.
- An unknown ID in a table fails the build. An entry the source now covers is reported as stale.
- Which table fed a tag goes in the build report, not on records.
- A tag that no source or table defines exactly is dropped.

**Who carries tags.** Only species have a `tags` field. Formes, moves, abilities and items have none, and the schema doc says so. Moves and abilities keep their raw @pkmn `flags`, with @pkmn's names and meanings (renamed flag tags caused the `protect` confusion, F-31). The validator fails on any item record with a `tags` field.

**Species tags.** Lowercase kebab, mapped once from the source. Each value is a closed union in the declarations with a one-line definition and source.

| Tag | Definition and source | Count today |
|---|---|---|
| `legendary` | PokeAPI `is_legendary`. Report-only cross-check against @pkmn `Sub-Legendary` ∪ `Restricted Legendary`. | 71 |
| `mythical` | PokeAPI `is_mythical`. Report-only cross-check against @pkmn `Mythical`. | 23 |
| `baby` | PokeAPI `is_baby` | 19 |
| `ultra-beast` | @pkmn `Ultra Beast`. The validator reports a count other than 11. | 11 |
| `paradox` | @pkmn `Paradox`, plus a 4-entry additions table (Gouging Fire, Raging Bolt, Iron Boulder, Iron Crown). Report-only cross-check against the PokeAPI English genus "Paradox Pokémon", with Koraidon and Miraidon as a documented exclusion. | 20 |
| `starter` | Member of a first-partner line: a table of the 27 first-partner root species (Gen 1 to 9), expanded along the evolution model. Partner Pikachu and Eevee are not roots. Each entry cites the game where it is offered. The pipeline computes it after evolution chains. | 81 |

- The Loyal Three are `legendary`. Koraidon and Miraidon are `legendary`, not `paradox`. The sub/restricted split is not shipped.
- Dropped: `pseudo-legendary`, the forme tags (`mega`, `gmax`, `primal`, `origin`, `totem`, `regional`, `cosmetic`, `battle-only`, `other-form`; forme `kind`, `region`, `revertsTo` and appearances hold them), move tags including `signature`, and ability tags including the effect-text regexes.

**Move gimmick.** Moves get `gimmick?: "z" | "max"` from @pkmn `isZ` and `isMax`. G-Max moves are `max`. `zCrystal` and `gmaxForme` are detail fields, and the validator allows them only with the matching gimmick.

**Item tags are replaced by fields.** Every current item tag maps to `category`, `pocket`, `attributes` or an @pkmn field, or is dropped with a reason. The full mapping table for all 37 declared tags plus `plate` and `other` is in the [Item tags Answer](./tickets/022-item-tags.md#answer). The 10 Gen 2 @pkmn-only berries must get a category in the `berries` pocket from the @pkmn-only item table (section 6.5). `scripts/build/tags/itemTags.ts`, the `ItemTag` type, `ITEM_TAGS` and `ItemFilter.tags` are deleted when the spec is implemented.

**Validation.**

- The build fails on an undeclared tag, and on a declared tag that no record carries unless the exceptions file has an entry (entity type `tag`) with a reason.
- Errors: a species that is both `legendary` and `mythical`; a `baby` that is either; a species that is both `ultra-beast` and `paradox`. All hold today.
- Renaming or removing a tag value is a breaking change (section 16), since tags are filter keys.

**Index fields that come from this section** (section 13 lists every index):

- species index: `tags`
- formes index: `region`, so "regional formes" stays filterable (`kind: regional` alone misses Darmanitan-Galar-Zen)
- moves index: `flags`, `gimmick`; abilities index: `flags`
- items index: `category`, `pocket`, `attributes`, `availability` and `introducedIn`. `type`, `users` and `fling` stay off it.
- Filtering formes by a species tag takes two steps (list species by tag, then formes by `species`). The client docs show this recipe, and species tags are not copied into the formes index.
