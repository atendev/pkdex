---
type: task
blocked_by: [121]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Fill Legends: Arceus Agile and Strong style values

## Question

The schema has no style dimension, so the Agile and Strong power, accuracy and speed values of Legends: Arceus moves have no place. Bulbapedia's List of moves in Pokémon Legends: Arceus and Serebii's move mastery page give Standard, Agile and Strong power and the accuracy of Strong. Design the smallest field (a per-style value under the move's Arceus history), add it, fill it, and check Bulbapedia's Standard values against the shipped Arceus power and accuracy (Serebii and PKHeX) on every move.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Handoff

Branch `t3/fill-legends-arceus-styles-2` at HEAD (pushed, PR open against `wayfinder/all-generations-master`). Usage limit hook blocks every Claude seat until 2026-12-14T09:30:00Z. `Limit reset: 2026-12-14T09:30:00Z`.

Done: build, tests (1586 pass, typecheck clean, docs:schema and api-report regenerated), decision report at `assets/123-arceus-style-values-report.md`, council rounds 1 and 2 (round count used: 2, both gemini-only because the Claude seat was blocked; the GPT seat is out of Copilot credits, so the council is two-seat).

Audit state: gemini round 1 DISAPPROVE 6 (2 blocking, 2 minor), all fixed or rebutted in c558711 and the commit before it; gemini round 2 APPROVE 9, one minor (CHANGELOG wording) fixed. The claude seat has not sat yet.

Left, in order:
1. After the reset: council-audit round 3, auto mode, claude seat only needs to sit (the gemini approval is on the current work except the CHANGELOG line). Brief it with the full diff `git diff origin/wayfinder/all-generations-master...HEAD -- . ':!.plan'` saved to a file, plus the ledger: round 1 problems (1 fixed by `readStyles` conflict on a damaging move with no Serebii row and an empty-cache throw; 2 rebutted: the check runs on every move with an Arceus overlay and a conflict ships `no-source`; 3 and 4 wording fixed). Fix its findings; up to rounds 4 and 5.
2. On APPROVE: fill the report's "Audit" section (rounds, scores, declined minors: none declined so far), commit, push.
3. Timing close (`wf-time.py close`), write the resolution into this ticket (delete this Handoff section), commit, push. Return DONE with the Decisions line and the surfaced ticket "Arceus style speed values | task | blocked-by 123".

Known, not this ticket: the real build fails 10 `golden:moves` differences on Arceus-group moves and 5 `presence:22` errors from a stale PokeAPI cache.
