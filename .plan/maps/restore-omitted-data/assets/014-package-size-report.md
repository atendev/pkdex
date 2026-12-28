# Package size and loading: decision report

Auto mode, 2026-12-27. The main thread measured and asked one round. An Opus stand-in answered it.

## Size

MB is 1,000,000 bytes and kB is 1,000 bytes. Compressed means gzip level 9.

**Today.** `pkdex-0.2.0-test.1.tgz`, packed 2026-12-27: 14,085 files, 75.65 MB unpacked, 7.12 MB tarball. It has no Pokédex entries, which were added later that day. Their 16,802 English texts from PokeAPI's CSV are 2.38 MB, and adding them to the species files made a tar of those files 0.50 MB larger. Raw text was used, so the real figure is slightly different. Total: about 77.7 MB (the data tree alone) and 7.6 MB. Largest file except `manifest.json`: `indexes/forme-encounters/magikarp.json`, 610 kB.

**Added.**

| Part | Unpacked MB | Compressed kB | Basis |
| --- | --- | --- | --- |
| Places, raids, outbreaks, shops, pickups, gift rows | 11.2 | 676 | measured in ticket 018, within 25% |
| Trainers | 5.6 | 635 | ticket 019's 620 KiB. Unpacked: ticket 018's three rows cut by the same shares. pret's additions and battles written in two files are not in it, and could take it to about 9 and 1,000 (guess) |
| Random-battle sets | 4.6 | 594 | measured in ticket 024 |
| Battle facility pools | 3.3 | 333 | ticket 029. Unpacked is a guess at ten times compressed, the ratio of today's tree |
| Move, ability and item text | 1.75 | 290 | ticket 001's 1.6 MB and 175 kB plus the Bulbapedia fills. Text spread over thousands of files compresses worse, so 175 kB becomes about 290 |
| Tiers, formats, ability ratings | 0.95 | 150 | nine generations measured with `@pkmn/sim` at 283 kB and 40 kB, scaled to 23 files; 191 kB of formats from ticket 004 |
| Conquest | 0.8 | 77 | 0.75 MB from ticket 002; compressed is a guess |
| New fields on existing records | 2 | 200 | guess: battle values, `stored` values in three games, species, move and item fields |
| CAP and special records | 0.4 | 40 | 83 CAP entries with learnsets measured at 271 kB and 37 kB |
| Contests, berries, cooking, food, Pelago, Refresh, Amie, fixed teams | 0.9 | 86 | tickets 022 (15), 009 (15, guess), 026 and 028 (31), 026 items (3), 032 (5), 033 (4), 035 (10), 030 (3.3). Unpacked is ten times that |
| Dream World, Pokéwalker and alpha moves | 0.07 | under 10 | ticket 011: 2,428 rows at about 15 bytes, in the learnset and the move-learner files |
| `manifest.json` rows for about 6,100 new files | 0.8 | 300 | 130 bytes a file, as today; each hash is random and does not compress below 32 bytes |
| **Total** | **about 32** | **about 3,400** | |

25% either way on 32 MB gives 102 to 118 MB in all. Trainers at 9 MB give the 122.

New files are at most: 1,369 raid, 796 special encounter, 120 outbreak, 291 shop, up to 2,562 item pickup, about 406 Conquest, and about 600 others: 209 item records (90 Arceus items, 43 recipes, 43 from Z-A, 33 Hyper berries), about 190 CAP and special records, about 80 trainer indexes and parts, and about 120 for tiers, random battles, facility pools, food and side features. That is about 6,100.

**Over the file limit.** The 663 Draft Factory matchups were turned into ticket 024's records: 1,739,119 bytes, 238 kB compressed. Z-A trainers: ticket 018's 1,490 KiB times the 3,195 of 3,557 that ship is about 1.37 MB.

Limits checked: `scripts/pipeline/layout.ts:14` holds 1 MB a file, 100 MB a tree and the 20,000 file warning. jsDelivr's 150 MB default and npm's lack of a stated limit are in the [hosting limits](../../pkdex-rebuild/assets/013-hosting-limits.md), read 2026-12-01. jsDelivr does not say whether its 150 MB is packed or unpacked, so unpacked is assumed, the stricter reading.

## Decisions

| Question | Options | Choice | By |
| --- | --- | --- | --- |
| Packages | one; core plus add-ons; core plus extras | one | stand-in |
| Unpacked limit | 100 MB and cut the encounter copy; 130; 145 | 130, warning at 120 | stand-in |
| Tarball limit | none; warn 12 and fail 15 MB | 12 and 15, on the release check only | stand-in |
| 1 MB file rule | keep and split; exempt; raise to 2 MB | keep and split | stand-in |
| How to split trainers | by location; numbered parts with an index | numbered parts. A trainer can have no location | stand-in |
| Loading | lookups on one client; separate entry points; raw files only | lookups on one client | stand-in |
| Side features | `dex.sideFeatures`; one lookup per feature | `dex.pelago`, `dex.refresh`, `dex.amie`: nobody would search for "side features" | stand-in |
| Item pickups | `dex.itemPickups`; `dex.items.pickups` | `dex.items.pickups` | stand-in |
| Underground levels | under a forme lookup; with places | `dex.locations.undergroundLevels()` | stand-in for "with places", agent for the name |
| New fields in `index.json` | none; some | none until a filter needs it | stand-in |
| When a limit is passed | order of steps | compact the encounter copy, merge shared trainers, then ask the owner | stand-in |
| File-count warning | 20,000; 25,000 | 25,000 | stand-in |

The stand-in marked three things for the owner:

- **One package.** Not left waiting: the rebuild map's "Distribution shape" ticket and ADR 0008 already chose it, and nothing is on npm yet, so it can still change.
- **Lookup names.** Shown to the owner with the build map's ticket list.
- **Publishing a prerelease** to test jsDelivr. The build asks first.

## Audit

GPT was skipped: Copilot credits 17, at or below 20.

Round 1, Claude 7 and Gemini 7. Three blocking problems, all fixed:

- `farm-harvests.json` had no lookup. It is `dex.farmHarvests`.
- The answer said no ticket adds an index field, but ticket 009 indexes `habitat`.
- The random-battle paths lacked their `competitive/` and `cap/` folders.

Minor problems, all fixed: which lookup reads the shared petting and message files, the count of other new files, the size of the new learn rows, and 1.3 MB where the sum gives 1.37. None declined.

Round 2: Claude 9 and Gemini 9, both approve with no problems.
