# A game datamine fills the values of its own game and loses to no mod

pkdex reads one datamine, projectpokemon/za-textport, for Legends: Z-A and Mega Dimension. It is a dump of the game's own tables, so for the numbers it holds it is the game's value. It is read after `@pkmn` and the pinned mods, and it does not replace them silently.

Where the datamine and another source both give a value, the build compares them. A disagreement is an error unless `exceptions/history-conflicts.json` records the winner, as for any other pair of sources. Where only the datamine has a value, it fills the field. Where it has none, the field stays a `no-source` marker (see [ADR 0003](./0003-missing-values-are-markers.md)).

Only numbers and ids are read. The extract in the cache and the fixtures holds no name or text, and the dump's text folders are never fetched. Names are used only as join keys, through the committed forme map `tables/za-textport-formes.json`.

The mechanics table marks the cells the datamine proves (abilities, hidden abilities and effort yields in both groups) as `present` with `source: "za-textport"`. A proof in `scripts/checks/mechanics.ts` fails the build if the dump stops showing the mechanic.

## Considered options

- Read the dump's English text files for names and flavour. Rejected: it is game text, which pkdex does not ship (spec 6).
- Fill `accuracy` and `pp` from the dump's legacy move table. Rejected: that table is an earlier game's, so its values are not Z-A's own.
- Copy the ability slots of the new Z-A Megas. Rejected: their rows repeat the base species' slots, so the values are not the Mega's own.

## Consequences

- The Z-A groups have a value for abilities, effort yields, egg groups, base stats and most move numbers, and the build report's `no-source` count falls by 6,469.
- The pin and the licence hash must be moved by hand, with the steps in `docs/maintaining.md`.
- The dump is community-maintained. A wrong row is found only by a comparison with another source.

## Update 2026-12-27: stored mechanics, base experience and variant power

Decided in [ticket 013](../../.plan/maps/restore-omitted-data/tickets/013-battle-values-rules.md), not built yet.

- A dump shows what the game stores, not what the game uses. Bulbapedia says abilities do nothing in Z-A, Let's Go and Legends: Arceus, though the tables of all three hold ability numbers. The mechanics table gets the state `stored` for this: values ship, and the docs say they have no effect in play. Marking the mechanic `absent` was rejected, because it would drop values the game holds. Leaving it `present` was rejected, because it tells a reader the ability works.
- The dump has no final base experience. PKHeX's `personal_za` supplies it, and the dump's base stats, evolution stage and addend must give the same number.
- A Plus Move's power is the dump's number. Bulbapedia prints that number times 1.2, the Plus Move bonus. Seven Rogue Mega variants have a dump row and no Bulbapedia row, so they rest on the dump alone.
- A duration of 0 in the dump means none. Bulbapedia gives a duration for three such moves, and its number ships for them.
