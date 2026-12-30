import { Dex } from '@pkmn/dex';
import { Dex as SimDex } from '@pkmn/sim';
import type { Crosswalk, Resource } from '../ids/crosswalk.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import { CapMoveSchema } from '../schema/apart.ts';
import type { CapAbility, CapEvolutionChain, CapForme, CapItem, CapMove, CapSpecies } from '../schema/apart.ts';
import { encodeLearnEntry, type LearnEntry, type LearnsetFile } from '../schema/learnset.ts';
import { hasPower, moveEffectFields, zAndMaxOf } from './moves.ts';
import { eventsOf } from './species.ts';

/** Showdown describes each generation by its last games, so a CAP learnset generation maps to that group. */
const VERSION_GROUPS: Readonly<Record<string, string>> = {
  '4': 'heartgold-soulsilver', '5': 'black-2-white-2', '6': 'omega-ruby-alpha-sapphire', '7': 'ultra-sun-ultra-moon', '8': 'sword-shield', '9': 'scarlet-violet',
};
const METHODS = { L: 'level-up', M: 'machine', E: 'egg', T: 'tutor' } as const;

export interface CapBuild {
  species: Record<string, CapSpecies>;
  formes: Record<string, CapForme>;
  moves: Record<string, CapMove>;
  abilities: Record<string, CapAbility>;
  items: Record<string, CapItem>;
  learnsets: Record<string, LearnsetFile>;
  evolutionChains: Record<string, CapEvolutionChain>;
}

export const isCap = (entry: { isNonstandard?: string | null }) => entry.isNonstandard === 'CAP';

/** The pkdex ID of a CAP or special entry. A crosswalk entry renames one that would take an ordinary ID. */
export function apartIdOf(crosswalk: Crosswalk, resource: Resource, name: string): string {
  const entry = crosswalk.entries.find(e => e.resource === resource && e.kind === 'map' && e.row === name);
  return entry?.kind === 'map' ? entry.id : toId(name);
}

const keyed = <T extends { id: string }>(records: T[]): Record<string, T> => {
  const out = Object.fromEntries(records.sort((a, b) => (a.id < b.id ? -1 : 1)).map(r => [r.id, r]));
  if (Object.keys(out).length !== records.length) throw new Error('two CAP records share an ID');
  return out;
};
const compact = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

async function learnsetOf(name: string, idOfMove: (name: string) => string): Promise<LearnsetFile | undefined> {
  const source = (await Dex.learnsets.get(name))?.learnset;
  if (!source) return undefined;
  const groups: Record<string, Record<string, Map<string, LearnEntry>>> = {};
  for (const [key, codes] of Object.entries(source)) {
    const move = idOfMove(key);
    for (const code of codes as string[]) {
      const read = /^(\d)([A-Z])(\d*)$/.exec(code);
      if (read?.[2] === 'S') continue; // an event, which ships under `events`
      const versionGroup = VERSION_GROUPS[read?.[1] ?? ''];
      const method = METHODS[read?.[2] as keyof typeof METHODS];
      if (!versionGroup || !method) throw new Error(`${name}: unknown learn code ${code}`);
      const entry = encodeLearnEntry({ move, ...(method === 'level-up' ? { level: Number(read![3]) } : {}) });
      ((groups[versionGroup] ??= {})[method] ??= new Map()).set(`${move} ${read![3]}`, entry);
    }
  }
  const sorted = <T>(o: Record<string, T>) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1));
  return {
    versionGroups: Object.fromEntries(sorted(groups).map(([vg, methods]) => [vg, Object.fromEntries(sorted(methods).map(([m, entries]) => [m, sorted(Object.fromEntries(entries)).map(([, e]) => e)]))])),
  };
}

export async function buildCap(crosswalk: Crosswalk): Promise<CapBuild> {
  const all = Dex.species.all().filter(isCap);
  const idOfSpecies = (name: string) => {
    const s = Dex.species.get(name);
    return isCap(s) ? apartIdOf(crosswalk, 'cap-species', s.name) : toId(s.name);
  };
  const idOfMove = (name: string) => {
    const m = Dex.moves.get(name);
    return isCap(m) ? apartIdOf(crosswalk, 'cap-move', m.name) : toId(m.name);
  };
  const idOfAbility = (name: string) => {
    const a = Dex.abilities.get(name);
    return isCap(a) ? apartIdOf(crosswalk, 'cap-ability', a.name) : toId(a.name);
  };
  const idOfItem = (name: string) => {
    const i = Dex.items.get(name);
    return isCap(i) ? apartIdOf(crosswalk, 'cap-item', i.name) : toId(i.name);
  };

  const species: CapSpecies[] = [];
  const formes: CapForme[] = [];
  const learnsets: Record<string, LearnsetFile> = {};
  for (const s of all) {
    const id = idOfSpecies(s.name);
    const sim = SimDex.species.get(s.name);
    const speciesId = idOfSpecies(s.baseSpecies);
    const isDefault = id === speciesId;
    const source = await Dex.learnsets.get(s.id);
    const events = source && eventsOf(Dex, source, id);
    const learnset = await learnsetOf(s.name, idOfMove);
    if (learnset) learnsets[id] = learnset;
    const items = s.requiredItems?.length ? s.requiredItems : s.requiredItem ? [s.requiredItem] : undefined;
    const battleOnly = s.battleOnly ? [s.battleOnly].flat() : s.forme === 'Mega' ? [s.baseSpecies] : undefined;
    formes.push(compact<CapForme>({
      id,
      name: s.name,
      sourceIds: sourceIds(s.id),
      introducedIn: s.gen,
      species: speciesId,
      formeName: s.forme,
      kind: isDefault ? 'default' : s.forme === 'Mega' ? 'mega' : battleOnly ? 'transformation' : 'alternate',
      types: s.types.map(toId),
      baseStats: s.baseStats,
      abilities: Object.fromEntries(Object.entries(s.abilities).filter(([, a]) => a).map(([slot, a]) => [slot, idOfAbility(a)])) as CapForme['abilities'],
      weight: sim.weightkg,
      height: sim.heightm,
      changesFrom: battleOnly || !s.changesFrom ? undefined : idOfSpecies([s.changesFrom].flat()[0]!),
      revertsTo: battleOnly?.map(idOfSpecies),
      trigger: items ? { items: items.map(idOfItem) } : undefined,
      fixedGender: s.gender === 'M' || s.gender === 'F' ? s.gender : undefined,
      events,
      eventOnly: source?.eventOnly ? true : undefined,
    }));
    if (!isDefault) continue;
    const gender = s.gender;
    species.push({
      id,
      name: s.name,
      sourceIds: sourceIds(s.id),
      introducedIn: s.gen as CapSpecies['introducedIn'],
      num: s.num,
      eggGroups: s.eggGroups.map(toId),
      genderRatio: gender === 'N' ? 'genderless' : { female: gender === 'F' ? 8 : gender === 'M' ? 0 : Math.round(sim.genderRatio.F * 8) },
      color: toId(sim.color),
      formes: [id, ...all.filter(o => o.baseSpecies === s.name && o.name !== s.name).map(o => idOfSpecies(o.name)).sort()],
    });
  }

  const moveList = Dex.moves.all();
  const moves = moveList.filter(isCap).map(m => {
    const raw = (Dex.data.Moves as Record<string, object>)[m.id] ?? {};
    return CapMoveSchema.parse({
      id: idOfMove(m.name),
      name: m.name,
      sourceIds: sourceIds(m.id),
      num: m.num,
      type: toId(m.type),
      category: m.category.toLowerCase(),
      ...(hasPower(m) ? { power: m.basePower } : {}),
      accuracy: m.accuracy === true ? 'always' : m.accuracy,
      pp: m.pp,
      priority: m.priority,
      target: m.target,
      ...moveEffectFields(m, { raw, generation: 9 }),
      ...zAndMaxOf(m),
    });
  });
  const abilities = Dex.abilities.all().filter(isCap).map((a): CapAbility => ({
    id: idOfAbility(a.name),
    name: a.name,
    sourceIds: sourceIds(a.id),
    num: a.num,
    ...(a.desc ? { effect: a.desc } : {}),
    ...(a.shortDesc ? { shortEffect: a.shortDesc } : {}),
    flags: Object.keys(a.flags).sort(),
  }));
  const items = Dex.items.all().filter(isCap).map((i): CapItem => compact<CapItem>({
    id: idOfItem(i.name),
    name: i.name,
    sourceIds: sourceIds(i.id),
    introducedIn: i.gen as CapItem['introducedIn'],
    effect: i.desc || undefined,
    shortEffect: i.shortDesc || undefined,
    fling: i.fling ? { power: i.fling.basePower } : undefined,
    users: i.itemUser?.map(idOfSpecies),
  }));

  return {
    species: keyed(species),
    formes: keyed(formes),
    moves: keyed(moves),
    abilities: keyed(abilities),
    items: keyed(items),
    learnsets,
    evolutionChains: capChains(all, idOfSpecies, idOfItem, idOfMove),
  };
}

type DexSpecies = ReturnType<typeof Dex.species.get>;
type Method = CapEvolutionChain['evolutions'][number]['methods'][number];

function capMethod(s: DexSpecies, idOfItem: (n: string) => string, idOfMove: (n: string) => string): Method {
  const conditions: Method['conditions'] = [];
  let event: Method['event'] = 'level-up';
  if (s.evoType === 'trade') event = 'trade';
  else if (s.evoType === 'useItem') event = 'use-item';
  else if (s.evoType === 'levelFriendship') conditions.push({ kind: 'friendship' });
  else if (s.evoType === 'levelMove') conditions.push({ kind: 'knowsMove', move: idOfMove(s.evoMove!) });
  else if (s.evoType) throw new Error(`${s.name}: unknown evolution type ${s.evoType}`);
  if (s.evoLevel) conditions.push({ kind: 'level', min: s.evoLevel });
  if (s.evoItem) conditions.push({ kind: s.evoType === 'useItem' ? 'useItem' : 'heldItem', item: idOfItem(s.evoItem) });
  if (s.evoCondition === 'during the day') conditions.push({ kind: 'timeOfDay', values: ['day'] });
  else if (s.evoCondition) throw new Error(`${s.name}: unknown evolution condition ${s.evoCondition}`);
  return { event, conditions, recordedIn: [], isDefault: true };
}

/** One chain per root species, as for ordinary data. Every CAP species is in one, alone or not. */
function capChains(all: DexSpecies[], idOfSpecies: (n: string) => string, idOfItem: (n: string) => string, idOfMove: (n: string) => string): Record<string, CapEvolutionChain> {
  const base = all.filter(s => s.name === s.baseSpecies);
  const rootOf = (s: DexSpecies): DexSpecies => {
    if (!s.prevo) return s;
    const prevo = Dex.species.get(s.prevo);
    if (!isCap(prevo)) throw new Error(`${s.name} evolves from ${prevo.name}, which is not CAP`);
    return rootOf(prevo);
  };
  const members = new Map<string, DexSpecies[]>();
  for (const s of base) {
    const root = idOfSpecies(rootOf(s).name);
    members.set(root, [...(members.get(root) ?? []), s]);
  }
  return keyed([...members].map(([id, list]): CapEvolutionChain => ({
    id,
    species: list.map(s => idOfSpecies(s.name)).sort(),
    evolutions: list.filter(s => s.prevo).map(s => ({
      from: { forme: idOfSpecies(s.prevo!) },
      to: { forme: idOfSpecies(s.name) },
      methods: [capMethod(s, idOfItem, idOfMove)],
      absentIn: [],
    })),
  })));
}
