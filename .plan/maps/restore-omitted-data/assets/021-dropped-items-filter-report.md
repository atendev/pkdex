# Decision report: Items the positive-number filter drops

Auto mode. Research done by the runner thread itself, as the parent thread asked, with no separate research subagent.

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Add Berserk Gene (0)? | add to `items`; keep out | add | agent, auto mode |
| Add Crucibellite (-1) and Vile Vial (-2) to `items`? | add; keep in `dex.cap.items` only | keep in `dex.cap.items` | follows ticket 010 |

## Audit

Council round 1: claude (claude-opus-5-6) APPROVE 8, gemini (gemini-4-neon) APPROVE 8. gpt skipped: Copilot credits 17, at or under 20.

Three minor problems, all fixed, none declined:

1. The text said ticket 010 "ships" the CAP items. It only decides them (claude).
2. The answer left out that Mewtwo's held item data is never used (claude).
3. The build steps missed the notes in `tables/held-item-coverage.json` (gemini).
