import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { SCHEMA_VERSION as CLIENT_SCHEMA_VERSION } from '../../src/generated/version';
import { SCHEMA_VERSION } from '../../scripts/pipeline/build';
import { decideBump } from '../../scripts/release/bump';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe('schemaVersion 2', () => {
  test('the build, the generated client and the fingerprint agree on 2', () => {
    expect(SCHEMA_VERSION).toBe(2);
    expect(CLIENT_SCHEMA_VERSION).toBe(SCHEMA_VERSION);
    expect((JSON.parse(read('manifests/schema-fingerprint.json')) as { schemaVersion: number }).schemaVersion).toBe(SCHEMA_VERSION);
  });
  test('the API report pins the same constant', () => {
    expect(read('api/pkdex.d.ts')).toContain(`export declare const SCHEMA_VERSION = ${SCHEMA_VERSION};`);
  });
  test('the changelog names the schemaVersion move under a Breaking (schema) heading', () => {
    const changelog = read('CHANGELOG.md');
    const move = changelog.indexOf('`schemaVersion` in `meta.json` moves from 1 to 2');
    expect(move).toBeGreaterThan(-1);
    expect(changelog.lastIndexOf('### Breaking (schema)', move)).toBeGreaterThan(-1);
  });
  test('with schemaVersion changed and Breaking (schema) declared, the release rule passes and takes the next 0.x minor', () => {
    const d = decideBump({
      current: '0.1.11', input: 'auto', scheduled: true,
      signals: {
        schemaVersionChanged: true, fingerprintBreaking: [], fingerprintAdditive: [], removedPaths: [], idRemovals: [], renamesEntriesRemoved: [],
        apiRemoved: [], apiAdded: [], changelogBreakingSchema: true, changelogBreakingApi: false,
      },
    });
    expect(d.errors).toEqual([]);
    expect(d.version).toBe('0.2.0');
  });
});
