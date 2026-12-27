---
type: grilling
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796130306
claimed_at: 2026-12-01T13:05:34Z
assets: []
---

# Domain model and vocabulary

## Question

What are the core entities and how do they relate? Specifically:
- species vs forme vs "pokemon"
- which formes get their own entry: regional, mega, gmax, battle-only, cosmetic, totem, Z-A megas, LGPE starters
- what a forme inherits from its base species and what it overrides
- how a Gen 9 snapshot record leaves room for per-gen values later

Record the settled terms in `CONTEXT.md`.

Evidence: [03-data-accuracy.md](../assets/review/03-data-accuracy.md) (444 formes with placeholder values, 49 Z-A megas copying base data), [01-ingestion-core.md](../assets/review/01-ingestion-core.md).

## Answer

Decided in auto mode: the main thread wrote two grilling rounds and a Sonnet grilling subagent answered them. Forme facts were checked against @pkmn/dex 0.10.11 Gen 9 data. The terms are in [CONTEXT.md](../../../../CONTEXT.md) and the field split is in [ADR 0001](../../../../docs/adr/0001-species-and-forme-split.md). Full reasoning: [decision report](../assets/004-domain-model-report.md).

**Entities.** There are three entities: Species, Forme and Appearance. "Pokémon" is not a record name.
- **Species** is one National Dex entry.
- **Forme** is a variant that @pkmn models as its own non-cosmetic entry. The default forme counts as one.
- **Appearance** is a visual-only variant. It has no record of its own, only an entry in its forme's list.

**Default forme.** Each species has exactly one default forme. It uses the species' ID string, and species and formes keep separate namespaces. Its display forme name comes from @pkmn `baseForme` ("Altered", "Midday"). When `baseForme` is empty, so is the name (Urshifu, Basculin). The ID format and the crosswalk from PokeAPI's suffixed default slugs (`giratina-altered`) belong to the ID scheme ticket.

**Which variants are formes.** @pkmn decides.
- **Formes:** regional, mega, primal, gmax, totem, gender (Meowstic-F), battle-only transformations, the 49 Z-A megas, the LGPE partners, the Pikachu caps, the Arceus and Silvally types, and the Squawkabilly and Tatsugiri colours.
  - Every forme gets its own data. Nothing is copied from the default forme.
  - The Pikachu caps stay formes: @pkmn models them as non-cosmetic entries, they can't evolve, and their move legality differs from Pikachu's.
- **Appearances:** @pkmn `cosmeticFormes` (Unown letters, Vivillon, Alcremie, Gastrodon East, Minior core colours). An appearance has an ID unique within its owning forme, a display name, and nothing battle-related.
- **PokeAPI-only rows:** each one maps to an appearance or is dropped, through an explicit table. PokeAPI's per-colour meteor rows (`minior-orange-meteor` and the rest) and the Koraidon/Miraidon builds are dropped. Minior-Meteor itself is a battle-only forme from @pkmn, and the six core colours are appearances of Minior.
- **Excluded:** CAP and Custom entries (`xerneas-neutral`).

**Classification.**
- **Kind.** Each forme has one kind, the reason it exists: default, regional, gender, mega, primal, gmax, totem, transformation or alternate. A table keyed by @pkmn forme name assigns it. Substring rules are not used.
- **Region.** A separate `region` field records the region (Darmanitan-Galar-Zen is kind transformation with region galar).
- **Links.** `changesFrom` comes from @pkmn `changesFrom`. `revertsTo` comes from @pkmn `battleOnly` and is an array, because Necrozma-Ultra reverts to two formes.
- **Battle-only.** A forme is battle-only exactly when `revertsTo` is set. Every mega, primal and Gmax forme is battle-only.
  - @pkmn marks megas, primals, 30 transformations and 2 Gmax formes (Toxtricity-Low-Key-Gmax, Urshifu-Rapid-Strike-Gmax) with `battleOnly`. The other Gmax formes, such as Charizard-Gmax, only have `changesFrom`.
  - For those, the build derives `revertsTo = [changesFrom]`, so they are battle-only too. This is a build rule, not source data.
  - Eternatus-Eternamax has neither field, so the kind table lists its revert target.
- **Trigger.** A trigger is the item, ability, move or condition that changes a forme. Its fields belong to field inventory.

**Ownership** ([ADR 0001](../../../../docs/adr/0001-species-and-forme-split.md)).
- **Species-only fields:** dex number, name, category, catch rate, growth rate, egg groups, hatch cycles, base friendship, gender ratio, flavor text and species tags.
- **Forme fields:** types, base stats, abilities, height, weight, EV yield, base experience, introduced generation, kind, region, links and `fixedGender`. Every forme holds all of them.
- **Validation:** `fixedGender` must be a gender the species ratio allows, so a genderless species has none. A required forme field with no source value fails the build. The build never writes a placeholder.
- **Later overrides:** a forme override of a species field can be added later as an optional field.
- **Learnsets and sprites:** learnsets attach to formes, and the learnset model ticket decides fallback. Sprites belong to the sprite model ticket.

**Availability.** One enum is shared by species, formes, moves, abilities and items: standard, past, future, lgpe, unobtainable.
- It mirrors @pkmn Gen 9 `isNonstandard`, and standard means usable in Scarlet/Violet.
- **Change from today:** all Future content ships, flagged future. That covers the 49 megas plus their abilities, moves and mega stones, so references resolve. Today's build drops Future moves and abilities.

**Per-gen room.**
- The dataset declares its snapshot generation (9) once. Records hold latest-known values: Gen 9 values, or the last values for entities absent from Gen 9.
- Later per-gen data arrives as generation overlays: sparse whole-field replacements keyed by (entity, generation). They can target any entity, including species, formes, moves, abilities, items and the type chart.
- So no field may encode a generation. Every gen-variable field must be replaceable as a whole value.
- Building overlays stays out of scope.

**Neighbours.**
- **Pokédex entries:** an entry names a species plus an optional forme, never a battle-only forme or an appearance. Filling the forme pointer stays in the Pokédex coverage fog.
- **Evolution:** chains group species, and edges may name formes. The evolution model ticket owns the shape.
- **Games:** Game = one release, Version group = PokeAPI grouping, Generation = 1 to 9.

**Excluded:** a flat Pokemon record, a sparse override-only forme, copying species fields onto formes, cosmetic variants as full records, an exceptions table for the Pikachu caps, per-entity availability enums, and `{gen: value}` wrappers on every field.

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | grill 5m, audit 1m (2 rounds) | tools 39 (7 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 120k | cost $2.24 opus-5-5 + $0.23 sonnet-5-5 + $0.01 haiku-5-5
