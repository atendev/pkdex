# 052 Remove stale package-lock.json: decision report

## Result

`package-lock.json` is deleted. No other file outside `.plan/` changed.

## Evidence that nothing read it

- A search for `package-lock`, `shrinkwrap` and npm install or run commands outside `.plan/` found two lines. `README.md:23` is the consumer line `npm install pkdex`. `.github/workflows/release.yml:211` upgrades the global npm. Neither names the file.
- `ci.yml` and `release.yml` install with `bun install --frozen-lockfile`. No `setup-node` step sets a `cache:` input.
- `scripts/pipeline/lockfile.ts` and `scripts/release.ts` read `bun.lock`.
- npm does not publish `package-lock.json`, so the package contents stay the same.

## Local checks after deletion

| Check | Result |
| --- | --- |
| `bun install --frozen-lockfile` | passed |
| `bun run typecheck` | passed |
| `bun test tests` | 562 pass, 10 skip, 0 fail |
| `bun run release fingerprint --check` | current |
| `bunx tsc -p tsconfig.build.json` | passed |
| `bun run docs:check` | all five gates passed |

`smoke-pack` was not run because it needs built `data/`. Remote CI is left to the master.

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Delete `.npmignore` too, as review note O1 suggests? | delete now, or leave it | Leave it. The ticket covers only the lockfile. Surfaced as a new task. | implementer |
| Edit older `.plan/` files that mention `package-lock.json`? | edit, or keep | Keep. They are history. | implementer |
| Bump the version? | bump, or not | No bump. The published package does not change. | implementer |

## Audit

Council audit in `single-mode` (Claude seat, haiku), round 1: APPROVE, score 9, no problems. Gemini and GPT: n/a. No minor problems declined.

## Gates

The commit gate was skipped on the master's instruction (commit every time). CI steps 6 and 7 were skipped for the same reason.
