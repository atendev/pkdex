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

Branch `t3/fill-bdsp-route-encounters-3`, tag `wfm-all-generations-127-1797405382`. Fifth thread ended at the 150k limit. Merged `wayfinder/all-generations-master` (conflicts resolved, `bun test tests` 1616 pass, 0 fail, typecheck and `docs:check` clean). Deslop done: nothing to remove. Council: 2 seats (claude haiku, gemini-4-neon; gpt out of quota). **Rounds used: 2 of this attempt's 5.**

**Do not run `bun run build` or `build:fixtures`**: `build:fixtures` creates `data/` (breaks the `api/pkdex.d.ts` test; delete it) and regenerates `src/generated/encounters.ts` from a partial tree (restore with `git checkout origin/wayfinder/all-generations-master -- src/generated/encounters.ts`). The first thread-4 diff showed 338 deletions because commit ebaac3d had committed that regenerated file; fixed.

Council state: round 1 both DISAPPROVE 7. Round 2: gemini APPROVE 8 (one minor, fixed in a575267), claude DISAPPROVE 7 with one blocking: a level list "22, 24" ships as 22 to 24. Rebuttal (send in round 3, claude seat only): `minLevel`/`maxLevel` are documented as "Lowest level" and "Highest level" (docs/schema/location-area.md:35), not as every level in between; the choice is stated in docs/limitations.md and the build report; dropping the 60 rows loses data. The claude seat's minor (stale verification) is fixed. Gemini's rebutted minors: level-list counter counts source rows (declined); the two PKHeX level misses are not named (declined).

Left, in order: (1) round 3 with the claude seat (Agent haiku, brief per council-audit, diff since round 2 is `git diff e6ff06e..HEAD`), and gemini only if hunks change; (2) fill the report's "Minor problems declined" line (the two declined above, plus the claude/gemini level-list rebuttal outcome); (3) Timing close: `python3 -I ~/.claude/skills/wayfinder-runner/wf-time.py close --slug all-generations --ticket 127 --name 'Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia' --ticket-file .plan/maps/all-generations/tickets/127-bdsp-route-encounters.md`; delete this Handoff section; commit; push (no force); open the PR against `wayfinder/all-generations-master` and link it; return DONE.

Surfaced for the master: Great Marsh daily rates (20 rows, section "Changing Pokémon", no area; rate 3/32) | task; Honey Tree rows not shipped (19 rows, no area) | task; 18 Grand Underground biome caves and 6 dungeon pages (Old Chateau, Lake Verity, Snowpoint Temple, Solaceon Ruins, Oreburgh Mine, Maniac Tunnel) that PokeAPI splits by floor, plus 3 towns, Eterna Condominiums and Oreburgh Mining Museum, have no mapping | task. Decision line: BDSP fill ships 2300 rows (BD 1151, SP 1149) from 58 mapped pages, PKHeX-checked on species and levels, rates Bulbapedia-only.

Read first: the report file, `scripts/history/bdspEncounters.ts`.

Last child thread: thread:delegated-task:command%3Amcp%3A1f20ed8c-9318-43c2-a5b1-6d301d1d4765%3Adelegate-task%3A10a880f9-36dd-4760-b11c-09167986c8fa | branch t3/fill-bdsp-route-encounters-3 (sha 0b7dbf1). Needs a split: four handoffs. Left: deslop, council audit, declined-problems line in the report, Timing close, PR against wayfinder/all-generations-master. Built and committed (12 commits, +993 -338, 2300 BD/SP rows from the fixture build, 1609 tests pass, 1 fails on `api/pkdex.d.ts` until a real `data/` build). Unmerged and unaudited.
