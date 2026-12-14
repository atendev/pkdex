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

Branch t3/fill-legends-arceus-styles-1 (from 25e7607), pushed? no: push when done. Last audit round 0; no council run yet. Usage limit waived by the user. Context limit hit near 135k.

All building is DONE and committed (wip:): design, rule, extractors, overlay wiring, zod schema, mechanic table, missing.ts, docs:schema, api-report, golden (--fixtures), fingerprint, tests (tests/history/arceusStyles.test.ts, 1585 pass, typecheck clean), docs (limitations "Style values" section, maintaining, CHANGELOG, LICENSE-DATA, ADR 0005 update, gaps.md row).

Real-data check DONE (real builder, cache copy in scratchpad; Bulbapedia rev 4682828, 177 rows; Serebii 148 mastery tables): 0 power/accuracy conflicts. Of 153 Arceus-group moves: 133 ship styles (126 agile, 133 strong, 126 strong power, 7 strong accuracy `always`), 3 no-source (Spikes, Stealth Rock, Double Hit: standard power/accuracy already no-source), 17 none. 7 status moves have Bulbapedia-only Strong accuracy (Dark Void, Hypnosis, Poison Gas, Poison Powder, Sleep Powder, Stun Spore, Thunder Wave). Real-build golden check shows 10 `golden:moves` diffs for Arceus-group moves: they pre-exist (effects ailments etc. and Z-A overlays differ from the fixtures-built golden), not from styles. Real build also fails 5 `presence:22` errors from the stale Dec-10 PokeAPI cache: unrelated. docs:check snippets fail only for missing dist.

Left, in order:
1. printf 'wft audit 1'; council-audit (read ~/.claude/skills/council-audit/SKILL.md) on the ticket Question, Done when (none listed: use the Question), map Notes/Decisions, the diff `git diff origin/wayfinder/all-generations-master...HEAD`. Fix up to five rounds.
2. Write .plan/maps/all-generations/assets/123-arceus-style-values-report.md (decisions: field shape per-style under Move.styles, Agile accuracy has no field, speed values not shipped, strong acc 0 skipped / 101 = always, no-source where sources disagree, source order bulbapedia > serebii, status Strong accuracy single-source). Commit.
3. Push (no force); PR against wayfinder/all-generations-master, link it.
4. Timing close, resolution in ticket (delete this Handoff section), commit, push. Return DONE with Decisions line and surfaced ticket "Arceus style speed values | task | blocked-by 123".
