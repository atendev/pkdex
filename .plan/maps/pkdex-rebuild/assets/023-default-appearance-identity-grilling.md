# 023 Default appearance identity: grilling log

Auto mode. The main thread drafted the questions, and a `sonnet` grilling subagent answered them.

## Facts

Checked 2026-12-01 against @pkmn/dex 0.10.11 (Gen 9, CAP and Custom excluded) and the PokeAPI GraphQL endpoint (`graphql.pokeapi.co/v1beta2`).

**The 13 cosmetic owners and their `baseForme`.** Every owner has a non-empty `baseForme`, and no cosmetic suffix equals it.

| Owner | `baseForme` | Other appearances | PokeAPI default look row |
|---|---|---|---|
| Unown | A | 27 | `unown-a` |
| Burmy | Plant | 2 | `burmy-plant` |
| Shellos | West | 1 | `shellos-west` |
| Gastrodon | West | 1 | `gastrodon-west` |
| Deerling | Spring | 3 | `deerling-spring` |
| Sawsbuck | Spring | 3 | `sawsbuck-spring` |
| Vivillon | Meadow | 17 | `vivillon-meadow` |
| Flabébé | Red | 4 | `flabebe-red` |
| Floette | Red | 4 | `floette-red` |
| Florges | Red | 4 | `florges-red` |
| Furfrou | Natural | 9 | `furfrou-natural` |
| Minior | Red | 6 | `minior-red` (default form of PokeAPI pokemon `minior-red`; PokeAPI's default pokemon is `minior-red-meteor`) |
| Alcremie | Vanilla-Cream | 8 | `alcremie-vanilla-cream-strawberry-sweet` |

For 12 owners the PokeAPI row is named `<forme ID>-<toId(baseForme)>`, and its `form_name` equals `toId(baseForme)`. Alcremie is the exception. PokeAPI has 63 cream-by-sweet `pokemon-form` rows for it plus `alcremie-gmax`, and no row per cream alone, so none of @pkmn's eight cream appearances has an exactly named PokeAPI row either.

**Showdown ids.** `Dex.species.get` resolves `Vivillon-Meadow`, `vivillonmeadow`, `Burmy-Plant`, `Unown-A`, `Minior-Red`, `Alcremie-Vanilla-Cream` and `Shellos-West` to the owning forme (`Vivillon`, `Burmy` and so on). A cosmetic appearance has its own entry (`vivillonicysnow`, forme `Icy Snow`).

**PokeAPI evolution rows that name a default look.** Of 216 `pokemonevolution` rows with a required or evolved form, these name a cosmetic owner's default-look row on at least one side:

- `burmy-plant` (female) → `wormadam-plant`, next to `burmy-sandy` → `wormadam-sandy` and `burmy-trash` → `wormadam-trash`
- `shellos-west` → `gastrodon-west`, next to `shellos-east` → `gastrodon-east`
- `deerling-spring` → `sawsbuck-spring`, next to the three other seasons
- `flabebe-red` → `floette-red` and `floette-red` → `florges-red`, next to the four other colours
- `spewpa-meadow` → `vivillon-meadow`, next to 19 other patterns
- Milcery (no required form) → each of the 63 Alcremie cream-by-sweet rows, the default being `alcremie-vanilla-cream-strawberry-sweet`

The Burmy rows decide the question. Burmy-Plant evolves into default Wormadam, and Burmy-Sandy into Wormadam-Sandy. An edge from Burmy with the appearance omitted means "any Burmy" (section 8.2), so without a name for the base look the Plant edge would claim that every female Burmy becomes Plant Wormadam.

## Round 1

- **Q1. Which side wins?** Options: A, the default appearance exists and 006 is superseded; B, 006 wins and a sentinel names the base look; C, 006 wins and "omitted" means the base look, with a `*` wildcard. Recommendation A. **Decision: A.** Burmy needs an exact Plant edge, an exact Sandy edge and Mothim's "any Burmy" edge. B's sentinel and C's reversed omission both break that.

## Round 2

All recommendations accepted.

- **Q2. ID and name:** `toId(baseForme)` and the `baseForme` string, over a fixed `default` ID or the forme ID.
- **Q3. Which formes:** only the 13 owners with other appearances, with `defaultAppearance` as the marker and the entry listed first. Giving every forme one would add about 1,300 empty entries.
- **Q4. Invariants:** exactly one entry with ID `toId(baseForme)`, a dropped duplicate if @pkmn lists it (with a reason), and a build failure on an empty `baseForme`, rather than a `default` fallback.
- **Q5. Source IDs:** `showdown` is the forme's @pkmn id. `pokeapi` comes from 12 explicit crosswalk `appearance` entries, not an `is_default` derivation, which would pick Minior's dropped meteor row. Alcremie's stays absent.
- **Q6. Sprites:** no record of its own. The pair resolves to the forme's sprites, it is never a gap, and check 4 does not apply.
- **Q7. Evolutions:** a named default appearance is exact. Default-look rows of formes with no appearances resolve to the bare forme.
- **Q8. Alcremie:** surfaced as a new ticket, Alcremie cream and sweet rows.

The subagent's extra checks: the drop keeps its stated reason; spec 5.3, 9.2 and C1 need rewriting; Alcremie's `pokeapi` stays absent rather than guessed. Vivillon's 20 PokeAPI pattern rows are the 18 looks plus the two @pkmn formes, Vivillon-Fancy and Vivillon-Pokeball, so nothing is missing.
