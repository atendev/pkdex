export type DataBag = Record<string, unknown>;

/**
 * A pure transform step. It reads only the named inputs it is given and returns exactly the named
 * outputs it declares. Inputs are deep-frozen, so a step that mutates one throws. Clone first.
 */
export interface Step {
  name: string;
  inputs: readonly string[];
  outputs: readonly string[];
  run(inputs: DataBag): DataBag | Promise<DataBag>;
}

export interface StepTiming {
  step: string;
  ms: number;
}

export class GraphError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GraphError';
  }
}

export function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}

interface Graph {
  producers: Map<string, Step>;
  byName: Map<string, Step>;
}

function buildGraph(steps: readonly Step[], seeds: ReadonlySet<string>): Graph {
  const byName = new Map<string, Step>();
  const producers = new Map<string, Step>();
  for (const step of steps) {
    if (byName.has(step.name)) throw new GraphError(`Duplicate step name "${step.name}"`);
    byName.set(step.name, step);
    for (const output of step.outputs) {
      const existing = producers.get(output);
      if (existing) throw new GraphError(`Output "${output}" is produced by both "${existing.name}" and "${step.name}"`);
      if (seeds.has(output)) throw new GraphError(`Output "${output}" of "${step.name}" clashes with a source seed`);
      producers.set(output, step);
    }
  }
  for (const step of steps) {
    for (const input of step.inputs) {
      if (!producers.has(input) && !seeds.has(input)) {
        throw new GraphError(`Step "${step.name}" needs "${input}", which no step or source provides`);
      }
    }
  }
  return { producers, byName };
}

/** The steps that `only` needs, itself included. All steps when `only` is undefined. */
function select(steps: readonly Step[], graph: Graph, only?: string): Step[] {
  if (only === undefined) return [...steps];
  const root = graph.byName.get(only);
  if (!root) throw new GraphError(`Unknown step "${only}". Steps: ${steps.map(s => s.name).join(', ')}`);
  const needed = new Set<Step>();
  const visit = (step: Step) => {
    if (needed.has(step)) return;
    needed.add(step);
    for (const input of step.inputs) {
      const producer = graph.producers.get(input);
      if (producer) visit(producer);
    }
  };
  visit(root);
  return steps.filter(s => needed.has(s));
}

/**
 * Orders steps so each runs after the producers of its inputs. Ties keep declaration order, so the
 * order is stable. A dependency cycle throws a `GraphError` naming the steps in it.
 */
export function planSteps(steps: readonly Step[], seeds: ReadonlySet<string> = new Set(), only?: string): Step[] {
  const graph = buildGraph(steps, seeds);
  const selected = select(steps, graph, only);
  const selectedSet = new Set(selected);
  const remaining = new Map<Step, Set<Step>>();
  for (const step of selected) {
    const deps = new Set<Step>();
    for (const input of step.inputs) {
      const producer = graph.producers.get(input);
      if (producer && selectedSet.has(producer)) deps.add(producer);
    }
    remaining.set(step, deps);
  }

  const ordered: Step[] = [];
  while (remaining.size > 0) {
    const next = selected.find(step => remaining.get(step)?.size === 0);
    if (!next) {
      const stuck = [...remaining.keys()].map(s => s.name);
      throw new GraphError(`Dependency cycle among steps: ${stuck.join(', ')}`);
    }
    ordered.push(next);
    remaining.delete(next);
    for (const deps of remaining.values()) deps.delete(next);
  }
  return ordered;
}

/** Seed names the planned steps read, so the fetch stage can fetch only those. */
export function neededSeeds(plan: readonly Step[], seeds: ReadonlySet<string>): string[] {
  const needed = new Set<string>();
  for (const step of plan) for (const input of step.inputs) if (seeds.has(input)) needed.add(input);
  return [...needed].sort();
}

export interface RunOptions {
  only?: string;
  /** Every seed the graph may name, fetched or not. Defaults to the keys of the seed values. */
  seedNames?: readonly string[];
  onStep?: (timing: StepTiming) => void;
}

/** Runs the steps in dependency order and returns every output, seeds included, all deep-frozen. */
export async function runSteps(
  steps: readonly Step[],
  seedValues: DataBag,
  opts: RunOptions = {},
): Promise<{ data: Map<string, unknown>; plan: Step[]; timings: StepTiming[] }> {
  const plan = planSteps(steps, new Set([...Object.keys(seedValues), ...(opts.seedNames ?? [])]), opts.only);
  const data = new Map<string, unknown>();
  for (const [name, value] of Object.entries(seedValues)) data.set(name, deepFreeze(value));
  const timings: StepTiming[] = [];

  for (const step of plan) {
    const inputs: DataBag = {};
    for (const name of step.inputs) inputs[name] = data.get(name);
    const start = Date.now();
    const outputs = await step.run(inputs);
    const timing = { step: step.name, ms: Date.now() - start };
    timings.push(timing);
    opts.onStep?.(timing);

    const produced = Object.keys(outputs).sort();
    const declared = [...step.outputs].sort();
    if (produced.join('\0') !== declared.join('\0')) {
      throw new GraphError(`Step "${step.name}" returned [${produced.join(', ')}] but declares [${declared.join(', ')}]`);
    }
    for (const name of step.outputs) data.set(name, deepFreeze(outputs[name]));
  }
  return { data, plan, timings };
}
