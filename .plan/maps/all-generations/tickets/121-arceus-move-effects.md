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

## Handoff

Branch `t3/arceus-move-effects-legends`, SHA see the `wip:` commit on top of 1b5e5b3. Audit round: 0 (none run yet). Child of wfm tag `wfm-all-generations-121-1797223251`; the next thread starts a new tag.

Done (code, uncommitted before this wip commit):
- `scripts/history/arceusEffects.ts`: `readEffect`, `agreeReadings`, `effectValue`. Reads statuses (burn, paralysis, poison, frostbite, drowsy) as `ailments` rows `{status, target:'target'}` with no chance; statChanges, drain, recoil, heal, multihit are known only as present, so `no-source`; a damaging move with none named gets none; status-category moves stay `no-source`. HP restoring names both drain and heal.
- Serebii: `parseAttackEffects`, `fetchArceusEffects`, `SerebiiData.arceus.effects` (own cache entry `serebii/effects`, attacks plus newattacks pages).
- Bulbapedia: page `legends-arceus-moves` and `extractArceusMoves`.
- `moveOverlays.ts`: `arceusReadings`, `eff` branch for group `legends-arceus`, `bulbapedia` input; `steps.ts` moves-history takes `rawBulbapedia`.
- `tests/history/arceusEffects.test.ts` passes (10). `bun x tsc --noEmit` clean.
- Live check (scratch): Serebii and Bulbapedia agree on all 177 moves, 0 conflicts, 2 unread (Mystical Power, Spring-tide Storm). 101 accuracy is never-miss: Serebii's 7 never-misses sentences all 101, Bulbapedia shows no accuracy for them, and `accuracy: 'always'` already maps it. Against Gen 8/9 values: drain 172/177, recoil 173, heal 171, multihit 175, statChanges 158 agree; mismatches are real Arceus changes (Double Hit is a buff, Quick Attack raises speed, frostbite replaces freeze).

Left, in order:
1. Full suite ran at the wip commit: 1493 pass, 2 fail, both in `tests/history/bulbapedia.test.ts` (they assume an empty `BULBAPEDIA_PAGES`; pass `pages: {}` or fixture wikitext). Fix those, rerun (over 2 minutes, in background and wait), then fix any other failures: golden files, `tests/fixtures/pipeline/bulbapedia.json.gz` (empty extracts), history counts, `bun run golden --write` if needed, `generate`/docs regeneration, `schemaVersion` not touched.
2. Add Serebii effects to the fixture (`tests/fixtures/pipeline/serebii*`) only if a test needs it.
3. `docs/adr/0005` update line, `LICENSE-DATA` Bulbapedia licence text (first value ships), `docs/maintaining.md`, gaps.md rows for statChanges, drain, recoil, heal, multihit magnitudes and ailment chances.
4. Council audit (rounds 1 to 5), decision report to `.plan/maps/all-generations/assets/121-arceus-move-effects-report.md`, resolution in the ticket, timing close, push, PR against `wayfinder/all-generations-master`.

Surfaced tickets: (a) source Arceus effect magnitudes and secondary chances from PKHeX's move table; (b) a build check that fails on a Serebii and Bulbapedia reading conflict (`arceusReadings().conflicts`).

Read first: `scripts/history/arceusEffects.ts`, `scripts/history/moveOverlays.ts` (grep `eff`), `tests/history/arceusEffects.test.ts`.
