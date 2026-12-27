# 191: evidence on what Self-Destruct and Explosion cost their user in Z-A

Read 2026-12-23. Game table: za-textport at the pin (`0eb14d75`). Bulbapedia read as wikitext through its API.

| Source | What it says | Why it does not fill the field |
|---|---|---|
| za-textport `Raw/personal_waza_param_array.json` (Z-A's own table) | Both moves: `DamageRecoverRatio` 0, `ValueEffectRatio` 0. No column is set only for these two moves, their own ids aside. | No cost is recorded. The zeros do not show there is none. |
| za-textport `Raw/waza_array.json` (legacy table) | `EffectSequence` is 7 on exactly two of 902 rows: Self-Destruct and Explosion. [Ticket 190](./190-za-value-effect-ratio.md) did not mention it. | ADR 0004 rejects this table's `accuracy` and `pp` as an earlier game's. Its power differs from the one in Z-A's own table for 33 of the 340 usable moves (`CanUseMove` true), and it differs on Volt Tackle's recoil (33% against 25%). No source read here states what 7 means. |
| Bulbapedia, [Self-Destruct](https://bulbapedia.bulbagarden.net/wiki/Self-Destruct_(move)) and [Explosion](https://bulbapedia.bulbagarden.net/wiki/Explosion_(move)) | The Z-A blocks hold power, cooldown and charge time. Neither page has a Z-A description. | The general "causes the user to faint" is not about Z-A: the same Self-Destruct page gives a cost of 80% of maximum HP for Legends: Arceus. |
| Bulbapedia, [Pokémon battle (Legends: Z-A)](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_battle_(Legends:_Z-A)), Z-A Battle Club | A Pokémon can be "knocked out from self-inflicted damage (e.g. via Explosion or Life Orb)". | It gives no amount and does not name Self-Destruct. Life Orb is in the same sentence, so it does not mean the whole HP. |
| Serebii, [Z-A attack list](https://www.serebii.net/legendsz-a/attacks.shtml) (as quoted in [190-za-move-pages](./190-za-move-pages.md)) | "The user faints after using this move", for both. | The one direct statement. The page is not among those ADR 0005 approves, and the user approves each new source. |

Only Serebii's list says 1/1 for Z-A. The legacy table's 7 marks the two moves out with no stated meaning, and Bulbapedia shows only that Explosion can knock its user out. No approved source gives either move's full cost in Z-A.

## If the user wants the value

These four entries in `tables/manual-fill.json` fill it. They were run through `applyManualFill` on a small hand-made data set: no finding, and all four markers were replaced. The overlay then leaves the field out, because history stores only what differs from the top level (`applyManualFill` in `scripts/pipeline/manualFill.ts`). That does not break ticket 184's rule that the main-game value must not show through: the rule covers a value with no Z-A evidence, and here the entry is that evidence, and the build adds `hpCut` to the group's `granularity`. A real build with the entries was not run.

```json
{ "key": "move:self-destruct:hpCut:legends-za", "value": [{ "target": "user", "fraction": [1, 1], "of": "current" }], "source": "<where you read or saw it>", "added": "<date>" }
```

The other three keys are `move:self-destruct:hpCut:mega-dimension`, `move:explosion:hpCut:legends-za` and `move:explosion:hpCut:mega-dimension`, with the same value. Using each move once in the game is enough evidence. Approving Serebii's Z-A attack list as a source would also settle it, with a new page reader to build.
