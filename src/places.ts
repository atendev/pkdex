import type { Core } from './core.js';
import type { Dex, ItemsNamespace } from './dex.js';
import { deepFreeze } from './loader.js';
import type { ItemPickup, Shop, ShopIndexRow } from './records.js';

/** `scope` is the game IDs a view answers for. Without it, every game answers. */
export function buildShopLookup(core: Core, scope?: readonly string[]): Dex['shops'] {
  const seen = (shop: { games: readonly string[] }) => !scope || shop.games.some(game => scope.includes(game));
  return {
    get: async (shopId, options) => {
      if (!/^[a-z0-9-]+$/.test(shopId) || shopId === 'index') return undefined;
      const shop = await core.loader.maybe<Shop>(`shops/${shopId}.json`, options?.signal);
      return (shop && seen(shop) ? deepFreeze(shop) : undefined) as never;
    },
    list: async options => deepFreeze(((await core.loader.maybe<ShopIndexRow[]>('shops/index.json', options?.signal)) ?? []).filter(seen)) as never,
  };
}

export function buildPickups(core: Core, scope?: readonly string[]): ItemsNamespace['pickups'] {
  return async (itemId, options) => {
    const current = await core.resolveId('items', 'items', itemId, options?.signal);
    if (current === undefined) return undefined;
    const rows = (await core.loader.maybe<ItemPickup[]>(`indexes/item-pickups/${current}.json`, options?.signal)) ?? [];
    return deepFreeze(scope === undefined ? rows : rows.filter(row => scope.includes(row.game))) as never;
  };
}
