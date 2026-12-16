---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797405382
assets: []
---

# Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia

## Question

The user held the Serebii BDSP route pages (rates and levels, about 75 pages) earlier. Bulbapedia has one page per route (Sinnoh Route 201 and so on) and a Grand Underground page. Read them with the 5 second delay (a full pull is about 90 requests, so plan for 8 minutes of waiting), compare against PKHeX's wild level rows for the two games, and fill `Encounter` rows (method, rate, level range, version) where the two agree and PKHeX has the species. State what the pull covers and what the Grand Underground page adds, and whether a source disagreement means a conflict entry.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.


## Handoff

Branch `t3/fill-bdsp-route-encounters-3` (cut from `219f117`), tag `wfm-all-generations-127-1797405382`. Fourth thread's start state. Audit round 0, no council run, deslop not run. Thread 3 hit the 150k context limit after finishing the build.

**Do not run `bun run build`, and send no Bulbapedia request.** `.cache/sources` here (gitignored) holds all 94 Bulbapedia pages, copied from `/home/aten/.t3/worktrees/pkdex/t3-0b190831-12be290b5f2c2f9f/.cache`. 6 stray requests were made in thread 2 (reported in the report file).

Done and committed: everything in the build, tests, fixture (`tests/fixtures/pipeline/bulbapedia.json.gz` holds the 4 old pages and the 88 BDSP ones; not the Arceus and Z-A moves pages, which change the moves goldens), regenerated README and limitations regions, ADR 0005 update, `docs/limitations.md` section, `docs/maintaining.md` note, and the decision report `.plan/maps/all-generations/assets/127-bdsp-route-encounters-report.md` (its "Minor problems declined" line is still a placeholder). Typecheck clean. `bun test tests`: 1609 pass, 1 fail (`api/pkdex.d.ts`, needs a real `data/` build, not caused by this ticket), 11 skip. `build:fixtures` 0 errors, `docs:check` ok. Do not leave a `data/` folder behind (`rm -rf data`): it breaks the real-build tests.

Left, in order: (1) run `deslop` on the diff against `wayfinder/all-generations-master` (about 20 files; `git diff` shows 338 deletions, check they are from the regenerated regions and the page-list test and not a base mismatch); (2) council audit, up to 5 rounds, judging against the ticket's question and the report; (3) fill the report's declined-problems line; (4) run the Timing close (`python3 -I ~/.claude/skills/wayfinder-runner/wf-time.py close --slug all-generations --ticket 127 --name 'Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia' --ticket-file <this file>`), delete this section, commit, push without force, open a PR against `wayfinder/all-generations-master` and link it; (5) return DONE with the Decisions line: BD and SP ship 2300 encounter rows (1151, 1149) from Bulbapedia, checked against PKHeX; Grand Underground ships none; a PKHeX miss drops the row with no conflict entry; both games `partial` with `wildLevels` own.

Surfaced tickets to return: Great Marsh daily rates (3/32) and the Honey Tree rows, not shipped; 30 pages with no PokeAPI area (the 14 Grand Underground biome caves and Oreburgh City, Floaroma Town, Snowpoint City, Old Chateau, Lake Verity, Snowpoint Temple, Solaceon Ruins, Oreburgh Mine, Maniac Tunnel and others) would need PokeAPI areas.

Read first: the report file, `scripts/history/bdspEncounters.ts`, `tests/history/bdspEncounters.test.ts`.

Last child thread: thread:delegated-task:command%3Amcp%3A1f20ed8c-9318-43c2-a5b1-6d301d1d4765%3Adelegate-task%3A10a880f9-36dd-4760-b11c-09167986c8fa | branch t3/fill-bdsp-route-encounters-3 (sha 0b7dbf1). Needs a split: four handoffs. Left: deslop, council audit, declined-problems line in the report, Timing close, PR against wayfinder/all-generations-master. Built and committed (12 commits, +993 -338, 2300 BD/SP rows from the fixture build, 1609 tests pass, 1 fails on `api/pkdex.d.ts` until a real `data/` build). Unmerged and unaudited.
