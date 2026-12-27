# Ticket 160 decision report: Legends: Z-A cooldowns from the za-textport dump

Auto mode, no grilling subagent (a task ticket). The main thread (implementer) made the decisions and the council audited them.

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Keep any page check on the base cooldown? | keep the power or cooldown gate; dump only | Dump only (`WazaRecastTime`), like duration and range. The gate existed to vet the community page, which is no longer read for cooldowns | implementer |
| 2 | Variant cooldown and variant gate | move the variant gate too; change the cooldown source only | Cooldown from the dump. A variant still ships only where the page's power agrees with the dump's, and now also needs a shot table row | implementer |
| 3 | Bulbapedia's cooldown column | keep reading it; stop | Stop. `zaCooldowns`, `ZaTextport.recast` and the row's `cooldown` are removed | implementer |
| 4 | How to find moved values | compare the rules side by side on pinned data; full build | Side by side, old functions at HEAD against new ones. No full build | implementer |

## Values that move

None. Read on 2026-12-23 (dump commit as pinned, Bulbapedia revision 4682830): 340 base cooldowns, 340 Plus Move and 104 Rogue variants are identical under both rules, and the same 7 Rogue moves hold `no-source`. Bulbapedia got one `robots.txt` read and one API request, 5 seconds apart.

## Checks

`bun test tests` 1685 pass, 12 skip, 0 fail. Typecheck clean. Golden unchanged. `docs:check` passes all but the snippet typecheck, which needs a compiled `dist` (no real build data in the worktree). `tables/side-game-fields.json` is not regenerated (it needs a real build).

## Audit

Two seats (auto, two-seat: claude, gemini; gpt skipped, Copilot credits 17).

- Round 1: claude APPROVE 8, gemini APPROVE 9.
  - Declined (claude): the base power gate's removal is covered only by a one-off run. The ticket asks for the dump as source, unit tests cover the rule and the live read showed no difference.
  - Declined (claude): the comparison script is not in the repo. A one-off live read recorded in the ADR is the practice of ticket 135.
  - Rebutted (claude): removed exports might have other callers. `grep` finds none and `tsc` is clean.
- Fix after round 1: the main thread corrected two older Unreleased CHANGELOG entries that still described the Bulbapedia rule.
- Round 2: APPROVE. claude 8, gemini 10.
  - Rebutted (claude): the edited `### Added` entry might belong to a released section. `CHANGELOG.md` has one `##` section, `Unreleased`.

Skipped gates: requirements confirmation and the commit question (auto mode). CI is left to the master.
