---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Fill the five Shadow move effects from Bulbapedia

## Question

Shadow End, Shadow Sky, Shadow Mist, Shadow Shed and Shadow Half have effect numbers no ordinary move shares, so their effect fields stay `no-source`. Bulbapedia's Shadow move page gives each move's sentence ("sharply cuts the foe's evasiveness", "cuts everyone's HP by half", "darkness hurts all but Shadow Pokémon for 5 turns"). Read the five by a rule that the other 13 Shadow moves also satisfy, and fill the fields the sentence supports. Where the sentence does not give a number, keep the marker. Check the other 13 against the XD tables already read.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.
