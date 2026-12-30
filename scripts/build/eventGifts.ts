import type { AbilityId, FormeEvent, FormeId, Generation, ItemId, MoveId, NatureId } from '../../src/records';
import type { PkhexSpecialRow } from '../history/pkhexSpecial';
import { PKHEX_EVENT_SOURCES, PKHEX_EVENT_SOURCE_NAMES, type PkhexEventData, type PkhexEventRow } from '../history/pkhexEventSource';

/** PKHeX's nature numbers, in order. */
const NATURES: readonly NatureId[] = [
  'hardy', 'lonely', 'brave', 'adamant', 'naughty', 'bold', 'docile', 'relaxed', 'impish', 'lax', 'timid', 'hasty', 'serious',
  'jolly', 'naive', 'modest', 'mild', 'quiet', 'bashful', 'rash', 'calm', 'gentle', 'sassy', 'careful', 'quirky',
];

/** The item of each number of PKHeX's `Ball` enum, from 1. The Legends: Arceus balls that share a name with an older one have their own items. */
const BALLS: readonly ItemId[] = [
  'master-ball', 'ultra-ball', 'great-ball', 'poke-ball', 'safari-ball', 'net-ball', 'dive-ball', 'nest-ball', 'repeat-ball', 'timer-ball',
  'luxury-ball', 'premier-ball', 'dusk-ball', 'heal-ball', 'quick-ball', 'cherish-ball', 'fast-ball', 'level-ball', 'lure-ball', 'heavy-ball',
  'love-ball', 'friend-ball', 'moon-ball', 'sport-ball', 'dream-ball', 'beast-ball', 'strange-ball', 'lapoke-ball', 'lagreat-ball',
  'laultra-ball', 'lafeather-ball', 'lawing-ball', 'lajet-ball', 'laheavy-ball', 'laleaden-ball', 'lagigaton-ball', 'laorigin-ball',
];

const patterns = (national: number, forms: number, forme: FormeId): [string, FormeId][] => Array.from({ length: forms }, (_, i) => [`${national}:${i}`, forme]);

/**
 * The PKHeX (national number, form) pairs that gift cards name and `tables/pkhex-formes.json` does not settle: it lists no cosmetic form,
 * and gives several formes of one species the same form where their data is the same. Pattern and color forms belong to the species' forme.
 */
const EVENT_FORMS: ReadonlyMap<string, FormeId> = new Map([
  ...['original', 'hoenn', 'sinnoh', 'unova', 'kalos', 'alola', 'partner'].map((name, i): [string, FormeId] => [`25:${i + 1}`, `pikachu-${name}`]),
  ['25:9', 'pikachu-world'],
  ['172:1', 'pichu-spiky-eared'],
  ['647:0', 'keldeo'],
  ['647:1', 'keldeo-resolute'],
  // Forms 2 and 3 are the Power Construct kinds of the 10% and 50% Formes.
  ['718:2', 'zygarde-10'],
  ['718:3', 'zygarde'],
  ['877:0', 'morpeko'],
  ['649:0', 'genesect'],
  ['778:0', 'mimikyu'],
  ['423:1', 'gastrodon'],
  ...patterns(665, 20, 'spewpa'),
  ...patterns(666, 20, 'vivillon'),
  ['666:18', 'vivillon-fancy'],
  ...patterns(669, 5, 'flabebe'),
  ['801:0', 'magearna'],
  ['801:1', 'magearna-original'],
  ['978:0', 'tatsugiri'],
  ['978:1', 'tatsugiri-droopy'],
  ['978:2', 'tatsugiri-stretchy'],
]);

/** The forme of a PKHeX national number and form. `entries` is `tables/pkhex-formes.json`. */
export function eventFormeOf(entries: readonly { forme: FormeId; national: number; form: number }[]): (species: number, form: number) => FormeId | undefined {
  const byPair = new Map<string, FormeId[]>();
  for (const e of entries) byPair.set(`${e.national}:${e.form}`, [...(byPair.get(`${e.national}:${e.form}`) ?? []), e.forme]);
  return (species, form) => {
    const key = `${species}:${form}`;
    const fixed = EVENT_FORMS.get(key);
    if (fixed) return fixed;
    const formes = byPair.get(key);
    if (formes && formes.length > 1) throw new Error(`event gifts: species ${species} form ${form} names several formes (${formes.join(', ')})`);
    return formes?.[0];
  };
}

export interface EventGiftLookups {
  formeId(species: number, form: number): FormeId | undefined;
  moveId(move: number): MoveId | undefined;
  /** The abilities the forme has in the generation. */
  abilities(forme: FormeId, generation: Generation): { first: AbilityId; second?: AbilityId; hidden?: AbilityId };
}

/** What says whether a forme already has a gift's event. */
export interface KnownEvent {
  generation: number;
  level: number;
  moves: readonly MoveId[];
}

export interface EventGiftInput {
  data: PkhexEventData;
  /** The events each forme already has. */
  existing: ReadonlyMap<FormeId, readonly KnownEvent[]>;
  lookups: EventGiftLookups;
  /** DreamWorld Pokémon given only during an event, from PKHeX's encounter lists. */
  promotions?: readonly PkhexSpecialRow[];
}

const DREAM_WORLD_GENERATION = 5;

/** A promotion as a gift card row. A choice between moves fixes none of them. */
function promotionRow(row: PkhexSpecialRow): PkhexEventRow {
  const slot = { '0': 0, '1': 1, H: 2 } as const;
  return compact<PkhexEventRow>({
    species: row.species,
    form: row.form,
    level: row.level!,
    moves: row.moves ?? [],
    gender: row.gender === 'male' ? 0 : row.gender === 'female' ? 1 : undefined,
    nature: row.nature === undefined ? undefined : NATURES.indexOf(row.nature),
    ability: row.abilitySlot === undefined ? undefined : slot[row.abilitySlot],
    ball: row.ball === undefined ? undefined : BALLS.indexOf(row.ball) + 1,
  });
}

const moveSet = (moves: readonly MoveId[]) => [...moves].sort().join();
const placeKey = (e: KnownEvent) => `${e.generation}|${e.level}|${moveSet(e.moves)}`;
const compact = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function eventOf(row: PkhexEventRow, forme: FormeId, generation: Generation, versionGroup: string | undefined, lookups: EventGiftLookups, where: string): FormeEvent {
  const moves = row.moves.map(n => {
    const id = lookups.moveId(n);
    if (id === undefined) throw new Error(`${where}: unknown move ${n}`);
    return id;
  });
  let abilities: AbilityId[] | undefined;
  let hiddenAbility: boolean | undefined;
  if (row.ability !== undefined) {
    const of = lookups.abilities(forme, generation);
    if (row.ability === 4) hiddenAbility = of.hidden ? true : undefined;
    else if (row.ability === 2) {
      // A forme with one ability has it in the hidden slot too, which the simulator leaves out.
      if (!of.hidden && of.second) throw new Error(`${where}: ${forme} has no hidden ability`);
      abilities = [of.hidden ?? of.first];
      hiddenAbility = of.hidden ? true : undefined;
    } else {
      // A species with one ability gives it to either slot.
      abilities = [row.ability === 1 ? of.second ?? of.first : of.first];
    }
  }
  let ball: ItemId | undefined;
  if (row.ball !== undefined) {
    ball = BALLS[row.ball - 1];
    if (ball === undefined) throw new Error(`${where}: unknown ball ${row.ball}`);
  }
  return compact<FormeEvent>({
    generation,
    level: row.level,
    moves,
    shiny: row.shiny,
    gender: row.gender === undefined ? undefined : row.gender === 0 ? 'M' : 'F',
    nature: row.nature === undefined ? undefined : NATURES[row.nature],
    abilities,
    hiddenAbility,
    ivs: row.ivs,
    perfectIvs: row.perfectIvs,
    ball,
    versionGroup,
  });
}

const same = <T>(a: T, b: T): T | undefined => (JSON.stringify(a) === JSON.stringify(b) ? a : undefined);

/** One event for cards that agree on the distinct fields: any other fact stays only where they all say it. */
function merge(a: FormeEvent, b: FormeEvent): FormeEvent {
  return compact<FormeEvent>({
    ...a,
    abilities: a.abilities && b.abilities ? [...new Set([...a.abilities, ...b.abilities])].sort(compare) : undefined,
    hiddenAbility: a.hiddenAbility || b.hiddenAbility ? true : undefined,
    ivs: same(a.ivs, b.ivs),
    perfectIvs: same(a.perfectIvs, b.perfectIvs),
    ball: same(a.ball, b.ball),
    versionGroup: same(a.versionGroup, b.versionGroup),
  });
}

/**
 * The events PKHeX's gift data holds and `existing` lacks, by forme: one per generation, level, move set, shiny state, gender and nature.
 * A gift whose forme already has an event of the same generation, level and move set adds nothing.
 */
export function buildEventGifts({ data, existing, lookups, promotions = [] }: EventGiftInput): Map<FormeId, FormeEvent[]> {
  const added = new Map<FormeId, Map<string, FormeEvent>>();
  const known = new Map([...existing].map(([forme, events]) => [forme, new Set(events.map(placeKey))]));
  const add = (row: PkhexEventRow, generation: Generation, versionGroup: string | undefined, where: string) => {
    const forme = lookups.formeId(row.species, row.form);
    if (forme === undefined) throw new Error(`${where}: unknown species ${row.species} form ${row.form}`);
    const event = eventOf(row, forme, generation, versionGroup, lookups, where);
    if (known.get(forme)?.has(placeKey(event))) return;
    const key = `${placeKey(event)}|${event.shiny ?? ''}|${event.gender ?? ''}|${event.nature ?? ''}`;
    const events = added.get(forme) ?? new Map<string, FormeEvent>();
    const before = events.get(key);
    events.set(key, before ? merge(before, event) : event);
    added.set(forme, events);
  };
  for (const source of PKHEX_EVENT_SOURCE_NAMES) {
    const info: { generation: number; versionGroup?: string } = PKHEX_EVENT_SOURCES[source];
    data.sources[source].rows.forEach((row, i) => add(row, info.generation as Generation, info.versionGroup, `event gifts ${source} row ${i}`));
  }
  for (const row of promotions) add(promotionRow(row), DREAM_WORLD_GENERATION, undefined, `${row.array} species ${row.species}`);
  return new Map([...added].sort(([a], [b]) => compare(a, b)).map(([forme, events]) => [
    forme,
    [...events].sort(([a, x], [b, y]) => x.generation - y.generation || x.level - y.level || compare(a, b)).map(([, e]) => e),
  ]));
}
