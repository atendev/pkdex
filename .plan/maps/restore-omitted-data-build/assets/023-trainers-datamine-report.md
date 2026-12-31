# Decision report: Fill trainer teams from pret and za-textport

## Decisions

All were made in auto mode by the building agent.

| Question | Options | Choice |
| --- | --- | --- |
| When to join pret rows | before or after battles are numbered | after |
| A pret row that fits more battles than there are alike rows | ship on all, or report | report as "joins two things" |
| Z-A IVs | ship raw, or leave out | leave out, conversion not confirmed |
| `defaultMoves` in Generation 1 | set, or not | not set, some Pokémon have a move of their own these rows do not hold |
| Z-A pool name | full ID, or without number | `dim_rank` ID without its number |
| Bosses whose page states no class | skip, or join by name | join by `name:` keys |
| Two Pokémon of one species and level | by order, or by moves | by moves |
| Z-A cosmetic forms | guess the look, or base forme | base forme |
| Z-A ID endings | always apply, or only when proven | only where a joined team bears it out |
| Partner ending (round 1) | join into the `when` table, or its own entry | own `partner` entry, applied where every ID of a team has `multi` |
| Silver's Feraligatr moves at Mt. Moon | pret or Bulbapedia | pret, recorded as a conflict |
| Coverage per game | derived, or curated table | curated table |

## Fixed on the way

Before release, so not in the changelog: Ruby and Sapphire move lists were cut to one move, trainer move aliases were empty, and page titles over 40 characters and one long catch-page heading failed the live build.

## Audit

`COUNCIL APPROVE | round 2 | claude claude-opus-5-6[1m] 8`

- Skipped: gemini (quota reached, twice), gpt (17 Copilot credits left).
- Round 1 (score 5): unmapped boss classes and the missing partner ending. Both fixed and re-checked.
- Round 1 minor: the meaning of `present` was fixed.

### Declined

- The build does not fail on a game listed in `tables/trainer-coverage.json` with no battles: fixture builds hold only a few games.
- No separate report reason for pret rows with an unmapped class: the remaining species-and-level matches are coincidences.
