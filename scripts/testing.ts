import { createDex } from '../src/index.node.ts';

const dex = createDex();
const learnset = await dex.learnsets.get('bulbasaur', { method: 'level-up', versionGroup: 'sword-shield' });
console.log(JSON.stringify(learnset, null, 2));
