# Decision report: Decide how evolutions work per game

Auto mode. The main thread wrote the questions. A grilling subagent on `sonnet` answered them over three rounds. A single-seat council audit (`haiku`) approved in round 2 with a score of 8. The repo defines no ticket loop of its own, so the runner's gates applied.

## Evidence the main thread gathered

- Shipped data: 549 evolutions, 653 methods, 643 with one version-group tag. Yellow, crystal, emerald, platinum, HGSS, B2W2 and FRLG have no tags.
- All 53 methods tagged `scarlet-violet` are PokeAPI defaults. The defaults also include Runerigus at Dusty Bowl, 12 region rows, Wyrdeer's agile-style move, Sirfetch'd (`@pkmn` Gen 9 marks it `Past`) and Meltan candies.
- The rule "a group's own rows are its complete list" holds for Legends: Arceus (18 edges, such as Scizor by trade), Leafeon, Glaceon and Magnezone before Sword and Shield, Crabrawler in Sun and Moon, Sylveon in X and Y and Kubfu in Isle of Armor. It fails for Feebas in ORAS, where the black-white Prism Scale trade also works.
- The raw PokeAPI Milotic trade rows hold `held_item_id` 580 (prism-scale) and 537 (meteorite). The 537 row is the one tagged BDSP.
- `@pkmn` Gen 9 evolution fields are stale. Sylveon cites affection, Probopass a magnetic field, Overqwil and Wyrdeer the PLA styles.
- Champions has no PokeAPI evolution row, and the Champions mod has no species data.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | What does a per-group lookup return? | Nothing new; derived view with evidence; full inferred list; curated table | Derived view: edges filtered by status, methods marked by evidence, no claim where no source speaks | Main thread recommended, grilling subagent accepted |
| 2 | Which edges are in group G? | Both ends present, then mod pruning; only tagged edges; all edges | Both ends present, then mod pruning; `unknown` stays unknown | Grilling subagent accepted |
| 3 | Method evidence labels | recorded / snapshot / unrecorded; add `superseded`; two labels | Round 1 took three labels. Round 2 dropped `snapshot` once data showed defaults are not Scarlet and Violet facts. Final: `recorded: boolean` | Grilling subagent, revised in round 2 |
| 4 | Stored or derived? | Derived plus a stored pruning list; per-group files | Derived; one new stored field, the per-edge list of groups where a mod drops the edge | Grilling subagent accepted |
| 5 | Rename `versionGroups`? | `recordedIn`; keep | `recordedIn` | Grilling subagent accepted |
| 6 | What happens to `current`? | Rename to `isDefault`; keep name; drop | `isDefault`, naming no game. Supersedes the rebuild's "Gen 9 snapshot method" wording | Grilling subagent accepted |
| 7 | New checks | Pruning vs recorded conflict and recorded references must not be absent; none | Both; `unknown` references pass | Grilling subagent, with the `unknown` caveat |
| 8 | Feebas Meteorite row | Drop list with upstream link; ship and rely on checks; gap note only | `exceptions/evolution-source-errors.json`, keyed by exact row; the build fails when a listed row disappears upstream | Grilling subagent, with both cautions |
| 9 | Groups without evolution | `evolution` mechanic key; presence only; hard-code | `evolution` key in 006's record. Champions is `not-in-sources`, so its edges are `unknown` | Grilling subagent accepted |
| 10 | Mechanic citation | 006's generation check and rule 5; own tagged rows only | `Dex.forGen(n)` has species with a `prevo`; side games by rule 5. Precedence: mechanic, then presence, then pruning | Grilling subagent accepted (round 3) |
| 11 | Vocabulary | Add "Recorded in" and the `isDefault` note; none | Both added to `CONTEXT.md` | Grilling subagent accepted |
| 12 | Gap rows | Widen one row; one row per group | Widened to every group, Scarlet and Violet included; a new Champions row | Grilling subagent accepted |

## Audit

- Round 1: DISAPPROVE, 6. Blocking: the drop list contradicted "every PokeAPI row ships". Fixed by stating that it narrows that rule and is a new kind of exception. Minor: there was no result for a present edge with nothing recorded (fixed, Bulbasaur to Ivysaur in yellow). Minor: examples were not in the evidence (rebutted with the research line and data rows). Minor: the cross-check and the Champions reason were uncited (rebutted with rebuild line 53; Champions now cites 006's rule 5 and the mod record).
- Round 2: APPROVE, 8.
- Declined minor problems:
  - Sirfetch'd and the Meteorite ids are uncited in the ticket. Declined, because this report records the evidence.
  - Champions "known to lack evolution" is outside knowledge. Declined, because the decision rests on rule 5 and the on-record evidence, not on that phrase.

## Skipped gates

Auto mode skipped the user interview. The master's brief made the commit gate automatic.
