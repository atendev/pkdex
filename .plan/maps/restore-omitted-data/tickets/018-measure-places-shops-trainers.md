---
type: research
blocked_by: []
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T22:19:42Z
---

# Measure places, raids, shops, pickups and trainers

## Question

How many rows, how much page coverage and what compressed size do the records chosen in ticket 012 add? Work through the "To check while building" list in ticket 012.

## Done when

- [ ] Row counts, page coverage and compressed size per record kind
- [ ] Each item on the checking list is answered or listed as a gap

## Handoff

- Branch `t3/measure-places-shops-trainers-auto`, the `wip:` commit that adds this section.
- Done: all measuring. Findings in [assets](../assets/018-measure-places-shops-trainers.md), decisions in the [report](../assets/018-measure-places-shops-trainers-report.md). No code changed, so no tests or deslop apply.
- Left: walk `## Done when`; run `council-audit` (round 1, none run yet); add `## Answer` with the Decisions line; delete this section; commit, push, return `DONE`.
- Decisions: the report holds them all. No user answers.
- Council problems, declined points: none yet. Last round: 0.
- Scripts and fetched pages, for spot checks only (may be cleaned up): `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-ed5bbb35-c3f4283f7845461c/4cbaef06-903d-4984-a377-c7acb862e2df/scratchpad` (`code/`, `bp/`).
- Read first: the findings file, then ticket 012's "To check while building".
- Surfaced so far: none. Build notes for tickets 014 and 019 are in the findings.
