---
type: grilling
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/065-live-build-check-22-report.md, ../assets/068-presence-exception-absent-report.md, ../assets/068-deoxys-emerald-research.md]
---

# Let a presence exception say absent

## Question

`exceptions/presence-unknown.json` can make a cell read `unknown` or, with a citation, `present`, but not `absent`. Spiky-eared Pichu in Diamond-Pearl and three Deoxys formes in Emerald ship as `unknown`. Should an exception be able to say `absent`, and what must it cite? Found by [Make the full data build pass check 22](./065-live-build-check-22.md).

## Answer

Decided in auto mode. The main thread asked two rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The full record is in [the decision report](../assets/068-presence-exception-absent-report.md). The pret evidence is in [the Deoxys research](../assets/068-deoxys-emerald-research.md).

### Decision

1. **A third state.** A `presence-unknown.json` key may end in `absent`: `<kind>:<id>:<vg>:absent`. The rule of one entry per cell stands. The file keeps its name and now holds `unknown`, `present` and `absent` overrides.
2. **What an override cites.** A `present` or `absent` entry cites a positive statement about that cell. It must come from a source the build reads (PokeAPI or `@pkmn`, including a column or file the build does not read), or from a pinned check (`pret/<repo> <sha>` or `PKHeX <sha>`, with the file and lines), as in [Settle the history conflicts against checks](./045-conflicts-against-checks.md). These never count:
   - A missing learnset, encounter or roster row, per [Make the full data build pass check 22](./065-live-build-check-22.md).
   - A missing row in any partial table, such as encounters, learnsets or a TM list.
   - A wiki-only fact. That cell stays `unknown` with a gap row.

   There are two narrow cases:
   - **Closed table.** A pinned decompilation counts as evidence of absence when its complete, whole-game table for the entity's kind (species constants, base stats, graphics) has no entry for the entity. The decompilation is the game, so the game cannot produce the entity.
   - **Later debut.** A debut in a later group counts as evidence of absence only when that group comes after the cell's group in release order. PokeAPI's group ids are not release order: it numbers emerald 6 and firered-leafgreen 7, but FireRed and LeafGreen came out first. The reason names the release order.
3. **Build gates.**
   - A `present` or `absent` reason must hold a citation token: `PokeAPI <file or endpoint>`, `@pkmn <path>`, `pret/<repo> <sha>` or `PKHeX <sha>`. The build checks only that a token is there. Review checks the citation itself.
   - The build fails an `absent` forme entry when PokeAPI has a learnset row in that group naming the forme directly. It fails an `absent` move entry when a PokeAPI learnset row in that group names the move.
   - Staleness: an `absent` entry is used when the cell would not read absent without it. A `present` entry is used when the cell would not read present without it, or when it excuses check 22, meaning the forme is present by generation value with no PokeAPI learnset row in that group. Spec check 22 already promises that second path, but the build cannot reach it today.
4. **Which cells change.**

   | Cell | Now | Becomes | Citation |
   |---|---|---|---|
   | `giratina-origin`, `shaymin-sky`, `rotom-fan`, `rotom-frost`, `rotom-heat`, `rotom-mow`, `rotom-wash` in `diamond-pearl` | `unknown` | `absent` | PokeAPI `pokemon_forms.csv` `introduced_in_version_group_id` 9 (platinum), released after Diamond and Pearl |
   | `pichu-spiky-eared` in `diamond-pearl` | `unknown` | `absent` | PokeAPI `pokemon_forms.csv` `introduced_in_version_group_id` 10 (heartgold-soulsilver), released after Diamond and Pearl |
   | `deoxys-attack`, `deoxys-defense` in `emerald` | `unknown` | `absent` | `pret/pokeemerald acea1ac9`: `include/constants/species.h:416` (only `SPECIES_DEOXYS`), `src/data/pokemon/species_info.h:11609-11614` (Normal stats), `src/pokemon.c:1885-1892` (the only other table, Speed), `src/pokemon.c:2698-2704` (`GetDeoxysStat`, the only forme switch, with no input that could pick Attack or Defense), `src/data/graphics/pokemon.h:2693-2701` (Normal and Speed graphics only, then zero-filled space) |
   | `deoxys` in `emerald` | `unknown` | `present` | `pret/pokeemerald acea1ac9`: `src/data/pokemon/species_info.h:11609-11614` (the species entry holds the Normal stats, which `CalculateMonStats` at `src/pokemon.c:2823` reads), `src/battle_gfx_sfx_util.c:600` (every opposing Deoxys shows the Normal art) and `src/contest.c:3129` (contest art is Normal) |

   No Deoxys in Emerald battles with the Normal stats: outside link battles `GetDeoxysStat` gives the Speed stats, and `SetDeoxysStats` writes the Speed stats into Emerald's own Deoxys before a link battle starts (`src/battle_main.c:1031`, `:1626`). The `present` entry rests on the game's own species table and on the Normal art it shows, not on battle stats. Neither the stats nor the art for Attack or Defense exist in the game. A Deoxys arriving by link battles with the stats its own game stored, which is that game's data and is not cited for any Emerald cell.

   `deoxys-speed` in `emerald` needs no entry. It is present by generation value and has its own PokeAPI `emerald` learnset rows (065). The two existing `present` entries, Struggle in Let's Go and Nihil Light in Legends: Z-A, get their reasons reworded to carry a citation token.
5. **Gap row.** The `gaps.md` row for spiky-eared Pichu in Diamond-Pearl and the three Deoxys formes in Emerald is deleted, because all four cells now have a source.
6. **This ticket decides only.** The spec and `CONTEXT.md` are amended here. [Let presence exceptions say absent](./073-build-presence-absent-exceptions.md) builds the state, the gates, the flips, the reworded reasons, the `CONTRIBUTING.md` text, tests and the gap row edit.

### Reason

Presence is present or absent, and `unknown` means no source settles the cell. The file can already override toward `present`, so an override toward `absent` completes the set. Keeping these cells `unknown` contradicted their own reasons: the Platinum entries said the formes debuted in Platinum. The citation rule is the one 045 set for checks, and it keeps 065's ruling that a missing row is not evidence. A decompilation's closed tables are the one place where a missing entry is evidence, because nothing outside them can add the entity to the game.

### Excluded

- Absence in a separate file, or as a `history-conflicts.json` entry with field `presence`. Such an entry records which source wins a disagreement. It does not set a cell.
- Wiki citations, and citations with no token.
- Renaming `presence-unknown.json`. That would churn spec checks 22 to 24 and 30, the stale check id, tests and docs, and collide with parallel branches. A later cleanup may rename it.
- Reading PokeAPI's form introduction column in the build. [Derive forme absence from PokeAPI's form introduction group](./074-forme-introduction-group-absence.md) settles that, starting with group order. If it lands, the eight Diamond-Pearl entries go stale and are deleted.
- Dropping the `present` path from spec check 22.

### Supersedes

- [Make the full data build pass check 22](./065-live-build-check-22.md), decision 2: the four cells no longer read `unknown`.
- [Build presence rosters](./025-presence-rosters.md): the seven Platinum-debut formes read `absent` in Diamond-Pearl, not `unknown`, and "an entry counts as used only when it changes a cell" gains the check 22 path for `present` entries.

Timing: wall 16m, active 14m, user 0s, wait 1m, blocked 0s | grill 5m, audit 8m (3 rounds), fix 50s | tools 134 (22 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 157k | cost $5.67 opus-5-5 + $0.05 haiku-5-5 + $0.17 sonnet-5-5
