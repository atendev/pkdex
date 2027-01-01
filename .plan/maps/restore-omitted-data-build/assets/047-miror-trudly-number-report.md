# Number the reordered Miror B. Peon Trudly team: decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| How to number the reordered team? | Correct the existing entry, keeping number 1; or add number 2, which renames the battle `...-trudly-2` | Correct the existing entry. It is the same battle, and `scripts/build/trainers.ts` says a corrected entry is edited in the table. | agent |

Proof of the reorder: the cached Bulbapedia pages of 2026-12-31 list the rematch team as Dusclops, Ariados, Machoke; those of 2027-01-01 list Machoke, Dusclops, Ariados.

## Audit

Council round 1: APPROVE. Claude (claude-opus-5-6) 8, GPT (Copilot default model) 10. Gemini skipped: weekly quota used up. `gpt-6.1-sol` is not offered, so the Copilot default sat in its place.

Claude's one minor point, that no fully passing test run had been shown yet, is fixed: the full rerun gave 2,312 pass, 1 skip, 0 fail.

No minor problems declined. No gates skipped. `deslop` does not apply: this is a one-line table change.
