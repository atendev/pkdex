---
type: task
blocked_by: [167]
claimed_by:
---

# Build the Colosseum absence of the 17 Shadow moves

## Question

[Decide whether the 17 Shadow moves leave Colosseum's roster](./167-shadow-moves-colosseum-roster.md) surfaced this. Build the rules for the build in its Answer, with the files its Surfaced section names.

## Handoff

Branch `t3/colosseum-shadow-moves-absence`, code at `0c3633b` (local, not pushed).

Done: all rules built, docs, changelog, gap row, CI fixture regenerated, tests. Typecheck passed; `bun test tests` 1719 pass, 0 fail (before a wording-only edit to `tables/presence-coverage.json`). Deslop run.

Audit: round 1 dispatched (auto two-seat: gpt skipped, Copilot credits). Claude (haiku) DISAPPROVE 6. Gemini cancelled at handoff, no verdict. Next is round 2.

Open problems:
1. blocking: no test proves the Shadow type is present in Colosseum (`tests/history/ciFixture.test.ts` checks only `introducedIn`). Fix: assert the view gives `types.get('shadow')` presence `present` in colosseum on fixture data.
2. blocking: "no cited presence facts". Likely rebuttal: the comment above the new ciFixture test cites XD-Code and Bulbapedia; `history-facts.json` reads history outputs only.
3. minor: `scripts/history/xdCode.ts`: `ShadowLists` was inserted between `XdCode`'s doc comment and the class. Move it above that comment.
4. minor: `extracts['shadow-moves']` key "unverified". Rebuttal: the `moves` step in `steps.ts` already reads it.

Left, in order: fix 1 and 3; council round 2; decision report at `assets/181-build-colosseum-shadow-move-absence-report.md`; timing close; resolution; delete this section; commit; push. No CI (master runs it).

Full offline build never finished: the copied cache lacked Bulbapedia and Serebii pages, and the live fetch was stopped. Say so in the report.

Read first: this file, ticket 167's "Rules for the build", `git diff wayfinder/all-generations-master --stat`.
