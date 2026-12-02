export type Bump = 'patch' | 'minor' | 'major';
export const BUMP_ORDER: readonly Bump[] = ['patch', 'minor', 'major'];

export interface Semver { major: number; minor: number; patch: number }

const PLAIN = /^(\d+)\.(\d+)\.(\d+)$/;

/** Parses `x.y.z`. A prerelease or build suffix throws, because releases never carry one. */
export function parseSemver(version: string): Semver {
  const m = PLAIN.exec(version.replace(/^v/, ''));
  if (!m) throw new Error(`"${version}" is not a plain x.y.z version`);
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

export const isPlainSemver = (version: string): boolean => PLAIN.test(version.replace(/^v/, ''));

export function compareSemver(a: string, b: string): number {
  const x = parseSemver(a);
  const y = parseSemver(b);
  return x.major - y.major || x.minor - y.minor || x.patch - y.patch;
}

export function bumpVersion(version: string, bump: Bump): string {
  const v = parseSemver(version);
  if (bump === 'major') return `${v.major + 1}.0.0`;
  if (bump === 'minor') return `${v.major}.${v.minor + 1}.0`;
  return `${v.major}.${v.minor}.${v.patch + 1}`;
}

export interface TagInfo { tag: string; hasManifest: boolean }

/** The highest semver `v*` tag whose commit holds a build manifest. Lightweight pre-rebuild tags and prereleases never qualify. */
export function pickBaseline(tags: readonly TagInfo[]): string | null {
  const eligible = tags.filter(t => t.tag.startsWith('v') && isPlainSemver(t.tag) && t.hasManifest);
  if (eligible.length === 0) return null;
  return eligible.map(t => t.tag).sort((a, b) => compareSemver(b, a))[0]!;
}
