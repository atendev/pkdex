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


## Handoff

Branch `t3/dream-world-pokewalker-alpha-learn-methods`, in the `wip:` commit that adds this note.

Done: code (`scripts/build/extraLearnsets.ts`, `tables/za-alpha-rows.json`, `learnsets.ts`, PKHeX walker and alpha reads), tests, pkhex fixture, docs (README, limitations, CHANGELOG, ADR 0005, NOTICE, LICENSE-DATA, learnset schema page). Type check and the three touched test files pass.

Left, in order:
1. `bun run build --out .cache/base > .cache/base.log` (the worktree's `.cache/sources` is part filled; Bulbapedia fetches are slow). Check no `learnset-*` errors, counts 702 / 511 / 513 (raichu-mega-y borrows Raichu's alpha row, so files may show one more), greninja-bond and meowstic megas in `legends-za`, and `moves.learners` returns the methods. Then `git checkout -- manifests` only if it rewrote more than this ticket's PKHeX line.
2. `bun run compile && bun run docs:check` (needs `dist/` and `data/`), and `bun test tests` (6 min; baseline was 1826 pass, 0 fail). Fixture build may fail the `repeats` check because `trimLearnsets` keeps every n-th move.
3. Deslop, council-audit, decision report, resolve the ticket, push.

Decisions (mine, auto mode): `ownRows` entry gives Meowstic female Mega its own `personal_za` row 678:3; Battle Bond Greninja and species 1011-1016 are listed unmapped; an alpha-row 0 (Raichu Mega Y) is no statement; method TSDoc uses `@source pkmn > pokeapi`.

No council round run yet. Read first: `extraLearnsets.ts`, the diff of `scripts/build/learnsets.ts`.
