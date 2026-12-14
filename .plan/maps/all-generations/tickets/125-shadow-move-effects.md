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

## Handoff

Branch `t3/shadow-move-effects`, SHA `dbfb066` (work committed, tests 1514 pass, typecheck clean). Tag `wfm-all-generations-125-1797223251`. Council rounds used: 1 (next dispatch is round 2). Seats this run: claude (haiku) + gemini (gpt skipped, Copilot 18 credits).

**Done.** `scripts/history/bulbapediaShadow.ts` (extractor, `readSentence` rules, `bulbapediaEffects`, `checkBulbapediaShadow`), page `shadow-moves` (title `Shadow move`, revision 4371142) in `BULBAPEDIA_PAGES`, fixture `tests/fixtures/pipeline/bulbapedia.json.gz` rebuilt from the saved page, `steps.ts` `moves` step takes `rawBulbapedia`, `shadow.ts` fills End/Sky/Shed/Half: no statChanges, ailments, drain, heal, multihit or ohko; `critRatio` and End's `recoil` stay `no-source` (no sentence gives a number). Mist keeps XD's evasion -2, and Bulbapedia agrees. The build throws if the page's power/accuracy differ from the XD table for any move, or its effects differ for the 14 moves with a read effect number. Docs (limitations, maintaining, CHANGELOG), tests (`tests/history/bulbapediaShadow.test.ts`, shadow and bulbapedia tests) done.

**Round 1 ledger.** claude 6 DISAPPROVE: critRatio=1 unsupported (blocking, fixed: now a marker). gemini 7 DISAPPROVE: (1) blocking, no pipeline Finding saying the fill is community-compiled with no higher check: rebutted, ADR 0005 says the fill ticket's report says so, and `docs/limitations.md` does; (2) check only 14 rows: fixed; (3) blank cells coerce to 0: fixed; (4) stale comments: fixed.

**Left, in order.** 1. Round 2 council on diff `git diff 40efdad HEAD` plus ledger (two seats). 2. Decision report to `.plan/maps/all-generations/assets/125-shadow-move-effects-report.md` (skip unslop). It must say: no higher-tier cross-check for End/Sky/Shed/Half (XD's effects file text hints effect 48 is a 25% recoil, unread; ADR 0005 rule), Mist cross-checked. 3. Timing close, resolution in ticket (delete this section), commit, push without force, PR to `wayfinder/all-generations-master` if the repo uses PRs. 4. Return DONE with Decision line and Surfaced: (a) "Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal | task | none"; (b) "Settle Shadow End's recoil fraction from XD's effect 48 text | grilling | none". Note for master: `manifests/build-manifest.json` source manifest hash needs a CI refresh; `BULBAPEDIA_PAGES` entry may conflict with ticket 121's.

Read first: `scripts/history/bulbapediaShadow.ts`, `scripts/build/shadow.ts` lines 80-135.
