import { describe, expect, test } from 'bun:test';
import { validate, type GateInput } from '../../scripts/checks/gate';
import { checkStaleExceptions, STRICT_STALE } from '../../scripts/checks/stale';
import { ExceptionSet } from '../../scripts/pipeline/exceptions';
import type { FetchedSources } from '../../scripts/pipeline/sources';

const entry = (key: string) => ({ key, reason: 'r', added: '2026-12-06' });
/** Runs the gate on a one-output world. `outputs` names the step outputs that exist besides `things`. */
const gate = (exceptions: ExceptionSet[], outputs: string[] = []) => {
  const input: GateInput = {
    data: new Map<string, unknown>([['things', { a: { id: 'a' } }], ...outputs.map(name => [name, []] as [string, unknown])]),
    outputFiles: { things: 'things.json' },
    emptyAllowed: new Set(outputs),
    fetched: { paged: {} } as unknown as FetchedSources,
    exceptions,
    schemas: {},
  };
  return validate(input).findings.filter(f => f.check !== 'outputs').map(f => `${f.severity} ${f.check}: ${f.message}`);
};

describe('stale entries fail the build', () => {
  const files = [
    ['history-conflicts', 'history:conflict-stale', 'move:rest:pp:scarlet-violet'],
    ['presence-unknown', 'presence:exception-stale', 'forme:rotom-fan:diamond-pearl:unknown'],
    ['evolution-source-errors', 'evolution:source-error-stale', 'feebas>milotic:trade:held-item:prism-scale:black-white'],
  ] as const;

  for (const [file, check, key] of files) {
    test(`${file}.json: an entry no check used is an error, and a used entry is not`, () => {
      const outputs = [STRICT_STALE[file]!.output];
      expect(gate([new ExceptionSet(file, [entry(key)])], outputs)).toEqual([`error ${check}: exceptions/${file}.json "${key}": ${STRICT_STALE[file]!.meaning}`]);
      const used = new ExceptionSet(file, [entry(key)]);
      used.allows(key);
      expect(gate([used], outputs)).toEqual([]);
    });

    test(`${file}.json: a run without the step that uses it judges no entry`, () => {
      expect(gate([new ExceptionSet(file, [entry(key)])])).toEqual([]);
    });
  }

  test('one stale entry among used ones is the only finding', () => {
    const set = new ExceptionSet('presence-unknown', [entry('a'), entry('b'), entry('c')]);
    set.allows('a');
    set.allows('c');
    expect(checkStaleExceptions([set], new Map([['presence', {}]])).map(f => f.message)).toEqual([expect.stringContaining('"b"')]);
  });

  test('the older exception files keep report-only staleness', () => {
    for (const file of ['learnset-cross-check', 'absent-fields', 'sprite-gaps', 'tags']) {
      expect(gate([new ExceptionSet(file, [entry('unused')])], ['history', 'presence', 'evolutions'])).toEqual([]);
    }
  });

  test('an absent file means no entries and no finding', () => {
    expect(gate([new ExceptionSet('evolution-source-errors', [])], ['evolutions'])).toEqual([]);
  });
});
