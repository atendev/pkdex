# Check missing-value markers inside stat and battle rules: decision report

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| How to make the check read the lists | treat both files as one record; walk arrays generically inside the row loop | treat them as one record, the way `eateries` already is | agent |
| How to name these files in a finding | `statRules "undefined"`; the output name alone | output name alone, for `eateries` too | agent |

## Audit

Council round 1: approve.

- claude (claude-opus-5-6[1m]): 10, no problems.
- gpt seat: 10, no problems. `gpt-6.1-sol` is no longer offered, so the seat ran on GitHub Copilot's `default` model, which reported its model as unknown. It may not be a GPT model.
- gemini: skipped, weekly quota used up.

Declined problems: none.

## Checks

- `bun test tests`: 2275 pass, 12 skipped, 0 fail.
- `bun run typecheck`: pass.
- `bun run docs:check`: pass, after `tsc -p tsconfig.build.json`. `bun run compile` needs built data, which this checkout does not have.
- Not run: a live build.
