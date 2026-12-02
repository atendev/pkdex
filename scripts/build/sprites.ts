import { POKEAPI_SOURCES, SPRITE_VARIANTS, type ItemSpriteRef, type Pokemon, type SpriteRef, type SpriteSource, type SpriteVariant } from "@types";
import type { RawSprite } from "../pipeline/rawTypes";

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

/**
 * Stub until the sprite model lands: PokeAPI sprite URLs only, straight from the GraphQL rows.
 * Showdown URLs are gone because checking them needed a HEAD request per URL, and transform steps
 * never touch the network.
 */
export const buildSprites = (
  pokemon: Readonly<Record<string, Pokemon>>,
  rawSprites: readonly RawSprite[],
): Record<string, SpriteRef[]> => {
  const sprites: Record<string, SpriteRef[]> = {};
  const spriteMap = new Map<string, PokeApiSprites>(
    rawSprites
      .filter(entry => entry.pokemonsprites[0]?.sprites)
      .map(entry => [entry.name, entry.pokemonsprites[0]!.sprites as unknown as PokeApiSprites]),
  );

  for (const [slug, data] of Object.entries(pokemon)) {
    const pokeApiData = spriteMap.get(data.id);
    const refs: SpriteRef[] = [];
    for (const variant of SPRITE_VARIANTS) {
      for (const source of POKEAPI_SOURCES) {
        const spriteUrl = pokeApiData ? getPokeApiSpriteUrl(pokeApiData, source, variant) : '';
        if (spriteUrl) refs.push({ source, variant, spriteUrl, slug } as SpriteRef);
      }
    }
    sprites[slug] = refs;
  }
  return sprites;
};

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


/** Stub until the sprite model lands. The old probe of pokepaste and pokesprite URLs needed the network. */
export const buildItemSprites = (): Record<string, ItemSpriteRef[]> => ({});
