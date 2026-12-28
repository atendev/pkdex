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
