import { describe, expect, test } from 'bun:test';
import type { DraftMatchup, RandomBattleDraftFile } from '../../src/records';
import { buildRandomBattles, MATCHUPS_PER_PART, splitDraftFile, type RandomBattleInput } from '../../scripts/build/randomBattles';
import { RANDOM_BATTLE_SOURCES, randomBattlePath } from '../../scripts/history/showdownCompetitiveSource';
import { buildCrosswalk, loadCrosswalk } from '../../scripts/ids/crosswalk';
import { MAX_FILE_BYTES } from '../../scripts/pipeline/layout';
import { RandomBattleFileSchema } from '../../scripts/schema/competitive';

const records = (...ids: string[]) => Object.fromEntries(ids.map(id => [id, { sourceIds: { showdown: id.replaceAll('-', '') } }]));
const none = { formes: {}, moves: {}, abilities: {}, items: {} };

const EMPTY: Record<string, unknown> = { 'draft-factory': { matchups: [] } };
const input = (files: Record<string, unknown>): RandomBattleInput => {
  const paths = Object.fromEntries(RANDOM_BATTLE_SOURCES.map(s => [randomBattlePath(s.file), JSON.stringify(files[s.file] ?? EMPTY[s.kind] ?? {})]));
  return {
    source: {
      commit: 'c', asOf: '2026-01-02', tierMods: [], files: paths,
      randomBattleDates: Object.fromEntries(Object.keys(paths).map(path => [path, '2026-01-01'])),
      randomBattleFiles: RANDOM_BATTLE_SOURCES.map(s => s.file),
    },
    records: {
      formes: records('pikachu', 'tauros-paldea-combat'),
      moves: records('surf', 'hidden-power'),
      abilities: records('static'),
      items: records('leftovers'),
      natures: { bold: {} },
      types: { fire: {}, water: {} },
    },
    cap: none,
    crosswalk: buildCrosswalk({ entries: [{ kind: 'map', resource: 'showdown-random-battle', file: 'champions/rrr-sets', row: 'taurospaldea', id: 'tauros-paldea-combat' }] }),
  };
};
const errors = (built: ReturnType<typeof buildRandomBattles>) => built.findings.filter(f => f.severity === 'error').map(f => f.check);
const factory = (set: object, entry: object = {}) => ({ 'gen9/1v1-factory-sets': { pikachu: { sets: [{ species: 'Pikachu', item: 'Leftovers', ability: 'Static', moves: [['Surf']], evs: {}, ...set }], ...entry } } });

describe('random-battle sets', () => {
  test('the repository crosswalk maps taurospaldea, in the Roster Ranch Rumble file only', async () => {
    const files = {
      'champions/rrr-sets': { taurospaldea: { flagshipMove: 'Surf', otherMoves: ['Surf'] } },
      'champions/sets': { taurospaldea: { sets: [{ movepool: ['Surf'] }] } },
    };
    const built = buildRandomBattles({ ...input(files), crosswalk: await loadCrosswalk('crosswalk/crosswalk.json') });
    expect(built.randomBattles['champions/roster-ranch-rumble']).toMatchObject({ formes: { 'tauros-paldea-combat': { sets: [{ movePool: ['surf'], flagshipMove: 'surf' }] } } });
    expect(built.randomBattles['champions/singles']).toMatchObject({ formes: {}, unmatched: [{ name: 'taurospaldea', kind: 'forme' }] });
  });

  test('a typed Hidden Power becomes the move and its type', () => {
    const built = buildRandomBattles(input({ 'gen2/sets': { pikachu: { level: 80, sets: [{ movepool: ['Surf', 'Hidden Power Fire', 'hiddenpowerwater'] }] } } }));
    expect(built.randomBattles['2/singles']).toEqual({
      asOf: '2026-01-01', ruleset: '2', kind: 'singles',
      formes: { pikachu: { level: 80, sets: [{ movePool: ['surf', { move: 'hidden-power', type: 'fire' }, { move: 'hidden-power', type: 'water' }] }] } },
    });
    RandomBattleFileSchema.parse(built.randomBattles['2/singles']);
  });

  test('a name @pkmn does not know drops the whole set and lists it', () => {
    const built = buildRandomBattles(input({ 'gen3/sets': { pikachu: { sets: [{ role: 'Staller', movepool: ['Surf', 'Not A Move'] }, { role: 'Staller', movepool: ['Surf'] }] } } }));
    expect(errors(built)).toEqual([]);
    expect(built.randomBattles['3/singles']).toMatchObject({
      unmatched: [{ name: 'notamove', kind: 'move', forme: 'pikachu' }],
      formes: { pikachu: { sets: [{ movePool: ['surf'] }] } },
    });
  });

  test('a forme with no set left goes too', () => {
    const built = buildRandomBattles(input(factory({ ability: 'Not An Ability' })));
    expect(built.randomBattles['9/1v1-factory']).toMatchObject({ pools: [{ formes: {} }] });
  });

  test('a factory set keeps its alternatives, and no item is null', () => {
    const built = buildRandomBattles(input(factory({ item: ['Leftovers', ''], nature: 'Bold', happiness: 0 }, { usage: 4 })));
    expect(built.randomBattles['9/1v1-factory']).toMatchObject({
      pools: [{ formes: { pikachu: { weight: 4, sets: [{ forme: 'pikachu', heldItems: ['leftovers', null], abilities: ['static'], natures: ['bold'], moveSlots: [['surf']], friendship: 0 }] } } }],
    });
  });

  test.each([
    ['a name @pkmn knows and pkdex lacks', factory({ moves: [['Thunder']] }), 'random-battle-unmatched'],
    ['an unknown key', factory({ tera: 'Fire' }), 'random-battle-key'],
    ['both weight and usage', factory({}, { weight: 1, usage: 1 }), 'random-battle-weight'],
    ['another nickname', factory({ nickname: 'Sparky' }), 'random-battle-nickname'],
    ['a Hidden Power with no type', factory({ moves: [['Hidden Power']] }), 'random-battle-hidden-power'],
    ['two keys for one forme', { 'gen4/sets': { pikachu: { sets: [{ movepool: ['Surf'] }] }, Pikachu: { sets: [{ movepool: ['Surf'] }] } } }, 'random-battle-duplicate'],
  ])('%s fails the build', (_what, files, check) => {
    expect(errors(buildRandomBattles(input(files)))).toContain(check);
  });

  test('a shipped file that is gone fails the build, and a new file or role is reported', () => {
    const base = input({ 'gen5/sets': { pikachu: { sets: [{ role: 'New Role', movepool: ['Surf'] }] } } });
    const { [randomBattlePath('gen1/data')]: _gone, ...files } = base.source.files;
    const built = buildRandomBattles({ ...base, source: { ...base.source, files, randomBattleFiles: ['gen10/sets'] } });
    expect(built.findings.map(f => f.check)).toEqual(expect.arrayContaining(['random-battle-gone', 'random-battle-new-file', 'random-battle-new-role']));
  });

  const packed = 'Pikachu||Leftovers|Static|Surf|Bold|,,,252,4,252||,0,,,,|S||,Fire,,,,Water';
  test('a packed matchup team is unpacked', () => {
    const built = buildRandomBattles(input({ 'gen9/draft-factory-matchups': { matchups: [[`${packed}]Tera Captain|Pikachu||Static|Surf|||||||,,,,,Fire`, packed]] } }));
    const file = built.randomBattles['9/draft-factory'] as RandomBattleDraftFile;
    expect(errors(built)).toEqual([]);
    expect(file.matchups[0]!.teams[0]).toEqual([
      { forme: 'pikachu', heldItem: 'leftovers', ability: 'static', moves: ['surf'], nature: 'bold', evs: { spa: 252, spd: 4, spe: 252 }, ivs: { atk: 0 }, shiny: true, teraType: 'water' },
      { forme: 'pikachu', heldItem: null, ability: 'static', moves: ['surf'], teraType: 'fire', teraCaptain: true },
    ]);
    RandomBattleFileSchema.parse(file);
  });

  test('matchups split into parts that stay under the file limit, with an index', () => {
    const member = { forme: 'urshifu-rapid-strike', heldItem: 'heavy-duty-boots', ability: 'orichalcum-pulse', moves: Array<string>(4).fill('revelation-dance'), nature: 'adamant', evs: { hp: 252, atk: 252, def: 252, spa: 252, spd: 252, spe: 252 }, ivs: { atk: 0, spe: 0 }, teraType: 'electric' };
    const team = Array(6).fill(member);
    const matchups = Array<DraftMatchup>(MATCHUPS_PER_PART * 2 + 1).fill({ teams: [team, team] });
    const written = splitDraftFile('dir', { asOf: '2026-01-01', ruleset: '9', kind: 'draft-factory', matchups });
    for (const [, value] of written) expect(Buffer.byteLength(JSON.stringify(value))).toBeLessThan(MAX_FILE_BYTES);
    const [index, ...parts] = written;
    let first = 0;
    expect((index![1] as { parts: unknown }).parts).toEqual(parts.map(([, part]) => {
      const count = (part as RandomBattleDraftFile).matchups.length;
      return { first: (first += count) - count, count };
    }));
    expect(parts.flatMap(([, part]) => (part as RandomBattleDraftFile).matchups)).toHaveLength(matchups.length);
    expect(parts.every(([, part]) => (part as RandomBattleDraftFile).matchups.length <= MATCHUPS_PER_PART)).toBe(true);
  });
});
