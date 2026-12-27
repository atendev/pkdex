---
type: grilling
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-02T03:37:29Z
assets: [../assets/023-default-appearance-identity-grilling.md, ../assets/023-default-appearance-identity-report.md]
---

# Default appearance identity

## Question

Does a forme have a default-look appearance record? [Canonical ID scheme](./006-id-scheme.md) forbids one and forbids any appearance ID equal to `toId(baseForme)`. [Evolution model](./008-evolution-model.md), [Field inventory per entity](./017-field-inventory.md) (`defaultAppearance`), [Sprite model](./010-sprite-model.md) and `CONTEXT.md` require a default appearance entry named from @pkmn `baseForme` (Burmy `plant`, Shellos `west`). Both cannot hold. See `spec.md` section 5.3 against 9.2, reconciliation item C1.

Decide which side wins, how the base look is named and referenced by evolutions and sprites, and which Answers need correcting.

## Answer

The default appearance exists. [Evolution model](./008-evolution-model.md), [Sprite model](./010-sprite-model.md), [Field inventory per entity](./017-field-inventory.md) and `CONTEXT.md` stand, and [Canonical ID scheme](./006-id-scheme.md)'s ban on a default-look record is superseded. Grilling log and facts: [023-default-appearance-identity-grilling.md](../assets/023-default-appearance-identity-grilling.md).

**Why.** PokeAPI names the base look on the from side of five evolution rows. Burmy-Plant (female) evolves into default Wormadam, and Burmy-Sandy into Wormadam-Sandy, while Mothim comes from any male Burmy. Section 8.2's "omitted means any" can't tell these apart unless the base look has a name. A sentinel in the appearance slot would put a magic value into a reference type, and making "omitted" mean "the base look" is the option 008 already rejected.

- **Which formes.** Only formes with at least one other appearance carry `appearances` and `defaultAppearance`: the 13 Gen 9 cosmetic owners. The default entry comes first. `defaultAppearance` holds its ID, so the pointer is the marker and the position is only a convention.
- **ID and name.** The ID is `toId(baseForme)` and the name is the @pkmn `baseForme` string: `a`, `plant`, `west`, `spring`, `meadow`, `red`, `natural` and `vanilla-cream`. For 12 owners this equals PokeAPI's `form_name`.
- **Invariants.** On an owning forme exactly one entry has the ID `toId(baseForme)`, and no other entry may take it. If @pkmn ever lists the base look in `cosmeticFormes`, the build drops that duplicate with a stated reason. A forme with appearances and an empty `baseForme` fails the build (none today). The referential-integrity pass checks appearance pairs against the full list, the default included.
- **Source IDs.** `showdown` is the forme's @pkmn id (`vivillon`), since `Dex.species.get('Vivillon-Meadow')` resolves to it. `pokeapi` is the `pokemon-form` row named by a checked-in crosswalk `appearance` entry: the `<forme>-<id>` row for 12 owners (`burmy-plant`, `vivillon-meadow`, and `minior-red`, the default form of PokeAPI's non-default pokemon `minior-red`). The entry closes that row of the closed `pokemon-form` resource, resolves evolution rows that name it, and serves source-ID lookup. Sprites never read it. Alcremie's stays absent until Alcremie cream and sweet rows is settled.
  Superseded by [Alcremie cream and sweet rows](./026-alcremie-cream-and-sweet-rows.md), for Alcremie only
- **Sprites.** As 010 says, the default appearance has no sprite record. A lookup by (forme, default appearance) pair returns the forme's sprites. It is never a sprite gap, and sprite check 4 does not apply to it.
- **Evolutions.** A PokeAPI row whose required or evolved form maps to a default appearance names it exactly (Shellos `west` → Gastrodon `west`, Deerling `spring` → Sawsbuck `spring`). Omitted keeps 008's meaning, Spewpa→Vivillon included. Milcery's edges to the 63 Alcremie rows, the default row among them, wait on Alcremie cream and sweet rows. A default-look row of a forme with no appearances (`wormadam-plant`) resolves to the bare forme.
  Superseded by [Alcremie cream and sweet rows](./026-alcremie-cream-and-sweet-rows.md), for Alcremie only
- **Corrections.** 006's appearance bullet and its Excluded list carry a supersession note. `spec.md` sections 5.3, 6.3 (the `appearances` row), 8.2 and 9.2 follow this answer, and C1 in section 19.1 is marked resolved.

**Excluded:** no record for the base look (006's rule), a sentinel appearance value, "omitted means base look" with a wildcard, a fixed `default` ID, the forme ID as the appearance ID, a default appearance on every forme, a synthesized `vivillonmeadow` Showdown id, deriving the PokeAPI row from `is_default`, and copying forme sprite stems into the appearance. How PokeAPI's 63 Alcremie cream-by-sweet rows map is a separate ticket.

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | grill 4m, implement 41s, audit 1m (3 rounds) | tools 54 (11 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 143k | cost $2.79 opus-5-5 + $0.15 sonnet-5-5 + $0.02 haiku-5-5
