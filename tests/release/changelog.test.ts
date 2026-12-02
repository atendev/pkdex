import { describe, expect, test } from 'bun:test';
import { breakingDeclared, renderDataPart, rollChangelog, unreleasedBody, versionSection } from '../../scripts/release/changelog';

const base = `# Changelog

Intro.

## Unreleased

### Breaking (API)

- A thing changed.

### Added

- More.

## 0.1.0 - 2026-01-01

- Old.
`;

describe('changelog', () => {
  test('reads the Unreleased body and breaking headings', () => {
    expect(unreleasedBody(base)).toContain('A thing changed.');
    expect(unreleasedBody(base)).not.toContain('Old.');
    expect(breakingDeclared(base)).toEqual({ schema: false, api: true });
  });
  test('an empty breaking heading does not count', () => {
    expect(breakingDeclared('## Unreleased\n\n### Breaking (schema)\n\n### Added\n\n- x\n')).toEqual({ schema: false, api: false });
  });
  test('a missing Unreleased section declares nothing', () => {
    expect(breakingDeclared('# Changelog\n\n## 0.1.0\n')).toEqual({ schema: false, api: false });
  });
  const data = renderDataPart({
    sources: [{ name: '@pkmn/dex', from: '0.10.10', to: '0.10.11' }, { name: 'sprites', from: 'abc', to: 'abc' }],
    counts: { species: 1025, moves: 0 },
    idsAdded: { species: 2 }, idsRemoved: {}, renamed: [{ type: 'items', from: 'old', to: 'new' }], changedFiles: { moves: 3 },
  });
  test('data part lists changes and skips zero rows', () => {
    expect(data).toContain('- @pkmn/dex: 0.10.10 → 0.10.11');
    expect(data).not.toContain('sprites: abc');
    expect(data).toContain('- species: 1025');
    expect(data).not.toContain('moves: 0');
    expect(data).toContain('- items: old → new');
  });
  test('roll moves Unreleased under the version and leaves an empty one on top', () => {
    const out = rollChangelog(base, '0.2.0', '2026-12-02', data);
    expect(out).toMatch(/## Unreleased\n\n## 0\.2\.0 - 2026-12-02\n\n### Breaking \(API\)/);
    expect(out.indexOf('### Data')).toBeLessThan(out.indexOf('## 0.1.0'));
    expect(breakingDeclared(out)).toEqual({ schema: false, api: false });
    expect(versionSection(out, '0.2.0')).toContain('A thing changed.');
    expect(versionSection(out, '0.2.0')).toContain('### Data');
    expect(versionSection(out, '0.1.0')).toBe('- Old.');
  });
  test('an empty Unreleased still gets a Data part', () => {
    const out = rollChangelog('# C\n\n## Unreleased\n\n## 0.1.0\n\n- x\n', '0.1.1', '2026-12-02', data);
    expect(versionSection(out, '0.1.1')?.startsWith('### Data')).toBe(true);
  });
});
