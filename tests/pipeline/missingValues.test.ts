import { describe, expect, test } from 'bun:test';
import { marker } from '../../scripts/history/markers';
import { collectMissing, renderMissingValues } from '../../scripts/pipeline/missingValues';
import { renderMarkdown, type BuildReport } from '../../scripts/pipeline/report';

const shadow = marker('no-source');
const data = new Map<string, unknown>([
  ['types', {
    shadow: { id: 'shadow', damageTaken: { fire: shadow, water: 1 }, history: { colosseum: { damageTaken: { fire: shadow, water: shadow } }, xd: { damageTaken: { fire: 2 } } } },
    fire: { id: 'fire', damageTaken: { fire: 2 } },
  }],
  ['formes', [{ id: 'abra', abilities: { H: marker('did-not-exist'), 0: 'synchronize' }, history: { 'red-blue': { abilities: marker('did-not-exist') } } }]],
  ['games', { red: { id: 'red', note: 'plain' } }],
]);

describe('collectMissing', () => {
  const report = collectMissing(data);

  test('formesBase, the forme rows before the overlays, adds nothing to the count', () => {
    const withBase = new Map(data).set('formesBase', { abra: { id: 'abra', weight: marker('no-source') } });
    expect(collectMissing(withBase)).toEqual(report);
  });

  test('itemSnapshots, the item rows before the overlays, adds nothing to the count', () => {
    const withSnapshots = new Map(data).set('itemSnapshots', { potion: { id: 'potion', name: marker('no-source') } });
    expect(collectMissing(withSnapshots)).toEqual(report);
  });

  test('moveSnapshots and typeSnapshots, the move and type rows before the overlays, add nothing to the count', () => {
    const rows = { curse: { id: 'curse', effect: marker('no-source'), history: { colosseum: { effect: marker('no-source') } } } };
    expect(collectMissing(new Map(data).set('moveSnapshots', rows).set('typeSnapshots', rows))).toEqual(report);
  });

  test('history, the settled values the writers read, adds nothing to the count', () => {
    const settled = { move: { pound: { 'legends-za': { pp: { value: marker('no-source'), source: 'unsourced' } } } } };
    expect(collectMissing(new Map(data).set('history', settled))).toEqual(report);
  });

  test('finds every marker in the snapshot and each overlay, in a fixed order', () => {
    expect(report.values.map(v => `${v.kind} ${v.id} ${v.path} ${v.group ?? '-'} ${v.code}`)).toEqual([
      'forme abra abilities red-blue did-not-exist',
      'forme abra abilities.H - did-not-exist',
      'type shadow damageTaken.fire - no-source',
      'type shadow damageTaken.fire colosseum no-source',
      'type shadow damageTaken.water colosseum no-source',
    ]);
    expect(report.total).toBe(5);
    expect(report.byCode).toEqual({ 'no-source': 3, 'did-not-exist': 2, 'none-in-this-game': 0 });
  });

  test('counts per kind.field per group, the top level first', () => {
    expect(report.counts).toEqual([
      { field: 'forme.abilities', group: null, count: 1 },
      { field: 'forme.abilities', group: 'red-blue', count: 1 },
      { field: 'type.damageTaken', group: null, count: 1 },
      { field: 'type.damageTaken', group: 'colosseum', count: 2 },
    ]);
  });

  test('bytes are the compact JSON of each marker object', () => {
    const size = (code: 'no-source' | 'did-not-exist') => Buffer.byteLength(JSON.stringify(marker(code)));
    expect(report.bytes).toBe(3 * size('no-source') + 2 * size('did-not-exist'));
  });

  test('a build with no marker reports zero', () => {
    const none = collectMissing(new Map([['games', [{ id: 'red' }]]]));
    expect(none).toEqual({ total: 0, bytes: 0, byCode: { 'no-source': 0, 'did-not-exist': 0, 'none-in-this-game': 0 }, counts: [], values: [] });
    expect(renderMissingValues(none).join('\n')).toContain('None.');
  });

  test('an output keyed by something other than a record ID is still listed, by its key', () => {
    expect(collectMissing(new Map([['meta', { field: marker('no-source') }]])).values).toEqual([{ kind: 'meta', id: 'field', path: '', group: null, code: 'no-source' }]);
  });
});

describe('the build report section', () => {
  const base: BuildReport = {
    status: 'passed', startedAt: 'now', durationMs: 1, commit: null, cacheMode: 'offline', cache: { hits: 0, fetched: 0 }, steps: [],
    findings: [], staleExceptions: [], countDeltas: [], notes: [], missing: collectMissing(data),
  };

  test('lists the bytes, the codes, the counts and every value', () => {
    const text = renderMarkdown(base);
    expect(text).toContain('## Missing values (5)');
    expect(text).toContain(`- Marker bytes: ${base.missing!.bytes}`);
    expect(text).toContain('- By code: no-source 3, did-not-exist 2, none-in-this-game 0');
    expect(text).toContain('| type.damageTaken | colosseum | 2 |');
    expect(text).toContain('- type shadow damageTaken.fire (top level): no-source');
  });

  test('the markers never turn a passing report into a failing one', () => {
    expect(renderMarkdown(base)).toContain('# Build report: passed');
    expect(renderMarkdown({ ...base, missing: undefined })).not.toContain('## Missing values');
  });
});
