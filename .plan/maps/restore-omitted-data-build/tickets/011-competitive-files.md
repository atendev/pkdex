---
type: task
blocked_by: [010-cap-special]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T12:03:34Z
---

# Ship tiers, formats and ability ratings, read weekly

## Question

Read Showdown's files from one commit, parsed and never run; `dex.competitive`; `dex.cap.tiers` and `data/cap/tiers.json`; make `bun run release check` watch them; `NOTICE` gains Showdown.

Implements: [Which simulator values get fields](../../restore-omitted-data/tickets/010-simulator-fields.md). Read their Answers. Do not reopen them.

## Tests

- Mega Charizard Y has `nationalDex: 'OU'` and no singles tier in Generation 9.
- Files `1` and `2` hold no `doubles` or `nationalDex`.
- An unknown tier string fails the build.
- The parsed result equals `@pkmn/sim` at its own commit.
- The release check reports a changed tier file.

## Done when

- [x] 346 formats and every tier file ship with `asOf`, and a weekly release picks up a Showdown change.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Tiers, formats, rules and ability ratings ship in `data/competitive/` and `data/cap/tiers.json`, read with `dex.competitive` and `dex.cap.tiers()`, parsed from one Showdown commit that `release check` watches. `hasCodeRules` marks 51 formats at `3d04c821`, not 48. No full data build from fresh sources has run. Details: [decision report](../assets/011-competitive-files-report.md).
