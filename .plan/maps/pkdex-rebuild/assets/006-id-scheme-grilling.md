# Canonical ID scheme: grilling rounds

Ticket: [Canonical ID scheme](../tickets/006-id-scheme.md). Builds on [Domain model](../tickets/004-domain-model.md): Species, Forme and Appearance; @pkmn decides which formes exist; the default forme uses the species' ID string and species and formes keep separate namespaces; appearances have an ID unique within their forme; no placeholders; CAP/Custom excluded; PokeAPI-only rows map to an appearance or are dropped through an explicit table.

## Evidence gathered for this ticket (2026-12-01)

[Scripts](./006-id-scheme-scripts/README.md) compared @pkmn/dex 0.10.11 Gen 9 (CAP/Custom excluded) with PokeAPI REST name lists. `kebab(name)` = NFD-strip accents, lowercase, `♀`→`-f`, `♂`→`-m`, drop `' ’ . : % ( )`, whitespace/comma→`-`, drop other non `[a-z0-9-]`, collapse dashes.

| Table | @pkmn entries | kebab collisions | kebab found in PokeAPI | not found | kebab minus dashes == Showdown id |
|---|---|---|---|---|---|
| species + formes | 1,416 (includes 89 cosmetic) | 0 | 1,262 | 154 (37 default formes such as `giratina`, `deoxys`; 117 others: totems, Pikachu caps, cosmetic, `darmanitan-galar`, `tauros-paldea-combat`) | 1,416 / 1,416 |
| moves | 951 | 0 | 883 | 68 (Z-moves, G-Max moves) | 935; the 16 typed Hidden Power entries all carry id `hiddenpower` |
| abilities | 317 | 0 | 312 | 5 (`no-ability`, 4 `embody-aspect-*`) | 317 |
| items | 581 | 0 | 530 | 51 (Z-crystals, `leek`, `mail`) | 581 |

Review evidence: 47,816 learnset pairs keyed by Showdown id (`swordsdance`) don't resolve against `moves.json` slugs; each move appears twice (Showdown + PokeAPI key). `-ice` suffix stripping sent Calyrex/Arceus/Silvally data to the wrong entry. `baseForme` holds Showdown ids in 2 places (dangling). Ability ids contain parentheses (`as-one-(glastrier)`). A second slugger gives `flab-b`, `sirfetch-d`. `showdownSlugify` reverse-engineers sprite ids and breaks `great-tusk`. 0 of 623 max-move ids exist. 47 pkdex learnset keys get no PokeAPI rows because PokeAPI suffixes default formes (`giratina-altered`, `deoxys-normal`).

## Round 1

**Q1. Canonical format.** Which ID format do all entities and cross-references use?
- A. Showdown id (`swordsdance`, `giratinaorigin`).
- B. PokeAPI name verbatim (`swords-dance`, `giratina-altered`).
- C. pkdex-owned kebab slug derived by one rule from the @pkmn display name (`swords-dance`, `giratina`, `giratina-origin`).
- Recommendation: C. @pkmn decides which formes exist, so IDs come from the same objects. The rule is collision-free on all four tables, matches PokeAPI for most rows (so the crosswalk is only the exceptions), is URL-safe and readable. Removing dashes gives the Showdown id in every case except typed Hidden Power, so Showdown lookup stays mechanical. A loses word boundaries and can't be read. B suffixes default formes (`giratina-altered`), contradicting the Domain model rule that the default forme uses the species ID, and has no names for @pkmn-only entries (Z-A megas, some totems, G-Max moves).

**Q2. Charset and derivation.** What exactly is the rule?
- A. `^[a-z0-9]+(-[a-z0-9]+)*$`, produced by the single `kebab` function above, applied to the @pkmn `name`, never to its `id`. One function, used by every build phase.
- B. Same charset, plus a checked-in override table for names the rule handles badly.
- Recommendation: A, with the build failing on any collision or charset violation. The rule already handles every current name (`as-one-glastrier`, `flabebe`, `sirfetchd`, `nidoran-f`, `type-null`, `mr-mime-galar`). An override table is added only if a future name collides, and each entry must state its reason.

**Q3. Forme IDs.** How are formes and regional variants named?
- A. Flat string, kebab of the @pkmn forme name: `<species-id>-<forme>`, such as `raichu-alola`, `charizard-mega-x`, `tauros-paldea-combat`, `urshifu-rapid-strike-gmax`, `raticate-alola-totem`. The default forme's ID equals the species ID (`giratina`). Each forme record also stores its `species` ID.
- B. Composite key `{ species: 'raichu', forme: 'alola' }` with no flat string.
- C. PokeAPI-style names (`raticate-totem-alola`, `giratina-altered`).
- Recommendation: A. One string works as a map key and URL segment. The `species` field gives the composite view without parsing the string. Regional tags follow @pkmn (`alola`, `galar`, `hisui`, `paldea`), which PokeAPI also uses.

**Q4. Appearance IDs.** How is an appearance named and referenced?
- A. Local key: kebab of the @pkmn cosmetic forme suffix (`Unown-B` → `b`, `Vivillon-Icy Snow` → `icy-snow`, `Gastrodon-East` → `east`), unique within its forme. A reference is the pair (forme ID, appearance ID).
- B. Global string `vivillon-icy-snow`, same namespace as formes.
- C. Global string in its own namespace.
- Recommendation: A. The Domain model already decided appearance IDs are unique within their forme, and a global string in the forme namespace would make appearances look like formes. Whether the client API also accepts a joined string such as `vivillon/icy-snow` belongs to the client API contract ticket.

**Q5. Alternate IDs.** Are IDs from other sources stored for lookup?
- A. No. Canonical IDs only.
- B. Each record ships `sourceIds`: `showdown` (the @pkmn id) and `pokeapi` (the PokeAPI resource name it was matched to, by resource: species → `pokemon-species`, forme → `pokemon`, appearance → `pokemon-form`, move/ability/item → same-named resource). Absent when no source row exists.
- C. The crosswalk lives only in the build and isn't shipped.
- Recommendation: B. Consumers integrate with Showdown teams and PokeAPI, and the sprite ticket needs both keys. Names, not PokeAPI numeric ids, because names are what the build matches on and PokeAPI accepts both. Whether the client API resolves alternate IDs at lookup time (an alias index) belongs to the client API contract ticket; storing them makes it possible.

**Q6. Crosswalk construction.** How does the build map source rows to canonical IDs?
- A. @pkmn: canonical ID = `kebab(object.name)`, always going through the @pkmn object (Showdown ids found in learnsets, `prevo`, `changesFrom`, etc. are resolved with `Dex.*.get(id)` first). PokeAPI: exact match of the PokeAPI name to a canonical ID, else an explicit checked-in exceptions table (PokeAPI resource + name → canonical ID, appearance pair, or `drop` with a reason). No suffix-stripping rules. Every in-scope PokeAPI row must match or be listed; a table entry that matches no source row fails the build as stale.
- B. Suffix-stripping rules plus exceptions (today's approach, which caused the `-ice` bug).
- C. Match by data (dex number + forme name heuristics).
- Recommendation: A. Exact match plus a small explicit table covers the counted gap (about 154 pokemon, 68 moves, 5 abilities, 51 items, most of them Z/G-Max moves, Z-crystals, cosmetic rows and default-forme suffixes). Heuristics and suffix rules are the source of today's bugs.

**Q7. Unresolved references.** What does the build do with a reference it can't resolve?
- A. Drop silently (today).
- B. Warn and drop.
- C. Fail the build. A referential-integrity pass checks every cross-reference field against the target table after all phases run, and reports every failure at once. Rows dropped on purpose are listed as `drop` in the crosswalk table and never reach the reference check.
- Recommendation: C. It matches the Domain model's no-placeholder rule, and silent drops are how 47,816 pairs went unnoticed.

**Q8. Reference shape.** How does a cross-reference say what it points to?
- A. Bare ID; the field's type decides the target table (`moves: MoveId[]`). Each entity type has its own namespace, so `giratina` the species and `giratina` the forme coexist.
- B. Typed prefix (`move:swords-dance`).
- Recommendation: A. The Domain model already chose separate namespaces, the field always knows its target type, and prefixes add noise to every key.

**Q9. Entities with no @pkmn source.** What about locations, location areas, games, version groups, egg groups, growth rates, types, natures?
- A. Every entity's ID comes from its owning source under the source policy: @pkmn-owned (battle data: types, natures) use `kebab(name)`; PokeAPI-owned (locations, location areas, games, version groups, egg groups, growth rates) use the PokeAPI name verbatim, validated against the same charset.
- B. Run `kebab` over PokeAPI display names too.
- Recommendation: A. PokeAPI names already fit the charset, and re-deriving them from English display names would break the PokeAPI match for no gain. Egg groups keep PokeAPI names (`humanshape`), and @pkmn's `Human-Like` is mapped through the crosswalk.

**Q10. Typed Hidden Power.** @pkmn lists 16 typed Hidden Power entries that all share id `hiddenpower`.
- A. Ship one `hidden-power` move; the typed entries are not moves of their own.
- B. Ship 17 records (`hidden-power`, `hidden-power-bug`, ...).
- Recommendation: A. PokeAPI and the games have one move; the typed entries are a Showdown engine detail, and learnsets reference `hiddenpower`.

**Q11. ID stability.** What happens when a source renames something between builds?
- A. IDs follow the source; the build writes an ID diff (added, removed) against the previous snapshot, and the release ticket decides what a removal means for versioning.
- B. Freeze IDs on first release and keep a renames table mapping old to new.
- Recommendation: A while the version is 0.x, since the schema may break freely. The diff makes renames visible, and the release-and-versioning ticket decides whether 1.0 adds a renames table.

### Round 1 decisions (grilling subagent)

All eleven accepted. Changes: Q2 fails on empty `kebab` output and checks species and forme tables separately; Q3 asserts each forme ID equals or starts with `<species-id>-`; Q4 asks which forme owns cosmetics and bans empty or numeric appearance IDs; Q5 makes `sourceIds.pokeapi` a single string and `sourceIds.showdown` required for @pkmn-sourced entities; Q6 needs an "in-scope PokeAPI row" definition and exact matching; Q7 lists every reference field; Q8 names learnset keys as Forme IDs; Q9 needs owners for Stellar, `unknown`, `shadow`; Q10 dedupes by @pkmn id; Q11 writes the ID diff as an artifact that never fails the build. Missed: ban all-digit IDs; list the exception entry types; say `showdownSlugify` is deleted.

## Round 2

Checks run after round 1: all 13 cosmetic owners in Gen 9 are default formes (Unown, Burmy, Shellos, Gastrodon, Deerling, Sawsbuck, Vivillon, Flabébé, Floette, Florges, Furfrou, Minior, Alcremie); Alcremie-Gmax has none. No cosmetic suffix has a digit or symbol (Unown uses `Exclamation`, `Question`). @pkmn Gen 9 types are the 18 plus Stellar. @pkmn egg groups use game names (`Human-Like`, `Water 1`, `Undiscovered`, `Amorphous`, `Field`); PokeAPI uses `humanshape`, `water1`, `no-eggs`, `indeterminate`, `ground`, `plant`.

PokeAPI rows with no exact match to a canonical ID: pokemon 89 of 1,351 (52 with id > 10000; default-forme suffixes such as `giratina-altered`, `deoxys-normal`, `frillish-male`); moves 55 of 938 (Z-moves split into `--physical`/`--special` rows, 18 shadow moves with id > 10000, `vice-grip` vs @pkmn `Vise Grip`); abilities 62 of 374 (60 Conquest abilities with id > 10000, `embody-aspect` as one row where @pkmn has four); items 1,692 of 2,223 (medicine, key items, TMs: everything @pkmn doesn't model).

**R2-Q1. Which PokeAPI rows must the crosswalk account for?**
- A. Closed resources: `pokemon`, `pokemon-species`, `pokemon-form`, `move`, `ability`, `type`, `nature`. Every PokeAPI row must match exactly or have a table entry, or the build fails. Drops may be written as a predicate with a reason (for example "ability id > 10000: Conquest-only", "move id > 10000: Shadow moves"), not only one line per row. Open resources: `item` (its entity set is still in the Item data fog). An unmatched PokeAPI item becomes its own entity with its PokeAPI name as ID once the item ticket admits it, and every @pkmn item must match or be listed, so a PokeAPI counterpart can't be split into two records.
- B. Every resource closed, with per-row entries only (about 1,700 item rows listed).
- C. Only rows that some @pkmn entity points to are checked; everything else is ignored.
- Recommendation: A. Closed resources keep the "nothing slips through" guarantee where @pkmn defines the set. Predicate drops keep the table short without suffix-stripping, because a predicate can only drop, never rename. Items stay open because the item data question is unresolved.

**R2-Q2. Exception entry types.** What can a crosswalk entry say?
- A. Four kinds: `map` (PokeAPI row → canonical ID, as in `giratina-altered` → forme `giratina`, `vice-grip` → `vise-grip`); `appearance` (PokeAPI row → forme ID + appearance ID, as in `minior-orange` → `minior`/`orange`); `merge` (several PokeAPI rows → one canonical ID, one of them named primary for `sourceIds.pokeapi`, as in Z-move `--physical`/`--special`); `drop` (reason required; single row or predicate). Plus `split` for one PokeAPI row → several canonical IDs (`embody-aspect` → the four `embody-aspect-*` abilities, each carrying `sourceIds.pokeapi: 'embody-aspect'`).
- B. Only `map` and `drop`; merges and splits are written as several `map` lines.
- Recommendation: A. Merge and split are real cardinalities in the data, and naming them lets the build check them (a merge must name exactly one primary; a split's targets must all exist).

**R2-Q3. Which source owns an ID when both have the entity?**
- A. One rule: if @pkmn has the entity, ID = `kebab(@pkmn name)`; otherwise ID = PokeAPI name verbatim (charset-checked). So types (incl. `stellar`), natures and egg groups (`human-like`, `water-1`, `undiscovered`) take @pkmn names; PokeAPI `unknown` and `shadow` types are dropped; locations, location areas, games, version groups and growth rates take PokeAPI names. This replaces Q9's per-entity owner list.
- B. Keep Q9 as written: PokeAPI-owned game entities (egg groups included) use PokeAPI names (`humanshape`, `no-eggs`).
- Recommendation: A. One rule is easier to check than a per-entity owner list, and PokeAPI's egg group identifiers disagree with the names the games print (`ground` for Field, `plant` for Grass). Which source supplies field values stays the source policy's call; this rule only names things.

**R2-Q4. Default appearance.** Vivillon's default look is Meadow, Unown's is A (@pkmn `baseForme`). Is there an appearance record for it?
- A. No. The forme itself is the default look; appearances are only the alternatives @pkmn lists in `cosmeticFormes`. The forme's display forme name (`Meadow`) already comes from `baseForme` per the Domain model.
- B. Yes, add `meadow` as an appearance so every look has an appearance ID.
- Recommendation: A, consistent with the Domain model. If the sprite model needs a key for the default look, it can use the forme ID alone.

**R2-Q5. Legacy code.** What happens to `slugify`, `toSlug`, `showdownSlugify`, `SHOWDOWN_SLUG_OVERRIDES`, `DEFAULT_FORM_SUFFIXES`, `POKEAPI_SLUG_MAP` and `normalizeSlug`?
- A. All deleted. One exported `toId(name)` (the `kebab` rule) plus the crosswalk table replace them. Sprite file keys come from @pkmn `spriteid` and PokeAPI sprite fields, owned by the sprite model ticket, never derived from canonical IDs.
- B. Keep `showdownSlugify` for sprite URLs and fix its bugs.
- Recommendation: A. Every one of these helpers produced a review bug, and two sluggers disagreeing is the root cause.

### Round 2 decisions (grilling subagent)

All five accepted. Additions: predicate drops fail when stale and can only drop; @pkmn items with no PokeAPI row carry no `sourceIds.pokeapi` and don't fail; a `merge` names exactly one primary and `split` targets share `sourceIds.pokeapi`, which is the only exemption from its uniqueness check; "@pkmn has the entity" is defined per table, with egg groups derived from the distinct species values, and unmatched PokeAPI egg groups need an explicit entry; no appearance ID may equal the kebab of the forme's `baseForme` (checked: @pkmn never lists the base look in `cosmeticFormes`); fixture tests pin `toId`; no other code derives IDs by string manipulation. No questions left.
