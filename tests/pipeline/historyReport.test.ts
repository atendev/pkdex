import { describe, expect, test } from 'bun:test';
import { collectHistory, largestHistoryFiles, renderHistory } from '../../scripts/pipeline/historyReport';
import { renderMarkdown, type BuildReport } from '../../scripts/pipeline/report';

const data = new Map<string, unknown>([
  ['moves', {
    tackle: { id: 'tackle', power: 40, history: { 'red-blue': { power: 35, pp: 35 }, 'gold-silver': { power: 35 } } },
    growl: { id: 'growl', history: { 'red-blue': { accuracy: 100 } } },
    splash: { id: 'splash', history: {} },
  }],
  ['abilities', [{ id: 'static', history: { 'gold-silver': { effect: 'x' } } }]],
  ['species', { pikachu: { id: 'pikachu' } }],
  ['presence', {
    'red-blue': { moves: { present: ['growl', 'tackle'], unknown: ['x'] }, items: { present: ['potion'] } },
    colosseum: { moves: { present: [] } },
  }],
  ['versionGroups', [
    { id: 'red-blue', presenceCoverage: { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced' }, mechanics: { abilities: 'absent', effortYield: 'not-in-sources' } },
    { id: 'gold-silver' },
    { id: 'colosseum', presenceCoverage: { formes: 'sourced', moves: 'sourced', abilities: 'not-in-sources', items: 'not-in-sources' }, mechanics: { abilities: 'present', effortYield: 'not-in-sources' } },
  ]],
]);

const files = [
  { path: 'moves/tackle.json', content: `{"id":"tackle","history":{"red-blue":{}}}` },
  { path: 'moves/growl.json', content: `{"id":"growl","history":{"red-blue":{"accuracy":100}}}` },
  { path: 'abilities/static.json', content: `{"id":"static","history":{}} ${'x'.repeat(100)}` },
  { path: 'species/pikachu.json', content: `{"id":"pikachu"} ${'x'.repeat(500)}` },
];

describe('collectHistory', () => {
  const history = collectHistory(data, files);

  test('counts overlays and the records that hold them per kind', () => {
    expect(history.overlaysByKind).toEqual([
      { kind: 'ability', overlays: 1, records: 1 },
      { kind: 'move', overlays: 3, records: 2 },
    ]);
  });

  test('counts each overlay field and its records', () => {
    expect(history.differences).toEqual([
      { field: 'ability.effect', overlays: 1, records: 1, changes: 2 },
      { field: 'move.accuracy', overlays: 1, records: 1, changes: 1 },
      { field: 'move.power', overlays: 2, records: 1, changes: 0 },
      { field: 'move.pp', overlays: 1, records: 1, changes: 1 },
    ]);
  });

  test('skips groups where the record is absent and orders groups by release, not by the data', () => {
    const shuffled = new Map(data);
    shuffled.set('versionGroups', [{ id: 'colosseum' }, { id: 'gold-silver' }, { id: 'red-blue' }]);
    expect(collectHistory(shuffled, files).differences.find(d => d.field === 'move.power')?.changes).toBe(0);
    shuffled.set('presence', {});
    expect(collectHistory(shuffled, files).differences.find(d => d.field === 'move.power')?.changes).toBe(1);
    // Release order is red-blue, gold-silver, colosseum: 1, 2, 1 is two changes; the data order below would give one.
    const abab = new Map<string, unknown>([
      ['moves', { m: { id: 'm', power: 1, history: { 'red-blue': { power: 1 }, 'gold-silver': { power: 2 } } } }],
      ['versionGroups', [{ id: 'gold-silver' }, { id: 'colosseum' }, { id: 'red-blue' }]],
    ]);
    expect(collectHistory(abab, []).differences.find(d => d.field === 'move.power')?.changes).toBe(2);
  });

  test('counts overlays and fields per version group', () => {
    expect(history.byGroup).toEqual([
      { group: 'gold-silver', overlays: 2, fields: 2 },
      { group: 'red-blue', overlays: 2, fields: 3 },
    ]);
  });

  test('counts present and unknown cells per group and kind', () => {
    expect(history.presence).toEqual([
      { group: 'colosseum', kind: 'moves', present: 0, unknown: 0 },
      { group: 'red-blue', kind: 'items', present: 1, unknown: 0 },
      { group: 'red-blue', kind: 'moves', present: 2, unknown: 1 },
    ]);
  });

  test('lists the cells no source covers', () => {
    expect(history.notInSourcesPresence).toEqual([{ group: 'colosseum', kind: 'abilities' }, { group: 'colosseum', kind: 'items' }]);
    expect(history.notInSourcesMechanics).toEqual([{ group: 'colosseum', mechanic: 'effortYield' }, { group: 'red-blue', mechanic: 'effortYield' }]);
  });
});

describe('largestHistoryFiles', () => {
  test('keeps files with a history key, largest first, ties by path', () => {
    expect(largestHistoryFiles(files).map(f => f.path)).toEqual(['abilities/static.json', 'moves/growl.json', 'moves/tackle.json']);
  });

  test('stops at the count', () => {
    expect(largestHistoryFiles(files, 2).map(f => f.path)).toEqual(['abilities/static.json', 'moves/growl.json']);
  });
});

describe('the build report section', () => {
  const base: BuildReport = {
    status: 'passed', startedAt: 'now', durationMs: 1, commit: null, cacheMode: 'offline', cache: { hits: 0, fetched: 0 }, steps: [],
    findings: [], staleExceptions: [], countDeltas: [], notes: [], history: collectHistory(data, files),
  };

  test('lists every count table and the not-in-sources cells', () => {
    const text = renderMarkdown(base);
    expect(text).toContain('## History and presence');
    expect(text).toContain('| move | 3 | 2 |');
    expect(text).toContain('| move.power | 2 | 1 | 0 |');
    expect(text).toContain('| red-blue | moves | 2 | 1 |');
    expect(text).toContain('| abilities/static.json | 129 |');
    expect(text).toContain('- Presence cells (2): colosseum.abilities, colosseum.items');
    expect(text).toContain('- Mechanics cells (2): colosseum.effortYield, red-blue.effortYield');
  });

  test('a report with no history omits the section', () => {
    expect(renderMarkdown({ ...base, history: undefined })).not.toContain('## History and presence');
    expect(renderHistory(collectHistory(new Map(), [])).join('\n')).toContain('| none | 0 | 0 |');
  });
});
