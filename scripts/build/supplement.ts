import { fetchLearnsetSupplements, fetchSpeciesSupplements, type RawLearnsetSupplement } from '@utils/pokeapi';
import { writeDataFile } from '@utils/write';
import { slugify } from '@utils/slugify';
import { log, logGroup, info } from '@utils/logger';
import { loadJson } from '@utils/read';
import type { StatTable, EvolutionChainId, GrowthRate, EggGroup, GameId, Pokemon, LearnRecord, MoveId, Generation, LearnMethod, Learnset, VersionGroupName } from '@types';

const STAT_MAP: Record<string, keyof StatTable> = {
  'hp':              'hp',
  'attack':          'attack',
  'defense':         'defense',
  'special-attack':  'specialAttack',
  'special-defense': 'specialDefense',
  'speed':           'speed',
};

// Suffixes that @pkmn/dex adds to default forms that PokeAPI drops
const DEFAULT_FORM_SUFFIXES = [
  '-normal', '-altered', '-land', '-incarnate', '-standard',
  '-plant', '-red-striped', '-male', '-aria', '-ordinary',
  '-midday', '-solo', '-average', '-50', '-baile', '-disguised',
  '-amped', '-ice', '-full-belly', '-single-strike', '-zero',
  '-curly', '-two-segment', '-shield', '-green-plumage',
  '-family-of-four',
];

// Maps PokeAPI slugs → your dataset slugs where they genuinely differ
const POKEAPI_SLUG_MAP: Record<string, string> = {
  // Necrozma
  'necrozma-dusk':            'necrozma-dusk-mane',
  'necrozma-dawn':            'necrozma-dawn-wings',

  // Megas
  'meowstic-mega':          'meowstic-m-mega',

  // Indeedee gender forms
  'indeedee-female':          'indeedee-f',
  'meowstic-female':          'meowstic-f',
  'basculegion-female':    'basculegion-f',
  'oinkologne-female':   'oinkologne-f',

  // Totem
  'raticate-totem-alola': 'raticate-alola-totem',
  'mimikyu-totem-busted': 'mimikyu-busted-totem',
  'marowak-totem':        'marowak-alola-totem',

  // Tauros
  'tauros-paldea-combat-breed': 'tauros-paldea-combat',
  'tauros-paldea-blaze-breed':   'tauros-paldea-blaze',
  'tauros-paldea-aqua-breed':    'tauros-paldea-aqua',

  // Squawkabilly
  'squawkabilly-blue-plumage':   'squawkabilly-blue',
  'squawkabilly-yellow-plumage': 'squawkabilly-yellow',
  'squawkabilly-white-plumage':   'squawkabilly-white',

  // Ogerpon
  'ogerpon-wellspring-mask': 'ogerpon-wellspring',
  'ogerpon-hearthflame-mask': 'ogerpon-hearthflame',
  'ogerpon-cornerstone-mask': 'ogerpon-cornerstone',

  // Pikachu
  'pikachu-original-cap': 'pikachu-original',
  'pikachu-hoenn-cap':    'pikachu-hoenn',
  'pikachu-sinnoh-cap':  'pikachu-sinnoh',
  'pikachu-unova-cap':   'pikachu-unova',
  'pikachu-kalos-cap':   'pikachu-kalos',
  'pikachu-alola-cap':   'pikachu-alola',
  'pikachu-partner-cap': 'pikachu-partner',
  'pikachu-starter':     'pikachu-starter',
  'pikachu-world-cap':   'pikachu-world',

  // Eevee
  'eevee-starter': 'eevee-starter',

  // Gmax
  'urshifu-single-strike-gmax': 'urshifu-gmax',
  'toxtricity-amped-gmax': 'toxtricity-gmax',

  // Greninja
  'greninja-battle-bond': 'greninja-bond',

  // Minior — PokeAPI appends -meteor to core forms, @pkmn drops it
  'minior-red-meteor':        'minior-meteor',   // base meteor form
  'minior-orange-meteor':     'minior-orange',
  'minior-yellow-meteor':     'minior-yellow',
  'minior-green-meteor':      'minior-green',
  'minior-blue-meteor':       'minior-blue',
  'minior-indigo-meteor':     'minior-indigo',
  'minior-violet-meteor':     'minior-violet',
  'minior-red':               'minior',          // base core form
};

const GROWTH_RATE_MAP: Record<string, GrowthRate> = {
  'slow':                     'Slow',
  'medium':                   'Medium Fast',
  'fast':                     'Fast',
  'medium-slow':              'Medium Slow',
  'slow-then-very-fast':      'Erratic',
  'fast-then-very-slow':      'Fluctuating',
};

const EGG_GROUP_MAP: Record<string, EggGroup> = {
  'monster':                  'Monster',
  'water1':                   'Water 1',
  'water2':                   'Water 2',
  'water3':                   'Water 3',
  'bug':                      'Bug',
  'flying':                   'Flying',
  'ground':                   'Field',
  'plant':                    'Grass',
  'humanshape':               'Human-Like',
  'mineral':                  'Mineral',
  'indeterminate':            'Amorphous',
  'ditto':                    'Ditto',
  'dragon':                   'Dragon',
  'fairy':                    'Fairy',
  'no-eggs':                  'Undiscovered',
}

// Strip known default-form suffixes so "deoxys-normal" → "deoxys"
function normalizeSlug(slug: string): string {
  for (const suffix of DEFAULT_FORM_SUFFIXES) {
    if (slug.endsWith(suffix)) return slug.slice(0, -suffix.length);
  }
  return slug;
}

export async function buildPokemonSupplement(): Promise<void> {
  const pokemon = await loadJson<Record<string, Pokemon>>('pokemon.json') as Record<string, Pokemon>;

  // Build a map of normalized slug → actual slug in our dataset
  // e.g. "deoxys" → "deoxys-normal"
  const normalizedToSlug = new Map<string, string>();
  for (const slug of Object.keys(pokemon)) {
    normalizedToSlug.set(normalizeSlug(slug), slug);
  }

  const supplements = await fetchSpeciesSupplements();

  let matched = 0;
  let unmatched = 0;

  for (const form of supplements) {
    const pokeapiSlug = slugify(form.name);
    const mappedSlug = POKEAPI_SLUG_MAP[pokeapiSlug] ?? pokeapiSlug;
    const normalizedSlug = normalizeSlug(mappedSlug);
    const entry = pokemon[mappedSlug] ?? pokemon[normalizedSlug];
    let parentEntry;

    if (entry && entry.baseForme) {
      parentEntry = pokemon[entry.baseForme];
    }

    if (!entry) {
      unmatched++;
      await log('supplement:unmatched', pokeapiSlug);
      continue;
    }

    // Per-form fields
    if (form.id != null)              entry.spriteNum = form.id;
    if (form.base_experience != null) entry.baseExp = form.base_experience;
    if (form.height != null)          entry.heightm = form.height / 10;


    // Update baseStats from PokeAPI — corrects stubs that copied base species stats
    const newStats: Partial<StatTable> = {};
    for (const stat of form.pokemonstats) {
      const key = STAT_MAP[stat.stat.name];
      if (key) newStats[key] = stat.base_stat;
    }
    if (Object.keys(newStats).length === 6) {
      const changed: string[] = [];
      for (const [key, val] of Object.entries(newStats)) {
        const existing = entry.baseStats[key as keyof StatTable];
        if (existing !== val) changed.push(`${key}: ${existing} → ${val}`);
      }
      if (changed.length > 0 && entry.baseForme) {
        await logGroup('supplement:stat-update', entry.id, changed);
      }
      entry.baseStats = newStats as StatTable;
    }

    // EV yield
    const evYield: Partial<StatTable> = {};
    for (const stat of form.pokemonstats) {
      if (stat.effort > 0) {
        const key = STAT_MAP[stat.stat.name];
        if (key) evYield[key] = stat.effort;
      }
    }
    if (Object.keys(evYield).length > 0) entry.evYield = evYield;

    // Species-level fields — only apply to the base forme entry
    const species = form.pokemonspecy;
    if (species && !entry.baseForme) {
      const speciesSlug = slugify(species.name);
      const actualSpeciesSlug = normalizedToSlug.get(speciesSlug) ?? speciesSlug;
      const baseEntry = pokemon[actualSpeciesSlug];
      if (baseEntry) {
        if (species.base_happiness != null)     baseEntry.baseFriendship = species.base_happiness;
        if (species.capture_rate != null)       baseEntry.catchRate      = species.capture_rate;
        if (species.hatch_counter != null)      baseEntry.hatchSteps     = (species.hatch_counter + 1) * 255;
        if (species.evolution_chain_id != null) {
          baseEntry.evolutionChain = species.evolution_chain_id as unknown as EvolutionChainId;
        }
        if (species.growthrate?.name) {
          const growthRate = GROWTH_RATE_MAP[species.growthrate.name];
          if (growthRate) baseEntry.growthRate = growthRate;
        } else {
          await log('supplement:missing-growth-rate', species.name);
        }
        if (species.pokemonegggroups) {
          const eggGroups: EggGroup[] = [];
          for (const group of species.pokemonegggroups) {
            const mappedGroup = EGG_GROUP_MAP[group.egggroup.name];
            if (mappedGroup) {
              eggGroups.push(mappedGroup);
            } else {
              await log('supplement:missing-egg-group', group.egggroup.name);
            }
          }
        }
        if (species.pokemonspeciesflavortexts) {
          for (const entry of species.pokemonspeciesflavortexts) {
            baseEntry.flavorTextEntries.push({
              game: slugify(entry.version.name) as GameId,
              text: entry.flavor_text,
            })
          }
        } else {
          await log('supplement:missing-flavor-text', species.name);
        }
        if (species.pokemonspeciesnames) {
          baseEntry.category = species.pokemonspeciesnames[0]!.genus;
        } else if (parentEntry){
          baseEntry.category = parentEntry.category;
        } else {
          await log('supplement:missing-category', species.name);
        }
      }
    }

    matched++;
  }

  await info('supplement', `    matched ${matched} forms  ·  unmatched ${unmatched}`);
  await writeDataFile('pokemon.json', pokemon);
}

/**
 * Merges PokeAPI learnset rows into Showdown-built learnsets in place, one
 * `LearnRecord` per row. Rows whose pokemon has no learnset are returned as
 * `unmatched` slugs, one entry per row.
 */
export function mergeLearnsetSupplement(
  learnsets: Record<string, Learnset>,
  rows: RawLearnsetSupplement[],
): { matched: number; unmatched: string[] } {
  let matched = 0;
  const unmatched: string[] = [];

  for (const supplement of rows) {
    const pokemonSlug = POKEAPI_SLUG_MAP[slugify(supplement.pokemon.name)] ?? slugify(supplement.pokemon.name);
    const moveSlug = slugify(supplement.move.name);

    const learnset = learnsets[pokemonSlug];
    if (!learnset) {
      unmatched.push(pokemonSlug);
      continue;
    }

    if (!learnset.moves[moveSlug as MoveId]) {
      learnset.moves[moveSlug as MoveId] = [];
    }

    const record: LearnRecord = {
      method: supplement.movelearnmethod.name as LearnMethod,
      generation: supplement.versiongroup.generation.id as Generation,
      games: supplement.versiongroup.versions.map(v => slugify(v.name) as GameId),
      versionGroup: supplement.versiongroup.name as VersionGroupName,
    };
    if (supplement.level != null) record.level = supplement.level;

    learnset.moves[moveSlug as MoveId]!.push(record);
    matched++;
  }

  return { matched, unmatched };
}

export async function buildLearnsetSupplement(): Promise<void> {
  const learnsets = await loadJson<Record<string, Learnset>>('learnsets.json');
  const learnsetSupplements = await fetchLearnsetSupplements();

  const { matched, unmatched } = mergeLearnsetSupplement(learnsets, learnsetSupplements);
  for (const slug of unmatched) await log('learnset-supplement:unmatched-pokemon', slug);

  await info('learnset-supplement', `matched: ${matched} learn records, unmatched: ${unmatched.length}`);
  await writeDataFile('learnsets.json', learnsets);
}
