import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { checkSerebiiChampions, CHAMPIONS_MOVE_ROWS, CHAMPIONS_UPDATED_ROWS, championsPpOf, Serebii, SerebiiNamesSchema } from '../../scripts/history/serebii';
import {
  championsSpeciesPath, extractChampionsSpecies, parseAttacks, parseChampionsIndex, parseChampionsSpecies, parseUpdatedAttacks, type SerebiiData,
} from '../../scripts/history/serebiiSource';
import { loadBase } from '../../scripts/history/base';
import { championsModPp } from '../../scripts/history/settleMoves';
import { buildMoves as buildMoveHistory } from './fixture';
import { PKMN_MODS } from '../../scripts/history/mods';

const root = join(import.meta.dirname, '../..');
const fixture = JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/serebii.json.gz'))).toString('utf-8')) as SerebiiData;
const names = SerebiiNamesSchema.parse(JSON.parse(readFileSync(join(root, 'tables/serebii-names.json'), 'utf-8')));

const moveRow = (slug: string, type: string, cat: string, pp: string, power: string, acc: string) =>
  `<tr><td class="fooinfo"><a href="/attackdex-champions/${slug}.shtml">Shown Name</a></td><td class="cen"><img src="/pokedex-bw/type/${type}.gif"></td><td class="cen"><img src="/pokedex-bw/type/${cat}.png"></td>`
  + `<td class="cen">${pp}</td><td class="cen">${power}</td><td class="cen">${acc}</td><td class="fooinfo">Effect text of the move.</td></tr>`;
const updateRow = (slug: string, champions: [string, string, string], sv: [string, string, string]) =>
  `<tr><td class="fooinfo" rowspan="2"><a href="/attackdex-champions/${slug}.shtml">Shown Name</a></td><td class="fooinfo"><b>Champions</b></td><td class="cen"><img src="/pokedex-bw/type/grass.gif"></td><td class="cen" rowspan="2"><img src="/pokedex-bw/type/special.png"></td>`
  + `${champions.map(c => `<td class="cen">${c}</td>`).join('')}<td class="fooinfo" rowspan="2">Effect text of the move.</td><td class="cen">0</td></tr><tr><td class="fooinfo"><b>S/V</b></td>${sv.map(c => `<td class="cen">${c}</td>`).join('')}<td class="cen">0</td></tr>`;
const speciesPage = (blocks: [heading: string | undefined, abilities: string[]][]) =>
  `<html><table>${blocks.map(([heading, abilities]) => `${heading === undefined ? '' : `<tr><td class="fooevo" colspan="6"><h3>${heading}</h3></td></tr>`}`
    + `<table class="dextable"><tr><td align="left" colspan="6" class="fooleft"><b>Abilities</b>: ${abilities.map(a => `<a href="/abilitydex/${a}.shtml"><b>Shown Name</b></a>`).join(' - ')} </td></tr>`
    + `<tr><td class="fooinfo"><a href="/abilitydex/${abilities[0]}.shtml"><b>Shown Name</b></a>: Effect text. </td></tr></table>`).join('')}</table></html>`;

describe('the Champions PP rule (ticket 117)', () => {
  test('cuts a base PP above 20 to 20 and gives 8, 12, 16 and 20 for 5, 10, 15 and 20, like the mod\'s calculatePP', () => {
    expect([5, 10, 15, 20, 25, 30, 35, 40].map(pp => championsPpOf(pp, false))).toEqual([8, 12, 16, 20, 20, 20, 20, 20]);
  });

  test('a move that takes no PP boosts keeps its PP, and a PP the rule cannot make whole is an error', () => {
    expect(championsPpOf(1, true)).toBe(1);
    expect(() => championsPpOf(7, false)).toThrow('Champions PP rule');
  });

  test('the pinned mod holds the rule: its init cuts PP at 20 and its calculatePP is (PP / 5 + 1) * 4', () => {
    const scripts = PKMN_MODS.champions!.data as unknown as { Scripts?: { init?: unknown; calculatePP?: (move: { pp: number; noPPBoosts?: boolean }) => number } };
    expect(String(scripts.Scripts?.init)).toContain('> 20');
    for (const pp of [5, 10, 15, 20]) expect(championsPpOf(pp, false)).toBe(scripts.Scripts!.calculatePP!.call({}, { pp }));
    expect(scripts.Scripts!.calculatePP!.call({}, { pp: 1, noPPBoosts: true })).toBe(championsPpOf(1, true));
  });

  test('the rule is applied to the mod\'s own PP where its move row has one, and to the Generation 9 value otherwise', () => {
    expect(championsModPp('protect')).toBe(8);
    expect(championsModPp('nightslash')).toBe(20);
    expect(championsModPp('absorb')).toBe(20);
    expect(championsModPp('pound')).toBe(20);
    expect(championsModPp('struggle')).toBe(1);
    expect(championsModPp('notamove')).toBeUndefined();
  });
});

describe('the Champions move pages', () => {
  test('the usable moves page reads type, category, PP, power and accuracy and keeps no name or text', () => {
    const rows = parseAttacks(`<table>${moveRow('absorb', 'grass', 'special', '20', '20', '100')}${moveRow('acid-armor', 'poison', 'other', '20', '--', '101')}</table>`, 'champions/moves', 'attackdex-champions');
    expect(rows).toEqual([
      { key: 'absorb', type: 'grass', category: 'special', pp: 20, power: 20, accuracy: 100 },
      { key: 'acidarmor', type: 'poison', category: 'status', pp: 20, power: 0, accuracy: 101 },
    ]);
    expect(JSON.stringify(rows)).not.toContain('Shown Name');
    expect(() => parseAttacks(`<table>${moveRow('absorb', 'grass', 'special', '20', '20', '100')}</table>`, 'champions/moves')).toThrow('move links');
  });

  test('the updated attacks page reads a Champions row and an S/V row per move, and fails on a move with one row', () => {
    const rows = parseUpdatedAttacks(`<table>${updateRow('absorb', ['20', '20', '100'], ['25', '20', '100'])}${updateRow('crush-grip', ['8', '120', '100'], ['5', '--', '100'])}</table>`, 'champions/updatedattacks');
    expect(rows).toEqual([
      { key: 'absorb', champions: { pp: 20, power: 20, accuracy: 100 }, sv: { pp: 25, power: 20, accuracy: 100 } },
      { key: 'crushgrip', champions: { pp: 8, power: 120, accuracy: 100 }, sv: { pp: 5, power: 0, accuracy: 100 } },
    ]);
    expect(() => parseUpdatedAttacks('<table><tr><td><a href="/attackdex-champions/absorb.shtml">Absorb</a></td></tr></table>', 'x')).toThrow('one Champions row and one S/V row');
    expect(() => parseUpdatedAttacks('<table></table>', 'x')).toThrow('lists no move');
  });

  test('the Pokémon index lists each species page once', () => {
    const html = (...slugs: string[]) => slugs.map(s => `<a href="/pokedex-champions/${s}/"><img src="/pokemonhome/pokemon/small/003.png" class="stdsprite"/></a>`).join('');
    expect(parseChampionsIndex(html('venusaur', 'venusaur', "farfetch'd", 'mr.mime'), 'x')).toEqual(['venusaur', "farfetch'd", 'mr.mime']);
    expect(() => parseChampionsIndex('<p>none</p>', 'x')).toThrow('links no species page');
    expect(championsSpeciesPath('mr.mime')).toBe('/pokedex-champions/mr.mime/');
  });
});

describe('the committed Champions pages', () => {
  const { moves, updated, species } = fixture.champions;

  test('list 520 moves and 30 updated moves once each, with numbers and join keys only', () => {
    expect(moves).toHaveLength(CHAMPIONS_MOVE_ROWS);
    expect(updated).toHaveLength(CHAMPIONS_UPDATED_ROWS);
    expect(new Set(moves.map(m => m.key)).size).toBe(moves.length);
    expect(moves.every(m => /^[a-z0-9]+$/.test(m.key) && Number.isInteger(m.pp) && Number.isInteger(m.power) && Number.isInteger(m.accuracy))).toBe(true);
    expect(species.every(s => /^[a-z0-9]+$/.test(s.key) && s.forms.every(f => /^[a-z0-9]*$/.test(f.form) && f.abilities.every(a => /^[a-z0-9]+$/.test(a))))).toBe(true);
  });

  test('give every move the PP of the Champions mod\'s rule (520 of 520), and 98 or so moves keep the Generation 9 value', () => {
    const all = loadBase(9);
    let agree = 0;
    let same = 0;
    for (const row of moves) {
      const id = row.key;
      expect(championsModPp(id), id).toBe(row.pp);
      agree++;
      if (all.move(id)?.pp === row.pp) same++;
    }
    expect(agree).toBe(520);
    expect(same).toBe(97);
  });

  test('the updated page repeats the usable moves page for Champions and @pkmn\'s Generation 9 PP for Scarlet and Violet', () => {
    const byKey = new Map(moves.map(m => [m.key, m]));
    const all = loadBase(9);
    for (const u of updated) {
      expect(u.champions.pp, u.key).toBe(byKey.get(u.key)!.pp);
      expect(u.sv.pp, u.key).toBe(all.move(u.key)!.pp);
    }
    expect(updated.filter(u => u.champions.pp !== u.sv.pp)).toHaveLength(28);
    expect(updated.find(u => u.key === 'crushgrip')!.champions.power).toBe(120);
    expect(updated.find(u => u.key === 'hardpress')!.champions.power).toBe(100);
  });
});

describe('Champions species pages', () => {
  test('read the abilities of each form block: the first block is the species, the others carry their heading squashed', () => {
    const html = speciesPage([[undefined, ['blaze', 'solar-power']], ['Mega Charizard X', ['tough-claws']], ['Mega Charizard Y', ['drought']]]);
    expect(parseChampionsSpecies(html, 'x', 'charizard')).toEqual({
      key: 'charizard', slug: 'charizard',
      forms: [{ form: '', abilities: ['blaze', 'solarpower'] }, { form: 'megacharizardx', abilities: ['toughclaws'] }, { form: 'megacharizardy', abilities: ['drought'] }],
    });
  });

  test('fail on a page with no Abilities line, a line with no link, a later line with no heading or a heading before the first line', () => {
    expect(() => parseChampionsSpecies('<html></html>', 'x', 'a')).toThrow('no Abilities line');
    expect(() => parseChampionsSpecies('<b>Abilities</b>: none </td>', 'x', 'a')).toThrow('no ability link');
    expect(() => parseChampionsSpecies(speciesPage([[undefined, ['blaze']], [undefined, ['drought']]]), 'x', 'a')).toThrow('no form heading');
    expect(() => parseChampionsSpecies(speciesPage([['Mega A', ['blaze']]]), 'x', 'a')).toThrow('before its first Abilities line');
    expect(parseChampionsSpecies(speciesPage([[undefined, ['commander']], ['Mega A', ['special-order']], ['Mega A', ['special-order']]]), 'x', 'a').forms.map(f => f.form)).toEqual(['', 'megaa', 'megaa']);
    expect(parseChampionsSpecies(speciesPage([[undefined, ["dragon's-maw"]]]), 'x', 'a').forms[0]!.abilities).toEqual(['dragonsmaw']);
  });

  test('extract every indexed species, hash the rows as one page, and fail on a missing page or no pages', () => {
    const hashes: Record<string, string> = {};
    const pages = { venusaur: speciesPage([[undefined, ['overgrow']]]), charizard: speciesPage([[undefined, ['blaze']]]) };
    const rows = extractChampionsSpecies(['venusaur', 'charizard'], pages, hashes);
    expect(rows.map(r => r.key)).toEqual(['venusaur', 'charizard']);
    expect(hashes['champions/abilities']).toMatch(/^[0-9a-f]{64}$/);
    expect(() => extractChampionsSpecies(['venusaur', 'charizard', 'blastoise'], pages, {})).toThrow('is missing');
    expect(extractChampionsSpecies(['venusaur'], {}, {})).toEqual([]);
  });
});

describe('Champions PP history', () => {
  const move = (id: string, pp: number, showdown: string) => ({ id, name: id, num: 1, type: 'normal', category: 'physical', power: 40, accuracy: 100, pp, priority: 0, target: 'selected-pokemon', critRatio: 1, flags: [], sourceIds: { showdown } }) as never;
  const history = (serebii: Serebii | undefined, moves: Record<string, never>) => buildMoveHistory({
    moves, groups: ['scarlet-violet', 'champions'], rosters: { champions: { moves: { present: Object.keys(moves) } } }, resolved: undefined,
    effects: id => moves[id] as never, redacted: () => false, ...(serebii ? { serebii } : {}),
  });
  const data = (rows: { key: string; pp: number }[]): SerebiiData => ({ ...fixture, champions: { moves: rows.map(r => ({ ...r, type: 'normal', category: 'physical' as const, power: 40, accuracy: 100 })), updated: [], species: [] } });

  test('a listed move takes the page\'s PP in Champions, and nothing is written when it equals the snapshot', () => {
    const serebii = new Serebii(data([{ key: 'absorb', pp: 20 }, { key: 'protect', pp: 8 }, { key: 'wishlist', pp: 5 }]), names, ['absorb', 'protect', 'wishlist']);
    const out = history(serebii, { absorb: move('absorb', 25, 'absorb'), protect: move('protect', 10, 'protect'), wishlist: move('wishlist', 5, 'wishlist') });
    expect((out.absorb as { history?: Record<string, { pp?: number }> }).history?.champions?.pp).toBe(20);
    expect((out.protect as { history?: Record<string, { pp?: number }> }).history?.champions?.pp).toBe(8);
    expect((out.wishlist as { history?: unknown }).history).toBeUndefined();
  });

  test('a roster move the page does not list takes the mod\'s rule, and no Serebii leaves every Champions move on the rule', () => {
    const serebii = new Serebii(data([]), names, ['spore']);
    const withPage = history(serebii, { spore: move('spore', 15, 'spore') });
    expect((withPage.spore as { history?: Record<string, { pp?: number }> }).history?.champions?.pp).toBe(16);
    const without = history(undefined, { spore: move('spore', 15, 'spore') });
    expect((without.spore as { history?: Record<string, { pp?: number }> }).history?.champions?.pp).toBe(16);
  });

  test('a move that is not on the roster of Champions has no Champions overlay', () => {
    const out = buildMoveHistory({
      moves: { absorb: move('absorb', 25, 'absorb') }, groups: ['champions'], rosters: { champions: { moves: { present: [] } } }, resolved: undefined,
      effects: () => ({ pp: 25 }), redacted: () => false, serebii: new Serebii(data([{ key: 'absorb', pp: 20 }]), names, ['absorb']),
    });
    expect((out.absorb as { history?: unknown }).history).toBeUndefined();
  });
});

describe('Champions checks', () => {
  const rows = [
    { key: 'absorb', type: 'grass', category: 'special' as const, pp: 20, power: 20, accuracy: 100 },
    { key: 'protect', type: 'normal', category: 'status' as const, pp: 8, power: 0, accuracy: 101 },
  ];
  const base = (over: Partial<SerebiiData['champions']> = {}): SerebiiData => ({ ...fixture, champions: { moves: rows, updated: [], species: [], ...over } });
  const moves = {
    absorb: { id: 'absorb', type: 'grass', category: 'special', power: 20, accuracy: 100, pp: 25 },
    protect: { id: 'protect', type: 'normal', category: 'status', accuracy: 'always', pp: 10 },
  };
  const rule = (id: string) => ({ absorb: 20, protect: 8 } as Record<string, number>)[id];
  const run = (data: SerebiiData, over: Partial<Parameters<typeof checkSerebiiChampions>[0]> = {}) => {
    const serebii = new Serebii(data, names, Object.keys(moves));
    return checkSerebiiChampions({
      serebii, moves, roster: new Set(['absorb', 'protect', 'spore']), modPp: rule, gen9Pp: id => ({ absorb: 25, protect: 10 } as Record<string, number>)[id], allows: () => false, ...over,
    });
  };
  const errors = (r: ReturnType<typeof run>) => r.findings.filter(f => f.severity === 'error').map(f => f.check);

  test('a page of another length is an error, and a page that agrees with the rule has no other', () => {
    expect(errors(run(base()))).toEqual(['serebii:champions-names', 'serebii:champions-names']);
    const ok = run(base());
    expect(ok.verified).toBe(2);
    expect(ok.changed).toBe(2);
    expect(ok.unlisted).toEqual(['spore']);
  });

  test('a PP that differs from the rule, a move that is not a pkdex move and a move off the roster are errors', () => {
    expect(errors(run(base({ moves: [{ ...rows[0]!, pp: 25 }, rows[1]!] }))).filter(c => c === 'serebii:champions-pp-rule')).toHaveLength(1);
    expect(errors(run(base({ moves: [...rows, { ...rows[0]!, key: 'nonesuch' }] }))).filter(c => c === 'serebii:champions-names')).toHaveLength(3);
    expect(errors(run(base(), { roster: new Set(['absorb']) })).filter(c => c === 'serebii:champions-roster')).toHaveLength(1);
  });

  test('the updated page must repeat the usable moves page for Champions and @pkmn\'s PP for Scarlet and Violet', () => {
    const update = { key: 'absorb', champions: { pp: 20, power: 20, accuracy: 100 }, sv: { pp: 25, power: 20, accuracy: 100 } };
    const good = run(base({ updated: [update] }));
    expect(good.updatedChanged).toBe(1);
    expect(errors(good)).not.toContain('serebii:champions-updated');
    expect(errors(run(base({ updated: [{ ...update, champions: { ...update.champions, pp: 16 } }] })))).toContain('serebii:champions-updated');
    expect(errors(run(base({ updated: [{ ...update, sv: { ...update.sv, pp: 15 } }] })))).toContain('serebii:champions-updated');
    expect(errors(run(base({ updated: [{ ...update, key: 'spore' }] })))).toContain('serebii:champions-names');
  });

  test('a type, category, power or accuracy that differs from the shipped value is a warning, and an entry in the exceptions silences it', () => {
    const data = base({ moves: [{ ...rows[0]!, power: 40 }, rows[1]!] });
    const warned = run(data);
    expect(warned.findings.filter(f => f.severity === 'warn').map(f => f.message.split(':').slice(0, 4).join(':'))).toEqual(['move:absorb:power:champions']);
    expect(warned.disagreements).toEqual([{ id: 'absorb', field: 'power', serebii: 40, shipped: 20, excused: false }]);
    const excused = run(data, { allows: key => key === 'move:absorb:power:champions' });
    expect(excused.findings.filter(f => f.severity === 'warn')).toHaveLength(0);
    expect(excused.disagreements[0]!.excused).toBe(true);
  });

  test('a Champions overlay is the shipped value for the group', () => {
    const shipped = { ...moves, absorb: { ...moves.absorb, history: { champions: { power: 40 } } } };
    const r = run(base({ moves: [{ ...rows[0]!, power: 40 }, rows[1]!] }), { moves: shipped });
    expect(r.disagreements).toEqual([]);
  });
});
