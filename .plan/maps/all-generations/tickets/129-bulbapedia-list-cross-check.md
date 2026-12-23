---
type: research
blocked_by: [119]
claimed_by: wfm-all-generations-master-1798013448
assets: []
---

# Check shipped values against Bulbapedia's list pages

## Question

Compare the shipped catch rate, base friendship, experience type and gender ratio with Bulbapedia's four list pages, and the Champions roster with its List of Pokémon in Pokémon Champions page (231 species and 79 Megas). Report every disagreement, which side the higher tier supports, and any value the page fills that is `no-source` today (Colosseum, Z-A and Mega Dimension are the likely ones). Fill nothing: surface a ticket for each fill that holds.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Handoff

Branch `t3/bulbapedia-list-values-check`, work at `d2ab0e7`. Research and both reports are written and committed; nothing left to research.

Audit: round 1 done. claude (haiku) 6 DISAPPROVE, 3 blocking and 4 minor. gemini 8 APPROVE, 1 minor (Oinkologne row label), fixed. gpt skipped (Copilot 17 credits). The first gemini spawn hung and was cancelled; the retry at `thought_level: low` answered.

claude's problems, all answered in `2ec90aa`: (1) Teddiursa XD shadow rate missing from the table: rows added. (2) no-source answer and Mega Dimension incomplete: spelled out. (3) Gen 2 gender not compared: compared, matches. (4) Serebii requests: declined. (5) Mega 88 vs 85 not per row: declined. (6) Shadow page source unexplained: explained. (7) baseline from a failing build: stated.

Left, in order:
1. Round 2: claude seat only re-checks the fixes (gemini's one change was its own minor).
2. Add the round to the report's Audit section, record `## Answer`, delete this section, run the timing close, commit, push, open a PR to `wayfinder/all-generations-master`, link it, return DONE.

Surfaced tickets: fill Z-A and Mega Dimension catch rate and friendship from za-textport (task); fix Raticate catch rate in the Japanese groups (task); decide Yellow Pikachu and Kadabra catch rate (grilling); decide Oinkologne gender ratio (grilling); decide what Champions catch rate and friendship should ship (grilling).

Read first: `assets/129-bulbapedia-list-cross-check.md`, then its `-report.md`.
