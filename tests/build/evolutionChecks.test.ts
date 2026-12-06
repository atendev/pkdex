import { describe, expect, test } from 'bun:test';
import { checkEvolutions, checkMethodMatrix, INCENSE_BABIES } from '../../scripts/checks/evolutions.ts';
import { ExceptionSet, parseExceptions } from '../../scripts/pipeline/exceptions.ts';
import type { EvolutionChain, EvolutionMethod } from '../../scripts/schema/index.ts';
import prevoJson from '../../exceptions/evolution-prevo.json';

const m = (event: EvolutionMethod['event'], conditions: EvolutionMethod['conditions'] = [], isDefault = true): EvolutionMethod => ({ event, conditions, recordedIn: ['red-blue'], isDefault });
const edge = (from: string, to: string, methods: EvolutionMethod[]) => ({ from: { forme: from }, to: { forme: to }, methods, absentIn: [] });
const chain = (id: string, species: string[], evolutions: EvolutionChain['evolutions']): EvolutionChain => ({ id, species, evolutions });

const allowing = (keys: string[]) => ({ allows: (k: string) => keys.includes(k) });
const formes = (ids: string[]) => Object.fromEntries(ids.map(i => [i, { name: i }])) as never;
const run = (chains: EvolutionChain[], over: Partial<Parameters<typeof checkEvolutions>[0]> = {}) => {
  const ids = chains.flatMap(c => c.species);
  const incense = Object.fromEntries(Object.keys(INCENSE_BABIES).map(b => [b, chain(b, [b], [])]));
  return checkEvolutions({
    chains: { ...Object.fromEntries(chains.map(c => [c.id, c])), ...incense },
    species: Object.fromEntries(ids.concat(Object.keys(incense)).map(i => [i, {}])) as never,
    formes: formes(ids), prevoOf: () => undefined, prevoExceptions: { allows: () => true }, ...over,
  });
};

describe('checkMethodMatrix', () => {
  test('accepts a plain level-up and a use-item with one item', () => {
    expect(checkMethodMatrix(m('level-up', [{ kind: 'level', min: 5 }]), 'x')).toEqual([]);
    expect(checkMethodMatrix(m('use-item', [{ kind: 'useItem', item: 'fire-stone' }]), 'x')).toEqual([]);
  });
  test('use-item needs exactly one useItem, and no other event takes one', () => {
    expect(checkMethodMatrix(m('use-item'), 'x')).toHaveLength(1);
    expect(checkMethodMatrix(m('level-up', [{ kind: 'useItem', item: 'fire-stone' }]), 'x')).toHaveLength(1);
  });
  test('moveUsed only on the move events', () => {
    expect(checkMethodMatrix(m('level-up', [{ kind: 'moveUsed', move: 'rollout', times: 3 }]), 'x')).toHaveLength(1);
    expect(checkMethodMatrix(m('use-move', [{ kind: 'moveUsed', move: 'rollout', times: 3 }]), 'x')).toEqual([]);
  });
  test('spin takes exactly one spin and one heldItem, and only spin, heldItem and timeOfDay', () => {
    const ok = m('spin', [{ kind: 'timeOfDay', values: ['day'] }, { kind: 'heldItem', item: 'star-sweet' }, { kind: 'spin', belowSeconds: 5 }]);
    expect(checkMethodMatrix(ok, 'x')).toEqual([]);
    expect(checkMethodMatrix(m('spin', [{ kind: 'spin', belowSeconds: 5 }]), 'x')).toHaveLength(1);
    expect(checkMethodMatrix({ ...ok, conditions: [...ok.conditions, { kind: 'level', min: 5 }] }, 'x')).toHaveLength(1);
    expect(checkMethodMatrix(m('level-up', [{ kind: 'spin', belowSeconds: 5 }]), 'x')).toHaveLength(1);
  });
});

describe('checkEvolutions', () => {
  const good = chain('aaa', ['aaa', 'bbb'], [edge('aaa', 'bbb', [m('level-up', [{ kind: 'level', min: 5 }])])]);

  test('passes a valid chain when the prevo edges agree', () => {
    expect(run([good], { prevoOf: id => (id === 'bbb' ? 'aaa' : undefined), prevoExceptions: undefined })).toEqual([]);
  });
  test('an edge with no default method needs an exception', () => {
    const stale = chain('aaa', ['aaa', 'bbb'], [edge('aaa', 'bbb', [m('level-up', [], false)])]);
    expect(run([stale])).toEqual([expect.stringContaining('no default method')]);
    expect(run([stale], { currentMethodExceptions: allowing(['aaa>bbb']) })).toEqual([]);
  });
  test('individualChance must add to 100 per source forme and version group', () => {
    const half = (to: string) => edge('aaa', to, [m('level-up', [{ kind: 'individualChance', percent: 50 }])]);
    const ok = chain('aaa', ['aaa', 'bbb', 'ccc'], [half('bbb'), half('ccc')]);
    expect(run([ok])).toEqual([]);
    const bad = chain('aaa', ['aaa', 'bbb', 'ccc'], [half('bbb'), edge('aaa', 'ccc', [m('level-up', [{ kind: 'individualChance', percent: 40 }])])]);
    expect(run([bad])).toEqual([expect.stringContaining('adds up to 90')]);
  });
  test('a species in two chains, a missing chain and a wrong key are reported', () => {
    const dup = chain('zzz', ['zzz', 'bbb'], []);
    expect(run([good, dup]).some(e => e.includes('species bbb is in chains aaa and zzz'))).toBe(true);
    const out = checkEvolutions({ chains: { wrong: good }, species: { aaa: {}, bbb: {}, lost: {} } as never, formes: {} as never, prevoOf: () => undefined });
    expect(out.some(e => e.includes('keyed by something other than'))).toBe(true);
    expect(out.some(e => e.includes('species lost is in no chain'))).toBe(true);
  });
  test('babyTriggerItem must be the incense of a known incense baby', () => {
    const baby = { ...chain('azurill', ['azurill'], []), babyTriggerItem: 'luck-incense' };
    const out = run([], { chains: { azurill: baby, ...Object.fromEntries(Object.keys(INCENSE_BABIES).filter(b => b !== 'azurill').map(b => [b, chain(b, [b], [])])) } });
    expect(out.some(e => e.includes('not the incense of a known incense baby'))).toBe(true);
  });
  test('an incense baby that is not a chain root is reported', () => {
    const out = checkEvolutions({ chains: {}, species: {} as never, formes: {} as never, prevoOf: () => undefined });
    expect(out).toHaveLength(Object.keys(INCENSE_BABIES).length);
  });
  test('prevo cross-check works both ways and honours exceptions', () => {
    expect(run([good], { prevoExceptions: undefined })).toEqual([expect.stringContaining('current evolution aaa>bbb is not a @pkmn prevo edge')]);
    const missing = run([chain('aaa', ['aaa', 'bbb'], [])], { prevoOf: id => (id === 'bbb' ? 'aaa' : undefined), prevoExceptions: undefined });
    expect(missing).toEqual([expect.stringContaining('@pkmn has prevo edge aaa>bbb')]);
    expect(run([good], { prevoExceptions: allowing(['aaa>bbb']) })).toEqual([]);
  });
});

describe('exceptions/evolution-prevo.json', () => {
  test('loads through the exceptions loader with reasons and dates', () => {
    const { entries, errors } = parseExceptions('exceptions/evolution-prevo.json', prevoJson);
    expect(errors).toEqual([]);
    expect(entries.map(e => e.key)).toEqual(['rockruff-dusk>lycanroc-dusk', 'rockruff>lycanroc-dusk', 'spewpa>vivillon-fancy', 'meltan>melmetal']);
    const set = new ExceptionSet('evolution-prevo', entries);
    for (const e of entries) {
      expect(e.reason.length).toBeGreaterThan(20);
      expect(set.allows(e.key)).toBe(true);
    }
  });
});
