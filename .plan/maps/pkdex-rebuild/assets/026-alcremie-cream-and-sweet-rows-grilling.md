# Alcremie cream and sweet rows: grilling log and facts

Ticket: [Alcremie cream and sweet rows](../tickets/026-alcremie-cream-and-sweet-rows.md). Facts were pulled from PokeAPI GraphQL `v1beta2` on 2026-12-02. @pkmn facts come from [023-default-appearance-identity-grilling.md](./023-default-appearance-identity-grilling.md) and [006-id-scheme-grilling.md](./006-id-scheme-grilling.md).

## Facts

**PokeAPI rows.** The `pokemon` row `alcremie` (869, default) has 63 `pokemon-form` rows and no row per cream alone. `alcremie-gmax` (10223) has one form row, `alcremie-gmax`. Each form name is `alcremie-<cream>-<sweet>`, and the rows are the full product of 9 creams and 7 sweets:

- Creams, in `form_order`: `vanilla-cream`, `ruby-cream`, `matcha-cream`, `mint-cream`, `lemon-cream`, `salted-cream`, `ruby-swirl`, `caramel-swirl`, `rainbow-swirl`.
- Sweets: `strawberry-sweet`, `berry-sweet`, `love-sweet`, `star-sweet`, `clover-sweet`, `flower-sweet`, `ribbon-sweet`.
- `form_order` runs cream-fastest: 1 to 9 are the nine creams with the Strawberry Sweet, 10 is `vanilla-cream-berry-sweet`, and so on to 63.
- The default form row is `alcremie-vanilla-cream-strawberry-sweet` (form id 869, `is_default`). The other 62 have ids 10346 to 10502 (not contiguous).

**@pkmn.** Alcremie's `baseForme` is `Vanilla-Cream`, and `cosmeticFormes` lists the eight other creams. @pkmn has no sweet axis. `Dex.species.get('Alcremie-Vanilla-Cream')` resolves to `alcremie`. Alcremie-Gmax has no cosmetic formes.

**Sprites.** Every one of the 63 form rows has its own files: 63 distinct stems (`869-ruby-cream-love-sweet`) in each of 28 keys (main front/back/shiny, HOME, official artwork, Black-White, Sword-Shield, Scarlet-Violet, Champions, and their icons). The default form row uses `869-vanilla-cream-strawberry-sweet`, while the `pokemon` row 869 uses `869`. The Showdown and Black-White animated keys exist only on the default row (`869.gif`).

**Evolutions.** Milcery has 63 `pokemonevolution` rows into Alcremie, one per form row. All are event `spin`, `is_default` true, version group 20 (`sword-shield`) only, with no required form. The sweet is always the held item, and the evolved form's sweet equals the held item in all 63 rows. The cream is set by time of day and the spin expression alone:

| Cream | Time | Spin expression |
|---|---|---|
| vanilla-cream | day | `SPIN_DIR 0 == SPIN_SEC 5 < &&` |
| ruby-cream | day | `SPIN_DIR 1 == SPIN_SEC 5 < &&` |
| caramel-swirl | day | `SPIN_DIR 0 == SPIN_SEC 5 >= &&` |
| ruby-swirl | day | `SPIN_DIR 1 == SPIN_SEC 5 >= &&` |
| matcha-cream | night | `SPIN_DIR 0 == SPIN_SEC 5 < &&` |
| salted-cream | night | `SPIN_DIR 1 == SPIN_SEC 5 < &&` |
| lemon-cream | night | `SPIN_DIR 0 == SPIN_SEC 5 >= &&` |
| mint-cream | night | `SPIN_DIR 1 == SPIN_SEC 5 >= &&` |
| rainbow-swirl | dusk | `SPIN_SEC 10 >=` |

`SPIN_DIR 0` is clockwise: the default Vanilla Cream row uses it, and Vanilla Cream comes from a clockwise spin in the games. The Rainbow Swirl rows have no direction term. Those five expressions are all the `spin` expressions PokeAPI has.

**Spec state.** Section 8.3 lists `spin {direction, duration}` without field types, and 8.4 merges rows into one method only when event and conditions are identical, so the seven sweets stay seven methods. Section 5.5's `merge` targets one ID, and its `appearance` kind maps one row to one pair. Section 9.2 lets a non-default appearance take sprites only from its own row, and nothing borrows from a merge sibling. Section 14.2's `bySource` resolves only shipped `sourceIds`.

## Grilling log

The main thread wrote the questions and recommendations. A Sonnet grilling subagent decided them, and accepted every recommendation.

**Round 1.**

- **Q1. Axis encoding: cream appearances only.** Alcremie keeps nine appearances, the default `vanilla-cream` and @pkmn's eight creams. The sweet is not part of identity, and each cream's seven rows go to its pair through one crosswalk entry with a primary row. The rejected options were 63 compound appearances (that breaks 023's `toId(baseForme)` invariant, and @pkmn would no longer decide which appearances exist), a nested sweet level that only Alcremie would use, and dropping the 54 non-Strawberry rows (their evolution rows would lose their target).
- **Q2. Spin shape:** `spin {direction?, minSeconds?, belowSeconds?}`. At least one bound is present, and `minSeconds` < `belowSeconds` when both are. The rejected options were named buckets and the raw RPN string.
- **Q3. Spin event matrix:** only `spin`, `heldItem` and `timeOfDay` are allowed.
- The subagent added the missing question: Milcery's edges are nine Evolutions with seven methods each, and a sweet-equals-held-item check guards the drop.

**Round 2.**

- **Q4.** `merge` may target an appearance pair, for any forme, with its usual primary, stale and uniqueness rules. The `appearance` kind stays one row to one pair.
- **Q5.** Section 9.2 and the limitations page record that non-primary rows' sprites don't ship. They are not sprite gaps.
- **Q6.** Event `spin` requires exactly one `spin` and exactly one `heldItem`. `timeOfDay` is optional.
- **Q7.** A fail-only check runs on raw rows before crosswalk resolution. Every Milcery row's evolved form name ends with `-<held item name>`. It decides no data.
- **Q8.** CONTEXT.md's Appearance entry gains one sentence. "Sweet" gets no glossary term.
- **Q9.** `bySource` by a non-primary name returns `[]`, as with Z-move merges.
- No questions left.
