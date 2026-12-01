import { Dex } from '@pkmn/dex';
const all = Dex.forGen(9).moves.all().filter(x=>x.exists && x.isNonstandard!=='CAP');
const st = all.filter(x=>x.category==='Status' && !x.isZ && !x.isMax);
console.log("status base", st.length, JSON.stringify(st[0].maxMove), st.filter(x=>x.maxMove&&x.maxMove.basePower).length);
const dmg = all.filter(x=>x.category!=='Status' && !x.isZ && !x.isMax);
console.log('damaging base', dmg.length, 'withPower', dmg.filter(x=>x.maxMove&&x.maxMove.basePower).length);
console.log(dmg.filter(x=>!(x.maxMove&&x.maxMove.basePower)).map(x=>x.id+":"+x.isNonstandard+":"+JSON.stringify(x.maxMove)).join(" "));
const special = all.filter(x=>x.isZ || x.isMax);
console.log('allWithPower', all.filter(x=>x.maxMove&&x.maxMove.basePower).length, 'zMaxGmax', special.length, 'zMaxGmaxWithPower', special.filter(x=>x.maxMove&&x.maxMove.basePower).length);
