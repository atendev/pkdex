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

Branch `t3/facility-pools-auto-mode`, code at a92c294d. Stay on it.

Done, with tests and type check: record types, `dex.battleFacilities`, schema, readers for Bulbapedia set lists and trainer tables, pret readers, and the rules in `scripts/build/battleFacilitySets.ts` (join, 252 to 255, high-tier pools). Counts match ticket 025.

Left, in order:
1. Finish fetching pages (about 290): `D=/home/aten/.t3/worktrees/pkdex/t3-43a4d07d-13fd85cc5bac1e99/.cache/facility-research; python3 -I $D/scripts/fetch.py $D/bp $D/subs2.txt`, in the background.
2. `tables/facility-pages.json` and `FACILITY_PAGES` entries, like `TRAINER_PAGES`. Extracts keep strings under 40 characters, so split the Sword and Shield Dynamax cell. Apprentice (`{{MSP/3`) has no reader yet.
3. pret adapter with ADR 0005's pins (clones in $D/pret). High-tier mark is `FRONTIER_MONS_HIGH_TIER`.
4. Per-file assembly, `index.json`, pipeline step, layout, stepData, `checks/schema`. Names: `trainerContext` (strip leading zeros; add suffixes such as `157H` to `bulbapedia-forms.json`).
5. Fixtures, api report, docs, CHANGELOG, NOTICE, LICENSE-DATA, limitations; deslop; council.

Traps: Frontier III subpages already write 255. `Battle Pike` page: use `facilityBlocks` only. Maison Super is its own page. Battle Tent uses `lop/facility`. `(X)` titles redirect to `in Pokémon X`.

Read first: the decision ticket 029, `battleFacilitySets.ts`, `bulbapediaFacilityLists.ts`, `pretFacilities.ts`.

No council round yet (0 of 5). No user questions or declined problems.
