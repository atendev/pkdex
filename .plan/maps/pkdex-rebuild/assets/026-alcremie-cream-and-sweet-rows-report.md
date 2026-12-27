# Alcremie cream and sweet rows: decision report

Ticket: [Alcremie cream and sweet rows](../tickets/026-alcremie-cream-and-sweet-rows.md). Auto mode, run as a child of wayfinder-master. Facts and grilling log: [026-alcremie-cream-and-sweet-rows-grilling.md](./026-alcremie-cream-and-sweet-rows-grilling.md).

The main thread wrote each question and its recommendation. A Sonnet grilling subagent decided each one. The audit ran in single mode with one Haiku seat.

| # | Question | Options | Choice | Decided by | Audit |
|---|---|---|---|---|---|
| 1 | How are the cream and sweet axes encoded? | nine cream appearances; 63 compound appearances; a nested sweet level; creams plus dropping 54 rows | Nine cream appearances. The sweet is not part of identity. | Grilling subagent | APPROVE |
| 2 | What shape does the `spin` condition take? | numeric bounds; named buckets; the RPN string | `{direction?, minSeconds?, belowSeconds?}` | Grilling subagent | APPROVE |
| 3 | Which conditions may event `spin` carry? | `spin`, `heldItem`, `timeOfDay` only; any | Only those three | Grilling subagent | APPROVE |
| 4 | Which crosswalk kind maps seven rows to one pair? | a `merge` that targets a pair; a multi-row `appearance`; 63 single-row entries | A `merge` whose target may be a pair, with the Strawberry Sweet row as primary | Grilling subagent | APPROVE |
| 5 | Where is the exclusion of the 54 sweet looks' sprites recorded? | section 9.2 and the limitations page; the sprite-gap list | Section 9.2 and the limitations page. They are not gaps. | Grilling subagent | APPROVE |
| 6 | Does `spin` require a `heldItem`? | required; optional | Exactly one is required | Grilling subagent (it raised the question) | APPROVE |
| 7 | How is "sweet equals held item" guarded? | a fail-only name check on raw rows; annotated merge rows; distinct held items only | A fail-only check on raw rows | Grilling subagent | APPROVE |
| 8 | Does the vocabulary change? | one sentence in Appearance; a "Sweet" term; nothing | One sentence in Appearance | Grilling subagent | APPROVE |
| 9 | What does `bySource` return for a non-primary name? | `[]`; a new `pokeapiMerged` field | `[]`, as with Z-move merges | Grilling subagent | APPROVE |
| 10 | Which row is the default appearance? | follows from 1 and 4 | `alcremie-vanilla-cream-strawberry-sweet` for `vanilla-cream` | Main thread | APPROVE |
| 11 | What do Milcery's edges look like? | follows from 1 and 4 | Nine Evolutions with seven methods each, all `sword-shield` and `current` | Grilling subagent (it raised the question) | APPROVE |

## Audit

- Round 1: APPROVE, score 8. Gemini and GPT seats `-` (single mode).
- Rebutted: the facts' date of 2026-12-02 is correct. The ticket was claimed at 2026-12-02T04:28Z, and the facts were pulled after that.
- Declined, minor: "the Showdown and animated keys exist only on the default row, and the spec doesn't say whether the creams lack them". Section 9.4 already covers this: a missing (set, variant) is absent, and a sprite gap is a subject with no sprite at all.

## What changed

- `spec.md` sections 5.3, 5.5, 6.3, 8.2, 8.3, 9.2, 14.3 and 15.4. Section 18 gains a row for this ticket, and section 19 gains three supersession rows and C3.
- Supersession notes on [Canonical ID scheme](../tickets/006-id-scheme.md) (merge), [Evolution model](../tickets/008-evolution-model.md) (spin fields) and [Default appearance identity](../tickets/023-default-appearance-identity.md) (Source IDs and Evolutions, Alcremie only).
- CONTEXT.md's Appearance entry.

Skipped gates: the commit question to the user (the master's brief says to commit every time) and CI (the brief skips it). No follow-up ticket surfaced.
