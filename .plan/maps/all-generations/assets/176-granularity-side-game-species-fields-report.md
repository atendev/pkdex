# Decision report: name the table-sourced species fields in `granularity`

All decisions by the implementer unless noted.

| Question | Options | Choice and why |
|---|---|---|
| Which fields have the fault? | Catch rate and friendship only; every field a side game takes from its table | Every one. Species: catch rate, friendship, growth rate, hatch cycles, gender ratio, egg groups. Formes: types, base stats, abilities, effort yield, base experience, height, weight. |
| Which groups? | Side games only; every group with a PKHeX table | Side games, as the ticket says. Main games have the same gap and are surfaced as a ticket. |
| Where to note them? | In the resolver, next to the Z-A notes; in `buildFormeHistory` | The resolver. `granularity` is written before forme history is built. |
| Field a game does not ship from its table | Note it anyway; skip it | Skip. Abilities are not noted where the mechanic is `absent` (Let's Go). Effort yield is noted only where a row yields. |
| Colosseum, which has no table | Leave inferred; note Almar's three fields | Note base experience, catch rate and friendship. Almar's list is Colosseum's own source. |
| `SIDE_GAMES` | Import from the docs script; move it | Moved to `scripts/history/groups.ts`, so the build does not import a docs script. |
| Stale committed side-game table | Hand-edit; regenerate from a full build | Regenerated, as the ticket says. It also carries drift from earlier work (for example `move.duration`, `move.hpCut`, Arceus `presence.items`). |

## Evidence

Two builds from the same source cache, with and without the new notes, differ only in `version-groups.json` and `manifest.json`. `own` gains fields in Colosseum, XD, Let's Go, BDSP and Legends: Arceus and loses none. Z-A and Champions are unchanged.

The first full build used a copy of the main checkout's source cache and failed on shrink checks. Refreshing the PokeAPI group passed. `manifests/` was restored after the build.

1720 tests pass. Type check and `docs:check` are clean. One client test failed while a locally built `data/` was present (a sprite URL missing from data built on the old sprite cache), and it skips without `data/`.

## Audit

Council approved in round 1 (two seats, auto mode): claude 8, gemini 8, gpt skipped (Copilot credits 17, not over 20). Declined, all minor:

- The regenerated table carries earlier drift: the ticket asks for a full-build regeneration.
- `loadAlmars` gets an empty context: the `formes-history` step makes the same call, and only `colosseumSpecies` is read here.
- Colosseum's Almar notes skip the roster placement check: no effect on current data.
- No test for a yielding effort row or the `not-in-sources` ability state: the two-build comparison covers both on real data.
