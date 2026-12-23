---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/129-bulbapedia-list-cross-check-report.md, ../assets/163-yellow-pikachu-kadabra-catch-rate-report.md]
---

# Decide the Yellow Pikachu and Kadabra catch rate

## Question

[Check shipped values against Bulbapedia's list pages](./129-bulbapedia-list-cross-check.md) surfaced this. Decide which value ships.

## Answer

Yellow ships 190 for Pikachu and 100 for Kadabra. PKHeX's 163 and 96 are the item numbers of the Light Ball and the Twisted Spoon. Yellow writes them over the catch rate byte of the starter Pikachu and of an obtained Kadabra, and a battle never reads that byte: it takes the species' rate from the base stats. pret/pokeyellow, the Red and Blue table and Bulbapedia all give 190 and 100.

Built here: `tables/pkhex-formes.json` lists the two values as unread for Yellow, so the group shows the top-level value. All other Yellow values in PKHeX match pokeyellow (151 species, 10 fields).

Excluded: pokeyellow as a new build source (it would add nothing else), hard-coded values, the whole Red and Blue column (Dragonair and Dragonite differ), and a field for the item numbers. ([report](../assets/163-yellow-pikachu-kadabra-catch-rate-report.md))

Timing: wall 11m, active 10m, user 0s, wait 1m, blocked 0s | research 3m, implement 4m, audit 3m (2 rounds) | tools 48 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 178k | cost $2.31 opus-5-6 + $0.01 haiku-5-5 + $0.09 sonnet-5-5
