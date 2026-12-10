import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { ARCEUS_MOVE_ROWS, checkSerebii, Serebii, SerebiiNamesSchema } from '../../scripts/history/serebii';
import {
  extractSerebii, fetchSerebiiSource, parseAttacks, parseMastery, robotsDisallowed, SEREBII_PAGES, SEREBII_USER_AGENT, serebiiUrl, squash, type SerebiiData,
} from '../../scripts/history/serebiiSource';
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
const pages = () => ({
  'arceus/attacks': attacks(attackRow('absorb', 'grass', 'special', '20', '30', '100'), attackRow('acid-armor', 'poison', 'other', '20', '--', '101')),
  'arceus/movemastery': mastery(masteryEntry('absorb', HEADS, ['20', '30', '40', '100', '100'])),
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
    for (const word of ['Shown Name', 'Effect text']) expect(text).not.toContain(word);
  });

  test('hashes the numbers each page contributed, in page order', () => {
    const data = extractSerebii(pages(), '2026-12-10');
    expect(Object.keys(data.pages)).toEqual(['arceus/attacks', 'arceus/movemastery']);
    expect(Object.values(data.pages).every(h => /^[0-9a-f]{64}$/.test(h))).toBe(true);
    expect(extractSerebii({ ...pages(), 'arceus/attacks': attacks(attackRow('absorb', 'grass', 'special', '20', '35', '100')) }, '2026-12-10').pages['arceus/attacks']).not.toBe(data.pages['arceus/attacks']);
  });

  test('fail on a missing page, an unknown type or category, a value out of range, a skipped row, a repeated move or another table layout', () => {
    expect(() => extractSerebii({ 'arceus/attacks': pages()['arceus/attacks'] }, 'x')).toThrow('arceus/movemastery: is missing');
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

  test('the two pages sit under the Legends: Arceus folder', () => {
    expect(serebiiUrl('arceus/attacks')).toBe('https://www.serebii.net/legendsarceus/attacks.shtml');
    expect(Object.keys(SEREBII_PAGES)).toEqual(['arceus/attacks', 'arceus/movemastery']);
    expect(SEREBII_USER_AGENT).toBe('pkdex-data-build');
  });

  test('reads the Disallow rules of the * group only', () => {
    expect(robotsDisallowed('User-agent: Other\nDisallow: /x/\n\nUser-agent: *\nDisallow: /hidden/ranch/\nDisallow: /crossword/\n')).toEqual(['/hidden/ranch/', '/crossword/']);
    expect(robotsDisallowed('User-agent: *\nDisallow:\n')).toEqual([]);
  });
});

describe('fetchSerebiiSource', () => {
  test('caches the extract and rejects a cache with no lists', async () => {
    const dir = await tempDir();
    let calls = 0;
    const fetchSerebii = async () => { calls++; return fixture; };
    await fetchSerebiiSource({ cache: new SourceCache({ dir }), fetchSerebii });
    const again = await fetchSerebiiSource({ cache: new SourceCache({ dir, mode: 'offline' }), fetchSerebii });
    expect(again.value.arceus.moves).toHaveLength(ARCEUS_MOVE_ROWS);
    expect(calls).toBe(1);
    expect(fetchSerebiiSource({ cache: new SourceCache({ dir: await tempDir() }), fetchSerebii: async () => ({ ...fixture, arceus: { moves: [], mastery: [] } }) })).rejects.toThrow('no Legends: Arceus lists');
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

const data = (): SerebiiData => ({ site: 'https://www.serebii.net', retrieved: '2026-12-10', pages: {}, arceus: {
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
  serebii: new Serebii(d, { moves: {} }, Object.keys(records)), moves: records as never, roster: new Set(Object.keys(records)), pkhexPp: pp, allows: () => false, ...over,
});

describe('Serebii', () => {
  test('maps names through the committed table first, then by squashed id, and drops a row whose type or category differs', () => {
    const serebii = new Serebii(data(), { moves: { absorb: { id: 'acid-armor', reason: 'test' } } }, Object.keys(records));
    expect(serebii.moveId('absorb')).toBe('acid-armor');
    expect(serebii.moveId('acidarmor')).toBe('acid-armor');
    const plain = new Serebii(data(), { moves: {} }, Object.keys(records));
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

describe('Legends: Arceus move history', () => {
  const base = { id: 'absorb', num: 71, type: 'grass', category: 'special', power: 20, accuracy: 100, pp: 25, priority: 0, target: 'normal', flags: [] } as never;
  const values = { type: 'grass', category: 'special', power: 20, accuracy: 100, pp: 25, priority: 0, target: 'normal' };
  const build = (serebii?: Serebii, ppOf: (n: number) => number | undefined = n => (n === 71 ? 20 : undefined)) => buildMoveHistory({
    moves: { absorb: base }, groups: ['legends-arceus'], rosters: {}, resolved: { absorb: { 'legends-arceus': values } }, effects: () => ({ flags: [] }), redacted: () => false,
    serebii, pkhex: { arceusPp: ppOf } as never,
  });
  const overlay = (out: ReturnType<typeof build>) => (out.absorb as { history: Record<string, Record<string, unknown>> }).history['legends-arceus']!;

  test('PP comes from PKHeX, power and accuracy from Serebii, and the rest stays no-source', () => {
    const o = overlay(build(new Serebii(data(), { moves: {} }, ['absorb'])));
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
    const o = overlay(build(new Serebii(d, { moves: {} }, ['absorb'])));
    expect(o.power).toEqual(marker('none-in-this-game'));
    expect(o.accuracy).toBe('always');
    d.arceus.moves[0] = { key: 'absorb', type: 'grass', category: 'physical', pp: 20, power: 30, accuracy: 100 };
    expect(overlay(build(new Serebii(d, { moves: {} }, ['absorb']))).power).toEqual(marker('no-source'));
  });
});

describe('manifest and tier', () => {
  test('records the pages, the site terms and a community-compiled tier read by hand', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.2' }, { paged: {}, serebii: { value: fixture, fetchedAt: '2026-12-10T00:00:00.000Z' } } as never);
    expect(manifest.serebii).toMatchObject({ site: 'https://www.serebii.net', retrieved: '2026-12-10', terms: { checked: '2026-12-10' }, pages: fixture.pages });
    expect(manifest.serebii!.terms.finding).toContain('no terms page');
    expect(SOURCE_TRUST.serebii).toMatchObject({ tier: 'community-compiled', updates: 'manual' });
    expect(manifest.trust.serebii).toEqual(SOURCE_TRUST.serebii);
  });
});
