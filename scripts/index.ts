import { buildPokemon } from '@build/pokemon';
import { buildMoves } from '@build/moves';
import { buildAbilities } from '@build/abilities';
import { buildItems } from '@build/items';
import { buildLearnsetSupplement, buildPokemonSupplement } from '@build/supplement';
import { buildLocations } from '@build/locations';
import { buildEvolutions, buildEvolutionSupplement } from '@build/evolutions';
import { initLogger } from '@utils/logger';
import { buildLearnsets } from '@build/learnsets';
import { buildNatures } from '@build/natures';
import { buildTypes } from '@build/types';
import { buildGames } from '@build/games';
import { PokemonTagBuilder } from '@build/tags/pokemonTags';
import { MoveTagBuilder } from '@build/tags/moveTags';
import { ItemTagBuilder } from '@build/tags/itemTags';
import { AbilityTagBuilder } from '@build/tags/abilityTags';
import { buildSprites, buildItemSprites } from '@build/sprites';
import { buildPokedex } from '@build/pokedex';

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

const HR = '─'.repeat(60);

function elapsed(ms: number): string {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

function phaseHeader(n: number, label: string): void {
  console.log(`\n▸ Phase ${n}  ${label}\n`);
}

async function step(label: string, fn: () => Promise<void>): Promise<void> {
  console.log(`  · ${label}...`);
  const start = Date.now();
  await fn();
  console.log(`    ✓ ${elapsed(Date.now() - start)}\n`);
}

async function main() {
  const totalStart = Date.now();
  const phases = selectedPhases.size > 0 ? `phases: ${[...selectedPhases].join(', ')}` : 'all phases';

  console.log(`\n${HR}`);
  console.log(`  pkdex data build  ·  ${new Date().toISOString().replace('T', ' ').slice(0, 19)}`);
  console.log(`  ${phases}`);
  console.log(HR);

  await initLogger('build.log');

  // Phase 1 — @pkmn/dex (local, no network)
  if (runPhase(1)) {
    const phaseStart = Date.now();
    phaseHeader(1, '@pkmn/dex (local)');
    await step('pokemon', buildPokemon);
    await step('moves', buildMoves);
    await step('abilities', buildAbilities);
    await step('items', buildItems);
    await step('natures', buildNatures);
    await step('types', buildTypes);
    await step('games', buildGames);
    await step('pokedexes', buildPokedex);
    console.log(`  ✓ Phase 1 complete  (${elapsed(Date.now() - phaseStart)})`);
  }

  // Phase 2 — Pokemon Supplement and Locations (network)
  if (runPhase(2)) {
    const phaseStart = Date.now();
    phaseHeader(2, 'network supplements');
    await step('pokemon supplement', buildPokemonSupplement);
    await step('locations', buildLocations);
    console.log(`  ✓ Phase 2 complete  (${elapsed(Date.now() - phaseStart)})`);
  }

  // Phase 3 — Tags
  if (runPhase(3)) {
    const phaseStart = Date.now();
    phaseHeader(3, 'tags');
    await step('pokemon tags', () => new PokemonTagBuilder().run());
    await step('move tags', () => new MoveTagBuilder().run());
    await step('item tags', () => new ItemTagBuilder().run());
    await step('ability tags', () => new AbilityTagBuilder().run());
    console.log(`  ✓ Phase 3 complete  (${elapsed(Date.now() - phaseStart)})`);
  }

  // Phase 4 — @pkmn/learnsets
  if (runPhase(4)) {
    const phaseStart = Date.now();
    phaseHeader(4, 'learnsets');
    await step('learnsets', buildLearnsets);
    await step('learnset supplement', buildLearnsetSupplement);
    console.log(`  ✓ Phase 4 complete  (${elapsed(Date.now() - phaseStart)})`);
  }

  // Phase 5 - Pokemon Sprites
  if (runPhase(5)) {
    const phaseStart = Date.now();
    phaseHeader(5, 'pokemon sprites');
    await step('sprites', buildSprites);
    console.log(`  ✓ Phase 5 complete  (${elapsed(Date.now() - phaseStart)})`);
  }

  // Phase 6 - Item Sprites
  if (runPhase(6)) {
    const phaseStart = Date.now();
    phaseHeader(6, 'item sprites');
    await step('item sprites', buildItemSprites);
    console.log(`  ✓ Phase 6 complete  (${elapsed(Date.now() - phaseStart)})`);
  }

  // Phase 7 - Evolutions
  if (runPhase(7)) {
    const phaseStart = Date.now();
    phaseHeader(7, 'evolutions');
    await step('evolutions', buildEvolutions);
    await step('evolution supplement', buildEvolutionSupplement);
    console.log(`  ✓ Phase 7 complete  (${elapsed(Date.now() - phaseStart)})`);
  }

  console.log(`\n${HR}`);
  console.log(`  ✓ build complete  ·  total ${elapsed(Date.now() - totalStart)}`);
  console.log(`${HR}\n`);
}

main().catch(err => {
  console.error(`\n${HR}`);
  console.error(`  ✗ build failed`);
  console.error(`${HR}`);
  console.error(err);
  process.exit(1);
});
