---
type: task
blocked_by: []
assets: [../assets/008-learn-methods-report.md]
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T10:55:33Z
---

# Add Dream World, Pokéwalker and Alpha learn methods

## Question

The three learn methods, their rows, the ADR 0005 lines and the breaking-change note in `CHANGELOG.md`.

Implements: [How extra learnset sources ship](../../restore-omitted-data/tickets/011-learnset-shape.md). Read their Answers. Do not reopen them.

## Tests

- Lunatone learns Moonlight from the Dream World.
- Pikachu learns Fly from the Pokéwalker.
- One alpha row per mapped forme (513); an unlisted unmapped row fails the build.
- An alpha move outside the forme's `legends-za` learnset fails the build.

## Done when

- [x] `learnsets.get` and `moves.learners` return the new methods, and `docs/limitations.md` has ticket 011's points.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

The `dream-world`, `pokewalker` and `alpha` learn methods ship, as ticket 011 decided. `learnsets.get` and `moves.learners` return them, with 702, 511 and 513 rows from the sources. `tables/za-alpha-rows.json` places the Legends: Z-A table rows that the forme map does not, or says why one has no forme. Battle Bond Greninja and Ash-Greninja have no alpha row, and `docs/limitations.md` says so. Decisions and audit: [decision report](../assets/008-learn-methods-report.md).

Excluded: everything ticket 011 excluded.
