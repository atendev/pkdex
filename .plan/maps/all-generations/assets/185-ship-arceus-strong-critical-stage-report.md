# Ticket 185: the Strong style's critical hit stage

## Result

The 15 Legends: Arceus moves with a high critical-hit ratio have `styles.critRatio` `{ agile: 2, strong: 3 }` in their `legends-arceus` history, beside a top-level `critRatio` of 2. A fixture build shows exactly these 15: Air Cutter, Ceaseless Edge, Cross Poison, Dire Claw, Dragon Claw, Esper Wing, Leaf Blade, Night Slash, Psycho Cut, Shadow Claw, Slash, Spacial Rend, Stone Axe, Stone Edge, X-Scissor.

## Decisions (all by the implementer, unconfirmed by the user)

| Question | Options | Choice and reason |
|---|---|---|
| What the field holds | the stage (+2); `critRatio` (stage + 1); a percent | `styles.critRatio`, stage + 1, so it compares with the top-level `critRatio` |
| Agile style | Strong only; both | Both, under ticket 170 rule 2: the build writes the page's Standard fallback |
| Gate | none; beside a top-level `critRatio` | Beside a top-level value, ticket 170 rule 1, held by `arceus-effects:styles` |
| Serebii veto | none; Strong rate on the per-move page | Veto: stage 2 is 50%. The pages give 50% on 11 of the 15, so nothing is vetoed. The other 4 rest on Bulbapedia alone |
| Standard value check against the page | add; leave | Left as before: the top-level value keeps its own sources (tickets 114 and 171), and all 15 agree |
| Cache keys | keep; bump | Bulbapedia move pages version 4, Serebii move effects v3, so a real build refetches both |
| Source rules | new approval; existing | No new page. One more number from the 153 approved Serebii pages, noted in ADR 0005 |

## Verification

Fixtures refreshed from the live pages: the only changed fields are `critStage` (15 rows) and `strongCrit` (11 rows). `bun test tests`: 1741 pass, 12 skip, 0 fail. `typecheck`, `build:fixtures`, `compile`, `docs:check` and `release fingerprint --check` pass. A full real build was not run. CI was not run (billing).

## Audit

`APPROVE` in round 1, single mode (claude haiku), score 8; gemini skipped (weekly quota used up), gpt skipped. Deslop made no changes.

Declined minor problems:

- The `as ByStyle | undefined` in `styleValues`: a null-preserving map of a 3-tuple is a 3-tuple, and TypeScript widens it to an array.
- A Strong ratio other than 2 or 3 beside a Serebii rate is vetoed: nothing can reach it today, and dropping an incomparable value is the safe side.
- The gate test counts only Strong ratio 3 and not the veto: unit tests cover the veto and the Agile value.
