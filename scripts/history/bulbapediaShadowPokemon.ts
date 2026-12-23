import type { BulbapediaPage } from './bulbapediaSource';
import { squash } from './serebiiSource';

/** One `lop/shadow` row of Bulbapedia's List of Shadow Pokémon: numbers and join keys. `moves` are the moves held when snagged, `purified` the `pure1` to `pure4` moves in order. */
export interface ShadowPokemonRow {
  game: 'colosseum' | 'xd';
  dex: number;
  species: string;
  level: number;
  heartGauge: number;
  catchRate: number;
  moves: { move: string; shadow: boolean }[];
  purified: string[];
}

const GAMES = { Colo: 'colosseum', XD: 'xd' } as const;

/** Splits a template body at its top level `|`, so a pipe inside a link or a nested template stays in its parameter. */
function parameters(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < body.length; i++) {
    const pair = body.slice(i, i + 2);
    if (pair === '[[' || pair === '{{') depth++;
    if (pair === ']]' || pair === '}}') depth--;
    if (body[i] === '|' && depth === 0) {
      out.push(current);
      current = '';
    } else current += body[i];
  }
  out.push(current);
  return out;
}

export function extractShadowPokemon(wikitext: string, where: string): ShadowPokemonRow[] {
  const fail = (why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };
  const int = (value: string | undefined, what: string): number => {
    const n = Number(value?.trim().replace(/,/g, ''));
    return value?.trim() && Number.isInteger(n) && n > 0 ? n : fail(`${what} is ${JSON.stringify(value)}`);
  };
  const rows = wikitext.split('\n').filter(line => line.startsWith('{{lop/shadow|')).map((line): ShadowPokemonRow => {
    const body = line.slice('{{lop/shadow|'.length, line.lastIndexOf('}}')).replace(/<ref[^>]*\/>|<ref[^>]*>.*?<\/ref>/g, '');
    const positional: string[] = [];
    const named = new Map<string, string>();
    for (const parameter of parameters(body)) {
      const m = /^([a-z]+\d?)=(.*)$/.exec(parameter);
      if (m) named.set(m[1]!, m[2]!);
      else positional.push(parameter);
    }
    // dex, species, level, heart gauge, four (move, type) pairs, then the game. A Shadow move has the type `XD`.
    const [dex, species, level, heartGauge] = positional;
    const game = GAMES[positional[12] as keyof typeof GAMES] ?? fail(`the row of ${species} names no game in its 13th parameter`);
    const moves = [4, 6, 8, 10].flatMap(i => (positional[i] ? [{ move: squash(positional[i]!), shadow: positional[i + 1] === 'XD' }] : []));
    return {
      game,
      dex: int(dex?.replace(/S$/, ''), `the national number of ${species}`),
      species: squash(species!),
      level: int(level, `the level of ${species}`),
      heartGauge: int(heartGauge, `the heart gauge of ${species}`),
      catchRate: int(named.get('catchrate'), `the catch rate of ${species}`),
      moves,
      purified: [1, 2, 3, 4].flatMap(n => (named.has(`pure${n}`) ? [squash(named.get(`pure${n}`)!)] : [])),
    };
  });
  if (rows.length < 100) fail(`${rows.length} Shadow Pokémon rows read`);
  return rows;
}

export const SHADOW_POKEMON_PAGE: BulbapediaPage = { title: 'List of Shadow Pokémon', version: 1, extract: extractShadowPokemon };
