# Ship Hyper Berry donut values: decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| The ticket says the Hyper Berries are not items. They are. | Add build code; or confirm and lock the behavior | Confirm, add a golden record, fix stale text | agent |
| How to prove the values ship | Full build; or the item step alone | The item step (`--only items-history`, offline). The full build stops in the trainers step. | agent |
| Golden test on trimmed rows lacks a `baking-only` category | List the record as full-build only; or add a row in the test | Add a row, so the tests check it | agent |

## Problem found, not fixed here

A full build on a cache from 2026-12-31 plus the pages fetched today (2027-01-01) fails: `trainers: tables/trainer-ids.json does not number 1 battles, such as phenac-city-miror-bpeon-trudly`. The table holds another version of that battle, so the Bulbapedia page has likely changed.

## Audit

Council round 1: APPROVE. Claude (claude-opus-5-6) 8, GPT (Copilot default model) 9. Gemini skipped: weekly quota used up. `gpt-6.1-sol` is no longer listed, so the Copilot default sat in its place.

- Fixed (minor): `docs/limitations.md` said donut values rest on Bulbapedia alone.
- Rebutted (minor): `docs:check` failed in the reviewer's checkout only because the temporary `data/` and `dist/` had been removed.

Checks: `bun test tests` 2283 pass, 13 skip, 1 fail, which was the golden test and then passed on rerun with the cooking tests; type check and `docs:check` pass.
