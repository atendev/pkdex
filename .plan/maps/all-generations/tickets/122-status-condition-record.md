---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add a status record for frostbite and drowsy

## Question

Legends: Arceus replaced freeze with frostbite and sleep with drowsy, and Legends: Z-A has drowsy. No pkdex field says what a status does. Bulbapedia's Status condition page gives the rules: frostbite deals 1/12 of max HP each turn and halves the damage of special moves, drowsy raises damage taken by 1.33 times and may stop the Pokémon from acting, with weather and cure-by-move rules. Design the smallest record that holds the numbers and the version groups it applies to, add it to the schema, client and docs, and build it from the page. Rules that the schema cannot express (the snow weather chances, the cure-by-move list) are stated in `docs/limitations.md` as rules with no field.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.
