# Decision report: restaurant, café and stall food

Ticket: [035](../tickets/035-meals-stalls-data.md). Findings: [035-meals-stalls-data.md](./035-meals-stalls-data.md).

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Can piece limits come from `iapetos163/sv-sandwich-builder` (MIT)? | use it; leave a gap | Gap. Its README says the data comes from a repo with no licence | agent (auto mode). The owner can overrule by approving either repo |
| Do the Z-A restaurants count as Z-A food? | list them; leave out | Listed: courses, fees and rewards | agent, after audit |
| Study other places that serve food (Battle Café, Battle Buffet, Mauville Food Court)? | here; new ticket | New ticket | agent |

## Audit

Round 1. claude `claude-opus-5-6[1m]` 8, APPROVE. gemini `gemini-4-neon` 8, APPROVE. gpt skipped: Copilot credits 17. No blocking problems.

| Minor problem | Seats | Result |
| --- | --- | --- |
| 13 café locations; there are 15 | claude, gemini | fixed |
| Z-A restaurants described wrongly and not sized | claude | fixed |
| Malasada shape lacks the Mythic schedule and fullness limit | claude | fixed |
| Drink size includes other languages | gemini | declined: disclosed, and it only overstates a 0.8 kB figure |
| Z-A friendship amount: other sources not named | gemini | fixed: Serebii checked, no amount |
| Juice effect column is wiki prose | gemini | fixed |
| Daily bonus games guessed | gemini | fixed |

None declined beyond the drink size.
