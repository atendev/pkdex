// Counts the PokeAPI `itemprice` rows the Appendix A item price baseline refers to (291 rows, 24 items).
// Usage: node 095-baseline-item-price.cjs <source cache pokeapi dir>   (reads itemPrices-page-*.json)
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('usage: node 095-baseline-item-price.cjs <.cache/sources/pokeapi>'); process.exit(1); }
const rows = [];
for (const f of fs.readdirSync(dir).filter(n => n.startsWith('itemPrices-page-')).sort()) {
  const entry = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  rows.push(...JSON.parse(entry.body).data.rows);
}
const items = new Set(rows.map(r => r.item.name));
const pairs = new Set(rows.map(r => `${r.item.name}|${r.versiongroup.name}`));
console.log(`itemprice rows ${rows.length} items ${items.size} distinct (item, version group) pairs ${pairs.size}`);
