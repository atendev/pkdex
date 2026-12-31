import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createDex } from '../../src/index.node.ts';
import { isMissing } from '../../src/missing.ts';
import { applyOverlay, type History } from '../../src/overlay.ts';
import { fileReader } from '../../src/source.node.ts';
import { validate } from '../../scripts/checks/gate';
import { checkHistory, loadRecordTypes } from '../../scripts/checks/history';
import { resolveFields } from '../../scripts/docs/records';
import { OVERLAY_SOURCES } from '../../scripts/schema/overlay';
import { renderMarkdown } from '../../scripts/pipeline/report';
import { buildHistoryFixture, CI_FIXTURE_GROUPS, type HistoryFixture } from './fixture';

type Obj = Record<string, any>;

let fixture: HistoryFixture;
beforeAll(async () => { fixture = await buildHistoryFixture(); }, 180_000);
afterAll(async () => { await fixture?.dispose(); });

/** The history model a build holds in memory, read back from the files the fixture build wrote. */
async function written(): Promise<Map<string, unknown>> {
  const groups = await fixture.read<Obj>('version-groups.json');
  const presence = Object.fromEntries(await Promise.all(Object.keys(groups).map(async vg => [vg, await fixture.read(`presence/${vg}.json`)])));
  const records = async (dir: string) => Promise.all((await readdir(join(fixture.out, dir))).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => fixture.read(`${dir}/${f}`)));
  return new Map<string, unknown>([
    ['versionGroups', groups], ['types', await fixture.read('types.json')], ['presence', presence],
    ['species', await records('species')], ['formes', await records('formes')], ['moves', await records('moves')],
    ['abilities', await records('abilities')], ['items', await records('items')],
  ]);
}

/**
 * The history findings `validate()` reports for these outputs, species and formes included. The core checks read side tables only
 * a whole build holds (the form-resolution counts), so an empty one stands in and only the `history:` findings are kept. The test
 * named "passes the real gate" below runs `validate()` over the full build.
 */
const gate = (data: Map<string, unknown>): string[] => {
  const held = new Map(data).set('formResolution', { default: {}, nonDefault: {} });
  return validate({ data: held, outputFiles: {}, fetched: { paged: {} } as never, exceptions: [], schemas: {} }).findings.map(f => f.check).filter(c => c.startsWith('history:'));
};

const markersUnder = (value: unknown): unknown[] =>
  isMissing(value) ? [value] : Array.isArray(value) ? value.flatMap(markersUnder) : typeof value === 'object' && value !== null ? Object.values(value).flatMap(markersUnder) : [];

describe('the CI history fixture build', () => {
  test('passes the real gate with every history check on', () => {
    expect(fixture.result.status).toBe('passed');
    expect(fixture.result.report.findings.filter(f => f.severity === 'error')).toEqual([]);
    expect(fixture.result.report.steps.map(s => s.step)).toEqual(expect.arrayContaining(['mechanics', 'presence', 'history', 'types-history']));
  });

  test('covers the ten fixture groups with a mechanics record, coverage and a roster each', async () => {
    const groups = await fixture.read<Obj>('version-groups.json');
    for (const vg of CI_FIXTURE_GROUPS) {
      expect(groups[vg], vg).toBeDefined();
      expect(Object.keys(groups[vg].mechanics), vg).toHaveLength(11);
      expect(Object.keys(groups[vg].presenceCoverage), vg).toEqual(['formes', 'moves', 'abilities', 'items']);
      const roster = await fixture.read<Obj>(`presence/${vg}.json`);
      expect(Object.keys(roster).length, vg).toBeGreaterThan(0);
    }
    // The constant keeps the order of version-groups.json.
    const order = Object.keys(groups);
    expect([...CI_FIXTURE_GROUPS].sort((a, b) => order.indexOf(a) - order.indexOf(b))).toEqual([...CI_FIXTURE_GROUPS]);
  });

  // Pokemon-XD-Code ecb439a6 `JSON/Colosseum/Original Moves.json` names Shadow Rush and no other Shadow move, and Bulbapedia's Shadow move page (revision 4371142) agrees. XD's move table holds all 18.
  test('has Shadow Rush and not Shadow Blitz in Colosseum, and both in XD', async () => {
    const moves = async (group: string) => ((await fixture.read<Obj>(`presence/${group}.json`)).moves as { present: string[] }).present;
    expect(await moves('colosseum')).toEqual(['shadow-rush']);
    expect(await moves('xd')).toContain('shadow-blitz');
    expect(await moves('xd')).toHaveLength(18);
    expect(((await fixture.read<Obj>('types.json')).shadow as Obj).introducedIn).toBe(3);
    expect(((await fixture.read<Obj>('presence/colosseum.json')).moves as { unknown: string[] }).unknown).toContain('pound');
  });

  test('keeps the Shadow type present in Colosseum, though only Shadow Rush holds it there', async () => {
    const colosseum = await createDex({ dataSource: fileReader(pathToFileURL(fixture.out)) }).at('colosseum' as never);
    expect((await colosseum.types.get('shadow' as never))?.presence).toBe('present');
    expect((await colosseum.moves.get('shadow-blitz' as never))?.presence).toBe('absent');
  });

  test("gives Colosseum's Shadow Rush its own power, in the record and in the group's move index", async () => {
    const rush = await fixture.read<Obj & { history: History }>('moves/shadow-rush.json');
    expect(applyOverlay(rush, 'colosseum')).toMatchObject({ power: 90 });
    expect(applyOverlay(rush, 'xd')).toMatchObject({ power: 55 });
    expect((await fixture.read<Obj>('indexes/version-groups/colosseum.json')).moves['shadow-rush']).toEqual({ power: 90 });
    expect((await fixture.read<Obj>('indexes/version-groups/xd.json')).moves?.['shadow-rush']).toBeUndefined();
  });

  test('every granularity key names a history field or a covered presence kind', async () => {
    const records = loadRecordTypes();
    const groups = await fixture.read<Obj>('version-groups.json');
    const wrong = Object.entries(groups).flatMap(([vg, group]) => Object.keys(group.granularity).filter(key => {
      const [kind, field] = key.split('.') as [string, string];
      if (kind === 'presence') return group.presenceCoverage[field] === 'not-in-sources';
      const names = [OVERLAY_SOURCES[kind as keyof typeof OVERLAY_SOURCES].record, ...(kind === 'move' ? [OVERLAY_SOURCES.shadowMove.record] : [])];
      return !names.some(name => resolveFields(records, name).some(f => f.name === field && f.history));
    }).map(key => `${vg} ${key}`));
    expect(wrong).toEqual([]);
    expect(Object.keys(groups.champions.granularity)).toEqual(expect.arrayContaining(['move.pp', 'presence.items']));
    // PokeAPI has no move rows for Legends: Arceus: its PP is PKHeX's, and its duration has no source.
    expect(groups['legends-arceus'].granularity['move.pp']).toBe('version-group');
    expect(groups['legends-arceus'].granularity['move.duration']).toBeUndefined();
    // The presence step loads this mod into a Dex first. Its ability rows hold battle hooks only, so no text is its own.
    expect(groups['ruby-sapphire'].granularity['ability.effect']).toBeUndefined();
  });

  test('a group with nothing sourced for a kind writes no roster for it', async () => {
    const groups = await fixture.read<Obj>('version-groups.json');
    expect(groups.xd.presenceCoverage.formes).toBe('not-in-sources');
    expect(Object.keys(await fixture.read<Obj>('presence/xd.json'))).not.toContain('formes');
  });

  test('type history resolves a chart per group where it differs, and only where the type exists', async () => {
    const types = await fixture.read<Record<string, Obj>>('types.json');
    const groups = await fixture.read<Obj>('version-groups.json');
    const ghost = applyOverlay(types.ghost as { history?: History }, 'red-blue') as Obj;
    expect(Object.keys(ghost.damageTaken)).not.toContain('steel');
    expect(Object.keys(ghost.damageTaken)).not.toContain('fairy');
    expect(Object.keys(types.steel!.history)).not.toContain('red-blue');
    expect(Object.keys(types.steel!.history)).toContain('gold-silver');
    for (const [id, type] of Object.entries(types)) {
      for (const vg of Object.keys(type.history ?? {})) expect(groups[vg], `${id} ${vg}`).toBeDefined();
    }
  });

  test('the history checks find nothing in the written files, directly and through validate()', async () => {
    expect(checkHistory(await written())).toEqual([]);
    expect(gate(await written())).toEqual([]);
  });

  test('each history check fails on a broken copy of the written files, through the real gate', async () => {
    const strayMarker = await written();
    const types = structuredClone(strayMarker.get('types')) as Record<string, Obj>;
    types.fire!.name = { missing: 'no-source', note: 'No source supplies this value.' };
    expect(gate(strayMarker.set('types', types))).toContain('history:markers');

    const strayGroup = await written();
    const grouped = structuredClone(strayGroup.get('types')) as Record<string, Obj>;
    grouped.fire!.history = { 'not-a-group': { damageTaken: grouped.fire!.damageTaken } };
    expect(gate(strayGroup.set('types', grouped))).toContain('history:keys');

    const sameAsSnapshot = await written();
    const same = structuredClone(sameAsSnapshot.get('types')) as Record<string, Obj>;
    same.fire!.history = { 'scarlet-violet': { damageTaken: same.fire!.damageTaken } };
    expect(gate(sameAsSnapshot.set('types', same))).toContain('history:canonical');

    const unsorted = await written();
    const presence = structuredClone(unsorted.get('presence')) as Record<string, Obj>;
    const roster = Object.values(presence['red-blue']!).find(r => Array.isArray(r.present) && r.present.length > 1)!;
    roster.present = [...roster.present].sort().reverse();
    expect(gate(unsorted.set('presence', presence))).toContain('history:order');
  }, 60_000);

  test('the build report lists the markers and their bytes, and they match the written files', async () => {
    const missing = fixture.result.report.missing!;
    // The trimmed fixture holds no marker today, so this pins the report against the written files at zero. The report also reads
    // outputs that are not written to files, so the written files' share is a floor. Counts, bytes and order for a build that holds
    // markers are pinned in missingValues.test.ts.
    const held = markersUnder([...(await written()).values()]);
    const heldBytes = held.reduce<number>((sum, m) => sum + Buffer.byteLength(JSON.stringify(m)), 0);
    expect(missing.total).toBeGreaterThanOrEqual(held.length);
    expect(missing.bytes).toBeGreaterThanOrEqual(heldBytes);
    expect(missing.byCode['no-source'] + missing.byCode['did-not-exist'] + missing.byCode['none-in-this-game']).toBe(missing.total);
    expect(renderMarkdown(fixture.result.report)).toContain(`## Missing values (${missing.total})`);
  });

  test('the build report counts the overlays the gate checked and sizes the files that carry them', async () => {
    const history = fixture.result.report.history!;
    // Overlay counts per kind are the `history.<kind>` counts the shrink check reads.
    for (const { kind, overlays } of history.overlaysByKind) expect(fixture.result.report.countDeltas.find(d => d.entity === `history.${kind}`)?.after).toBe(overlays);
    expect(history.largest.length).toBeGreaterThan(0);
    expect(history.largest.length).toBeLessThanOrEqual(10);
    expect(history.largest.map(f => f.bytes)).toEqual([...history.largest.map(f => f.bytes)].sort((a, b) => b - a));
    for (const f of history.largest) {
      const text = await readFile(join(fixture.out, f.path), 'utf-8');
      expect(Buffer.byteLength(text), f.path).toBe(f.bytes);
      expect(text, f.path).toContain('"history":');
    }
    expect(renderMarkdown(fixture.result.report)).toContain('## History and presence');
  });

  test('Solaceon Ruins gives 28 place rows in each game, each with a spot and a rate', async () => {
    const dir = 'indexes/forme-wild-places';
    const files = (await readdir(join(fixture.out, dir))).filter(f => f.endsWith('.json') && f !== 'index.json');
    const rows = (await Promise.all(files.map(f => fixture.read<Obj[]>(`${dir}/${f}`)))).flat().filter(r => r.location === 'solaceon-ruins');
    for (const game of ['brilliant-diamond', 'shining-pearl']) {
      const held = rows.filter(r => r.version === game);
      expect(held).toHaveLength(28);
      expect(held.every(r => typeof r.spot === 'string' && typeof r.rate === 'number')).toBe(true);
    }
  });
});
