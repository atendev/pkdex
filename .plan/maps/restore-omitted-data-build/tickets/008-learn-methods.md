---
type: task
blocked_by: []
assets: []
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

- [ ] `learnsets.get` and `moves.learners` return the new methods, and `docs/limitations.md` has ticket 011's points.
- [ ] Tests above, type check and `bun run docs:check` pass
