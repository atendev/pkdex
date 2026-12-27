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
- PokeAPI's `pokemonevolution` rows (`required_pokemon_form`, `evolved_pokemon_form`, `versiongroup`, `region`, party, trade and used-move fields) and @pkmn's forme-level `prevo` and MIT `evoCondition` replace it. @pkmn is the cross-check and the source of description text.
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

### 3.2 Copyrighted content

Source: [Copyrighted content and notices](./tickets/016-copyrighted-content.md), with the evidence in the [licensing asset](./assets/003-data-licensing.md). This is not legal advice.

**Flavor text is dropped.** None of the 14,496 Pokédex entries ships, in the core tree, as opt-in files or as a companion package. `flavorText` leaves the Species fields (section 6.2). This is a removal, and no other species field changes. Consumers who want entries fetch PokeAPI's `pokemon-species/{sourceIds.pokeapi}` and read `flavor_text_entries`, and the README says how. A companion package would be an additive change under section 16, but none is planned.

**Text rule.** It is decided by source, not by checking each string.

- *Game text* is never the source of a field. No field takes its value from PokeAPI `flavor_text_entries` for any entity (species, moves, abilities, items) or from other verbatim in-game text. Item prose is upstream prose too: @pkmn `desc` and `shortDesc` or PokeAPI effect entries, never item `flavor_text_entries`.
- *Upstream prose* ships as the upstream ships it: @pkmn `desc` and `shortDesc` (MIT) and PokeAPI effect entries (BSD-3). Some upstream strings copy or closely paraphrase game text. Copies found by review go into the text redaction list. Copies nobody has found ship at risk, and NOTICE says so. The rule promises that no field comes from game text, not that no game-text string appears anywhere in the data.
- *Labels* ship under the trademark notice: entity names, species `category` and location names. The *Game text* term covers descriptive passages only.
- No exact-match check against PokeAPI's flavor-text corpus runs. It would fetch text pkdex never ships and would miss near-verbatim strings.

**Text redaction list.** A checked-in list of (entity type, ID, field, reason, date). Transform drops each named upstream prose field, so the field is absent in the output. The validator accepts that absence only because the list names it (the required-field exception rule of section 6.1). A stale entry, meaning the entity is gone or the field has no upstream value, fails the build like a stale sprite-gap entry. Section 12.4 owns the file format. No per-record provenance flag ships. The list starts with two entries for the @pkmn Master Ball item: `desc`, which the licensing asset records as verbatim game text (`scripts/build/items.ts:77`), and `shortDesc`, which repeats it word for word. A rights holder's objection adds an entry.

**Licenses.**

- Code (`dist/`) is MIT. pkdex's own data work (IDs, crosswalks, tables, file layout and indexes) is also MIT. CC0, CC-BY and ODbL are excluded.
- `package.json` `license` becomes `"MIT AND BSD-3-Clause"`. Game content has no license to express, so NOTICE and the README cover it. Plain `"MIT"` and `"SEE LICENSE IN NOTICE"` are excluded.

**Notice files.** The repo root commits `LICENSE`, `NOTICE` and `LICENSE-DATA`. The write stage copies `NOTICE` and `LICENSE-DATA` into `data/`, so the npm, jsDelivr and zip copies all carry them, and the build fails if a copy differs byte for byte from the root file (check in section 12.3). `package.json` `files` adds `NOTICE` and `LICENSE-DATA`. npm adds `LICENSE` on its own.

- `LICENSE` is MIT, "Copyright (c) 2026 aten.dev". The owner confirmed this holder on 2026-12-01. It replaces "NateDev" so LICENSE, NOTICE and the `package.json` author use one name. Git history is not rewritten.
- `LICENSE-DATA` is one file: the MIT terms for pkdex's own data work, then the full PokeAPI BSD-3 text, the Pokémon Showdown MIT text, the pkmn MIT text, and the PokeAPI/sprites CC0 statement with its "Copyright The Pokémon Company" line. Upstream copyright lines are copied exactly, years included.
- `NOTICE` carries these statements, worded as in the ticket's Answer: pkdex's copyright; code and pkdex's own data work are MIT; third-party data keeps its terms, with Pokémon Showdown via @pkmn (MIT), PokéAPI (BSD-3-Clause, no endorsement) and PokeAPI/sprites file names (CC0, no images included); a line that found copies of game text are removed and any others ship as upstream ships them; the ownership, trademark, not-affiliated and at-your-own-risk lines. Bulbapedia and Pokédex entries have no line. The [Public docs set](./tickets/019-public-docs-set.md) wording may adjust the field lists in parentheses, but not the ownership, trademark or risk lines.

**README.** A "License and legal" section replaces the bare "MIT". It says the code is MIT and the data terms are in NOTICE and LICENSE-DATA (NOTICE is authoritative); repeats the ownership, trademark, not-affiliated and risk lines; says sprite images are not included and URLs point at PokeAPI/sprites at a pinned commit, so heavy users should mirror; says Pokédex entries come from PokeAPI through `sourceIds.pokeapi`; and says how to send a rights request.

**Rights requests.** A rights holder opens a GitHub issue or emails the package author. pkdex acts promptly on a valid notice, with no fixed deadline. It removes the named content in a patch release (a text redaction, or the source rule if a whole field is at fault) and runs `npm deprecate` on the affected versions. It does not unpublish.

**Commercial rule.** pkdex never charges for data access and runs no hosted API of its own. jsDelivr serving the npm tarball is the only CDN.

**Published 0.1.x versions.** No step is taken now. The first rebuilt release (0.2.0) drops `flavorText`. A 0.1.x version is deprecated only if a notice names it.

**Assumptions other tickets honor.** Item prose follows the text rule ([Item data scope](./tickets/018-item-data-scope.md)). Tags are structured values from upstream data, never prose ([Tag sources](./tickets/009-tag-sources.md)). Schema docs mark `effect` and `shortEffect` as upstream prose that a redaction may remove ([Public docs set](./tickets/019-public-docs-set.md), section 15).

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

- If @pkmn has the entity, its ID is `toId(@pkmn name)`. Otherwise it is the PokeAPI name verbatim, checked against the charset. A PokeAPI name that fails the charset takes a crosswalk `map` row; the 71 item names containing `--` (`normalium-z--bag`, `meteorite--2`) collapse `--` to `-` (section 6.5). This rule names things only. Which source supplies a field's value is section 6.
- "@pkmn has it" is defined per table: species, formes, moves, abilities, items, types and natures. Egg groups are the distinct values in @pkmn species data.
- Types (with `stellar`), natures and egg groups (`human-like`, `water-1`, `field`, `undiscovered`) take @pkmn names. Locations, location areas, games, version groups, growth rates and Pokédexes ([Pokédex coverage](./tickets/020-pokedex-coverage.md)) take PokeAPI names.
- PokeAPI types `unknown` and `shadow` are crosswalk `drop` entries. A PokeAPI egg group with no @pkmn counterpart needs an explicit entry.

### 5.3 Formes and appearances

- A forme ID is `toId` of the @pkmn forme name: `raichu-alola`, `charizard-mega-x`, `tauros-paldea-combat`, `urshifu-rapid-strike-gmax`, `raticate-alola-totem`. The default forme's ID is the species ID (`giratina`). Regional tags follow @pkmn: `alola`, `galar`, `hisui`, `paldea`.
- Each forme record stores its `species` ID, which is authoritative. The build asserts every forme ID equals its species ID or starts with `<species-id>-`.
- Typed Hidden Power: @pkmn lists 17 entries under the one id `hiddenpower`. The build dedupes moves by @pkmn id and ships one `hidden-power`.
- An appearance ID is `toId` of the @pkmn cosmetic suffix: `Unown-Exclamation` → `exclamation`, `Vivillon-Icy Snow` → `icy-snow`, `Gastrodon-East` → `east`. It is unique within its forme, and a reference is the pair (forme ID, appearance ID).
- All 13 Gen 9 cosmetic owners are default formes, so appearances attach to the default forme.
- **Default appearance** ([Default appearance identity](./tickets/023-default-appearance-identity.md)). A forme with at least one other appearance also lists its base look as an entry. Its ID is `toId(baseForme)` and its name is the @pkmn `baseForme` string (`a`, `plant`, `west`, `spring`, `meadow`, `red`, `natural`, `vanilla-cream`), and `defaultAppearance` holds that ID. Formes with no other appearance carry neither field.
- On an owning forme exactly one entry has the ID `toId(baseForme)`, and no other entry may take it. If @pkmn ever lists the base look in `cosmeticFormes`, the build drops that duplicate with a stated reason and keeps the default entry. A forme with appearances and an empty `baseForme` fails the build (none today). The validator checks these rules.
- Its `sourceIds.showdown` is the forme's @pkmn id (`vivillon`), because `Dex.species.get('Vivillon-Meadow')` resolves to that entry. Its `sourceIds.pokeapi` is the `pokemon-form` row a checked-in crosswalk `appearance` entry maps to it: the `<forme>-<id>` row for 12 owners (`burmy-plant`, `vivillon-meadow`, and `minior-red`, the default form of PokeAPI's non-default pokemon `minior-red`). That entry closes the row for the closed `pokemon-form` resource, resolves evolution rows that name it, and serves source-ID lookup. Sprites never read it (section 9.2). Alcremie's is `alcremie-vanilla-cream-strawberry-sweet`, the primary row of its crosswalk `merge` (below).
- Every other default form row resolves by exact match (its forme, or for `minior-orange` to `minior-violet` a Minior appearance) or by following its `pokemon` row (section 5.5). The 12 `appearance` entries and the Alcremie primary take precedence over that inheritance, and the consistency check of section 5.5 makes them agree with it: the pair's forme equals the `pokemon` row's forme. Vivillon's Poké Ball pattern needs one more `appearance` entry (`vivillon-poke-ball` → `vivillon`/`pokeball`), because PokeAPI's name and `toId("Vivillon-Pokeball")` differ.
- **Alcremie** ([Alcremie cream and sweet rows](./tickets/026-alcremie-cream-and-sweet-rows.md)). Alcremie's appearances are its nine creams: the default `vanilla-cream` and @pkmn's eight cosmetic formes (`ruby-cream` to `rainbow-swirl`). The sweet is not part of identity. PokeAPI has 63 `pokemon-form` rows, `alcremie-<cream>-<sweet>`, one for each cream and sweet pair, and no row per cream alone. Each cream's seven rows go to its (`alcremie`, cream) pair through one crosswalk `merge` whose primary is the Strawberry Sweet row, so nine merges close all 63 rows. The sweet survives as the `heldItem` condition on Milcery's evolution (section 8.2). Alcremie-Gmax has one form row, `alcremie-gmax`, which matches its forme exactly and has no appearances.

### 5.4 Namespaces, references and source IDs

- Each entity type has its own namespace. A reference field holds a bare ID, and the field's type names the target table (`moves: MoveId[]`). There are no typed prefixes. Learnset keys are forme IDs.
- Each record ships `sourceIds`:
  - `showdown`: the @pkmn id. Required on every entity built from @pkmn, appearances included (`vivillonicysnow`).
  - `pokeapi`: the one PokeAPI name it matched, from the fitting resource: species → `pokemon-species`, forme → `pokemon`, appearance → `pokemon-form`, other entities → the resource with the same name. A species and its default forme can differ (`giratina` and `giratina-altered`). It is absent when no PokeAPI row exists, as for Z-crystals.
- References never use source IDs. Lookup by source ID is in section 14.

### 5.5 Crosswalk

- @pkmn rows use the identity rule. PokeAPI rows use an exact name match, else an entry in a checked-in crosswalk table. A default `pokemon-form` row may also follow its `pokemon` row (below). There are no suffix-stripping rules and no fuzzy fallback.
- Entry kinds:
  - `map`: the row becomes an ID (`giratina-altered` → `giratina`, `vice-grip` → `vise-grip`).
  - `appearance`: the row becomes a (forme, appearance) pair (`minior-orange` → `minior`/`orange`).
  - `merge`: several rows become one target, with exactly one primary for `sourceIds.pokeapi` (the Z-move `--physical` and `--special` rows). The target is an ID or a (forme, appearance) pair, and every row of one merge resolves to that single target. Alcremie's nine cream merges are the pair case (section 5.3). A non-primary row resolves references, such as an evolution row that names it, but never becomes a `sourceIds` value.
  - `split`: one row becomes several IDs (`embody-aspect` becomes the four `embody-aspect-*` abilities).
  - `drop`: a reason is required. A drop can be a single row or a predicate ("ability id > 10000: Conquest-only", "move id > 10000: Shadow moves"). A predicate can only drop, never rename.
- **Default form rows** ([Closing the pokemon-form check for default rows](./tickets/040-pokemon-form-default-rows.md)). A `pokemon-form` row with `is_default` true is the default form row of its PokeAPI `pokemon`. When it has no exact match and no entry, it takes its `pokemon` row's resolution through the row's `pokemon_id` link: the same target and primary flag, or the same drop with its reason. Order: exact, then entry, then inheritance. Only `resolveFormRow` (a wrapper over `resolveRow`) applies it, and it reads `is_default` and `pokemon_id`, never the row name. Non-default rows never inherit, because appearances live there. Pokemon rows resolve first in the same step. A default form row whose `pokemon` row is unresolved fails the build, naming that `pokemon` row. Inherited rows show as `via: 'inherit'` with `from: <pokemon row>`, and the ID diff artifact lists them (row, pokemon row, target, primary flag).
- **Default form row consistency.** A default form row resolved by exact match or entry must target the same forme as its `pokemon` row (an appearance pair compares by its forme). Drops and splits on either side are exempt. This makes every non-inherited default row a cross-check of the `pokemon` crosswalk. The seven `minior-<colour>` `pokemon` rows therefore need `pokemon` entries that target `minior`.
- **`pokemon-form` counts** (snapshot of ticket 040, asserted by the build of ticket 029; the rows are listed in [the partition](./assets/040-pokemon-form-partition.md)). Of 1,579 rows, 1,343 are default: 1,236 exact (1,230 formes, 6 Minior appearances), 14 by entry, 93 inherited (13 through a `pokemon` name that is a forme ID, 80 through `pokemon` entries). The 236 non-default rows are 120 exact (45 formes, 75 appearances), 64 by entry (62 Alcremie rows, one Xerneas, one Vivillon) and 52 drops. Counts follow section 4.3: a name in @pkmn `cosmeticFormes` is an appearance, even though `Dex.species.all()` also returns 37 of them as species (`Minior-Orange` and others). The `pokemon-form` entries beyond sections 5.3 and 6.5 are: one Xerneas `merge` (`xerneas-neutral` primary, `xerneas-active`, target `xerneas`; @pkmn's base Xerneas is the Active look and Xerneas-Neutral is a Custom entry, so both rows are that one forme), the `vivillon-poke-ball` `appearance` entry, and 52 single-row drops (8 Koraidon and Miraidon builds, 38 Scatterbug and Spewpa patterns, 2 Mothim cloaks, 3 gender rows `pyroar-female`, `frillish-female` and `jellicent-female`, and `arceus-unknown`). Drops use the existing single-row shape, with no numeric-range predicate.
- Closed resources: `pokemon`, `pokemon-species`, `pokemon-form`, `move`, `ability`, `type`, `nature` and `egg-group`, plus `pokedex` ([Pokédex coverage](./tickets/020-pokedex-coverage.md)). Every PokeAPI row of a closed resource must match exactly, have an entry, or (default `pokemon-form` rows only) inherit its `pokemon` row's resolution, or the build fails.
- `item`: the ID scheme left it open until the item scope was decided. [Item data scope](./tickets/018-item-data-scope.md) ships every PokeAPI item row, with a crosswalk of 107 `map` rows and one merge (measured by [Implement items](./tickets/042-items.md)); section 6.5 has the detail.
- Checks: an entry or predicate that matches no source row fails as stale; `sourceIds.pokeapi` is unique across records of one type, except `split` targets; a `merge` has exactly one primary.

### 5.6 Referential integrity

- After every phase has run, a referential-integrity pass checks every reference field against its target table: `species`, `prevo`, `evos`, `changesFrom`, `revertsTo`, evolution edges, learnset forme keys and move IDs, ability and item references, and appearance pairs. It reports every failure at once.
- Rows dropped on purpose are `drop` entries and never reach this pass.

### 5.7 Stability and legacy code

- IDs follow the source. A rename at @pkmn, including a display-name fix, changes the ID.
- Each build writes an ID diff (added and removed per type) against the previous snapshot as an artifact. The diff never fails the build. Section 16 says what a removal means for versioning.
- Deleted, not repaired: `slugify`, `deSlugify`, `toSlug`, `showdownSlugify`, `SHOWDOWN_SLUG_OVERRIDES`, `DEFAULT_FORM_SUFFIXES`, `POKEAPI_SLUG_MAP` and `normalizeSlug`. No other code may derive an ID by string manipulation, and a `toId` lint in the pipeline enforces it (section 12).
- Sprite file keys come from PokeAPI sprite fields (section 9), never from IDs.
- Excluded: Showdown ids and PokeAPI names as canonical IDs, a composite `{species, forme}` key, global appearance IDs, typed ID prefixes, suffix-stripping, 17 Hidden Power records, and a frozen renames table before 1.0 (freezing IDs so they stop following the source; the successor table of section 16.2 is a different thing).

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
| `appearances`, `defaultAppearance` | `[{id, name}]` in @pkmn `cosmeticFormes` order, plus the PokeAPI rows the crosswalk maps to appearances. The default appearance comes first (section 5.3). A crosswalk `merge` into an existing appearance adds no entry (Alcremie, section 5.3). Both appear only on formes with at least one other appearance, and `defaultAppearance` must be one of them. |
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

- **Coverage.** Every PokeAPI item row and every non-CAP @pkmn item gets a record: 580 @pkmn items plus 1,656 PokeAPI-only items, 2,236 today (measured by [Implement items](./tickets/042-items.md) on 2026-12-02; the earlier 2,241 assumed 29 `--held` rows and a `stick` rename). PokeAPI's `unused`, `dynamax-crystals` and `data-cards` rows ship too, labelled by their category. There is no curation list.
- **IDs.** Section 5 applies unchanged. The crosswalk gets 108 item rows: 107 `map` rows (the 35 `<name>--held` Z-crystal rows, `pretty-wing` → `pretty-feather`, and 71 rows that collapse `--` to `-` in PokeAPI-only names such as `normalium-z--bag` and `contest-costume--jacket`, whose verbatim names fail the ID charset) and one `merge` of PokeAPI's duplicate `roseli-berry` rows (ids 723 and 2279, primary 723, keyed by PokeAPI id; an id-keyed entry wins over the exact name match). PokeAPI `stick` matches @pkmn `stick` exactly, so there is no `stick` → `leek` row. Each crosswalk row must resolve to both an @pkmn item and a PokeAPI row.
- **@pkmn-only items.** 14 @pkmn items have no PokeAPI row, all `Past`: Gen 2 `mail`, 10 Gen 2 berries, the two Gen 2 bows, and `leek` (@pkmn lists both `stick` and `leek`; PokeAPI has only `stick`). The six Ultra Z-crystals have `--held` rows in PokeAPI category `unused` and map like the other 29. A checked-in table keyed by @pkmn item ID lists them, each with a category (an existing PokeAPI category) and a cited reason. It is the duplicate guard, checked both ways: an @pkmn item with no exact or crosswalk match and no table row fails the build, and a table row whose item now has a match also fails.
- **Category and pocket.** `category` is PokeAPI's item category slug and `pocket` its pocket, verbatim. Both are closed sets generated from the PokeAPI snapshot, so a new PokeAPI value fails the build until the schema adds it. The validator checks `pocket` against the category-to-pocket mapping generated from the snapshot (not checked in). PokeAPI's own misfilings ship as PokeAPI has them and are reported upstream. There is no override table and no pkdex-owned category enum.

| Field | Source |
|---|---|
| `id`, `sourceIds` | section 5. The 14 @pkmn-only items have no PokeAPI source ID. |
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
  - `availability` is present exactly when @pkmn has the item, so absent on the 1,656 PokeAPI-only items. Absent means "not classified by @pkmn", never `standard`, and the client must not default it.
  - `effect` and `shortEffect` are absent only when the item has no @pkmn entry and its PokeAPI row has no English effect text (1,087 rows today, measured by ticket 042; 018 said 1,076). An @pkmn item without them fails the build.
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

## 7. Learnsets

Source: [Learnset model](./tickets/007-learnset-model.md). Source facts: [007-learnset-sources.md](./assets/007-learnset-sources.md).

### 7.1 Scope and sources

- Learn records are scoped per version group. A record never stores a generation or a `games` array; the version group supplies both.
- Every version group PokeAPI has rows for ships (27 today). Version-group learnsets are game data keyed by version group, so they don't conflict with the generation-overlay rule. Records are never collapsed into a "current" field; any current view is derived.
- PokeAPI is the only source of learn records. @pkmn supplies event distributions (section 6.3) and a Gen 9 cross-check. Neither source overrides the other's records.
- The cross-check compares @pkmn `9L`/`9M`/`9E`/`9R` with PokeAPI `scarlet-violet`. It first resolves @pkmn's delta-only formes through `changesFrom` and runs before borrowed learnsets are applied. It is report-only, with an allowlist of expected deltas, and writes a readable build artifact (severity in section 12).
- @pkmn `D` (Dream World) and `V` (transfer) sources are dropped. pkdex does not promise move legality; that is @pkmn/sim's TeamValidator.

### 7.2 Learn methods

A closed enum of the PokeAPI method slugs that have rows: `level-up`, `machine`, `tutor`, `egg`, `reminder`, `form-change`, `train`, `xd-purification`, `zygarde-cube`, `light-ball-egg`, `stadium-surfing-pikachu`. Declared methods with no rows (`colosseum-purification`, `xd-shadow`) join when rows appear. The build fails on an unknown method instead of casting. TM, HM and TR are kinds of machine, not methods. Today's `tm`, `hm`, `tr`, `event`, `transfer` and `other` go away.

### 7.3 Learn record

- Required: move, method and version group.
- Optional: `level` on level-up only (0 means "learned on evolution"); `order`, the move's order within its level; `machine`, the TM/HM/TR item for that version group, from PokeAPI's `machine` table (fetched by the pipeline); `enhancementLevel` (section 6.4).
- A record is unique on (forme, move, method, version group, level). The build rejects exact duplicates. Two rows that share the key but differ in `order` or `machine` are a data conflict and fail the build. The same move at several levels or by several methods stays as several records.
- Every learnset move key must resolve to a move, and learnsets key by canonical forme ID (section 5).

### 7.4 Owned and borrowed learnsets

Per version group, a forme either owns its learnset (it has PokeAPI rows there) or borrows through a stored `learnsetFrom` list of forme IDs. The borrowed learnset is the union of the listed formes' learnsets in that version group.

- A battle-only forme borrows from every forme in its `revertsTo`. Today only Necrozma-Ultra has two targets (Dusk Mane and Dawn Wings).
- A forme with no rows that changes outside battle borrows from its `changesFrom` (Arceus and Silvally types, Genesect drives, Ogerpon masks, wherever PokeAPI has no rows for them).
- A forme with no rows that differs from its species in looks alone (`baseLearnset` in `tables/forme-kinds.json`: Vivillon Fancy and the Antique, Artisan and Masterpiece teas) borrows from the species' default forme.
- Pointers come only from `revertsTo`, `changesFrom` or `baseLearnset`. The build flattens each entry to a forme that owns its learnset, so no pointer leads to another pointer, and it rejects cycles. If the target has nothing in that version group, the forme has nothing there either, and the build reports it.
- A forme with neither rows nor a pointer has no learnset in that group. The result is empty, never the default forme's unless a pointer names it. (`raichu-alola` owns its own scarlet-violet rows.)
- PokeAPI mega rows are dropped only after the build checks that they match the revert target's rows. A mismatch is reported, not silently dropped.
- @pkmn's delta-only formes (Rotom appliances, Necrozma fusions, Crowned formes) own full PokeAPI lists, so @pkmn's delta storage never reaches pkdex.
- A forme that has rows in a later group but none in an earlier group where its species has rows is listed as informational.
- Shipped files may copy borrowed learnsets, marked as borrowed (section 13).

### 7.5 Egg moves and events

- Egg moves are stored exactly as PokeAPI lists them. In Scarlet/Violet that is first stages only. Gen 2 to 8 groups also list egg rows on some evolved species, the incense-baby chains such as Marill and Snorlax (21 rows in gold-silver up to 119 in ultra-sun-ultra-moon). [Prevo egg move resolution](./tickets/024-prevo-egg-move-resolution.md) corrected the Learnset model's "first stage only". Resolving prevo egg moves is the client option `includePrevoEggMoves` (section 14.6). Flattening at build is excluded.
- Events are not learn records, and the method enum has no `event`. The build indexes event moves by move, so "who can learn X" doesn't scan every event. The client may show event moves as method `event` when it flattens. Events are referenced by forme plus list index.

### 7.6 Default scope

A lookup with no version group answers from the first group where the forme has a learnset (owned or borrowed), in this fixed order, kept in this one place:

1. `scarlet-violet`
2. `legends-za`
3. the rest, newest first by release

`champions` is never a default, because `train` marks a battle roster, not a way of learning, but callers can ask for it. The response names the version group it used. A forme whose only rows are in Champions gets an empty default, and its availability explains why. Section 14 says how the client surfaces this.

Excluded: generation- or game-scoped records, a battle-legality learnset, tm/hm/tr methods, a folded `other` method, a runtime fallback to the default forme, flattening egg moves onto evolved formes, and `event` learn records.

## 8. Evolution

Source: [Evolution model](./tickets/008-evolution-model.md). Facts come from all 702 live PokeAPI `pokemonevolution` rows (2026-12-01).

### 8.1 Chains

- An Evolution chain record holds its member species, an optional `babyTriggerItem`, and a flat list of Evolutions.
- Every species belongs to exactly one chain, single-species chains included. The chain key is the root species' ID, not PokeAPI's numeric chain id.
- The Evolution model Answer also put `evolutionChain` on Species. [Field inventory](./tickets/017-field-inventory.md) later dropped that field because the species-chain index (section 13) answers the same lookup, so Species has no `evolutionChain`.
- Formes carry no `prevo` or `evos` copies. Clients derive them from the chain.
- `babyTriggerItem` is the item a parent must hold for an egg to hatch as the chain's root (Full Incense for Munchlax). The build checks it against the nine known incense babies. Today it is null on all 541 chains. PokeAPI lists 540 chains, but its chain 250 has two roots (Phione and Manaphy), and every species sits in exactly one chain keyed by its root, so the build splits chain 250 into two single-species chains. The build therefore has 541 chains and 549 evolutions, and the data wins over the earlier 540.
- Mega, Primal and Gmax are not evolutions. They stay `changesFrom`/`revertsTo` (section 4.4).

### 8.2 Endpoints

- An Evolution goes from one forme to another, and either end may also name an appearance.
- A PokeAPI row with no required form means the species' default forme. Sneasel's two Weavile rows sit on one Sneasel→Weavile edge, and Goomy→Sliggoo-Hisui and Mime Jr.→Mr. Mime-Galar are their own edges.
- An omitted appearance means "any appearance" on the from side (Mothim from any male Burmy). On the to side it means the evolution doesn't decide it (Spewpa→Vivillon). A named appearance is exact (Shellos East→Gastrodon East).
- So the base look can be named, a forme that has appearances gets a default appearance entry, named from @pkmn `baseForme` (Burmy `plant`, Shellos `west`; section 5.3). A PokeAPI row whose required or evolved form maps to a default appearance names it exactly: Burmy `plant` → Wormadam next to Burmy `sandy` → Wormadam-Sandy, Shellos `west` → Gastrodon `west`, Deerling `spring` → Sawsbuck `spring`. A default-look row of a forme with no appearances (`wormadam-plant`) resolves to the bare forme. An endpoint's appearance must be in that forme's `appearances`, the default included.
- A PokeAPI-only required form resolves through the crosswalk (section 5.5), never as an ID. Besides becoming an appearance or being dropped, a PokeAPI-only form can become a condition. The crosswalk maps `rockruff-own-tempo` to the forme `rockruff-dusk`, and a small build table (`tables/evolution-form-conditions.json`) says that form row is the `ability` condition Own Tempo on the Rockruff→Lycanroc-Dusk evolution. The evolution starts at the base Rockruff forme with that condition, so @pkmn's `rockruff-dusk` prevo edges are exceptions in `exceptions/evolution-prevo.json` (section 8.5).
- **Milcery** ([Alcremie cream and sweet rows](./tickets/026-alcremie-cream-and-sweet-rows.md)). PokeAPI's 63 Milcery rows, one per Alcremie form row, resolve through the cream merges (section 5.5) to nine Evolutions, Milcery → Alcremie `<cream>`, the default `vanilla-cream` included. Each Evolution has seven methods, one per sweet. They differ only in the `heldItem` sweet, so section 8.4 keeps them apart. Every method is event `spin` with a `spin` condition, a `timeOfDay` and the `heldItem`, tagged `sword-shield` and `current`. The cream comes from time and spin alone. Day gives Vanilla Cream (clockwise, under 5 s), Ruby Cream (counterclockwise, under 5 s), Caramel Swirl (clockwise, 5 s or more) and Ruby Swirl (counterclockwise, 5 s or more). Night gives Matcha Cream, Salted Cream, Lemon Cream and Mint Cream in the same order, and dusk with 10 s or more in either direction gives Rainbow Swirl.
- **Sweet check.** The resulting sweet is read from the `heldItem` and is never stored on the appearance. A fail-only build check guards that: on the raw PokeAPI rows, before crosswalk resolution, every Milcery row's evolved form name must end with `-<held item's PokeAPI name>`. It decides no data. A mismatch fails the build, because the sweet could no longer be read from the held item.

### 8.3 Methods and conditions

- An Evolution has one or more evolution methods, and any one is enough. A method has one evolution event and a list of typed evolution conditions that must all hold. There is no NOT or nested OR.
- **Event.** PokeAPI's trigger vocabulary as a closed enum of 17 values: `level-up`, `trade`, `use-item`, `shed`, `spin`, `tower-of-darkness`, `tower-of-waters`, `three-critical-hits`, `take-damage`, `in-battle-level-up`, `agile-style-move`, `strong-style-move`, `recoil-damage`, `use-move`, `three-defeated-bisharp`, `gimmighoul-coins`, `meltan-candies`. An unknown upstream trigger fails the build until it is mapped. "Trigger" stays reserved for forme changes.
- **Conditions.** Each is a tagged object from a closed catalogue: level {min}, friendship {min}, affection {min}, beauty, timeOfDay {values ⊆ day/night/dusk}, fullMoon, gender {M or F}, heldItem {item}, useItem {item}, knowsMove {move}, knowsMoveType {type}, location {location}, nearRock {moss or ice}, region {region}, partySpecies {species}, partyType {type}, tradePartner {species}, relativeStats {atk>def, atk=def or atk<def}, overworldRain, upsideDown, multiplayer, moveUsed {move, times}, steps {min}, damageTaken {min}, criticalHits {count}, defeatedLeaders {species, count}, itemCount {item, count}, candy {species, count}, nature {values}, ability {ability}, individualChance {percent} and spin {direction?, minSeconds?, belowSeconds?}. There are no free-text kinds.
- **Spin** ([Alcremie cream and sweet rows](./tickets/026-alcremie-cream-and-sweet-rows.md)). `direction` is `clockwise` or `counterclockwise`, and omitted means either way. `minSeconds` is an inclusive lower bound and `belowSeconds` an exclusive upper bound. At least one bound is present, and when both are, `minSeconds` is less than `belowSeconds`. The parser maps `SPIN_DIR 0` to clockwise, `SPIN_DIR 1` to counterclockwise, `SPIN_SEC n <` to `belowSeconds: n` and `SPIN_SEC n >=` to `minSeconds: n`. These cover all five spin expressions PokeAPI has today, Rainbow Swirl's direction-free `SPIN_SEC 10 >=` included.
- **Validation.** The validator holds an event-to-allowed-conditions matrix (`spin` only on spin, `moveUsed` only on use-move and the style events, exactly one `useItem` on use-item). Event `spin` allows only `spin`, `heldItem` and `timeOfDay`, and requires exactly one `spin` and exactly one `heldItem`. `individualChance` percents must add up across sibling methods that share one hidden value (Wurmple 50/50, Maushold 1/99).
- **Source translation.** PokeAPI's `condition_expression` RPN is parsed into `individualChance` and `spin`, and an unknown expression fails the build. `time_of_day: full-moon` becomes `fullMoon`. `near_special_rock` becomes `nearRock`, with the rock taken from a build table keyed by target.
- **Implied conditions.** A pkdex-owned table keyed by event lists the conditions each event implies but PokeAPI doesn't carry, with a cited source per entry: `gimmighoul-coins` → itemCount {gimmighoul-coin, 999}, `meltan-candies` → candy {meltan, 400}, `three-defeated-bisharp` → defeatedLeaders {bisharp, 3}, `three-critical-hits` → criticalHits {3}. Every event has an entry, most empty. An event missing from the table fails the build.

### 8.4 Versions

- Every PokeAPI row ships. Rows with identical event and conditions merge into one method with a `versionGroups` set, meaning "the games PokeAPI records this method for", not "only valid in".
- `current` is true when any merged row is `is_default`. It marks the Gen 9 snapshot method (the Leaf Stone for Leafeon), while older methods such as the moss rock stay.
- Every Evolution must have at least one current method, unless an exceptions entry lists it with a reason.
- This is not per-game fidelity. Evolutions take no generation overlays; version-group tags and `current` carry the game-specific fact.

### 8.5 References and cross-check

- Every reference is a canonical ID resolved at build time from PokeAPI numeric ids: forme, appearance, species, item, move, type, location, region, nature and version group. An unresolvable reference fails the build. Item data includes every evolution item (section 6.5).
- The build compares the current-method forme edges with @pkmn's forme-level `prevo`. A mismatch fails the build unless an exceptions entry lists it with a reason.
- Egg moves of earlier stages are the client option `includePrevoEggMoves`, which walks the chain's Evolutions (section 14.6). It needs no new data or index.

Excluded: a nested per-species tree, PokeAPI numeric chain ids, a flat optional-field bag, a general boolean expression tree, any free-text field (Bulbapedia text and @pkmn `evoCondition` prose alike), and shipping only `is_default` rows.

## 9. Sprites

Source: [Sprite model](./tickets/010-sprite-model.md). Grilling log and facts: [010-sprite-model-grilling.md](./assets/010-sprite-model-grilling.md). Scripts: [010-sprite-model-scripts/](./assets/010-sprite-model-scripts/).

### 9.1 Source, host and existence

- PokeAPI/sprites is the only sprite source and the only host pkdex points at. Showdown, msikma/pokesprite, pokepast.es and `nationalpokedex/phms` are dropped. @pkmn `spriteid` plays no part. pkdex ships no Showdown sprite keys; a consumer who builds Showdown URLs from `sourceIds.showdown` does so at their own risk, against Showdown's request.
- A sprite exists when its PokeAPI key is non-null and its path is in the git tree of PokeAPI/sprites at the pinned commit. The tree comes from a blobless, no-checkout, depth-1 clone and `git ls-tree`. No HEAD requests. When the two disagree, the entry is dropped and reported (check 8). Tree files PokeAPI doesn't reference are not added.
- **Sprite commit.** Each data rebuild pins PokeAPI/sprites HEAD at fetch time and records the SHA with the PokeAPI snapshot provenance. A release ships exactly one SHA.

### 9.2 Subjects

- A forme takes sprites from the PokeAPI `pokemon` row named by its `sourceIds.pokeapi`. A forme with no `pokemon` row takes sprites from the non-default `pokemon-form` row it matches by exact name, and `sourceIds` doesn't change. This covers 45 formes (the Arceus and Silvally types, the Genesect drives, Cherrim Sunshine, Pichu Spiky-eared, Vivillon Fancy and the Sinistea, Sinistcha, Poltchageist and Polteageist looks). It reads the forme's own row, so it is not borrowing. Default form rows and rows matched through a crosswalk entry are never read this way, and a `pokemon` row added later wins ([Match unmatched PokeAPI form rows](./tickets/046-sprite-form-row-matching.md)).
- A non-default appearance takes sprites from its own `pokemon-form` row. When a crosswalk `merge` targets the appearance, that row is the merge's primary. The non-primary rows' sprite files don't ship, and they are not sprite gaps, because the appearance has sprites. For Alcremie, each non-default cream has the Strawberry Sweet sprites (`869-ruby-cream-strawberry-sweet`), `vanilla-cream` has the forme's sprites as a default appearance, and the other 54 sweet looks ship no sprites ([Alcremie cream and sweet rows](./tickets/026-alcremie-cream-and-sweet-rows.md)).
- A default appearance has no sprite record. It is the forme's sprites: every lookup whose subject is the (forme, default appearance) pair resolves to the forme's sprites, and PokeAPI's default form row is not read for sprites. A default appearance is never a sprite gap, and check 4 does not apply to it ([Default appearance identity](./tickets/023-default-appearance-identity.md)).
- An item takes one `default` sprite from its PokeAPI item row (section 6.5).
- Nothing borrows: not from the default forme, the species, or a crosswalk merge sibling. In a crosswalk `split`, the entry may name exactly one target as sprite owner. With no owner named, every target is a sprite gap.

### 9.3 Vocabulary

A checked-in table maps each of PokeAPI's 247 sprite keys to a (sprite set, sprite variant) and gives the folder and extension for each pair.

- Sprite variant: front or back, shiny or not, female or not. The female flag is only for real female-difference files. Gender formes such as Meowstic-F use the non-female variants.
- Style sets: `main`, `home`, `official-artwork`, `dream-world`, `showdown`, `official-artwork-red-blue`, `official-artwork-red-green` and `official-artwork-gold-silver`.
- Game sets are named by the narrowest game record the folder covers: the version group ID (`scarlet-violet`, `black-white`), or the version ID where the folder covers one version (`gold`, `silver`). Animated, icon and Gen 1 and 2 extra sets add a suffix: `-animated`, `-icons`, `-gray`, `-transparent` or `-gbc`.
- The table records each game set's link to its version group or version. The three historical artwork sets link to their version groups. Other style sets have no link.
- Every PokeAPI sprite key ships in some set, icons included.

### 9.4 Storage and URLs

- For each present (set, variant), the data stores only the file stem (`201-b`, `10100`). The URL is `base + folder(set, variant) + "/" + stem + extension(set, variant)`. The folder and host are never stored. The stem is stored per entry, because 31 form rows mix stems.
- The client offers a default base of `https://raw.githubusercontent.com/PokeAPI/sprites/<sprite commit>/sprites/`, and callers may override it with a mirror or self-hosted copy (section 14). pkdex never hosts or bundles images. The docs tell heavy users to mirror.
- **No fallback.** A missing (set, variant) is absent. Any precedence ("HOME, else official artwork") is an explicit caller or client choice, and it reports which set and variant it returned.
- The on-disk encoding is in section 13.

### 9.5 Build checks

Checks 1 to 7, 9, 10 and 11 fail the build. Check 8 only reports.

1. Every derived path equals PokeAPI's path for that key.
2. Every shipped path is in the pinned tree.
3. Within one subject, no two (set, variant) entries share a path.
4. A non-default appearance never has the same path as its forme for the same (set, variant).
5. A forme or appearance with no sprite must be on the checked-in sprite-gap list with a reason (the list ships in `exceptions/sprite-gaps.json`, see [Implement sprites](./tickets/032-sprites.md)). Items with no sprite also go on the list, and a missing item sprite does not fail the build ([Item data scope](./tickets/018-item-data-scope.md)).
6. A PokeAPI sprite key missing from the (set, variant) table fails.
7. A stale gap-list entry fails.
8. Reported: PokeAPI paths missing from the tree, and the count of tree files no entry uses.
9. A split entry's named sprite owner must be one of its own targets.
10. Every game set link resolves to an existing version group or version record.
11. A forme that reads a `pokemon-form` row never has the same path as that row's `pokemon` row for the same (set, variant). Pairs present on only one side are skipped ([Match unmatched PokeAPI form rows](./tickets/046-sprite-form-row-matching.md)).

Output is sorted and deterministic.

Excluded: other hosts, HEAD checks, existence from PokeAPI's JSON alone or from the tree alone, stored URLs or hosts, `master` as the base, re-hosting or bundling images, borrowed sprites, the old `SpriteSource`/`SpriteVariant` enums, PokeAPI key paths as public vocabulary, a merged `gold-silver` set, and @pkmn `spriteid`.

## 10. Locations and encounters

Source: [Locations scope](./tickets/011-locations-scope.md). Terms are in [CONTEXT.md](../../../CONTEXT.md) under Locations.

### 10.1 Scope

- Encounters ship for every game version PokeAPI has encounter rows for: Gen 1 to Sword/Shield with both DLCs, Colosseum, XD, Let's Go and the Japanese Red/Green/Blue, about 117.6k raw rows. The Gen 1 and 2 filter goes. Encounters are per-game facts, not per-gen values, so the Gen 9 snapshot rule doesn't apply to them.
- Every PokeAPI location and location area ships (1,104 locations and 1,541 areas as of 2026-12-01), including places with no encounter rows such as Paldea and Hisui, so evolution-condition locations always resolve.
- PokeAPI is the only source. No second source fills gaps. The claim is "every encounter PokeAPI lists"; gifts and statics appear only where PokeAPI has rows.

### 10.2 Entities

- Location, Location area and Encounter are separate entities. The on-disk nesting and the lookup indexes are in section 13.
- **Location:** slug ID, English name, `region` (nullable; 91 PokeAPI locations have none) and its areas. `games[]` is dropped. Which versions have data in an area comes from its encounters.
- **Location area:** slug ID from PokeAPI's area name, parent location, English name. An unnamed area takes the parent location's name.
- **Encounter:** one per (area, version, forme, method, sorted condition set, level range), plus `rate`, the sum of the PokeAPI slot rarities that share that key. One row per version (Red and Blue each get their own rows). No raw slot ids, no max-chance field, no held items.
- Method and conditions keep PokeAPI's slugs verbatim, as string unions generated at build. There is no `other` bucket, and encounters with different condition sets are never merged.
- Location and area IDs are slugs, never numeric PokeAPI ids (section 5.2). An evolution `location` condition references a location ID (section 8.3). The Game entity has an ID for every version with encounter rows, mirror versions included. The PokeAPI pokemon to forme mapping must be total.

### 10.3 Coverage status

- Each game version has an encounter coverage status: `none` (zero rows, derived), `partial` (curated, with gap notes) or `present` (data exists and no game-specific gap is known). Nothing is called `complete`.
- Each coverage gap cites a PokeAPI issue or pull request:
  - ORAS is `partial`, citing its 526 rows against 1.5k to 4k for neighbouring games and the backfill still under way upstream (`#1542` surfing and fishing, `#1732` Routes 101 to 110, 2026-11-20).
  - XY, SM and USUM get a `#1454` shaking-grass note.
  - Dataset-wide: trades `#1451`, single-encounter pokemon `#695`.
  - Hisui `#1017` sits on Legends: Arceus, which is `none`.
- Granularity is the version. Gap notes may name areas.
- **Consumer contract.** An encounter lookup reports the coverage status of each version it covers and never returns a bare empty list. `none` means no data. `present` with no rows means not found in that game per PokeAPI. `partial` with no rows means not listed and possibly a gap, plus the notes. Section 14 gives the return shape.
- The README coverage table is generated from the coverage record.

### 10.4 Build checks

- **Fail:** a `none` version gains rows; a curated `partial` or `present` version has zero rows; an encounter's PokeAPI pokemon doesn't map to a pkdex forme; an encounter's version has no Game entry.
- **Warn:** rates in one (area, version, method, condition set) group sum past 100. Swarm, radio and time conditions replace slots, so this is legitimate data.
- **Report:** per-version row-count deltas against the previous snapshot, in the build report and release notes. A `partial` version whose count changes is flagged for review.

Excluded: dropping or deferring encounters, filling gaps from datamines, Serebii or hand curation, nesting encounters inside locations as the canonical model, per-version-group rows, a hand-written method enum, per-location coverage curation, and a `complete` status.

## 11. Pokédexes

Source: [Pokédex coverage](./tickets/020-pokedex-coverage.md). Script: [020-pokedex-coverage-scripts/](./assets/020-pokedex-coverage-scripts/). Terms are in [CONTEXT.md](../../../CONTEXT.md) under "Pokédex", "Pokédex entry" and "Pokédex coverage".

### 11.1 What ships

- Every PokeAPI `pokedex` row except `conquest-gallery`: 34 dexes. That covers the National dex, every regional and DLC dex, Legends: Z-A (`lumiose-city` with 232 entries, `hyperspace` with 132) and the `champions` roster.
- Paldea's three dexes (`paldea`, `kitakami`, `blueberry`) and Galar's three are separate records. DLC shows in each dex's version groups. There is no parent link.
- `conquest-gallery` is a crosswalk `drop` (no version group or region; Conquest content is dropped elsewhere).
- Excluded: the National dex alone, dropping `champions`, and synthetic `regional-alola`-style dexes. "All Alolan formes" is a formes filter on `region`.

### 11.2 Source and IDs

- PokeAPI `pokedex` and `pokemon_dex_number` only. @pkmn has no regional dex data, and its `num` serves only as a check on the National dex.
- `pokedex` is a closed crosswalk resource (section 5.5). A new PokeAPI dex either ships or needs a `drop` entry, or the build fails. A dex-number row whose species doesn't resolve fails the build. Today all 1,025 species in dex rows match a canonical species ID exactly.
- A Pokédex ID is the PokeAPI name verbatim (`national`, `original-johto`, `letsgo-kanto`, `lumiose-city`), and `sourceIds.pokeapi` holds the same name. The build checks each ID against the slug pattern.

### 11.3 Entries

- An entry is `{species, number}`, with `species` a species ID, in number order. PokeAPI numbers species, not formes. This replaces the [Domain model](./tickets/004-domain-model.md) note that an entry may name a species plus an optional forme.
- Which forme a game's dex shows (Paldean Wooper in the Paldea dex) is per-game fidelity and out of scope. A dex's region (Kitakami is in Paldea) is not a forme's region tag.
- Deleted: `REGIONAL_OVERRIDES`, `PARENT_DEXES`, `EXPANSION_DEXES` and the synthetic dexes. Excluded: a curated forme list per dex, and matching a dex's region to forme region tags.

### 11.4 Record

`pokedexes/{id}.json` holds:

| Field | Value |
|---|---|
| `id`, `name`, `sourceIds` | PokeAPI name, PokeAPI English name (`Original Johto`, `Lumiose`) |
| `introducedIn` | lowest generation among its version groups. `national` has none, so it gets an exceptions-file entry. |
| `region` | PokeAPI region name. Absent on `national` and `champions`. |
| `versionGroups` | PokeAPI's list. Empty on `national`. |
| `isMainSeries` | PokeAPI. `false` only on `champions`. |
| `entries` | `[{species, number}]` in number order |

Dropped: `description`, `isDLC`, `parentPokedex`, `expansions`, `games` and `generation`.

- `national` ships like every other dex. The build asserts its entries and species `num` agree both ways (all 1,025 match today).
- Pokédex, location and forme `region` values share one vocabulary, PokeAPI's region names. The build checks every value against PokeAPI's `region` table. No `regions` closed set ships.
- Each dex is scoped by its version groups, so later generation overlays don't touch it.

### 11.5 Index and reverse lookup

- `pokedexes/index.json` carries `id`, `name`, `sourceIds`, `region` and `versionGroups`. `isMainSeries` stays out. A `region` filter skips `national` and `champions`.
- `indexes/species-pokedexes.json` maps each species ID to `[[pokedexId, number]]` (7,810 pairs, 164 KB minified). The client call is `pokedexes.forSpecies(speciesId)` (section 14).
- **Naming.** The [Pokédex coverage](./tickets/020-pokedex-coverage.md) Answer hands the name of the species index's dex-number field to spec assembly: the [Client API contract](./tickets/014-client-api-contract.md) calls it `nationalDex` and [Field inventory](./tickets/017-field-inventory.md) calls it `num`. They are the same value, and this spec uses `num` for the field on the species record and in the species index. Wherever section 14 or 13 text says `nationalDex`, read `num`.

### 11.6 Uncovered dexes

- Each version-group record gets `pokedexCoverage`: `present`, `no-dex` (the game has no Pokédex) or `not-in-sources` (it has one, PokeAPI lacks it).
- `present` is derived: some shipped dex lists the group. The other two come only from a curated `pokedex-coverage` table in the encounter-gap format (key, status, reason, citation, date added).
- A group with no dex and no table entry fails the build. An entry for a group that now has a dex is stale and reported.
- Today 30 groups are `present`, `colosseum` and `xd` are `no-dex`, and none is `not-in-sources`. All 32 PokeAPI version groups ship as records.
- Excluded: placeholder pokedex records with no entries, and status on game records.

### 11.7 Validation

All are errors:

- a duplicate number or species within one dex;
- a numbering gap after a dex's first number (Unova starts at 0 and passes; `champions` has an exceptions entry "roster numbered by national dex" and instead each of its numbers must equal the species `num`);
- `national` disagreeing with species `num`, either way;
- an unresolved entry species, through the integrity pass (section 5.6);
- a non-dropped PokeAPI dex row missing from the output, and an invalid region value;
- any pokedex file or the reverse index over the 1 MB file cap (the largest, `national`, is 36 KB minified).

A dex with fewer entries than the game but no numbering gap can't be detected from the sources.

## 12. Pipeline and validation

Source: [Pipeline architecture and validation gate](./tickets/012-pipeline-and-validation.md). Evidence: [01-ingestion-core.md](./assets/review/01-ingestion-core.md), [05-tests-docs.md](./assets/review/05-tests-docs.md).

### 12.1 Stages

The build runs four stages in a fixed order: fetch, transform, validate, write.

- **Fetch** writes every raw source response to the source cache. It is the only stage that touches the network. It also pulls PokeAPI's `machine` table (paged like learnsets) for the learn record `machine` attribute, and the PokeAPI/sprites tree and pinned SHA (section 9.1). A network error fails the fetch and never records a sprite as missing.
- **Transform** is a graph of pure steps over the source cache. Each step declares named inputs and outputs, and the runner orders steps by those declarations. A cycle is a build error. Steps pass data in memory, never read the output directory, and never change another step's output. (Tags declare evolutions as an input, section 6.6.)
- **Validate** runs on the whole in-memory model (section 12.3).
- **Write** happens only when validation reports no `error`.
- `--phase` goes away. Every build transforms everything from the cache. Flags choose only what to fetch. `--only <step>` is a dev flag that runs one step and its dependencies, prints the result, and never writes.

### 12.2 Source cache, fetching and determinism

- Raw responses live in a gitignored `.cache/sources/`, keyed by source, query and a hash of the variables. The default mode fetches only missing entries. `--refresh [source]` fetches again. `--offline` fails at the first missing entry. The two flags can't be combined. CI always runs with `--refresh`.
- A committed **source manifest** records the installed @pkmn package versions, the PokeAPI fetch date, the sprite commit, and each query's row count and content hash. It holds the only dates in committed build files. A manifest diff is the signal that sources changed.
- @pkmn is not cached. The lockfile pins it, and the build fails when the installed @pkmn version differs from the lockfile's.
- One GraphQL wrapper serves every query: a timeout, a fixed number of retries with backoff on 429, 5xx and network errors, and a generic User-Agent. Every query has `order_by` and is paged, and the fetched row count must equal the aggregate count from the same run. Exhausted retries fail the build.
- **Deterministic output.** The same cache and code produce byte-identical output. Top-level records sort by canonical ID with a plain code-unit compare (`localeCompare` is banned). Every nested array has a documented order (sorted by named keys, or a named source order such as PokeAPI `order`), and the schema doc states each rule. Object keys come out in schema order, because the writer serializes the validator's parsed output. Data files hold no timestamps, commit hashes or machine paths. Minification is in section 13.

### 12.3 Validation gate

Every check collects its failures, and the build reports them all at once. An `error` blocks the whole write. A `report` finding goes into the build report and never blocks.

The `error` checks:

1. **Schema.** Every record passes its entity schema: closed enums, required fields, types, no placeholders.
2. **Referential integrity** (section 5.6).
3. **Domain invariants.** The rules in sections 4 to 11, among them the evolution event-to-condition matrix, the current-method rule, `fixedGender`, learn record uniqueness and conflicts, and crosswalk completeness.
4. **Source completeness.** Each paged fetch returned exactly its aggregate count.
5. **Golden fixtures** (section 12.7).
6. **Shrink.** An entity whose record count dropped since the previous build fails, unless the run passes `--allow-shrink` (local runs only) or the shrink acceptance file lists the entity with its delta and a reason (the only way in CI). Growth is reported, never blocked. Hand-written count thresholds are gone.

Also errors: the mega learn-row check (a mega row is dropped only after it matches the revert target's rows, unless an exceptions entry lists the forme), the machine join (a `machine` learn row with no machine for its (move, version group)), and the sprite checks 1 to 7, 9 and 10 (section 9.5).

The @pkmn learnset cross-check (section 7.1) is a `report`: allowlisted deltas stay silent, and new deltas and stale allowlist entries go into the report. PokeAPI lag never fails a build.

### 12.4 Exceptions file

Every allowlist and exceptions table (the learnset cross-check allowlist, the absent-field exceptions of section 6.1, the shrink acceptance file, the evolution exceptions, the tag exceptions) uses one format: one committed file per check, each entry holding a key, a reason and the date it was added. A schema-checked loader reads them, so a malformed entry or a missing reason is an `error`. An entry that no longer matches anything is a `report` finding.

### 12.5 Schemas

- Each entity has one runtime schema in TypeScript, and the TS types are inferred from it. No code imports data JSON for its types.
- The schema library is an implementation choice, but it must return parsed output in schema key order and export JSON Schema. Section 13 says whether JSON Schema ships.
- The validator is not parameterized by generation. Later generation overlays get their own schemas. No check outside the golden fixtures may hard-code a Gen 9 value for a field that can vary by generation.

### 12.6 Write, manifest and report

- **Write.** The build writes every file to a staging directory beside the output root, on the same filesystem, then swaps it in with renames. An error before the swap deletes staging and leaves the previous output as it was. A stale staging directory from a crash is deleted when the next build starts.
- **Build manifest.** A committed build manifest sits beside the output. It holds each entity's record count, a content hash per output file, and a pointer to the source manifest. The shrink check compares against it. A missing manifest skips the shrink check and says so in the report. With the data tree out of git (section 13), the build manifest stays committed, and the shrink check compares against the last released build manifest.
- **Build report.** Each run writes JSON plus a Markdown summary to a gitignored `.cache/reports/`, failed runs included. It holds every `report` finding, every `error` on a failed run, stale exception entries, count deltas, the build-code commit with a dirty flag, and the ID diff (section 5.7). CI uploads it as an artifact. It is never committed. To tell whether a data diff came from code or sources, compare source manifests.

### 12.7 Tests

The `count >= N` tests and the table DSL with positional array matching are deleted. Five suites replace them:

1. **Transform unit tests** against committed source fixtures in `tests/fixtures/sources/`: real responses trimmed to a few records, refreshed by a script, including a branching chain, a mega, a regional form, a gender-fixed species and a TM learn, plus one deliberately broken source row per `error` check. The `toId` cases of section 5.1 live here.
2. **The validator over the output.** It also compares each file's hash with the build manifest. With data out of git it runs on a fresh build from the source fixtures or the CI source cache.
3. **Golden canonical records**, the same set the gate uses. The set covers each entity, Gen 1 species, and at least one record per domain-invariant edge (a mega, a regional form, a gender-fixed species, a branching evolution, a TM learn).
4. **The determinism test:** build twice from the source fixtures and compare hashes.
5. **A `toId` lint test:** no code outside `toId` derives an ID by string manipulation.

The full-cache build is not part of `bun test`. Sections 14 and 16 say who owns public API tests, the packed-artifact smoke test and the CI workflow.

Excluded: numbered or reordered phases, steps that read earlier output from disk, partial `--phase` runs, committed raw responses, alphabetical key order, timestamps in data files, hand-written count thresholds, a third severity, a hard fail on the @pkmn cross-check, a generation-parameterized validator, and the build-code commit in a committed manifest.

## 13. Distribution

Source: [Distribution shape](./tickets/013-distribution-shape.md), with the measurements in its [scripts folder](./assets/013-distribution-scripts/sizes.json) and the host checks in the [hosting limits asset](./assets/013-hosting-limits.md). The [Pokédex coverage](./tickets/020-pokedex-coverage.md) index addition and the [Item data scope](./tickets/018-item-data-scope.md) machines rule are folded in where the ticket was written before them.

### 13.1 Channels and packaging

- One build writes one data tree, `data/`. The `pkdex` npm package carries it. jsDelivr serves the same files from the npm tarball at version-pinned URLs (`cdn.jsdelivr.net/npm/pkdex@0.4.2/data/species/pikachu.json`), and a GitHub Release asset zips the same tree. The docs tell CDN users to pin an exact version, because jsDelivr caches `@latest` and range URLs for up to 7 days. GitHub Pages is excluded for now. Section 16 may add it.
- jsDelivr served a deep file from a 7,453-file npm package with CORS `*`. Neither jsDelivr nor npm documents a file-count limit. Two risks remain: npm's terms bar using the registry "as a general purpose database" (pkdex is one versioned package and nothing queries the registry per entity), and jsDelivr's terms page could not be read. If jsDelivr objects, the release zip and a GitHub Pages deploy of the same tree are the fallback, and section 16 owns that switch.
- **One package.** `dist/` (client and types) and `data/` ship in the one `pkdex` package for 0.x. All data sits under `data/`, so a later split is a move, not a reshape. A split is a section 16 question if install size draws complaints.
- **No version in the path.** The package version pins the schema, so there is no `data/v1/`. `data/meta.json` states `schemaVersion` and `dataVersion`.
- **Channel contents.** npm carries `dist/` plus `data/`. jsDelivr serves the tarball as is. The release zip is exactly `data/`, byte-identical to the npm copy.
- **Built data leaves git.** `data/` is gitignored build output, produced in CI and published to npm and the release zip. Git is not a channel. The build manifest stays committed (section 12.6).

### 13.2 Layout

Keyed entity types get one file per entity plus an `index.json` listing every ID with summary and filter fields. Small closed sets are single files. Whole-dataset bundles are not shipped.

```
data/
  meta.json  manifest.json  NOTICE  LICENSE-DATA
  renames.json                         {type: {oldId: currentId}}, section 16.2
  types.json  natures.json  games.json  version-groups.json  generations.json  learn-methods.json
  machines.json                        {versionGroup: {moveId: machineItemId}}
  species/index.json  species/{speciesId}.json     species + formes (with events) + appearances
  learnsets/{formeId}.json
  moves/  items/  abilities/  pokedexes/           index.json + {id}.json
  evolution-chains/index.json  evolution-chains/{rootSpeciesId}.json
  locations/index.json  locations/{locationId}.json        location + its area IDs
  location-areas/{areaId}.json                     area + its encounters
  location-areas/index.json                         area list (added by the client ticket)
  sprites/{speciesId}.json
  indexes/forme-species.json           formeId -> speciesId
  indexes/species-chain.json           speciesId -> root species (chain file)
  indexes/species-pokedexes.json       speciesId -> [[pokedexId, number]]
  indexes/move-learners/{moveId}.json
  indexes/forme-encounters/{formeId}.json
```

- `indexes/species-pokedexes.json` is the one addition from [Pokédex coverage](./tickets/020-pokedex-coverage.md) (section 11.5).
- The `index.json` fields come from the sections that own them: section 6.6 lists the tag, flag and item fields, section 11.5 the Pokédex fields. Until a field list names more, an index carries the ID, the name and the species-forme links. `nationalDex` in the client contract means `num` (section 11.5).
- **Species, formes and appearances.** `species/{speciesId}.json` embeds the species, all its formes, each forme's appearances and each forme's `events` list. `indexes/forme-species.json` resolves a forme ID to its species file in one lookup. Separate forme and appearance trees are excluded (a forme read would take three fetches), and so is one file per forme (it copies species data into every forme).
- **Sprites.** No image files ship. `sprites/{speciesId}.json` holds the logical content of section 9.4, written under the rules of section 13.5. The 11.3 MB `sprites.json` is not carried over whole. The sprite model gave the on-disk encoding to this ticket, and this ticket fixed only the path and the general encoding rules of section 13.5 and handed the contents back. No compaction scheme (default stem, bitmask) was chosen. See G2 in section 19.
- **Machines.** Learn records in the tree carry no `machine`. `machines.json` holds it once per (version group, move), and the client joins it back. The build fails if a (version group, move) pair maps to two machines. This matches the learnset rule that a record conflicting only on `machine` fails.
- **Locations and encounters.** Each encounter is stored once, in `location-areas/{areaId}.json`. `locations/{locationId}.json` holds the location and its area IDs. `indexes/forme-encounters/{formeId}.json` is a generated copy of that forme's full encounter rows, so "where do I find X" is one fetch. A species-level query reads its formes' files. The location and area files are the only sources of truth, and the forme index is never edited by hand.

### 13.3 Learnset files

- **Shape.** `learnsets/{formeId}.json` is `{"versionGroups": {vg: {method: [entry]}}, "borrowedFrom": {vg: [formeIds]}}`. An entry is a bare move ID when level, order and enhancement level are all absent. Otherwise it is the tuple `[moveId, level|null, order|null, enhancementLevel?]`. `level` exists on level-up records only, so a later position in a non-level-up entry gets `null`. That happens only on the 194 `reminder` rows that carry an enhancement level. This is the one tuple shape, and the schema documents it once. The client rebuilds the logical learn record from the file.
- **Size.** Measured on the full 665,810-row fetch: 9.36 MB minified, 643 KB gzip, median 5.7 KB per forme, maximum 34.6 KB. Plain records are 49.9 MB (3.19 MB gzip). The measurement keys files by PokeAPI pokemon name and omits borrowed copies, so sizes shift by a few percent. An integer-indexed single file is excluded: it saves 3.4 MB but cannot be read without its dictionaries.
- **Borrowed learnsets ship as marked copies.** The forme record keeps the `learnsetFrom` pointer (section 7.4). The learnset file also carries the borrowed groups as copies under `versionGroups`, and `borrowedFrom` names the sources for each copied group. `borrowedFrom` is omitted when empty. The build checks that each copy equals the union of its sources, and that per version group a forme owns or borrows, never both. The build report records the bytes the copies add.
- **Events.** Event list order cannot be confirmed stable. @pkmn's `eventData` is a plain array with no event IDs and no ordering guarantee. Event references (forme ID plus list index) are therefore valid only within one `dataVersion`, and the schema docs say not to persist them across versions. If consumers need persistent event IDs, content-derived IDs go to section 16 as a deferred item. The build checks that every indexed (forme, event index) exists and delivers the indexed move.

### 13.4 Precomputed indexes

- `indexes/move-learners/{moveId}.json` is `{"versionGroups": {vg: {method: [formeId]}}, "events": [[formeId, eventIndex]]}`. Borrowing formes are listed under their own ID, which the marked copies make automatic. The version-group part alone measures 834 files and 7.8 MB, median 3.2 KB, maximum 141 KB. The forme-keyed shape `{formeId: {vg: [methods]}}` is excluded at 19.4 MB with a 364 KB maximum.
- `indexes/forme-species.json`, `indexes/species-chain.json` (each species to its root species, which names the chain file) and `indexes/species-pokedexes.json`.
- Type, ability and egg-group lists are left out. The client derives them from the `index.json` files.

### 13.5 Encoding, root files and contract

- **Encoding.** Minified UTF-8 JSON with full field names and a fixed key order. There are no tuples outside learnsets and indexes. Absent optional fields are omitted, never written as null, except inside a learnset tuple where position needs `null`. The shipped tree has no pretty-printed or gzipped copies, because npm and the CDN compress already. JSON Schema shipping follows section 12.5.
- **`meta.json`** holds `schemaVersion`, `dataVersion`, `generatedAt`, source versions (the @pkmn package versions and the PokeAPI snapshot date) and per-type counts. Version information lives only there, and entity files carry no envelope. `generatedAt` comes from the release input, not the clock.
- **`manifest.json`** lists every file except itself, with its path, byte size and sha256, so mirrors and consumers can check that the npm, CDN and zip copies match. The build checks that the manifest and the `index.json` files agree. `manifest.json` is the one file exempt from the 1 MB budget in 13.6: it lists about 11.9k files and measures about 1.5 MB ([Implement the distribution layout and notices](./tickets/035-distribution-layout.md)).
- **`NOTICE` and `LICENSE-DATA`** sit inside `data/` so the zip and CDN copies carry them (section 3.2). The package root keeps its own NOTICE.
- **Public contract.** Paths and file shapes are part of the public 0.x contract, so a rename is a schema change under section 16. IDs match `^[a-z0-9]+(-[a-z0-9]+)*$` and are safe as file names everywhere. The build fails if an ID equals a reserved stem: `index` in a type directory, `meta` or `manifest` at the root, or a sibling directory name.
- **Deterministic output.** Fixed key order, sorted arrays and no clock values in entity files, so manifest hashes are stable between identical rebuilds (section 12.2).

### 13.6 Budget

The build enforces these (section 12.3):

- It fails if any file is over 1 MB or the unpacked tree is over 100 MB (jsDelivr's package limit is 150 MB), and it names the offending path. jsDelivr states a 20 MB per-file limit for GitHub files and none for npm.
- The build report records file count, unpacked size and tarball size for each release. It warns above 20,000 files. There is no file-count gate.
- **Estimate.** About 11,000 to 12,000 files, 30 to 50 MB unpacked and a 4 to 7 MB gzip tarball. Only the learnset and move-learner sizes are measured. The rest comes from today's single files as a proxy, and borrowed copies and encounters are unmeasured. The first build with real encounter data decides whether a file over 1 MB moves the cap or the layout. The ticket estimated about 2,100 items, and the measured item count is 2,236 ([Implement items](./tickets/042-items.md); [Item data scope](./tickets/018-item-data-scope.md) said 2,241), still far inside both limits. Measured by the first full build: 11,916 files, 64.0 MB unpacked and a 5.8 MB tarball, with the largest non-manifest file at 570 KB.

### 13.7 Excluded

npm only, Pages only, a Pages "latest" host, two packages in 0.x, schema-versioned paths, whole-dataset files, separate forme or appearance trees, plain learn records, an integer-indexed learnset file, `machine` on every record, pointer-only borrowed learnsets, a promise of cross-snapshot event order, forme-keyed move-learner indexes, per-area-only encounters, committing built data to git, per-file version envelopes, nulls for absent fields, and shipping images.

## 14. Client API

Source: [Client API contract](./tickets/014-client-api-contract.md), with the grilling log in [014-client-api-grilling.md](./assets/014-client-api-grilling.md). Two renames from later tickets apply: 014's `nationalDex` is `num` (section 11.5) and its `generation` is `introducedIn` (section 6.1), because [Field inventory](./tickets/017-field-inventory.md) owns field names. [Pokédex coverage](./tickets/020-pokedex-coverage.md) adds `pokedexes.forSpecies`.

### 14.1 Loading and data source

- **Async only.** Every lookup returns a Promise and reads only the files it needs from the data tree. Sync access is outside the contract. Concurrent reads of one file share one load.
- `createDex(options?)` returns a client, and several clients can coexist. Options are checked synchronously at creation. A malformed option or unknown key throws `bad-argument`. No I/O happens at creation.
- **Default data source,** chosen by export condition. `node` (Node, and Bun and Deno, which also resolve it) reads the installed package's `data/` through `new URL('../data/', import.meta.url)`. `default` fetches from jsDelivr pinned to the exact package version baked in at build (`pkdex@<version>`), never a floating tag.
- A custom `dataSource` is a base URL string or a reader `{ read(path): Promise<string | undefined> }`. The reader is the single seam for mirrors, the release zip and test fixtures, and its `undefined` means only "file missing". `spriteBase` overrides the sprite base URL. `cache: false` turns off the parsed-file cache, but concurrent loads still share one read.

### 14.2 Surface

- Plural namespaces with the same verbs: `species`, `formes`, `moves`, `items`, `abilities`, `pokedexes`, `locations` and `locationAreas`, plus the closed sets `types`, `natures`, `games`, `versionGroups`, `generations` and `learnMethods`. Each has `get(id)` and `list(filter?)`. A closed-set `list()` takes no filter. Closed sets are read from the data tree, not compiled in, so they follow the data version.
- `formes.get` reads the forme from its species file (one species-file read). `formes.species(formeId)` returns the species ID. `machines.get(versionGroup, moveId)` returns the machine item ID. `meta()` returns `meta.json`. `isId(s)` tests the ID pattern without a lookup. `pokedexes.forSpecies(speciesId)` resolves to `[{pokedex, number}]` with `pokedex` as an ID, in pokedexes-index order (PokeAPI id order, `national` first), and to `undefined` for an unknown species.
- Everything public, types included, comes from the main entry `pkdex`.

### 14.3 Not found, errors and input matching

- A `get` for an ID not in the type's index resolves to `undefined`, including a string that fails the ID pattern. The decision comes from the index, never from a 404.
- `PkdexError extends Error` carries `code`, `path?` and `cause?`. The codes are `load-failed` (I/O or network failure, or a file the index promises is missing), `bad-data`, `schema-mismatch` and `bad-argument` (misuse a type can't catch, such as an unknown version group or game ID, or a filter on an unknown field). `bad-argument` throws for sync misuse, rejects for async misuse and has no `path`. There is no `getOrThrow` twin.
- Every async call takes `{ signal }`. An abort rejects that call with the signal's reason and never cancels a shared load other callers wait on. Failed loads are not cached.
- Lookups take exact canonical IDs: no case folding, no trimming and no name matching.
- **Renamed IDs.** A call that takes an entity ID resolves a miss through `renames.json` in one hop and returns the current record (section 16.2). `record.id` is the only sign of a rename, and an ID with no entry still gives `undefined`.
- **`bySource`.** Source IDs resolve only through `<type>.bySource({ showdown } | { pokeapi })`, which takes exactly one key. It returns a readonly array of canonical references in index order, `[]` when nothing matches. It is an array because a crosswalk `split` gives several records one `sourceIds.pokeapi` (`embody-aspect`). Only shipped `sourceIds` resolve, so a merge's non-primary row gives `[]`: Alcremie's 54 non-Strawberry rows such as `alcremie-ruby-cream-love-sweet`, like a Z-move merge's non-primary row. **`formes.bySource` also resolves appearance source IDs** ([Index appearance source IDs](./tickets/051-appearance-source-ids.md)). A forme row's own match comes back as its ID and an appearance match as its `{ forme, appearance }` pair, forme first within a row, rows in index order. A default appearance shares its forme's Showdown ID, so that ID returns both (`vivillon` gives `vivillon` and `{ forme: 'vivillon', appearance: 'meadow' }`).
- **Appearances** are always the pair: `appearance(formeId, appearanceId)` as arguments and `{ forme, appearance }` in results. No joined string is accepted.

### 14.4 Filters and index fields

- Filters run only on `index.json` summaries, so a filter never loads entity files. One field takes a scalar (equals), a non-empty array (any of), `{ not: scalar | array }`, `{ all: array }` (contains every value, on array-valued fields such as `types`) or `{ min?, max? }` (inclusive, numeric fields; `min > max` is `bad-argument`).
- Fields combine with AND. There is no OR across fields. Matching is exact and case-sensitive. `false` and `0` are values, and `undefined` means no filter on that field.
- An unknown field is a compile error and a runtime `bad-argument`. An empty array is a compile error and matches nothing at runtime.
- Results come back in index order. `list` returns all matches with no pagination.
- An index carries the ID, the display name, `sourceIds` and exactly the fields its filter accepts. The filter type is derived from the index type. The minimum fields 014 assumed, with the later additions:

| Index | Fields |
|---|---|
| species | `num`, `introducedIn`, forme IDs, `tags` (section 6.6) |
| formes | `species`, `kind`, `battleOnly`, `types`, `abilities`, `availability`, `region` (section 6.6) |
| moves | `type`, `category`, `power`, `accuracy`, `pp`, `flags`, `gimmick` |
| items | `category`, `pocket`, `attributes`, `availability`, `introducedIn` |
| abilities | `introducedIn`, `flags` |
| pokedexes | `region`, `versionGroups` (section 11.5) |
| locations | `region` |
| evolution chains | species IDs |

One exception to "exactly the fields its filter accepts": a `formes` row of a forme with appearances also carries `appearances: [{ id, sourceIds }]`, which only `formes.bySource` reads. It is not a filter field, so the filter type and the runtime check both reject it. Field inventory adds an index field only with a stated filter use. `availability` on items is absent for the 1,656 PokeAPI-only items, and the client must not default it ([Item data scope](./tickets/018-item-data-scope.md)).

### 14.5 Returned objects and typing

- Each parsed file is deep-frozen once when cached, and every result is typed `DeepReadonly`. List results are fresh arrays of frozen records. The docs point to `structuredClone` for a mutable copy.
- ID types are plain named aliases such as `type FormeId = string`. There are no brands and no generated literal unions.

### 14.6 Learnsets

- `learnsets.get(formeId, { versionGroup?, method?, includeEvents?, includePrevoEggMoves?, signal? })` resolves to `undefined` for an unknown forme. Otherwise it returns `{ forme, versionGroup, borrowedFrom?, records }`.
- **Default scope.** With no `versionGroup`, the default order of section 7.6 picks the first group with owned or borrowed data, never `champions`, and `versionGroup` names it. It is `null` only when no group outside Champions has data, and then `records` is empty. An explicit `versionGroup` never falls back: with no data the result is `{ versionGroup: <given>, records: [] }`. An explicit `champions` is allowed. An unknown group ID is `bad-argument`.
- `records` are rebuilt from the file's tuples as `{ move, method, level?, order?, enhancementLevel?, machine? }`. `machine` is joined from `machines.json` for method `machine`. `borrowedFrom` is set when the group is a borrowed copy. `method` takes the filter forms.
- **Event flattening.** `includeEvents: true` adds `{ move, method: 'event', event: { forme, index }, generation }` records. It is off by default, because events have a generation and no version group. `method: 'event'` without it is `bad-argument`.
- `learnsets.versionGroups(formeId)` lists the groups with data. All groups are never returned at once.
- Reverse lookup: `moves.learners(moveId, { versionGroup?, method?, includeEvents? })` reads `move-learners`, follows the same group rules and returns `{ versionGroup, formes: { [method]: formeId[] }, events? }`, or `undefined` for an unknown move.
- **Prevo egg moves** ([Prevo egg move resolution](./tickets/024-prevo-egg-move-resolution.md)). `includePrevoEggMoves: true` adds the egg moves of earlier stages. The client walks every Evolution that ends at the forme, then at those formes, up to the chain root, ignoring method `versionGroups` and `current`, with a visited set. It carries only the breeding methods `egg` and `light-ball-egg`, a client constant beside the closed method enum. Ancestors are read in the group the result names, so an ancestor with no learnset there adds nothing and a `null` default adds nothing. Default scope and `learnsets.versionGroups` count only the forme's own owned or borrowed data, so the option never changes which group answers. With an explicit group where the forme has no data, the result holds only the added records.
- An added record is `{ move, method, fromPrevo }`, one per (move, method). `fromPrevo` lists every ancestor forme with that record in the group, nearest stage first, ties by forme ID. A move the forme already has with the same method, owned or borrowed, gets no added record. `fromPrevo?: readonly FormeId[]` is optional on the one record type, like `event`. `method` filters added records. Prevo event distributions are never added, even with `includeEvents`. `borrowedFrom` stays about borrowing only.
- It needs nothing new in the data tree: the client reads `indexes/forme-species.json`, `indexes/species-chain.json`, the chain file and each ancestor's learnset file through the cache. It adds no build check. PokeAPI evolution rows name only the evolved species, and the from side is that species' one `evolves_from_species_id`, so every Evolution runs from a parent species to a child species and the edges form a tree that cannot loop. Every Evolution also has a current method unless an exceptions entry lists it (section 8.4), so the @pkmn `prevo` cross-check covers every edge outside that list. The visited set is only a guard. The fixture-tree behavior tests (section 14.10 A) gain a prevo egg case and an incense-baby case whose evolved forme has egg rows of its own.
- `moves.learners` has no prevo option in 0.x. It would load a chain file per egg learner, and the reverse lookup is one index file.

### 14.7 Encounters, sprites and evolution

- **Encounters.** `encounters.forForme(formeId, { game? })` resolves to `undefined` for an unknown forme. Otherwise it returns one block per game in `games.json` order, or only the given game: `{ game, coverage: 'none' | 'partial' | 'present', notes?, encounters }`. It never returns a bare list. `none` carries `notes` when the data gives a reason. `encounters.forSpecies(speciesId, …)` merges its formes' blocks per game, and each encounter names its forme. An unknown `game` is `bad-argument`.
- **Sprites.** `sprites.url(subject, { set, variant })` resolves to `{ url, set, variant }`, or `undefined` when the stem is absent. A subject is a forme ID, a `{ forme, appearance }` pair or `{ item }`. `sprites.first(subject, [{ set, variant }, …])` takes a non-empty tuple and returns the first present entry with its set and variant. It is the only precedence helper and is caller-ordered, within the no-fallback rule of section 9.4. `sprites.list(subject)` returns every present entry. Presence comes from shipped stems and never from a request. The default base is `https://raw.githubusercontent.com/PokeAPI/sprites/<sprite commit>/sprites/`, with the commit taken from `meta.json`, and a custom `spriteBase` replaces only the base.
- **Evolution.** `evolution.chain(speciesId)` reads `species-chain.json` and then the chain file. `evolution.evolvesInto(forme)` returns the edges that start at a forme, and `evolution.evolvesFrom(forme)` the edges that end at it. Both are derived in the client, accept appearance pairs, and return `[]` for a forme with no edges or `undefined` for an unknown forme.
- **Derived values.** Section 6 stores no species availability: "usable in Scarlet and Violet" means any forme is `standard`, which the client derives.

### 14.8 Cache and version check

- Each client keeps an unbounded cache of parsed files, bounded by the 30 to 50 MB tree (section 13.6). `clearCache()` drops it, cached `meta.json` included. In-flight loads finish for their callers but aren't stored. There is no `dispose`.
- The client embeds the `schemaVersion` it was built for. Its first load reads `meta.json` once, and a mismatch rejects every call with `schema-mismatch`. In 0.x the check is equality only. A custom source carrying another `dataVersion` of the same schema is allowed. `meta()` exposes `dataVersion`, because event references are valid only within one data version. This assumes `schemaVersion` is an integer that changes on any schema change (section 16).

### 14.9 Runtimes and package

- ESM only. `exports` has `"."` (`types` first, then `node`, then `default`), `"./data/*"` and `"./package.json"`. There are no per-dataset subpaths and no deep `dist/` imports. `"sideEffects": false`. No JSON import attributes anywhere. CommonJS users go through `require(esm)`.
- Supported in 0.x: Node 22.12 and later, the only tested runtime. Node 20 reached end of life on 2026-04-30, and 22.12 is the first 22.x with `require(esm)` unflagged. `engines` is `{ "node": ">=22.12" }`. Other runtimes with `fetch` and ES2022 (Bun, Deno, browsers, workers) are best effort until a test runs on each. Bun and Deno resolve the `node` condition and read the package's `data/` through `node:fs`. Browsers and workers take `default` and fetch.

### 14.10 Public API tests

- (A) Behavior tests run against a small fixture tree through the reader seam: not-found, filters, learnset rebuild and default scope, borrowed copies, the machine join, encounter coverage, sprite URLs, freezing and abort.
- (B) Type tests compile a consumer file with `tsc --noEmit`, with `@ts-expect-error` for rejected filters and unknown fields.
- (C) A committed declaration report surfaces any public type change (the tool is section 16's).
- (D) The packed-artifact smoke test imports from the tarball on Node 22.12 and the current LTS and reads one real file through `node`.
- (E) The `default` condition is tested with a mocked `fetch` over the fixture tree.

### 14.11 Excluded

A sync API or sync Node entry, the static `Dex` class, a global configured instance, a CDN-only or required data source, floating CDN tags, `OrThrow` twins, case folding, name matching, joined appearance strings, OR across fields, empty-array-as-no-filter, filters that load entity files, runtime clones, brands, literal ID unions, an LRU, an async `createDex`, per-dataset subpaths, a CJS build, Node 20 support, and claiming Bun, Deno or browsers as supported before they are tested.

## 15. Public docs

Source: [Public docs set](./tickets/019-public-docs-set.md), with the log in [019-public-docs-set-grilling.md](./assets/019-public-docs-set-grilling.md) and npm packaging facts in [019-npm-docs-packaging.md](./assets/019-npm-docs-packaging.md). The first public release (0.2.0) ships these docs.

### 15.1 The set

| Doc | Written by | In npm | Contents |
|---|---|---|---|
| `README.md` | hand, one generated table | yes (npm always packs it) | pitch, Docs link table, Install, Quick start, Data sources, API tour, Versions and pinning, Coverage summary, License and legal |
| `CHANGELOG.md` | hand `Unreleased`, generated `### Data` (section 16) | yes, added to `files` | Keep a Changelog, per release |
| `docs/schema/README.md` | hand | no | tree layout and file shapes, rules types can't state, `@source` vocabulary |
| `docs/schema/<type>.md` | generated from the record types | no | one field table per entity type |
| `docs/limitations.md` | hand, with generated regions | no | known gaps and what pkdex does not cover |
| `docs/maintaining.md` | hand | no | release operations |
| `CONTRIBUTING.md` | hand | no | contributor workflow |
| `NOTICE`, `LICENSE-DATA`, `LICENSE` | hand (section 3.2) | yes | unchanged |
| `CONTEXT.md`, `docs/adr/` | hand | no | glossary and decisions for contributors |

Excluded: `docs/api.md`, `docs/cdn.md`, `docs/provenance.md`, TypeDoc output, SECURITY.md, `data/README.md`, one big README, a separate field reference, shipping `docs/` in npm, a standalone 0.1 migration guide.

### 15.2 README

It replaces today's 504-line README, which documents a static `Dex.load()` that section 14 removes (section 1.1 allows a stopgap fix of that line first). In order:

1. Title and one-line pitch, then a Docs table linking every doc above.
2. Install, with one line saying the data terms differ from the code's and linking to License and legal.
3. Quick start with `createDex`.
4. Data sources: the installed package through the `node` condition, version-pinned jsDelivr URLs, the release zip with `manifest.json` checksums, and a custom base URL or reader.
5. API tour: `get`, `list` and filters per entity type, learnsets with machines and borrowed copies, encounters with coverage, sprite URLs, errors, `structuredClone` for a mutable copy. TSDoc in the shipped `.d.ts` is the full reference.
6. Versions and pinning: `schemaVersion` vs `dataVersion`, 0.x minors are breaking, caret ranges never cross a 0.x minor, CDN users pin an exact version (`pkdex@0.4.2`), and `renames.json`: the client follows it, and raw-file consumers apply it to stored IDs themselves. This is the CDN pinning guidance and gets no page of its own.
7. Coverage summary: the generated per-game encounter coverage table, linking to `docs/limitations.md`.
8. License and legal: the section of 3.2, with its five points.
9. A one-line pointer to the 0.2.0 CHANGELOG entry for 0.1.x users.

The README stays at or under 60,000 bytes measured on the packed copy. npm probably truncates the registry `readme` at 64 KiB, though it does not document the limit.

**Item filters.** The README API tour and the generated schema pages document item filtering through the category, pocket, attributes, availability and `introducedIn` index fields. There is no item tag page, which is what [Item tags](./tickets/022-item-tags.md) assumed. An item tag shows in `docs/schema/item.md` and the README's item filters only if it is an index field.

### 15.3 Schema docs come from the record types

- The TypeScript record types are the one source for the schema fingerprint (section 16) and the field reference. Each public field carries a TSDoc summary and one `@source` tag: `pkmn` or `pokeapi` with an optional fallback (`@source pkmn > pokeapi`); `derived` (the summary states the rule); or `curated:<path>` naming the checked-in table. An optional `@crosscheck <source>` marks report-only cross-checks.
- A generator writes `docs/schema/<type>.md`: one table per entity type with Field, JSON type, Required, Source, Cross-check and Summary columns, and the upstream package or endpoint named once at the top. Upstream prose fields (`effect`, `shortEffect`, item prose) say that a text redaction may remove them (section 3.2).
- `tsconfig.build.json` does not set `removeComments`, so the same TSDoc shows on IDE hover from `dist/*.d.ts`. That is why `docs/schema/` does not ship. A TSDoc lint, if added, declares both tags in `tsdoc.json`.
- **Provenance is the Source column.** There is no provenance page and no provenance data. NOTICE stays hand-written, and its parenthesized field lists are not generated.
- The hand-written `docs/schema/README.md` covers what types can't say: tree layout and path patterns, the learnset tuple with its `null` slot, `borrowedFrom` copies, the `machines.json` join, the precomputed index shapes, `meta.json` and `manifest.json`, the ID pattern and reserved stems, absent optional fields being omitted and never null, absent required fields existing only through an exceptions entry, event references holding only within one `dataVersion`, and the `@source` vocabulary.

### 15.4 Limitations page

`docs/limitations.md` has two parts.

- **Hand-written:** data is a Gen 9 snapshot with no per-gen values; display names are English only; Nintendo/TPC names, the genus and sprite URLs ship by tolerance and sprites are not included; Pokédex entries don't ship and come from PokeAPI through `sourceIds.pokeapi`; PokeAPI GraphQL can trail REST, so a release may skip a week; event references don't persist across versions; runtimes other than Node 22.12+ are best effort; `main` between releases shows the last release's figures; Alcremie's appearances are its nine creams, so its 54 non-Strawberry sweet looks ship no sprites or `sourceIds` and are read from Milcery's `heldItem` conditions.
- **Generated,** each between a marker pair: the encounter coverage table per game with each `partial` gap's cited PokeAPI issue (`none` reads "zero rows in PokeAPI"; the README summary comes from the same generator); sprite gaps from the sprite-gap list, item gaps included; absent values from the exceptions files, grouped by entity type, field and reason, with a count and at most five example IDs; and text redactions from the redaction list. Output is sorted and deterministic.
- **Pokédex coverage.** 019 said a coverage status or gap list for pokedexes would become another generated region. Section 11.6 ships `pokedexCoverage` on each version group (`present`, `no-dex`, `not-in-sources`), so the `not-in-sources` rows are a generated region here, and the field takes an `@source` tag like any other.

### 15.5 When generated docs are written

- Code-derived docs (the schema reference) are regenerated and compared in `ci.yml` on every push, beside the fingerprint freshness check. A stale page fails.
- Data-derived regions (coverage, gaps, exceptions, redactions, counts) need real data, and `ci.yml` has only fixtures. The `release.yml` build job regenerates them and commits them in the release commit. `ci.yml` checks only that the markers are present and well formed.

### 15.6 Links

The repo README uses relative links, which work on GitHub at any ref. npmjs.com reportedly resolves relative links against the main branch, so the build job rewrites relative links and images to `https://github.com/atendev/pkdex/blob/v<version>/<path>` in the copy it packs. The release commit keeps the relative source, `#anchor`-only links stay as they are, and the GitHub Release body links the docs at the tag.

### 15.7 Upgrade note, CONTRIBUTING and maintaining

- The 0.2.0 CHANGELOG entry carries `### Breaking (API)` and `### Breaking (schema)` lists. Each bullet names the old and new form (`Dex.load()` becomes `await createDex()`, the flat record becomes species, formes and appearances, `flavorText` is removed, IDs and paths change). There is no separate migration guide.
- `CONTRIBUTING.md` covers bun setup; the four pipeline stages and running them on fixtures; the five test suites; never committing `data/`; the shared exceptions format and when to add an exceptions, sprite-gap, redaction, crosswalk or renames entry; the `Unreleased` rule, the two Breaking headings and when `schemaVersion` must go up; adding a field (TSDoc summary plus `@source`, then regenerate the schema docs and fingerprint); and CONTEXT.md and ADRs. The changelog rule is enforced only by the release gate. There is no pre-merge changelog check.
- `docs/maintaining.md` covers the npm trusted-publishing bootstrap and the 2-day expiry, the `release.yml` inputs (`bump`, `force`, `baseline`), turning the weekly schedule back on after GitHub disables it, the GraphQL-lag skip and the issues it opens, bad releases (fix forward, `npm deprecate`, `npm dist-tag`, never `npm unpublish`), rights requests, and moving off jsDelivr if needed.

### 15.8 Doc gates

In `ci.yml` on every push and pull request:

1. The schema reference matches what the generator derives from the record types.
2. Every public record field has a TSDoc summary and one valid `@source`. An unknown source value or a `curated:` path that doesn't exist fails.
3. The generated-region markers in `README.md` and `docs/limitations.md` are present and well formed.
4. Every `ts` code block in `README.md` and `docs/**/*.md` typechecks with `tsc --noEmit`, with `pkdex` resolved to the built declarations.
5. Every relative link and `#anchor` in repo Markdown resolves, using GitHub's heading-slug rules. External URLs are not checked.

In the `release.yml` build job:

6. Data-derived regions are regenerated before the release commit, and a second run of the generator changes nothing.
7. The packed README has no relative links left and is at or under 60,000 bytes.
8. The packed-artifact smoke test runs every README `ts` block not marked `<!-- no-run -->` against the tarball with real data and fails if one throws. Output is not asserted.
9. The same test asserts that the tarball's top-level entries are exactly `package.json`, `README.md`, `LICENSE`, `NOTICE`, `LICENSE-DATA`, `CHANGELOG.md`, `dist/` and `data/`, and that `data/` holds `meta.json`, `manifest.json` and every type's `index.json`.

These sit beside gates other sections own: the NOTICE and LICENSE-DATA copy check (section 3.2), the Breaking headings and `schemaVersion` (section 16) and the declaration report (section 14.10). `package.json` `files` becomes `["dist/", "data/", "NOTICE", "LICENSE-DATA", "CHANGELOG.md"]`. README and LICENSE are packed by npm on its own.

## 16. Release and versioning

Source: [Release and versioning](./tickets/015-release-and-versioning.md), with the logs in [015-release-and-versioning-grilling.md](./assets/015-release-and-versioning-grilling.md) and [015-npm-trusted-publishing.md](./assets/015-npm-trusted-publishing.md).

### 16.1 Version fields and numbering

- `schemaVersion` in `meta.json` is an integer. It goes up on every breaking change to paths, file shapes or field meanings, and never resets, including at 1.0.
- `dataVersion` equals the release's package version string, so a zip or CDN consumer without package.json knows which release it holds. "Event references are valid only within one `dataVersion`" (section 13.3) therefore means "within one release".
- The workflow writes `meta.json` after it computes the bump. The no-change check ignores `meta.json`.
- The first rebuilt release is `0.2.0` with `schemaVersion` 1. Versions 0.1.1 to 0.1.11 were never published and are not reused. Between releases `main` holds the last released version. 1.0 is a manual `major` run, taken once this spec is implemented. The renames table ships from `0.2.0` (section 16.2), so it is no separate gate.

### 16.2 Semver rule

A breaking change is any of: a removed or moved path; a removed or retyped field, or a required field that became optional; a changed field meaning; a removed or renamed ID with no renames-table entry; a removed or changed client export. A tag rename or removal is breaking too (section 6.6), because tags are filter keys.

- In 0.x a breaking change bumps the minor. Everything else bumps the patch: new fields, new files, new entities and data value changes. From 1.0, breaking is major, additive schema or API changes are minor, and data-only changes are patch. A caret range (`^0.2.0`) never crosses a 0.x minor.
- **IDs.** Source: [Renames table timing](./tickets/025-renames-table-timing.md), which corrects 015's timing. A removed or renamed ID of any type is breaking. The detector can't tell a rename from a removal plus an addition, so a rename counts as a removal until it has a renames entry. A rename with an entry is not breaking, and only a removal with no successor is. An entry takes effect from the release that adds it, in 0.x too.
- **Renames table.** `data/renames.json` ships from `0.2.0`, always present, as `{type: {oldId: currentId}}` with sorted keys, empty until the first rename (section 13.2).
  - Entries live in one committed curated file in the section 12.4 format. Each entry holds `type`, `from`, `to`, a reason and the date added, and records one rename as it happened. The build flattens chains (a→b plus b→c ships as a→c and b→c). Flattening follows written entries only, never the ID diff.
  - It covers the entity namespaces of section 5.4, closed single-file sets included. Appearances are pairs, not a namespace: a forme rename carries its appearances, and an appearance-key rename on its own is not covered. Records carry no previous-ID field.
  - The build fails on an entry whose flattened target is not a current ID of its type, an entry whose `from` is a current ID (a reused old ID), a cycle, or a new entry whose `from` is missing from the baseline release's ID list (section 16.4). Entries in the baseline's curated file are already checked. The first release has no baseline, so its curated file must be empty, and entries start with the release after `0.2.0`.
  - Entries are append-only. A reused old ID forces its entry's removal, and the detector counts a removed entry as an ID removal, because stored IDs that resolved through it now land on another record.
  - The client follows the table for every call that takes an entity ID (section 14.3), loading it on the first miss, which costs a CDN consumer one extra fetch. `list`, indexes and `bySource` never show old IDs, and an old ID used as a filter value resolves to the current one. Raw-file consumers apply the table themselves.
- **Adding a field** is a patch in 0.x and a minor from 1.0, and a new optional field passes the fingerprint check as additive.

### 16.3 How the bump is chosen

The workflow compares the build against the baseline release. Any one of these forces a minor in 0.x:

1. `schemaVersion` differs from the baseline's `meta.json`.
2. The schema fingerprint diff is breaking. The build writes a committed fingerprint: path patterns per type, plus each entity type's fields with JSON type and optionality. A breaking fingerprint diff without a `schemaVersion` bump fails the run. Added optional fields and added path patterns pass as a patch. `ci.yml` checks that the committed fingerprint matches what the build derives.
3. A path in the baseline build manifest is missing from the new one, unless it is a per-ID file whose key is a renamed ID under item 4. The build derives the per-ID path patterns from the layout of section 13.2, so a new per-ID file type is covered without a list to update.
4. The ID diff (section 5.7) has a removal with no entry in the new `renames.json`, or an entry was removed from the baseline's table (section 16.2). The changelog `### Data` part lists covered renames as renames (old → new), not as removals. From 1.0, an unlisted rename makes a scheduled run a would-be major that stops before publishing, and the maintainer adds the entry and runs again.
5. The API report diff shows a removed or changed export.
6. The hand-written changelog `Unreleased` section has a `### Breaking (schema)` or `### Breaking (API)` heading.

`### Breaking (schema)` declares a change in a field's meaning, which no fingerprint can see. The release fails when it is present and `schemaVersion` did not go up. `### Breaking (API)` covers client-only changes and needs no `schemaVersion` bump. Otherwise the bump is a patch. Manual runs take `bump` (`auto`, `patch`, `minor`, `major`). `major` is accepted only from that input. From 1.0, a scheduled run whose bump would be major stops before publishing and opens an issue with the change report.

### 16.4 Changelog and baseline

- `CHANGELOG.md` uses the Keep a Changelog layout. Code and schema changes go into a hand-written `## Unreleased` section in the same commit as the change. The release step moves it under the new version heading and appends a generated `### Data` part: source versions old to new, record counts per type, IDs added and removed per type, and changed files per type from the build manifest hashes. An empty `Unreleased` is valid for a data-only release.
- The GitHub Release body is that version's section, and the full change report ships beside it as `changes.json`.
- **Baseline.** The baseline is the highest semver `v*` tag whose commit holds a build manifest. The old lightweight `v0.1.0` has none, so the first release skips the comparisons and says so in the build report. A `baseline` input overrides the choice. Each release commit holds the source manifest, the build manifest, a sorted ID list per type, the schema fingerprint, the API report, package.json at the new version and `CHANGELOG.md`. The workflow reads the baseline copies with `git show <tag>:<path>`, and the shrink check of section 12.3 uses the same baseline.
- **Source manifest additions** (amending section 12.6): the PokeAPI `/api/v2/meta` `hash` and `deploy_date` at fetch time, and the sprite commit.

### 16.5 Workflows

`rebuild-data.yml`, `publish.yml` and the `NPM_TOKEN` secret are deleted. Two workflows replace them and share one build recipe (one script or composite action).

- **`ci.yml`** runs on push and pull request: frozen install, typecheck, the five suites of section 12.7 on the source fixtures (no network), the `toId` lint, the fingerprint freshness check and doc gates 1 to 5 of section 15.8 (gates 6 to 9 run in the `release.yml` build job). It uploads the packed tarball and data zip as artifacts, which preview a schema change. There is no `next` channel in 0.x.
- **`release.yml`** is the only release path. It sets `concurrency: release` and has three jobs:
  1. **check** (scheduled runs only) compares trigger signals against the baseline and decides whether to build.
  2. **build**: frozen install, fetch, transform, validate, write, `bun test`, typecheck, compile, `npm pack`, the packed-artifact smoke test, the size caps (section 13.6), then the bump, `meta.json`, changelog and release commit. If every output file hash except `meta.json` equals the baseline, the run ends with no release. Otherwise it uploads the tarball, the data zip with its SHA-256 file, `changes.json` and the release commit as artifacts.
  3. **publish** runs in a `release` GitHub Environment and runs none of the build's code. It pushes the release commit to `main` and the annotated tag together with `git push --atomic`, then runs `npm publish <tarball>` with the npm CLI (Node 22.14 or later, npm 11.5.1 or later, `permissions: id-token: write, contents: write`), then creates the GitHub Release with the zip, the checksum, `changes.json` and an artifact attestation for the zip (`actions/attest-build-provenance`).
- Every publish step skips when its result already exists (tag, npm version or GitHub Release), so "Re-run failed jobs" finishes a half-done release from the same bytes. The push goes first, so a failed push leaves nothing on npm. If `main` moved after the build, the atomic push fails and the whole run is re-run. A push made with `GITHUB_TOKEN` doesn't start `ci.yml`, which is accepted because the build job already tested that commit. If a ruleset is added to `main`, it must let the GitHub Actions app bypass it for this workflow.

### 16.6 Triggers and GraphQL lag

- `release.yml` runs on `workflow_dispatch` (inputs `bump`, `force`, `baseline`) and on a weekly schedule. The scheduled check job continues only when one of these differs from the baseline's source manifest: the @pkmn versions in the lockfile, the PokeAPI `meta.hash`, or the PokeAPI/sprites HEAD. `force` skips the check. @pkmn bumps reach the lockfile only through a Dependabot or Renovate PR that `ci.yml` tests, and the release workflow never edits the lockfile.
- **GraphQL lag.** The fetch stage compares the REST list `count` with the GraphQL aggregate count for pokemon, pokemon species, move, item, version group and location area. A mismatch ends the run as skipped ("PokeAPI GraphQL behind REST"), not failed, and the next scheduled run retries. The check must pass at the baseline, so a type GraphQL never exposes fails once and loudly. Three skipped scheduled runs in a row open an issue, and so does any failed scheduled run. `force` bypasses the check. Equal counts are a proxy for lag, not proof.
- **Schedule keep-alive.** GitHub disables a public repo's scheduled workflows after 60 days with no activity. That is accepted. The maintainer docs explain how to turn the schedule back on, and there are no keep-alive commits.

### 16.7 Publish auth and the 0.2.0 bootstrap

npm trusted publishing (OIDC) from `release.yml`, pinned to the `release` environment. Provenance is generated automatically for a public repo and package on GitHub-hosted runners, and `repository.url` must match the GitHub repo exactly. bun builds and npm publishes, because `bun publish` supports neither provenance nor OIDC. The package must exist on npm before a trusted publisher can be registered, so the first release bootstraps by hand:

1. The maintainer publishes a placeholder, `0.2.0-bootstrap.0`, packed from `main`, with `npm publish --tag bootstrap` and 2FA, then runs `npm deprecate` on it ("placeholder, use 0.2.0 or later"). It is never tagged in git and never becomes a baseline.
2. The maintainer registers `release.yml` and the `release` environment as the trusted publisher and turns off token publishing in the package settings.
3. Within 2 days, run `release.yml` with `bump=minor`, because under `auto` the version would go from 0.1.11 to 0.1.12. That run publishes `0.2.0` through OIDC and pushes the release commit and tag in the normal order. npm expires a trusted-publisher config with no successful publish within 2 days.
4. If that run can't succeed in time, the maintainer deletes the expired config and registers it again.

If the npm step fails, the `v0.2.0` tag exists without the npm version until "Re-run failed jobs" finishes the publish. The manual publish is part of "the release itself", which the map keeps out of scope.

### 16.8 Bad releases and hand-ons

- **Bad releases.** Fix forward with a new patch, or a minor if the fix is breaking. Then run `npm deprecate pkdex@<bad>` with a message naming the fix. If no fix is ready, `npm dist-tag add pkdex@<last-good> latest` moves `latest` back. Never run `npm unpublish`: jsDelivr keeps serving cached files for a year and npm blocks reusing the version. The GitHub Release stays up with a warning in its body. Rights requests follow section 3.2.
- **Hand-ons from Distribution shape.** No GitHub Pages now, and it stays the fallback if jsDelivr objects, deployed from the publish job with the same zip. No package split in 0.x, revisited only if the unpacked package nears the 100 MB cap or installs draw complaints. CDN users pin an exact version. Content-derived event IDs stay deferred until a consumer needs them.
- **Assumptions about other tickets.** Section 14.10 (C) names the declaration report, and this Answer assumes it is committed and diffable (for example an API Extractor `.api.md`). Without it, the `### Breaking (API)` heading is the only API signal. The fingerprint reads a machine-readable field list from the record types (section 15.3).

### 16.9 Excluded

A tag-triggered publish workflow, a PAT or app token for tags, `bun publish`, a long-lived npm token, a single publish-and-build job, a human picking every bump, changesets, conventional-commit changelogs, a separate data version counter or `+data` build metadata, a snapshot date as `dataVersion`, a `major.minor` schema version, treating ID removals as patches, baselines in workflow artifacts or the previous npm tarball, release commits kept off `main`, an unconditional weekly release, a fixed age gate for PokeAPI deploys, draft releases for scheduled runs, keep-alive commits, a `next` channel, `npm unpublish`, a Pages site now, and splitting the package in 0.x.

## 17. Deleted legacy code

Source: the sections named on each line, which cite [Bulbapedia dependency audit](./tickets/001-bulbapedia-dependency.md), [ID scheme](./tickets/006-id-scheme.md), [Item data scope](./tickets/018-item-data-scope.md), [Pokédex coverage](./tickets/020-pokedex-coverage.md), [Release and versioning](./tickets/015-release-and-versioning.md), [Client API contract](./tickets/014-client-api-contract.md) and [Field inventory](./tickets/017-field-inventory.md) and [Item tags](./tickets/022-item-tags.md).

Each deletion happens when the spec is implemented, and none of this code is repaired.

- **Bulbapedia step:** `buildEvolutionSupplement` (`evolutions.ts:135-210`) and the `cheerio` dependency (section 2.1).
- **Slug code:** `slugify`, `deSlugify`, `toSlug`, `showdownSlugify`, `SHOWDOWN_SLUG_OVERRIDES`, `DEFAULT_FORM_SUFFIXES`, `POKEAPI_SLUG_MAP` and `normalizeSlug`. A `toId` lint blocks new string-built IDs (section 5.7).
- **Item code and data:** `scripts/build/lib/itemMap.ts`, `data/item-sprites.json` and the pokesprite and pokepaste URLs (section 6.5). Item tags give way to fields (section 6.6), and the old item-tag code (`scripts/build/tags/itemTags.ts`, `ItemTag`, `ITEM_TAGS` and `ItemFilter.tags`) is deleted per the Item tags Answer.
- **Pokédex code:** `REGIONAL_OVERRIDES`, `PARENT_DEXES`, `EXPANSION_DEXES` and the synthetic dexes (section 11.3).
- **Workflows and secrets:** `rebuild-data.yml`, `publish.yml` and the `NPM_TOKEN` secret (section 16.5).
- **Static client and docs:** the static `Dex` class and the README's `Dex.load()` (sections 14.11 and 15.2).
- **Species and sprite fields:** `flavorText`, `habitat`, `spriteNum` and `evolutionChain` (section 6.2), plus the 11.3 MB `sprites.json` (section 13.2).

## 18. Ticket index

Every section cites its tickets. This table lists each ticket with the sections that rest on it.

| Ticket | Sections |
|---|---|
| [Bulbapedia dependency audit](./tickets/001-bulbapedia-dependency.md) | 1, 2.1, 17 |
| [PokeAPI coverage and limits](./tickets/002-pokeapi-coverage.md) | 2.2, 12 |
| [Data licensing for redistribution](./tickets/003-data-licensing.md) | 3.1, 3.2 |
| [Domain model and vocabulary](./tickets/004-domain-model.md) | 1, 4, 6.1, 11 |
| [Fetch the full PokeAPI learnset set](./tickets/005-full-learnset-fetch.md) | 2.3, 7, 13.3 |
| [Canonical ID scheme](./tickets/006-id-scheme.md) | 5, 16.2, 19 |
| [Learnset model](./tickets/007-learnset-model.md) | 7, 13.3, 14.6 |
| [Evolution model](./tickets/008-evolution-model.md) | 8, 14.7, 19 |
| [Tag sources and set](./tickets/009-tag-sources.md) | 6.6 |
| [Sprite model](./tickets/010-sprite-model.md) | 9, 13.2, 14.7, 19 |
| [Locations scope](./tickets/011-locations-scope.md) | 10, 13.2, 14.7 |
| [Pipeline architecture and validation gate](./tickets/012-pipeline-and-validation.md) | 12, 13.6, 16.4 |
| [Distribution shape](./tickets/013-distribution-shape.md) | 13, 16.8 |
| [Client API contract](./tickets/014-client-api-contract.md) | 14, 19 |
| [Release and versioning policy](./tickets/015-release-and-versioning.md) | 16, 15.7 |
| [Copyrighted content and notices](./tickets/016-copyrighted-content.md) | 3.2, 13.5 |
| [Field inventory per entity](./tickets/017-field-inventory.md) | 6, 14.4 |
| [Item data scope](./tickets/018-item-data-scope.md) | 6.5, 13.6, 14.4 |
| [Public docs set](./tickets/019-public-docs-set.md) | 15 |
| [Pokédex coverage](./tickets/020-pokedex-coverage.md) | 11, 13.2, 14.2, 15.4 |
| [Item tags](./tickets/022-item-tags.md) | 6.6, 15.2 |
| [Assemble the rebuild spec](./tickets/021-assemble-rebuild-spec.md) | this document |
| [Alcremie cream and sweet rows](./tickets/026-alcremie-cream-and-sweet-rows.md) | 5.3, 5.5, 6.3, 8.2, 8.3, 9.2, 14.3, 15.4, 19 |

## 19. Reconciliation: contradictions, gaps and supersessions

Spec assembly settles nothing. A contradiction needs its own ticket, and the spec names it here.

### 19.1 Open contradiction

- **C1. Default appearance identity (resolved).** [ID scheme](./tickets/006-id-scheme.md) forbade a default-look appearance record, and [Evolution model](./tickets/008-evolution-model.md), [Field inventory](./tickets/017-field-inventory.md), [Sprite model](./tickets/010-sprite-model.md) and CONTEXT.md required one. [Default appearance identity](./tickets/023-default-appearance-identity.md) settled it for the default appearance: a forme with other appearances lists its base look as `toId(baseForme)`, and 006's ban is superseded. Sections 5.3, 6.3, 8.2 and 9.2 follow it.

### 19.2 Gaps with no owner

- **G1. Prevo egg moves (resolved).** [Prevo egg move resolution](./tickets/024-prevo-egg-move-resolution.md) chose the `learnsets.get` option `includePrevoEggMoves` (sections 7.5, 8.5 and 14.6). The gap as first recorded: [Learnset model](./tickets/007-learnset-model.md) says resolving prevo egg moves is "a query-time option over the evolution chain, which the evolution model ticket owns". [Evolution model](./tickets/008-evolution-model.md) and [Client API contract](./tickets/014-client-api-contract.md) never define the option, so `learnsets.get` has no such parameter (section 14.6). A ticket should decide it. Candidates are a `learnsets.get` option, a separate call, or leaving it to callers with `evolution.evolvesFrom`.
- **G2. Sprite file encoding.** [Sprite model](./tickets/010-sprite-model.md) gave the on-disk encoding to [Distribution shape](./tickets/013-distribution-shape.md), which gave the contents back. Section 13.2 records only the path and the general rules of section 13.5. No ticket chose a compaction scheme, and the 1 MB per-file cap catches a file that grows too large.
- **G3. API report tool.** [Client API contract](./tickets/014-client-api-contract.md) leaves the declaration report tool to Release and versioning, and [Release and versioning policy](./tickets/015-release-and-versioning.md) assumes the client adopts one. Both agree on a committed, diffable report. The tool (API Extractor `.api.md` or a `.d.ts` snapshot) is an implementation choice between the two named options.

### 19.3 Supersessions applied

Later Answers replace parts of earlier ones, and the spec follows the later one.

| Earlier | Later | Result |
|---|---|---|
| 008: Species holds `evolutionChain` | 017 | dropped, the species-chain index covers it (sections 8.1, 13.4) |
| 004 and 017: `flavorText` on Species | 016 | dropped (section 3.2) |
| 004: Pokédex entry names a species plus an optional forme | 020 | an entry is `{species, number}` (section 11.3) |
| 014: `nationalDex` index and filter field | 017, 020 | `num` (section 11.5) |
| 014: `generation` index field | 017 | `introducedIn` (section 6.1) |
| 014: items index `category` only | 017, 022 | `category`, `pocket`, `attributes`, `availability`, `introducedIn` (section 6.6) |
| 013 and 014: about 2,100 items (013 also a layout without a Pokédex index) | 018, 020 | 2,236 items (2,241 in 018, corrected by 042) and `indexes/species-pokedexes.json` (section 13.2) |
| 012: built output stays committed | 013 | the data tree leaves git, the build manifest stays (section 12.6) |
| 013: `dataVersion` as a meta field | 015 | `dataVersion` equals the package version (section 16.1) |
| 010: a forme takes sprites only from its `pokemon` row | 046 | a forme with no `pokemon` row reads its exactly matched non-default `pokemon-form` row, with check 11 (sections 9.2, 9.5) |
| 006: a `merge` makes several rows one ID | 026 | a merge target is an ID or a (forme, appearance) pair (section 5.5) |
| 008: `spin {direction, duration}` | 026 | `spin {direction?, minSeconds?, belowSeconds?}`, and event `spin` requires one `heldItem` (section 8.3) |
| 023: Alcremie's default appearance has no `sourceIds.pokeapi`, and Milcery's edges wait | 026 | nine cream merges, with `alcremie-vanilla-cream-strawberry-sweet` as the default's row, and nine Milcery Evolutions (sections 5.3, 8.2) |

### 19.4 Resolved tension and layout note

- **C2. Renames table timing (resolved).** [Renames table timing](./tickets/025-renames-table-timing.md) found no conflict: [ID scheme](./tickets/006-id-scheme.md) excluded freezing IDs, and [Release and versioning policy](./tickets/015-release-and-versioning.md)'s table freezes nothing. It corrected 015's timing: `data/renames.json` ships from `0.2.0`, the client follows it, and the detector exempts covered IDs and their per-ID paths (sections 16.1 to 16.3, 13.2 and 14.3).
- `data/renames.json` is now in the layout of section 13.2.
- **C3. Alcremie cream and sweet rows (resolved).** [Default appearance identity](./tickets/023-default-appearance-identity.md) left PokeAPI's 63 Alcremie cream-by-sweet rows unmapped. [Alcremie cream and sweet rows](./tickets/026-alcremie-cream-and-sweet-rows.md) kept the nine creams as appearances. Each cream's seven rows are merged onto it, and the sweet is the `heldItem` on Milcery's nine Evolutions (sections 5.3, 5.5, 8.2, 8.3, 9.2).
