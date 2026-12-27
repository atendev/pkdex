import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { RELEASE_ORDER } from '../../../../scripts/history/groups';
import { isMissing } from '../../../../src/missing';
const D = process.argv[2]!;
const vgs = JSON.parse(readFileSync(D + '/version-groups.json', 'utf8')) as Record<string, any>;
const order = RELEASE_ORDER.filter(g => g in vgs);
const gen: Record<string, number> = {}; for (const g of Object.values(vgs)) gen[g.id] = g.generation;
const pres: Record<string, any> = {}; for (const f of readdirSync(D + '/presence')) pres[f.replace('.json', '')] = JSON.parse(readFileSync(D + '/presence/' + f, 'utf8'));
const walk = (dir: string, fn: (j: any) => void) => { for (const f of readdirSync(dir)) { const p = join(dir, f); statSync(p).isDirectory() ? walk(p, fn) : f.endsWith('.json') && fn(JSON.parse(readFileSync(p, 'utf8'))); } };
const recs: { kind: string; out: string | null; row: any }[] = [];
walk(D + '/species', j => { if (j.species?.history) recs.push({ kind: 'species', out: null, row: j.species }); for (const f of j.formes ?? []) if (f?.history) recs.push({ kind: 'forme', out: 'formes', row: f }); });
for (const [d, kind] of [['moves', 'move'], ['abilities', 'ability'], ['items', 'item']] as const) walk(D + '/' + d, j => { const r = j.id ? j : Object.values(j).find((x: any) => x?.history); if ((r as any)?.history) recs.push({ kind, out: d, row: r }); });
const absent = (out: string | null, id: string, g: string) => { if (!out) return false; const r = pres[g]?.[out]; if (!r) return false; const l = (s: string) => Array.isArray(r[s]) && r[s].includes(id); return !l('present') && !l('unknown'); };
const want = new Set(process.argv.slice(3));
const res: Record<string, Record<string, number>> = {};
for (const { kind, out, row } of recs) {
  const { history, ...snap } = row;
  for (const key of new Set(Object.values(history).flatMap((o: any) => o && typeof o === 'object' ? Object.keys(o) : []))) {
    const f = `${kind}.${key}`; if (!want.has(f)) continue;
    const r = res[f] ||= { total: 0, valueToValue: 0, markerInvolved: 0, crossGen: 0 };
    const vals = order.filter(g => !absent(out, row.id, g)).map(g => ({ g, v: history[g] && key in history[g] ? history[g][key] : snap[key] }));
    for (let i = 1; i < vals.length; i++) {
      const a = vals[i - 1]!, b = vals[i]!; if (isDeepStrictEqual(a.v, b.v)) continue;
      r.total++; if (isMissing(a.v) || isMissing(b.v)) r.markerInvolved++; else r.valueToValue++;
      if (gen[a.g] !== gen[b.g]) r.crossGen++;
    }
  }
}
console.log(JSON.stringify(res, null, 1));
