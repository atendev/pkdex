---
type: task
blocked_by: [156]
claimed_by:
---

# Ship the Grand Underground caves as wild zone rows

## Question

[Decide pkdex-owned areas for the Grand Underground caves](./156-grand-underground-areas.md) surfaced this. Build what its Answer says: the `WildZone` kind and docs, the PKHeX reader and cache key, the checks and tests, the `bdsp:left-out` count, ADR 0005, limitations, coverage table, gap row, schema docs, API report, schema fingerprint and changelog.

## Answer

Built as ticket 156 decided. Brilliant Diamond and Shining Pearl ship 1,482 `WildZone` rows of kind `grand-underground` (738 and 744) for 203 formes, with no rate or level. The build fails if a game's species on the 18 cave pages differ from PKHeX's underground file either way. No client code changed.

- Manifests are not regenerated: the next networked build adds the two PKHeX file hashes and the new counts.
- Audit: council single mode (claude), round 1 APPROVE, 8. One minor declined.
- Report: [177-ship-grand-underground-wild-zones-report.md](../assets/177-ship-grand-underground-wild-zones-report.md).

Timing: wall 27m, active 27m, user 0s, wait 0s, blocked 0s | setup 22m, audit 4m (1 round) | tools 47 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 178k | cost $1.38 sonnet-5-6 + $0.01 haiku-5-5
