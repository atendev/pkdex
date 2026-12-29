---
type: task
blocked_by: []
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T04:38:00Z
---

# Add simulator values to moves, types, species and items

## Question

The ordinary fields in ticket 010's Moves and Types, species, items tables.

Implements: [Which simulator values get fields](../../restore-omitted-data/tickets/010-simulator-fields.md). Read their Answers. Do not reopen them.

## Tests

- `thunder-wave` `typeImmunity` is `applies`; `thousand-arrows` is `{ignored: ['ground']}`.
- Baddy Bad's Reflect lasts 5 turns.
- A species with both `restricted-legendary` and `sub-legendary` fails the build.
- Type immunities in Arceus and Z-A groups are `no-source` until ticket 015.

## Done when

- [ ] Every field in both tables ships as history or plain fact as the table says.
- [ ] Tests above, type check and `bun run docs:check` pass
