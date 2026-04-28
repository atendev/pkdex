import type { GameId, Generation, PokedexId, Region, SpeciesId, VersionGroupName } from "./index.js";


export interface PokedexRegistry {
  id: SpeciesId;
  entryNumber: number;
  name: string;
}

export interface Pokedex {
  id: PokedexId;
  name: string;
  generation: Generation;
  region: Region;
  description: string;
  isMainSeries: boolean;
  expansions?: PokedexId[];
  isDLC: boolean;
  parentPokedex?: PokedexId;
  versionGroup: VersionGroupName;
  games: GameId[];
  entries: PokedexRegistry[];
}

export const EXPANSION_DEXES: PokedexId[] = ['isle-of-armor', 'crown-tundra', 'kitakami', 'blueberry'] as PokedexId[];

// Maps a parent game with DLC dexes
export const PARENT_DEXES: Record<string, PokedexId[]> = {
  'galar': ['isle-of-armor', 'crown-tundra'] as PokedexId[],
  'paldea': ['kitakami','blueberry'] as PokedexId[],
}

export const REGIONAL_OVERRIDES: Record<string, Record<string, string[]>> = {
  'alola':{
    'rattata': ['rattata-alola'],
    'raticate': ['raticate-alola'],
    'sandshrew': ['sandshrew-alola'],
    'sandslash': ['sandslash-alola'],
    'vulpix': ['vulpix-alola'],
    'ninetales': ['ninetales-alola'],
    'diglett': ['diglett-alola'],
    'dugtrio': ['dugtrio-alola'],
    'meowth': ['meowth-alola'],
    'persian': ['persian-alola'],
    'geodude': ['geodude-alola'],
    'graveler': ['graveler-alola'],
    'golem': ['golem-alola'],
    'grimer': ['grimer-alola'],
    'muk': ['muk-alola'],
    'exeggutor': ['exeggutor-alola'],
    'marowak': ['marowak-alola'],
    'raichu': ['raichu-alola'],
  },
  'galar': {
    'meowth': ['meowth-galar'],
    'ponyta': ['ponyta-galar'],
    'rapidash': ['rapidash-galar'],
    'slowpoke': ['slowpoke-galar'],
    'slowbro': ['slowbro-galar'],
    'slowking': ['slowking-galar'],
    'farfetchd': ['farfetchd-galar'],
    'weezing': ['weezing-galar'],
    'mr-mime': ['mr-mime-galar'],
    'articuno': ['articuno-galar'],
    'zapdos': ['zapdos-galar'],
    'moltres': ['moltres-galar'],
    'corsola': ['corsola-galar'],
    'zigzagoon': ['zigzagoon-galar'],
    'linoone': ['linoone-galar'],
    'darumaka': ['darumaka-galar'],
    'darmanitan': ['darmanitan-galar', 'darmanitan-galar-zen'],
    'yamask': ['yamask-galar'],
    'stunfisk': ['stunfisk-galar'],
  },
  'hisui': {
    'growlithe': ['growlithe-hisui'],
    'arcanine': ['arcanine-hisui'],
    'voltorb': ['voltorb-hisui'],
    'electrode': ['electrode-hisui'],
    'typhlosion': ['typhlosion-hisui'],
    'qwilfish': ['qwilfish-hisui'],
    'sneasel': ['sneasel-hisui'],
    'samurott': ['samurott-hisui'],
    'lilligant': ['lilligant-hisui'],
    'zorua': ['zorua-hisui'],
    'zoroark': ['zoroark-hisui'],
    'braviary': ['braviary-hisui'],
    'sliggoo': ['sliggoo-hisui'],
    'goodra': ['goodra-hisui'],
    'avalugg': ['avalugg-hisui'],
    'decidueye': ['decidueye-hisui'],
  },
  'paldea': {
    'tauros': ['tauros-paldea-combat', 'tauros-paldea-blaze', 'tauros-paldea-aqua'],
    'wooper': ['wooper-paldea'],
  },
  'blueberry': {
    'exeggutor': ['exeggutor-alola'],
    'diglett': ['diglett-alola'],
    'dugtrio': ['dugtrio-alola'],
    'grimer': ['grimer-alola'],
    'muk': ['muk-alola'],
    'slowpoke': ['slowpoke-galar'],
    'slowbro': ['slowbro-galar'],
    'slowking': ['slowking-galar'],
    'geodude': ['geodude-alola'],
    'graveler': ['graveler-alola'],
    'golem': ['golem-alola'],
    'qwilfish': ['qwilfish-hisui'],
    'sandshrew': ['sandshrew-alola'],
    'sandslash': ['sandslash-alola'],
    'vulpix': ['vulpix-alola'],
    'ninetales': ['ninetales-alola'],
  }
}
