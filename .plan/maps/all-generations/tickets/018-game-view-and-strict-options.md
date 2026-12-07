---
type: task
blocked_by: [013-assemble-the-spec, 020-view-missing-fields, 021-unknown-type-presence, 031-per-game-evolutions, 032-held-item-coverage, 033-view-indexes, 039-mark-todays-holes]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build the game view and strict options

## Question

Build the scoped view `await dex.at(group)` and `await dex.at({ game })`, make the plain dex reject unknown options, and remove its per-group selectors, as [Prototype asking the client about a game](./011-client-api-for-games.md) decided and as the spec states it. Per [Settle which fields a view may be missing](./020-view-missing-fields.md), a view returns missing markers in place with no `unsourced` list, types them `T | Missing`, gives `heldItems` a marker where coverage is `absent` or `not-in-sources`, and matches a marker only with `{ not }` in a filter. Type presence ends at `lastGeneration` ([Settle presence of the ??? type](./021-unknown-type-presence.md)). Read [spec.md](../spec.md) section 3.1, 6 and 11.

Overlay-only move markers must also be typed `T | Missing` in views, per [Build move history](./027-move-history.md).

## Handoff

Branch `t3/game-view-strict-options-auto`, code at `b454f88`. No audit round yet (0 of 5).

Done: `strictOptions`/`CALLS` in `src/options.ts`; `dex.at` in `src/view.ts` (versionGroup block, `moves.learners`, `learnsets`, `encounters`, `machines`); selectors removed; `src/machines.ts`; behavior tests (69 pass), README partly. `versionGroup.games` = the view's games (`[game]` for a game view); keep and report it.

Left, in order:
1. View `get`/`list` for species, formes, moves, items, abilities, types, natures, plus the other namespaces: overlay (`applyOverlay`), presence from `presence/{vg}.json` and `presenceCoverage` (`presenceIn`), `future`/`absent` stubs `{id,name,presence}`, type rule with `lastGeneration`, Shadow type follows Shadow moves; lists filter snapshot row plus `indexes/version-groups/{vg}.json`, reject `availability`.
2. Evolution `status`/`recorded` (`evolutionAt`), `heldItems` markers, `items.heldBy` on dex and view (`indexes/item-holders.json`). Add `CALLS` entries.
3. View types `AsOf<Rec>`, `T | Missing` incl. overlay-only move markers; extend `consumer.ts`.
4. Add view tests to `tests/client`, README/docs, `scripts/smoke-pack.ts` check, `api/` report, then full `bun test --timeout 30000 tests` (last tsc run predates the `consumer.ts`/`real.test.ts` fixes), typecheck, `release fingerprint --check`, `docs:check`.

Read first: `src/view.ts`, `src/options.ts`, spec.md section 11 (lines 258-275) and 6, `src/entities.ts`, `scripts/build/indexes.ts` lines 40-140, `.plan/maps/all-generations/assets/011-client-api-prototype-types.ts`.
