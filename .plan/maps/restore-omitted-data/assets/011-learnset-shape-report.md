# How extra learnset sources ship: decision report

For [ticket 011](../tickets/011-learnset-shape.md). Auto mode was turned on before the owner answered any question. A grilling subagent (`opus`) answered one round in the owner's place on 2026-12-27.

| Question | Options | Choice | Who |
|---|---|---|---|
| Transfer marks | do not store; `transfer` rows; client option | do not store, document the lookup | subagent |
| Dream World, Pokéwalker, alpha | new learn methods; the same, off by default; separate fields | new learn methods | subagent |
| Dream World names only a generation | rows on both Gen 5 groups; list keyed by generation | both groups | subagent |
| Pokéwalker slot detail | learn rows, slots in a later ticket; slots only | learn rows, slots later | subagent |
| 95 unmapped alpha rows | map appearances and fail on a new unmapped row; ship 513 and list the rest | map and fail | subagent |
| Pre-DLC states | stay out; separate folder | stay out | subagent |
| Legality promise | each row only; also complete | each row only | subagent |

No question was marked as needing the owner.

The agent added these while writing the answer: the display names, no carrying of the rows to evolved formes, leaving `schemaVersion` as it is, adding the rows after the battle-only comparison, sending a real alpha difference to the owner, and the wording of the promise.

## Closest calls

- **Pokéwalker rows.** Once slots ship, the rows can be worked out from them, which is the reason transfer marks stay out. They ship because an ordinary lookup would otherwise miss Pikachu with Fly. Nothing holds the slots today.
- **Dream World on both groups.** Event distributions stay outside the learnset because `@pkmn` gives them only a generation. A Dream World row differs: it is one move on one forme, not a set with a level and other details. ADR 0002 already spreads generation values over the groups.

## Measurements

Made on 2026-12-27 with `@pkmn/dex` 0.11.2 against a full build of pkdex 0.1.11. They compare each mark with the move IDs in the forme's own shipped learnsets.

| Mark | Pairs | In the forme's older learnset | Not there | In the older learnset, but unmarked |
|---|---|---|---|---|
| `7V` against the Gen 1 and 2 groups, Japanese ones included | 10,517 | 10,516 | 1 | 105 |
| `8V` against Let's Go | 4,632 | 4,629 | 3 | 26, all on Mega Pinsir, a battle-only forme |

- All 251 formes with a `7V` mark have a learnset in both Gen 7 groups. 43 of the 173 with an `8V` mark have none in `sword-shield`.
- All 232 formes with a `5D` mark own a learnset in both Gen 5 groups. 632 of the 702 moves are in at least one of the two by another method, 16 are on an earlier stage only, and 54 are on neither. By group, `black-2-white-2` has 632 and `black-white` has 493.

This goes further than [the findings](./003-learnset-sources.md), which said the `7V` moves appear in some group but not that they are the forme's own older learnset.

## Audit

Council approved in round 1: Claude (`claude-opus-5-6`) 8, Gemini (`gemini-4-neon`) 8. GPT was skipped because Copilot had 17 credits left.

No problem was blocking. All five minor problems were fixed and none declined: the Pokéwalker slot ticket had no name, the `LearnMethod` type and `schemaVersion` were missing from the build list, the Dream World repeats were counted over both groups together, and the promise left out Shadow Pokémon.

This ticket changes no code, so no tests were run.
