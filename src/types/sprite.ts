

export type SpriteSource =
  | 'home'
  | 'showdown'
  | 'showdown-animated'
  | 'dream-world'
  | 'official-artwork'
  | 'gen1'
  | 'gen2'
  | 'gen3'
  | 'gen4'
  | 'gen5'
  | 'gen6'
  | 'gen7'
  | 'gen8'
  | 'gen9';

export type SpriteVariant =
  | 'default'
  | 'shiny'
  | 'back'
  | 'back-shiny'
  | 'female'
  | 'female-shiny'
  | 'female-back'
  | 'female-back-shiny';

export interface SpriteRef {
  source: SpriteSource;
  variant: SpriteVariant;
  animated?: boolean;
  slug: string; // e.g. "bulbasaur", "mr-mime", "urshifu-single-strike"
}

export interface SpriteInfo {
  refs: SpriteRef[];
  officialArtworkId: number; // PokeApi artwork index number
}
