import { describe, expect, test } from 'bun:test';
import { bumpVersion, compareSemver, parseSemver, pickBaseline } from '../../scripts/release/semver';

describe('semver', () => {
  test('bumps reset lower parts', () => {
    expect(bumpVersion('0.1.11', 'patch')).toBe('0.1.12');
    expect(bumpVersion('0.1.11', 'minor')).toBe('0.2.0');
    expect(bumpVersion('0.9.3', 'major')).toBe('1.0.0');
  });
  test('rejects prerelease versions', () => {
    expect(() => parseSemver('0.2.0-bootstrap.0')).toThrow();
  });
  test('compares numerically, not as strings', () => {
    expect(compareSemver('0.10.0', '0.9.0')).toBeGreaterThan(0);
  });
  test('baseline is the highest plain tag with a manifest', () => {
    const tags = [
      { tag: 'v0.1.0', hasManifest: false },
      { tag: 'v0.2.0', hasManifest: true },
      { tag: 'v0.10.0', hasManifest: true },
      { tag: 'v0.11.0', hasManifest: false },
      { tag: 'v0.12.0-bootstrap.0', hasManifest: true },
      { tag: 'latest', hasManifest: true },
    ];
    expect(pickBaseline(tags)).toBe('v0.10.0');
    expect(pickBaseline([{ tag: 'v0.1.0', hasManifest: false }])).toBeNull();
    expect(pickBaseline([])).toBeNull();
  });
});
