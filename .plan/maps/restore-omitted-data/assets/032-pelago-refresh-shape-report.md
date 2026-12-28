# Decision report: how Poké Pelago and Pokémon Refresh data ship

Ticket: [032](../tickets/032-pelago-refresh-shape.md). Auto mode: a grilling subagent (`opus`) answered one round of nine questions in the owner's place on 2026-12-27 and marked none as needing the user.

## Decisions by the grilling stand-in

| Question | Options | Choice |
| --- | --- | --- |
| Isle Abeens visitors | encounters; a table in the Pelago file | encounters, with a new area for the first stage. **Added**: two decimals in the Pelago areas only, and a check that each stage adds up to 100 |
| Unreachable first stage | `unusedVisitors`; encounters; leave out | `unusedVisitors`, since an encounter claims the Pokémon can be met |
| Files | `side-features/` with four files; one file; fields on `Forme` | four files |
| Affection levels and benefits | `battle-rules.json`; side features | `battle-rules.json`. **Changed from the agent's proposal**: benefits keyed by points, because two start at 200, inside level 4 |
| Petting effects | games on the file; on rows | on rows, only where the page states them. **Changed from the agent's proposal** |
| Generation 8 messages | no `minLevel`; leave out | separate rows, with `minFriendship` if a source gives it |
| Mohn's lines | leave out; ship | leave out, following ticket 019 |
| Fourth Aphun path | a rule; written out | written out, **against the agent's recommendation**, if no rarity is invented |
| Refresh actions | as in the ticket | agreed; 0 for a stated "no change", closed set of conditions |
| Island constants | the agent's round had no question on them | one list of islands with phase rows and units in the field names |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| Is expanding the fourth path safe? | yes | only Hard Stone and Comet Shard are on two paths, and the page gives a rarity for both |
| `disabledIn` for the experience multiplier | the same list | the page says no affection benefit applies in those battles |
| Status cure at level 5 | applies | the page says "level 4 and higher" |
| High-five rows | 102 | "Cosplay Pikachu (and all forms)" is six formes |
| Home of the Malasada numbers | in `pokemon-refresh.json` | the page ties each gain to a condition |

## Checked for this ticket

The wikitext ticket 031 saved, read again: Poké Pelago (4678821), Pokémon Refresh (4475268), Petting (4672683), Affection (4556952), Mohn/Quotes (4487017). Counted by script: 300 visitor rows, each stage's total for each game, 140 effects and 22 "entire body" rows.

## Audit

Council APPROVE at round 1 of 5. claude (claude-opus-5-6) 8, gemini (gemini-4-neon) 8. gpt skipped: Copilot credits 17, at or below 20.

No blocking problems. Seven minor problems, all fixed, none declined: four replaced rows and not two (both seats), a closed set for `against` (both seats), overlapping conditions on the favored petting rows, the rule for 0 affection, the message row count, `minLevel` and `minFriendship` in the message shape, and the grooming chance missing from the gaps.
