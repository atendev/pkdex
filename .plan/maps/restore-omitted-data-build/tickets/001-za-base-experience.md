---
type: task
blocked_by: []
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-28T09:18:00Z
---

# Fix the 88 wrong Z-A base experience values

## Question

Read `baseExperience` for `legends-za` and `mega-dimension` from PKHeX `personal_za`. Fill the 49 new Megas, top-level value included. Correct the wrong comment in `scripts/history/pkhexSource.ts`.

Implements: [Battle values and rules to add](../../restore-omitted-data/tickets/013-battle-values-rules.md). Read their Answers. Do not reopen them.

## Tests

- Alakazam reads 250 and Aggron 265 in `legends-za`; Aerodactyl reads 181.
- Over the 514 mapped formes the built value equals `personal_za`: 88 corrected, 49 filled.
- The build fails when `ceil(base stat total x 0.2, 0.35 or 0.5 by stage) + addend` from the za-textport dump differs.

## Done when

- [ ] No shipped Z-A base experience differs from the game table, and `CHANGELOG.md` names the fix.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/fix-za-base-experience-values`, code in commit 1c64a4e (`wip:`). Base: ebef891.

**Done.** Code, tests, fixtures (only `pkhex` and `zatextport`), exceptions reasons, CHANGELOG, NOTICE, LICENSE-DATA, limitations, ADR 0005. 1782 tests pass, type check clean, `docs:check` passed before the last type-only fix. A full build passed: 514 formes equal `personal_za` in both groups; against a build of ebef891 the only value changes are 88 corrected and 49 filled, plus the two groups' `granularity`.

**Left, in order.** 1. `bun run docs:check`. 2. Deslop the diff against ebef891. 3. `council-audit`, round 1 (none run). 4. Decision report at `assets/001-za-base-experience-report.md`, resolution, push, return `DONE`.

**Decisions.** Only base experience is read from `personal_za` (its own `zaBaseExp` table, not a `PKHEX_GAMES` entry), so za-textport still supplies every other Z-A field. The 49 exceptions entries stay, reworded: the absent-field check runs before the fill. `manifests/source-manifest.json` got only the `personal_za` hash, by hand. No `map.md` edit (child).

**Notes.** A full build here used a copy of the main checkout's `.cache/sources`, which has old sprites: restore `manifests/` and delete `data/` afterwards, or one real-client test fails.

**Read first.** `git diff ebef891`, `../../restore-omitted-data/tickets/013-battle-values-rules.md`.
