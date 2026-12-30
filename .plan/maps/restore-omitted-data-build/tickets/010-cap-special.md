---
type: task
blocked_by: [002-loading-and-limits, 009-simulator-values]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-30T08:56:15Z
---

# Ship CAP, Pokéstar and MissingNo. apart from ordinary data

## Question

`data/cap/`, `data/special/`, `dex.cap`, `dex.special`, and the build rule that keeps their IDs out of ordinary records.

Implements: [Which simulator values get fields](../../restore-omitted-data/tickets/010-simulator-fields.md). Read their Answers. Do not reopen them.

## Tests

- `dex.species.get('syclant')` is `undefined`; `dex.cap.species.get('syclant')` is a record.
- 83 CAP species and formes, 18 special records.
- The build fails if an ordinary record names a CAP or special ID, or an ID collides.

## Done when

- [ ] Ordinary counts and lists are unchanged.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-cap-pokestar-missingno-data-2`. The code, tests and docs are written and committed. `bun test tests` (1860 pass), type check and `bun run docs:check` pass. No council round run (0 of 5).

Left, in order: deslop the diff against `fe329949`; council; decision report `assets/010-cap-special-report.md`; add "`dex.cap.tiers` and `data/cap/tiers.json`" to ticket 011's Question; resolve (delete this section), commit, push, `DONE`.

Not checked: no full data build (`data/` is absent), so the `apart` step has not run in the pipeline and the reference check has not run over real ordinary files. To run docs:check, first `node_modules/typescript/bin/tsc -p tsconfig.build.json`; `bun run compile` needs `data/`.

### Decisions (agent, auto mode)

- CAP learnsets are filed under each generation's last games (table in `scripts/build/cap.ts`); event codes are skipped.
- CAP evolution `recordedIn` is empty and the friendship condition has no `min`; both have their own CAP types.
- MissingNo. `versionGroups`: all four Generation 1 groups.
- A collision rename is a crosswalk `map` entry with resource `cap-species`, `cap-move`, `cap-ability`, `cap-item` or `special`.
- Release ID lists put CAP under type `cap`, with IDs like `species/syclant`.
- `dex.cap.tiers` waits for ticket 011.
- CAP items have no `category` or `pocket` (PokeAPI fields); the docs list CAP's missing fields.

Read first: `scripts/build/cap.ts`, `scripts/checks/apart.ts`, `scripts/pipeline/layout.ts` (`writeCap`), `tests/build/apart.test.ts`.
