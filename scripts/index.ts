import { buildPokemon } from '@build/pokemon';
import { buildMoves } from '@build/moves';
import { buildAbilities } from '@build/abilities';
import { buildItems } from '@build/items';
import { buildLearnsetSupplement, buildPokemonSupplement } from '@build/supplement';
import { buildLocations } from '@build/locations';
import { buildEvolutions } from '@build/evolutions';
import { initLogger } from '@utils/logger';
import { buildLearnsets } from '@build/learnsets';
import { buildNatures } from '@build/natures';
import { buildTypes } from '@build/types';
import { buildGames } from '@build/games';
import { PokemonTagBuilder } from '@build/tags/pokemonTags';
import { MoveTagBuilder } from '@build/tags/moveTags';
import { ItemTagBuilder } from '@build/tags/itemTags';
import { AbilityTagBuilder } from '@build/tags/abilityTags';

// process.argv
const args = process.argv.slice(2);
const phaseArg = args.indexOf('--phase');
const selectedPhases: Set<number> = new Set();
if (phaseArg !== -1) {
  for (let i = phaseArg + 1; i < args.length; i++) {
    const phaseNum = parseInt(args[i]!);
    if (isNaN(phaseNum)) break;
    selectedPhases.add(phaseNum);
  }
}

const runPhase = (num: number) => selectedPhases.size === 0 || selectedPhases.has(num);

async function main() {
  console.log('building pkdex data...\n');
  await initLogger('build.log');

  // Phase 1 - @pkmn/dex (local, no network)
  if (runPhase(1)) {
    console.log('phase 1: @pkmn/dex');
    await buildPokemon();
    await buildMoves();
    await buildAbilities();
    await buildItems();
    await buildNatures();
    await buildTypes();
    await buildGames();
  }

  // Phase 2 — PokeAPI GraphQL (fills gaps + evolutions)
  if (runPhase(2)) {
    console.log('\nphase 2: pokeapi');
    await buildPokemonSupplement();
    await buildEvolutions();
    await buildLocations();
  }

  // Phase 3 - Tags
  if (runPhase(3)) {
    console.log('\nphase 3: tags');
    await new PokemonTagBuilder().run();
    await new MoveTagBuilder().run();
    await new ItemTagBuilder().run();
    await new AbilityTagBuilder().run();
  }

  // Phase 4 - @pkmn/learnsets (async)
  if (runPhase(4)) {
    console.log('\nphase 4: learnsets');
    await buildLearnsets();
    await buildLearnsetSupplement();
  }

  console.log('\n✅ done');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
