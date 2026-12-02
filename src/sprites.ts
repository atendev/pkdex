import { badArgument, PkdexError } from './errors.js';
import type { Core } from './core.js';
import type { Dex } from './dex.js';
import { findForme } from './entities.js';
import { ITEM_SPRITE, SPRITE_FILES } from './generated/sprite-vocabulary.js';
import { deepFreeze } from './loader.js';
import type { ItemSpriteUrl, SpriteRequest, SpriteUrl } from './records.js';

interface Entry { stem: string; sets: Record<string, string[]>; stems?: Record<string, Record<string, string>> }
interface SpriteFile { species: string; formes: Record<string, Entry>; appearances: (Entry & { forme: string; appearance: string })[] }

type Present = { set: string; variant: string; stem: string }[];

const present = (entry: Entry): Present =>
  Object.entries(entry.sets).flatMap(([set, variants]) => variants.map(variant => ({ set, variant, stem: entry.stems?.[set]?.[variant] ?? entry.stem })));

const withSlash = (base: string) => (base.endsWith('/') ? base : `${base}/`);

function checkRequest(request: unknown): SpriteRequest {
  const r = request as Partial<SpriteRequest> | null;
  if (typeof r !== 'object' || r === null || typeof r.set !== 'string' || typeof r.variant !== 'string') throw badArgument('a sprite request is { set, variant }, both strings');
  return r as SpriteRequest;
}

export function buildSprites(core: Core, items: Dex['items']): Dex['sprites'] {
  const base = async (signal?: AbortSignal): Promise<string> => {
    if (core.spriteBase !== undefined) return withSlash(core.spriteBase);
    const commit = (await core.loader.meta(signal)).sources.sprites;
    if (typeof commit !== 'string' || commit.length === 0) throw new PkdexError('bad-data', 'meta.json has no sources.sprites, so pass spriteBase', { path: 'meta.json' });
    return `https://raw.githubusercontent.com/PokeAPI/sprites/${commit}/sprites/`;
  };

  const urlFor = (root: string, set: string, variant: string, stem: string): string | undefined => {
    const where = Object.hasOwn(SPRITE_FILES, `${set}/${variant}`) ? SPRITE_FILES[`${set}/${variant}`]! : undefined;
    if (where === undefined) return undefined;
    const cut = where.lastIndexOf('/');
    return `${root}${where.slice(0, cut)}/${stem}.${where.slice(cut + 1)}`;
  };

  /** The sprite entry of a forme or an appearance pair. A default appearance is the forme's entry (spec 9.2). */
  async function entryOf(subject: unknown, signal?: AbortSignal): Promise<Entry | undefined> {
    const ref = typeof subject === 'string' ? { forme: subject } : (subject as { forme?: unknown; appearance?: unknown });
    if (typeof ref !== 'object' || ref === null || typeof ref.forme !== 'string' || (ref.appearance !== undefined && typeof ref.appearance !== 'string')) {
      throw badArgument('a sprite subject is a forme ID, { forme, appearance } or { item }');
    }
    const found = await findForme(core, ref.forme, signal);
    if (found === undefined) return undefined;
    const file = await core.loader.maybe<SpriteFile>(`sprites/${found.forme.species}.json`, signal);
    if (file === undefined) return undefined;
    const appearance = ref.appearance as string | undefined;
    if (appearance !== undefined && appearance !== found.forme.defaultAppearance) {
      return file.appearances.find(a => a.forme === found.current && a.appearance === appearance);
    }
    return file.formes[found.current];
  }

  const isItem = (subject: unknown): subject is { item: string } => typeof subject === 'object' && subject !== null && 'item' in subject;

  async function itemUrl(itemId: unknown, signal?: AbortSignal): Promise<ItemSpriteUrl | undefined> {
    if (typeof itemId !== 'string') throw badArgument('sprites: an item ID must be a string');
    const item = await items.get(itemId, { signal });
    const stem = item?.sprites?.default;
    return stem === undefined ? undefined : deepFreeze({ url: `${await base(signal)}${ITEM_SPRITE.folder}/${stem}.${ITEM_SPRITE.extension}` });
  }

  async function pick(subject: unknown, requests: readonly SpriteRequest[], signal?: AbortSignal): Promise<SpriteUrl | undefined> {
    const entry = await entryOf(subject, signal);
    if (entry === undefined) return undefined;
    const all = present(entry);
    for (const { set, variant } of requests) {
      const hit = all.find(p => p.set === set && p.variant === variant);
      const url = hit && urlFor(await base(signal), set, variant, hit.stem);
      if (url !== undefined) return deepFreeze({ url, set, variant }) as never;
    }
    return undefined;
  }

  return {
    async url(subject: unknown, requestOrOptions?: unknown, maybeOptions?: { signal?: AbortSignal }) {
      if (isItem(subject)) return itemUrl(subject.item, (requestOrOptions as { signal?: AbortSignal } | undefined)?.signal);
      const request = checkRequest(requestOrOptions);
      return pick(subject, [request], maybeOptions?.signal);
    },
    async first(subject: unknown, requests: unknown, options?: { signal?: AbortSignal }) {
      if (!Array.isArray(requests) || requests.length === 0) throw badArgument('sprites.first takes a non-empty list of { set, variant }');
      return pick(subject, requests.map(checkRequest), options?.signal);
    },
    async list(subject: unknown, options?: { signal?: AbortSignal }) {
      if (isItem(subject)) {
        const one = await itemUrl(subject.item, options?.signal);
        return deepFreeze(one === undefined ? [] : [one]);
      }
      const entry = await entryOf(subject, options?.signal);
      if (entry === undefined) return deepFreeze([]);
      const root = await base(options?.signal);
      const out: SpriteUrl[] = [];
      for (const { set, variant, stem } of present(entry)) {
        const url = urlFor(root, set, variant, stem);
        if (url !== undefined) out.push({ url, set, variant } as SpriteUrl);
      }
      return deepFreeze(out);
    },
  } as unknown as Dex['sprites'];
}
