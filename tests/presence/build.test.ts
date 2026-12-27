import { formeDebuts } from '../../scripts/presence/debut';
import { buildCrosswalk, resolveFormRow } from '../../scripts/ids/crosswalk';
import { RELEASE_ORDER } from '../../scripts/history/groups';
import { checkReleaseOrder } from '../../scripts/checks/presence';
import { describe, expect, test } from 'bun:test';
import { buildPresence, DLC_BASE, hasCitation, type PresenceInput } from '../../scripts/presence/build';
import { PLATINUM_DEBUT_FORMES, PRESENCE_CHECKS, type LearnRow } from '../../scripts/checks/presence';
import { loadExceptions } from '../../scripts/pipeline/exceptions';
import { PresenceRosterSchema } from '../../scripts/schema/world.ts';
import { marker } from '../../scripts/history/markers';
import golden from '../golden/presence.json';
import { entry, presenceInput } from './fixture';

describe('buildPresence', () => {
  test('matches the golden rosters', () => {
    expect(buildPresence(presenceInput()).presence).toEqual(golden as never);
  });

  test('every golden roster passes the output schema', () => {
    for (const roster of Object.values(golden)) expect(PresenceRosterSchema.safeParse(roster).success).toBe(true);
  });

  test('a DLC group is its base game, and a not-in-sources kind has no key', () => {
    const built = buildPresence(presenceInput()).presence;
    for (const [dlc, base] of Object.entries(DLC_BASE)) if (built[dlc] && built[base]) expect(JSON.stringify(built[dlc])).toBe(JSON.stringify(built[base]));
    expect(built.xd!.formes).toBeUndefined();
    expect(built['legends-za']!.items).toBeUndefined();
  });

  test('an absent abilities mechanic makes every ability absent, and a cited present entry reaches check 43', () => {
    const lets = 'lets-go-pikachu-lets-go-eevee';
    const built = buildPresence(presenceInput());
    expect(built.presence[lets]!.abilities).toEqual({ present: [] });
    expect(built.presence.yellow!.abilities).toEqual({ present: [] });
    expect(built.findings.filter(f => f.severity === 'error')).toEqual([]);

    const forced = buildPresence(presenceInput([entry(`ability:overgrow:${lets}:present`)]));
    expect(forced.presence[lets]!.abilities).toEqual({ present: ['overgrow'] });
    expect(forced.findings.map(f => f.check)).toContain(PRESENCE_CHECKS.absentMechanic);
  });

  test('a not-in-sources abilities mechanic leaves the abilities key out, and a roster key there fails the second check', () => {
    const built = buildPresence(presenceInput());
    expect(built.presence['legends-za']!.abilities).toBeUndefined();
    expect(built.presence['mega-dimension']!.abilities).toBeUndefined();

    const input = presenceInput();
    const wrong = buildPresence({ ...input, coverage: { ...input.coverage, 'legends-za': { ...input.coverage['legends-za']!, abilities: 'sourced' } } });
    expect(wrong.findings.map(f => f.check)).toContain(PRESENCE_CHECKS.unsourcedMechanic);
  });

  test('the counts are the length of each present list', () => {
    const { counts, presence } = buildPresence(presenceInput());
    expect(counts['presence.scarlet-violet.items']).toBe(presence['scarlet-violet']!.items!.present.length);
    expect(counts['presence.xd.moves']).toBe(1);
    expect(counts['presence.xd.formes']).toBeUndefined();
  });

  test('an item @pkmn lists and PokeAPI indexes only for other generations is a conflict at a reference group; an item with no index at all is no conflict; the reverse is counted', () => {
    const { comparisons, findings } = buildPresence(presenceInput());
    const disagree = comparisons.filter(c => c.a.value !== c.b.value);
    expect(disagree.map(c => `${c.id}:${c.versionGroup}`)).toEqual(['leftovers:crystal']);
    expect(comparisons.some(c => c.id === 'choice-band')).toBe(false);
    expect(comparisons.every(c => c.kind === 'item' && c.fieldPath === 'presence')).toBe(true);
    expect(findings.filter(f => f.check === 'presence:item-indexed-only').map(f => f.message)).toEqual([
      'sword-shield: 1 items have a PokeAPI game index and are absent in @pkmn (game data, not battle legality)',
    ]);
  });

  test('exception entries that name nothing real are errors', () => {
    const { findings } = buildPresence(presenceInput([
      entry('forme:no-such:sword-shield:unknown'),
      entry('forme:bulbasaur:the-teal-mask:unknown'),
      entry('forme:bulbasaur:xd:unknown'),
      entry('forme:bulbasaur:nowhere:unknown'),
    ]));
    const messages = findings.filter(f => f.check === 'presence:exception').map(f => f.message);
    expect(messages).toHaveLength(4);
    expect(messages[0]).toContain('no formes record "no-such"');
    expect(messages[1]).toContain('name the base game');
    expect(messages[2]).toContain('not-in-sources');
    expect(messages[3]).toContain('unknown version group');
  });

  test('an entry counts as used only when it changes its cell; one the sources already agree with is stale', () => {
    const input = presenceInput([
      entry('move:thunderbolt:legends-za:present'),
      entry('move:nihil-light:legends-za:present'),
      entry('forme:chikorita:sword-shield:unknown'),
    ]);
    buildPresence(input);
    expect(input.exceptions.stale().map(e => e.key)).toEqual(['move:thunderbolt:legends-za:present']);
  });

  test('a marker introducedIn is left out of the roster entity, and the item stays listed', () => {
    const input = presenceInput();
    const withMarker = { ...input.items, 'choice-band': { ...input.items['choice-band']!, introducedIn: marker('no-source') } };
    const { introducedIn: _gone, ...bare } = input.items['choice-band']!;
    const without = { ...input.items, 'choice-band': bare };
    expect(buildPresence({ ...input, items: withMarker }).presence).toEqual(buildPresence({ ...input, items: without }).presence);
    expect(buildPresence({ ...input, items: withMarker }).presence['sword-shield']!.items!.present).toContain('choice-band');
  });

  test('a second entry for one cell is an error', () => {
    const { findings } = buildPresence(presenceInput([entry('forme:bulbasaur:yellow:unknown'), entry('forme:bulbasaur:yellow:present')]));
    expect(findings.map(f => f.message).join('\n')).toContain('the cell already has an entry');
  });
});

const errorsOf = (input: PresenceInput): string[] => buildPresence(input).findings.filter(f => f.check === 'presence:exception').map(f => f.message);
const row = (group: string, pokemon: string, move: string): LearnRow => ({ pokemon: { name: pokemon }, move: { name: move }, versiongroup: { name: group } });

/** The fixture plus Diamond-Pearl, a group that takes its generation's value and so is under check 22. */
function withDiamondPearl(exceptions: Parameters<typeof presenceInput>[0], learnRows: readonly LearnRow[]): PresenceInput {
  const input = presenceInput(exceptions);
  const formes = Object.fromEntries(Object.entries(input.formes).map(([id, r]) => [id, { ...r, sourceIds: { ...r.sourceIds, pokeapi: id } }]));
  const moves = Object.fromEntries(Object.entries(input.moves).map(([id, r]) => [id, { ...r, sourceIds: { ...r.sourceIds, pokeapi: id } }]));
  return {
    ...input,
    versionGroups: { ...input.versionGroups, 'diamond-pearl': { id: 'diamond-pearl', generation: 4 } },
    coverage: { ...input.coverage, 'diamond-pearl': input.coverage.yellow! },
    formes,
    moves,
    learnRows,
  };
}

describe('presence overrides', () => {
  test('a present or absent reason needs a citation token, and an unknown one does not', () => {
    for (const state of ['present', 'absent']) {
      const messages = errorsOf(presenceInput([entry(`forme:bulbasaur:yellow:${state}`, 'It debuted later, per PokeAPI `legends-za` and the `@pkmn` sub-mod, PKHeX and pret.')]));
      expect(messages).toHaveLength(1);
      expect(messages[0]).toContain('no citation');
    }
    expect(errorsOf(presenceInput([entry('forme:bulbasaur:yellow:unknown', 'No source settles it.')]))).toEqual([]);
  });

  test('each of the four citation tokens is accepted', () => {
    for (const reason of [
      'PokeAPI `pokemon_forms.csv` column 8.',
      'PokeAPI /api/v2/pokemon-form/10027.',
      '`@pkmn dex/data/moves.json` says so.',
      '@pkmn/mods gen7letsgo/moves.ts says so.',
      '`pret/pokeemerald acea1ac9`: `src/pokemon.c:1`.',
      'PKHeX 9b5f0cb6 keeps it.',
    ]) expect(errorsOf(presenceInput([entry('forme:bulbasaur:yellow:absent', reason)]))).toEqual([]);
  });

  test('an absent forme or move entry fails when a PokeAPI learnset row in the group names it', () => {
    const input = withDiamondPearl(
      [entry('forme:bulbasaur:diamond-pearl:absent'), entry('move:tackle:diamond-pearl:absent'), entry('forme:chikorita:sword-shield:absent')],
      [row('diamond-pearl', 'bulbasaur', 'tackle'), row('the-isle-of-armor', 'chikorita', 'thunderbolt')],
    );
    const messages = errorsOf(input);
    expect(messages).toHaveLength(3);
    expect(messages.join('\n')).toContain('"forme:bulbasaur:diamond-pearl:absent": a PokeAPI learnset row');
    expect(messages.join('\n')).toContain('"move:tackle:diamond-pearl:absent": a PokeAPI learnset row');
    expect(messages.join('\n')).toContain('"forme:chikorita:sword-shield:absent": a PokeAPI learnset row');
  });

  test('an inherited learnset row does not contradict an absent forme entry', () => {
    const input = withDiamondPearl([entry('forme:chikorita:diamond-pearl:absent')], [row('diamond-pearl', 'bulbasaur', 'tackle')]);
    const formes = { ...input.formes, chikorita: { ...input.formes.chikorita!, learnsetFrom: ['bulbasaur'] } };
    expect(errorsOf({ ...input, formes })).toEqual([]);
  });

  test('an absent entry on a cell that already reads absent is stale', () => {
    const input = presenceInput([entry('forme:chikorita:yellow:absent'), entry('forme:bulbasaur:yellow:absent')]);
    const built = buildPresence(input).presence;
    expect(input.exceptions.stale().map(e => e.key)).toEqual(['forme:chikorita:yellow:absent']);
    expect(built.yellow!.formes!.present).not.toContain('bulbasaur');
    expect(built.yellow!.formes!.unknown).toBeUndefined();
  });

  test('a present entry that excuses check 22 is not stale, and one with its own learnset row is', () => {
    const input = withDiamondPearl(
      [entry('forme:bulbasaur:diamond-pearl:present'), entry('forme:chikorita:diamond-pearl:present')],
      [row('diamond-pearl', 'chikorita', 'tackle')],
    );
    const { findings } = buildPresence(input);
    expect(input.exceptions.stale().map(e => e.key)).toEqual(['forme:chikorita:diamond-pearl:present']);
    expect(findings.filter(f => f.check === PRESENCE_CHECKS.noLearnsetRow && f.message.includes('bulbasaur'))).toEqual([]);
  });

  test('a present entry excuses nothing in a group check 22 does not run on', () => {
    const input = withDiamondPearl([entry('forme:bulbasaur:diamond-pearl:present')], []);
    buildPresence(input);
    expect(input.exceptions.stale().map(e => e.key)).toEqual(['forme:bulbasaur:diamond-pearl:present']);
  });
});

describe('check 23 golden case: exceptions/presence-unknown.json', () => {
  const platinumDebuts = [...PLATINUM_DEBUT_FORMES, 'pichu-spiky-eared'];

  test('diamond-pearl reads the eight later debuts absent with no entry', async () => {
    const real = await loadExceptions('presence-unknown', 'exceptions');
    expect(real.entries().filter(e => e.key.split(':')[2] === 'diamond-pearl')).toEqual([]);
    const built = buildPresence(debutWorld(Object.fromEntries([...platinumDebuts.map(id => [id, id === 'pichu-spiky-eared' ? 'heartgold-soulsilver' : 'platinum']), ['pichu', 'gold-silver']])));
    expect(built.presence['diamond-pearl']!.formes).toEqual({ present: ['pichu'] });
    expect(built.debutGroups).toEqual(['diamond-pearl']);
  });

  const cases = [
    { group: 'emerald', generation: 3, absent: ['deoxys-attack', 'deoxys-defense'], present: ['deoxys'], plain: 'deoxys-speed', roster: ['deoxys', 'deoxys-speed'] },
    { group: 'ruby-sapphire', generation: 3, absent: ['deoxys-attack', 'deoxys-defense', 'deoxys-speed'], present: [], plain: 'deoxys', roster: ['deoxys'], unobtainable: ['deoxys'] },
    { group: 'firered-leafgreen', generation: 3, absent: ['deoxys-speed'], present: [], plain: 'deoxys', roster: ['deoxys'], unobtainable: ['deoxys'] },
    { group: 'black-white', generation: 5, absent: ['keldeo-resolute'], present: [], plain: 'keldeo', roster: ['keldeo'], unobtainable: ['keldeo'] },
    { group: 'sun-moon', generation: 7, absent: ['togedemaru-totem'], present: [], plain: 'togedemaru', roster: ['togedemaru'] },
  ];

  test.each(cases)('$group reads what the cited entries say', async ({ group, generation, absent, present, plain, roster, unobtainable }) => {
    const real = await loadExceptions('presence-unknown', 'exceptions');
    const keys = [...absent.map(id => `forme:${id}:${group}:absent`), ...present.map(id => `forme:${id}:${group}:present`)];
    const entries = real.entries().filter(e => e.key.split(':')[2] === group);
    expect(entries.map(e => e.key).sort()).toEqual([...keys].sort());
    const input = presenceInput(entries);
    const forme = (id: string) => ({ id, sourceIds: { showdown: id.replaceAll('-', ''), pokeapi: id } });
    const built = buildPresence({
      ...input,
      versionGroups: { [group]: { id: group, generation } },
      coverage: { [group]: input.coverage.yellow! },
      formes: Object.fromEntries([...absent, ...present, plain].map(id => [id, forme(id)])),
      moves: {}, abilities: {}, items: {},
      learnRows: [row(group, plain, 'tackle')],
    });
    expect(built.presence[group]!.formes).toEqual({ present: roster, ...(unobtainable ? { unobtainable } : {}) });
    // Check 21 wants a Scarlet-Violet roster, which a one-group build has not got.
    expect(built.findings.filter(f => f.check.startsWith('presence:') && f.check !== 'presence:21-availability')).toEqual([]);
    expect(input.exceptions.stale()).toEqual([]);
  });

  test('every present and absent reason carries a citation token', async () => {
    const real = await loadExceptions('presence-unknown', 'exceptions');
    expect(real.entries().filter(e => !e.key.endsWith(':unknown') && !hasCitation(e.reason)).map(e => e.key)).toEqual([]);
  });
});

/** A one-kind world: each forme has one form row that debuts in the named group. */
function debutWorld(debuts: Record<string, string>, groups: Record<string, number> = { 'diamond-pearl': 4, platinum: 4, 'heartgold-soulsilver': 4, 'gold-silver': 2 }, exceptions: string[] = [], learnRows: PresenceInput['learnRows'] = []): PresenceInput {
  const input = presenceInput(exceptions.map(key => entry(key)));
  const ids = Object.keys(debuts);
  return {
    ...input,
    versionGroups: Object.fromEntries(Object.entries(groups).map(([id, generation]) => [id, { id, generation }])),
    coverage: Object.fromEntries(Object.keys(groups).map(id => [id, input.coverage.yellow!])),
    formes: Object.fromEntries(ids.map(id => [id, { id, sourceIds: { showdown: id.replaceAll('-', ''), pokeapi: id } }])),
    moves: {}, abilities: {}, items: {},
    formRows: ids.map(name => ({ name, versiongroup: { name: debuts[name]! } })),
    formResolutions: Object.fromEntries(ids.map(id => [id, { kind: 'id', id, via: 'exact', primary: true }])),
    learnRows,
  };
}

describe('debut-group absence', () => {
  const formes = (input: PresenceInput, group: string) => buildPresence(input).presence[group]!.formes!.present;

  test.each([
    ['a later debut in the generation', 'platinum', false],
    ['the same group', 'diamond-pearl', true],
    ['another generation', 'black-white', true],
  ])('%s', (_, debut, present) => {
    const input = debutWorld({ 'rotom-fan': debut }, { 'diamond-pearl': 4, platinum: 4, 'black-white': 5 });
    expect(formes(input, 'diamond-pearl').includes('rotom-fan')).toBe(present);
  });

  test('an earlier debut stays present, by release order and not by group id', () => {
    const input = debutWorld({ 'deoxys-attack': 'firered-leafgreen' }, { emerald: 3, 'firered-leafgreen': 3 });
    expect(formes(input, 'emerald')).toEqual(['deoxys-attack']);
  });

  test('a DLC debut leaves the base game present', () => {
    const input = debutWorld({ ogerpon: 'the-teal-mask' }, { 'scarlet-violet': 9, 'the-teal-mask': 9 });
    expect(formes(input, 'scarlet-violet')).toEqual(['ogerpon']);
  });

  test('a sub-mod group keeps its verdict', () => {
    const input = debutWorld({ 'deoxys-speed': 'emerald' }, { 'ruby-sapphire': 3, emerald: 3 });
    expect(formes(input, 'ruby-sapphire')).toEqual(['deoxys-speed']);
  });

  test('an absent entry on a derived cell is stale', () => {
    const input = debutWorld({ 'rotom-fan': 'platinum' }, undefined, ['forme:rotom-fan:diamond-pearl:absent']);
    buildPresence(input);
    expect(input.exceptions.stale().map(e => e.key)).toEqual(['forme:rotom-fan:diamond-pearl:absent']);
  });

  test('a learnset row naming a derived-absent forme fails, and a cited present entry settles it', () => {
    const rows = [row('diamond-pearl', 'rotom-fan', 'tackle')];
    const failing = buildPresence(debutWorld({ 'rotom-fan': 'platinum' }, undefined, [], rows));
    expect(failing.findings.filter(f => f.check === PRESENCE_CHECKS.debutLearnsetRow)).toHaveLength(1);
    const settled = debutWorld({ 'rotom-fan': 'platinum' }, undefined, ['forme:rotom-fan:diamond-pearl:present'], rows);
    const built = buildPresence(settled);
    expect(built.findings.filter(f => f.check === PRESENCE_CHECKS.debutLearnsetRow)).toEqual([]);
    expect(built.presence['diamond-pearl']!.formes!.present).toEqual(['rotom-fan']);
    expect(settled.exceptions.stale()).toEqual([]);
  });

  test('the report line gives the count and the ids', () => {
    const built = buildPresence(debutWorld({ 'rotom-fan': 'platinum', 'rotom-mow': 'platinum' }));
    expect(built.findings.filter(f => f.check === 'presence:debut-group-absent').map(f => f.message)).toEqual(['diamond-pearl: 2 formes absent by the debut-group rule: rotom-fan, rotom-mow']);
  });

  test('a suffixed default row gives its forme a debut, and a later appearance leaves it present', () => {
    const cw = buildCrosswalk({ entries: [] });
    const inherited = resolveFormRow(cw, { name: 'enamorus-incarnate', isDefault: true, pokemonName: 'enamorus-incarnate' }, new Set(['enamorus']), new Map(), { kind: 'id', id: 'enamorus', via: 'map', primary: true });
    const debuts = formeDebuts(
      [{ name: 'enamorus-incarnate', versiongroup: { name: 'legends-arceus' } }, { name: 'late-look', versiongroup: { name: 'platinum' } }, { name: 'base', versiongroup: { name: 'diamond-pearl' } }],
      { 'enamorus-incarnate': inherited, 'late-look': { kind: 'appearance', forme: 'unown', appearance: 'b', via: 'exact', primary: true }, base: { kind: 'id', id: 'unown', via: 'exact', primary: true } },
    );
    expect(Object.fromEntries(debuts)).toEqual({ enamorus: 'legends-arceus', unown: 'diamond-pearl' });
  });

  test('check 105: the release order names every version group exactly once', () => {
    expect(checkReleaseOrder(RELEASE_ORDER)).toEqual([]);
    expect(checkReleaseOrder(['a', 'b'], ['a'])).toHaveLength(1);
    expect(checkReleaseOrder(['a'], ['a', 'a'])).toHaveLength(1);
    expect(checkReleaseOrder(['a'], ['a', 'c'])).toHaveLength(1);
  });
});

test('a bag list item reads present in Legends: Arceus, and every other item unknown', () => {
  const input = presenceInput([]);
  const built = buildPresence({
    ...input,
    versionGroups: { 'legends-arceus': { id: 'legends-arceus', generation: 8 } },
    coverage: { 'legends-arceus': { formes: 'not-in-sources', moves: 'not-in-sources', abilities: 'not-in-sources', items: 'partial' } },
    arceusBag: [233],
    arceusBagMap: { entries: [{ id: 233, item: 'leftovers' }], unmapped: [] },
  });
  expect(built.presence['legends-arceus']!.items).toEqual({ present: ['leftovers'], unknown: ['berserk-gene', 'choice-band', 'odd-item'] });
});
