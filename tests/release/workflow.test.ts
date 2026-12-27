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

describe('release.yml draft releases', () => {
  const { on, jobs } = Bun.YAML.parse(workflow) as {
    on: { release: { types: string[] } };
    jobs: Record<string, { if?: string; steps?: { run?: string }[] }>;
  };
  const runs = (job: string) => jobs[job]!.steps!.map(s => s.run ?? '').join('\n');

  test('a run leaves a draft that carries the tarball, and does not touch npm', () => {
    expect(step('Create the draft GitHub Release')).toContain('--draft');
    expect(step('Create the draft GitHub Release')).toContain('release-out/pkdex-$VERSION.tgz');
    expect(runs('publish')).not.toContain('npm publish');
  });

  test('clicking Publish sends the attached tarball to npm without building again', () => {
    expect(on.release.types).toEqual(['published']);
    expect(jobs.npm!.if).toBe("github.event_name == 'release'");
    expect(runs('npm')).toContain('gh release download');
    expect(runs('npm')).toContain('npm publish');
    expect(jobs.gates!.if).toBe("github.event_name != 'release'");
  });
});
