import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PACKAGE_VERSION, SCHEMA_VERSION as CLIENT_SCHEMA_VERSION } from '../../src/generated/version';
import { SCHEMA_VERSION } from '../../scripts/pipeline/build';
import { decideBump } from '../../scripts/release/bump';
import { breakingDeclared, unreleasedBody, versionSection } from '../../scripts/release/changelog';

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

test('the version lives only where the release workflow writes it, and the two copies agree', () => {
  expect((JSON.parse(read('package.json')) as { version: string }).version).toBe(PACKAGE_VERSION);
});

const changelog = read('CHANGELOG.md');

// These guard the 0.2.0 notes until the release moves them out of Unreleased, which it does before it runs the tests.
describe.skipIf(versionSection(changelog, '0.2.0') !== null)('the unreleased 0.2.0 notes', () => {
  const body = unreleasedBody(changelog);

  test('the first release is a hand-run minor bump, as maintaining.md says, and declares both breaking headings', () => {
    expect(breakingDeclared(changelog)).toEqual({ schema: true, api: true });
    expect(read('docs/maintaining.md')).toContain('run `release.yml` with `bump=minor`');
  });
  test('Breaking (API) names the ShadowMove widening and the two new coverage values', () => {
    const api = body.slice(body.indexOf('### Breaking (API)'), body.indexOf('### Breaking (schema)'));
    expect(api).toContain('ShadowMove');
    expect(api).toContain('`flags` is `string[] | Missing`');
    expect(api).toContain('species-and-levels-shared');
  });
  test('the held item coverage counts the changelog states are the table\'s', () => {
    const games = (JSON.parse(read('tables/held-item-coverage.json')) as { games: { status: string }[] }).games;
    const count = (status: string) => games.filter(g => g.status === status).length;
    expect(body).toContain(`\`present\` in ${count('present')} games`);
    expect(body).toContain(`\`not-in-sources\` in ${count('not-in-sources')}`);
  });
});
