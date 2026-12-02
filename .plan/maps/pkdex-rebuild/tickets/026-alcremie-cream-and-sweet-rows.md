---
type: grilling
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-02T04:28:18Z
assets: []
---

# Alcremie cream and sweet rows

## Question

How do PokeAPI's 63 Alcremie cream-by-sweet rows map onto pkdex appearances? [Default appearance identity](./023-default-appearance-identity.md) settled that a forme's base look is a default appearance, but left Alcremie open: Milcery's evolution edges to the 63 Alcremie rows, the default row among them, wait on this ticket. Alcremie's look is two independent axes (cream and sweet), which doesn't fit a single appearance list the way Burmy's cloaks do.

Decide how the cream and sweet axes are encoded in the Canonical ID scheme, which row is the default appearance, how the crosswalk maps the 63 rows, how Milcery's evolution edges name them (the sweets are item conditions, see [Evolution model](./008-evolution-model.md)), and how sprites name them ([Sprite model](./010-sprite-model.md)). Then update `spec.md` for the sections it touches.

## Answer

Alcremie's appearances are its nine creams, and the sweet is not part of identity. Each cream's seven PokeAPI rows merge onto its (`alcremie`, cream) pair, with the Strawberry Sweet row as the primary. The sweet lives on as the `heldItem` condition of Milcery's evolution. Grilling log and facts: [026-alcremie-cream-and-sweet-rows-grilling.md](../assets/026-alcremie-cream-and-sweet-rows-grilling.md).

**Why.** @pkmn decides which appearances exist, and it has nine creams and no sweet axis. The `vanilla-cream` default from [Default appearance identity](./023-default-appearance-identity.md) stays exact. In all 63 PokeAPI evolution rows the resulting sweet equals the held item, so dropping it from identity loses no evolution fact. A build check guards that equality.

- **Canonical IDs.** The appearance IDs are `vanilla-cream` (default), `ruby-cream`, `matcha-cream`, `mint-cream`, `lemon-cream`, `salted-cream`, `ruby-swirl`, `caramel-swirl` and `rainbow-swirl`. Sweets get no ID on the appearance, and they stay item IDs (`love-sweet`).
- **Default row.** `alcremie-vanilla-cream-strawberry-sweet` (PokeAPI's `is_default` form row) is the `sourceIds.pokeapi` of the default appearance `vanilla-cream`. Each other cream's is its `-strawberry-sweet` row.
- **Crosswalk.** A `merge` target may now be an ID or a (forme, appearance) pair, with one primary, and every row of one merge resolves to that target. Nine merges of seven rows each close all 63 rows of the closed `pokemon-form` resource. A non-primary row resolves references but never becomes a `sourceIds` value, so `bySource` by one of the 54 non-Strawberry names returns `[]`. `alcremie-gmax` matches its forme exactly.
- **Evolutions.** Milcery's 63 rows become nine Evolutions, Milcery → Alcremie `<cream>`. Each has seven methods, one per sweet, made of event `spin`, a `spin` condition, an optional `timeOfDay` and a `heldItem` sweet, tagged `sword-shield` and `current`. Event `spin` now requires exactly one `spin` and one `heldItem`, and allows `timeOfDay`. The `spin` condition becomes `{direction?, minSeconds?, belowSeconds?}`. `SPIN_DIR 0` is clockwise, `SPIN_SEC n <` maps to `belowSeconds`, `SPIN_SEC n >=` to `minSeconds`, and an omitted direction (Rainbow Swirl) means either way. A fail-only check on the raw rows requires every Milcery row's evolved form name to end with `-<held item name>`.
- **Sprites.** Each non-default cream takes sprites from its Strawberry Sweet row, and `vanilla-cream` uses the forme's sprites as a default appearance. The 54 other sweet looks ship no sprites. They are not sprite gaps, and `docs/limitations.md` names the exclusion.
- **Corrections.** [Canonical ID scheme](./006-id-scheme.md)'s merge bullet, [Evolution model](./008-evolution-model.md)'s Conditions bullet and 023's Source IDs and Evolutions bullets carry supersession notes. `spec.md` sections 5.3, 5.5, 6.3, 8.2, 8.3, 9.2, 14.3 and 15.4 follow this answer. Section 18 lists the ticket, and section 19 gains supersession rows and C3. CONTEXT.md's Appearance entry says the creams are the appearances.

**Excluded:** 63 compound `<cream>-<sweet>` appearances, a nested sweet level under each appearance, dropping the 54 non-Strawberry rows, a "Sweet" glossary term or appearance field, a sweet sprite variant, sprite-gap entries for the sweet looks, `sourceIds` for non-primary rows, named spin-duration buckets, and the raw RPN string.

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | grill 4m, implement 1m, audit 56s (1 round) | tools 58 (7 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 142k | cost $2.67 opus-5-5 + $0.18 sonnet-5-5 + $0.01 haiku-5-5
