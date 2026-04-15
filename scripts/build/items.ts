import { Dex } from '@pkmn/dex';
import { writeDataFile } from '@utils/write';
import { slugify } from '@utils/slugify';
import type { Item, ItemCategory, ItemId, Generation, ItemTag } from '@types';

const tagsFromItem = (item: ReturnType<typeof Dex.items.get>): ItemTag[] => {
  const tags: ItemTag[] = [];

  if (item.isBerry)      tags.push('berry' as ItemTag);
  if (item.isChoice)     tags.push('choice' as ItemTag);
  if (item.isGem)        tags.push('gem' as ItemTag);
  if (item.isPokeball)   tags.push('pokeball' as ItemTag);
  if (item.isPrimalOrb)  tags.push('primal-orb' as ItemTag);
  if (item.onPlate)      tags.push('held-plate' as ItemTag);
  if (item.onMemory)     tags.push('memory' as ItemTag);
  if (item.onDrive)      tags.push('drive' as ItemTag);
  if (item.megaStone)    tags.push('mega-stone' as ItemTag);
  if (item.ignoreKlutz)  tags.push('ignore-klutz' as ItemTag);

  // Z-crystal if it enables a z-move or has a z-move type
  if (item.zMove || item.zMoveType) tags.push('z-crystal' as ItemTag);

  // Berries are always consumable and holdable
  if (item.isBerry) {
    tags.push('consumable' as ItemTag);
    tags.push('holdable' as ItemTag);

    if (item.naturalGift) {
      if (item.desc?.includes('reduces'))                              tags.push('berry-resist' as ItemTag);
      else if (item.desc?.includes('restores') || item.desc?.includes('heals')) tags.push('berry-healing' as ItemTag);
      else if (item.desc?.includes('cures') || item.desc?.includes('confused')) tags.push('berry-status' as ItemTag);
      else if (item.desc?.includes('1/4') || item.desc?.includes('25%'))        tags.push('berry-pinch' as ItemTag);
      else if (item.desc?.includes('raises'))                          tags.push('berry-stat' as ItemTag);
      else if (item.desc?.includes('cures') || item.desc?.includes('wakes') || item.desc?.includes('cured'))
      tags.push('berry-status' as ItemTag);
    }
  }

  return tags;
}

const categoryFromItem = (item: ReturnType<typeof Dex.items.get>): ItemCategory => {
  if (item.isBerry)                  return 'berry';
  if (item.isPokeball)               return 'ball';
  if (item.onPlate)                  return 'hold';
  if (item.onMemory)                 return 'hold';
  if (item.onDrive)                  return 'hold';
  if (item.megaStone)                return 'evolution';
  if (item.zMove || item.zMoveType)  return 'hold';
  if (item.isGem || item.isChoice)   return 'hold';
  if (item.fling && !item.isBerry && !item.isPokeball) return 'hold';

  const name = item.name.toLowerCase();
  if (name.match(/^(tm|hm)\d+/))     return 'tm-hm';
  if (['potion', 'revive', 'antidote', 'elixir', 'ether'].some(w => name.includes(w))) return 'medicine';

  return 'other';
}

export const buildItems = async (): Promise<void> => {
  const allItems = Dex.items.all();
  const result: Record<string, Item> = {};

  for (const item of allItems) {
    if (item.isNonstandard && item.isNonstandard !== 'Past') continue;
    if (item.num <= 0) continue;

    const id = slugify(item.name) as ItemId;

    const entry: Item = {
      id,
      num: item.num,
      name: item.name,
      generation: item.gen as Generation,
      category: categoryFromItem(item),
      tags: tagsFromItem(item),
      effect: item.desc || item.shortDesc || '',
      shortEffect: item.shortDesc || item.desc || '',
      flingPower: item.fling?.basePower ?? null,
    };

    if (item.fling?.status)         entry.flingEffect = String(item.fling.status);
    else if (item.fling?.volatileStatus) entry.flingEffect = String(item.fling.volatileStatus);
    if (item.naturalGift?.basePower) entry.naturalGiftPower  = item.naturalGift.basePower;
    if (item.naturalGift?.type)      entry.naturalGiftType   = item.naturalGift.type;

    result[id] = entry;
  }

  // order items by num
  const orderedResult: Record<string, Item> = {};
  Object.values(result)
    .sort((a, b) => a.num - b.num)
    .forEach(item => {
      orderedResult[item.id] = item;
    });

  await writeDataFile('items.json', orderedResult);
}
