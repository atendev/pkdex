---
type: task
blocked_by: []
assets: [003-descriptions-report.md]
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-28T09:18:00Z
---

# Ship game descriptions for moves, abilities and items

## Question

`flavorText` on moves, Shadow moves, abilities and items, PokeAPI first and Bulbapedia for gaps. Return the Master Ball text. Make DLC views fall back to the base game, species included. Update `CONTEXT.md`, `NOTICE`, the README and the redaction docs.

Implements: [How descriptions ship](../../restore-omitted-data/tickets/008-description-records.md). Read their Answers. Do not reopen them.

## Tests

- Identical text appears once with all its version groups; a group is in at most one row.
- A DLC view with no text of its own gives the base game's text.
- The Master Ball has `effect` again, and a made-up redaction entry removes the field it names; a stale entry fails.
- No placeholder, `[VAR]` or "can't be used" text ships.

## Done when

- [x] Every record a source has text for carries it, and `docs/limitations.md` counts the rest per version group.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Built as decided in [How descriptions ship](../../restore-omitted-data/tickets/008-description-records.md). Moves, Shadow moves, abilities and items carry `flavorText`, the Master Ball has its effect text again, and a DLC view with no text reads its base game's, species included. `docs/limitations.md` counts the gaps per version group, from `tables/flavor-text-gaps.json`. Decisions, audit and open points: [decision report](../assets/003-descriptions-report.md).

One exception to the first "Done when" line: a few Bulbapedia pages have markup the parser cannot read, so those records are listed as gaps.
