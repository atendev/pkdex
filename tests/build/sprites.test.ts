import { describe, expect, test } from 'bun:test';
import { buildCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { ExceptionSet } from '../../scripts/pipeline/exceptions.ts';
import type { RawGameVersion } from '../../scripts/pipeline/rawTypes.ts';
import {
  attachItemSprites, decodeEntry, encodeEntry, spriteUrl, transformSprites, SPRITE_BASE, SpriteVocabularySchema,
  type SpriteInputs, type SpriteVocabulary,
} from '../../scripts/build/sprites.ts';
import { SpriteFileSchema } from '../../scripts/schema/sprite.ts';
import type { Item } from '../../scripts/schema/item.ts';
import type { Forme } from '../../scripts/schema/species.ts';

const vocab: SpriteVocabulary = SpriteVocabularySchema.parse({
  sets: {
    main: { kind: 'style' },
    home: { kind: 'style' },
    'dream-world': { kind: 'style' },
    'black-white': { kind: 'game', link: { versionGroup: 'black-white' } },
  },
  keys: [
    { key: 'front_default', set: 'main', variant: 'front', folder: 'pokemon', extension: 'png' },
    { key: 'front_shiny', set: 'main', variant: 'front-shiny', folder: 'pokemon/shiny', extension: 'png' },
    { key: 'back_default', set: 'main', variant: 'back', folder: 'pokemon/back', extension: 'png' },
    { key: 'other/home/front_default', set: 'home', variant: 'front', folder: 'pokemon/other/home', extension: 'png' },
    { key: 'other/dream_world/front_default', set: 'dream-world', variant: 'front', folder: 'pokemon/other/dream-world', extension: 'svg' },
  ],
  item: { folder: 'items', extension: 'png' },
});

const games = [{ id: 1, name: 'black', versionnames: [], versiongroup: { name: 'black-white', order: 1, generation: { id: 5 }, versiongroupregions: [] } }] as RawGameVersion[];
const url = (rel: string) => `${SPRITE_BASE}${rel}`;
const tree = (...paths: string[]) => ({ commit: 'abc', files: paths.map(p => `sprites/${p}`).sort() });

const forme = (id: string, species: string, pokeapi?: string, extra: Partial<Forme> = {}): Forme => ({
  id, species, sourceIds: pokeapi ? { pokeapi } : {}, ...extra,
}) as unknown as Forme;
const item = (id: string, pokeapi?: string, sprites?: { default: string }): Item =>
  ({ id, sourceIds: pokeapi ? { pokeapi } : {}, ...(sprites ? { sprites } : {}) }) as unknown as Item;
const gaps = (...keys: string[]) => new ExceptionSet('sprite-gaps', keys.map(key => ({ key, reason: 'test', added: '2026-12-02' })));
const emptyCrosswalk = buildCrosswalk({ entries: [] });

const FULL = {
  front_default: url('pokemon/1.png'),
  front_shiny: url('pokemon/shiny/1.png'),
  back_default: url('pokemon/back/1.png'),
};
const FULL_TREE = ['pokemon/1.png', 'pokemon/shiny/1.png', 'pokemon/back/1.png'];

const run = (over: Partial<SpriteInputs> = {}) => transformSprites({
  formes: { bulbasaur: forme('bulbasaur', 'bulbasaur', 'bulbasaur') },
  rawSprites: [{ name: 'bulbasaur', pokemonsprites: [{ sprites: FULL }] }],
  rawFormSprites: [],
  items: {},
  tree: tree(...FULL_TREE),
  rawGames: games,
  crosswalk: emptyCrosswalk,
  vocab,
  gaps: gaps(),
  ...over,
});
const errors = (b: ReturnType<typeof run>) => b.findings.filter(f => f.severity === 'error').map(f => f.message);

describe('encoding', () => {
  const resolved = [
    { set: 'main', variant: 'front' as const, stem: '1', path: 'pokemon/1.png' },
    { set: 'main', variant: 'back' as const, stem: '1', path: 'pokemon/back/1.png' },
    { set: 'home', variant: 'front' as const, stem: '1-home', path: 'x' },
  ];
  test('names the most common stem once and lists only differing stems', () => {
    const entry = encodeEntry(resolved);
    expect(entry).toEqual({ stem: '1', sets: { main: ['front', 'back'], home: ['front'] }, stems: { home: { front: '1-home' } } });
  });
  test('round-trips through decode', () => {
    expect(decodeEntry(encodeEntry(resolved))).toEqual({ main: { front: '1', back: '1' }, home: { front: '1-home' } });
  });
  test('a single stem needs no stems map', () => {
    expect(encodeEntry(resolved.slice(0, 2)).stems).toBeUndefined();
  });
});

describe('spriteUrl', () => {
  test('derives the URL from vocabulary folder and extension', () => {
    expect(spriteUrl(vocab, SPRITE_BASE, 'main', 'front-shiny', '25')).toBe(url('pokemon/shiny/25.png'));
  });
  test('returns undefined for a pair the vocabulary lacks', () => {
    expect(spriteUrl(vocab, SPRITE_BASE, 'main', 'front-female', '25')).toBeUndefined();
  });
});

describe('transformSprites', () => {
  test('ships a clean forme and the file passes its schema', () => {
    const out = run();
    expect(errors(out)).toEqual([]);
    expect(SpriteFileSchema.parse(out.sprites.bulbasaur).formes.bulbasaur?.sets.main).toEqual(['front', 'front-shiny', 'back']);
  });

  test('check 6: an unknown PokeAPI key is an error', () => {
    const out = run({ rawSprites: [{ name: 'bulbasaur', pokemonsprites: [{ sprites: { mystery_key: url('pokemon/1.png') } }] }] });
    expect(errors(out).some(m => m.includes('mystery_key') && m.includes('vocabulary'))).toBe(true);
  });

  test('check 1: a foreign host is an error', () => {
    const out = run({ rawSprites: [{ name: 'bulbasaur', pokemonsprites: [{ sprites: { front_default: 'https://evil.example/pokemon/1.png' } }] }] });
    expect(errors(out).some(m => m.includes('not the PokeAPI/sprites host'))).toBe(true);
  });

  test('check 2: a path that differs from the derived one is an error', () => {
    const out = run({ rawSprites: [{ name: 'bulbasaur', pokemonsprites: [{ sprites: { front_shiny: url('pokemon/1.png') } }] }] });
    expect(errors(out).some(m => m.includes('derives'))).toBe(true);
  });

  test('check 3: a path missing from the tree is dropped and reported, not shipped', () => {
    const out = run({ tree: tree('pokemon/1.png', 'pokemon/back/1.png'), gaps: gaps() });
    expect(errors(out)).toEqual([]);
    expect(out.sprites.bulbasaur?.formes.bulbasaur?.sets.main).toEqual(['front', 'back']);
    expect(out.findings.some(f => f.severity === 'report' && f.message.includes('missing from the pinned tree'))).toBe(true);
  });

  test('check 4: two variants on one path is an error', () => {
    const dupVocab = { ...vocab, keys: [...vocab.keys, { key: 'front_default_dup', set: 'main', variant: 'front-female' as const, folder: 'pokemon', extension: 'png' }] };
    const out = run({
      vocab: dupVocab,
      tree: tree('pokemon/1.png'),
      rawSprites: [{ name: 'bulbasaur', pokemonsprites: [{ sprites: { front_default: url('pokemon/1.png'), front_default_dup: url('pokemon/1.png') } }] }],
    });
    expect(errors(out).some(m => m.includes('share the path'))).toBe(true);
  });

  test('check 5: a forme with no sprites needs a gap entry, and a stale entry is an error', () => {
    const noSprites = { rawSprites: [], formes: { arceus: forme('arceus', 'arceus') }, tree: tree() };
    expect(errors(run(noSprites)).some(m => m.includes('forme:arceus'))).toBe(true);
    expect(errors(run({ ...noSprites, gaps: gaps('forme:arceus') }))).toEqual([]);
    expect(errors(run({ gaps: gaps('forme:bulbasaur') })).some(m => m.includes('stale'))).toBe(true);
    expect(errors(run({ gaps: gaps('forme:nonexistent') })).some(m => m.includes('no such subject'))).toBe(true);
  });

  test('check 5: items without a sprite need a gap entry', () => {
    const items = { potion: item('potion') };
    expect(errors(run({ items })).some(m => m.includes('item:potion'))).toBe(true);
    expect(errors(run({ items, gaps: gaps('item:potion') }))).toEqual([]);
    expect(errors(run({ items: { potion: item('potion', undefined, { default: 'potion' }) }, gaps: gaps('item:potion') })).some(m => m.includes('stale'))).toBe(true);
  });

  test('check 7: an appearance sharing its forme path is an error; a distinct one ships', () => {
    const base = {
      formes: { vivillon: forme('vivillon', 'vivillon', 'vivillon', { defaultAppearance: 'meadow', appearances: [{ id: 'meadow', name: 'Meadow', sourceIds: {} }, { id: 'fancy', name: 'Fancy', sourceIds: { pokeapi: 'vivillon-fancy' } }] } as Partial<Forme>) },
      rawSprites: [{ name: 'vivillon', pokemonsprites: [{ sprites: { front_default: url('pokemon/666.png') } }] }],
    };
    const same = run({ ...base, rawFormSprites: [{ name: 'vivillon-fancy', pokemonformsprites: [{ sprites: { front_default: url('pokemon/666.png') } }] }], tree: tree('pokemon/666.png') });
    expect(errors(same).some(m => m.includes('same path as its forme'))).toBe(true);
    const distinct = run({ ...base, rawFormSprites: [{ name: 'vivillon-fancy', pokemonformsprites: [{ sprites: { front_default: url('pokemon/666-fancy.png') } }] }], tree: tree('pokemon/666.png', 'pokemon/666-fancy.png') });
    expect(errors(distinct)).toEqual([]);
    expect(distinct.sprites.vivillon?.appearances).toEqual([{ forme: 'vivillon', appearance: 'fancy', stem: '666-fancy', sets: { main: ['front'] } }]);
  });

  test('check 9: a vocabulary link to a missing version group is an error', () => {
    const bad = { ...vocab, sets: { ...vocab.sets, ghost: { kind: 'game' as const, link: { versionGroup: 'no-such-group' } } } };
    expect(errors(run({ vocab: bad })).some(m => m.includes('no-such-group'))).toBe(true);
    const badVersion = { ...vocab, sets: { ...vocab.sets, ghost: { kind: 'game' as const, link: { version: 'no-such-version' } } } };
    expect(errors(run({ vocab: badVersion })).some(m => m.includes('no-such-version'))).toBe(true);
  });

  test('check 10: a split names one sprite owner, and an unknown owner is an error', () => {
    const split = (spriteOwner: string) => buildCrosswalk({ entries: [{ kind: 'split', resource: 'pokemon', row: 'bulbasaur', ids: ['bulbasaur', 'ivysaur'], spriteOwner }] });
    const formes = { bulbasaur: forme('bulbasaur', 'bulbasaur', 'bulbasaur'), ivysaur: forme('ivysaur', 'ivysaur', 'bulbasaur') };
    const out = run({ formes, crosswalk: split('bulbasaur'), gaps: gaps('forme:ivysaur') });
    expect(errors(out)).toEqual([]);
    expect(out.sprites.bulbasaur?.formes.bulbasaur).toBeDefined();
    expect(out.sprites.ivysaur?.formes.ivysaur).toBeUndefined();
    const bad = run({ formes, crosswalk: split('charizard'), gaps: gaps('forme:bulbasaur', 'forme:ivysaur') });
    expect(errors(bad).some(m => m.includes('sprite owner charizard'))).toBe(true);
  });
});

describe('formes with no pokemon row (ticket 046)', () => {
  const ARCEUS = { front_default: url('pokemon/493.png') };
  const BUG = { front_default: url('pokemon/493-bug.png') };
  const base = {
    formes: { arceus: forme('arceus', 'arceus', 'arceus'), 'arceus-bug': forme('arceus-bug', 'arceus') },
    rawSprites: [{ name: 'arceus', pokemonsprites: [{ sprites: ARCEUS }] }],
    rawFormSprites: [{ name: 'arceus-bug', pokemonformsprites: [{ sprites: BUG }] }],
    tree: tree('pokemon/493.png', 'pokemon/493-bug.png'),
  };

  test('reads sprites from the exactly matched form row', () => {
    const b = run({ ...base, formeSpriteRows: { 'arceus-bug': { row: 'arceus-bug', parent: 'arceus' } } });
    expect(errors(b)).toEqual([]);
    expect(b.sprites.arceus!.formes['arceus-bug']).toEqual({ stem: '493-bug', sets: { main: ['front'] } });
  });

  test('without a sprite row the forme stays a gap', () => {
    expect(errors(run(base))).toEqual(['forme arceus-bug has no sprite and no entry forme:arceus-bug on the sprite-gap list']);
    expect(errors(run({ ...base, gaps: gaps('forme:arceus-bug') }))).toEqual([]);
  });

  test('a pokemon row wins over a listed form row', () => {
    const b = run({
      ...base,
      formes: { ...base.formes, 'arceus-bug': forme('arceus-bug', 'arceus', 'arceus') },
      formeSpriteRows: { 'arceus-bug': { row: 'arceus-bug', parent: 'arceus' } },
    });
    expect(b.sprites.arceus!.formes['arceus-bug']?.stem).toBe('493');
  });

  test('check 11: a form row repeating its pokemon row path is an error', () => {
    const b = run({
      ...base,
      rawFormSprites: [{ name: 'arceus-bug', pokemonformsprites: [{ sprites: ARCEUS }] }],
      formeSpriteRows: { 'arceus-bug': { row: 'arceus-bug', parent: 'arceus' } },
    });
    expect(errors(b)).toEqual(['forme arceus-bug reads form row sprites with the same path as its pokemon row arceus for main/front: pokemon/493.png']);
  });
});

describe('attachItemSprites', () => {
  const rows = [
    { name: 'potion', itemsprites: [{ sprites: { default: url('items/potion.png') } }] },
    { name: 'ghost', itemsprites: [{ sprites: { default: url('items/ghost.png') } }] },
    { name: 'evil', itemsprites: [{ sprites: { default: 'https://evil.example/items/evil.png' } }] },
    { name: 'odd', itemsprites: [{ sprites: { default: url('other/odd.png') } }] },
  ];
  const items = { potion: item('potion', 'potion'), ghost: item('ghost', 'ghost'), evil: item('evil', 'evil'), odd: item('odd', 'odd'), none: item('none') };
  const out = attachItemSprites(items, rows, vocab, tree('items/potion.png'));

  test('attaches the single stem when the file exists', () => {
    expect(out.items.potion?.sprites).toEqual({ default: 'potion' });
    expect([...out.used]).toEqual(['items/potion.png']);
  });
  test('leaves items without a source row or file untouched', () => {
    expect(out.items.none?.sprites).toBeUndefined();
    expect(out.items.ghost?.sprites).toBeUndefined();
    expect(out.findings.some(f => f.severity === 'report' && f.message.includes('items/ghost.png'))).toBe(true);
  });
  test('checks 1 and 2 apply to items', () => {
    const msgs = out.findings.filter(f => f.severity === 'error').map(f => f.message);
    expect(msgs.some(m => m.includes('item evil') && m.includes('host'))).toBe(true);
    expect(msgs.some(m => m.includes('item odd'))).toBe(true);
  });
});

describe('a default look with its own form row', () => {
  const neutral = { front_default: url('pokemon/716.png'), front_shiny: url('pokemon/shiny/716.png') };
  const active = { front_default: url('pokemon/716-active.png'), front_shiny: url('pokemon/shiny/716-active.png') };
  const xerneas = forme('xerneas', 'xerneas', 'xerneas', {
    defaultAppearance: 'active',
    appearances: [
      { id: 'active', name: 'Active', sourceIds: { pokeapi: 'xerneas-active' } },
      { id: 'neutral', name: 'Neutral', sourceIds: { pokeapi: 'xerneas-neutral' } },
    ],
  });

  test('the forme pictures of Xerneas show Active', () => {
    const out = run({
      formes: { xerneas },
      defaultLookRows: { xerneas: 'xerneas-active' },
      rawSprites: [{ name: 'xerneas', pokemonsprites: [{ sprites: neutral }] }],
      rawFormSprites: [
        { name: 'xerneas-active', pokemonformsprites: [{ sprites: active }] },
        { name: 'xerneas-neutral', pokemonformsprites: [{ sprites: neutral }] },
      ],
      tree: tree(...['pokemon/716.png', 'pokemon/shiny/716.png', 'pokemon/716-active.png', 'pokemon/shiny/716-active.png']),
    });
    expect(errors(out)).toEqual([]);
    expect(decodeEntry(out.sprites.xerneas!.formes.xerneas!)).toEqual({ main: { front: '716-active', 'front-shiny': '716-active' } });
  });

  test('a picture only the pokemon row has stays on the forme, not on the appearance that shares it', () => {
    const dreamWorld = { other: { dream_world: { front_default: url('pokemon/other/dream-world/716.svg') } } };
    const out = run({
      formes: { xerneas },
      defaultLookRows: { xerneas: 'xerneas-active' },
      rawSprites: [{ name: 'xerneas', pokemonsprites: [{ sprites: { ...neutral, ...dreamWorld } }] }],
      rawFormSprites: [
        { name: 'xerneas-active', pokemonformsprites: [{ sprites: active }] },
        { name: 'xerneas-neutral', pokemonformsprites: [{ sprites: { ...neutral, ...dreamWorld } }] },
      ],
      tree: tree(...['pokemon/716.png', 'pokemon/shiny/716.png', 'pokemon/716-active.png', 'pokemon/shiny/716-active.png', 'pokemon/other/dream-world/716.svg']),
    });
    expect(errors(out)).toEqual([]);
    expect(decodeEntry(out.sprites.xerneas!.formes.xerneas!)['dream-world']).toEqual({ front: '716' });
    expect(Object.keys(decodeEntry(out.sprites.xerneas!.appearances.find(a => a.appearance === 'neutral')!))).toEqual(['main']);
  });
});
