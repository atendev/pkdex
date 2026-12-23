import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { ALMARS_NAME, Almars, AlmarsNamesSchema, checkAlmars, SHADOW_POKEMON_ROWS } from '../../scripts/history/almars';
import {
  ALMARS_PAGES, ALMARS_USER_AGENT, almarsPageId, almarsUrl, extractAlmars, fetchAlmarsSource, robotsDisallowed, squash, type AlmarsData,
} from '../../scripts/history/almarsSource';
import { SourceCache } from '../../scripts/pipeline/cache';
import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { SOURCE_TRUST } from '../../scripts/pipeline/sourceTrust';
import { cleanupTempDirs, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const root = join(import.meta.dirname, '../..');
const fixture = JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/almars.json.gz'))).toString('utf-8')) as AlmarsData;
const names = AlmarsNamesSchema.parse(JSON.parse(readFileSync(join(root, 'tables/almars-names.json'), 'utf-8')));

const para = (heading: string, fields: Record<string, string>) =>
  `<p class="style1"><strong>${heading}</strong><br />${Object.entries(fields).map(([k, v]) => `<strong>${k}:</strong> ${v}<br />`).join('')}</p>`;
const speciesPage = (dex = 1) => para('Bulbasaur', {
  'National Dex number': String(dex), Type: 'Grass/Poison', Abilities: 'Overgrow', 'Base stats': 'HP 45, Attack 49, Defense 49, Sp. Atk 65, Sp. Def 65, Speed 45 (total 318)',
  'Catch rate': '45', Gender: '87.5% male, 12.5% female', 'Growth rate': 'Medium Slow', 'Base EXP': '64', 'EV yield': '1 Sp. Atk', 'Base happiness': '70',
});
const movePage = () => para('Pound', { Type: 'Normal', Power: '40', Accuracy: '100%', PP: '35', Effect: 'Hits.' }) + para('Curse', { PP: '10', Effect: 'Varies.' });
const shadowMovePage = () => para('Shadow Rush', { Power: '90', Accuracy: '100%', PP: '15', Effect: 'Hits.' });
const itemPage = () => '<p class="style1"><strong>Note:</strong> About these lists.</p>' + para('Poké Ball', { Description: 'Catches.', Price: '200' }) + para('Time Flute', { Description: 'Wakes.' });
const tmPage = () => para('TM01', { Move: 'Focus Punch', Price: '3,000' }) + para('TM02', { Move: 'Dragon Claw' });
const shadowPokemonPage = () => para('Ariados', { Level: '33', 'Held item': 'Silver Powder', 'Moves (purified)': 'Shadow Rush (Poison Sting), Bite' });
const pageFor = (page: string) =>
  page.startsWith('pokemon-') ? speciesPage() : page.startsWith('moves-') ? movePage() : page === 'shadow-moves' ? shadowMovePage() : page === 'tms' ? tmPage()
    : page.startsWith('items-') ? itemPage() : shadowPokemonPage();
const pages = (over: Record<string, string> = {}) => {
  const out: Record<string, string> = {};
  for (const game of ['colosseum', 'xd'] as const) for (const page of ALMARS_PAGES[game]) out[almarsPageId(game, page)] = pageFor(page);
  return { ...out, ...over };
};

describe('extractAlmars', () => {
  const data = extractAlmars(pages(), '2026-12-10');

  test('reads a species, move, item, TM and Shadow Pokémon page into numbers and join keys', () => {
    const [species] = data.colosseum.species;
    expect(species).toEqual({
      dex: 1, types: ['grass', 'poison'], abilities: ['overgrow'], stats: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 }, catchRate: 45, female: 1,
      growth: 'medium-slow', baseExp: 64, ev: [0, 0, 0, 1, 0, 0], baseHappiness: 70,
    });
    expect(data.colosseum.moves[0]).toEqual({ key: 'pound', type: 'normal', power: 40, accuracy: 100, pp: 35 });
    expect(data.colosseum.moves[1]).toEqual({ key: 'curse', type: null, power: 0, accuracy: 0, pp: 10 });
    expect(data.colosseum.shadowMoves).toEqual([{ key: 'shadowrush', power: 90, accuracy: 100, pp: 15 }]);
    expect(data.colosseum.items).toEqual([{ key: 'pokeball', price: 200 }, { key: 'timeflute', price: -1 }, { key: 'pokeball', price: 200 }, { key: 'timeflute', price: -1 }, { key: 'pokeball', price: 200 }, { key: 'timeflute', price: -1 }, { key: 'pokeball', price: 200 }, { key: 'timeflute', price: -1 }]);
    expect(data.colosseum.tms).toEqual([{ tm: 1, move: 'focuspunch', price: 3000 }, { tm: 2, move: 'dragonclaw', price: -1 }]);
    expect(data.colosseum.shadowPokemon[0]).toEqual({ species: 'ariados', level: 33, heldItem: 'silverpowder', moves: ['shadowrush', 'bite'], purified: ['poisonsting'], catchRate: 0, heartGauge: 0 });
  });

  test('keeps no name, description or effect text', () => {
    const text = JSON.stringify(data);
    for (const word of ['Bulbasaur', 'Hits.', 'Varies.', 'Catches', 'Wakes']) expect(text).not.toContain(word);
  });

  test('hashes the numbers each page contributed, keyed by page id, in sorted order', () => {
    const ids = Object.keys(data.pages);
    expect(ids).toEqual([...ids].sort());
    expect(ids).toHaveLength(ALMARS_PAGES.colosseum.length + ALMARS_PAGES.xd.length);
    expect(Object.values(data.pages).every(h => /^[0-9a-f]{64}$/.test(h))).toBe(true);
    const changed = extractAlmars(pages({ 'colosseum/tms': para('TM01', { Move: 'Focus Punch', Price: '3,100' }) }), '2026-12-10');
    expect(changed.pages['colosseum/tms']).not.toBe(data.pages['colosseum/tms']);
    expect(changed.pages['colosseum/pokemon-1']).toBe(data.pages['colosseum/pokemon-1']);
  });

  test('fails on a missing page, an empty list, a value out of range or stats that do not add up', () => {
    const { 'colosseum/tms': _, ...without } = pages();
    expect(() => extractAlmars(without, 'd')).toThrow('colosseum/tms: is missing');
    expect(() => extractAlmars(pages({ 'xd/tms': '<p>nothing</p>' }), 'd')).toThrow('holds no entries');
    expect(() => extractAlmars(pages({ 'colosseum/pokemon-1': speciesPage().replace('Catch rate:</strong> 45', 'Catch rate:</strong> 300') }), 'd')).toThrow('outside 0 to 255');
    expect(() => extractAlmars(pages({ 'colosseum/pokemon-1': speciesPage().replace('total 318', 'total 319') }), 'd')).toThrow('do not add up');
    expect(() => extractAlmars(pages({ 'colosseum/pokemon-1': speciesPage().replace('Grass/Poison', 'Grass/Cosmic') }), 'd')).toThrow('type "Cosmic" is unknown');
  });
});

describe('squash, urls and robots', () => {
  test('a join key is lower case letters and digits, accents dropped', () => {
    expect(squash('Poké Ball')).toBe('pokeball');
    expect(squash('Hi Jump Kick')).toBe('hijumpkick');
    expect(squash('Mr. Mime')).toBe('mrmime');
  });

  test('the pages sit under the lists folder of each game', () => {
    expect(almarsUrl('xd', 'tms')).toBe('https://almarsguides.com/retro/walkthroughs/gamecube/games/pokemonxd/misc/lists/tms/');
    expect(ALMARS_USER_AGENT).toBe('pkdex-data-build');
  });

  test('reads the Disallow rules of the * group only', () => {
    const robots = 'User-agent: Googlebot\nDisallow: /nope/\n\nUser-agent: *\nDisallow: /MembersOnly/\nDisallow: /Search/ # comment\nAllow: /\n';
    expect(robotsDisallowed(robots)).toEqual(['/MembersOnly/', '/Search/']);
    expect(robotsDisallowed('User-agent: *\nDisallow:\n')).toEqual([]);
  });
});

describe('fetchAlmarsSource', () => {
  test('caches the extract and rejects a cache of another length', async () => {
    const dir = await tempDir();
    let calls = 0;
    const fetchAlmars = async () => { calls++; return fixture; };
    const first = await fetchAlmarsSource({ cache: new SourceCache({ dir }), fetchAlmars });
    const second = await fetchAlmarsSource({ cache: new SourceCache({ dir }), fetchAlmars });
    expect(calls).toBe(1);
    expect(second.value).toEqual(first.value);
    await expect(fetchAlmarsSource({ cache: new SourceCache({ dir: await tempDir() }), fetchAlmars: async () => ({ ...fixture, colosseum: { ...fixture.colosseum, species: [] } }) })).rejects.toThrow('another length');
  });
});

const ids = {
  moves: ['pound', 'shadow-rush', 'feint-attack', 'frenzy-plant', 'focus-punch'],
  items: ['poke-ball', 'ultra-ball', 'tm01', 'paralyze-heal', 'silver-powder'],
  formes: ['ariados', 'abra'],
};
const small: AlmarsData = {
  site: 'https://almarsguides.com', retrieved: '2026-12-10', pages: {},
  colosseum: {
    species: [], moves: [{ key: 'pound', type: 'normal', power: 40, accuracy: 100, pp: 35 }, { key: 'faintattack', type: 'dark', power: 60, accuracy: 100, pp: 20 }],
    shadowMoves: [{ key: 'shadowrush', power: 90, accuracy: 100, pp: 15 }],
    items: [{ key: 'pokeball', price: 200 }, { key: 'ultraball', price: -1 }, { key: 'parlyzheal', price: 200 }, { key: 'timeflute', price: -1 }],
    tms: [{ tm: 1, move: 'focuspunch', price: 3000 }],
    shadowPokemon: [{ species: 'ariados', level: 33, heldItem: 'silverpowder', moves: ['shadowrush'], purified: [], catchRate: 0, heartGauge: 0 }],
  },
  xd: { species: [], moves: [], shadowMoves: [], items: [{ key: 'pokeball', price: 200 }], tms: [], shadowPokemon: [{ species: 'abra', level: 10, heldItem: null, moves: ['pound'], purified: [], catchRate: 200, heartGauge: 4000 }] },
};
const almars = new Almars(small, names, ids);

describe('Almars', () => {
  test('maps names through the committed table first, then by squashed id', () => {
    expect(almars.moveId('faintattack')).toBe('feint-attack');
    expect(almars.moveId('pound')).toBe('pound');
    expect(almars.moveId('nothing')).toBeUndefined();
    expect(almars.itemId('parlyzheal')).toBe('paralyze-heal');
    expect(almars.itemId('pokeball')).toBe('poke-ball');
    expect(almars.formeId('ariados')).toBe('ariados');
  });

  test('gives a buy price, null for an item the game does not sell and undefined for one it does not name', () => {
    expect(almars.buyPrice('poke-ball', 'colosseum')).toBe(200);
    expect(almars.buyPrice('ultra-ball', 'colosseum')).toBeNull();
    expect(almars.buyPrice('tm01', 'colosseum')).toBe(3000);
    expect(almars.buyPrice('silver-powder', 'colosseum')).toBeUndefined();
    expect(almars.buyPrice('poke-ball', 'ruby-sapphire')).toBeUndefined();
  });

  test('gives the held item of a Shadow Pokémon at rarity 100', () => {
    expect(almars.heldItems('ariados', 'colosseum')).toEqual([{ item: 'silverpowder', rarity: 100 }]);
    expect(almars.heldItems('abra', 'xd')).toEqual([]);
    expect(almars.heldItems('abra', 'colosseum')).toEqual([]);
  });
});

describe('checkAlmars', () => {
  const xd = { move: () => undefined } as never;
  const record = (over: Record<string, unknown> = {}) => ({ id: 'pound', power: 40, accuracy: 100, pp: 35, ...over });
  const moves = { pound: record(), 'feint-attack': record({ id: 'feint-attack', power: 60, accuracy: 'always', pp: 20 }), 'shadow-rush': record({ id: 'shadow-rush', power: 55, accuracy: 100, pp: 15 }), 'frenzy-plant': record(), 'focus-punch': record() };
  const input = (a: Almars, allows: (k: string) => boolean = () => false) => ({
    almars: a, xd, moves, itemIds: new Set(ids.items), formeIds: new Set(ids.formes), allows,
  });

  test('reports an unresolved move, an unknown item and a wrong row count as errors', () => {
    const checked = checkAlmars(input(almars));
    const messages = checked.findings.filter(f => f.severity === 'error').map(f => f.message);
    expect(messages.some(m => m.includes('colosseum Shadow Pokémon') || m.includes('lists 1 Shadow'))).toBe(true);
    expect(messages.some(m => m.includes(`not ${SHADOW_POKEMON_ROWS.colosseum}`))).toBe(true);
    expect(messages.some(m => m.includes('"timeflute"'))).toBe(false);
    const broken = new Almars({ ...small, colosseum: { ...small.colosseum, moves: [{ key: 'splorch', type: 'normal', power: 1, accuracy: 1, pp: 1 }] } }, names, ids);
    expect(checkAlmars(input(broken)).findings.some(f => f.check === 'almars:names' && f.message.includes('"splorch"'))).toBe(true);
  });

  test('a value that differs from what ships is a warning, and an entry in the exceptions silences it', () => {
    const warned = checkAlmars(input(almars));
    expect(warned.findings.filter(f => f.check === 'almars:conflict').map(f => f.message.split(':').slice(0, 4).join(':'))).toEqual(['move:feint-attack:accuracy:colosseum', 'move:shadow-rush:power:colosseum']);
    expect(warned.findings.some(f => f.severity === 'error' && f.check === 'almars:conflict')).toBe(false);
    const excused = checkAlmars(input(almars, key => key === 'move:feint-attack:accuracy:colosseum'));
    expect(excused.findings.filter(f => f.check === 'almars:conflict')).toHaveLength(1);
    expect(excused.disagreements.find(d => d.id === 'feint-attack')?.excused).toBe(true);
    expect(excused.disagreements.find(d => d.id === 'shadow-rush')).toEqual({ group: 'colosseum', kind: 'move', id: 'shadow-rush', field: 'power', almars: 90, shipped: 55, excused: false });
  });

  test('a group overlay is the shipped value for that group', () => {
    const overlaid = { ...moves, 'shadow-rush': record({ id: 'shadow-rush', power: 55, accuracy: 100, pp: 15, history: { colosseum: { power: 90 } } }) };
    const checked = checkAlmars({ ...input(almars), moves: overlaid });
    expect(checked.disagreements.some(d => d.id === 'shadow-rush')).toBe(false);
  });
});

describe('the committed fixture', () => {
  test('holds every Colosseum species once and the Shadow Pokémon of each game', () => {
    expect(new Set(fixture.colosseum.species.map(s => s.dex)).size).toBe(386);
    expect(fixture.colosseum.shadowPokemon).toHaveLength(SHADOW_POKEMON_ROWS.colosseum);
    expect(fixture.xd.shadowPokemon).toHaveLength(SHADOW_POKEMON_ROWS.xd);
    expect(fixture.retrieved).toBe('2026-12-10');
  });

  test('Shadow Rush is 90 in Colosseum and 55 in XD', () => {
    const power = (g: 'colosseum' | 'xd') => fixture[g].shadowMoves.find(m => m.key === 'shadowrush')?.power;
    expect([power('colosseum'), power('xd')]).toEqual([90, 55]);
  });

  test('every name the lists use resolves or is a listed gap', () => {
    for (const key of Object.keys(names.unmapped)) expect(names.items[key]).toBeUndefined();
    expect(Object.keys(names.items)).toEqual(['parlyzheal', 'xdefend', 'xspecial']);
  });
});

describe('the source manifest', () => {
  test('records the pages, the site terms and a community-compiled tier read by hand', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.2' }, { paged: {}, almars: { value: fixture, fetchedAt: '2026-12-10T00:00:00Z' } } as never);
    const entry = (manifest as unknown as Record<string, { site?: string; retrieved?: string; terms?: { finding: string }; pages?: Record<string, string> }>).almars;
    expect(entry?.site).toBe('https://almarsguides.com');
    expect(entry?.retrieved).toBe('2026-12-10');
    expect(entry?.pages).toEqual(fixture.pages);
    expect(entry?.terms?.finding.length).toBeGreaterThan(20);
    expect(manifest.trust.almars).toEqual(SOURCE_TRUST.almars);
    expect(SOURCE_TRUST.almars).toMatchObject({ tier: 'community-compiled', updates: 'manual' });
    expect(ALMARS_NAME).toBe('almars');
  });
});
