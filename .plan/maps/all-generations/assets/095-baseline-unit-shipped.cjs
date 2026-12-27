const fs = require('fs'), path = require('path'), util = require('util');
const D = process.argv[2]; // the build output directory
const vgs = require(D + '/version-groups.json'); const gen = {}; for (const g of Object.values(vgs)) gen[g.id] = g.generation;
const pres = {}; for (const f of fs.readdirSync(D + '/presence')) pres[f.replace('.json','')] = require(D + '/presence/' + f);
const isMissing = v => v && typeof v === 'object' && !Array.isArray(v) && ('missing' in v || v.kind === 'missing' || Object.keys(v).some(k => k === 'reason') && Object.keys(v).length <= 4);
const rec = []; // {kind, out, row}
const walk = (dir, fn) => { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); fs.statSync(p).isDirectory() ? walk(p, fn) : f.endsWith('.json') && fn(p, JSON.parse(fs.readFileSync(p))); } };
walk(D + '/species', (p, j) => { if (j.species && j.species.history) rec.push({ kind: 'species', out: null, row: j.species }); for (const f of j.formes || []) if (f && f.history) rec.push({ kind: 'forme', out: 'formes', row: f }); });
for (const [d, kind, out] of [['moves','move','moves'],['abilities','ability','abilities'],['items','item','items']]) walk(D + '/' + d, (p, j) => { const r = j.id ? j : Object.values(j).find(x => x && x.history); if (r && r.history) rec.push({ kind, out, row: r }); });
const eq = util.isDeepStrictEqual;
const absent = (out, id, g) => { if (!out) return false; const r = pres[g] && pres[g][out]; if (!r) return false; const l = s => Array.isArray(r[s]) && r[s].includes(id); return !l('present') && !l('unknown'); };
const stats = {};
for (const { kind, out, row } of rec) {
  const { history, ...snap } = row;
  for (const key of new Set(Object.values(history).flatMap(o => o && typeof o === 'object' ? Object.keys(o) : []))) {
    const f = `${kind}.${key}`; const s = stats[f] ||= { cellsGroup: 0, pairsGen: 0, records: new Set(), markers: 0, g18cells: 0 };
    const gensHit = new Set();
    for (const [g, o] of Object.entries(history)) {
      if (!(o && key in o)) continue;
      if (gen[g] > 8) continue;
      if (absent(out, row.id, g)) continue;
      const v = o[key];
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).includes('missing')) { s.markers++; continue; }
      if (eq(v, snap[key])) continue;
      s.cellsGroup++; gensHit.add(gen[g]); s.records.add(row.id);
    }
    s.pairsGen += gensHit.size;
  }
}
const out = Object.entries(stats).map(([f, s]) => [f, s.pairsGen, s.cellsGroup, s.records.size, s.markers]);
out.sort((a,b)=>a[0]<b[0]?-1:1);
console.log('field | recordGenPairs(Gen1-8) | recordGroupCells | records | markerCells');
for (const r of out) console.log(r.join(' | '));
