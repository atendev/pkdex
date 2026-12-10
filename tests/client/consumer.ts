import { createDex, isMissing, PkdexError, type DeepReadonly, type Dex, type Learnset, type Missing, type SpeciesRow } from '../../src/index.ts';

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

export async function viewFields(): Promise<void> {
  const view = await dex.at('red-blue');

  const forme = await view.formes.get('pikachu');
  if (forme === undefined) return;
  if (forme.presence === 'absent' || forme.presence === 'future') {
    const stub: [string, string] = [forme.id, forme.name];
    // @ts-expect-error a stub has no values
    void forme.types;
    void stub;
    return;
  }
  const plain: readonly [string, readonly string[], number, string] = [forme.id, forme.types, forme.baseStats.hp, forme.kind];
  // @ts-expect-error abilities can be a marker
  void forme.abilities['0'];
  if (!isMissing(forme.abilities)) {
    const first: string = forme.abilities['0'];
    // @ts-expect-error the hidden slot can be a marker on its own
    const hidden: string | undefined = forme.abilities.H;
    void [first, hidden];
  }
  // @ts-expect-error Attack can be a marker
  const atk: number = forme.baseStats.atk;
  if (!isMissing(forme.baseStats.atk)) void forme.baseStats.atk.toFixed();
  // @ts-expect-error heldItems is a marker where no game lists them
  void forme.heldItems?.length;
  if (!isMissing(forme.heldItems)) void forme.heldItems?.length;

  const species = await view.species.get('pikachu');
  if (species?.presence === 'present') {
    const num: number = species.num;
    // @ts-expect-error eggGroups can be a marker
    const groups: readonly string[] = species.eggGroups;
    void [num, groups];
  }

  const ability = await view.abilities.get('static');
  if (ability?.presence === 'present') {
    const flags: readonly string[] = ability.flags;
    const effect: string | undefined = ability.effect;
    void [flags, effect];
  }

  const move = await view.moves.get('shadow-rush');
  if (move === undefined || move.presence === 'absent' || move.presence === 'future') return;
  const kept: [number, string, string] = [move.priority, move.target, move.category];
  if (move.type === 'shadow') {
    const pp: number | Missing = move.pp;
    const accuracy: number | 'always' = move.accuracy;
    void [pp, accuracy];
  } else {
    // @ts-expect-error pp can be a marker in a group
    const pp: number = move.pp;
    // @ts-expect-error so can accuracy
    const accuracy: number | 'always' = move.accuracy;
    if (!isMissing(move.pp)) void move.pp.toFixed();
    void [pp, accuracy];
  }

  const type = await view.types.get('fire');
  if (type?.presence === 'present' && type.id !== 'shadow') {
    // @ts-expect-error a chart entry can be a marker
    const taken: number | undefined = type.damageTaken.water;
    void taken;
  }

  const row = (await view.moves.list())[0]!;
  const category: 'physical' | 'special' | 'status' = row.category;
  // @ts-expect-error a row's power can be a marker
  const power: number | undefined = row.power;
  const formeRow = (await view.formes.list())[0]!;
  const types: readonly string[] = formeRow.types;
  // @ts-expect-error a row's abilities can be a marker
  const abilities: readonly string[] = formeRow.abilities;
  void [plain, atk, kept, category, power, types, abilities];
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
