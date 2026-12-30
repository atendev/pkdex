# Fill encounter holes in older games: decision report

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| What is a hole? | area and game; area, game and method | An area, game and method PokeAPI has no row for | auto mode |
| Are "Tall grass", cave and sand new spots? | yes; covered by `walk` or `rough-terrain` | Covered | auto mode |
| A spot with several tables summing past 100 | ship all; pick one; leave out | Left out | auto mode |
| How does a row find its area? | guess; heading, else main or only area, else leave out | Heading, else main or only area, else left out | auto mode |
| DexNav, Island Scan, ally and gift tables | ship; leave out | Left out | auto mode |
| How are differences compared? | species only; species, levels and rates by time of day | Species both ways, levels, and rates by time of day. Rates are skipped where the page splits a spot into tables | agent, after audit |
| Coverage notes for X and Y | say rows were added; keep the old note | Old note, since no row was added | agent |

During the first session the shell guard held one edit command, and the user chose Run it.

## Audit

Council with the Claude seat only (claude-opus-5-6). Gemini was skipped (5-hour quota 7%), GPT was skipped (17 Copilot credits).

| Round | Verdict | Problems |
| --- | --- | --- |
| 1 | disapprove, 6 | Level and rate differences unreported; no test for 28 Solaceon rows; four coverage notes overstated. All fixed |
| 2 | disapprove, 6 | Day and night rates compared without their time. Fixed |
| 3 | approve, 9 | none |

## Minor problems declined

- The catch pages in the test fixture have no rows, and the trial used every forme as the roster. The fixtures' location data is trimmed, so real rows would not join. Unit tests cover the logic, and the roster check can only remove rows.
