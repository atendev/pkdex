# pkdex

[![npm](https://img.shields.io/npm/v/pkdex)](https://www.npmjs.com/package/pkdex) [![GitHub Release](https://img.shields.io/github/v/release/atendev/pkdex)](https://github.com/atendev/pkdex/releases/latest)

A queryable Pokémon data library with type-safe filtering. Includes pre-built data for all generations covering species, moves, items, abilities, natures, types, learnsets, evolution chains, locations, and sprites.

> **Note:** Package includes ~44 MB of bundled JSON data files.

### Install

```bash
# npm
npm install pkdex

# pnpm
pnpm add pkdex

# yarn
yarn add pkdex

# bun
bun add pkdex
```

#### Data only (JSON)

If you only need the raw JSON files — for use outside of JS/TS, or in another language — download the latest release bundle from GitHub Releases:

[**Download latest**](https://github.com/atendev/pkdex/releases/latest)

---

## Quick Start

```ts
import { Dex } from 'pkdex';

const dex = Dex.load();

// Get a single Pokémon
const charizard = dex.getPokemon('charizard');

// Filter Pokémon
const firePokemon = dex.getAllPokemon({ type: 'Fire' });
const legendaries = dex.getAllPokemon({ isLegendary: true });
```

## API

### `Dex.load(): Dex`

Static factory. Returns a `Dex` instance — data is bundled at import time, so this is synchronous.

```ts
const dex = Dex.load();
```

---

### Pokémon

```ts
dex.getPokemon(name: string): Pokemon | undefined
dex.getAllPokemon(filter?: PokemonFilter): Pokemon[]
```

**`PokemonFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `name` | `FilterField<string>` | Species name, e.g. `'Charizard'` |
| `baseSpecies` | `FilterField<SpeciesId>` | Base forme slug, e.g. `'charizard'` |
| `type` | `FilterField<PokemonType>` | `'Normal' \| 'Fire' \| 'Water' \| 'Grass' \| 'Electric' \| 'Ice' \| 'Fighting' \| 'Poison' \| 'Ground' \| 'Flying' \| 'Psychic' \| 'Bug' \| 'Rock' \| 'Ghost' \| 'Dragon' \| 'Dark' \| 'Steel' \| 'Fairy' \| 'Stellar'` |
| `eggGroup` | `FilterField<EggGroup>` | `'Monster' \| 'Dragon' \| 'Field' \| 'Flying' \| 'Bug' \| 'Fairy' \| 'Human-Like' \| 'Grass' \| 'Water 1' \| 'Water 2' \| 'Water 3' \| 'Amorphous' \| 'Mineral' \| 'Ditto' \| 'Undiscovered'` |
| `generation` | `FilterField<Generation>` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9` |
| `tags` | `FilterField<SpeciesTag>` | `'legendary' \| 'mythical' \| 'ultra-beast' \| 'paradox' \| 'starter' \| 'pseudo-legendary' \| 'baby' \| 'mega' \| 'gmax' \| 'regional' \| 'primal' \| 'totem' \| 'cosmetic' \| 'battle-only' \| 'other-form'` |
| `isLegendary` | `boolean` | Shorthand for `tags: 'legendary'` |
| `isMythical` | `boolean` | Shorthand for `tags: 'mythical'` |
| `isMega` | `boolean` | Shorthand for `tags: 'mega'` |
| `isParadox` | `boolean` | Shorthand for `tags: 'paradox'` |
| `isBaby` | `boolean` | Shorthand for `tags: 'baby'` |
| `isCosmetic` | `boolean` | Shorthand for `tags: 'cosmetic'` |

```ts
// Fire/Flying dual-types
dex.getAllPokemon({ type: ['Fire', 'Flying'] });

// Gen 1 legendaries
dex.getAllPokemon({ isLegendary: true, generation: 1 });

// Exclude legendary/mythical from Dragon egg group
dex.getAllPokemon({ eggGroup: 'Dragon', isLegendary: false, isMythical: false });

// Paradox Pokémon
dex.getAllPokemon({ isParadox: true });
```

---

### Moves

```ts
dex.getMove(id: string): Move | null
dex.getAllMoves(filter?: MoveFilter): Move[]
```

**`MoveFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `name` | `FilterField<string>` | Move name, e.g. `'Flamethrower'` |
| `type` | `FilterField<PokemonType>` | Same as Pokémon type values |
| `category` | `FilterField<MoveCategory>` | `'Physical' \| 'Special' \| 'Status'` |
| `tags` | `FilterField<MoveTag>` | `'contact' \| 'sound' \| 'punch' \| 'bite' \| 'bullet' \| 'pulse' \| 'powder' \| 'dance' \| 'wind' \| 'heal' \| 'charge' \| 'recharge' \| 'protect' \| 'mirror' \| 'gravity' \| 'defrost' \| 'distance' \| 'bypass-sub' \| 'metronome' \| 'signature' \| 'z-move' \| 'max-move'` |
| `generation` | `FilterField<Generation>` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9` |
| `target` | `FilterField<MoveTarget>` | `'normal' \| 'self' \| 'allAdjacentFoes' \| 'allAdjacent' \| 'all' \| 'foeSide' \| 'allySide' \| 'allyTeam' \| 'allies' \| 'any' \| 'adjacentFoe' \| 'adjacentAlly' \| 'adjacentAllyOrSelf' \| 'randomNormal' \| 'scripted'` |
| `minPower` | `number` | Minimum base power (inclusive) |
| `maxPower` | `number` | Maximum base power (inclusive) |
| `priority` | `number` | Exact priority match |
| `priorityMin` | `number` | Minimum priority (inclusive) |
| `priorityMax` | `number` | Maximum priority (inclusive) |

```ts
// Physical Fire moves with BP > 80
dex.getAllMoves({ type: 'Fire', category: 'Physical', minPower: 81 });

// Negative priority moves
dex.getAllMoves({ priorityMax: -1 });

// Sound moves from Gen 5 or earlier
dex.getAllMoves({ tags: 'sound', generation: [1, 2, 3, 4, 5] });
```

---

### Items

```ts
dex.getItem(id: string): Item | null
dex.getAllItems(filter?: ItemFilter): Item[]
```

**`ItemFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `name` | `FilterField<string>` | Item name, e.g. `'Leftovers'` |
| `category` | `FilterField<ItemCategory>` | PokeAPI category slug, e.g. `'standard-balls'`, `'held-items'`, `'mega-stones'` |
| `pocket` | `FilterField<ItemPocket>` | `'battle' \| 'berries' \| 'key' \| 'machines' \| 'mail' \| 'medicine' \| 'misc' \| 'pokeballs'` |
| `attributes` | `FilterField<string>` | PokeAPI attribute slug, e.g. `'holdable'`, `'consumable'` |
| `availability` | `FilterField<ItemAvailability>` | `'standard' \| 'past' \| 'future' \| 'lgpe' \| 'unobtainable'` |
| `introducedIn` | `FilterField<Generation>` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9` |

```ts
// All mega stones
dex.getAllItems({ category: 'mega-stones' });

```

---

### Pokédexes

```ts
dex.getPokedex(id: string, includeDLC?: boolean): Pokedex | Pokedex[] | undefined
dex.getAllPokedexes(filter?: PokedexFilter): Pokedex[]
```

**`getPokedex` params:**
- `id` — Pokédex slug, e.g. `'national'` or `'galar'`
- `includeDLC` _(optional)_ — if `true`, also returns any DLC dexes associated with the parent dex (e.g. Isle of Armor and Crown Tundra for Galar). Returns a `Pokedex[]` when DLC dexes are found, otherwise a single `Pokedex`.

**`PokedexFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `name` | `FilterField<string>` | Pokédex name, e.g. `'Galar Pokédex'` |
| `generation` | `FilterField<Generation>` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9` |
| `region` | `FilterField<Region>` | `'Kanto' \| 'Johto' \| 'Hoenn' \| 'Sinnoh' \| 'Unova' \| 'Kalos' \| 'Alola' \| 'Galar' \| 'Hisui' \| 'Paldea'` |
| `isMainSeries` | `boolean` | `true` = main series games only |
| `isDLC` | `boolean` | `true` = DLC Pokédexes only |
| `parentPokedex` | `FilterField<PokedexId>` | Parent dex slug, e.g. `'galar'` matches Isle of Armor and Crown Tundra |
| `versionGroup` | `FilterField<VersionGroup>` | Version group slug, e.g. `'sword-shield'` |
| `games` | `FilterField<GameId>` | Game slug, e.g. `'sword' \| 'scarlet'` |
| `includes` | `FilterField<SpeciesId>` | Species slug present in the dex entries (exact match) |

```ts
// National Pokédex
dex.getPokedex('national');

// Galar dex + Isle of Armor + Crown Tundra
dex.getPokedex('galar', true);

// All main series Pokédexes in Sinnoh
dex.getAllPokedexes({ region: 'Sinnoh', isMainSeries: true });

// All DLC Pokédexes
dex.getAllPokedexes({ isDLC: true });

// Pokédexes that include Pikachu
dex.getAllPokedexes({ includes: 'pikachu' as SpeciesId });

// DLC dexes belonging to Paldea
dex.getAllPokedexes({ parentPokedex: 'paldea' as PokedexId });
```

#### Regional form dexes

Each region with regional forms has a dedicated dex with the id `regional-{region}` (lowercased) containing only that region's regional forms.

```ts
dex.getPokedex('regional-alola');  // Alolan forms only
dex.getPokedex('regional-galar');  // Galarian forms only
dex.getPokedex('regional-hisui');  // Hisuian forms only
dex.getPokedex('regional-paldea'); // Paldean forms only
```

---

## Filter Syntax

All filter fields use `FilterField<T>`, which supports:

| Syntax | Meaning |
|--------|---------|
| `'Fire'` | Must equal `Fire` |
| `['Fire', 'Flying']` | Must match all values (AND) |
| `'!Fire'` | Must NOT equal `Fire` |
| `{ not: 'Fire' }` | Must NOT equal `Fire` (object form) |

```ts
// Fire/Flying dual-type (both types present)
dex.getAllPokemon({ type: ['Fire', 'Flying'] });

// Not a Fire type
dex.getAllPokemon({ type: '!Fire' });
dex.getAllPokemon({ type: { not: 'Fire' } });
```

---

## License

MIT
