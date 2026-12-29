---
type: task
blocked_by: [003-descriptions, 009-simulator-values]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T10:55:33Z
---

# Add the missing move battle values

## Question

Ticket 013's move table: Z-A effects, durations, hit counts and HP costs, the Arceus moves, the Generation 1 fixes, and old `effect` text as history. Read the five Z-A accuracy boxes first.

Implements: [Battle values and rules to add](../../restore-omitted-data/tickets/013-battle-values-rules.md). Read their Answers. Do not reopen them.

## Tests

- Power-Up Punch lasts 4.5 seconds in Z-A and the conflict is recorded.
- Tri Attack in Arceus has `ailments[].oneOf`.
- Blizzard freezes at 30 in Japanese Generation 1.
- A known effect with an unknown chance ships `chance` as `no-source`.

## Done when

- [ ] Each row of the move table ships or is listed in `docs/limitations.md`.
- [ ] Tests above, type check and `bun run docs:check` pass
