# 023 Default appearance identity: decision report

Ticket: [Default appearance identity](../tickets/023-default-appearance-identity.md). Mode: auto. The main thread drafted the questions and a `sonnet` grilling subagent answered them. The audit was a single-mode council (Claude seat on `haiku`). Facts and rounds: [grilling log](./023-default-appearance-identity-grilling.md).

## Decisions

| # | Question | Options | Choice | Decided by | Audit |
|---|---|---|---|---|---|
| 1 | Which side wins? | default appearance exists; sentinel for the base look; "omitted" means the base look plus a wildcard | The default appearance exists, and 006's ban is superseded | Grilling subagent, accepting the main thread's recommendation | APPROVE (see below) |
| 2 | ID and name | `toId(baseForme)`; fixed `default`; the forme ID | `toId(baseForme)`, named from `baseForme` | Grilling subagent | APPROVE |
| 3 | Which formes, and the marker | only formes with other appearances; every forme | Only the 13 owners. `defaultAppearance` is the marker, and the entry is listed first | Grilling subagent | APPROVE |
| 4 | Invariants | fail on empty `baseForme`; `default` fallback | Exactly one entry per owner, a reasoned drop of an @pkmn duplicate, and a build failure on an empty `baseForme` | Grilling subagent | APPROVE |
| 5 | Source IDs | showdown: forme id, synthesized alias, absent. pokeapi: crosswalk entries, `is_default` derivation | The forme's @pkmn id, and 12 explicit crosswalk `appearance` entries. Alcremie's stays absent | Grilling subagent; the purpose of the PokeAPI ID was added after audit round 1 | APPROVE |
| 6 | Sprites | the forme's sprites; copied stems | The pair resolves to the forme's sprites. It is never a gap, and check 4 does not apply | Grilling subagent | APPROVE |
| 7 | Evolution endpoints | name the default exactly; strip it | Named exactly. Default-look rows of formes with no appearances resolve to the bare forme | Grilling subagent; the Spewpa example was swapped for Deerling after audit round 1 | APPROVE |
| 8 | Alcremie's 63 cream-by-sweet rows | new ticket; merge to creams here | New ticket. This one fixes only that the default is `vanilla-cream` | Grilling subagent | APPROVE |

## Evidence that decided it

PokeAPI names the base look in five evolution rows. Burmy-Plant (female) evolves into default Wormadam, Burmy-Sandy into Wormadam-Sandy, and Mothim comes from any male Burmy. Without a name for the Plant look, the Plant edge would read as "any Burmy".

## Audit

- Round 1: DISAPPROVE, 7, four minor problems. (1) 8.2 used Spewpa→Vivillon both as "not decided" and as an exact edge. (2) The Minior count read as a double count. (3) Milcery's edges to the default Alcremie row were left without a path. (4) The purpose of the default appearance's PokeAPI ID was unstated. All four were fixed.
- Round 2: APPROVE, 8, one minor problem. 8.2 still gave Milcery→each Alcremie sweet and cream as an exact example, while the Milcery edges now wait on the Alcremie ticket. The example was removed.
- Round 3: APPROVE, 9, no problems.

Declined minor problems: none.

## Files changed

- `spec.md` sections 5.3, 6.3 (the `appearances` row), 8.2 and 9.2, and C1 in 19.1, marked resolved.
- [Canonical ID scheme](../tickets/006-id-scheme.md): supersession notes on the appearance bullet and the Excluded list.
- The ticket's Answer and this report. The grilling log holds the facts.

## Surfaced

- Alcremie cream and sweet rows (grilling, blocked by Default appearance identity). PokeAPI has 63 cream-by-sweet `pokemon-form` rows and no cream-only rows, while @pkmn has nine creams. It decides how those rows map (a sweet axis of appearances, a merge into the nine creams, or a drop), which covers the creams' and the default's `sourceIds.pokeapi`, their sprites, and Milcery's evolution edges.
