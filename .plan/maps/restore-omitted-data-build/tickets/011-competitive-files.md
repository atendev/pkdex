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

- [ ] 346 formats and every tier file ship with `asOf`, and a weekly release picks up a Showdown change.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-competitive-tiers-formats`, in the `wip:` commit that holds this note.

Done: source, build, layout, client, release check, types and tests. `bun test tests` 1929 pass, type check clean.

Left, in order:
1. `NOTICE`, `LICENSE-DATA` (Showdown's files read directly, beside `@pkmn`), `CHANGELOG.md`, `docs/limitations.md` (ticket 010's Gaps), ADR 0005.
2. `bun run docs:check` (compile first: `bunx tsc -p tsconfig.build.json`), tests, type check.
3. Deslop, council-audit, decision report `assets/011-competitive-files-report.md`, answer, PR against the build master branch.

Decisions (all made by the agent):
- `dex.competitive.tiers(ruleset)`, `.formats()`, `.abilityRatings()`, `dex.cap.tiers()`.
- Mods may override a forme's debut generation (`gen8bdsp/pokedex.ts`).
- `hasCodeRules` counts nested functions too: 51 formats at `3d04c821`, not the ticket's 48 (3 change battle code in `actions`, `side` or `battle`).
- Appearance names count as matched. Matched names are kept in the build manifest.
- Committed `manifests/source-manifest.json` gained `showdownCompetitive: null` and its trust entry.
- The test fixture is Showdown at `7aa073fb`, the commit `@pkmn/sim` 0.11.2 was built from. `trim-fixtures` leaves it alone.

At `3d04c821`: 346 formats, 165 rules, `unmatched` is `amoongus` and `mysteria`, no errors.

Council: not started, no rounds used.

Read first: `scripts/build/competitive.ts`, `scripts/history/showdownCompetitiveSource.ts`, ticket 010's Answer (Competitive files).
