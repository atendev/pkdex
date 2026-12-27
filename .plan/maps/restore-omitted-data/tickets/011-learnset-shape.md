---
type: grilling
blocked_by: [003-learnset-sources]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T21:53:02Z
assets: [../assets/011-learnset-shape-report.md]
---

# How extra learnset sources ship

## Question

How are transfer and older-game rows marked, and what does pkdex now promise about move legality?

## Done when

- [x] Row shape chosen
- [x] Legality promise stated

## Answer

Decided in auto mode on 2026-12-27: a grilling subagent answered in the owner's place. The build changes the package; this ticket only settles it. Options, measurements and reasons are in the [decision report](../assets/011-learnset-shape-report.md). New terms are in `CONTEXT.md`.

### Row shape

Three learn methods join the closed list. Their rows are ordinary learn records with no level or order, so on disk each is a bare move ID under its method. `learnsets.get` returns them without an option, `method` filters them, and `moves.learners` lists them (decided in auto mode).

| Method | Name | Version groups | Rows | Source |
| --- | --- | --- | --- | --- |
| `dream-world` | Dream World | `black-white` and `black-2-white-2`, wherever the forme has a learnset | 702 forme and move pairs in each group | `@pkmn/dex`, code `5D` |
| `pokewalker` | Pokéwalker | `heartgold-soulsilver` | 511 pairs | PKHeX `encounter_walker4.pkl` |
| `alpha` | Alpha | `legends-za` | 513, one per mapped forme | PKHeX `personal_za`, field `AlphaMove` |

Example: `{ move: 'fly', method: 'pokewalker' }` on Pikachu in `heartgold-soulsilver`.

- All three are moves a Pokémon arrives with when it is obtained that way. It cannot be taught them by that method later.
- Most rows repeat a move the forme already has by another method in the same group. For `dream-world` that is 493 of 702 in `black-white` and 632 of 702 in `black-2-white-2`. For `pokewalker` it is 505 of 511, and for `alpha` all 513. A caller who wants distinct moves removes the repeats.
- `dream-world` is known for the generation only. The rows go on both Gen 5 groups, as [ADR 0002](../../../../docs/adr/0002-history-keyed-by-version-group.md) does with other generation values. The docs say the source does not confirm either game by itself.
- A row sits on the forme the source names. An evolved forme does not get its earlier stage's rows, and `includePrevoEggMoves` does not carry them, because it covers breeding only.
- A forme that borrows its learnset gets these rows in its borrowed copy. The build adds the rows after it compares a battle-only forme's PokeAPI rows with the formes it reverts to, so the new rows cannot cause a mismatch there.
- `mega-dimension` reads the `legends-za` rows, as for every other method.

### Alpha build rules

- 95 present rows of `personal_za` have no forme in today's map. The build maps a row that is only an appearance, such as a Vivillon pattern, to its forme.
- Any row that still has no forme needs an entry with a reason in a checked-in list. A new unlisted row fails the build.
- The build fails when an appearance's alpha move differs from its forme's, when a borrowing forme's own table row differs from its borrowed copy, or when an alpha move is not in the forme's `legends-za` learnset by another method. A real difference goes to the owner instead of being dropped.

### Pokéwalker slots

The rows lose which four moves, level and gender belong together. That slot is an encounter, so it goes to a new ticket, "Pokéwalker slots as encounters". When slots ship, the build makes the slots and the learn rows from the same read, and a test checks that they agree. Until then `docs/limitations.md` says the grouping is missing.

### Transfer marks do not ship

`@pkmn`'s `7V` and `8V` marks repeat what ships, which the map says is not a gap. Of 10,517 `7V` pairs, 10,516 are in the same forme's own Gen 1 or 2 learnset. Of 4,632 `8V` pairs, 4,629 are in its Let's Go learnset. There is no `transfer` method and no `includeTransfers` option.

The learnset docs explain the lookup: where a forme has a learnset in `sun-moon` or `ultra-sun-ultra-moon`, also read its own learnsets in the Gen 1 and 2 groups. Where it has one in `sword-shield`, also read its Let's Go learnset. Skip borrowed learnsets and battle-only formes. The result is close to `@pkmn`'s marks and does not prove that a move can be transferred. The docs name the differences:

- Marked, but not in the shipped older learnset: Dratini with Extreme Speed (`7V`), Chansey with Celebrate, starter Pikachu with Pika Papow and starter Eevee with Veevee Volley (`8V`).
- In the shipped older learnset, but not marked (`7V`): 105 pairs. 94 are Flamethrower, Ice Beam or Thunderbolt. The others are Charm on Bulbasaur, Oddish and Snorlax, Aurora Beam, Barrier and Supersonic on Staryu, Surf on Pikachu, Horn Attack on Piloswine, Conversion 2 on Porygon, Tackle on Porygon2 and Lovely Kiss on Smoochum.
- 43 of the 173 formes with an `8V` mark have no learnset in `sword-shield`, so for them the mark describes no game pkdex ships.

### Pre-DLC states do not ship

[ADR 0002](../../../../docs/adr/0002-history-keyed-by-version-group.md) stands: a patched game has one value, its final patch. `docs/limitations.md` says that `gen9predlc`, `gen9dlc1` and `gen8dlc1` exist in `@pkmn/mods` and were declined, because they are simulator reconstructions and no source says which game patch each one matches.

### What pkdex promises about legality

The README's learnset section and `docs/limitations.md` say this:

> Each learn record states one way that a source says a forme gets one move in a version group. pkdex does not judge whether a Pokémon is legal. It does not promise that:
>
> - a move with no record is impossible, because sources have gaps
> - two moves can be had together, such as two egg moves
> - a move survives a transfer to a later game
> - a record was checked in each game of its group, because some sources name only a generation
>
> Moves that come together are recorded only on event distributions and on the Shadow Pokémon of Colosseum and XD. To check a whole team, use `TeamValidator` in `@pkmn/sim`.

The sentence on moves that come together changes when a later ticket ships other sets of moves, such as Pokéwalker slots.

### Build must also change

- `LEARN_METHODS` and `LEARN_METHOD_NAMES` in `scripts/schema/learnset.ts`, the public `LearnMethod` type in `src/records.ts`, `learn-methods.json`, the move-learners index, and the schema docs. The TSDoc on `method` names the source of each method that is not PokeAPI's.
- [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md): name alpha moves from `personal_za` and moves from `encounter_walker4.pkl` as taken. Both are numbers and IDs from files it already allows.
- `docs/limitations.md`: the points above, and that no alpha move was found for Legends: Arceus. That means not found, not that none exists.
- `CHANGELOG.md`: `LearnMethod` gains three values, so a TypeScript `switch` that covers every method stops compiling, and an unfiltered lookup returns more rows. It goes under "Breaking (API)", which is a minor version in 0.x. `schemaVersion` stays, because no path, file shape or field meaning changes.
- Tests: Lunatone with Moonlight from the Dream World (no other Gen 5 route), Pikachu with Fly from the Pokéwalker, and one alpha row.

### Excluded

`transfer` rows, a client option for transfers, rows hidden behind an option, separate fields such as `alphaMove`, a list keyed by generation, shipping pre-DLC states in their own folder, and a promise that the learnsets are complete.
