# Sprite model: decision report

Ticket: [Sprite model](../tickets/010-sprite-model.md). Run in auto mode as a child of wayfinder-master. The main thread wrote the questions and recommendations. One `sonnet` grilling subagent made each decision. The council ran in single mode (Claude seat on `haiku`). Facts and the round-by-round log are in [010-sprite-model-grilling.md](./010-sprite-model-grilling.md).

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| Q1 | Source of truth and hosts | PokeAPI only; PokeAPI plus Showdown fill; Showdown primary | PokeAPI only. Showdown, pokesprite, pokepast.es and phms are dropped | grilling subagent, accepting the recommendation |
| Q2 | Fallback policy | never record a missing label; fill and flag; silent fallback | Never record a missing label. Precedence is an explicit caller or client API choice that reports what it returned | grilling subagent, accepting |
| Q3 | Item sprites | keep from PokeAPI item rows; drop; keep pokesprite | Keep, one `default` sprite per item from PokeAPI. Which items exist goes to 018 | grilling subagent, accepting |
| Q4 | Existence rule | key non-null AND in pinned tree; key only; tree only; HEAD requests | Both must hold. Disagreements are dropped and reported | grilling subagent, accepting |
| Q5 | What is stored | absolute URLs; repo paths; stem per (set, variant) plus a table | Stem plus a checked-in folder and extension table, with a build equality check. The sprite commit ships as provenance | grilling subagent, accepting |
| Q6 | Default base URL | pinned raw GitHub default, overridable; none; `master` | Pinned default, overridable, offered by the client API and never stored | grilling subagent, accepting with that condition |
| Q7 | Sprite subjects | forme and appearance rows, no borrowing; borrow the default forme; species only | Forme from its `pokemon` row, appearance from its `pokemon-form` row, no borrowing | grilling subagent, accepting |
| Q8 | Gap policy | fail unless listed; report only; ship empty | Fail unless listed in a sprite-gap list with a reason | grilling subagent, accepting |
| Q9 | Vocabulary | PokeAPI keys verbatim; pkdex sets and variants; old enums | pkdex sets and variants (facing, shiny, female). An unmapped key fails the build | grilling subagent, accepting and adding the unmapped-key check |
| Q10 | Which sets ship | all; current-gen subset | All, icons included | grilling subagent, accepting |
| Q11 | Crosswalk split targets | one named owner; all share; first target | One named owner, otherwise every target is a gap | grilling subagent, accepting |
| Q12 | Build checks | proposed list | Accepted, plus a check that the named owner is a split target | grilling subagent, accepting and adding the check |
| Q13 | Pin update | pin HEAD each rebuild; manual pin; `master` | Pin HEAD at fetch time, one SHA per release | grilling subagent, accepting |
| Q14 | @pkmn `spriteid` | unused; ship as a source ID | Unused. The ID scheme line on sprite keys should say PokeAPI only | grilling subagent, accepting |
| Q15 | CONTEXT.md terms | five proposed terms | Sprite, Sprite set, Sprite variant, Sprite gap, Sprite commit | grilling subagent, accepting. Main thread wrote them |
| Q16 | Item sprite gaps | follow the forme rule once 018 decides; report only; same rule now | Follow the forme rule. 018 decides fail or report | grilling subagent, accepting |
| Q17 | Game set naming | narrowest game record plus link; folder names; merged gold-silver | Version group ID, or version ID for `gold` and `silver`, with a game link. Every link must resolve | grilling subagent, accepting and adding the link check |

The main thread found the Q17 issue after round 3. PokeAPI's `gold` and `silver` folders sit inside one version group, so the round 2 naming rule could not hold. The main thread asked about it in a fourth round instead of patching the rule itself.

## Audit

- Round 1: APPROVE, 8. Three minor problems.
  1. The answer suggested `@pkmn/img`, which hotlinks Showdown. Fixed. The suggestion is gone, and the answer names the hotlink as a consumer risk.
  2. The ID scheme ticket still says sprite keys come from @pkmn `spriteid`. Declined, because this run writes only its own ticket file. The master should correct that line.
  3. The answer didn't say whether a key and tree disagreement fails the build. Fixed. The build drops and reports the entry, and the forme still fails check 5 if it is left with no sprite at all.
- Round 2: APPROVE, 8. The only problem listed was the declined item 2.
- The Gemini and GPT seats did not run (single mode).

## Skipped gates

- Commit gate. The run committed without asking the user, as the master's brief directs.
- CI. Not run. The repo has no test CI, and the master runs CI on the merged batch.
