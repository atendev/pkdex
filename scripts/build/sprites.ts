import { loadJson } from "@utils/read"
import { POKEAPI_SOURCES, SHOWDOWN_SOURCES, SPRITE_VARIANTS, type ItemSpriteRef, type Pokemon, type SpeciesId, type SpriteRef, type SpriteSource, type SpriteVariant } from "@types";
import { imageUrlExists } from "@utils/sprites";
import { showdownSlugify, slugify } from "@utils/slugify";
import { writeDataFile } from "@utils/write";
import cliProgress from 'cli-progress';
import { log } from "@utils/logger";
import { fetchSprites } from "@utils/pokeapi";
import { Dex } from '@pkmn/dex';
import { ITEM_MAP } from '@build/lib/itemMap';

const BASE_SHOWDOWN_URL = 'https://play.pokemonshowdown.com/sprites/';

const CONCURRENCY = 5;

const elapsed = (ms: number): string => {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

interface PokeApiSprites {
  front_default: string | null;
  front_shiny: string | null;
  front_female: string | null;
  front_shiny_female: string | null;
  back_default: string | null;
  back_shiny: string | null;
  back_female: string | null;
  back_shiny_female: string | null;
  other: {
    home?: { front_default: string | null; front_shiny: string | null; front_female: string | null; front_shiny_female: string | null; };
    dream_world?: { front_default: string | null; front_female: string | null; };
    'official-artwork'?: { front_default: string | null; front_shiny: string | null; };
  };
}

export const buildSprites = async () => {
  const pokemon = await loadJson<Record<string, Pokemon>>('pokemon.json');
  const sprites: Record<string, SpriteRef[]> = {};

  const rawSprites = await fetchSprites();

  const spriteMap = new Map<string, PokeApiSprites>(
    rawSprites
      .filter((entry) => entry.pokemonsprites[0]?.sprites)
      .map((entry) => [entry.name, entry.pokemonsprites[0]!.sprites as unknown as PokeApiSprites])
  );

  const entries = Object.entries(pokemon);
  const bar = new cliProgress.SingleBar({
    format: 'Sprites [{bar}] {percentage}% | {value}/{total} | {slug}',
    clearOnComplete: true,
  }, cliProgress.Presets.shades_classic);

  console.log(`Building sprites...`);
  const startTime = Date.now();
  bar.start(entries.length, 0, { slug: '' });

  for (let i = 0; i < entries.length; i += CONCURRENCY) {
    const batch = entries.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(async ([slug, data]) => {
      const promises: Promise<SpriteRef>[] = [];

      for (const variant of SPRITE_VARIANTS) {
        for (const source of SHOWDOWN_SOURCES) {
          const gen = source.startsWith('gen') ? parseInt(source.slice(3)) : null;
          if (gen && data.generation > gen) continue;

          promises.push(
            buildShowdownUrl(slug, source, variant).then(spriteUrl => ({ source, variant, spriteUrl, slug } as SpriteRef))
          );
        }
      }

      const pokeApiData = spriteMap.get(data.id);
      for (const variant of SPRITE_VARIANTS) {
        for (const source of POKEAPI_SOURCES) {
          const spriteUrl = pokeApiData ? getPokeApiSpriteUrl(pokeApiData, source, variant) : '';
          promises.push(Promise.resolve({ source, variant, spriteUrl, slug } as SpriteRef));
        }
      }

      sprites[slug] = (await Promise.all(promises)).filter(s => s.spriteUrl);
      bar.increment(1, { slug });
    }));
  }

  bar.stop();
  console.log(`Finished building sprites in ${elapsed(Date.now() - startTime)}`);
  await writeDataFile('sprites.json', sprites);
}

const getPokeApiSpriteUrl = (sprites: PokeApiSprites, source: SpriteSource, variant: SpriteVariant): string => {
  switch (source) {
    case 'default': switch (variant) {
      case 'default':        return sprites.front_default ?? '';
      case 'shiny':          return sprites.front_shiny ?? '';
      case 'back':           return sprites.back_default ?? '';
      case 'back-shiny':     return sprites.back_shiny ?? '';
      case 'female':         return sprites.front_female ?? '';
      case 'female-shiny':   return sprites.front_shiny_female ?? '';
      case 'female-back':    return sprites.back_female ?? '';
      case 'female-back-shiny': return sprites.back_shiny_female ?? '';
    }
    case 'home': switch (variant) {
      case 'default':        return sprites.other.home?.front_default ?? '';
      case 'shiny':          return sprites.other.home?.front_shiny ?? '';
      case 'female':         return sprites.other.home?.front_female ?? '';
      case 'female-shiny':   return sprites.other.home?.front_shiny_female ?? '';
      default:               return '';
    }
    case 'dream-world': switch (variant) {
      case 'default':        return sprites.other.dream_world?.front_default ?? '';
      case 'female':         return sprites.other.dream_world?.front_female ?? '';
      default:               return '';
    }
    case 'official-artwork': switch (variant) {
      case 'default':        return sprites.other['official-artwork']?.front_default ?? '';
      case 'shiny':          return sprites.other['official-artwork']?.front_shiny ?? '';
      default:               return '';
    }
    default: return '';
  }
}

const BASE_POKEPASTE_ITEM_URL = 'https://pokepast.es/img/items/';
const BASE_POKESPRITE_ITEM_URL = 'https://raw.githubusercontent.com/msikma/pokesprite/master/items/';

export const buildItemSprites = async () => {
  const allItems = Dex.items.all().filter(item => {
    if (item.isNonstandard && item.isNonstandard !== 'Past') return false;
    if (item.num <= 0) return false;
    return true;
  });

  const itemSprites: Record<string, ItemSpriteRef[]> = {};

  const bar = new cliProgress.SingleBar({
    format: 'Item sprites [{bar}] {percentage}% | {value}/{total} | {slug}',
    clearOnComplete: true,
  }, cliProgress.Presets.shades_classic);

  console.log(`Building item sprites...`);
  const startTime = Date.now();
  bar.start(allItems.length, 0, { slug: '' });

  for (let i = 0; i < allItems.length; i += CONCURRENCY) {
    const batch = allItems.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(async (item) => {
      const id = slugify(item.name);
      const refs: ItemSpriteRef[] = [];

      const pokepasteUrl = `${BASE_POKEPASTE_ITEM_URL}${item.num}.png`;
      if (await imageUrlExists(pokepasteUrl)) {
        refs.push({ source: 'pokepaste', spriteUrl: pokepasteUrl });
      }

      const pokespritePath = ITEM_MAP[String(item.num)];
      if (pokespritePath) {
        const pokespriteUrl = `${BASE_POKESPRITE_ITEM_URL}${pokespritePath}.png`;
        if (await imageUrlExists(pokespriteUrl)) {
          refs.push({ source: 'pokesprite', spriteUrl: pokespriteUrl });
        }
      }

      if (refs.length > 0) itemSprites[id] = refs;
      bar.increment(1, { slug: id });
    }));
  }

  bar.stop();
  console.log(`Finished building item sprites in ${elapsed(Date.now() - startTime)}`);
  await writeDataFile('item-sprites.json', itemSprites);
}

const buildShowdownUrl = async (slug: string, source: SpriteSource, variant: SpriteVariant, animated?: boolean): Promise<string> => {
  let sourcePath: string = "";
  let variantPath: string = "";
  switch(source) {
    case 'showdown':
      if (slug.includes('gmax')) break;
      sourcePath = 'dex';
      break;
    case 'showdown-animated':
      if (slug.includes('gmax')) break;
      sourcePath = 'ani';
      break;
    case 'gen1':
      sourcePath = 'gen1';
      break;
    case 'gen2':
      sourcePath = 'gen2';
      break;
    case 'gen3':
      sourcePath = 'gen3';
      break;
    case 'gen4':
      sourcePath = 'gen4';
      break;
    case 'gen5':
      sourcePath = 'gen5';
      break;
    case 'home':
      sourcePath = 'home-centered';
      break;
  }
  // Showdown links look like 'ani-back' and 'ani-back-shiny' instead of 'back/ani' and 'back/shiny/ani'
  // Female sprites are included in the slug
  switch (variant) {
    case 'default':
      variantPath = '';
      break;
    case 'shiny':
      if (['gen1'].includes(source)) break;
      if (slug.includes('gmax')) break;
      variantPath = '-shiny';
      break;
    case 'back':
      if (['home', 'showdown'].includes(source)) break;
      if (slug.includes('gmax')) break;
      variantPath = '-back';
      break;
    case 'back-shiny':
      if (['gen1', 'home', 'showdown'].includes(source)) break;
      if (slug.includes('gmax')) break;
      variantPath = '-back-shiny';
      break;
  }

  if (!sourcePath && !variantPath) return '';

  const ext = source === 'showdown-animated' ? 'gif' : 'png';
  const url: string = `${BASE_SHOWDOWN_URL}${sourcePath}${variantPath}/${showdownSlugify(slug as SpeciesId)}.${ext}`;

  const exists: boolean = await imageUrlExists(url);
  if (!exists) {
    log('sprites:', `Missing sprite for ${slug} (${source} ${variant})\n\tTried URL: ${url}`);
  }
  return exists ? url : '';
}
