import '../history/base';
import { Dex } from '@pkmn/dex';
import * as letsGo from '@pkmn/mods/gen7letsgo';
import { z } from 'zod';
import { SHADOW_TYPE_ID } from '../history/chart';
import { toId } from '../ids/toId';
import { pastEfforts } from '../history/pokeapiRows';
import type { Bulbapedia } from '../history/bulbapedia';
import type { Pkhex } from '../history/pkhex';
import type { ZaTextport } from '../history/zaTextport';
import type { Finding } from '../pipeline/report';
import type { RawGameVersion, RawStatPast } from '../pipeline/rawTypes';
import { MECHANIC_STATES, type MechanicKey, type Mechanics } from '../schema/world.ts';

export const MECHANIC_SOURCES = ['pokeapi', '@pkmn/dex', '@pkmn/data', '@pkmn/mods', '@pkmn/sim', 'smogon/pokemon-showdown', 'za-textport', 'bulbapedia', 'pkhex'] as const;

const cell = <K extends MechanicKey>(key: K) => z.object({
  state: z.enum(MECHANIC_STATES[key]),
  source: z.enum(MECHANIC_SOURCES).optional(),
  check: z.string().min(1).optional(),
  reason: z.string().min(1),
  added: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).strict();

export const MechanicsTableSchema = z.object({
  entries: z.array(z.object({
    key: z.string().min(1),
    mechanics: z.object({
      abilities: cell('abilities'), hiddenAbilities: cell('hiddenAbilities'), natures: cell('natures'), heldItems: cell('heldItems'),
      specialStat: cell('specialStat'), moveCategory: cell('moveCategory'), evolution: cell('evolution'), breeding: cell('breeding'),
      effortYield: cell('effortYield'), accuracy: cell('accuracy'), pp: cell('pp'),
    }).strict(),
  }).strict()),
}).strict();

export type MechanicsTable = z.infer<typeof MechanicsTableSchema>;

const KEYS = Object.keys(MECHANIC_STATES) as MechanicKey[];

/** Each version group's mechanic states, without their citations. */
export function mechanicStates(table: MechanicsTable): Record<string, Mechanics> {
  return Object.fromEntries(table.entries.map(e => [e.key, Object.fromEntries(KEYS.map(k => [k, e.mechanics[k].state])) as Mechanics]));
}

/** Each version group's `abilities` mechanic with its source, which presence reads for a group a mod says has no abilities. */
export function abilitiesMechanics(table: MechanicsTable): Record<string, { state: string; source?: string }> {
  return Object.fromEntries(table.entries.map(e => [e.key, { state: e.mechanics.abilities.state, ...(e.mechanics.abilities.source ? { source: e.mechanics.abilities.source } : {}) }]));
}

export interface MechanicsInput {
  table: MechanicsTable;
  rawGames: readonly RawGameVersion[];
  pokemon: readonly { name: string; pokemonstats: readonly { base_stat: number; effort: number; stat: { name: string } }[] }[];
  statPast: readonly RawStatPast[];
  learnRows: readonly { pokemon: { name: string }; movelearnmethod: { name: string }; versiongroup: { name: string } }[];
  formes: Readonly<Record<string, { heldItems?: readonly { game: string }[] }>>;
  /** The Legends: Z-A datamine. A cell it proves needs it. */
  zat?: ZaTextport;
  /** The Bulbapedia extracts. A cell they prove needs them. */
  bulbapedia?: Bulbapedia;
  /** The PKHeX tables. A cell they prove needs them. */
  pkhex?: Pkhex;
}

interface Group {
  id: string;
  generation: number;
  versions: ReadonlySet<string>;
}

interface Evidence {
  /** Species with an egg learn source in `@pkmn`, by generation. */
  pkmnEggSpecies(generation: number): Promise<number>;
  /** PokeAPI egg-method learn rows in every version group of a generation. */
  pokeapiEggRows(generation: number): number;
  /** Pokémon that learn a move in a generation and have a nonzero effort yield in it. */
  yielding(generation: number): number;
  formes: MechanicsInput['formes'];
  zat?: ZaTextport;
  bulbapedia?: Bulbapedia;
  pkhex?: Pkhex;
}

/** `undefined` when the claim holds, else what contradicts it. */
type Verdict = string | undefined;

interface Proof {
  source: (typeof MECHANIC_SOURCES)[number];
  proves: { [K in MechanicKey]?: Mechanics[K] };
  /** Set when the evidence speaks for these version groups only. */
  groups?: readonly string[];
  generations: readonly number[];
  holds(group: Group, evidence: Evidence): Verdict | Promise<Verdict>;
}

const dexOf = (generation: number) => Dex.forGen(generation as Parameters<typeof Dex.forGen>[0]);
const standard = <T extends { exists: boolean; isNonstandard?: string | null }>(entries: readonly T[]): T[] => entries.filter(e => e.exists && !e.isNonstandard);
const species = (generation: number) => standard(dexOf(generation).species.all());
const abilities = (generation: number) => standard(dexOf(generation).abilities.all()).filter(a => a.id !== 'noability');
const withHidden = (generation: number) => species(generation).filter(s => s.abilities.H);
const fail = (broken: boolean, message: string): Verdict => (broken ? message : undefined);

function wildHeld(g: Group, evidence: Evidence): Verdict {
  const wild = Object.entries(evidence.formes).find(([, f]) => f.heldItems?.some(h => g.versions.has(h.game)));
  return wild && `forme ${wild[0]} has a wild held item in ${g.id}`;
}

function mixedTypes(generation: number): string[] {
  const categories = new Map<string, Set<string>>();
  for (const move of standard(dexOf(generation).moves.all())) {
    if (move.category === 'Status' || move.type === '???' || toId(move.type) === SHADOW_TYPE_ID) continue;
    categories.set(move.type, (categories.get(move.type) ?? new Set<string>()).add(move.category));
  }
  return [...categories].filter(([, held]) => held.size > 1).map(([type]) => type);
}

function letsGoAbilities(): Verdict {
  const pokedex: Record<string, Record<string, unknown>> = { gengar: { abilities: { 0: 'Cursed Body', H: 'Levitate' } } };
  const noAbility: Record<string, unknown> = {};
  const init = (letsGo.Scripts as unknown as { init(this: unknown): void }).init;
  init.call({ data: { Pokedex: pokedex }, modData: (table: string, id: string) => (table === 'Pokedex' ? pokedex[id] : noAbility) });
  return fail(JSON.stringify(pokedex.gengar!.abilities) !== '{"0":"No Ability"}', 'the gen7letsgo mod no longer replaces abilities with "No Ability"');
}

const LETS_GO = 'lets-go-pikachu-lets-go-eevee';
const ZA_GROUPS = ['legends-za', 'mega-dimension'] as const;
const from = (first: number, last = 9) => Array.from({ length: last - first + 1 }, (_, i) => first + i);

/** One proof for every `check` a row of `tables/mechanics.json` may cite. */
export const MECHANIC_PROOFS: Readonly<Record<string, Proof>> = {
  'mechanics:abilities-standard': {
    source: '@pkmn/dex', proves: { abilities: 'present' }, generations: from(3),
    holds: g => fail(!abilities(g.generation).length, `generation ${g.generation} has no standard ability`),
  },
  'mechanics:abilities-placeholder': {
    source: '@pkmn/dex', proves: { abilities: 'absent', hiddenAbilities: 'absent' }, generations: [1, 2],
    holds: g => fail(abilities(g.generation).length > 0 || withHidden(g.generation).length > 0, `generation ${g.generation} has a standard ability beside the placeholder, or a hidden ability slot`),
  },
  'mechanics:lets-go-no-ability': {
    source: '@pkmn/mods', proves: { abilities: 'stored', hiddenAbilities: 'stored' }, generations: [7], groups: [LETS_GO],
    holds: letsGoAbilities,
  },
  'mechanics:hidden-slot': {
    source: '@pkmn/dex', proves: { hiddenAbilities: 'present' }, generations: from(5),
    holds: g => fail(!withHidden(g.generation).length, `no species of generation ${g.generation} has a hidden ability slot`),
  },
  'mechanics:no-hidden-slot': {
    source: '@pkmn/dex', proves: { hiddenAbilities: 'absent' }, generations: [3, 4],
    holds: g => fail(withHidden(g.generation).length > 0, `${withHidden(g.generation)[0]?.id} has a hidden ability slot in generation ${g.generation}`),
  },
  'mechanics:natures-standard': {
    source: '@pkmn/dex', proves: { natures: 'present' }, generations: from(3),
    holds: g => fail(!standard(dexOf(g.generation).natures.all()).length, `generation ${g.generation} has no standard nature`),
  },
  'mechanics:natures-future': {
    source: '@pkmn/dex', proves: { natures: 'absent' }, generations: [1, 2],
    holds: g => fail(dexOf(g.generation).natures.all().some(n => n.isNonstandard !== 'Future'), `a nature of generation ${g.generation} is not Future`),
  },
  'mechanics:held-items-standard': {
    source: '@pkmn/dex', proves: { heldItems: 'present' }, generations: from(2),
    holds: g => fail(!standard([dexOf(g.generation).items.get('leftovers')]).length, `Leftovers is not standard in generation ${g.generation}`),
  },
  'mechanics:held-items-none': {
    source: '@pkmn/dex', proves: { heldItems: 'absent' }, generations: [1],
    holds: (g, evidence) => {
      const dex = dexOf(g.generation);
      const held = standard(dex.items.all()).find(i => !i.isPokeball && !i.name.endsWith(' Stone'));
      if (held) return `${held.id} is a standard item in generation ${g.generation} and neither a ball nor a stone`;
      if (dex.items.get('leftovers').isNonstandard !== 'Future') return `Leftovers is not Future in generation ${g.generation}`;
      return wildHeld(g, evidence);
    },
  },
  // Bulbapedia states these three: Let's Go (revision 4686418), Legends: Arceus (4670638) and Legends: Z-A (4683246). The data may not contradict them.
  'mechanics:bulbapedia-no-held-items': {
    source: 'bulbapedia', proves: { heldItems: 'absent' }, generations: [7, 8], groups: [LETS_GO, 'legends-arceus'],
    holds: (g, evidence) => wildHeld(g, evidence),
  },
  'mechanics:bulbapedia-za-held-items': {
    source: 'bulbapedia', proves: { heldItems: 'present' }, generations: [9], groups: ZA_GROUPS,
    holds: () => undefined,
  },
  'mechanics:special-split': {
    source: '@pkmn/dex', proves: { specialStat: 'split' }, generations: from(2),
    holds: g => fail(species(g.generation).every(s => s.baseStats.spa === s.baseStats.spd), `every species of generation ${g.generation} has equal Special Attack and Special Defense`),
  },
  'mechanics:special-combined': {
    source: '@pkmn/dex', proves: { specialStat: 'combined' }, generations: [1],
    holds: g => {
      const split = species(g.generation).find(s => s.baseStats.spa !== s.baseStats.spd);
      return split && `${split.id} has two Special stats in generation ${g.generation}`;
    },
  },
  'mechanics:category-per-move': {
    source: '@pkmn/dex', proves: { moveCategory: 'per-move' }, generations: from(4),
    holds: g => fail(!mixedTypes(g.generation).length, `every type of generation ${g.generation} has one damage category`),
  },
  'mechanics:category-by-type': {
    source: '@pkmn/dex', proves: { moveCategory: 'by-type' }, generations: [1, 2, 3],
    holds: g => {
      const mixed = mixedTypes(g.generation);
      return fail(mixed.length > 0, `generation ${g.generation} types with both damage categories: ${mixed.join(', ')}`);
    },
  },
  'mechanics:evolution-prevo': {
    source: '@pkmn/dex', proves: { evolution: 'present' }, generations: from(1),
    holds: g => fail(!species(g.generation).some(s => s.prevo), `no species of generation ${g.generation} has a prevo`),
  },
  'mechanics:egg-learns': {
    source: '@pkmn/dex', proves: { breeding: 'present' }, generations: from(2),
    holds: async (g, evidence) => {
      const [pkmn, pokeapi] = [await evidence.pkmnEggSpecies(g.generation), evidence.pokeapiEggRows(g.generation)];
      return fail(!pkmn || !pokeapi, `generation ${g.generation} has ${pkmn} species with an egg learn source in @pkmn and ${pokeapi} PokeAPI egg rows`);
    },
  },
  'mechanics:no-egg-learns': {
    source: '@pkmn/dex', proves: { breeding: 'absent' }, generations: [1],
    holds: async (g, evidence) => {
      const [pkmn, pokeapi] = [await evidence.pkmnEggSpecies(g.generation), evidence.pokeapiEggRows(g.generation)];
      return fail(pkmn > 0 || pokeapi > 0, `generation ${g.generation} has ${pkmn} species with an egg learn source in @pkmn and ${pokeapi} PokeAPI egg rows`);
    },
  },
  'mechanics:za-textport-abilities': {
    source: 'za-textport', proves: { abilities: 'stored' }, generations: [9], groups: ZA_GROUPS,
    holds: (_, evidence) => fail(!evidence.zat?.data.personal.length, 'the dump has no personal row with an ability'),
  },
  'mechanics:za-textport-hidden-slot': {
    source: 'za-textport', proves: { hiddenAbilities: 'stored' }, generations: [9], groups: ZA_GROUPS,
    holds: (_, evidence) => fail(!evidence.zat?.hasHiddenSlot(), 'no row of the dump has a hidden ability apart from its normal slots'),
  },
  'mechanics:za-textport-effort-yields': {
    source: 'za-textport', proves: { effortYield: 'present' }, generations: [9], groups: ZA_GROUPS,
    holds: (_, evidence) => fail(!evidence.zat?.hasEffortYield(), 'no row of the dump yields effort points'),
  },
  'mechanics:arceus-effort-values': {
    source: 'bulbapedia', proves: { effortYield: 'stored' }, generations: [8], groups: ['legends-arceus'],
    holds: (g, evidence) => fail(!evidence.bulbapedia?.effortValues().gaining.includes(g.id),
      'the Effort values page does not say the game adds effort values'),
  },
  'mechanics:za-textport-egg-groups': {
    source: 'za-textport', proves: { breeding: 'stored' }, generations: [9], groups: ZA_GROUPS,
    holds: (_, evidence) => fail(!evidence.zat?.data.personal.length, 'the dump has no personal row with egg groups'),
  },
  'mechanics:pkhex-stored': {
    source: 'pkhex', proves: { abilities: 'stored', hiddenAbilities: 'stored', breeding: 'stored', effortYield: 'stored' },
    generations: [7, 8], groups: [LETS_GO, 'legends-arceus'],
    holds: (g, evidence) => fail(!Object.keys(evidence.formes).some(id => evidence.pkhex?.forme(id, g.id)?.eggGroups), 'the PKHeX table has no row with egg groups'),
  },
  'mechanics:accuracy-standard': {
    source: '@pkmn/dex', proves: { accuracy: 'present', pp: 'present' }, generations: from(1),
    holds: g => fail(!standard(dexOf(g.generation).moves.all()).some(mv => typeof mv.accuracy === 'number' && mv.pp > 1), `no move of generation ${g.generation} has an accuracy and power points`),
  },
  'mechanics:za-no-accuracy': {
    source: 'za-textport', proves: { accuracy: 'absent', pp: 'absent' }, generations: [9], groups: ZA_GROUPS,
    holds: (_, evidence) => {
      const moves = evidence.zat?.data.moves ?? [];
      return fail(!moves.length || moves.some(mv => 'accuracy' in mv || 'pp' in mv), 'the dump has no move row, or one has an accuracy or power points');
    },
  },
  'mechanics:effort-yields': {
    source: 'pokeapi', proves: { effortYield: 'present' }, generations: from(3),
    holds: (g, evidence) => fail(!evidence.yielding(g.generation), `no Pokémon has a nonzero effort yield in generation ${g.generation}`),
  },
};

function evidenceOf(input: MechanicsInput, groups: ReadonlyMap<string, Group>): Evidence {
  const eggRows = new Map<number, number>();
  const learners = new Map<number, Set<string>>();
  for (const row of input.learnRows) {
    const generation = groups.get(row.versiongroup.name)?.generation;
    if (generation === undefined) continue;
    learners.set(generation, (learners.get(generation) ?? new Set<string>()).add(row.pokemon.name));
    if (row.movelearnmethod.name === 'egg') eggRows.set(generation, (eggRows.get(generation) ?? 0) + 1);
  }
  const eggSpecies = new Map<number, Promise<number>>();
  const countEggSpecies = async (generation: number) => {
    const dex = dexOf(generation);
    let count = 0;
    for (const s of species(generation)) {
      const learnset = (await dex.learnsets.get(s.id)).learnset ?? {};
      if (Object.values(learnset).some(sources => sources.some(code => code.startsWith(`${generation}E`)))) count++;
    }
    return count;
  };
  const efforts = pastEfforts(input.statPast);
  return {
    pkmnEggSpecies: generation => {
      const held = eggSpecies.get(generation) ?? countEggSpecies(generation);
      eggSpecies.set(generation, held);
      return held;
    },
    pokeapiEggRows: generation => eggRows.get(generation) ?? 0,
    yielding: generation => input.pokemon.filter(p => learners.get(generation)?.has(p.name) && Object.values(efforts(p.name, p.pokemonstats, generation)).some(e => e > 0)).length,
    formes: input.formes,
    zat: input.zat,
    bulbapedia: input.bulbapedia,
    pkhex: input.pkhex,
  };
}

/**
 * `mechanics:table` holds the table to one row per version group and a known, matching citation on every cell that is not
 * `not-in-sources`. Each cited cell's own check then runs, and its failures carry that check's ID.
 */
export async function checkMechanics(input: MechanicsInput): Promise<Finding[]> {
  const groups = new Map(input.rawGames.map(({ versiongroup: g }) => [g.name, { id: g.name, generation: g.generation.id, versions: new Set<string>() }]));
  for (const game of input.rawGames) groups.get(game.versiongroup.name)!.versions.add(game.name);
  const evidence = evidenceOf(input, groups);
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const seen = new Set<string>();
  const citations = new Map<string, string[]>();

  for (const { key: id, mechanics } of input.table.entries) {
    if (seen.has(id)) error('mechanics:table', `${id} is listed twice`);
    seen.add(id);
    const group = groups.get(id);
    if (!group) {
      error('mechanics:table', `${id} is not a PokeAPI version group`);
      continue;
    }
    for (const key of KEYS) {
      const { state, source, check } = mechanics[key];
      const place = `${id} ${key} ${state}`;
      const cited = state === 'not-in-sources' ? 'not-in-sources' : `${state}, cited by ${source} through ${check}`;
      citations.set(`${key} ${cited}`, [...(citations.get(`${key} ${cited}`) ?? []), id]);
      if (state === 'not-in-sources') {
        if (source || check) error('mechanics:table', `${place} must carry no source or check`);
        continue;
      }
      if (!source || !check) {
        error('mechanics:table', `${place} needs a source and a check`);
        continue;
      }
      const proof = Object.hasOwn(MECHANIC_PROOFS, check) ? MECHANIC_PROOFS[check]! : undefined;
      if (!proof) error('mechanics:table', `${place} cites the unknown check ${check}`);
      else if ((proof.proves as Partial<Record<MechanicKey, string>>)[key] !== state) error('mechanics:table', `${place} cites ${check}, which does not prove it`);
      else if (!proof.generations.includes(group.generation) || (proof.groups && !proof.groups.includes(id))) error('mechanics:table', `${place} cites ${check}, which does not speak for this group`);
      else if (source !== proof.source) error('mechanics:table', `${place} names the source ${source}, but ${check} reads ${proof.source}`);
      else {
        const broken = await proof.holds(group, evidence);
        if (broken) error(check, `${place}: ${broken}`);
      }
    }
  }
  for (const id of groups.keys()) if (!seen.has(id)) error('mechanics:table', `${id} has no row`);
  for (const [claim, ids] of citations) findings.push({ severity: 'report', check: 'mechanics', message: `${claim}: ${ids.join(', ')}` });
  return findings;
}
