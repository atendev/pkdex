# Index appearance source IDs: decision report

Ticket: [051](../tickets/051-appearance-source-ids.md). Audit: single-mode council (Claude seat), round 1, APPROVE, score 8. Gemini and GPT seats: n/a.

## Decisions

1. **Where appearance source IDs live.**
   - Options: a new index file under `indexes/`, or an `appearances` field on each `formes/index.json` row.
   - Choice: the row field `appearances: [{ id, sourceIds }]`, only on formes that have appearances. `bySource` already reads `formes/index.json`, so no extra fetch. Made by the main thread.

2. **What `formes.bySource` returns for an appearance.**
   - Options: a joined string, or the pair.
   - Choice: `{ forme, appearance }`, because spec 14.3 bans joined strings. The return type is `readonly (FormeId | AppearanceRef)[]`. `AppearanceRef` is a new exported type. Main thread.

3. **Default appearances share their forme's Showdown ID.**
   - Choice: that ID returns the forme and the default pair. Order is index order, forme first within a row. Spec 5.4 says the default appearance serves source-ID lookup. Main thread.

4. **Merge non-primary rows.** No change. They ship no `sourceIds`, so `bySource` gives `[]` (spec 14.3).

5. **Keeping `appearances` out of the filter.**
   - Spec 14.4 says an index carries exactly the filter fields.
   - Choice: record the exception in the spec, and add `appearances` to `RowHead` in `src/filters.ts`. The filter type rejects it at compile time, and the runtime field set rejects it as `bad-argument`. Main thread.

6. **Public API snapshot.** `api/pkdex.d.ts` regenerated, since `FormeRow`, `FormesNamespace` and `AppearanceRef` changed.

7. **Changelog.** Not touched. The Unreleased section already covers the whole rewrite, and `formes.bySource` is new in it.

## Audit

Round 1, Claude seat: APPROVE, 8, two minor problems.

- No runtime test that `list({ appearances })` is rejected. Fixed with a behavior test.
- Real-data expectations skip without `data/`, and the default-appearance claim has no test. Declined as minor: the fixture test covers the shared Showdown ID (`pikachucosplay` gives the forme and the default pair), and the real-data test runs when `PKDEX_REQUIRE_DATA=1`.

## Verification

`tsc --noEmit` clean. `bun test tests`: 559 pass, 9 skip, 0 fail. `bun run docs:check` passes after a `tsc -p tsconfig.build.json` build. `bun run generate` fails here without a built `data/`, which this change does not touch.
