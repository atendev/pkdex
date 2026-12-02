import { describe, expect, test } from 'bun:test';
import { GraphError, neededSeeds, planSteps, runSteps, type Step } from '../../scripts/pipeline/runner';

const step = (name: string, inputs: string[], outputs: string[], run?: Step['run']): Step => ({
  name,
  inputs,
  outputs,
  run: run ?? (() => Object.fromEntries(outputs.map(o => [o, name]))),
});

describe('planSteps', () => {
  test('orders steps by their inputs, not by declaration', () => {
    const plan = planSteps([step('c', ['b'], ['c']), step('b', ['a'], ['b']), step('a', [], ['a'])]);
    expect(plan.map(s => s.name)).toEqual(['a', 'b', 'c']);
  });

  test('ties keep declaration order', () => {
    const plan = planSteps([step('x', [], ['x']), step('y', [], ['y']), step('z', ['x'], ['z'])]);
    expect(plan.map(s => s.name)).toEqual(['x', 'y', 'z']);
  });

  test('a cycle is an error naming the steps', () => {
    const steps = [step('a', ['b'], ['a']), step('b', ['a'], ['b']), step('ok', [], ['ok'])];
    expect(() => planSteps(steps)).toThrow(GraphError);
    expect(() => planSteps(steps)).toThrow(/cycle.*a, b/i);
  });

  test('a self-dependency is a cycle', () => {
    expect(() => planSteps([step('a', ['a'], ['a'])])).toThrow(/cycle/i);
  });

  test('an input nobody provides is an error', () => {
    expect(() => planSteps([step('a', ['missing'], ['a'])])).toThrow(/needs "missing"/);
  });

  test('two producers of one output is an error', () => {
    expect(() => planSteps([step('a', [], ['x']), step('b', [], ['x'])])).toThrow(/produced by both/);
  });

  test('seeds satisfy inputs and cannot be produced by a step', () => {
    expect(planSteps([step('a', ['raw'], ['a'])], new Set(['raw'])).map(s => s.name)).toEqual(['a']);
    expect(() => planSteps([step('a', [], ['raw'])], new Set(['raw']))).toThrow(/clashes with a source seed/);
  });

  test('--only keeps one step and its dependencies', () => {
    const steps = [step('a', [], ['a']), step('b', ['a'], ['b']), step('c', ['a'], ['c']), step('d', ['b', 'c'], ['d'])];
    expect(planSteps(steps, new Set(), 'b').map(s => s.name)).toEqual(['a', 'b']);
    expect(planSteps(steps, new Set(), 'd').map(s => s.name)).toEqual(['a', 'b', 'c', 'd']);
    expect(() => planSteps(steps, new Set(), 'nope')).toThrow(/Unknown step "nope"/);
  });

  test('neededSeeds lists only the seeds the plan reads', () => {
    const steps = [step('a', ['rawB'], ['a']), step('b', ['rawA'], ['b']), step('c', ['rawC'], ['c'])];
    const seeds = new Set(['rawA', 'rawB', 'rawC']);
    expect(neededSeeds(planSteps(steps, seeds, 'a'), seeds)).toEqual(['rawB']);
  });
});

describe('runSteps', () => {
  test('passes named inputs and collects named outputs', async () => {
    const steps = [
      step('double', ['n'], ['twice'], bag => ({ twice: (bag.n as number) * 2 })),
      step('inc', ['twice'], ['result'], bag => ({ result: (bag.twice as number) + 1 })),
    ];
    const { data, timings } = await runSteps(steps, { n: 5 });
    expect(data.get('result')).toBe(11);
    expect(timings.map(t => t.step)).toEqual(['double', 'inc']);
  });

  test('a step sees only the inputs it declares', async () => {
    let seen: string[] = [];
    const steps = [step('a', [], ['a']), step('b', ['n'], ['b'], bag => { seen = Object.keys(bag); return { b: 1 }; })];
    await runSteps(steps, { n: 1 });
    expect(seen).toEqual(['n']);
  });

  test('outputs are frozen, so a step cannot change another step\'s output', async () => {
    const steps = [
      step('make', [], ['list'], () => ({ list: { items: [1, 2] } })),
      step('meddle', ['list'], ['other'], bag => {
        (bag.list as { items: number[] }).items.push(3);
        return { other: 1 };
      }),
    ];
    await expect(runSteps(steps, {})).rejects.toThrow();
  });

  test('seed values are frozen too', async () => {
    const seed = { rows: [{ id: 1 }] };
    await runSteps([step('a', ['raw'], ['a'])], { raw: seed });
    expect(Object.isFrozen(seed.rows[0])).toBe(true);
  });

  test('a step must return exactly its declared outputs', async () => {
    await expect(runSteps([step('a', [], ['x'], () => ({ y: 1 }))], {})).rejects.toThrow(/returned \[y\] but declares \[x\]/);
    await expect(runSteps([step('a', [], ['x'], () => ({ x: 1, extra: 2 }))], {})).rejects.toThrow(/declares/);
  });

  test('--only runs the step and its dependencies and nothing else', async () => {
    const ran: string[] = [];
    const track = (name: string): Step['run'] => () => { ran.push(name); return { [name]: name }; };
    const steps = [step('a', [], ['a'], track('a')), step('b', ['a'], ['b'], track('b')), step('c', [], ['c'], track('c'))];
    const { data } = await runSteps(steps, {}, { only: 'b' });
    expect(ran).toEqual(['a', 'b']);
    expect(data.has('c')).toBe(false);
  });
});
