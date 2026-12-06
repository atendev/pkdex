import { describe, expect, test } from 'bun:test';
import { CliError, parseArgs } from '../../scripts/pipeline/cli';

describe('parseArgs', () => {
  test('--allow-shrink is local only', () => {
    expect(parseArgs(['--allow-shrink'], {}).allowShrink).toBe(true);
    expect(() => parseArgs(['--allow-shrink'], { CI: 'true' })).toThrow(CliError);
  });

  test('defaults', () => {
    expect(parseArgs([])).toEqual({ refresh: false, refreshSources: [], offline: false, allowShrink: false, help: false });
  });

  test('--refresh with and without a source', () => {
    expect(parseArgs(['--refresh']).refreshSources).toEqual([]);
    const opts = parseArgs(['--refresh', 'pokeapi', '--out', 'x']);
    expect(opts.refresh).toBe(true);
    expect(opts.refreshSources).toEqual(['pokeapi']);
    expect(opts.out).toBe('x');
  });

  test('rejects an unknown refresh source', () => {
    expect(() => parseArgs(['--refresh', 'nope'])).toThrow(CliError);
  });

  test('--only, --out, --manifests and --cache take values', () => {
    const opts = parseArgs(['--only', 'moves', '--out', 'o', '--manifests', 'm', '--cache', 'c']);
    expect([opts.only, opts.out, opts.manifests, opts.cache]).toEqual(['moves', 'o', 'm', 'c']);
    expect(() => parseArgs(['--only'])).toThrow('needs a value');
    expect(() => parseArgs(['--out', '--offline'])).toThrow('needs a value');
  });

  test('--refresh and --offline conflict', () => {
    expect(() => parseArgs(['--refresh', '--offline'])).toThrow('cannot be combined');
  });

  test('--phase is removed and unknown flags fail', () => {
    expect(() => parseArgs(['--phase', '1'])).toThrow('--phase was removed');
    expect(() => parseArgs(['--bogus'])).toThrow('Unknown argument');
  });

  test('--help', () => {
    expect(parseArgs(['-h']).help).toBe(true);
  });
});
