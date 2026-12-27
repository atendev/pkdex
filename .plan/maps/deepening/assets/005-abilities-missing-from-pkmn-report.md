# Decision report: abilities `@pkmn` lacks

Audit: APPROVE in round 2, single mode (haiku), claude 8, gemini skipped (weekly quota used up), gpt skipped (17 Copilot credits). Commit gate: not asked, the master's brief says to commit every time. CI: skipped, the master runs it.

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Add a task ticket to fix the ability writer? | add one / add none | None. The eight abilities that keep the snapshot are generation 9 `Future` entries, where the item writer also keeps it, and the kept value equals `@pkmn`'s. | main thread, approved by the claude seat |
| Do the eight count as "hitting this"? | yes, ticket it / no, the difference is only below generation 9 | They reach the keep path but not the path where the two writers differ. Round 1 asked for this to be said plainly. | claude seat, then main thread |
| Add a `no-source` branch or a test now? | ticket / leave | Leave. No ability can reach it today. | main thread |

Declined minor problems, round 2:

- Group reach and the 8 of 228 count come from trimmed fixtures. The research file says so, and the answer does not rest on them.
- The seat did not re-read `abilityOverlays.ts`. The main thread read it: line 30 is `if (!entry) continue`, with no `no-source` branch.

The `deslop` skill was not run: the diff has no code.
