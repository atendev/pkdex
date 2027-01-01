---
type: task
blocked_by: [031-release-docs, 038-real-build-golden-records]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T18:52:02Z
---

# Rebuild from fresh sources and commit the manifests

## Question

The committed `manifests/` lack the new PokeAPI queries and Bulbapedia pages, because the local source cache was partly stale. Run a build with fresh sources and commit what it writes. Bulbapedia: its API only, one request every 5 seconds.

Then run `bun run release fingerprint`: the new folders' file patterns, such as `shops/*.json` and `side-features/*.json`, appear only once the build manifest lists them.

## Done when

- [ ] `manifests/` comes from a fresh-source build and no pin moved back.
- [ ] Tests, type check and `bun run docs:check` pass

## Handoff

Limit reset: 2027-01-01T19:50:00Z

Branch `t3/rebuild-fresh-source-manifests`, this `wip:` commit. Worktree: `/home/aten/.t3/worktrees/pkdex/t3-090d3d87-312ca8fdd77e72fe`.

Done: `bun install --frozen-lockfile`; `wayfinder-no-publish` set; a fresh build started (`bun run build`, the worktree's `.cache/sources` was empty at the start). It was still running Bulbapedia at handoff (PID 451351, output in this session's scratchpad `build.out`). No code changed.

Left, in order:
1. Check the build: `pgrep -af "scripts/index.ts"`. Never run two at once. If it ended without success, run `NODE_OPTIONS=--max-old-space-size=12000 bun run build` again in this worktree; it reuses what is cached.
2. Check no pin moved back: compare `manifests/source-manifest.json` with `git show HEAD:manifests/source-manifest.json` (PokeAPI deploy date, sprite and Showdown commits, Bulbapedia revisions).
3. `bun run release fingerprint`, then tests, `bun run typecheck`, `bun run docs:check`.
4. Audit (council), decision report, resolve, commit, push, report DONE.

Decisions: fresh means the empty worktree cache, not `--refresh` over the old one. No council rounds yet.

Read first: this ticket, `scripts/pipeline/cli.ts`, `CONTRIBUTING.md` lines 21-45.
