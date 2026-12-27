# 068 Deoxys formes in pret/pokeemerald

Commit: acea1ac95db43453ea86dc52b45919f7bbf3ac79
Source: https://raw.githubusercontent.com/pret/pokeemerald/acea1ac95db43453ea86dc52b45919f7bbf3ac79/<path>
Every file cited here can be re-fetched at the pinned commit through the source URL above.

## Findings

1. Species base stats (src/data/pokemon/species_info.h:11609-11614). Only one Deoxys entry exists.
   ```
   [SPECIES_DEOXYS] =
   .baseHP = 50, .baseAttack = 150, .baseDefense = 50,
   .baseSpeed = 150, .baseSpAttack = 150, .baseSpDefense = 50,
   ```
   This is the Normal forme in HP/Atk/Def/Spe/SpA/SpD order. The brief's Normal row (50/150/50/150/50/150) does not match this table. The table is correct for official Normal, so the brief's row is probably misordered.

2. Other Deoxys stat table and forme code (src/pokemon.c):
   - Line 1885-1892: `static const u16 sDeoxysBaseStats[]` = HP 50, Atk 95, Def 90, Spe 180, SpA 95, SpD 90. This is the Speed forme table, and it matches the brief's Speed row. No Attack or Defense table exists in this commit.
   - Line 2698-2713: `GetDeoxysStat()` returns 0 unless `!(gBattleTypeFlags & BATTLE_TYPE_LINK_IN_BATTLE) && species == SPECIES_DEOXYS`. Quoted condition: `if (gBattleTypeFlags & BATTLE_TYPE_LINK_IN_BATTLE || GetMonData(mon, MON_DATA_SPECIES, NULL) != SPECIES_DEOXYS) return 0;`
   - Line 3660-3664: `MON_DATA_ATK` falls back to `mon->attack` when `GetDeoxysStat` returns 0. The same pattern applies to DEF, SPEED, SPATK and SPDEF (lines 3665-3683).
   - Line 2715-2735: `SetDeoxysStats()` copies those computed stats into the stored mon fields for party Deoxys.
   - Line 2641-2642: `ShouldIgnoreDeoxysForm(u8 caseId, u8 battler)` is the sprite-form switch. Its comment reads: `// If FALSE, should load this game's Deoxys form. If TRUE, should load normal Deoxys form`. Call sites are in src/battle_gfx_sfx_util.c:654, src/battle_anim_mons.c:2100 and 2116, and src/pokemon_summary_screen.c:3912.
   - Line 6989-6993: `HasTwoFramesAnimation()` excludes SPECIES_DEOXYS.

3. Species constants (include/constants/species.h:416): `#define SPECIES_DEOXYS 410`. There are no separate Deoxys forme species constants. Forme is handled by code and tables, not by species IDs.

## Open gaps (first pass)

The first pass left these open. The sections below settle the first three.

- Attack and Defense forme base stats (50/180/20/150/180/20 and 50/70/160/90/70/160) are not in this commit's source. Only the Speed forme table exists.
- How each forme's sprite is selected was not traced past `ShouldIgnoreDeoxysForm()`.
- How the game decides which Deoxys forme a mon takes was not checked.
- A GitHub code search for "SPECIES_DEOXYS_" returned 0 hits. The species constant list in `species.h` is the primary evidence for a single constant; the search only agrees with it.

## Forme and sprite selection (main thread, after council round 1)

- Stats: `src/pokemon.c:2704` `GetDeoxysStat` returns 0 when `gBattleTypeFlags & BATTLE_TYPE_LINK_IN_BATTLE`, else computes from `sDeoxysBaseStats` (Speed, lines 1885-1892). On 0, `GetMonData` returns the stored stat (3660-3683). No personality, version or other forme input exists; `src/pokemon.c` names `SPECIES_DEOXYS` only at 1791, 2704, 2723 and 6991.
- Sprite: `src/decompress.c:407-411` `DuplicateDeoxysTiles` copies the second frame of the Deoxys sheet over the first (`CpuCopy32(pointer + MON_PIC_SIZE, pointer, MON_PIC_SIZE)`), called from the pic loaders at 70, 111, 313 and 342 (checked). The `_DontHandleDeoxys` variants (358-378) skip it and keep the first frame, the Normal art.
- `graphics/pokemon/deoxys/` at this commit holds only anim_front.png, back.png, footprint.png, front.png, icon.png, icon_speed.png, icon_speed_wide.png, normal.pal, shiny.pal (GitHub contents API). No Attack or Defense art.
- `src/data/graphics/pokemon.h:2693-2699` (checked) declares the Deoxys front pic, normal and shiny palettes, back pic, `icon`, `icon_speed` and `icon_speed_wide`, all from that folder. Lines 2700-2701 follow with `// Probably the leftover space from the other Deoxys forms` and `static const u8 sEmpty[0x6800] = {0};`, zero-filled space, not art.

## Correction after council round 2: link battles

Round 1's evidence said link battles use the Normal stats. For Emerald's own Deoxys that is wrong:

- `src/battle_main.c:1031` (`CB2_HandleStartBattle`) and `:1626` (`CB2_HandleStartMultiBattle`) call `SetDeoxysStats` (`src/pokemon.c:2715-2735`) before `BATTLE_TYPE_LINK_IN_BATTLE` is set at 1143, 1404 and 1856. `SetDeoxysStats` writes each party Deoxys's `GetMonData` stats, which are still the Speed stats at that point, into its stored stats. So in a link battle Emerald's Deoxys keeps Speed stats.
- A Deoxys from another game battles a link with the stats its own game stored. That is the other game's data, not Emerald's, so it is not evidence for any forme in Emerald.

## Where Emerald uses the Normal forme (main thread, round 2)

- Base stats: `src/data/pokemon/species_info.h:11609-11614` holds the Normal stats as the species entry. `CalculateMonStats` (`src/pokemon.c:2823`, `CALC_STAT(baseAttack, ...)` at 2861) computes the stored stats from them.
- Art: `src/battle_gfx_sfx_util.c:600` (`BattleLoadOpponentMonSpriteGfx`, 577) loads every opposing Deoxys's front pic with `HandleLoadSpecialPokePic_DontHandleDeoxys`, the Normal art. `src/contest.c:3129` loads the player's contest Pokémon back pic the same way. `ShouldIgnoreDeoxysForm` (`src/pokemon.c:2641-2690`) returns TRUE (Normal art) for the opposing side in move animations (case 5) and in other cases.
- So Emerald holds Normal base stats and Normal art in its own tables and shows the Normal art in battle and contests. It holds Speed stats and Speed art too, and its own Deoxys battles with Speed stats. It holds no Attack or Defense stats or art.
