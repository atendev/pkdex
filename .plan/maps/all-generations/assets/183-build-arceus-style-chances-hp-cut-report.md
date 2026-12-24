# Ticket 183: Arceus style chances, shares, turns and `hpCut`

## Result

Built as ticket 170's Answer says. Fixture build counts equal rule 5: chance 46, drain 3, recoil 7, heal 4, `hpCut` 4, `styles.hpCut` 3, turns 75. Serebii vetoes only Draining Kiss `drain`, Head Smash `recoil` and Rest `heal`, as before. On refetch the one changed Bulbapedia row is Struggle (25, none, none).

## Decisions (all by the implementer, unconfirmed by the user)

| Question | Options | Choice |
|---|---|---|
| Where the logic lives | new module; `arceusNumbers.ts` | `styleValues` and `hpCutValue` in `arceusNumbers.ts` |
| "The build fails otherwise" | by construction only; a check | `checkArceusStyleValues`, an error finding |
| A 0% value | ship; leave out | Leave out and report (only Iron Tail has one) |
| Strong `hpCut` veto | none; by a Serebii Strong share | By a Serebii Strong share; no page gives one for a cost |
| Cache keys | keep; bump | Serebii effects v2, Bulbapedia move pages version 3, so a real build refetches both |
| `HpCut` now reachable from `Move` docs | exempt; add `@source` | `@source bulbapedia` |

## Verification

`tsc` clean. Full tests: 1728 pass, 12 skip, 1 fail (an assertion that a standard overlay refuses `hpCut`); it was fixed and `tests/schema/overlay.test.ts` rerun passes. The full suite was not rerun after that one-line test fix.

## Audit

Approved in round 1, single mode (claude haiku), score 8; gemini skipped (weekly quota used up), gpt skipped (17 Copilot credits). Deslop made no changes.

Declined minor problems:
- `styleValues` drops a 0% of any field, not only a chance: no current move hits it for another field, and the build report would list it.
- The limitations test matches move names by substring: the 20 names equal the 20 turn omissions in the build report.
