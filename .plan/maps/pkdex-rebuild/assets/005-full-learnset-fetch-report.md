# Decision report: Fetch the full PokeAPI learnset set

Ticket type is task. Auto mode ran with no grilling. The council ran in single mode (Claude seat on `haiku`) by the user's request. The runner's gates applied, because the repo has no workflow file that defines its own.

Findings are in [005-full-learnset-fetch.md](./005-full-learnset-fetch.md).

## Decisions

### 1. Where the paging lives

- Question: should paging be a loop inside the census script only, or a shared helper the build also uses?
- Options: a census-only loop; a `gqlPaged` helper in `scripts/utils/pokeapi.ts` that `fetchLearnsetSupplements` calls.
- Choice: the shared helper. The ticket says to page the query, and the 100k truncation is review finding B1, a bug that needs no decision. The census and the build now run the same paging code.
- Made by: implementer (main thread).
- Side effect: if someone runs `bun run build` now, `data/learnsets.json` grows to about 169 MB pretty-printed. Nobody ran it, the scheduled rebuild cron is off, and the Learnset model ticket decides the format.
- Audit: APPROVE.

### 2. Offset or keyset paging

- Options: `limit`/`offset` as the ticket says; keyset (`where: {id: {_gt: last}}`), which ticket 002 also proved.
- Choice: `limit`/`offset` with `order_by: {id: asc}`, as the ticket asks. The helper also asserts that ids strictly increase and that the total equals `_aggregate.count`, so drift or a capped page throws instead of passing silently.
- Made by: implementer.
- Audit: APPROVE.

### 3. Page size

- Options: 100k, 50k, smaller. At 100k a capped page looks the same as a full page.
- Choice: 50k, the size ticket 002 budgeted. The fetch took 14 pages, 16 calls in all with the count and lookups.
- Made by: implementer.
- Audit: APPROVE.

### 4. Scratch location

- Choice: `.temp/learnsets/`, which `.gitignore` already excludes. Nothing under `data/` changed.
- Made by: implementer.
- Audit: APPROVE.

### 5. How to measure "size merged into the current format"

- Question: the current `data/learnsets.json` already holds the truncated 100k PokeAPI rows. How do we get a clean Showdown base without rerunning the build, which writes `data/`?
- Options: rebuild the Showdown learnsets in memory by copying `buildLearnsets`; strip every record that has a `versionGroup` from the current file (only PokeAPI records have one).
- Choice: strip, then run the real merge code. `buildLearnsetSupplement` now delegates to a pure `mergeLearnsetSupplement` function, so the census measures the exact merge the build does. Stripping removed exactly 100,000 records, which confirms that the split is clean.
- Made by: implementer.
- Audit: APPROVE.

### 6. Fields fetched beyond the production selection

- Choice: add `order`, `enhancement_level` and `pokemon_id` in the census only, plus one lookup call for pokemon, species count, version groups and methods. The production `RawLearnsetSupplement` gained only `id`, which paging needs.
- Reason: the Learnset model ticket needs to know these fields exist. `order` is set on 41,757 level-up rows. `enhancement_level` is set on 9,174 rows in the two Legends games.
- Made by: implementer.
- Audit: APPROVE.

### 7. The 47 pkdex keys that get no PokeAPI rows

- Question: fix the default-form slug mismatch (`deoxys-normal` and `deoxys`) here, or report it?
- Options: fix it in `mergeLearnsetSupplement` with `DEFAULT_FORM_SUFFIXES`; report it to the Canonical ID scheme ticket.
- Choice: report it. That ticket decides how formes are named and what happens to unresolved references. Megas and cosmetic forms (`castform-sunny`, `minior-*`) need that decision too. No new ticket was needed.
- Made by: implementer.
- Audit: APPROVE.

### 8. Keep the census script

- Choice: commit `scripts/research/learnset-census.ts`, so later tickets can rerun the numbers. It caches its fetch in `.temp/learnsets/` and does not spend API calls on a rerun.
- Made by: implementer.
- Audit: APPROVE.

## Audit

| Round | Verdict | Score | Problems |
|---|---|---|---|
| 1 | APPROVE | 8 | 2 minor |
| 2 | APPROVE | 9 | none |

Round 1 problems, both fixed:

1. The mega and primal split was wrong. The asset said 97 megas had 23,830 rows "with the two primals". The recount found 97 megas with 23,338 rows, and the 2 primals sit among the 111 other forms (31,945 rows). The same recount caught a size error. Mapping the 111 forms adds about 6 MB pretty, not 9 MB.
2. The 49.6-second run time and the 188.9 MB raw file size had no cited source. The asset now cites the `time` and `ls -l` output.

Declined minor problems: none.

## Tests

- `tests/pokeapi-paging.test.ts`: 5 pass. The tests cover paging to a short page, an exact multiple of the page size, an aggregate mismatch, a silently capped page and non-increasing ids.
- `bun test` overall: 78 pass, 1 fail. The failure (`learnsets > getAllLearnsets - filter by generation`, expects at least 100 and gets 96) predates this change. It reads the unchanged `data/learnsets.json`, whose PokeAPI half stops at species 96. Rebuilding the data would fix it.
- `tsc --noEmit`: only pre-existing errors (`EggGroup` at `supplement.ts:110-111` and the `bun:test` types).

## Skipped gates

- The commit gate question. The master's brief said to commit with no question.
- CI (runner steps 6 and 7). The master runs CI on the merged batch.
