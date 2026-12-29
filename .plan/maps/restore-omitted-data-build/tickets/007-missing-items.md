---
type: task
blocked_by: [003-descriptions]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T04:38:00Z
---

# Add the missing Arceus and Z-A items

## Question

Records for the 90 Legends: Arceus items and 43 recipes that lack one, and the 43 Z-A and Mega Dimension items (32 missing names).

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md), [How cooking data and the missing Z-A items ship](../../restore-omitted-data/tickets/027-cooking-data-shape.md). Read their Answers. Do not reopen them.

## Tests

- Each new item has a `category` from a checked-in table and `introducedIn`.
- Seed of Mastery is one record for both games.
- Each plush level is its own item.

## Done when

- [ ] Every item number in the Arceus and Z-A lists resolves to a record or has a listed reason.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/add-missing-arceus-za-items`, pushed; the code is in the `wip:` commits (auto mode, child of wayfinder-master).

Decisions (all mine, auto mode):
- New rows are in `tables/added-items.json` (134 Arceus, 42 Z-A), read with `drop-materials.json`. Seed of Mastery was already a drop material.
- New fields `level`, `plushEffect`, `hpRestored` (Canari Bread only, a table value from za-textport `WorkRecvPower`).
- Dire Hit and Snowball map to the existing items; Poké Ball key item is `poke-ball-key-item`; Strange Ball stays unmapped.
- Z-A presence is not sourced, so `flavorText` groups state the game (`versionGroup` in the table).
- Arceus items got no flavorText or price (not in the ticket); surface as a follow-up.

Done: build passes (`bun run build`, cache in `.cache/sources`), `docs:check` and tsc passed, CHANGELOG, NOTICE, LICENSE-DATA, limitations, ADR 0005, sprite gaps.

Left, in order:
1. `bun test tests`: 1822 pass, 5 fail at last run. api-report (rerun done), the `transformItems` drop material message test (wording restored, repeat-id message may still differ), "real build > a sprite URL is pinned", "curated renames > the drop materials carry their Legends: Arceus price, and no price elsewhere", "suite 4: determinism" (fixtures likely lack the new item pages or ids).
2. Schema fingerprint and golden records if the release tooling asks; rerun `docs:check`; name lookup for repeated names (`dex.items.get` takes ids only here).
3. Deslop, council (round 1), decision report in `assets/007-missing-items-report.md`, resolve ticket, commit, push, report `DONE` as in "Started by wayfinder-master". Delete this section then.

Note: `manifests/` are kept at 7447070, because the local source cache is partly stale. Do not commit the ones a build writes (the fingerprint is the exception).

Council: not started. Read first: `tables/added-items.json`, `scripts/build/items.ts`, the diff of `scripts/history/bulbapediaText.ts`.
