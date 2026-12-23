---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1798013448
assets: []
---

# Add the Shadow Pokémon rosters for Colosseum and XD

## Question

The 48 Colosseum and 83 XD Shadow Pokémon (species, level, up to four moves, the moves learned on purification, heart gauge, catch rate) are read from Almar's Guides but not shipped, because no record holds them. Bulbapedia's List of Shadow Pokémon gives a second source. Add the smallest record, fill it from both, and report the 10 XD rows where Almar's and Altissimo disagree on a fourth move.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Handoff

Branch `t3/shadow-rosters-colosseum-xd` (two `wip:` commits). Implementation done: `Forme.shadowPokemon` filled from Bulbapedia's List of Shadow Pokémon, checked against PKHeX encounter files (hard fail), Almar's differences reported. 134 rows. Fixtures, docs/schema, api report, ADR 0005, limitations, CONTEXT, CHANGELOG updated. `bun test tests` 1654 pass, 0 fail, tsc clean (with no `data/` directory).

Left, in order:
1. `deslop` against `wayfinder/all-generations-master`.
2. `council-audit`, round 1 (none run yet).
3. Report to `assets/128-shadow-pokemon-rosters-report.md`, `## Answer`, timing close, drop this section, commit, push, PR against `wayfinder/all-generations-master`, return DONE.

Report facts:
- Almar's vs Bulbapedia: 10 XD rows on the fourth move (Swellow, Electabuzz, Lugia, Zapdos, Moltres, Articuno, Tauros, Rhydon, Exeggutor, Dragonite) and Togepi (level 30 vs 25, moves). PKHeX backs 25.
- Choices: record on the forme; 3 Japanese e-Reader rows shipped with `eReader`; Suicune Hydro Pump variant not shipped; PKHeX's second Murkrow entry (gauge 7000) ignored; no higher check for Shadow move slots or catch rate (Colosseum catch rate is Bulbapedia only).

Gotcha: `bun run build:fixtures` writes `data/`, which makes `generate` rewrite `src/generated` and fails 2 `tests/client/real.test.ts` tests. Move `data/` away and restore `src/generated`. (A copy sits in the last thread's scratchpad.)

Read first: `scripts/build/shadowPokemon.ts`, `scripts/history/bulbapediaShadowPokemon.ts`, `decodeShadow` in `scripts/history/pkhexSource.ts`.
