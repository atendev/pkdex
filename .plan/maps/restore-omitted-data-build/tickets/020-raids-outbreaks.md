---
type: task
blocked_by: [017-one-time-pokemon]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship raids and event outbreaks

## Question

`Raid` and `EventOutbreak` with their forme indexes and lookups.

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md). Read their Answers. Do not reopen them.

## Tests

- An event index and running minimums do not ship.
- Den rows that differ only by den number are merged.
- Outbreak rows equal but for place are one row.

## Done when

- [ ] `dex.encounters.raids` and `.outbreaks` answer for Sword, Shield, Scarlet and Violet.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/raids-outbreaks-auto-mode`, the `wip:` commit that adds this section. Stopped on a context notice at about 250k.

**Done.** Decoder, source adapter, build step, schema, types, `dex.encounters.raids`/`.outbreaks`, layout, fixture and tests. `tsc` passes. Build, decoder, client-behavior and pipeline gate tests pass. On real data, permanent Tera weights sum to PKHeX's pool totals for every game, map and star.

**Left, in order.**
1. Full `bun test`, `bun run api-report`, `bun run docs:schema`, `bun run docs:check`.
2. `docs/limitations.md` (ticket 012's raid gaps; outbreak places 50 and 200 join to nothing), `NOTICE`, `LICENSE-DATA`, `CHANGELOG.md`, ADR 0005, `pkhexRaids` in `manifests/source-manifest.json`.
3. Check ticket 002's size limits: the new indexes are about 1.7 MB (raids) and 6 MB (outbreaks, largest file 425 KB).
4. `deslop` (base `231e416e`), council, decision report, `## Answer`, push.

**Decisions (auto mode).**
- `EventOutbreak` gets `appearance?` too, beyond ticket 012's shape, so Shellos East and Alcremie creams are not lost.
- Ordinary dens ship no `dynamaxLevel` (it varies). Random Tera type, gender and shininess are omitted.
- `scale` is `{min, max}`. `weather` is PKHeX's eight weather names. `ribbon` is a slug of PKHeX's enum name, such as `rowdy-mark`, as pkdex has no ribbon records.
- Rows identical after the event index is dropped are one row.

Council: not started. Read first: `scripts/history/pkhexRaids.ts`, `scripts/build/raids.ts`.
