---
type: task
blocked_by: [013-assemble-the-spec, 018-game-view-and-strict-options, 031-per-game-evolutions, 032-held-item-coverage, 037-gap-row-check, 038-manual-fill-file]
claimed_by: wfm-all-generations-master-1796798514
assets: []
---

# Finish history docs and the build report

## Question

Add the generated History sections, the `presence` and overlay reference pages, the `docs:check` coverage, the `docs/limitations.md` changes with the side-game inferred-fields table, and every build report item, including re-measured difference counts, the largest history files, the list of every missing value and the marker bytes. The overlay page covers the missing marker and the manual fill file. Confirm the sizes on a full local build. Read [spec.md](../spec.md) section 3.1, 3.2, 10.3 and 12.5.

## Resolution

Done on branch `t3/history-docs-and-report-4`. Generated History sections on the species, forme, move, ability, item and type pages; `presence` and overlay reference pages (marker, codes, placement, resolution, manual fill file); `docs:check` lint rules and tests; `docs/limitations.md` with a generated side-game table (own source, inferred from the generation, and of those the fields a record marks missing or no source covers); a `## History and presence` build report section (overlays per kind and group, Changes in release order skipping groups where the record did not exist, presence counts, the ten largest history files, not-in-sources cells, missing values and marker bytes). Full local build confirmed: 12,002 files, 72,696,437 bytes, both budgets hold; 46,187 missing values, 3,830,340 marker bytes. Council approved in round 3 (claude 8, gemini 10, gpt 8). Decision report: `assets/034-history-docs-and-report-report.md`.

Surfaced: pin the unit of the Appendix A difference baseline and compare it with the report's Changes column (task, blocked by none).

Timing: wall 1m, active 1m, user 0s, wait 0s, blocked 0s | implement 1m | tools 21 (0 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 125k | cost $0.87 sonnet-5-5
