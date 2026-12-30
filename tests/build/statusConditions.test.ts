import { describe, expect, test } from 'bun:test';
import { buildStatusConditions, immunityProblems } from '../../scripts/build/statusConditions';
import { STATUS_RULES } from '../../scripts/build/statusRules';
import { addReversions, addStatusCures } from '../../scripts/build/statusMoves';
import { immunitiesOf } from '../../scripts/build/lib/typeFacts';
import { marker } from '../../scripts/history/markers';
import { RELEASE_ORDER } from '../../scripts/history/groups';
import { STATUS_CONDITIONS } from '../../scripts/schema/statusCondition';

const generationOfGroup = (group: string): number => {
  const debuts = ['red-green-japan', 'gold-silver', 'ruby-sapphire', 'diamond-pearl', 'black-white', 'x-y', 'sun-moon', 'sword-shield', 'scarlet-violet'];
  return debuts.filter(first => RELEASE_ORDER.indexOf(first) <= RELEASE_ORDER.indexOf(group)).length;
};
const groups = Object.fromEntries(RELEASE_ORDER.map(g => [g, { generation: generationOfGroup(g) }]));

/** The types with the immunities the build gives them: Showdown's chart, and the one statement about Legends: Arceus. */
const types = Object.fromEntries(['fire', 'ice', 'electric', 'poison', 'steel'].map(id => {
  const history = Object.fromEntries(RELEASE_ORDER.map(group => [group, {
    immuneTo: group === 'legends-arceus' ? (id === 'ice' ? ['frostbite'] : marker('no-source'))
      : group === 'legends-za' || group === 'mega-dimension' ? marker('no-source')
        : immunitiesOf(id, groups[group]!.generation) ?? marker('none-in-this-game'),
  }]));
  return [id, { id, introducedIn: 1, history } as never];
}));
const moves = new Set(Object.values(STATUS_RULES).flatMap(s => s.rules).flatMap(r => {
  const thaw = r.thawedBy && !('missing' in r.thawedBy) ? r.thawedBy : undefined;
  return [...(thaw?.moves ?? []), ...(thaw?.exceptMoves ?? []), ...(r.immuneToMoves ?? []).flatMap(i => i.exceptMoves ?? [])];
}));

describe('buildStatusConditions', () => {
  const out = buildStatusConditions(groups, types, moves);

  test('ships 14 statuses, each naming its version groups', () => {
    expect(Object.keys(out)).toEqual([...STATUS_CONDITIONS]);
    expect(STATUS_CONDITIONS).toHaveLength(14);
    for (const status of Object.values(out)) for (const rule of status.rules) expect(rule.versionGroups.length).toBeGreaterThan(0);
  });

  const ruleOf = (id: (typeof STATUS_CONDITIONS)[number], group: string) => out[id]!.rules.find(r => r.versionGroups.includes(group))!;

  test('takes pret where the sources differ, and marks what no source states', () => {
    expect(ruleOf('paralysis', 'yellow').failChance).toEqual([63, 256]);
    expect(ruleOf('paralysis', 'crystal').failChance).toEqual([63, 256]);
    expect(ruleOf('sleep', 'crystal')).toMatchObject({ minTurns: 1, maxTurns: 6 });
    expect(ruleOf('freeze', 'crystal').thawChance).toEqual([25, 256]);
    expect(ruleOf('paralysis', 'legends-arceus').failChance).toEqual(marker('no-source'));
    expect(ruleOf('burn', 'legends-za').residualDamage).toEqual(marker('no-source'));
  });

  test('stops on an unknown version group, type or move', () => {
    const { champions: _, ...fewer } = groups;
    expect(() => buildStatusConditions(fewer, types, moves)).toThrow('unknown version group champions');
    const { fire: __, ...noFire } = types;
    expect(() => buildStatusConditions(groups, noFire, moves)).toThrow('unknown type fire');
    expect(() => buildStatusConditions(groups, types, new Set())).toThrow('unknown move');
  });

  test('fails when immuneTypes and the types\' immuneTo disagree, both ways', () => {
    expect(immunityProblems(out, types, Object.fromEntries(Object.entries(groups).map(([id, g]) => [id, g.generation])))).toEqual([]);
    const without = { ...types, electric: { id: 'electric', introducedIn: 1 } as never };
    expect(() => buildStatusConditions(groups, without, moves)).toThrow('paralysis in x-y: electric is in immuneTypes and its immuneTo has no par');
    const none = { ...types, electric: { id: 'electric', introducedIn: 1, immuneTo: marker('none-in-this-game') } as never };
    expect(() => buildStatusConditions(groups, none, moves)).toThrow('electric is in immuneTypes and its immuneTo has no par');
    const extra = { ...types, steel: { id: 'steel', introducedIn: 1, immuneTo: ['brn'] } as never };
    expect(() => buildStatusConditions(groups, extra, moves)).toThrow('steel has brn in immuneTo and is not in immuneTypes');
  });
});

describe('addStatusCures', () => {
  const names = ['heal-bell', 'aromatherapy', 'rest', 'refresh', 'psycho-shift', 'sparkling-aria', 'smelling-salts', 'wake-up-slap', 'uproar', 'haze', 'spark', 'volt-tackle', 'wild-charge', 'flame-wheel', 'flare-blitz'];
  const input = Object.fromEntries(names.map(id => [id, { id, introducedIn: id === 'sparkling-aria' ? 7 : 1 } as never]));
  const out = addStatusCures(input, groups, {});
  const history = (id: string, group: string) => out[id]!.history?.[group]?.cures;

  test('writes the snapshot and the groups that differ', () => {
    expect(out['sparkling-aria']!.cures).toEqual([{ status: 'burn', target: 'target' }]);
    expect(history('sparkling-aria', 'sun-moon')).toBeUndefined();
    expect(history('sparkling-aria', 'x-y')).toBeUndefined();
    expect(history('sparkling-aria', 'legends-za')).toEqual(marker('no-source'));
    expect(out.haze!.cures).toBeUndefined();
    expect(history('haze', 'yellow')).toEqual([{ status: 'burn', target: 'target' }, { status: 'freeze', target: 'target' }]);
    expect(history('heal-bell', 'yellow')).toEqual(marker('none-in-this-game'));
    expect(history('spark', 'legends-arceus')).toEqual([{ status: 'drowsy', target: 'user' }]);
    expect(out.spark!.cures).toBeUndefined();
    expect(history('rest', 'legends-arceus')).toEqual(marker('no-source'));
    expect(out.rest!.history!['legends-arceus']!.ailments).toEqual([{ status: 'drowsy', target: 'user', turns: 4 }]);
  });

  test('stops on a move that is gone', () => {
    expect(() => addStatusCures({}, groups, {})).toThrow('unknown move');
  });
});

test('only Shaymin\'s Sky Forme reverts on a status', () => {
  expect(addReversions({ 'shaymin-sky': {}, shaymin: {} })).toEqual({ 'shaymin-sky': { revertsOn: ['freeze', 'frostbite'] }, shaymin: {} });
  expect(() => addReversions({})).toThrow('unknown forme shaymin-sky');
});
