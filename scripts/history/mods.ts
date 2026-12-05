import * as champions from '@pkmn/mods/champions';
import * as gen1jpn from '@pkmn/mods/gen1jpn';
import * as gen3frlg from '@pkmn/mods/gen3frlg';
import * as gen3rs from '@pkmn/mods/gen3rs';
import * as gen4pt from '@pkmn/mods/gen4pt';
import * as gen5bw1 from '@pkmn/mods/gen5bw1';
import * as gen6xy from '@pkmn/mods/gen6xy';
import * as gen7letsgo from '@pkmn/mods/gen7letsgo';
import * as gen7sm from '@pkmn/mods/gen7sm';

export type ModEntry = Readonly<Record<string, unknown>>;
export type ModTable = Readonly<Record<string, ModEntry>>;

export interface ModData {
  Moves?: ModTable;
  Pokedex?: ModTable;
  Abilities?: ModTable;
  Items?: ModTable;
  FormatsData?: ModTable;
  Learnsets?: ModTable;
}

/** The `@pkmn/mods` mod each version group reads. Patch-state mods are never listed. */
export const PKMN_MODS: Readonly<Record<string, { id: string; data: ModData }>> = {
  'red-green-japan': { id: 'gen1jpn', data: gen1jpn as ModData },
  'ruby-sapphire': { id: 'gen3rs', data: gen3rs as ModData },
  'firered-leafgreen': { id: 'gen3frlg', data: gen3frlg as ModData },
  platinum: { id: 'gen4pt', data: gen4pt as ModData },
  'black-white': { id: 'gen5bw1', data: gen5bw1 as ModData },
  'x-y': { id: 'gen6xy', data: gen6xy as ModData },
  'sun-moon': { id: 'gen7sm', data: gen7sm as ModData },
  'lets-go-pikachu-lets-go-eevee': { id: 'gen7letsgo', data: gen7letsgo as ModData },
  champions: { id: 'champions', data: champions as ModData },
};
