/**
 * Poké Pelago and Pokémon Refresh (ticket 032). The big tables are extracted from Bulbapedia; the constants below are read by hand from
 * its `Poké Pelago` (revision 4678821), `Pokémon Refresh` (4475268), `Affection` (4556952) and `Friendship` (4675949) pages. Level ranges
 * of the Ultra games' visitors are Serebii's.
 */
import { toId } from '../ids/toId.ts';
import type { AmieChecks } from '../history/amieChecksSource.ts';
import type { AffectionLine, PelagoExtract, PelagoVisitorRow, PettingExtract } from '../history/bulbapediaPelago.ts';
import type { PelagoChecks } from '../history/pelagoChecksSource.ts';
import type { Finding } from '../pipeline/report.ts';
import { SideFeaturesSchema, type SideFeatureFiles } from '../schema/sideFeatures.ts';
import { buildAmie, type AmieExtract } from './amie.ts';
import { comparable } from './lib/secondSource.ts';

const XY_ORAS = ['x-y', 'omega-ruby-alpha-sapphire'];
const GEN7 = ['sun-moon', 'ultra-sun-ultra-moon'];
const PAIRS = { sm: ['sun', 'moon'], usum: ['ultra-sun', 'ultra-moon'] } as const;

export interface PelagoEncounter { version: string; forme: string; method: 'gift'; conditions: []; minLevel: number; maxLevel: number; rate: number }

/** The Pelago areas, in the order of the visitor table's columns. The first is pkdex's own. */
export const PELAGO_STAGES = [
  { area: 'poke-pelago-akala-island-reached', minLevel: 11, maxLevel: 17, rows: [12, 12, 11, 11] },
  { area: 'poke-pelago-ulaula-island-reached', minLevel: 21, maxLevel: 27, rows: [18, 18, 17, 17] },
  { area: 'poke-pelago-poni-island-reached', minLevel: 37, maxLevel: 43, rows: [21, 21, 21, 21] },
  { area: 'poke-pelago-elite-four-defeated', minLevel: 49, maxLevel: 55, rows: [25, 25, 25, 25] },
] as const;
export const PELAGO_AREAS: ReadonlySet<string> = new Set(PELAGO_STAGES.map(s => s.area));

const fail = (why: string): never => { throw new Error(`Poké Pelago: ${why}`); };

/** Isle Abeens' visitors by area. In the columns both games share, a version exclusive goes to the game whose Champion column has it. */
export function pelagoVisitors(rows: readonly PelagoVisitorRow[]): Record<string, PelagoEncounter[]> {
  return Object.fromEntries(PELAGO_STAGES.map((stage, column) => {
    const encounters = (['sm', 'usum'] as const).flatMap(pair => PAIRS[pair].flatMap((version, game) => rows.filter(r => r.pair === pair).flatMap((row): PelagoEncounter[] => {
      const champion = row.rates[3 + game];
      if (column < 3 && row.rates[3] === null && row.rates[4] === null) fail(`${row.name} is in neither Champion column`);
      const rate = column === 3 ? champion : champion === null ? null : row.rates[column];
      return rate == null ? [] : [{ version, forme: toId(row.name), method: 'gift', conditions: [], minLevel: stage.minLevel, maxLevel: stage.maxLevel, rate }];
    })));
    ['sun', 'moon', 'ultra-sun', 'ultra-moon'].forEach((version, i) => {
      const own = encounters.filter(e => e.version === version);
      const total = own.reduce((sum, e) => sum + e.rate, 0);
      if (own.length !== stage.rows[i]) fail(`${stage.area} has ${own.length} ${version} rows, not ${stage.rows[i]}`);
      if (total < 99.9 || total > 100.1) fail(`the ${version} rates of ${stage.area} add up to ${total.toFixed(2)}`);
    });
    return [stage.area, encounters];
  }));
}

const phases = (needs: readonly [pokemon: number, beans: number][], extra: Record<string, number[]> = {}) => needs.map(([pokemonNeeded, plainBeansNeeded], i) => ({
  phase: i + 1, ...(pokemonNeeded ? { pokemonNeeded, plainBeansNeeded } : {}), ...Object.fromEntries(Object.entries(extra).map(([key, values]) => [key, values[i]!])),
}));

const UNUSED: [pair: keyof typeof PAIRS, names: string[], rate: number][] = [
  ['sm', ['Spearow', 'Zubat', 'Shellder', 'Wingull', 'Pikipek'], 18.75], ['usum', ['Zubat', 'Seel', 'Wingull', 'Pikipek', 'Cutiefly'], 20],
];
const unusedVisitors = UNUSED.flatMap(([pair, names, rate]) => PAIRS[pair].flatMap((version, game) => [
  ...names.map(name => ({ name, rate })), ...(pair === 'sm' ? [{ name: ['Rufflet', 'Vullaby'][game]!, rate: 6.25 }] : []),
].map(v => ({ version, forme: toId(v.name), minLevel: 1, maxLevel: 7, rate: v.rate }))));

const action = (name: string, [affection, fullness, enjoyment]: [number, number, number], when?: SideFeatureFiles['pokemon-refresh']['actions'][number]['when']) =>
  ({ action: name, ...(when ? { when } : {}), affection, fullness, enjoyment });

const ACTIONS: SideFeatureFiles['pokemon-refresh']['actions'] = [
  action('pet', [4, 0, 40], { spot: 'normal', enjoymentBelow: 205 }), action('pet', [2, 0, 40], { spot: 'normal', enjoymentFrom: 205 }),
  action('pet', [4, 0, 30], { spot: 'favored', inARowBelow: 4, enjoymentBelow: 220 }), action('pet', [2, 0, 30], { spot: 'favored', inARowBelow: 4, enjoymentFrom: 220 }),
  action('pet', [4, 0, 40], { spot: 'favored', inARowFrom: 4, enjoymentBelow: 205 }), action('pet', [2, 0, 30], { spot: 'favored', inARowFrom: 4, enjoymentFrom: 205 }),
  action('pet', [0, 0, 20], { spot: 'disfavored' }),
  action('feed-malasada', [3, 255, 0], { flavor: 'disliked' }), action('feed-malasada', [5, 255, 0], { flavor: 'neutral' }), action('feed-malasada', [10, 255, 0], { flavor: 'liked' }),
  action('feed-mythic-malasada', [13, 255, 0]),
  action('care', [4, 0, -51]),
  action('enter-battle', [0, -25, -25]),
  action('high-five', [0, 0, -2]),
  action('switch-to', [0, 0, -2], { needsCare: false }),
  action('walk', [0, -1, -1], { steps: 50 }),
  { ...action('photo-club', [10, 0, 0]), versionGroups: ['ultra-sun-ultra-moon'] },
];

const FORMS: Readonly<Record<string, string>> = {
  'Cosplay Pikachu': 'pikachu-cosplay', 'Pikachu Rock Star': 'pikachu-rock-star', 'Pikachu Belle': 'pikachu-belle', 'Pikachu Pop Star': 'pikachu-pop-star',
  'Pikachu, PhD': 'pikachu-phd', 'Pikachu Libre': 'pikachu-libre', 'Original Cap': 'pikachu-original', 'Hoenn Cap': 'pikachu-hoenn', 'Sinnoh Cap': 'pikachu-sinnoh',
  'Unova Cap': 'pikachu-unova', 'Kalos Cap': 'pikachu-kalos', 'Alola Cap': 'pikachu-alola', 'Partner Cap': 'pikachu-partner',
  'Fan Rotom': 'rotom-fan', 'Mow Rotom': 'rotom-mow', 'Heat Rotom': 'rotom-heat', 'Frost Rotom': 'rotom-frost', 'Wash Rotom': 'rotom-wash',
  'Altered Forme': 'giratina', 'Origin Forme': 'giratina-origin', 'Black Kyurem': 'kyurem-black', 'White Kyurem': 'kyurem-white',
  'Land Forme': 'shaymin', 'Sky Forme': 'shaymin-sky', Confined: 'hoopa', Unbound: 'hoopa-unbound',
};
const COSPLAY = ['pikachu-cosplay', 'pikachu-rock-star', 'pikachu-belle', 'pikachu-pop-star', 'pikachu-phd', 'pikachu-libre'];

function formeOf(name: string, form: string | undefined): string {
  if (form === undefined || form === 'male' || form === 'Male') return toId(name);
  if (form === 'Alolan' || form === 'Alolan Form') return `${toId(name)}-alola`;
  if (form === 'female' || form === 'Female') return name === 'Meowstic' ? 'meowstic-f' : toId(name);
  return FORMS[form] ?? fail(`no forme for ${name} ${form}`);
}

const PATH_PHASES: Readonly<Record<string, number>> = { 'odd-shard': 1, 'brilliant-stone': 2, 'interesting-item': 2, 'rare-treasure': 3 };

/** The Interesting-Item path gives any item of the open paths at its rarity, except Hard Stone and, in phase 2 of the Ultra games, Comet Shard. */
function pelagoPaths(extract: PelagoExtract, checks: PelagoChecks, excluded: string[]): NonNullable<SideFeatureFiles['poke-pelago']['islands'][number]['paths']> {
  const second = new Map(checks.paths);
  const paths = extract.paths.map(p => {
    const id = Object.keys(PATH_PHASES).find(key => toId(p.name).includes(key)) ?? fail(`unknown path ${p.name}`);
    const passed = second.get(comparable(p.name.endsWith('!') ? p.name : `${p.name}!`)) === comparable(p.text);
    if (!passed) excluded.push(`path text ${id}`);
    return {
      id, name: p.name, ...(passed ? { text: p.text } : {}), phase: PATH_PHASES[id]!,
      items: p.items.map(i => ({ item: toId(i.name), rarity: i.rarity, ...(i.ultraOnly ? { versionGroups: ['ultra-sun-ultra-moon'] } : {}) })),
    };
  });
  const others = paths.filter(p => p.id !== 'interesting-item');
  const repeated = others.flatMap(p => p.items.map(i => i.item)).filter((item, i, all) => all.indexOf(item) !== i);
  const unexpected = repeated.filter(item => item !== 'hard-stone' && item !== 'comet-shard');
  if (unexpected.length > 0) fail(`${unexpected.join(', ')} is on two paths`);
  const open = new Map<string, NonNullable<SideFeatureFiles['poke-pelago']['islands'][number]['paths']>[number]['items'][number]>();
  for (const p of [...others].sort((a, b) => a.phase - b.phase)) {
    for (const row of p.items) {
      if (open.has(row.item)) continue;
      const rarity = row.item === 'hard-stone' ? 'very-common' as const : row.rarity;
      // Comet Shard is on the first path in the Ultra games, yet this path gives it from phase 3 only, in every game.
      if (row.item === 'comet-shard') open.set(row.item, { item: row.item, rarity: 'rare', phase: 3 });
      else open.set(row.item, { ...row, rarity, ...(p.phase === 3 ? { phase: 3 } : {}) });
    }
  }
  return paths.map(p => (p.id === 'interesting-item' ? { ...p, items: [...open.values()] } : p));
}

const GAMES: Readonly<Record<'xy' | 'sm', string[]>> = { xy: XY_ORAS, sm: GEN7 };
/** Generation 8 has no affection level. Its lines need this friendship, from the Friendship page's effect tables. */
const FRIENDSHIP: Readonly<Record<string, Record<'bdsp' | 'swsh', number | undefined>>> = {
  endure: { bdsp: 180, swsh: undefined }, 'critical-hit': { bdsp: 255, swsh: 255 },
};
const GEN8_GROUPS = { bdsp: 'brilliant-diamond-shining-pearl', swsh: 'sword-shield' } as const;

type Message = SideFeatureFiles['affection-messages']['messages'][number];

function affectionMessages(lines: readonly AffectionLine[]): Message[] {
  return lines.flatMap((line): Message[] => {
    if (/<|\{(?!(pokemon|trainer)\})/.test(line.text)) fail(`unknown placeholder in the affection line ${line.text}`);
    const { games = [], ...row } = line;
    const groups = games.flatMap(g => (g === 'xy' || g === 'sm' ? GAMES[g] : []));
    const gen8 = games.flatMap((g): Message[] => (g === 'bdsp' || g === 'swsh'
      ? [{ event: line.event, ...(FRIENDSHIP[line.event]?.[g] ? { minFriendship: FRIENDSHIP[line.event]![g] } : {}), text: line.text, versionGroups: [GEN8_GROUPS[g]] }]
      : []));
    return [{ ...row, ...(groups.length > 0 ? { versionGroups: groups } : {}) }, ...gen8];
  });
}

export interface SideFeatureInput {
  pelago: PelagoExtract;
  petting: PettingExtract;
  affectionLines: readonly AffectionLine[];
  checks: PelagoChecks;
  amie: AmieExtract;
  amieChecks: AmieChecks;
  puffs: ReadonlySet<string>;
  items: ReadonlySet<string>;
  formes: ReadonlySet<string>;
}

export function buildSideFeatures(input: SideFeatureInput): { sideFeatures: SideFeatureFiles; findings: Finding[] } {
  const excluded: string[] = [];
  const paths = pelagoPaths(input.pelago, input.checks, excluded);
  const statements = new Set(input.checks.statements);
  const seconded = (line: string) => statements.has(comparable(line.replace(/\{(pokemon|trainer)\}/g, '')));

  const avue = input.pelago.statements.filter(s => seconded(s.text) || (excluded.push(`Isle Avue line: ${s.text}`), false))
    .map(({ overheated, ...s }) => ({ ...s, ...(overheated ? { state: 'overheated' as const } : {}) }));
  const messages = affectionMessages(input.affectionLines).filter(m => seconded(m.text) || (excluded.push(`affection line (${m.event}): ${m.text}`), false));

  const effects = input.petting.effects.map(e => ({ forme: formeOf(e.name, e.form), effect: e.effect, ...(e.wholeBody ? { wholeBody: true as const } : {}) }));
  const highFives = input.petting.highFives.flatMap(h => {
    const formes = h.name === 'Cosplay Pikachu' ? COSPLAY : [formeOf(h.name, h.form)];
    return formes.map(forme => ({ forme, ...(h.gamesFromOras ? { versionGroups: ['omega-ruby-alpha-sapphire', ...GEN7] } : {}) }));
  });

  const amie = buildAmie({ ...input.amie, checks: input.amieChecks, items: input.items, puffs: input.puffs });

  const sideFeatures = SideFeaturesSchema.parse({
    'pokemon-amie': amie.amie,
    'poke-pelago': {
      versionGroups: GEN7,
      crateSpeed: 2,
      completionReward: { rainbowBeans: 10 },
      islands: [
        { id: 'isle-abeens', name: 'Isle Abeens', phases: phases([[0, 0], [15, 30], [30, 90]]), visitorHours: 24, beansOnGround: 20, boxPokemon: { min: 6, max: 18 } },
        { id: 'isle-aplenny', name: 'Isle Aplenny', phases: phases([[15, 15], [30, 60], [45, 135]], { plots: [6, 12, 18] }), boxPokemon: { min: 3, max: 9 } },
        { id: 'isle-aphun', name: 'Isle Aphun', phases: phases([[30, 30], [45, 90], [60, 180]], { itemsPerExpedition: [2, 4, 6] }), expeditionHours: 24, boxPokemon: { min: 6, max: 18 }, paths },
        {
          id: 'isle-evelup', name: 'Isle Evelup', phases: phases([[45, 45], [60, 120], [75, 225]], { groups: [1, 2, 3], experiencePerSession: [50, 150, 300], effortValuesPerSession: [1, 2, 4] }),
          sessionMinutes: 30, sessions: { min: 1, max: 99 }, groupSize: { min: 1, max: 6 },
        },
        {
          id: 'isle-avue', name: 'Isle Avue', phases: phases([[60, 60], [75, 150], [90, 240]], { capacity: [6, 12, 18], relaxHours: [4, 2, 1] }),
          friendshipPerTick: 5, eggCyclesPerTick: 1, overheatAfterHours: 24, overheatedFriendshipPerTick: -5, overheatAgainAfterHours: 25, groupSize: { min: 1, max: 6 }, messages: avue,
        },
      ],
      unusedVisitors,
    },
    'pokemon-refresh': { versionGroups: GEN7, actions: ACTIONS, careTools: ['medicine', 'comb', 'brush', 'towel', 'dryer'] },
    petting: {
      versionGroups: [...XY_ORAS, ...GEN7],
      effects: ['burning', 'cutting', 'freezing', 'gooey', 'haunted', 'paralyzing', 'slimy'].map(id => ({ id, stopsPetting: ['burning', 'cutting', 'freezing', 'paralyzing'].includes(id) })),
      formes: effects,
      highFives,
      highFiveRules: { minAffection: 5, holdSeconds: 5 },
      spotAtZeroAffection: 'normal',
    },
    'affection-messages': {
      versionGroups: [...XY_ORAS, ...GEN7],
      messages,
      animations: [{ minLevel: 2, maxLevel: 2, animation: 'shakes-twice' }, { minLevel: 3, maxLevel: 3, animation: 'jumps-twice' }, { minLevel: 4, maxLevel: 5, animation: 'looks-right' }],
      battleStartChance: 20,
    },
  });

  const known = (kind: string, ids: readonly string[], set: ReadonlySet<string>) => {
    const unknown = [...new Set(ids.filter(id => !set.has(id)))];
    if (unknown.length > 0) fail(`unknown ${kind}: ${unknown.join(', ')}`);
  };
  known('item', paths.flatMap(p => p.items.map(i => i.item)), input.items);
  known('forme', [...effects, ...highFives, ...unusedVisitors].map(r => r.forme), input.formes);

  const messagesOf = [...excluded.map(message => `left out: ${message}`), ...amie.findings.map(message => `kept Bulbapedia's spelling: ${message}`)];
  return { sideFeatures, findings: messagesOf.map(message => ({ severity: 'report', check: 'second-source-text', message })) };
}
