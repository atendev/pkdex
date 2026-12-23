---
type: task
blocked_by: [119]
claimed_by:
assets: []
---

# Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia

## Question

The user held the Serebii BDSP route pages (rates and levels, about 75 pages) earlier. Bulbapedia has one page per route (Sinnoh Route 201 and so on) and a Grand Underground page. Read them with the 5 second delay (a full pull is about 90 requests, so plan for 8 minutes of waiting), compare against PKHeX's wild level rows for the two games, and fill `Encounter` rows (method, rate, level range, version) where the two agree and PKHeX has the species. State what the pull covers and what the Grand Underground page adds, and whether a source disagreement means a conflict entry.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Answer

Done. See the Decisions line in [map.md](../map.md) and the [report](../assets/127-bdsp-route-encounters-report.md).

Timing: wall 1h23m, active 1h04m, user 0s, wait 2m, blocked 0s | setup 9m, implement 38m, audit 9m (3 rounds), fix 8m, handoff 43s | tools 300 (5 subagent) | limits 0, compactions 0, handoffs 5 | ctx peak 156k | cost $10.68 sonnet-5-5 + $0.03 haiku-5-5
