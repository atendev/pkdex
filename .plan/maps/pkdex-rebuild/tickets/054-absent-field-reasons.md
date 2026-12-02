---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---

# Rewrite absent-field reasons without spec citations

## Question

Surfaced by [Implement the public docs set](./037-public-docs.md). `exceptions/absent-fields.json` reasons cite `spec N` sections, which the shipped limitations page must not show, so `scripts/docs/regions.ts` filters them through a `publicReason` function. Rewrite the reasons as self-contained prose (keys unchanged), then drop the `publicReason` filter. Do not change which fields are absent.

Done: no reason cites a spec section, the filter is gone, the generated limitations page is unchanged in meaning, and tests, `tsc` and `docs:check` stay green.

Timing: wall 1m, active 1m, user 0s, wait 0s, blocked 0s | implement 53s, audit 39s (1 round) | tools 24 (4 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 91k | cost $0.73 sonnet-5-5 + $0.01 haiku-5-5

## Answer

Every reason in `exceptions/*.json` is now self-contained prose. The `(spec N)` and `(licensing asset 003, spec 3.2)` parentheticals were deleted from 237 entries across six files, so the text equals what `publicReason` used to render and `docs/limitations.md` is byte-identical. Keys, dates and entries are unchanged, and which fields are absent is unchanged. `publicReason` and its four call sites are gone. A test now fails on any reason that cites a spec section or a licensing asset. `bun test` (553 pass), `tsc` and the `docs:check` steps that run without a built `data/` tree are green. The `ts snippets typecheck` step needs `dist` from a data build and was left to CI. Report: [054-absent-field-reasons-report.md](../assets/054-absent-field-reasons-report.md).

Excluded: hand-writing new prose per reason (no gain, risks a meaning change) and limiting the pass to `absent-fields.json` (the filter also covered `sprite-gaps` and `text-redactions`).
