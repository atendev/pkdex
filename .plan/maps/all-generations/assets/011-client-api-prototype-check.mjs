// PROTOTYPE check. Runs the model inside 011-client-api-prototype.html and asserts each case.
// Usage: node .plan/maps/all-generations/assets/011-client-api-prototype-check.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('./011-client-api-prototype.html', import.meta.url), 'utf8');
const model = html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
const { createDex, SAMPLE, CASES } = new Function(`${model}\nreturn { createDex, SAMPLE, CASES };`)();
const dex = createDex(SAMPLE);
const rb = dex.at('red-blue'), gs = dex.at('gold-silver'), colo = dex.at('colosseum'), dp = dex.at('diamond-pearl');
const bdsp = dex.at('brilliant-diamond-shining-pearl'), sv = dex.at('scarlet-violet');
const code = fn => { try { fn(); } catch (e) { return e.code; } return 'no error'; };
let n = 0;
const check = (name, fn) => { fn(); n++; console.log(`ok ${n} ${name}`); };

check('snapshot dex rejects an unknown option', () => assert.equal(code(() => dex.formes.get('pikachu', { versionGroup: 'red-blue' })), 'bad-argument'));
check('snapshot dex keeps answering for scarlet-violet', () => assert.deepEqual(dex.formes.get('clefairy').types, ['fairy']));
check('old value applied', () => assert.deepEqual(rb.formes.get('clefairy').types, ['normal']));
check('mechanic null', () => assert.equal(rb.formes.get('clefairy').abilities, null));
check('unsourced field left out and named', () => {
  const p = gs.formes.get('pikachu');
  assert.ok(!('effortYield' in p));
  assert.deepEqual(p.unsourced, ['effortYield', 'heldItems']);
});
check('history removed from a view record', () => assert.ok(!('history' in rb.formes.get('pikachu'))));
check('groups do not chain', () => assert.equal(gs.moves.get('bite').type, 'dark'));
check('future record has no values', () => assert.deepEqual(rb.formes.get('raichu-alola'), { id: 'raichu-alola', name: 'Raichu-Alola', presence: 'future' }));
check('future wins over coverage unknown', () => assert.equal(colo.formes.get('leafeon').presence, 'future'));
check('coverage unknown keeps values', () => {
  const p = colo.formes.get('pikachu');
  assert.equal(p.presence, 'unknown');
  assert.equal(p.baseStats.def, 30);
});
check('unknown ID is undefined', () => assert.equal(rb.formes.get('missingno'), undefined));
check('list filters on old values', () => assert.deepEqual(rb.formes.list({ types: 'normal' }).map(r => r.id), ['clefairy', 'eevee']));
check('list drops a snapshot-only value', () => assert.deepEqual(dp.formes.list({ types: 'fairy' }), []));
check('list excludes absent and future', () => assert.ok(!rb.formes.list().some(r => r.id === 'raichu-alola' || r.id === 'leafeon')));
check('list rejects availability in a view', () => assert.equal(code(() => rb.formes.list({ availability: 'standard' })), 'bad-argument'));
check('list filters on presence', () => assert.deepEqual(colo.moves.list({ presence: 'present' }).map(r => r.id), ['shadow-rush']));
check('shadow move unsourced', () => {
  const m = colo.moves.get('shadow-rush');
  assert.equal(m.type, 'shadow');
  assert.ok(!('pp' in m));
  assert.ok(m.unsourced.includes('pp'));
});
check('shadow move absent outside colosseum', () => assert.equal(sv.moves.get('shadow-rush').presence, 'absent'));
check('shadow type present only with shadow moves', () => {
  assert.ok(colo.types.list().some(t => t.id === 'shadow'));
  assert.ok(!sv.types.list().some(t => t.id === 'shadow'));
});
check('keyed unsourced path', () => {
  const normal = colo.types.get('normal');
  assert.ok(normal.unsourced.includes('damageTaken.shadow'));
  assert.ok(!('shadow' in normal.damageTaken));
});
check('evolvesInto leaves out absent edges', () => assert.deepEqual(rb.evolution.evolvesInto('eevee').map(e => e.to.forme), ['vaporeon']));
check('recorded flag per group', () => assert.equal(dp.evolution.evolvesInto('eevee')[0].methods[0].recorded, false));
check('chain keeps absent edges with status', () => assert.deepEqual(bdsp.evolution.chain('eevee').evolutions.map(e => e.status), ['present', 'absent']));
check('held items per game', () => {
  assert.deepEqual(dex.at({ game: 'diamond' }).formes.get('elekid').heldItems, [{ item: 'electirizer', game: 'diamond', rarity: 50 }]);
  assert.equal(dp.formes.get('elekid').heldItems.length, 2);
});
check('held items null where the mechanic is absent', () => assert.equal(rb.formes.get('pikachu').heldItems, null));
check('item holders per game', () => assert.deepEqual(dex.at({ game: 'pearl' }).items.heldBy('electirizer'), [{ forme: 'elekid', game: 'pearl', rarity: 5 }]));
check('game ID passed as group is rejected with a hint', () => assert.equal(code(() => dex.at('diamond')), 'bad-argument'));
check('a view rejects a group override', () => assert.equal(code(() => rb.learnsets.get('pikachu', { versionGroup: 'gold-silver' })), 'bad-argument'));
check('every demo case runs', () => { for (const c of CASES) { try { c.run(dex); } catch (e) { assert.equal(e.code, 'bad-argument', c.title); } } });
console.log(`${n} checks passed`);
