---
type: task
blocked_by: [002-loading-and-limits, 007-missing-items, 022-trainers-bulbapedia]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T04:42:38Z
---

# Ship battle facility pools

## Question

15 files under `battle-facilities/`, `dex.battleFacilities`, built from Bulbapedia with pret as check and source for two Battle Tents.

Implements: [How battle facility pools ship](../../restore-omitted-data/tickets/029-battle-facility-pool-shape.md). Read their Answers. Do not reopen them.

## Tests

- The EV rule turns 252 into 255 only where the game's code confirms it, with a count.
- Emerald trainers that cross the high-tier mark get two pools.
- A set joins on forme, moves, then item; an unrecorded conflict fails.

## Done when

- [ ] All 15 files ship and the index is generated from them.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/facility-pools-auto-mode-2` (tip = the commit holding this note). Stay on it or cut a new one from it.

Done: record types, `dex.battleFacilities`, schema, set rules; pret adapter (`pretFacilitiesSource.ts`); Bulbapedia extracts (`bulbapediaFacilityPages.ts`, `tables/facility-pages.json`, 0 prose problems); trainer join (`battleFacilityTrainers.ts`); `tables/facility-forms.json` (merge over `bulbapedia-forms.json` for facilities only: adding them there fails 8 gate tests). All sets read; trainers join for Subway, Maison, Tree, Royal, Frontier IV, Diamond and Pearl.

Left, in order:
1. Join gaps: RS joins within its Level 50 or 100 section (anchors `Name50`/`Name100`); Emerald Gyarados page writes Frustration, pret Return (record a correction); Sword and Shield trainers with no page sets need `missing` (partial coverage). Names need `aliases.json` moves.
2. Register `FACILITY_PAGES` in `BULBAPEDIA_PAGES`, add `Bulbapedia.facilityPages()`, and fixtures (`tests/history/bulbapedia.test.ts` filters ids).
3. Per-file assembly, IVs, `index.json`, pipeline step using pret adapter (Crystal, Tents, Pyramid, Pike, apprentices, BDSP teams, Hall, Reverie, Restricted, Agency, HGSS trainer lists), layout, stepData, `checks/schema`.
4. Api report, docs, CHANGELOG, NOTICE, LICENSE-DATA, limitations; deslop; council.

Scripts and fetched pages (gitignored): `.cache/facility-research/` in worktree `t3-0522ba90-2e82ff5eb8653d7a`; run `bun .cache/facility-research/join.ts`.

Full suite: run `tests/gate` alone too; it is slow under load.

Read first: decision ticket 029, `battleFacilityTrainers.ts`, `bulbapediaFacilityPages.ts`.

No council round yet (0 of 5). User answers: one shell guard hold, Run it. No declined problems.
