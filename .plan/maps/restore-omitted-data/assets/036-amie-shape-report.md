# Decision report: how Pokémon-Amie data ships

Ticket: [036](../tickets/036-amie-shape.md). Auto mode: a grilling subagent (`opus`) answered one round of eleven questions in the owner's place on 2026-12-27 and marked none as needing the user.

## Decisions by the grilling stand-in

| Question | Options | Choice |
| --- | --- | --- |
| Files | one file; Décor apart | one file |
| Are Décor items `Item` records | no; yes | no, they are not bag items |
| Earning Décor | six set rows; set repeated on each item | six set rows |
| Stat events | puff rows only in `poke-puffs.json`; all 26 here | puff rows stay there; trade is a rule |
| Minigame rewards | puff IDs; level and flavor pairs | puff IDs, shared with `poke-puffs.json` |
| Deluxe Mint listed twice | as the page has it; correct to Mocha; missing marker | as the page has it, unless the build finds a second source |
| Minigame rules | named numbers; ratings only | named numbers |
| Visitors | with talk icons; without | with talk icons, no stay chances |
| Seasonal Supreme puff sources | not repeated; `source` on puff rows | not repeated, checked by the build |
| Fullness and enjoyment levels | widen `battle-rules.json`; docs only; repeat the numbers | docs only |
| Cues | ship; leave out | ship |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| Walking | two rows | only the enjoyment gain has a condition (below 70) |
| Second minigame event | two rows | it covers different difficulties in different games |
| 0 stars in a timed puzzle | no threshold | any slower time gets it |
| Unlimited Berry Picker | `berryCount` 5, no names | the page gives the number, not the Berries |
| Rule field names | as in the ticket | the round settled that they ship, not their names |

## Checked for this ticket

The wikitext ticket 033 saved, read again: Pokémon-Amie (4678237), Décor items (4691946), Berry Picker (4589095), Head It (4589094), Tile Puzzle (4589093), Poké Puff (4522035). Counted by script: 206 Décor rows with unique names, and for every type one wallpaper, four cushions and two objects. The Tile Puzzle score rules give 50,000 at puzzle 47, which fits the page's cap of 49,999.

## Audit

Council APPROVE at round 1 of 5. claude (claude-opus-5-6) 8, gemini (gemini-4-neon) 8. gpt skipped: Copilot credits 17, at or below 20.

No blocking problems. Four minor problems, all fixed, none declined: the Berry Picker wait returns to 3 seconds with three Pokémon on hard, the partner rule had no field name and missed ties, Head It's phases belong on each difficulty because unlimited has no fixed time, and Décor names and titles had no second-source check.
