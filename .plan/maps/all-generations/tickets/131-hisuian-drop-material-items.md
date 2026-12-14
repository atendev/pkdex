---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: [../assets/120-arceus-drop-record-report.md]
---

# Add item files for the 26 Hisuian drop materials

## Question

[Add a drop record for Legends: Arceus and fill it from Serebii](./120-arceus-drop-record.md) maps 26 of the drop page's 50 items to curated ids in `dropItems` of `tables/serebii-names.json`, and none has an item file (the crafting materials Hisuian Pokémon drop). Where can an item file come from (PKHeX's item table, Serebii's item pages, Bulbapedia), what does a file at minimum hold, and does `Drop.item` then point at a real item? Decide the smallest fill, build it, and say which of the 26 stay without a file and why.

## Handoff

Branch: t3/hisuian-drop-material-items (base 390fe09). Handoff reason: 150k context. Audit round so far: 0 (no council run yet).

Design chosen (all in the working tree, see `git status`): the 26 materials ship as items from a new curated table `tables/drop-materials.json` (id, name, category `loot`, introducedIn 8, no sourceIds; names read against PKHeX text_Items_en.txt at commit cd20cbe, names only; no new fetch, no Bulbapedia). `dropItems` is removed because the item files make it obsolete; the page keys join by `squash(itemId)` already.

Done: `tables/drop-materials.json` (committed); `scripts/build/items.ts` (DropMaterial, DropMaterialsSchema, `materials` input, loop merges them, loader reads the table); removed `dropItems` from `tables/serebii-names.json`, `scripts/history/serebii.ts`, `scripts/history/drops.ts`; dropped the `materials` param from `buildEffortLevels` (`scripts/build/effortLevels.ts`) and its call in `scripts/pipeline/steps.ts`. Not yet run or committed except the table.

Left, in order:
1. Fix tests: `tests/build/items.test.ts` `inputs()` needs `materials: []` plus new tests (material becomes item, id clash with PokeAPI/@pkmn errors, unknown category errors); `tests/history/drops.test.ts` and `tests/history/serebii.test.ts` drop `dropItems` (and the dropItems test at drops.test.ts ~line 92-95; add a test that a material item id joins by squash); `tests/history/effortLevels.test.ts` drop the `materials` arg (line 22, 24).
2. `bun test tests/build tests/history`, then `bun run typecheck`, then `bun test tests/gate` (153 s, runs the full fixture pipeline; do NOT edit `tests/fixtures/pipeline/*.gz`). Watch items-history, presence ('unlisted' for items with no id), sprites and checks for new findings on the 26 items; fix or document them. `.cache` and `node_modules` are symlinks to /home/aten/projects/pkdex (gitignored; do not commit). A full offline build is impossible (no Bulbapedia cache); `--only items --offline --out <scratch>` works.
3. Docs: `docs/limitations.md` line ~219 (drop `Drop.item` can name an unknown id note, say the 26 materials ship as items with no effect text, no sprite, no presence in legends-arceus because items coverage there is not-in-sources), `src/records.ts` ~1082 if it mentions it, CHANGELOG entry, `bun run docs:schema`, `bun run docs:check`. Add a gap row only if the gap rule applies (no effect text, price, sprite for these 26).
4. Council audit (council-audit skill), up to 5 rounds, judge against the ticket Question: where an item file can come from, its minimum, does `Drop.item` point at a real item, which of the 26 stay without a file (answer: none).
5. Write `.plan/maps/all-generations/assets/131-hisuian-drop-material-items-report.md`, commit, push (no force), run the Timing close (`python3 -I ~/.claude/skills/wayfinder-runner/wf-time.py close --slug all-generations --ticket 131 --name 'Add item files for the 26 Hisuian drop materials' --ticket-file <this file>`), replace this Handoff section with the resolution, commit, return DONE with the Decisions line. Surface: presence of the 26 in legends-arceus (items coverage not-in-sources), effect text/sprites/prices for them.

Notes: the Bash guard holds in-place file rewrites (sed -i, python writing a tracked file); use the Edit tool. Tag wfm-all-generations-131-1797223251. Rules from the master: leave map.md alone, no CI, no Jev audit, ignore usage notices (user said so), no Bulbapedia.
