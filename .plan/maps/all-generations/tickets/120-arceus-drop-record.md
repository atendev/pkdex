---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add a drop record for Legends: Arceus and fill it from Serebii

## Question

The Legends: Arceus game has no held items, so the per-Pokémon drops on Serebii's `legendsarceus/itemscarried.shtml` (about 224 species rows with an item and a chance, an Alpha column, and a 7-tier table of Grit item chances by level) have no place in `HeldItem`. The user decided to add a new value for them, separate from held items. Design the smallest drop record (what a row holds: forme, item, chance, whether Alpha, the level tier of a Grit drop), add it to the schema, the client and the docs, build it from the page as numbers and join keys only, and check it as the other Serebii fills do (the page is `community-compiled`).

## Handoff

Branch `t3/arceus-drop-record-serebii`, SHA 33c2ec5 (no code written yet). Audit round 0. No council run.

**Done (research only).** Fetched `itemscarried.shtml` once (200, 481613 bytes, latin-1) to the scratchpad `page/itemscarried.html`. Page facts: 224 species rows opened by `#NNN` (a Hisui dex number, not national); national number is in the icon `/legendsarceus/pokemon/icon/<nat>[-h|-w].png` (17 form rows: `-h` Hisuian, `-w` Basculin white-striped); slug in `/pokedex-swsh/<slug>/`; each row has 2 cells (Items Held, Items Held (Alpha)), each a mini table of `/itemdex/<slug>.shtml` + `NN%`. 44 distinct items, no Grit in species rows. Grit table (7 tiers 15+,30+,45+,60+,75+,90+,100; 17 rows of Dust/Gravel/Pebble/Rock) is game-wide by level, not per species. robots.txt allows the page.

**Design chosen.** Two shapes, one page `docs/schema/drop.md`: `Drop {version, forme, item, chance, alpha}` at `indexes/forme-drops/{formeId}.json`, and `DropTier {version, minLevel, item, chance}` in root `drop-tiers.json` (copying 17 Grit rows onto every forme is redundant). Client: `dex.drops.forForme/forSpecies/levelTiers`, also on `View` (scoped to the view's games). Mirror commits f60420b, ee83fcd (WildZone) file by file.

**Fetch plan.** Do not add the page to `SEREBII_PAGES` (it changes the extract cache key and forces ~500 refetches). Cache it under its own entry (`serebii`/`drops`), merge into `SerebiiData.arceus.drops` in `fetchSerebiiSource`, add `pages['arceus/itemscarried']` hash, and add it to `manifests/source-manifest.json` by hand. New `dropForms` map in `tables/serebii-names.json` for `157-h`-style keys.

**Left, in order.** parser and types; names schema; `scripts/history/drops.ts` build and checks (rows 224 and tiers 7, names, roster `legends-arceus`, item resolves to a shipped item, tier chances never fall as level rises); schema, steps, layout, OUTPUT_FILES; client and `dex.ts`; records, docs, `api/pkdex.d.ts`, fingerprint, CHANGELOG, limitations; tests and fixture; council audit; report; resolution.

**Environment.** `bun install` done in the worktree. Scratchpad cache copy at `.../scratchpad/cache/sources` lacks the current main extract key (offline build fails at `rawSerebii`). To run the real build, write a cache entry for the key from the error, body = the fixture extract plus real drops. Read files first: `scripts/history/wildZones.ts`, `serebiiSource.ts` (`fetchSerebiiSource`), `tests/history/wildZones.test.ts`.
