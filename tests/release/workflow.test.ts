import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const workflow = readFileSync('.github/workflows/release.yml', 'utf8');
const step = (name: string) => workflow.split(/\n(?= {6}- )/).find(s => s.startsWith(`      - name: ${name}\n`)) ?? '';

describe('release.yml from a private repository', () => {
  test('npm publish leaves provenance to trusted publishing', () => {
    expect(step('Publish to npm')).toContain('npm publish');
    expect(step('Publish to npm')).not.toContain('--provenance');
  });

  test('the data zip is attested only when the repository is public', () => {
    expect(step('Attest the data zip')).toContain("steps.repo.outputs.visibility == 'public'");
  });
});
