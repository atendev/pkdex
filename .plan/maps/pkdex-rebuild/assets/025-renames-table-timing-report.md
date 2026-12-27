# Renames table timing: decision report

Ticket: [Renames table timing](../tickets/025-renames-table-timing.md). Grilling log: [025-renames-table-timing-grilling.md](./025-renames-table-timing-grilling.md). Mode: auto. The main thread wrote each question and a recommendation, and a sonnet grilling subagent decided. The audit ran in single mode with one Claude seat (haiku). The Gemini and GPT seats did not run.

## Outcome

There is no conflict between the two Answers. 015's semver rule stands. Its timing changes: `data/renames.json` ships from `0.2.0`, starting empty, and is no longer a separate 1.0 gate. The client follows the table, and the bump detector exempts covered IDs and the per-ID files keyed by them.

## Decisions

| # | Question | Options | Choice | Decided by |
|---|---|---|---|---|
| Q1 | Do 006 and 015 conflict? | A no conflict, since 006 excluded an ID freeze; B 006 wins; C 015 wins | A | grilling subagent accepted the recommendation |
| Q2 | When does `renames.json` first ship? | A from `0.2.0`, empty; B only at the 1.0 run; C at the first curated rename | A, and 1.0 no longer waits on the table | grilling subagent accepted |
| Q3 | What makes a listed rename non-breaking? | A the client follows the table; B data only, consumers migrate; C no exemption | A, with single-hop lookup, flattened chains, and failures on missing targets or reused IDs | grilling subagent accepted and added details |
| Q4 | Where do entries live, and who flattens? | A a curated file in the 12.4 format, flattened by the build; B a hand-flattened ship file | A, and the build also fails on a cycle | grilling subagent accepted and added the cycle check |
| Q5 | Checks and entry lifecycle | A check a new entry against the baseline ID list, append-only; B no check | A, reworded so entries are append-only except when a reused old ID forces removal, which counts as breaking | grilling subagent accepted and corrected the wording |
| Q6 | Do records carry old IDs? | A no, the table only; B `previousIds` | A | grilling subagent accepted |
| Q7 | Detector exemption scope | A exempt covered IDs and their per-ID paths; B exempt the ID diff only | A, with the per-ID path patterns derived from the layout | grilling subagent accepted and added the derivation |
| Q8 | Client scope | A every call taking an entity ID resolves through the table; B `get` only | A, where an uncovered miss gives `undefined`, `record.id` is the only marker, filter values resolve, and lazy loading costs one CDN fetch | grilling subagent accepted and added details |
| S1 | Do appearance keys get table entries? | covered or not | Not covered. Appearances are pairs, and a forme rename carries them. This keeps clear of Default appearance identity, which runs in parallel. | main thread scoping |

## Answers and spec sections changed

- 015 gets two `Superseded by` notes: on its IDs paragraph and on its version-numbering line. 006 is unchanged.
- spec.md 16.1 drops the table as a 1.0 gate. 16.2 gets the full table rule. 16.3 items 3 and 4 get the exemptions.
- Dependent lines change in 5.7 (Excluded gloss), 13.2 (layout entry), 14.3 (client lookup bullet) and 15.2 (README item 6).
- 19.4 marks C2 resolved and drops the layout gap.

## Audit

- Round 1: APPROVE, score 8, two minor problems. (1) The no-conflict reading rested only on the grilling summary. The fix quotes 006's grilling Q11 option B and cites 006's Stability hand-on. (2) The first release has no baseline for the entry check. The fix says the first release's curated file must be empty.
- Round 2, the confirming round: APPROVE, score 8, one minor problem, which was declined.

## Declined minor problems

- Round 2: the seat said the main thread's rebuttal overstated 006 as "expecting" a table at 1.0. Declined, because that wording was only in the rebuttal sent to the auditor. The committed Answer says 006 "left whether 1.0 adds a renames table to the release ticket", which matches 006's text.

## Skipped gates

- The commit gate question was skipped on the master's instruction, so the change was committed without asking. The master merges.
- CI (runner steps 6 and 7) was skipped on the master's instruction. The repo has no test CI, and no workflow was started.
