---
type: task
blocked_by: [009-simulator-values, 013-move-battle-values]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T12:03:34Z
---

# Ship status conditions as data

## Question

`dex.statusConditions` grows to 14 statuses with their fields, plus `Move.cures`, `Forme.revertsOn` and the Arceus snow fields. Fill the Arceus and Z-A type `immuneTo` markers of ticket 009 where ticket 013 gives a value.

Implements: [Battle values and rules to add](../../restore-omitted-data/tickets/013-battle-values-rules.md). Read their Answers. Do not reopen them.

## Tests

- 14 statuses, each naming its version groups.
- A value that differs between sources follows pret, else is `no-source`.
- The build fails if `immuneTypes` disagrees with the types' `immuneTo`.

## Done when

- [ ] Each field in ticket 013's status row ships or is a marker.
- [ ] Tests above, type check and `bun run docs:check` pass
