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
| `category` | `FilterField<ItemCategory>` | `'hold' \| 'berry' \| 'medicine' \| 'ball' \| 'tm-hm' \| 'key' \| 'evolution' \| 'treasure' \| 'ingredient' \| 'other'` |
| `tags` | `FilterField<ItemTag>` | `'holdable' \| 'consumable' \| 'mega-stone' \| 'z-crystal' \| 'berry' \| 'pokeball' \| 'medicine' \| 'tm' \| 'tr' \| 'evolution' \| 'choice' \| 'boosting' \| 'type-enhancing' \| 'gem' \| 'residual' \| 'contact-response' \| 'battle-only' \| 'ignore-klutz' \| 'berry-healing' \| 'berry-stat' \| 'berry-resist' \| 'berry-pinch' \| 'berry-status' \| 'usable-in-battle' \| 'usable-in-field' \| 'key' \| 'fossil' \| 'held-plate' \| 'memory' \| 'drive' \| 'incense' \| 'vitamin' \| 'candy' \| 'treasure' \| 'tossable' \| 'mail'` |
| `generation` | `FilterField<Generation>` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9` |

```ts
// All mega stones
dex.getAllItems({ tags: 'mega-stone' });

// All Z-crystals
dex.getAllItems({ tags: 'z-crystal' });

// Gen 2 held items
dex.getAllItems({ tags: 'holdable', generation: 2 });
```

---

### Abilities

```ts
dex.getAbility(id: string): Ability | null
dex.getAllAbilities(filter?: AbilityFilter): Ability[]
```

**`AbilityFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `name` | `FilterField<string>` | Ability name, e.g. `'Intimidate'` |
| `tags` | `FilterField<AbilityTag>` | `'set-weather' \| 'suppress-weather' \| 'set-terrain' \| 'set-hazard' \| 'speed-control' \| 'contact-effect' \| 'type-immunity' \| 'status-immunity' \| 'hazard-immunity' \| 'move-immunity' \| 'breakable' \| 'cant-suppress' \| 'item-suppress' \| 'stat-buff' \| 'stat-debuff' \| 'stat-copy' \| 'type-change' \| 'on-hit' \| 'on-entry' \| 'on-attack' \| 'on-ko' \| 'on-damage' \| 'on-crit' \| 'pinch' \| 'end-turn' \| 'priority-control' \| 'bypass-protect' \| 'bypass-sub' \| 'move-boost' \| 'forme-change'` |
| `generation` | `FilterField<Generation>` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9` |

```ts
// Weather-setting abilities
dex.getAllAbilities({ tags: 'set-weather' });

// Type immunity abilities
dex.getAllAbilities({ tags: 'type-immunity' });

// Breakable abilities introduced in Gen 5
dex.getAllAbilities({ tags: 'breakable', generation: 5 });
```

---

### Natures

```ts
dex.getNature(id: string): Nature | null
dex.getAllNatures(filter?: NatureFilter): Nature[]
```

**`NatureFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `name` | `FilterField<string>` | Nature name, e.g. `'Adamant'` |
| `increased` | `FilterField<StatKey>` | `'hp' \| 'attack' \| 'defense' \| 'specialAttack' \| 'specialDefense' \| 'speed'` |
| `decreased` | `FilterField<StatKey>` | Same as `increased` |
| `neutral` | `boolean` | `true` = nature has no stat change (increased === decreased) |

```ts
// Natures that boost Attack
dex.getAllNatures({ increased: 'attack' });

// Natures that lower Special Attack
dex.getAllNatures({ decreased: 'specialAttack' });

// Neutral natures
dex.getAllNatures({ neutral: true });
```

---

### Types

```ts
dex.getType(id: string): Type | null
dex.getAllTypes(filter?: TypeFilter): Type[]
```

**`TypeFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `type` | `FilterField<PokemonType>` | The type name, e.g. `'Fire'` |
| `generation` | `FilterField<Generation>` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9` |
| `weaknesses` | `FilterField<PokemonType>` | Types this type is weak to (takes 2x damage from) |
| `resistances` | `FilterField<PokemonType>` | Types this type resists (takes 0.5x damage from) |
| `immunities` | `FilterField<PokemonType>` | Types this type is immune to (takes 0x damage from) |

```ts
// Types immune to Electric
dex.getAllTypes({ immunities: 'Electric' });

// Types that resist Fire
dex.getAllTypes({ resistances: 'Fire' });

// Types introduced after Gen 1
dex.getAllTypes({ generation: [2, 3, 4, 5, 6, 7, 8, 9] });
```

---

### Evolution Chains

```ts
dex.getEvolution(name: SpeciesId): EvolutionChain | null
dex.getAllEvolutions(filter?: EvolutionChainFilter): EvolutionChain[]
```

**`EvolutionChainFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `species` | `FilterField<SpeciesId>` | Matches any species slug present anywhere in the chain |
| `babyTriggerItem` | `FilterField<ItemId>` | Item slug required for the baby form to be in the chain |

```ts
// Chain containing Charizard
dex.getEvolution('charizard' as SpeciesId);

// Chains that include a specific species
dex.getAllEvolutions({ species: 'eevee' as SpeciesId });

// Chains with a baby trigger item
dex.getAllEvolutions({ babyTriggerItem: 'lax-incense' as ItemId });
```

---

### Learnsets

```ts
dex.getLearnset(species: SpeciesId, generation?: Generation): Learnset | null
dex.getAllLearnsets(filter?: LearnsetFilter): Learnset[]
```

**`getLearnset` params:**
- `species` — species slug, e.g. `'charizard' as SpeciesId`
- `generation` _(optional)_ — if provided, returns only moves learnable in that specific generation

**`LearnsetFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `species` | `FilterField<SpeciesId>` | Species slug |
| `move` | `FilterField<MoveId>` | Move slug, e.g. `'flamethrower'` |
| `method` | `FilterField<LearnMethod>` | `'level-up' \| 'tm' \| 'hm' \| 'tr' \| 'tutor' \| 'egg' \| 'event' \| 'reminder' \| 'transfer' \| 'form-change' \| 'other'` |
| `generation` | `FilterField<Generation>` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9` |
| `game` | `FilterField<GameId>` | Game slug, e.g. `'red' \| 'gold' \| 'ruby' \| 'diamond' \| 'black' \| 'x' \| 'sun' \| 'sword' \| 'scarlet'` |

```ts
// Full learnset for Charizard
dex.getLearnset('charizard' as SpeciesId);

// Charizard moves learnable in Gen 1 only
dex.getLearnset('charizard' as SpeciesId, 1);

// All Pokémon that learn Flamethrower via TM
dex.getAllLearnsets({ move: 'flamethrower' as MoveId, method: 'tm' });

// All Pokémon that learn a move by egg in Gen 2
dex.getAllLearnsets({ method: 'egg', generation: 2 });
```

---

### Locations

```ts
dex.getLocation(id: LocationId): Location | null
dex.getAllLocations(filter?: LocationFilter): Location[]
```

**`LocationFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `name` | `FilterField<string>` | Location name, e.g. `'Viridian Forest'` |
| `region` | `FilterField<Region>` | `'Kanto' \| 'Johto' \| 'Hoenn' \| 'Sinnoh' \| 'Unova' \| 'Kalos' \| 'Alola' \| 'Galar' \| 'Hisui' \| 'Paldea'` |
| `game` | `FilterField<GameId>` | Game slug, e.g. `'red' \| 'gold' \| 'ruby'` |
| `species` | `FilterField<SpeciesId>` | Matches any encounter (any area, any method) in the location |

```ts
// All Kanto locations
dex.getAllLocations({ region: 'Kanto' });

// Locations where Pikachu appears
dex.getAllLocations({ species: 'pikachu' as SpeciesId });

// Locations in a specific game
dex.getAllLocations({ game: 'red' as GameId });
```

---

### Pokémon Sprites

```ts
dex.getSprites(slug: SpeciesId): SpriteRef[]
dex.getAllSprites(filter?: SpriteFilter): SpriteRef[]
```

`getSprites` returns all available sprites for a single Pokémon. `getAllSprites` queries across all Pokémon and returns a flat array of matching `SpriteRef` entries.

**`SpriteRef` shape:**

```ts
interface SpriteRef {
  slug: string;       // e.g. 'bulbasaur'
  source: SpriteSource;
  variant: SpriteVariant;
  spriteUrl: string;
}
```

**`SpriteFilter` fields:**

| Field | Type | Values |
|-------|------|--------|
| `slug` | `FilterField<SpeciesId>` | Species slug, e.g. `'pikachu'` |
| `source` | `FilterField<SpriteSource>` | `'default' \| 'home' \| 'showdown' \| 'showdown-animated' \| 'dream-world' \| 'official-artwork' \| 'gen1' \| 'gen2' \| 'gen3' \| 'gen4' \| 'gen5'` |
| `variant` | `FilterField<SpriteVariant>` | `'default' \| 'shiny' \| 'back' \| 'back-shiny' \| 'female' \| 'female-shiny' \| 'female-back' \| 'female-back-shiny'` |

```ts
// All sprites for Eevee
dex.getSprites('eevee' as SpeciesId);

// All official artwork sprites
dex.getAllSprites({ source: 'official-artwork' });

// All shiny sprites
dex.getAllSprites({ variant: 'shiny' });

// Animated sprites for a specific Pokémon
dex.getAllSprites({ slug: 'gengar' as SpeciesId, source: 'showdown-animated' });

// All Home sprites excluding shiny
dex.getAllSprites({ source: 'home', variant: '!shiny' });
```

---

### Item Sprites

```ts
dex.getItemSprites(id: ItemId): ItemSpriteRef[]
dex.getItemSpriteUrl(id: ItemId): string
```

`getItemSprites` returns all available sprites for an item across sources. `getItemSpriteUrl` returns the URL of the first (highest-priority) sprite.

**`ItemSpriteRef` shape:**

```ts
interface ItemSpriteRef {
  source: ItemSpriteSource;  // 'pokepaste' | 'pokesprite'
  spriteUrl: string;
}
```

Sources in priority order: `pokepaste` (pokepast.es), `pokesprite` (msikma/pokesprite on GitHub).

```ts
// All sprites for Leftovers
dex.getItemSprites('leftovers' as ItemId);

// Best available sprite URL
dex.getItemSpriteUrl('choice-scarf' as ItemId);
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
