/**
 * pret's battle facility tables, at the pins of ADR 0005's 2026-12-27 update. They are pinned apart from the other pret reading: the commits differ, and no other
 * table is read from them.
 */

import { sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import {
  binarySet, binaryTrainer, crystalSets, emeraldApprenticeMoves, emeraldFactoryIvs, emeraldPike, emeraldPyramid, emeraldPyramidItems, emeraldSets, emeraldTrainers, narcMembers, platinumSet,
  platinumTrainer, rubySets, type PretSet, type PretTrainer,
} from './pretFacilities';
import { cDefines, sparseClone } from './pretSource';
import { emeraldTrainerHill, fireRedTrainerTower, type PretTowerTrainer } from './pretTowers';

export const PRET_FACILITY_PINS = {
  pokecrystal: { commit: 'cd787f948bdf0d9b3ecf63912e98511fe5c96d66', paths: ['/data/battle_tower/parties.asm'] },
  pokeruby: { commit: '5784633ce4ef7ade1a7f2d2d0c288e3d5e6cdd7f', paths: ['/src/data/battle_tower/'] },
  pokeemerald: { commit: 'd2e25d26edb99e4341377c8c42af1c41e452a635', paths: ['/src/data/battle_frontier/', '/src/battle_factory.c', '/src/battle_pike.c', '/src/battle_pyramid.c', '/include/constants/battle_frontier_mons.h', '/src/trainer_hill.c', '/include/constants/trainer_hill.h'] },
  pokefirered: { commit: 'ce6406d8c2eaf46d543c8a2606de0c3cb1951982', paths: ['/src/trainer_tower_sets.c', '/src/trainer_tower.c'] },
  pokediamond: { commit: 'b623abef1b4dfe204ca50aab42447ac00c134290', paths: ['/files/battle/b_tower/'] },
  pokeplatinum: { commit: '458f65910f3e7a7dc0b3aca3b28c2086ca1b5b96', paths: ['/res/trainers/frontier/', '/res/prebuilt/battle/b_pl_stage/pl_bsdpm.narc', '/generated/species.txt', '/generated/moves.txt', '/generated/items.txt', '/generated/natures.txt'] },
  pokeheartgold: { commit: '8b64f1e27998b3fd16611f1b8a2c31e0fc5796fa', paths: ['/files/a/2/0/2', '/files/a/2/0/3', '/files/a/2/0/4'] },
} as const;
type Repo = keyof typeof PRET_FACILITY_PINS;
export type PretFacilityFiles = Record<Repo, Record<string, Uint8Array>>;

const TENTS = ['Slateport', 'Verdanturf', 'Fallarbor'] as const;

export interface PretFacilityData {
  /** Ten level groups; a group is a tenth level. */
  crystal: PretSet[][];
  ruby: { level50: PretSet[]; level100: PretSet[] };
  emerald: {
    sets: PretSet[];
    trainers: PretTrainer[];
    /** The set positions above this are never picked at Level 50. */
    highTier: number;
    tents: Record<Lowercase<(typeof TENTS)[number]>, { sets: PretSet[]; trainers: PretTrainer[] }>;
    pyramid: ReturnType<typeof emeraldPyramid>;
    pike: ReturnType<typeof emeraldPike>;
    pyramidItems: ReturnType<typeof emeraldPyramidItems>;
    apprenticeMoves: string[];
    /** The Battle Factory's IVs by round: an ordinary trainer's, then the last. */
    factoryIvs: [number, number][];
  };
  diamond: { sets: PretSet[]; trainers: PretTrainer[] };
  platinum: { sets: PretSet[]; trainers: PretTrainer[]; hall: PretSet[] };
  heartgold: { trainers: PretTrainer[] };
  /** Trainer Hill's and Trainer Tower's trainers. */
  towers: PretTowerTrainer[];
}

const fail = (where: string, why: string): never => { throw new Error(`pret ${where}: ${why}`); };

export function extractPretFacilities(files: PretFacilityFiles): PretFacilityData {
  const bytes = (repo: Repo, path: string): Uint8Array => files[repo][path] ?? fail(`${repo}/${path}`, 'is missing');
  const text = (repo: Repo, path: string): string => new TextDecoder('utf-8', { fatal: true }).decode(bytes(repo, path));
  /** The files of a directory, by their number or name. */
  const under = (repo: Repo, dir: string): string[] => {
    const found = Object.keys(files[repo]).filter(path => path.startsWith(dir) && !path.slice(dir.length).startsWith('.')).sort();
    return found.length > 0 ? found : fail(`${repo}/${dir}`, 'holds no file');
  };

  const frontier = 'src/data/battle_frontier/';
  const mons = emeraldSets(text('pokeemerald', `${frontier}battle_frontier_mons.h`), 'gBattleFrontierMons');
  const tent = text('pokeemerald', `${frontier}battle_tent.h`);
  const tents = Object.fromEntries(TENTS.map(name => {
    const sets = emeraldSets(tent, `g${name}BattleTentMons`);
    const trainers = emeraldTrainers(tent, tent, `g${name}BattleTentTrainers`, sets.map(s => s.key));
    return [name.toLowerCase(), { sets: sets.map(s => s.set), trainers }];
  })) as PretFacilityData['emerald']['tents'];
  const highTier = cDefines(text('pokeemerald', 'include/constants/battle_frontier_mons.h')).get('FRONTIER_MONS_HIGH_TIER') ?? fail('pokeemerald', 'no high-tier mark');

  // Diamond and HeartGold store numbers, which are Platinum's: its lists of constants name them.
  const names = (path: string): ((n: number) => string) => {
    const lines = text('pokeplatinum', path).split('\n').filter(Boolean);
    return n => (lines[n] ?? fail(path, `has no line ${n}`)).replace(/^[A-Z]+_/, '').replace(/^CLASS_/, '').toLowerCase();
  };
  const [species, moves, items, natures] = [names('generated/species.txt'), names('generated/moves.txt'), names('generated/items.txt'), names('generated/natures.txt')];
  const numbered = (record: Uint8Array, where: string): PretSet => binarySet(record, { species, moves, items, natures }, where);
  /** Entry 0 of a set table is empty. */
  const table = (records: Uint8Array[], where: string) => records.slice(1).map((record, i) => numbered(record, `${where} ${i + 1}`));

  const platinum = 'res/trainers/frontier/';
  const order = text('pokeplatinum', `${platinum}frontier_pokemon.order`).split('\n').map(line => line.trim()).filter(Boolean);
  const platinumSets = order.slice(1).map(name => platinumSet(text('pokeplatinum', `${platinum}pokemon/${name.toLowerCase().replace(/^frontier_set_/, '')}.json`)));

  /** A binary trainer counts from the empty entry 0, which some lists name and no one can be given. */
  const archived = (record: Uint8Array, where: string): PretTrainer => {
    const { class: cls, sets } = binaryTrainer(record, where);
    return { class: cls, sets: sets.filter(n => n !== 0).map(n => n - 1) };
  };

  const rubyDir = 'src/data/battle_tower/';
  return {
    crystal: crystalSets(text('pokecrystal', 'data/battle_tower/parties.asm')),
    ruby: {
      level50: rubySets(text('pokeruby', `${rubyDir}level_50_mons.h`), 'gBattleTowerLevel50Mons'),
      level100: rubySets(text('pokeruby', `${rubyDir}level_100_mons.h`), 'gBattleTowerLevel100Mons'),
    },
    emerald: {
      sets: mons.map(m => m.set),
      trainers: emeraldTrainers(text('pokeemerald', `${frontier}battle_frontier_trainers.h`), text('pokeemerald', `${frontier}battle_frontier_trainer_mons.h`), 'gBattleFrontierTrainers', mons.map(m => m.key)),
      highTier,
      tents,
      pyramid: ['level_50', 'open_level'].flatMap(level => emeraldPyramid(text('pokeemerald', `${frontier}battle_pyramid_${level}_wild_mons.h`))),
      pike: emeraldPike(text('pokeemerald', 'src/battle_pike.c')),
      pyramidItems: emeraldPyramidItems(text('pokeemerald', 'src/battle_pyramid.c')),
      factoryIvs: emeraldFactoryIvs(text('pokeemerald', 'src/battle_factory.c')),
      apprenticeMoves: emeraldApprenticeMoves(text('pokeemerald', `${frontier}apprentice.h`)),
    },
    diamond: {
      sets: table(under('pokediamond', 'files/battle/b_tower/btdpm/').map(path => bytes('pokediamond', path)), 'pokediamond btdpm'),
      trainers: under('pokediamond', 'files/battle/b_tower/btdtr/').map(path => archived(bytes('pokediamond', path), path)),
    },
    platinum: {
      sets: platinumSets,
      trainers: under('pokeplatinum', `${platinum}data/`).map(path => {
        const { class: cls, sets } = platinumTrainer(text('pokeplatinum', path));
        return { class: cls, file: path.slice(path.lastIndexOf('/') + 1, -'.json'.length), sets: sets.filter(set => set !== order[0]).map(set => { const at = order.indexOf(set); return at > 0 ? at - 1 : fail(path, `names ${set}`); }) };
      }),
      hall: table(narcMembers(bytes('pokeplatinum', 'res/prebuilt/battle/b_pl_stage/pl_bsdpm.narc'), 'pl_bsdpm'), 'pl_bsdpm'),
    },
    towers: [
      ...emeraldTrainerHill(text('pokeemerald', `${frontier}trainer_hill.h`), text('pokeemerald', 'src/trainer_hill.c'), text('pokeemerald', 'include/constants/trainer_hill.h')),
      ...fireRedTrainerTower(text('pokefirered', 'src/trainer_tower_sets.c'), text('pokefirered', 'src/trainer_tower.c')),
    ],
    heartgold: { trainers: narcMembers(bytes('pokeheartgold', 'files/a/2/0/2'), 'a/2/0/2').map((b, i) => archived(b, `a/2/0/2 ${i}`)) },
  };
}

export async function clonePretFacilities(): Promise<PretFacilityData> {
  const files = await Promise.all(Object.entries(PRET_FACILITY_PINS).map(async ([repo, pin]) =>
    [repo, await sparseClone(`https://github.com/pret/${repo}.git`, pin.commit, pin.paths)] as const));
  return extractPretFacilities(Object.fromEntries(files) as PretFacilityFiles);
}

/** The paths are part of the key, since the extract changes with them. The number changes with a change to the parsing alone. */
const CACHE_KEY = `git sparse ${Object.entries(PRET_FACILITY_PINS).map(([repo, pin]) => `${repo}@${pin.commit}:${pin.paths.join(',')}`).join(' ')} v4`;

export async function fetchPretFacilitySource(cache: SourceCache, fetch: () => Promise<PretFacilityData> = clonePretFacilities): Promise<{ value: PretFacilityData; fetchedAt: string }> {
  const entry = await cache.get('pret-facilities', 'extract', CACHE_KEY, null, async () => JSON.stringify(await fetch()));
  return { value: JSON.parse(entry.body) as PretFacilityData, fetchedAt: entry.fetchedAt };
}

export const pretFacilitiesAdapter = sourceAdapter({
  refresh: 'pretfacilities',
  seed: 'rawPretFacilities',
  fixture: 'pretFacilities',
  fetch: cache => fetchPretFacilitySource(cache),
  check(_: PretFacilityData) {},
  record: ({ value, fetchedAt }: Fetched<PretFacilityData>) => ({
    repos: Object.fromEntries(Object.entries(PRET_FACILITY_PINS).map(([repo, pin]) => [repo, pin.commit])), retrieved: fetchedAt.slice(0, 10), sha256: sha256(JSON.stringify(value)),
  }),
});
