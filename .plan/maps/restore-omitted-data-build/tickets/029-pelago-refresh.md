---
type: task
blocked_by: [016-stat-battle-rules, 018-wild-places, 026-cooking]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T08:31:00Z
---

# Ship Poké Pelago and Pokémon Refresh data

## Question

Four files in `data/side-features/`, `dex.pelago` and `dex.refresh`, the Isle Abeens encounter rows, affection in `battle-rules.json`.

Implements: [How Poké Pelago and Refresh data ship](../../restore-omitted-data/tickets/032-pelago-refresh-shape.md). Read their Answers. Do not reopen them.

## Tests

- 300 encounter rows with exact rates.
- Mohn's lines do not ship.
- Messages that fail the second source are left out and listed.

## Done when

- [ ] Ticket 032's files and rows ship.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Child of wayfinder-master, auto mode. Branch `t3/ship-pelago-refresh-auto-mode`; SHA is the `wip:` commit that adds this note. Stopped on a context notice at about 250k.

**Done:** extractors (`scripts/history/bulbapediaPelago.ts`), Serebii check adapter, `scripts/build/sideFeatures.ts`, schema, step, layout, encounter rows, `affection` in battle rules, records types, client (`dex.pelago`, `dex.refresh`), options. Extractors gave 52 visitor rows, 140 effects (22 whole body), 97 high fives. Type check: one error left (`tests/schema/schema.test.ts` needs a `sideFeatures` sample). Nothing has been built or tested.

**Left, in order:**
1. Schema test sample; new tests (ticket's three, client loading).
2. Fixtures: add `pelago`, `petting`, `affection-lines` to `tests/fixtures/pipeline/bulbapedia.json.gz`, new `pelagoChecks.json.gz`; run `bun test tests`, then `bun run golden --write --fixtures` or a build.
3. `manifests/` entries and schema fingerprint, `docs:schema` page for side-features, `api-report`, CHANGELOG, NOTICE, LICENSE-DATA, `docs/limitations.md` (ticket 032's gaps), ADR 0005, CONTRIBUTING "Adding a field".
4. deslop, council audit (round 1), report `assets/029-pelago-refresh-report.md`, resolve, push, PR against `wayfinder/restore-omitted-data-build-master`.

**Decisions**
- Hand-written constants, extracted big tables (as cooking did).
- No allowed second source quotes the affection lines, so all are left out and listed; only Isle Avue lines and path texts pass. Say so in the report and Decisions line.
- Gen 8 `minFriendship`: endure 180 (BDSP), critical hit 255 (Friendship page).
- `friendship` row `affection-level-thresholds` removed; `affection` is its only home.
- `dex.refresh.get(file)` for the three files; `dex.pelago.get()`.

**Read first:** this note, ticket 032, `scripts/build/sideFeatures.ts`, `scripts/history/eateryChecksSource.ts` (pattern).
