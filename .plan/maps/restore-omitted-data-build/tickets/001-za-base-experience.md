---
type: task
blocked_by: []
assets: [../assets/001-za-base-experience-report.md]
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

- [x] No shipped Z-A base experience differs from the game table, and `CHANGELOG.md` names the fix.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Both Z-A groups now read `baseExperience` from PKHeX's `personal_za`: 88 values corrected and 49 new Megas filled, top-level value included. The build fails when a value differs from the parts in the za-textport dump. Choices and audit: [report](../assets/001-za-base-experience-report.md).

Why: the za-textport dump holds only the parts of the value, so the build had shown the number of an older game (ticket 013 of the decision map).

Excluded: reading any other Z-A field from `personal_za`.
