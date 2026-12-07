import { createDex, PkdexError, type DeepReadonly, type Dex, type Learnset, type SpeciesRow } from '../../src/index.ts';

const dex: Dex = createDex({ cache: true });

export async function accepted(): Promise<void> {
  const rows: readonly DeepReadonly<SpeciesRow>[] = await dex.species.list({ introducedIn: { min: 1, max: 3 }, formes: 'pikachu', num: [25, 26] });
  const notFire = await dex.formes.list({ types: { not: 'fire' }, abilities: { all: ['static', 'lightning-rod'] }, battleOnly: false });
  const learnset: DeepReadonly<Learnset> | undefined = await (await dex.at('scarlet-violet')).learnsets.get('pikachu', { method: ['level-up', 'machine'], includeEvents: true });
  await dex.learnsets.get('pikachu', { method: 'event', includeEvents: true });
  await dex.learnsets.get('pikachu', { method: { not: 'egg' } });
  const sprite = await dex.sprites.url('pikachu', { set: 'home', variant: 'front-shiny' });
  await dex.sprites.url({ forme: 'pikachu-cosplay', appearance: 'belle' }, { set: 'home', variant: 'front' });
  await dex.sprites.url({ item: 'potion' });
  await dex.sprites.first('pikachu', [{ set: 'home', variant: 'front' }, { set: 'showdown', variant: 'back' }]);
  const controller = new AbortController();
  await dex.species.get('pikachu', { signal: controller.signal });
  const from: string | undefined = (await dex.evolution.evolvesFrom('raichu'))?.[0]?.from.forme;
  const view = await dex.at('red-blue');
  await view.formes.list({ types: 'electric', presence: 'present', unobtainable: { not: true } });
  const forme = await view.formes.get('pikachu');
  if (forme !== undefined && forme.presence !== 'absent' && forme.presence !== 'future') void [forme.types, forme.unobtainable, forme.heldItems];
  const status: 'present' | 'absent' | 'unknown' | undefined = (await view.evolution.chain('pikachu'))?.evolutions[0]?.status;
  const recorded: boolean | undefined = (await view.evolution.evolvesInto('pikachu'))?.[0]?.methods[0]?.recorded;
  const game: string | undefined = (await view.items.heldBy('potion'))?.[0]?.game;
  await dex.items.heldBy('potion');
  await view.sprites.url('pikachu', { set: 'home', variant: 'front' });
  await view.formes.appearance('pikachu-cosplay', 'belle');
  await view.pokedexes.forSpecies('pikachu');
  void [status, recorded, game];
  void [rows, notFire, learnset, sprite, from];
  try { await dex.moves.get('nope'); } catch (e) { if (e instanceof PkdexError) { const code: string = e.code; void code; } }
}

export async function rejected(): Promise<void> {
  // @ts-expect-error an unknown filter field
  await dex.species.list({ nope: 1 });
  // @ts-expect-error an empty array filter
  await dex.species.list({ formes: [] });
  // @ts-expect-error head fields are not filterable
  await dex.species.list({ name: 'Pikachu' });
  // @ts-expect-error appearance source IDs serve bySource and are not a filter field
  await dex.formes.list({ appearances: [] });
  // @ts-expect-error min and max are numeric only
  await dex.formes.list({ battleOnly: { min: 1 } });
  // @ts-expect-error a sprite request needs a set
  await dex.sprites.url('pikachu', { variant: 'front' });
  // @ts-expect-error an unknown sprite variant
  await dex.sprites.url('pikachu', { set: 'home', variant: 'sideways' });
  // @ts-expect-error a forme sprite needs a request
  await dex.sprites.url('pikachu');
  // @ts-expect-error an item takes no request
  await dex.sprites.url({ item: 'potion' }, { set: 'home', variant: 'front' });
  // @ts-expect-error first needs a non-empty list
  await dex.sprites.first('pikachu', []);
  // @ts-expect-error an unknown learn method
  await dex.learnsets.get('pikachu', { method: 'bogus' });
  // @ts-expect-error an empty method list
  await dex.learnsets.get('pikachu', { method: [] });
  // @ts-expect-error an unknown option
  createDex({ nope: 1 });
  // @ts-expect-error bySource takes exactly one key
  await dex.species.bySource({ showdown: 'a', pokeapi: 'b' });
  // @ts-expect-error a view has no availability filter
  await (await dex.at('red-blue')).formes.list({ availability: 'standard' });
  const unchecked = (await (await dex.at('red-blue')).formes.get('pikachu'))!;
  // @ts-expect-error presence must be checked before values are read
  void unchecked.types;
  // @ts-expect-error generations take a number
  await dex.generations.get('1');
}
