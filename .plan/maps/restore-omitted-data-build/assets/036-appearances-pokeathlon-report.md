# Decision report: the new appearances and Pokéathlon stats

## Decisions

The appearance design and the Pokéathlon source were decided in [ticket 004](../tickets/004-species-item-fields.md) in auto mode.

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Where does the Pokéathlon CSV get read? | a new adapter (004's handoff), or the Conquest CSV adapter at the same commit | the existing `pokeapi-csv` adapter: two more tables, no new source | agent |
| Minior (Meteor) names | PokeAPI's names, or names of our own | PokeAPI's, so all seven are `Meteor Form` | auto mode (004), shipped as decided |
| How does a forme show its default look's pictures? | a Xerneas special case, or a rule for looks the crosswalk marks as default | the rule. It changes only Xerneas | agent |
| Breaking or additive? | none | `xerneas-neutral` now looks up the appearance, listed under "Breaking (API)" in `CHANGELOG.md` | agent |
| Sprites for four Koraidon and Miraidon looks | borrow, or list as gaps | listed in `exceptions/sprite-gaps.json`: PokeAPI has none | agent |
| Schema fingerprint | regenerate now, or at release | at release | agent |

## Audit

Council, approved in round 2. `gemini` was skipped (Gemini weekly quota used up). `gpt` was skipped: `gpt-6.1-sol` is no longer offered by GitHub Copilot, and no other provider offers a GPT model. Only the `claude` seat sat.

| Seat | Round 1 | Round 2 |
| --- | --- | --- |
| claude (claude-opus-5-6) | disapprove, 5 | approve, 9 |

Blocking and fixed: a local fixture build had rewritten `src/generated/encounters.ts` and dropped encounter slugs from the public types.

Minor and fixed: `PokeathlonStats` had no table on the schema page; the `docs:check` run was not shown. None declined.

## Not checked

- A build from fresh sources. The fixture build passes.
- `bun run fixtures:trim`. Only the `pokemonForms` and `pokeapicsv` fixtures were refetched.
