# Decision report: how Battle Café, Battle Buffet and Food Court rewards ship

Ticket: [039](../tickets/039-cafe-buffet-rewards-shape.md). Auto mode: a grilling subagent (`opus`) answered one round of ten questions in the owner's place on 2026-12-28 and marked none as needing the user.

## Decisions by the grilling stand-in

| Question | Options | Choice |
| --- | --- | --- |
| Files | three in `data/eateries/`; one shared file; `data/side-features/` | three in `data/eateries/` |
| "Eatery" and "Dish" | widen both; keep and explain exceptions | widen both, in narrower words than proposed |
| Café items | one list with towns on four rows; a full list per town | one list |
| Unknown odds | a marker beside each random choice; only in the docs | a marker, never "equal" |
| Buffet rules | everything; only covers and tiers | everything, as plain values |
| Buffet game text | ship after a check; leave out | ship after a check |
| Unproven dish names | ship the page's spelling; IDs only; a marker with the spelling in its note | the marker (the agent had recommended the spelling) |
| Food Court | courses or meals; what the second reward needs | `meals`, and both rewards' conditions are stated |
| Trainers | ticket 019's records with a `facility`; teams here | ticket 019, with a note added there |
| Serebii's Café differences | conflicts file; docs only | the two Exp. Candy rows in the conflicts file, the shorter lists in the docs |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| Field names and nesting | as in the ticket | the round settled what ships |
| Ramen Bowl's extra visit | in the docs, no field | it is a one-time quirk of the unlock |
| Rain Badge condition | `{badge: "rain"}`, not the `{badges: 8}` agreed in the round | the page names the badge and gives no count; raised in the audit |
| Size | 1.5 kB, an estimate | nothing was built or measured |

## Checked for this ticket

The three Bulbapedia pages were read again through the API on 2026-12-28, at the same revisions as ticket 038 (4664546, 4680296, 4671769). Every number and item in the answer was compared with them. The version group, town, Shopping District and Exp. Candy IDs are in `manifests/ids.json`.

## Audit

Council: APPROVE in round 2 of 5. The `gpt` seat was skipped in both rounds because Copilot credits were too low (17, at or below 20).

| Round | claude (`claude-opus-5-6`) | gemini (`gemini-4-neon`) |
| --- | --- | --- |
| 1 | 8, APPROVE | 7, DISAPPROVE |
| 2 | 9, APPROVE | 9, APPROVE |

- Round 1, blocking, fixed and re-checked: the Magnemite Croquette's condition counted badges where the page names the Rain Badge.
- Round 1, minor, all fixed: the Buffet's random trainer per dish had no field, text that can be left out was not marked optional, the Buffet table lacked `versionGroups` and `location`, and new condition keys were not told apart from ticket 019's.
- Declined: none.
