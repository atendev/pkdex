const R = process.argv[2] ? process.argv[2] + '/' : require('path').resolve(__dirname, '../../../../node_modules/@pkmn/') + '/';
const { Dex } = require(R+'dex'); const { Generations } = require(R+'data');
const G = new Generations(Dex); const d9 = Dex.forGen(9);
const SP = {eggGroups: s=>s.eggGroups.join('|'), types: s=>s.types.join('|'), baseStats: s=>JSON.stringify(s.baseStats), abilities: s=>JSON.stringify(s.abilities)};
const MV = {power: m=>m.basePower, flags: m=>JSON.stringify(Object.keys(m.flags).sort()), pp: m=>m.pp, accuracy: m=>m.accuracy, type: m=>m.type, category: m=>m.category, target: m=>m.target, priority: m=>m.priority};
function run(name, kindKey, F, get9) {
  for (const [k,f] of Object.entries(F)) { let pairs=0; const dist=new Set(); for (let n=1;n<=8;n++) for (const r of G.get(n)[kindKey]) { const b=get9(r.id); if(!b) continue; if (f(r)!==f(b)) {pairs++; dist.add(r.id);} } console.log(name,k,'pairs',pairs,'distinct',dist.size); }
}
run('species','species',SP,id=>d9.species.get(id));
run('moves','moves',MV,id=>d9.moves.get(id));
const IT={naturalGift:i=>JSON.stringify(i.naturalGift||null), fling:i=>JSON.stringify(i.fling||null)};
run('items','items',IT,id=>d9.items.get(id));
