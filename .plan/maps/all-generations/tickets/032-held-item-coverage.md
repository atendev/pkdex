---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build held item coverage

## Question

Add `tables/held-item-coverage.json`, `heldItemCoverage` on `games.json`, the Colosseum and XD rows and notes, the new `heldItems` doc, the six held item checks, the one-status-per-group check and the Diamond and Pearl facts or goldens. Read [spec.md](../spec.md) section 8 and 12.3, and Appendix A section E.

## Answer

`tables/held-item-coverage.json` holds one cited row for each of the 53 games: 24 `present`, 6 `absent` (the Gen 1 games) and 23 `not-in-sources`. Each game record gains `heldItemCoverage` with its status and notes. Colosseum (14 rows) and XD (21 rows) carry notes that cite only PokeAPI and say it does not tell wild from snagged Pokémon. The build checks one row per game, rows only for `present` games, `absent` exactly when the version group's mechanics say so, one status per version group, a unique forme, item and game with rarity 1 to 100 and a per-game sum of at most 100, every item resolving to a kept item (mapped ones counted), and dropped-Pokémon rows repeated on a kept forme (the six Minior colours pass).

- **Expected counts** (check 74) are a regression test, as the spec's row names it. A golden pins the six Diamond-only and six Pearl-only rows (Electirizer 50/5, Magmarizer 5/50).
- **Rows shipped:** 5,451, not 5,424. Arceus and Silvally type formes copy their parent's rows (27 extra). Existing behaviour; no check fails.
- **Gap rows:** none new. Row 62 already names the 23 `not-in-sources` games.
- **Docs:** `Forme.heldItems` and `docs/schema/game.md`, the API report, the schema fingerprint and `CHANGELOG.md`.

Report: [032-held-item-coverage-report](../assets/032-held-item-coverage-report.md).

Excluded: a build-time form of check 74, a held item index (ticket 033).

Timing: wall 21m, active 18m, user 0s, wait 2m, blocked 0s | setup 42s, implement 12m, audit 4m (1 round), fix 41s, gate 1m | tools 159 (6 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 155k | cost $5.41 sonnet-5-5 + $0.01 haiku-5-5
