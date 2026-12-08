# 068 Deoxys formes in pret/pokeemerald

Commit: acea1ac95db43453ea86dc52b45919f7bbf3ac79
Source: https://raw.githubusercontent.com/pret/pokeemerald/acea1ac95db43453ea86dc52b45919f7bbf3ac79/<path>
Local copies: /tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-877e7ab9-8de3a7570bb26ed1/ce0fc022-b765-45df-ac34-a6fbceb49885/scratchpad/research/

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

## Open gaps

- Attack and Defense forme base stats (50/180/20/150/180/20 and 50/70/160/90/70/160) are not in this commit's source. Only the Speed forme table exists.
- `ShouldIgnoreDeoxysForm()` only chooses between "this game's form" and "normal form" and does not show how each forme's sprite is selected. The sprite-selection helper, `HandleLoadSpecialPokePic`, was not located in src/pokemon.c. It is likely in src/battle_gfx_sfx_util.c, which was not fully read.
- The exact way the game decides which Deoxys forme a mon takes (personality-based or otherwise) was not checked. The brief's Attack and Defense forme data is not confirmed here.
- The GitHub code search for "SPECIES_DEOXYS_" returned 0 hits, which is consistent with the single constant but was not independently verified beyond species.h.

## Forme and sprite selection (main thread, after council round 1)

- Forme selection has one switch: `src/pokemon.c:2704` `GetDeoxysStat` returns 0 (stored Normal stats from `species_info.h`) when `gBattleTypeFlags & BATTLE_TYPE_LINK_IN_BATTLE`, else computes from `sDeoxysBaseStats` (Speed, lines 1885-1892). No personality, version or other forme input exists; `src/pokemon.c` names `SPECIES_DEOXYS` only at 1791, 2704, 2723 and 6991.
- Sprite: `src/decompress.c:407-411` `DuplicateDeoxysTiles` copies the second frame of the Deoxys sheet over the first (`CpuCopy32(pointer + MON_PIC_SIZE, pointer, MON_PIC_SIZE)`), called from the pic loaders at 70, 111, 313 and 342; the `_DontHandleDeoxys` variants (358-378) skip it, which is the Normal-forme path `ShouldIgnoreDeoxysForm` picks.
- `graphics/pokemon/deoxys/` at this commit holds only anim_front.png, back.png, footprint.png, front.png, icon.png, icon_speed.png, icon_speed_wide.png, normal.pal, shiny.pal (GitHub contents API). No Attack or Defense art.
- So the game holds two Deoxys states, Normal (link battles) and Speed (otherwise), and no data that could produce Attack or Defense.
