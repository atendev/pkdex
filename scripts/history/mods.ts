import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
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

export type ModId = 'champions' | 'gen1jpn' | 'gen3frlg' | 'gen3rs' | 'gen4pt' | 'gen5bw1' | 'gen6xy' | 'gen7letsgo' | 'gen7sm' | 'gen8bdsp' | 'gen8legends';

export interface ModData {
  Moves?: ModTable;
  Pokedex?: ModTable;
  /** `@pkmn/mods` names its species table `Species`. */
  Species?: ModTable;
  Abilities?: ModTable;
  Items?: ModTable;
  FormatsData?: ModTable;
  Learnsets?: ModTable;
}

const require = createRequire(import.meta.url);
const SIM_MODS = join(dirname(require.resolve('@pkmn/sim')), '../data/mods');

/** `@pkmn/sim` does not export its mod tables, so they are required by path from the installed package. */
function simMod(id: ModId, files: readonly (readonly [file: string, table: keyof ModData])[]): { id: ModId; data: ModData } {
  const data: ModData = {};
  for (const [file, table] of files) data[table] = (require(join(SIM_MODS, id, file)) as Record<string, ModTable>)[table]!;
  return { id, data };
}

const SIM_PRESENCE = [['pokedex', 'Pokedex'], ['formats-data', 'FormatsData'], ['learnsets', 'Learnsets']] as const;

/** The `@pkmn/mods` or `@pkmn/sim` mod each version group reads. Patch-state mods are never listed. */
export const PKMN_MODS: Readonly<Record<string, { id: ModId; data: ModData }>> = {
  'red-green-japan': { id: 'gen1jpn', data: gen1jpn as ModData },
  'ruby-sapphire': { id: 'gen3rs', data: gen3rs as ModData },
  'firered-leafgreen': { id: 'gen3frlg', data: gen3frlg as ModData },
  platinum: { id: 'gen4pt', data: gen4pt as ModData },
  'black-white': { id: 'gen5bw1', data: gen5bw1 as ModData },
  'x-y': { id: 'gen6xy', data: gen6xy as ModData },
  'sun-moon': { id: 'gen7sm', data: gen7sm as ModData },
  'lets-go-pikachu-lets-go-eevee': { id: 'gen7letsgo', data: gen7letsgo as ModData },
  champions: { id: 'champions', data: champions as ModData },
  'brilliant-diamond-shining-pearl': simMod('gen8bdsp', [...SIM_PRESENCE, ['moves', 'Moves'], ['abilities', 'Abilities'], ['items', 'Items']]),
  'legends-arceus': simMod('gen8legends', SIM_PRESENCE),
};
