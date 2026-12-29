# Decision report: Add simulator values to moves, types, species and items

## Decisions

All were decided in auto mode.

| Question | Options | Choice |
| --- | --- | --- |
| Where are `ignoreImmunity` and `noPPBoosts` read? | The `Move` object; the raw `data.Moves` entry | Raw entry with the mod entry over it, because the object fills defaults. A mod's `condition` is merged into the base one |
| Where do effect turns come from? | `@pkmn/dex`; `@pkmn/sim` | Weather and field effects read `@pkmn/sim`'s conditions. A move's own length reads its entry, then `@pkmn/sim` where the entry states none |
| Lengths that are not effect lengths | Ship; leave out | Beat Up and Toxic condition durations in old mods are bookkeeping, and Generation 2 Bide is random. All left out |
| A secondary's volatile (Syrup Bomb) | `effectTurns`; `turns` on the ailment | On the ailment |
| New move fields in Legends: Arceus and Z-A | `no-source` on every move; only where the move has a value | Only where it has a value |
| Type `immuneTo` in those groups | Leave out; `no-source` | `no-source` on every type |
| `immuneTo` in other groups | Every group; only where it differs | Only where it differs. An empty older list is `none-in-this-game`. Generation 1 drops `sandstorm` |
| `weather` also reaches XD's settled values for Shadow moves | Filter; leave | Left as is |

## Counts that differ from the spec's tables

On an offline real-source build: `weather` is 7 (the spec's 6 plus Shadow Sky), and `fieldEffect.turns` is 29 (the spec's 24 plus borrowed effects such as Baddy Bad).

## Audit

Council, 2 rounds, APPROVE. Seats: Claude Opus and Gemini. GPT was skipped: 17 Copilot credits left.

- Round 1, both seats, blocking: older generations lost the length of a move's own effect, because `@pkmn/dex` drops it. Fixed, with tests.
- Round 1, Claude, minor: move tests used Generation 9 only. Fixed.
- Round 2: both approve (9 and 10), no problems.

No problem was declined.
