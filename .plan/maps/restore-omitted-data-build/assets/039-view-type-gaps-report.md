# Add contests and farm harvests to the View type: decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| What type do the two members take? | the dex's own type, or a view type | `Dex['farmHarvests']` and `Dex['contests']`, as `View` does for `cooking` | agent |
| Add a CHANGELOG line? | yes, or no | no, both members are unreleased | agent |

## Audit

Council approved in round 1.

- `claude` (claude-opus-5-6): approve, 8.
  - Minor, fixed: the new test covered only the empty case. A second test now covers a group with contests and one with a farm.
- `gpt`: skipped. Copilot no longer lists `gpt-6.1-sol` (it lists only `default`), and the call failed twice.
- `gemini`: skipped. Its weekly quota is used up.

No problem was declined.

## Checks

- Full test suite: 2271 passed, 13 skipped, 0 failed. It ran before the second view test was added; `tests/client/view.test.ts` then passed on its own (47 tests).
- Type check and `bun run docs:check` pass.
- No live build was run.
