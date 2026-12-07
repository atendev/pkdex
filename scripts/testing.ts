import { createDex } from '../src/index.node.ts';

const dex = createDex();
const learnset = await (await dex.at('sword-shield')).learnsets.get('bulbasaur', { method: 'level-up' });
console.log(JSON.stringify(learnset, null, 2));
