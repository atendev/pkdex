---
type: grilling
blocked_by: [004-domain-model]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:46:02Z
assets: []
---

# Canonical ID scheme

## Question

Which single ID format do all entities and cross-references use: Showdown ids (`swordsdance`), PokeAPI slugs (`swords-dance`), or a pkdex-owned slug? Then:
- how are formes and regional variants named
- are alternate IDs from other sources stored for lookup
- what does the build do with a reference it can't resolve

Today 47,816 learnset move keys don't resolve, and mismatched formes break sprite URLs.

Evidence: [03-data-accuracy.md](../assets/review/03-data-accuracy.md), [04-packaging-api.md](../assets/review/04-packaging-api.md), [01-ingestion-core.md](../assets/review/01-ingestion-core.md).

## Answer

Decided in auto mode: the main thread wrote two grilling rounds and a Sonnet grilling subagent answered them. Facts were checked against @pkmn/dex 0.10.11 Gen 9 data and the PokeAPI REST name lists on 2026-12-01. Rounds and counts: [grilling log](../assets/006-id-scheme-grilling.md). Terms: [CONTEXT.md](../../../../CONTEXT.md) "Identity". Full reasoning: [decision report](../assets/006-id-scheme-report.md).

**Format.** pkdex owns its IDs. Every ID matches `^[a-z0-9]+(-[a-z0-9]+)*$` and is never all digits.
- One exported function, `toId(name)`, derives them: strip accents (NFD), lowercase, `♀` → `-f`, `♂` → `-m`, drop `' ’ . : % ( )`, turn whitespace and commas into `-`, drop any other character outside `[a-z0-9-]`, collapse and trim dashes.
- It always runs on the @pkmn display `name`, never on the Showdown `id`. A Showdown id found in source data (learnset keys, `prevo`, `changesFrom`, `battleOnly`) is first resolved with `Dex.*.get(id)`.
- Fixture tests pin it: `Nidoran-F` → `nidoran-f`, `Farfetch'd` → `farfetchd`, `Flabébé` → `flabebe`, `Mr. Mime` → `mr-mime`, `Type: Null` → `type-null`, `Zygarde-10%` → `zygarde-10`, `As One (Glastrier)` → `as-one-glastrier`.
- Measured: the rule gives no collisions across 1,416 species and formes, 951 moves, 317 abilities and 581 items, and matches the PokeAPI name for 1,262, 883, 312 and 530 of them. Removing the dashes gives the Showdown id for every entry except the typed Hidden Power entries.
- Excluded: Showdown ids as IDs (no word boundaries, unreadable) and PokeAPI names as IDs (they suffix default formes, as in `giratina-altered`, which breaks the Domain model rule that the default forme uses the species ID, and they have no names for @pkmn-only entries).

**Owner of an ID.** If @pkmn has the entity, its ID is `toId(@pkmn name)`. Otherwise it is the PokeAPI name verbatim, checked against the charset.
- "@pkmn has it" is defined per table: species, formes, moves, abilities, items, types and natures. Egg groups are the distinct values in @pkmn species data.
- So types (with `stellar`), natures and egg groups (`human-like`, `water-1`, `field`, `undiscovered`) take @pkmn names. PokeAPI's `humanshape`, `ground`, `plant` and `no-eggs` disagree with what the games print. Locations, location areas, games, version groups and growth rates take PokeAPI names. PokeAPI types `unknown` and `shadow` are crosswalk `drop` entries (no Gen 9 battle type), and a PokeAPI egg group with no @pkmn counterpart needs an explicit entry.
- This rule only names things. Which source supplies a field's value stays with the source policy.

**Formes and regional variants.** A forme ID is `toId` of the @pkmn forme name: `raichu-alola`, `charizard-mega-x`, `tauros-paldea-combat`, `urshifu-rapid-strike-gmax`, `raticate-alola-totem`.
- The default forme's ID is the species ID (`giratina`). Regional tags follow @pkmn: `alola`, `galar`, `hisui`, `paldea`.
- Each forme record stores its `species` ID, which is authoritative. The build also asserts every forme ID equals its species ID or starts with `<species-id>-`.
- Typed Hidden Power: @pkmn lists 17 entries under the one id `hiddenpower`. The build dedupes moves by @pkmn id and ships one `hidden-power`.

**Appearances.** An appearance ID is `toId` of the @pkmn cosmetic suffix: `Unown-Exclamation` → `exclamation`, `Vivillon-Icy Snow` → `icy-snow`, `Gastrodon-East` → `east`.
- It is unique within its forme, and a reference is the pair (forme ID, appearance ID).
- All 13 Gen 9 cosmetic owners are default formes, so appearances attach to the default forme.
- The forme itself is the default look. There is no appearance record for it, and no appearance ID may equal `toId(baseForme)` (`meadow`, `a`). @pkmn never lists the base look in `cosmeticFormes` today. If it ever does, the build drops that entry with a stated reason.
  Superseded by [Default appearance identity](./023-default-appearance-identity.md)
- Whether the client API also accepts a joined string belongs to the client API contract.

**Separate namespaces, bare references.** Each entity type has its own namespace. A reference field holds a bare ID, and the field's type names the target table (`moves: MoveId[]`). There are no typed prefixes. Learnset keys are forme IDs.

**Alternate IDs.** Each record ships `sourceIds`:
- `showdown`: the @pkmn id. Required on every entity built from @pkmn, appearances included (`vivillonicysnow`), because the dashes can't be added back to a Showdown id.
- `pokeapi`: the one PokeAPI name it matched, from the resource that fits the record: species → `pokemon-species`, forme → `pokemon`, appearance → `pokemon-form`, other entities → the resource with the same name. A species and its default forme can differ (`giratina` and `giratina-altered`). It is absent when no PokeAPI row exists, as for Z-crystals.
- References never use source IDs. The client API contract decides whether lookup accepts them.

**Crosswalk.** Each source row maps to an ID as follows.
- @pkmn rows: the identity rule above. No table.
- PokeAPI rows: an exact match of the PokeAPI name to an ID, else an entry in a checked-in crosswalk table. There are no suffix-stripping rules and no fuzzy fallback.
- Entry kinds:
  - `map`: the row becomes an ID. Examples: `giratina-altered` → `giratina`, `vice-grip` → `vise-grip`.
  - `appearance`: the row becomes a (forme, appearance) pair, as in `minior-orange` → `minior`/`orange`.
  - `merge`: several rows become one ID, with exactly one primary for `sourceIds.pokeapi`. Example: the Z-move `--physical` and `--special` rows.
    Superseded by [Alcremie cream and sweet rows](./026-alcremie-cream-and-sweet-rows.md), which lets a merge target an appearance pair
  - `split`: one row becomes several IDs. Example: `embody-aspect` becomes the four `embody-aspect-*` abilities.
  - `drop`: a reason is required. A drop can be a single row or a predicate such as "ability id > 10000: Conquest-only" or "move id > 10000: Shadow moves". A predicate can only drop, never rename.
- Closed resources: `pokemon`, `pokemon-species`, `pokemon-form`, `move`, `ability`, `type`, `nature` and `egg-group`. Every PokeAPI row must match exactly or have an entry, or the build fails. Unmatched today: 89 of 1,351 pokemon, 55 of 938 moves, 62 of 374 abilities.
- `item` stays open while the Item data fog is unresolved. An unmatched PokeAPI item only becomes a record if the item decision admits it, and then its ID is its PokeAPI name. Today 1,692 of 2,223 PokeAPI items have no @pkmn counterpart. An @pkmn item with no PokeAPI row is allowed.
- Checks:
  - an entry or predicate that matches no source row fails as stale;
  - `sourceIds.pokeapi` is unique across records of one type, except `split` targets;
  - a `merge` has exactly one primary.

**Unresolved references fail the build.** After every phase has run, a referential-integrity pass checks every reference field against its target table. Fields: `species`, `prevo`, `evos`, `changesFrom`, `revertsTo`, evolution edges, learnset forme keys and move IDs, ability and item references, and appearance pairs. It reports every failure at once. Rows dropped on purpose are `drop` entries and never reach this pass. This follows the Domain model rule against placeholders. A silent drop is how 47,816 learnset pairs went unnoticed.

**Stability.** IDs follow the source. A rename at @pkmn, including a display-name fix, changes the ID.
- Each build writes an ID diff (added and removed per type) against the previous snapshot as an artifact. The diff never fails the build.
- The release and versioning ticket decides what a removal means and whether 1.0 adds a renames table.

**Legacy code.** These are deleted, not repaired: `slugify`, `deSlugify`, `toSlug`, `showdownSlugify`, `SHOWDOWN_SLUG_OVERRIDES`, `DEFAULT_FORM_SUFFIXES`, `POKEAPI_SLUG_MAP` and `normalizeSlug`.
- `toId` and the crosswalk replace them. No other code may derive an ID by string manipulation, and a lint or grep check in the pipeline enforces it.
- Sprite file keys come from PokeAPI sprite fields under the Sprite model. They are never derived from IDs.

**Excluded:** Showdown ids and PokeAPI names as canonical IDs, a composite `{species, forme}` key with no flat string, global appearance IDs, typed ID prefixes, suffix-stripping and data-heuristic matching, a frozen renames table before 1.0, 17 Hidden Power records, and an appearance record for the default look. Superseded by [Default appearance identity](./023-default-appearance-identity.md) for the last item.

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | grill 5m, audit 2m (3 rounds) | tools 66 (11 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 129k | cost $2.75 opus-5-5 + $0.02 haiku-5-5 + $0.22 sonnet-5-5
