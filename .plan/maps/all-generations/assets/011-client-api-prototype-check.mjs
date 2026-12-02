// PROTOTYPE check. Runs the model inside 011-client-api-prototype.html and asserts each case.
// Usage: node .plan/maps/all-generations/assets/011-client-api-prototype-check.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('./011-client-api-prototype.html', import.meta.url), 'utf8');
const model = html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
const { createDex, SAMPLE, CASES } = new Function(`${model}\nreturn { createDex, SAMPLE, CASES };`)();
const dex = createDex(SAMPLE);
const [rb, gs, colo, dp, bdsp, sv] = await Promise.all(['red-blue', 'gold-silver', 'colosseum', 'diamond-pearl', 'brilliant-diamond-shining-pearl', 'scarlet-violet'].map(g => dex.at(g)));
const code = async fn => { try { await fn(); } catch (e) { return e.code; } return 'no error'; };
let n = 0;
const check = async (name, fn) => { await fn(); n++; console.log(`ok ${n} ${name}`); };

await check('snapshot dex rejects an unknown option', async () => assert.equal(await code(() => dex.formes.get('pikachu', { versionGroup: 'red-blue' })), 'bad-argument'));
await check('snapshot dex keeps answering for scarlet-violet', async () => assert.deepEqual(dex.formes.get('clefairy').types, ['fairy']));
await check('old value applied', async () => assert.deepEqual(rb.formes.get('clefairy').types, ['normal']));
await check('mechanic null', async () => assert.equal(rb.formes.get('clefairy').abilities, null));
await check('unsourced field left out and named', async () => {
  const p = gs.formes.get('pikachu');
  assert.ok(!('effortYield' in p));
  assert.deepEqual(p.unsourced, ['effortYield', 'heldItems']);
});
await check('history removed from a view record', async () => assert.ok(!('history' in rb.formes.get('pikachu'))));
await check('groups do not chain', async () => assert.equal(gs.moves.get('bite').type, 'dark'));
await check('future record has no values', async () => assert.deepEqual(rb.formes.get('raichu-alola'), { id: 'raichu-alola', name: 'Raichu-Alola', presence: 'future' }));
await check('future wins over coverage unknown', async () => assert.equal(colo.formes.get('leafeon').presence, 'future'));
await check('coverage unknown keeps values', async () => {
  const p = colo.formes.get('pikachu');
  assert.equal(p.presence, 'unknown');
  assert.equal(p.baseStats.def, 30);
});
await check('unknown ID is undefined', async () => assert.equal(rb.formes.get('missingno'), undefined));
await check('list filters on old values', async () => assert.deepEqual(rb.formes.list({ types: 'normal' }).map(r => r.id), ['clefairy', 'eevee']));
await check('list drops a snapshot-only value', async () => assert.deepEqual(dp.formes.list({ types: 'fairy' }), []));
await check('list excludes absent and future', async () => assert.ok(!rb.formes.list().some(r => r.id === 'raichu-alola' || r.id === 'leafeon')));
await check('list rejects availability in a view', async () => assert.equal(await code(() => rb.formes.list({ availability: 'standard' })), 'bad-argument'));
await check('list filters on presence', async () => assert.deepEqual(colo.moves.list({ presence: 'present' }).map(r => r.id), ['shadow-rush']));
await check('shadow move unsourced', async () => {
  const m = colo.moves.get('shadow-rush');
  assert.equal(m.type, 'shadow');
  assert.ok(!('pp' in m));
  assert.ok(m.unsourced.includes('pp'));
});
await check('shadow move absent outside colosseum', async () => assert.equal(sv.moves.get('shadow-rush').presence, 'absent'));
await check('shadow type present only with shadow moves', async () => {
  assert.ok(colo.types.list().some(t => t.id === 'shadow'));
  assert.ok(!sv.types.list().some(t => t.id === 'shadow'));
});
await check('keyed unsourced path', async () => {
  const normal = colo.types.get('normal');
  assert.ok(normal.unsourced.includes('damageTaken.shadow'));
  assert.ok(!('shadow' in normal.damageTaken));
});
await check('evolvesInto leaves out absent edges', async () => assert.deepEqual(rb.evolution.evolvesInto('eevee').map(e => e.to.forme), ['vaporeon']));
await check('recorded flag per group', async () => assert.equal(dp.evolution.evolvesInto('eevee')[0].methods[0].recorded, false));
await check('chain keeps absent edges with status', async () => assert.deepEqual(bdsp.evolution.chain('eevee').evolutions.map(e => e.status), ['present', 'absent']));
await check('held items per game', async () => {
  assert.deepEqual((await dex.at({ game: 'diamond' })).formes.get('elekid').heldItems, [{ item: 'electirizer', game: 'diamond', rarity: 50 }]);
  assert.equal(dp.formes.get('elekid').heldItems.length, 2);
});
await check('held items null where the mechanic is absent', async () => assert.equal(rb.formes.get('pikachu').heldItems, null));
await check('item holders per game', async () => assert.deepEqual((await dex.at({ game: 'pearl' })).items.heldBy('electirizer'), [{ forme: 'elekid', game: 'pearl', rarity: 5 }]));
await check('game ID passed as group is rejected with a hint', async () => assert.equal(await code(() => dex.at('diamond')), 'bad-argument'));
await check('a view rejects a group override', async () => assert.equal(await code(() => rb.learnsets.get('pikachu', { versionGroup: 'gold-silver' })), 'bad-argument'));
await check('every demo case runs', async () => { for (const c of CASES) { try { await c.run(dex); } catch (e) { assert.equal(e.code, 'bad-argument', c.title); } } });
await check('dex.at is async: a bad ID rejects, it does not throw', async () => {
  let pending;
  assert.doesNotThrow(() => { pending = dex.at('missingno-group'); });
  assert.ok(pending instanceof Promise);
  await assert.rejects(pending, { code: 'bad-argument' });
});
await check('the plain dex has no group option on learnsets', async () => {
  assert.equal(await code(() => dex.learnsets.get('pikachu', { versionGroup: 'red-blue' })), 'bad-argument');
  assert.equal(dex.learnsets.get('pikachu').versionGroup, 'scarlet-violet');
  assert.equal(rb.learnsets.get('pikachu').versionGroup, 'red-blue');
});
await check('an unsourced key path removes a value the snapshot holds', async () => {
  const tree = structuredClone(SAMPLE);
  tree['types.json'].normal.damageTaken.shadow = 1;
  const c = await createDex(tree).at('colosseum');
  assert.ok(!('shadow' in c.types.get('normal').damageTaken));
});
await check('every present non-Shadow type in Colosseum names damageTaken.shadow', async () => {
  const others = colo.types.list().filter(t => t.id !== 'shadow');
  assert.ok(others.length >= 3);
  for (const t of others) assert.ok(t.unsourced.includes('damageTaken.shadow'), t.id);
});
console.log(`${n} checks passed`);
