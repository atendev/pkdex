/** The Keep a Changelog sections the release step reads and rewrites. */

const HEADING = /^## (.+)$/;

interface Section { title: string; start: number; end: number }

function sections(lines: readonly string[]): Section[] {
  const found: Section[] = [];
  lines.forEach((line, i) => {
    const m = HEADING.exec(line);
    if (m) found.push({ title: m[1]!.trim(), start: i, end: lines.length });
  });
  found.forEach((s, i) => { if (found[i + 1]) s.end = found[i + 1]!.start; });
  return found;
}

/** The body of `## Unreleased` (without its heading), or `''` when the section is missing. */
export function unreleasedBody(text: string): string {
  const lines = text.split('\n');
  const s = sections(lines).find(x => x.title === 'Unreleased');
  return s ? lines.slice(s.start + 1, s.end).join('\n').trim() : '';
}

/** The body of one `### ` part inside a section body, or null when the heading is absent or its body is empty. */
function part(body: string, title: string): string | null {
  const lines = body.split('\n');
  const start = lines.findIndex(l => l.trim() === `### ${title}`);
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && l.startsWith('### '));
  if (end < 0) end = lines.length;
  const content = lines.slice(start + 1, end).join('\n').trim();
  return content === '' ? null : content;
}

export interface BreakingDeclared { schema: boolean; api: boolean }

export function breakingDeclared(text: string): BreakingDeclared {
  const body = unreleasedBody(text);
  return { schema: part(body, 'Breaking (schema)') !== null, api: part(body, 'Breaking (API)') !== null };
}

export interface DataPart {
  sources: { name: string; from: string | null; to: string | null }[];
  counts: Record<string, number>;
  idsAdded: Record<string, number>;
  idsRemoved: Record<string, number>;
  renamed: { type: string; from: string; to: string }[];
  changedFiles: Record<string, number>;
}

const sortedEntries = <T>(r: Record<string, T>) => Object.entries(r).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

/** The generated `### Data` part: source versions old to new, counts, IDs added and removed, covered renames and changed files. */
export function renderDataPart(d: DataPart): string {
  const out = ['### Data', ''];
  const changed = d.sources.filter(s => s.from !== s.to);
  out.push(changed.length ? '**Sources**' : '**Sources:** unchanged', '');
  for (const s of changed) out.push(`- ${s.name}: ${s.from ?? 'none'} → ${s.to ?? 'none'}`);
  if (changed.length) out.push('');
  const table = (title: string, r: Record<string, number>) => {
    const rows = sortedEntries(r).filter(([, n]) => n !== 0);
    if (rows.length === 0) return;
    out.push(`**${title}**`, '', ...rows.map(([k, n]) => `- ${k}: ${n}`), '');
  };
  table('Record counts', d.counts);
  table('IDs added', d.idsAdded);
  table('IDs removed', d.idsRemoved);
  if (d.renamed.length) out.push('**Renamed IDs**', '', ...d.renamed.map(r => `- ${r.type}: ${r.from} → ${r.to}`), '');
  table('Changed files', d.changedFiles);
  return `${out.join('\n').trimEnd()}\n`;
}

/** Moves `## Unreleased` under `## <version> - <date>`, appends the data part and leaves an empty `## Unreleased` on top. */
export function rollChangelog(text: string, version: string, date: string, dataPart: string): string {
  const lines = text.split('\n');
  const secs = sections(lines);
  const unreleased = secs.find(s => s.title === 'Unreleased');
  const head = unreleased ? lines.slice(0, unreleased.start) : lines.slice(0, secs[0]?.start ?? lines.length);
  const body = unreleased ? lines.slice(unreleased.start + 1, unreleased.end).join('\n').trim() : '';
  const rest = lines.slice(unreleased ? unreleased.end : (secs[0]?.start ?? lines.length)).join('\n').trimEnd();
  const section = [`## ${version} - ${date}`, '', body, body ? '' : null, dataPart.trimEnd()].filter(x => x !== null).join('\n');
  return `${head.join('\n').trimEnd()}\n\n## Unreleased\n\n${section}\n${rest ? `\n${rest}\n` : ''}`;
}

/** One version's section without its heading, for the GitHub Release body. */
export function versionSection(text: string, version: string): string | null {
  const lines = text.split('\n');
  const s = sections(lines).find(x => x.title === version || x.title.startsWith(`${version} `));
  return s ? lines.slice(s.start + 1, s.end).join('\n').trim() : null;
}
