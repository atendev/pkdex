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

Last child thread: thread:delegated-task:command%3Amcp%3A1f20ed8c-9318-43c2-a5b1-6d301d1d4765%3Adelegate-task%3A10a880f9-36dd-4760-b11c-09167986c8fa | branch t3/fill-bdsp-route-encounters-3 (sha 0b7dbf1). Needs a split: four handoffs. Left: deslop, council audit, declined-problems line in the report, Timing close, PR against wayfinder/all-generations-master. Built and committed (12 commits, +993 -338, 2300 BD/SP rows from the fixture build, 1609 tests pass, 1 fails on `api/pkdex.d.ts` until a real `data/` build). Unmerged and unaudited.
