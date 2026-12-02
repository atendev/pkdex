# Decision report: absent-field reasons without spec citations

Ticket: [Rewrite absent-field reasons without spec citations](../tickets/054-absent-field-reasons.md). Branch `t3/rewrite-absent-field-reasons`. Mode: auto, single-mode council (Claude seat only).

## Decisions

**1. How to rewrite the reasons.**
- Options: (a) hand-write new prose for each distinct reason, (b) delete only the `(spec N)` parenthetical from each reason, (c) leave reasons alone and keep the filter.
- Choice: (b). Every cited reason is a complete sentence with the citation appended in parentheses, so deleting the parenthetical leaves self-contained prose. The result is exactly what the old `publicReason` filter rendered, so `docs/limitations.md` is byte-identical and "unchanged in meaning" holds by construction.
- Made by: implementer (main thread).

**2. Which exception files to rewrite.**
- Options: (a) `absent-fields.json` only, (b) every file whose reasons the limitations page renders, (c) every file under `exceptions/`.
- Choice: (c). The ticket names `absent-fields.json`, but the filter also covered `sprite-gaps.json` and `text-redactions.json`, so dropping it requires those to be clean. `evolution-prevo.json`, `pokedex-numbering.json` and `learnset-cross-check.json` also carried citations (3, 1 and 54 entries). They are not rendered today, but they ship in the repo and the same rule applies, so one pass over the directory leaves no stragglers. `tables/pokedex-coverage.json` has no citations and needed no change.
- Made by: implementer.

**3. Citation forms.** The rewrite removed `(spec N.N)`, `(spec N.N check N)` and `(licensing asset 003, spec 3.2)`. The last one also named an internal asset, so it went too. Result: "@pkmn desc is verbatim game text."
- Made by: implementer.

**4. Removing the filter.** `publicReason` and its four call sites in `scripts/docs/regions.ts` are deleted. Its unit test is replaced by a loop that fails on any reason in `exceptions/*.json` matching `/\bspec \d|licensing asset/`. The existing check that `docs/limitations.md` has no `spec \d` stays. This keeps the guarantee the filter gave, now at the source.
- Made by: implementer.

**5. Keys and fields.** No key, `added` date or top-level field changed, and no entry was added or removed. A script compared every `exceptions/*.json` against `HEAD` and confirmed only `reason` strings differ. Which fields are absent is unchanged.
- Made by: implementer.

## Verification

- `bun test tests`: 553 pass, 9 skip, 0 fail.
- `tsc --noEmit -p tsconfig.json`: clean.
- `bun run docs:regions`: "regions unchanged".
- `bun run docs:check`: schema reference, region markers, relative links and removed-sprite-method checks pass. The "ts snippets typecheck" step cannot run here. It needs `dist/index.d.ts`, which needs `bun run generate`, which needs the gitignored `data/` tree built from the network. The step fails the same way at `HEAD` without data, so it is unrelated to this change. CI builds data and runs it.
- Setup note: this worktree had no `node_modules`, so `bun install --frozen-lockfile` ran once. It changed nothing tracked.

## Audit

Council in single-mode (Claude seat, haiku). Round 1: APPROVE, score 9, no problems. Gemini: n/a. GPT: n/a. Minor problems declined: 0.

## Skipped gates

CI (steps 6 and 7) is left to the master. The commit gate was answered by the master's brief (commit always, no merge).
