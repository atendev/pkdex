---
type: task
blocked_by: []
assets: [009-simulator-values-report.md]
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

- [x] Every field in both tables ships as history or plain fact as the table says.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Every field in the Moves and Types, species, items tables of ticket 010 ships, as history or as a plain fact as each table says. The docs, notices, ADR 0005 and the schema fingerprint are updated. 1818 tests, the type check and `docs:check` pass, and an offline real-source build succeeds. Choices and the two counts that differ from the spec are in the [decision report](../assets/009-simulator-values-report.md).

Excluded: CAP and special entries, and the competitive files, which have their own tickets. Berserk Gene is a missing item, not a missing field.
