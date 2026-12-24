import { settled } from './fixture';
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { ARCEUS_MOVE_ROWS, checkSerebii, checkSerebiiCrit, checkSerebiiHeld, CRIT_RATIO_OF_PERCENT, critRatioOf, HELD_PAGES, Serebii, SerebiiNamesSchema, ZONE_PAGES } from '../../scripts/history/serebii';
import {
  ARCEUS_CRIT_MOVES, arceusCritPath, extractCrit, extractSerebii, fetchSerebiiSource, parseArceusCrit, parseAttacks, parseHeldItems, parseMastery, parseOutbreaks, parseWildZones, robotsDisallowed, SEREBII_PAGES,
  SEREBII_USER_AGENT, serebiiUrl, squash, type SerebiiArceusCrit, type SerebiiData,
} from '../../scripts/history/serebiiSource';
import { loadBase } from '../../scripts/history/base';
import { buildMoveHistory } from '../../scripts/history/moveOverlays';
import { marker } from '../../scripts/history/markers';
import { SourceCache } from '../../scripts/pipeline/cache';
import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { SOURCE_TRUST } from '../../scripts/pipeline/sourceTrust';
import { cleanupTempDirs, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const root = join(import.meta.dirname, '../..');
const fixture = JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/serebii.json.gz'))).toString('utf-8')) as SerebiiData;
const names = SerebiiNamesSchema.parse(JSON.parse(readFileSync(join(root, 'tables/serebii-names.json'), 'utf-8')));

const attackRow = (slug: string, type: string, cat: string, pp: string, power: string, acc: string) =>
  `<tr><td class="fooinfo"><a href="/attackdex-swsh/${slug}.shtml">Shown Name</a></td><td class="cen"><img src="/pokedex-bw/type/${type}.gif"></td><td class="cen"><img src="/pokedex-bw/type/${cat}.png"></td>`
  + `<td class="cen">${pp}</td><td class="cen">${power}</td><td class="cen">${acc}</td><td class="fooinfo">Effect text of the move.</td></tr>`;
const attacks = (...rows: string[]) => `<table>${rows.join('')}</table>`;
const masteryEntry = (slug: string, heads: string[], values: string[]) =>
  `<tr><td class="fooinfo"><a href="/attackdex-swsh/${slug}.shtml">Shown Name</a></td></tr><tr><td><table><tr><td class="fooevo" colspan="10">Power & Accuracy</td></tr><tr>${heads.map(h => `<td class="fooevo">${h}</td>`).join('')}</tr><tr>${values.map(v => `<td class="cen">${v}</td>`).join('')}</tr></table></td></tr>`;
const HEADS = ['Agile Power', 'Std Power', 'Strong Power', 'Std Accuracy', 'Strong Accuracy'];
const mastery = (...entries: string[]) => `<table>${entries.join('')}</table>`;
const EMPTY_PLACE_VERSIONS = { paldea: { scarlet: [], violet: [] }, kitakami: { scarlet: [], violet: [] }, terarium: { scarlet: [], violet: [] } };
const NONE = { moves: {}, items: {}, heldSkip: {}, heldForms: {}, zones: {}, placeForms: {}, placeTags: {}, dropForms: {} };
/** A wild held item row: the `#number` cell, the species link and the items, with the cells around them that the parser must not keep. */
const heldRow = (dex: string, folder: string, slug: string, items: [string, number][]) =>
  `<tr><td align="center" class="fooinfo">#${dex}</td><td align="center" class="fooinfo"><table><tr><td class="pkmn"><a href="/${folder}/${slug}/"><img src="/x.png"/></a></td></tr></table></td>`
  + `<td align="center" class="fooinfo"><a href="/${folder}/${slug}/">Shown Name</a></td><td class="fooinfo"><a href="/abilitydex/static.shtml">Static</a></td>`
  + `<td class="fooinfo">${items.map(([i, n]) => `<a href="/itemdex/${i}.shtml"><img src="/i.png"/><br />Shown Item</a> - ${n}%`).join('')}</td></tr>`;
const held = (folder: string, ...rows: [string, string, [string, number][]][]) => `<table>${rows.map(([d, s, i]) => heldRow(d, folder, s, i)).join('')}</table>`;
/** A Sword and Shield held row: the icon carries the number and, for a regional form, a suffix. */
const swshRow = (dex: string, suffix: string, slug: string, items: [string, number][]) => heldRow(dex, 'pokedex-swsh', slug, items).replace('<img src="/x.png"/>', `<img src="/pokedex-swsh/icon/${dex}${suffix}.png" border="0"/>`);
const swshList = (...rows: string[]) => `<table>${rows.join('')}</table>`;
const zoneRow = (n: string, slugs: string[]) =>
  `<tr><td class="cen"><a href="/pokearth/lumiosecity/wildzone${n}.shtml"><img src="/m.jpg"/></a></td><td class="cen"><a href="/pokearth/lumiosecity/wildzone${n}.shtml"><u>Wild Zone ${n}</u></a></td>`
  + `<td class="fooinfo">${slugs.map(s => `<a href="/pokedex-sv/${s}/">Shown Name</a> <br />`).join('')}</td></tr>`;
const outbreakBlock = (area: string, slugs: string[]) =>
  `<tr><td class="fooblack" colspan="6"><h3 style="font-size:10pt">${area}</h3></td></tr><tr>${slugs.map(s => `<td><table><tr><td><a href="/pokedex-swsh/${s}/"><img src="/s.png"/></a></td></tr><tr><td><a href="/pokedex-swsh/${s}/">Shown Name</a></td></tr></table></td>`).join('')}</tr>`;
/** A Champions usable moves row, laid out as the page's rows are. */
const champRow = (slug: string, type: string, cat: string, pp: string, power: string, acc: string) => attackRow(slug, type, cat, pp, power, acc).replace('/attackdex-swsh/', '/attackdex-champions/');
const championsUpdateRow = (slug: string, champions: [string, string, string], sv: [string, string, string]) =>
  `<tr><td class="fooinfo" rowspan="2"><a href="/attackdex-champions/${slug}.shtml">Shown Name</a></td><td class="fooinfo"><b>Champions</b></td><td class="cen"><img src="/pokedex-bw/type/grass.gif"></td><td class="cen" rowspan="2"><img src="/pokedex-bw/type/special.png"></td>`
  + `${champions.map(c => `<td class="cen">${c}</td>`).join('')}<td class="fooinfo" rowspan="2">Effect text of the move.</td><td class="cen">0</td></tr><tr><td class="fooinfo"><b>S/V</b></td>${sv.map(c => `<td class="cen">${c}</td>`).join('')}<td class="cen">0</td></tr>`;
const championsIndex = (...slugs: string[]) => `<table>${slugs.map(s => `<tr><td class="pkmnblock"><a href="/pokedex-champions/${s}/"><img src="/pokemonhome/pokemon/small/003.png" class="stdsprite"/></a></td></tr>`).join('')}</table>`;
const pages = () => ({
  'arceus/attacks': attacks(attackRow('absorb', 'grass', 'special', '20', '30', '100'), attackRow('acid-armor', 'poison', 'other', '20', '--', '101')),
  'arceus/movemastery': mastery(masteryEntry('absorb', HEADS, ['20', '30', '40', '100', '100'])),
  'bdsp/holditems': held('pokedex-swsh', ['046', 'paras', [['tinymushroom', 50], ['bigmushroom', 5]]], ['083', "farfetch'd", [['leek', 5]]]),
  'sv/wildholditems': held('pokedex-sv', ['025', 'pikachu', [['lightball', 5]]]),
  'swsh/holditems': swshList(swshRow('027', '', 'sandshrew', [['gripclaw', 5]]), swshRow('027', '-a', 'sandshrew', [['gripclaw', 5]]), swshRow('131', '', 'lapras', [['mysticwater', 100]])),
  'za/wildzones': `<table>${zoneRow('1', ['bunnelby', 'pidgey', 'pidgey'])}${zoneRow('2', ['magikarp'])}</table>`,
  'champions/moves': `<table>${champRow('absorb', 'grass', 'special', '20', '20', '100')}${champRow('acid-armor', 'poison', 'other', '20', '--', '101')}</table>`,
  'champions/updatedattacks': `<table>${championsUpdateRow('absorb', ['20', '20', '100'], ['25', '20', '100'])}</table>`,
  'champions/pokemon': championsIndex('venusaur', 'charizard'),
  'arceus/massoutbreaks': `<p>List of Pok&eacute;mon found in Mass Outbreaks</p><table>${outbreakBlock('Obsidian Fieldlands', ['pikachu', 'zubat'])}${outbreakBlock('Crimson Mirelands', ['pikachu'])}</table>`,
});

describe('parseAttacks and parseMastery', () => {
  test('read type, category, PP, power and accuracy, and keep no name or effect text', () => {
    const data = extractSerebii(pages(), '2026-12-10');
    expect(data.arceus.moves).toEqual([
      { key: 'absorb', type: 'grass', category: 'special', pp: 20, power: 30, accuracy: 100 },
      { key: 'acidarmor', type: 'poison', category: 'status', pp: 20, power: 0, accuracy: 101 },
    ]);
    expect(data.arceus.mastery).toEqual([{ key: 'absorb', power: 30, accuracy: 100 }]);
    const text = JSON.stringify(data);
    for (const word of ['Shown Name', 'Effect text', 'Shown Item', 'Static', 'Wild Zone']) expect(text).not.toContain(word);
  });

  test('read each species of a held item list with its number, join key and items, and each zone with its species', () => {
    const data = extractSerebii(pages(), '2026-12-10');
    expect(data.heldItems.bdsp).toEqual([
      { dex: 46, key: 'paras', items: [{ item: 'tinymushroom', rarity: 50 }, { item: 'bigmushroom', rarity: 5 }] },
      { dex: 83, key: 'farfetchd', items: [{ item: 'leek', rarity: 5 }] },
    ]);
    expect(data.heldItems.sv).toEqual([{ dex: 25, key: 'pikachu', items: [{ item: 'lightball', rarity: 5 }] }]);
    expect(data.heldItems.swsh).toEqual([
      { dex: 27, key: 'sandshrew', items: [{ item: 'gripclaw', rarity: 5 }] },
      { dex: 27, key: 'sandshrew', tag: 'a', items: [{ item: 'gripclaw', rarity: 5 }] },
      { dex: 131, key: 'lapras', items: [{ item: 'mysticwater', rarity: 100 }] },
    ]);
    expect(data.za.zones).toEqual([{ zone: '1', species: ['bunnelby', 'pidgey'] }, { zone: '2', species: ['magikarp'] }]);
    expect(data.arceus.outbreaks).toEqual([{ zone: 'obsidianfieldlands', species: ['pikachu', 'zubat'] }, { zone: 'crimsonmirelands', species: ['pikachu'] }]);
  });

  test('fail on a held row with no link or no item, a chance out of range, and a zone or area listed twice or with no species', () => {
    expect(() => parseHeldItems('<table><tr><td align="center" class="fooinfo">#001</td></tr></table>', 'p', 'pokedex-sv')).toThrow('has no species link');
    expect(() => parseHeldItems(held('pokedex-sv', ['025', 'pikachu', []]), 'p', 'pokedex-sv')).toThrow('holds no item');
    expect(() => parseHeldItems(held('pokedex-sv', ['025', 'pikachu', [['lightball', 0]]]), 'p', 'pokedex-sv')).toThrow('the chance is "0"');
    const icon = swshRow('027', '', 'sandshrew', [['gripclaw', 5]]);
    expect(() => parseHeldItems(swshList(icon.replace('/icon/027.png', '/icon/028.png')), 'p', 'pokedex-swsh', true)).toThrow('has an icon of number 028');
    expect(() => parseHeldItems(swshList(icon.replace('<img src="/pokedex-swsh/icon/027.png" border="0"/>', '')), 'p', 'pokedex-swsh', true)).toThrow('has no icon');
    expect(() => parseHeldItems(swshList(icon, icon), 'p', 'pokedex-swsh', true)).toThrow('lists a species and form twice');
    expect(() => parseWildZones(`<table>${zoneRow('1', ['a'])}${zoneRow('1', ['b'])}</table>`, 'p')).toThrow('lists a zone twice');
    expect(() => parseWildZones(`<table>${zoneRow('1', [])}</table>`, 'p')).toThrow('holds no species');
    expect(() => parseOutbreaks(`List of Pok<table>${outbreakBlock('A', ['x'])}${outbreakBlock('A', ['y'])}</table>`, 'p')).toThrow('lists an area twice');
  });

  test('hashes the numbers each page contributed, in page order', () => {
    const data = extractSerebii(pages(), '2026-12-10');
    expect(Object.keys(data.pages)).toEqual(['arceus/attacks', 'arceus/massoutbreaks', 'arceus/movemastery', 'bdsp/holditems', 'champions/moves', 'champions/pokemon', 'champions/updatedattacks', 'sv/wildholditems', 'swsh/holditems', 'za/wildzones']);
    expect(Object.values(data.pages).every(h => /^[0-9a-f]{64}$/.test(h))).toBe(true);
    expect(extractSerebii({ ...pages(), 'arceus/attacks': attacks(attackRow('absorb', 'grass', 'special', '20', '35', '100')) }, '2026-12-10').pages['arceus/attacks']).not.toBe(data.pages['arceus/attacks']);
  });

  test('fail on a missing page, an unknown type or category, a value out of range, a skipped row, a repeated move or another table layout', () => {
    expect(() => extractSerebii({ 'arceus/attacks': pages()['arceus/attacks'] }, 'x')).toThrow('arceus/movemastery: is missing');
    expect(() => extractSerebii({ ...pages(), 'sv/wildholditems': '<p>none</p>' }, 'x')).toThrow('holds no entries');
    expect(() => parseAttacks(attacks(attackRow('absorb', 'cosmic', 'special', '20', '30', '100')), 'p')).toThrow('type "cosmic" is unknown');
    expect(() => parseAttacks(attacks(attackRow('absorb', 'grass', 'weird', '20', '30', '100')), 'p')).toThrow('category "weird" is unknown');
    expect(() => parseAttacks(attacks(attackRow('absorb', 'grass', 'special', '99', '30', '100')), 'p')).toThrow('the PP is "99"');
    expect(() => parseAttacks(attacks(attackRow('absorb', 'grass', 'special', '20', '30', '100'), '<tr><td><a href="/attackdex-swsh/pound.shtml">Pound</a></td></tr>'), 'p')).toThrow('2 move links but 1 rows read');
    expect(() => parseAttacks(attacks(attackRow('absorb', 'grass', 'special', '20', '30', '100'), attackRow('absorb', 'grass', 'special', '20', '30', '100')), 'p')).toThrow('lists a move twice');
    expect(() => parseMastery(mastery(masteryEntry('absorb', ['Agile Power', 'Std Power'], ['1', '2'])), 'p')).toThrow('Power & Accuracy table reads');
    expect(() => extractSerebii({ ...pages(), 'arceus/attacks': '<p>none</p>' }, 'x')).toThrow('0 move links');
  });
});

describe('squash, urls and robots', () => {
  test('a join key is lower case letters and digits', () => {
    expect(squash('baby-dolleyes')).toBe('babydolleyes');
    expect(squash('Double-Edge')).toBe('doubleedge');
  });

  test('the pages sit under the folders of the games they describe', () => {
    expect(serebiiUrl('arceus/attacks')).toBe('https://www.serebii.net/legendsarceus/attacks.shtml');
    expect(serebiiUrl('bdsp/holditems')).toBe('https://www.serebii.net/brilliantdiamondshiningpearl/holditems.shtml');
    expect(serebiiUrl('sv/wildholditems')).toBe('https://www.serebii.net/scarletviolet/wildholditems.shtml');
    expect(serebiiUrl('swsh/holditems')).toBe('https://www.serebii.net/swordshield/holditems.shtml');
    expect(serebiiUrl('za/wildzones')).toBe('https://www.serebii.net/legendsz-a/wildzones.shtml');
    expect(Object.keys(SEREBII_PAGES)).toEqual(['arceus/attacks', 'arceus/movemastery', 'bdsp/holditems', 'sv/wildholditems', 'swsh/holditems', 'za/wildzones', 'arceus/massoutbreaks', 'champions/moves', 'champions/updatedattacks', 'champions/pokemon']);
    expect(SEREBII_USER_AGENT).toBe('pkdex-data-build');
  });

  test('reads the Disallow rules of the * group only', () => {
    expect(robotsDisallowed('User-agent: Other\nDisallow: /x/\n\nUser-agent: *\nDisallow: /hidden/ranch/\nDisallow: /crossword/\n')).toEqual(['/hidden/ranch/', '/crossword/']);
    expect(robotsDisallowed('User-agent: *\nDisallow:\n')).toEqual([]);
  });
});

describe('fetchSerebiiSource', () => {
  const parts = (data: SerebiiData) => ({
    fetchSerebii: async () => data,
    fetchEffects: async () => data.arceus.effects,
    fetchStyles: async () => data.arceus.styles,
    fetchMoveEffects: async () => data.arceus.moveEffects,
    fetchDrops: async () => data.arceus.drops,
  });
  const rejects = async (data: SerebiiData, why: string) => expect(fetchSerebiiSource({ cache: new SourceCache({ dir: await tempDir() }), ...parts(data) })).rejects.toThrow(why);

  test('caches each part and reads all of them offline', async () => {
    const dir = await tempDir();
    const first = await fetchSerebiiSource({ cache: new SourceCache({ dir }), ...parts(fixture) });
    const unread = async (): Promise<never> => { throw new Error('requested again'); };
    const again = await fetchSerebiiSource({ cache: new SourceCache({ dir, mode: 'offline' }), fetchSerebii: unread, fetchEffects: unread, fetchStyles: unread, fetchMoveEffects: unread, fetchDrops: unread });
    expect(again).toEqual(first);
    expect(again.value.arceus).toEqual(fixture.arceus);
    expect(Object.keys(again.value.pages)).toEqual(Object.keys(again.value.pages).sort());
    expect(Object.keys(again.value.pages)).toEqual(expect.arrayContaining(['arceus/effects', 'arceus/styles', 'arceus/moveeffects', 'arceus/itemscarried']));
  });

  test('dates the value by the newest part, not by the extract', async () => {
    const dir = await tempDir();
    const days = ['2026-12-01', '2026-12-02', '2026-12-09', '2026-12-03', '2026-12-04'].map(d => new Date(`${d}T12:00:00.000Z`));
    const { value, fetchedAt } = await fetchSerebiiSource({ cache: new SourceCache({ dir, now: () => days.shift()! }), ...parts(fixture) });
    expect(value.retrieved).toBe('2026-12-09');
    expect(fetchedAt).toBe('2026-12-09T12:00:00.000Z');
  });

  test('rejects a part with no lists', async () => {
    await rejects({ ...fixture, arceus: { ...fixture.arceus, moves: [], mastery: [] } }, 'no Legends: Arceus lists');
    await rejects({ ...fixture, heldItems: { ...fixture.heldItems, swsh: [] } }, 'no wild held item lists');
    await rejects({ ...fixture, za: { zones: [] } }, 'no zone lists');
    await rejects({ ...fixture, arceus: { ...fixture.arceus, crit: [] } }, 'no Legends: Arceus per-move pages');
    await rejects({ ...fixture, arceus: { ...fixture.arceus, styles: [] } }, 'no move mastery style tables');
    await rejects({ ...fixture, arceus: { ...fixture.arceus, moveEffects: [] } }, 'no Legends: Arceus move effects');
    await rejects({ ...fixture, arceus: { ...fixture.arceus, drops: { rows: [], tiers: [] } } }, 'no items carried page');
  });
});

describe('the committed fixture', () => {
  test('lists 177 moves once each, and every one the mastery page lists is on the attacks page with the same numbers', () => {
    expect(fixture.arceus.moves).toHaveLength(ARCEUS_MOVE_ROWS);
    expect(new Set(fixture.arceus.moves.map(m => m.key)).size).toBe(ARCEUS_MOVE_ROWS);
    expect(fixture.arceus.mastery).toHaveLength(148);
    const attacksByKey = new Map(fixture.arceus.moves.map(m => [m.key, m]));
    for (const m of fixture.arceus.mastery) expect(attacksByKey.get(m.key)).toMatchObject({ power: m.power, accuracy: m.accuracy });
  });

  test('keeps numbers and join keys only', () => {
    const rows = fixture.arceus.moves;
    expect(rows.every(r => typeof r.pp === 'number' && typeof r.power === 'number' && typeof r.accuracy === 'number' && /^[a-z0-9]+$/.test(r.key))).toBe(true);
  });
});

const data = (): SerebiiData => ({ site: 'https://www.serebii.net', retrieved: '2026-12-10', pages: {}, heldItems: { bdsp: [], sv: [], swsh: [] }, champions: { moves: [], updated: [], species: [] }, za: { zones: [] }, places: [], placeVersions: EMPTY_PLACE_VERSIONS, arceus: {
  outbreaks: [],
  drops: { rows: [], tiers: [] },
  crit: [],
  effects: [],
  styles: [],
  moveEffects: [],
  moves: [
    { key: 'absorb', type: 'grass', category: 'special', pp: 20, power: 30, accuracy: 100 },
    { key: 'acidarmor', type: 'poison', category: 'status', pp: 20, power: 0, accuracy: 101 },
    { key: 'spikes', type: 'ground', category: 'physical', pp: 20, power: 40, accuracy: 100 },
  ],
  mastery: [{ key: 'absorb', power: 30, accuracy: 100 }],
} });
const records = {
  absorb: { id: 'absorb', num: 71, type: 'grass', category: 'special', power: 20, accuracy: 100, pp: 25 },
  'acid-armor': { id: 'acid-armor', num: 151, type: 'poison', category: 'status', accuracy: 'always', pp: 20 },
  spikes: { id: 'spikes', num: 191, type: 'ground', category: 'status', accuracy: 'always', pp: 20 },
};
const pp = (num: number) => ({ 71: 20, 151: 20, 191: 20 })[num as 71];
const check = (over: Partial<Parameters<typeof checkSerebii>[0]> = {}, d: SerebiiData = data()) => checkSerebii({
  serebii: new Serebii(d, NONE, Object.keys(records)), moves: records as never, roster: new Set(Object.keys(records)), pkhexPp: pp, allows: () => false, ...over,
});

describe('Serebii', () => {
  test('maps names through the committed table first, then by squashed id, and drops a row whose type or category differs', () => {
    const serebii = new Serebii(data(), { ...NONE, moves: { absorb: { id: 'acid-armor', reason: 'test' } } }, Object.keys(records));
    expect(serebii.moveId('absorb')).toBe('acid-armor');
    expect(serebii.moveId('acidarmor')).toBe('acid-armor');
    const plain = new Serebii(data(), NONE, Object.keys(records));
    expect(plain.arceus('absorb', { type: 'grass', category: 'special' })).toEqual({ power: 30, accuracy: 100 });
    expect(plain.arceus('acid-armor', { type: 'poison', category: 'status' })).toEqual({ power: undefined, accuracy: 'always' });
    expect(plain.arceus('spikes', { type: 'ground', category: 'status' })).toBeUndefined();
    expect(plain.arceus('absorb', { type: 'fire', category: 'special' })).toBeUndefined();
  });

  test('check: a page of another length is an error, and the committed names table is valid', () => {
    expect(names.moves).toBeDefined();
    const checked = check({}, { ...data(), arceus: { ...data().arceus } });
    expect(checked.findings.filter(f => f.severity === 'error').map(f => f.check)).toEqual(['serebii:names']);
  });

  test('check: a move that is not a pkdex move, a roster difference and a mastery difference are errors', () => {
    const d = data();
    d.arceus.moves.push({ key: 'unknown', type: 'normal', category: 'physical', pp: 10, power: 10, accuracy: 100 });
    d.arceus.mastery[0] = { key: 'absorb', power: 35, accuracy: 100 };
    const errors = check({ roster: new Set(['absorb', 'acid-armor']) }, d).findings.filter(f => f.severity === 'error');
    expect(errors.map(e => e.check)).toContain('serebii:names');
    expect(errors.map(e => e.message).join('\n')).toContain('spikes is on the attacks page and not on the Legends: Arceus roster');
    expect(errors.map(e => e.message).join('\n')).toContain('the attacks page has power 30 and accuracy 100, the move mastery page 35 and 100');
  });

  test('check: a category that differs from what ships is a warning, and an entry in the exceptions silences it', () => {
    const open = check();
    expect(open.findings.filter(f => f.check === 'serebii:conflict').map(f => f.message)).toEqual([expect.stringContaining('move:spikes:category:legends-arceus')]);
    expect(open.disagreements).toEqual([{ group: 'legends-arceus', id: 'spikes', field: 'category', serebii: 'physical', shipped: 'status', excused: false }]);
    const excused = check({ allows: key => key === 'move:spikes:category:legends-arceus' });
    expect(excused.findings.filter(f => f.check === 'serebii:conflict')).toEqual([]);
    expect(excused.disagreements[0]!.excused).toBe(true);
  });

  test('check: PP that differs from PKHeX is a warning and PKHeX is used', () => {
    const checked = check({ pkhexPp: num => (num === 71 ? 25 : pp(num)) });
    expect(checked.findings.some(f => f.check === 'serebii:pp' && f.message.includes('move:absorb:pp:legends-arceus'))).toBe(true);
  });

  test('check: a group overlay is the shipped value for that group', () => {
    const withOverlay = { ...records, spikes: { ...records.spikes, history: { 'legends-arceus': { category: 'physical' } } } };
    expect(check({ moves: withOverlay as never }).findings.filter(f => f.check === 'serebii:conflict')).toEqual([]);
  });

  test('check: every name of the committed page resolves and the pages agree with each other, PP with PKHeX and the roster is the page', () => {
    const real = new Serebii(fixture, names, fixture.arceus.moves.map(m => m.key));
    const ids = Object.fromEntries(fixture.arceus.moves.map(m => [m.key, { id: m.key, type: m.type, category: m.category }]));
    const checked = checkSerebii({ serebii: real, moves: ids as never, roster: new Set(Object.keys(ids)), pkhexPp: () => undefined, allows: () => false });
    expect(checked.findings.filter(f => f.severity === 'error')).toEqual([]);
  });
});

describe('wild held item lists', () => {
  const lists = (): SerebiiData => ({ ...data(), heldItems: {
    bdsp: [
      { dex: 25, key: 'pikachu', items: [{ item: 'lightball', rarity: 5 }] },
      { dex: 131, key: 'lapras', items: [{ item: 'mysticwater', rarity: 90 }] },
      { dex: 83, key: 'farfetchd', items: [{ item: 'leek', rarity: 5 }] },
    ],
    sv: [{ dex: 25, key: 'pikachu', items: [{ item: 'lightball', rarity: 5 }] }, { dex: 741, key: 'oricorio', items: [{ item: 'rednectar', rarity: 5 }, { item: 'yellownectar', rarity: 5 }] }],
    swsh: [
      { dex: 27, key: 'sandshrew', items: [{ item: 'gripclaw', rarity: 5 }] },
      { dex: 27, key: 'sandshrew', tag: 'a', items: [{ item: 'gripclaw', rarity: 50 }] },
      { dex: 131, key: 'lapras', items: [{ item: 'mysticwater', rarity: 100 }] },
    ],
  } });
  const table = { ...NONE, items: { leek: { name: 'stick', reason: 'test' } }, heldSkip: { 'bdsp:lapras': 'test', 'sv:oricorio': 'test', 'swsh:lapras': 'test' },
    heldForms: { '27-a': { forme: 'sandshrew-alola', reason: 'test' } } };
  const formes = { pikachu: { species: 'pikachu' }, lapras: { species: 'lapras' }, farfetchd: { species: 'farfetchd' }, oricorio: { species: 'oricorio' }, sandshrew: { species: 'sandshrew' }, 'sandshrew-alola': { species: 'sandshrew' } };
  const species = { pikachu: { num: 25 }, lapras: { num: 131 }, farfetchd: { num: 83 }, oricorio: { num: 741 }, sandshrew: { num: 27 } };
  const presence = {
    'brilliant-diamond-shining-pearl': { formes: { present: ['pikachu', 'lapras', 'farfetchd'] } },
    'scarlet-violet': { formes: { present: ['pikachu', 'oricorio'] } },
    'sword-shield': { formes: { present: ['sandshrew', 'sandshrew-alola', 'lapras'] } },
  };
  const checkHeld = (d = lists(), over: Partial<Parameters<typeof checkSerebiiHeld>[0]> = {}) =>
    checkSerebiiHeld({ serebii: new Serebii(d, table, []), formes, species, presence, ...over }).map(f => `${f.check}: ${f.message}`);

  test('a forme takes the rows of its own species key and number, in both games of the page, and none for a skipped row', () => {
    const serebii = new Serebii(lists(), table, []);
    expect(serebii.heldItems('pikachu', 25, 'brilliant-diamond')).toEqual([{ item: 'lightball', rarity: 5 }]);
    expect(serebii.heldItems('pikachu', 25, 'shining-pearl')).toEqual([{ item: 'lightball', rarity: 5 }]);
    expect(serebii.heldItems('pikachu', 25, 'violet')).toEqual([{ item: 'lightball', rarity: 5 }]);
    expect(serebii.heldItems('pikachu', 25, 'sword')).toEqual([]);
    expect(serebii.heldItems('pikachu-alola', 25, 'scarlet')).toEqual([]);
    expect(serebii.heldItems('pikachu', 26, 'scarlet')).toEqual([]);
    expect(serebii.heldItems('lapras', 131, 'brilliant-diamond')).toEqual([]);
    expect(serebii.heldItems('sandshrew', 27, 'sword')).toEqual([{ item: 'gripclaw', rarity: 5 }]);
    expect(serebii.heldItems('sandshrew-alola', 27, 'shield')).toEqual([{ item: 'gripclaw', rarity: 50 }]);
    expect(serebii.heldItems('sandshrew-alola', 27, 'sword')).not.toEqual(serebii.heldItems('sandshrew', 27, 'sword'));
    expect(serebii.heldItems('sandshrew', 27, 'the-isle-of-armor-sword')).toEqual([]);
    expect(serebii.heldItems('lapras', 131, 'sword')).toEqual([]);
    expect(serebii.heldItems('oricorio', 741, 'scarlet')).toEqual([]);
    expect(serebii.itemName('leek')).toBe('stick');
    expect(serebii.itemName('lightball')).toBeUndefined();
  });

  test('check: a list that agrees with pkdex has no error', () => {
    expect(checkHeld(lists(), {})).toEqual([expect.stringContaining('serebii:held-rows: the bdsp held item list has 3 rows, not 172'), expect.stringContaining('serebii:held-rows: the sv held item list has 2 rows, not 43'), expect.stringContaining('serebii:held-rows: the swsh held item list has 3 rows, not 217')]);
    expect(HELD_PAGES.bdsp.rows).toBe(172);
    expect(HELD_PAGES.sv.rows).toBe(43);
    expect(HELD_PAGES.swsh.rows).toBe(217);
  });

  test('check: an unknown species, a wrong number, a forme off the roster, an odd chance and a stale skip entry are errors', () => {
    const d = lists();
    d.heldItems.bdsp.push({ dex: 1, key: 'nobody', items: [{ item: 'leek', rarity: 5 }] }, { dex: 26, key: 'pikachu', items: [{ item: 'leek', rarity: 50 }] });
    d.heldItems.bdsp[0]!.items[0]!.rarity = 30;
    const errors = checkHeld(d, { presence: { ...presence, 'brilliant-diamond-shining-pearl': { formes: { present: ['lapras', 'farfetchd'] } } } }).join('\n');
    expect(errors).toContain('bdsp: "nobody" (#1) has no pkdex forme');
    expect(errors).toContain('bdsp: "pikachu" (#26) has no pkdex forme with that name and number, pikachu is #25');
    expect(errors).toContain('serebii:held-roster: bdsp: pikachu is not on the brilliant-diamond-shining-pearl forme roster');
    expect(errors).toContain('bdsp: pikachu lists lightball at 30%, not 5 or 50');
    const swsh = lists();
    swsh.heldItems.swsh[0]!.items[0]!.rarity = 90;
    swsh.heldItems.swsh[1]!.tag = 'x';
    const swshErrors = checkHeld(swsh).join('\n');
    expect(swshErrors).toContain('swsh: sandshrew lists gripclaw at 90%, not 5 or 50 or 100');
    expect(swshErrors).toContain('swsh: "sandshrew" (#27) has the form icon "x", which has no entry 27-x in heldForms');
    expect(swshErrors).toContain('heldForms has 27-a, which no held item list row uses');
    const stale = new Serebii(lists(), { ...table, heldSkip: { ...table.heldSkip, 'sv:gone': 'test' }, items: { ...table.items, unused: { name: 'x', reason: 'test' } } }, []);
    const staleErrors = checkSerebiiHeld({ serebii: stale, formes, species, presence }).map(f => f.message).join('\n');
    expect(staleErrors).toContain('heldSkip has sv:gone');
    expect(staleErrors).toContain('the item map has unused');
  });

  test('the committed lists have the lengths the checks expect, chances of 5 and 50 outside the skipped rows, and every skip entry is on its list', () => {
    expect(fixture.heldItems.bdsp).toHaveLength(HELD_PAGES.bdsp.rows);
    expect(fixture.heldItems.sv).toHaveLength(HELD_PAGES.sv.rows);
    const skipped = new Set(Object.keys(names.heldSkip));
    for (const row of fixture.heldItems.bdsp) {
      const chances = row.items.map(i => i.rarity);
      if (skipped.has(`bdsp:${row.key}`)) expect(chances).toEqual([90]);
      else expect(chances.every(c => c === 5 || c === 50)).toBe(true);
    }
    expect([...skipped].filter(k => k.startsWith('bdsp:'))).toHaveLength(10);
    expect(fixture.heldItems.sv.filter(r => skipped.has(`sv:${r.key}`)).map(r => r.key)).toEqual(['oricorio', 'oricorio', 'oricorio']);
    expect(Object.keys(names.items)).toEqual(['leek', 'prettyfeather']);
  });

  test('the committed Sword and Shield list has 217 rows, chances of 5, 50 and 100 outside the 9 skipped rows, and a form entry for every form icon (ticket 115)', () => {
    const list = fixture.heldItems.swsh;
    expect(list).toHaveLength(HELD_PAGES.swsh.rows);
    const skipped = Object.keys(names.heldSkip).filter(k => k.startsWith('swsh:'));
    expect(skipped).toHaveLength(9);
    for (const row of list) {
      if (skipped.includes(`swsh:${row.key}`)) continue;
      expect(row.items.every(i => i.rarity === 5 || i.rarity === 50 || i.rarity === 100)).toBe(true);
    }
    const tags = [...new Set(list.filter(r => r.tag !== undefined).map(r => `${r.dex}-${r.tag}`))].sort();
    expect(tags).toEqual(Object.keys(names.heldForms).filter(k => tags.includes(k)).sort());
    expect(Object.keys(names.heldForms)).toHaveLength(11);
    expect(Math.max(...list.map(r => r.dex))).toBeLessThanOrEqual(879);
  });

  test('the committed lists hold numbers and join keys only', () => {
    const text = JSON.stringify([fixture.heldItems, fixture.za, fixture.arceus.outbreaks]);
    expect(/[A-Z]/.test(text.replace(/"[^"]*"\s*:/g, ''))).toBe(false);
  });
});

describe('Legends: Arceus move history', () => {
  const base = { id: 'absorb', num: 71, type: 'grass', category: 'special', power: 20, accuracy: 100, pp: 25, priority: 0, target: 'normal', critRatio: 1, flags: [] } as never;
  const values = { type: 'grass', category: 'special', power: 20, accuracy: 100, pp: 25, priority: 0, target: 'normal' };
  const build = (serebii?: Serebii, ppOf: (n: number) => number | undefined = n => (n === 71 ? 20 : undefined)) => buildMoveHistory({
    moves: { absorb: base }, groups: ['legends-arceus'], rosters: {}, resolved: settled({ absorb: { 'legends-arceus': values } }), effects: () => ({ flags: [] }), redacted: () => false,
    serebii, pkhex: { arceusPp: ppOf } as never,
  });
  const overlay = (out: ReturnType<typeof build>) => (out.absorb as { history: Record<string, Record<string, unknown>> }).history['legends-arceus']!;

  test('PP comes from PKHeX, power and accuracy from Serebii, and the rest stays no-source', () => {
    const o = overlay(build(new Serebii(data(), NONE, ['absorb'])));
    expect(o.power).toBe(30);
    expect(o.pp).toBe(20);
    expect(o.accuracy).toBeUndefined();
    expect(o.critRatio).toEqual(marker('no-source'));
  });

  test('without Serebii or a PKHeX row the values stay no-source markers', () => {
    const o = overlay(build(undefined, () => undefined));
    expect(o.power).toEqual(marker('no-source'));
    expect(o.accuracy).toEqual(marker('no-source'));
    expect(o.pp).toEqual(marker('no-source'));
  });

  test('a move with no power on the page loses the power the snapshot has, and a page row that disagrees on category is not read', () => {
    const d = data();
    d.arceus.moves[0] = { key: 'absorb', type: 'grass', category: 'special', pp: 20, power: 0, accuracy: 101 };
    const o = overlay(build(new Serebii(d, NONE, ['absorb'])));
    expect(o.power).toEqual(marker('none-in-this-game'));
    expect(o.accuracy).toBe('always');
    d.arceus.moves[0] = { key: 'absorb', type: 'grass', category: 'physical', pp: 20, power: 30, accuracy: 100 };
    expect(overlay(build(new Serebii(d, NONE, ['absorb']))).power).toEqual(marker('no-source'));
  });
});

/** The per-move page: the Sword and Shield block before the Arceus anchor and the Arceus block after it, each with a base critical hit rate cell under its heading. */
const rateRows = (rate: string) => `<tr><td class="fooevo"><b>Base Critical Hit Rate</b></td><td class="fooevo"><b>Speed Value</b></td></tr><tr><td class="cen">\n${rate}\n</td><td class="cen">0<br />Strong: 5</td></tr>`;
const arceusBlock = (type: string, category: string, rate: string) =>
  `<a name="legendsdetails"></a><table><tr><td class="cen"><a href="/attackdex-swsh/${type}.shtml"><img src="/pokedex-bw/type/${type}.gif" border="0"></a></td><td class="cen"><a href="/attackdex-swsh/${category}.shtml"><img src="/pokedex-bw/type/${category}.png" border="0"></a></td></tr>${rateRows(rate)}</table>`;
const movePage = (swsh: string, type: string, category: string, arceus: string) => `<table><tr><td class="cen"><img src="/pokedex-bw/type/water.gif"></td></tr>${rateRows(swsh)}</table>${arceusBlock(type, category, arceus)}`;
const critRow = (key: string, over: Partial<SerebiiArceusCrit> = {}): SerebiiArceusCrit => ({ key, type: 'grass', category: 'special', arceus: 4.17, swsh: 4.17, ...over });
const allCritPages = () => Object.fromEntries(ARCEUS_CRIT_MOVES.map(slug => [slug, movePage('4.17%', 'normal', 'physical', '4.17%')]));

describe('Legends: Arceus crit ratio (ticket 114)', () => {
  test('reads the standard style rate of both blocks, the Arceus type and category, and keeps no text', () => {
    expect(parseArceusCrit(movePage('4.17%', 'fire', 'special', '12.5%<br />Strong: 50%'), 'p', 'baby-dolleyes')).toEqual({ key: 'babydolleyes', type: 'fire', category: 'special', arceus: 12.5, swsh: 4.17 });
    expect(parseArceusCrit(movePage('None', 'poison', 'other', 'None'), 'p', 'acidarmor')).toEqual({ key: 'acidarmor', type: 'poison', category: 'status', arceus: null, swsh: null });
    expect(parseArceusCrit(movePage('None', 'ground', 'physical', '4.17%'), 'p', 'spikes')).toMatchObject({ arceus: 4.17, swsh: null });
  });

  test('fails on a page with no Arceus block, no rate, a rate it cannot read, an unknown type or category or too few icons', () => {
    expect(() => parseArceusCrit('<table>' + rateRows('4.17%') + '</table>', 'p', 'x')).toThrow('has no Legends: Arceus block');
    expect(() => parseArceusCrit(movePage('4.17%', 'fire', 'special', 'none'), 'p', 'x')).toThrow('base critical hit rate is "none"');
    expect(() => parseArceusCrit(movePage('4.17%', 'fire', 'special', '0%'), 'p', 'x')).toThrow('outside 0 to 100');
    expect(() => parseArceusCrit(movePage('4.17%', 'fire', 'special', '150%'), 'p', 'x')).toThrow('base critical hit rate 150 is outside 0 to 100');
    expect(() => parseArceusCrit(`<table>${rateRows('4.17%')}</table><a name="legendsdetails"></a><table><tr><td>No rate here</td></tr></table>`, 'p', 'x')).toThrow('has 0 type icons');
    expect(() => parseArceusCrit(movePage('4.17%', 'cosmic', 'special', '4.17%'), 'p', 'x')).toThrow('type "cosmic" is unknown');
    expect(() => parseArceusCrit(movePage('4.17%', 'fire', 'weird', '4.17%'), 'p', 'x')).toThrow('category "weird" is unknown');
    expect(() => parseArceusCrit(`<table>${rateRows('4.17%')}</table>` + arceusBlock('fire', 'special', '4.17%').replace('Base Critical Hit Rate', 'Other'), 'p', 'x')).toThrow('has no base critical hit rate');
    expect(() => parseArceusCrit(`<table><tr><td>No rate</td></tr></table>` + arceusBlock('fire', 'special', '4.17%'), 'p', 'x')).toThrow('Sword and Shield block: has no base critical hit rate');
  });

  test('extracts a row per listed page, hashes them as one page, and fails on a missing page', () => {
    const hashes: Record<string, string> = {};
    const rows = extractCrit(allCritPages(), hashes);
    expect(rows).toHaveLength(153);
    expect(rows.map(r => r.key)).toEqual(ARCEUS_CRIT_MOVES.map(squash));
    expect(hashes['arceus/crit']).toMatch(/^[0-9a-f]{64}$/);
    expect(extractCrit({}, hashes)).toEqual([]);
    const { absorb: _, ...rest } = allCritPages();
    expect(() => extractCrit(rest, {})).toThrow('arceus/crit absorb: is missing');
    expect(extractSerebii(pages(), '2026-12-10', {}, allCritPages()).pages['arceus/crit']).toBe(hashes['arceus/crit']);
    expect(Object.keys(extractSerebii(pages(), '2026-12-10').pages)).not.toContain('arceus/crit');
  });

  test('the pages are the Sword and Shield pages of 153 moves, each under its own link name', () => {
    expect(new Set(ARCEUS_CRIT_MOVES).size).toBe(153);
    expect(arceusCritPath('baby-dolleyes')).toBe('/attackdex-swsh/baby-dolleyes.shtml');
    expect(ARCEUS_CRIT_MOVES.every(s => /^[a-z0-9-]+$/.test(s))).toBe(true);
  });

  test('the rule reads 4.17 as ratio 1, 12.5 as ratio 2 and None on a status move as 1, and nothing else', () => {
    expect(CRIT_RATIO_OF_PERCENT).toEqual({ '4.17': 1, '12.5': 2 });
    expect(critRatioOf(4.17, 'physical')).toBe(1);
    expect(critRatioOf(12.5, 'special')).toBe(2);
    expect(critRatioOf(null, 'status')).toBe(1);
    expect(critRatioOf(null, 'physical')).toBeUndefined();
    expect(critRatioOf(50, 'physical')).toBeUndefined();
    expect(critRatioOf(100, 'physical')).toBeUndefined();
  });

  const critData = (...rows: SerebiiArceusCrit[]): SerebiiData => ({ ...data(), arceus: { ...data().arceus, crit: rows } });
  test('a move takes its ratio through the rule, and not when its row, type or category disagrees', () => {
    const serebii = new Serebii(critData(critRow('absorb', { arceus: 12.5 }), critRow('acidarmor', { type: 'poison', category: 'status', arceus: null, swsh: null }), critRow('spikes', { type: 'ground', category: 'physical' })), NONE, Object.keys(records));
    expect(serebii.arceusCrit('absorb', { type: 'grass', category: 'special' })).toBe(2);
    expect(serebii.arceusCrit('acid-armor', { type: 'poison', category: 'status' })).toBe(1);
    expect(serebii.arceusCrit('spikes', { type: 'ground', category: 'status' })).toBeUndefined();
    expect(serebii.arceusCrit('absorb', { type: 'fire', category: 'special' })).toBeUndefined();
    expect(serebii.arceusCrit('pound', { type: 'normal', category: 'physical' })).toBeUndefined();
    const split = new Serebii(critData(critRow('absorb', { category: 'physical' })), NONE, Object.keys(records));
    expect(split.arceusCrit('absorb', { type: 'grass', category: 'special' })).toBeUndefined();
    expect(new Serebii(critData(critRow('absorb', { arceus: 50 })), NONE, Object.keys(records)).arceusCrit('absorb', { type: 'grass', category: 'special' })).toBeUndefined();
    expect(serebii.critRow('absorb')).toMatchObject({ arceus: 12.5 });
  });

  const crits = (): SerebiiArceusCrit[] => [critRow('absorb', { arceus: 12.5 }), critRow('acidarmor', { type: 'poison', category: 'status', arceus: null, swsh: null })];
  const checkCrit = (rows = crits(), over: Partial<Parameters<typeof checkSerebiiCrit>[0]> = {}) => checkSerebiiCrit({
    serebii: new Serebii(critData(...rows), NONE, Object.keys(records)), moves: records as never, swshRoster: new Set(Object.keys(records)), swshCritRatio: () => undefined, ...over,
  });
  const errorsOf = (checked: ReturnType<typeof checkCrit>) => checked.findings.map(f => `${f.check}: ${f.message}`);

  test('check: the rule is compared with the Sword and Shield block of every move the game has, and a move that changed is listed', () => {
    const checked = checkCrit();
    expect(errorsOf(checked)[0]).toContain('serebii:crit-rows: 2 per-move pages, not 153');
    expect(checked.verified).toBe(2);
    expect(checked.changed).toEqual(['absorb']);
    expect(errorsOf(checkCrit(crits(), { swshCritRatio: id => (id === 'absorb' ? 2 : undefined) })).join('\n')).toContain('serebii:crit-rule: absorb: the rule reads the Sword and Shield block (4.17%) as critRatio 1, @pkmn\'s Generation 8 value is 2');
    expect(checkCrit(crits(), { swshRoster: new Set(), swshCritRatio: () => 2 }).verified).toBe(0);
  });

  test('check: a rate outside the rule, a None on another move than a status move, a page that disagrees with the attacks page and an unknown move are errors', () => {
    const rows = [critRow('absorb', { arceus: 50 }), critRow('acidarmor', { type: 'poison', category: 'status', arceus: null, swsh: null }), critRow('spikes', { type: 'normal', category: 'physical', swsh: null }), critRow('nobody')];
    const text = errorsOf(checkCrit(rows)).join('\n');
    expect(text).toContain('serebii:crit-percent: absorb: the Arceus block has a base critical hit rate of 50%, which the rule has no entry for');
    expect(text).toContain('serebii:crit-rows: spikes: the per-move page has type normal and category physical, the attacks page ground and physical');
    expect(text).toContain('the per-move page "nobody" has no pkdex move on the attacks page');
    const none = errorsOf(checkCrit([critRow('absorb', { arceus: null })])).join('\n');
    expect(none).toContain('serebii:crit-percent: absorb: the Arceus block says None for a special move');
  });

  test('the Sword and Shield block is read against what @pkmn gives, so a wrong rule fails', () => {
    const wrong = errorsOf(checkCrit([critRow('absorb', { swsh: 12.5 })], { swshCritRatio: () => undefined })).join('\n');
    expect(wrong).toContain('serebii:crit-rule: absorb: the rule reads the Sword and Shield block (12.5%) as critRatio 2, @pkmn\'s Generation 8 value is 1');
  });

  test('the committed pages are the 153 moves, read through the rule: every rate is in it, and the rule matches @pkmn on the 144 moves Sword and Shield has', () => {
    expect(fixture.arceus.crit.map(r => r.key)).toEqual(ARCEUS_CRIT_MOVES.map(squash));
    expect(fixture.pages['arceus/crit']).toMatch(/^[0-9a-f]{64}$/);
    const unread = fixture.arceus.crit.filter(r => critRatioOf(r.arceus, r.category) === undefined).map(r => r.key);
    expect(unread).toEqual([]);
    expect(fixture.arceus.crit.filter(r => r.arceus === null).every(r => r.category === 'status')).toBe(true);
    expect(fixture.arceus.crit.find(r => r.key === 'doublehit')).toMatchObject({ category: 'status', arceus: null, swsh: 4.17 });
    const gen8 = loadBase(8);
    let verified = 0;
    for (const r of fixture.arceus.crit) {
      const move = gen8.move(r.key) as { critRatio?: number; isNonstandard?: string | null; category: string } | undefined;
      if (!move || move.isNonstandard === 'Past') continue;
      expect(critRatioOf(r.swsh, move.category.toLowerCase())).toBe(move.critRatio ?? 1);
      verified++;
    }
    expect(verified).toBe(144);
    expect(fixture.arceus.crit.filter(r => r.arceus !== r.swsh).map(r => r.key)).toEqual(['doublehit', 'dragonclaw', 'spikes', 'stealthrock', 'x-scissor'].map(squash));
  });

  test('the history takes the ratio from the page: equal to the snapshot leaves no overlay, a changed one writes it, and an unread move keeps its marker', () => {
    const base = { id: 'absorb', num: 71, type: 'grass', category: 'special', power: 20, accuracy: 100, pp: 25, priority: 0, target: 'normal', critRatio: 1, flags: [] } as never;
    const values = { type: 'grass', category: 'special', power: 20, accuracy: 100, pp: 25, priority: 0, target: 'normal' };
    const run = (rows: SerebiiArceusCrit[]) => buildMoveHistory({
      moves: { absorb: base }, groups: ['legends-arceus'], rosters: {}, resolved: settled({ absorb: { 'legends-arceus': values } }), effects: () => ({ flags: [] }), redacted: () => false,
      serebii: new Serebii(critData(...rows), NONE, ['absorb']), pkhex: { arceusPp: () => 20 } as never,
    });
    const overlay = (out: ReturnType<typeof run>) => (out.absorb as { history: Record<string, Record<string, unknown>> }).history['legends-arceus']!;
    expect(overlay(run([critRow('absorb')])).critRatio).toBeUndefined();
    expect(overlay(run([critRow('absorb', { arceus: 12.5 })])).critRatio).toBe(2);
    expect(overlay(run([critRow('absorb', { category: 'physical' })])).critRatio).toEqual(marker('no-source'));
    expect(overlay(run([])).critRatio).toEqual(marker('no-source'));
  });
});

describe('manifest and tier', () => {
  test('records the pages, the site terms and a community-compiled tier read by hand', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.2' }, { paged: {}, serebii: { value: fixture, fetchedAt: '2026-12-10T00:00:00.000Z' } } as never);
    expect(manifest.serebii).toMatchObject({ site: 'https://www.serebii.net', retrieved: '2026-12-12', terms: { checked: '2026-12-12' }, pages: fixture.pages });
    expect(manifest.serebii!.terms.finding).toContain('no terms page');
    expect(SOURCE_TRUST.serebii).toMatchObject({ tier: 'community-compiled', updates: 'manual' });
    expect(manifest.trust.serebii).toEqual(SOURCE_TRUST.serebii);
  });
});
