// Proves each changed record value is the upstream @pkmn change.
// Usage: node 015-upstream-check.mjs <before-data> <after-data> <old @pkmn/dex index.mjs> <new @pkmn/dex index.mjs>
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [before, after, oldDex, newDex] = process.argv.slice(2).map(p => resolve(p));
const dexes = [await import(oldDex), await import(newDex)].map(m => m.Dex.forGen(9));
const read = (root, f) => JSON.parse(readFileSync(`${root}/${f}`, 'utf8'));
const weather = t => t.replaceAll('×', 'x').replaceAll('*', 'x').replace(/\s*x\s*/g, 'x')
  .replaceAll('Sunny Day', 'Sun').replaceAll('Rain Dance', 'Rain').replaceAll('Desolate Land', 'Intense Sun')
  .replaceAll('Primordial Sea', 'Heavy Rain').replaceAll('Delta Stream', 'Strong Winds')
  .replace(/\b(Sandstorm|Snowscape)\b/g, m => (m === 'Snowscape' ? 'Snow' : m));
const times = t => t.replace(/\s*[×*]\s*/g, 'x').replace(/\s*x\s*/g, 'x');
const count = {}, reworded = new Set(), unexplained = [];
const tally = k => { count[k] = (count[k] ?? 0) + 1; };
for (const kind of ['abilities', 'items', 'moves']) {
  for (const f of readdirSync(`${after}/${kind}`).filter(n => n !== 'index.json' && readdirSync(`${before}/${kind}`).includes(n))) {
    const [a, b] = [read(before, `${kind}/${f}`), read(after, `${kind}/${f}`)];
    for (const k of ['effect', 'shortEffect']) {
      if (a[k] === b[k]) continue;
      const id = b.sourceIds.showdown;
      const [o, n] = dexes.map(d => d[kind].get(id ?? b.name));
      const field = k === 'effect' ? ['desc', 'shortDesc'] : ['shortDesc'];
      const from = (e, v) => v === undefined ? !e.exists || !field.some(x => e[x]) : field.some(x => e[x] === v);
      if (!id || !from(n, b[k]) || !from(o, a[k])) { unexplained.push(`${kind}/${f} ${k}`); continue; }
      if (a[k] === undefined) tally('new text');
      else if (times(a[k]) === times(b[k])) tally('multiply sign');
      else if (weather(a[k]) === weather(b[k])) tally('weather name');
      else { tally('reworded'); reworded.add(`${kind}/${f.slice(0, -5)}`); }
    }
  }
}
console.log(count);
console.log('reworded records', reworded.size, [...reworded].join(' '));
console.log('unexplained', unexplained.length, unexplained.join(', '));
