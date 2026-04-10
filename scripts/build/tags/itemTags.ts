import { TagBuilder } from "./base";
import type { ItemId, ItemTag } from "@types";
import { Dex } from "@pkmn/dex";
import { fetchItemSupplements, type RawItemSupplement } from "@utils/pokeapi";
import { slugify } from "@utils/slugify";

const ATTRIBUTE_TAG_MAP: Record<string, ItemTag> = {
  'holdable':           'holdable'          as ItemTag,
  'holdable-active':    'holdable'          as ItemTag,
  'consumable':         'consumable'        as ItemTag,
  'usable-in-battle':   'usable-in-battle'  as ItemTag,
  'usable-overworld':   'usable-in-field'   as ItemTag,
  'countable':          'usable-in-field'   as ItemTag,
}

const CATEGORY_TAG_MAP: Record<string, ItemTag> = {
  'standard-balls':       'pokeball'    as ItemTag,
  'special-balls':        'pokeball'    as ItemTag,
  'apricorn-balls':       'pokeball'    as ItemTag,
  'sport-balls':          'pokeball'    as ItemTag,
  'vitamins':             'vitamin'     as ItemTag,
  'rare-candy':           'candy'       as ItemTag, // might be under vitamins
  'evolution':            'evolution'   as ItemTag,
  'medicine':             'medicine'    as ItemTag,
  'choice':               'choice'      as ItemTag,
  'held-items':           'holdable'    as ItemTag,
  'all-machines':         'tm'          as ItemTag,
  'all-mail':             'mail'        as ItemTag,
  'fossils':              'fossil'      as ItemTag,
  'incense':              'incense'     as ItemTag,
  'type-enhancement':     'type-enhancing' as ItemTag,
  'plates':               'held-plate'  as ItemTag,
  'memories':             'memory'      as ItemTag,
  'drives':               'drive'       as ItemTag,
  'mulch':                'other'       as ItemTag,
  'loot':                 'treasure'    as ItemTag,
  'collectibles':         'treasure'    as ItemTag,
  'context-specific':     'key'         as ItemTag,
  'gameplay':             'key'         as ItemTag,
  'plot-advancement':     'key'         as ItemTag,
  'data-cards':           'key'         as ItemTag,
  'jewels':               'gem'         as ItemTag,
  'species-specific':     'holdable'    as ItemTag,
  'type-protection':      'berry-resist' as ItemTag,
  'bad-held-items':       'holdable'    as ItemTag,
  'training':             'vitamin'     as ItemTag,
  'flutes':               'other'       as ItemTag,
};


export class ItemTagBuilder extends TagBuilder {
  protected requiredCollections(): ('pokemon' | 'evolutions' | 'moves' | 'items' | 'abilities')[] {
    return ['items'];
  }

  private supplements: RawItemSupplement[] = [];
  private supplementMap = new Map<string, RawItemSupplement>();

  constructor() {
    super();
    this.loadSupplements();
  }

  private async loadSupplements(): Promise<void> {
    this.supplements = await fetchItemSupplements();
    for (const supplement of this.supplements) {
      this.supplementMap.set(slugify(supplement.name), supplement);
    }
  }

  protected async buildTags(): Promise<void> {
    for (const [itemId, item] of Object.entries(this.items)) {
      const showdownTags = this._getShowdownTags(itemId as ItemId);
      const pokeAPITags = this._getPokeAPITags(itemId as ItemId);
      const tags = Array.from(new Set([...showdownTags, ...pokeAPITags]));
      item.tags = tags as ItemTag[];
    }

    console.log(`Finished building tags. Writing to items.json...`);
    await this.save('items', this.items);
  }

  private _getShowdownTags(itemId: ItemId): ItemTag[] {
    const tags: ItemTag[] = [];
    const item = Dex.items.get(itemId);

    if (item.megaStone) tags.push('mega-stone' as ItemTag);
    if (item.isBerry) tags.push('berry' as ItemTag);
    if (item.isPokeball) tags.push('pokeball' as ItemTag);
    if (item.isGem) tags.push('gem' as ItemTag);
    if (item.zMove) tags.push('z-crystal' as ItemTag);
    if (item.onPlate) tags.push('plate' as ItemTag);
    if (item.onMemory) tags.push('memory' as ItemTag);
    if (item.onDrive) tags.push('drive' as ItemTag);
    if (item.naturalGift) tags.push('berry-natural-gift' as ItemTag);
    if (item.fling) tags.push('tossable' as ItemTag);
    if (item.boosts) tags.push('boosting' as ItemTag);
    if (item.ignoreKlutz) tags.push('ignore-klutz' as ItemTag);

    return tags;
  }

  private _getPokeAPITags = (itemId: ItemId): ItemTag[] => {
    const tags: ItemTag[] = [];
    const item = this.supplementMap.get(itemId);
    if (!item) return tags;

    const attributeTags = item.itemattributemaps
      .map(map => ATTRIBUTE_TAG_MAP[map.itemattribute.name])
      .filter(Boolean) as ItemTag[];

    const categoryTag = item.itemcategory?.name
      ? CATEGORY_TAG_MAP[item.itemcategory.name]
      : null;

    if (categoryTag) tags.push(categoryTag);
    tags.push(...attributeTags);

    return tags;
  }
}
