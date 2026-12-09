---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/065-live-build-check-22-report.md, ../assets/069-refresh-build-manifest-report.md]
---

# Refresh the committed build manifest from a full build

## Question

The committed build manifest is behind the full data build, which passes again. Refresh it from a full build. Found by [Make the full data build pass check 22](./065-live-build-check-22.md).

## Answer

The committed manifests now match a full offline build: `manifests/build-manifest.json` and `manifests/source-manifest.json`, which the build writes together because the build manifest pins the source manifest's sha256. `manifests/schema-fingerprint.json` was regenerated with `bun run release fingerprint`, because its path list derives from the build manifest's files and `release fingerprint --check` fails otherwise. `manifests/ids.json` was left alone: only the release workflow rewrites it and no CI gate checks it.

The build manifest has 12,002 files (84 added, none removed), no entity key removed or lower, and new `history.*` and `presence*` counts. A second build gave byte-identical manifests. Tests (1189 pass), typecheck, the fingerprint check and `docs:check` pass.

Provenance: the build read a copy of a sibling worktree's source cache, PokeAPI fetched 2026-12-09 with an unchanged meta hash, with `--offline`. It did not refetch. Council APPROVE in round 2 (Claude 8, Gemini 8, GPT 9). Report: [069-refresh-build-manifest-report.md](../assets/069-refresh-build-manifest-report.md).

Timing: wall 8m, active 7m, user 0s, wait 26s, blocked 0s | implement 4m, audit 3m (2 rounds) | tools 49 (5 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 120k | cost $1.26 sonnet-5-5 + $0.01 haiku-5-5
