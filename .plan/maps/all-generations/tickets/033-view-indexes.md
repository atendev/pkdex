---
type: task
blocked_by: [013-assemble-the-spec, 027-move-history, 028-forme-species-history, 029-ability-item-history, 030-shadow-records, 032-held-item-coverage]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build the per group indexes

## Question

Generate `indexes/version-groups/{vg}.json` and `indexes/item-holders.json` with schemas, checks that they match the records, and the per-group index size report. Per-group rows hold missing markers where the record does, with no `unsourced` list. Read [spec.md](../spec.md) section 3.1, 10.2 and 12.3.

## Handoff

Branch `t3/build-per-group-indexes-auto-mode`, code at `68c27d4` (wip), base `8103b87`.

Done: builders in `scripts/build/indexes.ts`, schemas in `scripts/schema/indexes.ts`, checks `index:version-group` and `index:item-holders` in `scripts/checks/indexes.ts`, wired in `scripts/pipeline/layout.ts`, size table in the build report, `tests/build/indexes.test.ts` (18 pass). tsc clean, fingerprint current, `node_modules` symlink in place. `tests/history/ciFixture.test.ts` "broken copy" times out at 5s on the base commit too, passes with `--timeout 30000`.

Audit round 1 used: claude 7 DISAPPROVE, gpt 7 DISAPPROVE, gemini 8 APPROVE (its one minor is item 2).

Open:
1. blocking (claude, gpt): a marker at `abilities.H` is dropped from the flat `abilities` list. Suggested rebuttal: the row field is an ID list with no `H` place; spec 3.1 allows only three nested places and 12.3 forbids a marker elsewhere; a whole-field marker would unmatch the slot 0 ability. Fix or rebut.
2. minor (claude, gemini, so it must be fixed or rebutted): `checks/indexes.ts` throws on a group file that parses to `null`. Add `continue` after the schema failure.
3. minor (claude): no check for nested slot markers; follows item 1.

Left: triage, council round 2 (full three seats), decision report at `assets/033-view-indexes-report.md`, PR check, timing close, resolution, delete this section. `build:fixtures` not run by hand (the CI fixture test runs the build); no live size numbers.

Read first: `scripts/build/indexes.ts`, `scripts/checks/indexes.ts`, spec 3.1 and 10.2.
