---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core, 020-view-missing-fields, 039-mark-todays-holes]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build forme and species history

## Question

Ship overlays for forme `types`, `baseStats`, `abilities`, `evYield` and the new `hiddenAbilityUnreleased`, and species `eggGroups`, with leak stripping, effort yield resolution, the Gen 1 Special check, `did-not-exist` markers (`abilities.H` included), side-game `no-source` markers (abilities in Legends: Arceus and Z-A, and Meditite and Medicham Attack at `baseStats.atk`, with Mega Medicham as the sources show) and their history facts. Read [spec.md](../spec.md) section 2.1, 3.1, 4 and 5.

`hiddenAbilityUnreleased` follows [Mark the unreleased hidden abilities @pkmn leaves out](./044-unreleased-hidden-abilities.md): read the `unreleasedHidden` flag per group from the resolved `@pkmn` entry, fail the build on any flag value other than `true`, `false` or absent (such as `'Past'`), and check that the marked set equals the flag set per group. The same check covers `did-not-exist`, `none-in-this-game` and the never-`false` rule.

## Handoff

Branch `t3/forme-species-history-auto-mode`, the `wip:` commit holding this section. Context tag `wfm-all-generations-028-1796607065`. Audit round: 0 (no council yet).

**Done.** `scripts/history/formeOverlays.ts` (builder), `scripts/checks/formeHistory.ts` (`history:gen1-special`, `history:hidden-mark`, called from `checkHistory`), `hiddenAbilityUnreleased` in `src/records.ts` and the schema, `OVERLAY_MARKER_FIELDS` and new `OVERLAY_MARKER_PLACES` (`abilities.H`, `baseStats.atk`), new `formes-history` step; earlier steps now read `formeSnapshots` and `speciesSnapshots`. tsc passes. The resolver (`compare.ts`) already resolved types, stats, ability slots and egg groups.

**Left, in order.**
1. `bun run build:fixtures` fails with 144 validation errors. Find the build report and fix. Not yet looked at.
2. `bun test tests`: 987 pass, 8 fail. Expected: `bun run api-report`, regenerate `docs/schema`, the derived-overlay-schema test list. The rest follow item 1.
3. Add tests for the builder and both checks, and history facts in `tests/golden/history-facts.json`.
4. Verify Mega Medicham against the Z-A mod (no marker unless the sources show one).
5. Release fingerprint `--check`, golden and `gaps.md` rows (Meditite and Medicham Attack, LA and Z-A abilities) if absent.
6. Council audit, report, resolution, timing close.

**Settled readings.** `hiddenAbilityUnreleased` holds a marker on every present forme in a group without hidden abilities (ticket 020). `abilities.H` marker only where the snapshot has H. `build:fixtures` leaves `data/` and rewrites `src/generated/encounters.ts` on success.

**Read first.** The two new files, then spec 4.2 and 5.
