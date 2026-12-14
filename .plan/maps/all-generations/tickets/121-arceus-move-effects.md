---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Fill Legends: Arceus move effects from Serebii and Bulbapedia

## Question

Legends: Arceus moves have no `ailments`, `statChanges`, `drain`, `recoil`, `heal`, `multihit` or `ohko`. Serebii's new attacks page (`legendsarceus/newattacks.shtml`, 24 moves) and attacks page, and Bulbapedia's List of moves in Pokémon Legends: Arceus, give each move's effect as a sentence ("This may also leave the target with frostbite"). Fill the structured fields by a rule-based reading of the sentence, check the rule against the moves that exist in Generation 8 or 9 with a known value, and leave a move whose sentence the rule cannot read as `no-source`. Name frostbite and drowsy as the `status` of an `ailments` row where the sentence says so (the status record is a separate ticket). Serebii's accuracy `101` on status moves is probably a never-miss marker: confirm it before reading it.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.
