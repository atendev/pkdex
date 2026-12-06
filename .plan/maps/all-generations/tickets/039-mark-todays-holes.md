---
type: task
blocked_by: [013-assemble-the-spec, 020-view-missing-fields, 026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [039-mark-todays-holes-report.md]
---

# Mark the missing values in today's data

## Question

Write a `no-source` marker wherever an `exceptions/absent-fields.json` entry now leaves a field out: forme `baseExperience`, `evYield`, `height` and `weight`, item `name` and `introducedIn`, and a Pokédex `introducedIn`. Type those fields `T | Missing`, copy the markers into index rows, and move every reader in the build and the client to `isMissing()`, presence checks and filters included. Gigantamax weight, text redactions, sprite gaps and the rebuild spec's own `null`s stay as they are. Add `gaps.md` rows for the holes that have none. Read [spec.md](../spec.md) section 3.1 and 10.3, and [Settle which fields a view may be missing](./020-view-missing-fields.md).

## Resolution

Done on branch `t3/mark-todays-holes-h1`. The 115 `absent-fields.json` entries now write a `no-source` marker: forme `baseExperience` (53), `evYield` (53), `height` (4) and `weight` (1), item `name` (1) and `introducedIn` (2), Pokédex `introducedIn` (1). Gigantamax weight stays left out.

- **Types.** The four Forme fields are `T | Missing` and stay optional (they were optional before). `Item` no longer extends `Keyed`: it inlines `id`, `name: string | Missing` and `sourceIds`, and `introducedIn` is required (value or marker) on Item and Pokedex.
- **Readers.** `scripts/presence/build.ts`, `scripts/checks/presence.ts`, `src/filters.ts` and `src/dex.ts` use `isMissing()`. A marker matches only `{ not }` in a filter, and `{ not: [] }` matches nothing. Index rows copy the item markers.
- **Marker check.** `SNAPSHOT_MARKER_RECORDS` lists `pokedexes: 'Pokedex'` and `formesBase: 'Forme'`, so `history:markers` still rejects a marker in any field the type does not list. `collectMissing` skips `formesBase`, so the build report counts 115 markers once, not 226.
- **Gaps.** Five rows in `gaps.md`, status `confirmed`.
- **Checks.** 921 tests pass, `tsc` is clean, the fixture build has 0 errors, and the fingerprint is regenerated (the master regenerates it again after merging 054 and 031).
- **Audit.** Full council, round 2: claude 8, gemini 9, gpt 9. Report: [039-mark-todays-holes-report.md](../assets/039-mark-todays-holes-report.md).

Surfaced: possible follow-up to make `Forme.height`, `evYield` and `baseExperience` required once 028 settles the Forme history shape. It is optional, not needed here.

Timing: wall 23m, active 21m, user 0s, wait 1m, blocked 0s | implement 16m, audit 6m (2 rounds) | tools 187 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $4.49 sonnet-5-5 + $0.02 haiku-5-5
