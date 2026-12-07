---
type: task
blocked_by: [013-assemble-the-spec, 020-view-missing-fields, 026-history-core, 039-mark-todays-holes]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build the manual fill file

## Question

Add the empty `tables/manual-fill.json`, its schema and loader, and apply its entries in the build: a filled value replaces the marker its key names, at the top level or in one version group, before canonical comparison. Fail on a value that does not match the field's type and on an entry whose key holds no marker. An `exceptions/absent-fields.json` entry stays while the sources lack the value. Document the entry format. Ship the file empty, because filling values is up to the user. Read [spec.md](../spec.md) section 3.2, and [Settle which fields a view may be missing](./020-view-missing-fields.md).

## Handoff

Branch `t3/manual-fill-file-auto-mode`. Code commits: `35c69c9` and the one after it. Audit rounds used: 0, so no council verdicts or open problems yet.

Done: `tables/manual-fill.json` (empty), `scripts/schema/manualFill.ts`, `scripts/pipeline/manualFill.ts` (loader and `applyManualFill`), wired into `scripts/pipeline/build.ts` before the gate, `withoutMarker` exported, `tests/pipeline/manualFill.test.ts` (25 pass). `tsc` clean, `bun test tests` 970 pass, 11 skip. `node_modules` is linked.

Left, in order:
1. Add `docs/manual-fill.md` (entry format; kinds species, forme, move, ability, item, type, pokedex; dotted paths; a top-level fill leaves every other group's marker, so fill those with `:<vg>`; `scarlet-violet` takes the top-level key; `absent-fields.json` entries stay). `CONTEXT.md` line 339 already defines the term.
2. Add a `runBuild`-level test for the wiring if cheap. Run `bun run build:fixtures` with one temporary entry such as a forme `evYield` from `exceptions/absent-fields.json`, to prove the gate passes on filled data, then empty the file, move `data/` to the scratchpad and `git checkout src/generated/encounters.ts`.
3. `bun run release fingerprint --check`.
4. Full three-seat council, decision report at `assets/038-manual-fill-file-report.md`, Answer section, wf-time close, delete this section, commit, push, DONE.

Decisions so far (for the report): one pass after transform (not per history builder, so parallel history tickets get fills for free); any marker code is fillable (spec says any marker); `:scarlet-violet` keys fail; formes index is rebuilt after fills, items, abilities and species indexes are built later from records, and the pokedex index copies no fillable field; presence rosters decide which groups keep the old marker.

Read first: `scripts/pipeline/manualFill.ts`, spec 3.2.
