# Decision report: Ship status conditions as data

Auto mode. Audit: council APPROVE at round 3. claude (opus) 9, gemini (gemini-4-neon) 10. gpt skipped: 17 Copilot credits left.

## Building (decided in auto mode)

| Question | Choice (the other option) |
| --- | --- |
| Where the rules come from | A checked-in table, `scripts/build/statusRules.ts`, with page revisions (grow the page extractor, which read two statuses). The extractor was removed |
| Unstated value | `no-source` marker in the rule. A group no rule names is not sourced |
| `minTurns` and `maxTurns` for sleep | Turns the Pokémon cannot act (the game's counter) |
| pret | Decides full paralysis in Generations 1 and 2 (63 of 256), Generation 2 sleep (1 to 6) and thaw (25 of 256) |
| Accuracy stages and Rest's sleep length | Not shipped: neither is a status field |
| Immunity check | A type in `immuneTo` may be in `immuneTypes` or, for Generations 1 and 2, in `immuneToMoves`. Only `no-source` is skipped |
| Legends: Arceus `immuneTo` | Ice lists `frostbite`, every other type stays `no-source`. Z-A has no stated immunity |
| `Move.cures` | Only the moves the research pages name. Jungle Healing, Lunar Blessing, Take Heart, Purify and items are listed gaps |
| `mayFailToAct` | Kept beside the new `failChance` marker, so nothing is removed |

## Council

Fixed:

- The immunity check skipped `none-in-this-game` as well as `no-source`, so it could miss a disagreement.
- Legends: Arceus bad poison had no rule; Champions rules had no `captureBonus` marker.
- Bad poison growth is `no-source` in the Legends games, where it first shipped as a fact in Arceus.
- `docs/maintaining.md` still listed the removed page.

Declined: none.

## Not checked

- No full real build. The fixture build passes. `manifests/` still list the old Status condition page until a fresh-source build.
