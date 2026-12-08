# Decision report: unread item presence rows in three mods

## Decisions

| Question | Options | Choice | Who |
|---|---|---|---|
| Does a source support the rows? | `@pkmn/mods` is enough; or require a second source | The pinned mod is the source. pret and PokeAPI are checks | main thread, from tickets 004 and 005 |
| Should presence read them? | read; leave unread; read and excuse disputed items | Read them | main thread |
| 14 FireRed-LeafGreen berries are obtainable by link play or Wonder News | keep `@pkmn`'s mark; remove it by exception | Keep it. The mark means "`@pkmn` labels it Unobtainable", not "no route exists" | main thread |
| Black-White has no primary check | hold the change; ship `@pkmn` | Ship all ten marked. Serebii's grid "Yes" for Custap Berry and Soul Dew does not show an in-game route | main thread |
| Implement here? | in this ticket; a task ticket | A task ticket | main thread |

## Research claims overturned

Two research subagents (haiku) reported mod rows as wrong. Both reports failed a check of the decompilations, and their draft files were not committed.

- "All six Ruby-Sapphire berries are obtainable by theft in the Battle Tower." The party is reloaded after the battle, so the berry is lost.
- "Trainer Tower gives five of the FireRed-LeafGreen items." The prize is read from the first floor only, and no built-in first floor holds any of the five.

## Gates

No commit question and no CI run, as the master's brief says. The runner's research step (haiku subagents) was used. No grilling.

## Audit
