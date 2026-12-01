const q = `{ pokemonspecies(order_by:{id:asc}) { id name is_legendary is_mythical is_baby
  pokemonspeciesnames(where:{language_id:{_eq:9}}) { genus } } }`;
const r = await fetch('https://graphql.pokeapi.co/v1beta2', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q }) });
const j = await r.json();
const rows = j.data.pokemonspecies;
const fs = await import('node:fs');
fs.writeFileSync(process.argv[2], JSON.stringify(rows.map(x => ({ id: x.id, name: x.name, L: x.is_legendary, M: x.is_mythical, B: x.is_baby, genus: x.pokemonspeciesnames[0]?.genus }))));
console.log('species', rows.length);
for (const k of ['is_legendary', 'is_mythical', 'is_baby']) { const s = rows.filter(x => x[k]); console.log(k, s.length, s.map(x => x.name).join(' ')); }
const par = rows.filter(x => /Paradox/.test(x.pokemonspeciesnames[0]?.genus ?? ''));
console.log('genus Paradox', par.length, par.map(x => x.name).join(' '));
