const roots = ['bulbasaur','charmander','squirtle','chikorita','cyndaquil','totodile','treecko','torchic','mudkip','turtwig','chimchar','piplup','snivy','tepig','oshawott','chespin','fennekin','froakie','rowlet','litten','popplio','grookey','scorbunny','sobble','sprigatito','fuecoco','quaxly'];
const q = `query($n:[String!]){ pokemonspecies(where:{name:{_in:$n}}){ name evolutionchain{ pokemonspecies{ name } } } }`;
const r = await fetch('https://graphql.pokeapi.co/v1beta2', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q, variables: { n: roots } }) });
const rows = (await r.json()).data.pokemonspecies;
const members = new Set(rows.flatMap(x => x.evolutionchain.pokemonspecies.map(s => s.name)));
console.log('roots found', rows.length, 'of', roots.length, '| chain members', members.size);
console.log([...members].sort().join(' '));
