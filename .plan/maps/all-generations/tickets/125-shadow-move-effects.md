---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: [../assets/125-shadow-move-effects-report.md]
---

# Fill the five Shadow move effects from Bulbapedia

## Question

Shadow End, Shadow Sky, Shadow Mist, Shadow Shed and Shadow Half have effect numbers no ordinary move shares, so their effect fields stay `no-source`. Bulbapedia's Shadow move page gives each move's sentence ("sharply cuts the foe's evasiveness", "cuts everyone's HP by half", "darkness hurts all but Shadow Pokémon for 5 turns"). Read the five by a rule that the other 13 Shadow moves also satisfy, and fill the fields the sentence supports. Where the sentence does not give a number, keep the marker. Check the other 13 against the XD tables already read.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Answer

Shadow End, Shadow Sky, Shadow Shed and Shadow Half get their effect fields from Bulbapedia's one-line descriptions, and Shadow Mist keeps XD's evasion -2, which Bulbapedia agrees with.

- `scripts/history/bulbapediaShadow.ts` reads the page `Shadow move` (revision 4371142, extract only) and turns each sentence into fields by rules the 14 Shadow moves with a read effect number also satisfy. The build throws if the page's power or accuracy differs from the XD table for any of the 18 moves, or its effects differ for those 14.
- For the four: no stat change, ailment, drain, heal, multi-hit or one-hit knockout is set. `critRatio` and Shadow End's `recoil` stay `no-source`, since no sentence gives a number. Half's HP cut, Sky's weather and Shed's screen removal have no schema field, so they are not shipped.
- No higher tier checks the four fills (XD's effect 48 text hints at a 25% recoil but is unread). The report and `docs/limitations.md` say so.
- `bun test tests` 1514 pass, typecheck clean.

Council: round 2 approved, claude 8, gemini 9 (gpt skipped, Copilot credits 18). Details in [the report](../assets/125-shadow-move-effects-report.md).

Timing: wall 34m, active 31m, user 0s, wait 26s, blocked 0s | implement 15m, audit 12m (2 rounds), record 3m | tools 79 (7 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 147k | cost $2.67 sonnet-5-5 + $0.02 haiku-5-5
