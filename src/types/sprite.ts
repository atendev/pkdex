

export type SpriteSource =
  | 'default'
  | 'home'
  | 'showdown'
  | 'showdown-animated'
  | 'dream-world'
  | 'official-artwork'
  | 'gen1'
  | 'gen2'
  | 'gen3'
  | 'gen4'
  | 'gen5';

export const SHOWDOWN_SOURCES: readonly SpriteSource[] = [
  'showdown',
  'showdown-animated',
  'gen1',
  'gen2',
  'gen3',
  'gen4',
  'gen5',
  'home'
] as const;

export const POKEAPI_SOURCES: readonly SpriteSource[] = [
  'default',
  'home',
  'dream-world',
  'official-artwork'
] as const;

export type SpriteVariant =
  | 'default'
  | 'shiny'
  | 'back'
  | 'back-shiny'
  | 'female'
  | 'female-shiny'
  | 'female-back'
  | 'female-back-shiny';

export const SPRITE_VARIANTS: readonly SpriteVariant[] = [
  'default',
  'shiny',
  'back',
  'back-shiny',
  'female',
  'female-shiny',
  'female-back',
  'female-back-shiny'
] as const;

export interface SpriteRef {
  source: SpriteSource;
  variant: SpriteVariant;
  animated?: boolean;
  spriteUrl: string;
  slug: string; // e.g. "bulbasaur", "mr-mime", "urshifu-single-strike"
}

export type ItemSpriteSource = 'pokepaste' | 'pokesprite';

export interface ItemSpriteRef {
  source: ItemSpriteSource;
  spriteUrl: string;
}
