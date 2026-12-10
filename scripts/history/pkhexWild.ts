import type { Finding } from '../pipeline/report';
import { PKHEX_WILD_GAMES, type PkhexWildData, type PkhexWildGame } from './pkhexWildSource';

/** The name this source goes by in reports. */
export const PKHEX_WILD_NAME = 'pkhex-wild';

/** The two coverage states the wild files fill. The shared one is the Paldea file, which serves four games and does not say which. */
export const WILD_COVERAGE = { own: 'species-and-levels', shared: 'species-and-levels-shared' } as const;

interface WildGame {
  /** The version group whose forme roster each shipped forme must be on. */
  group: string;
  /** The games the file's rows are shipped for. */
  versions: readonly string[];
  coverage: (typeof WILD_COVERAGE)[keyof typeof WILD_COVERAGE];
  /** The committed forme map that holds the file's species and form numbers: PKHeX's, or za-textport's for the Z-A files. */
  formes: 'pkhex' | 'za';
}

/**
 * The games each file is shipped for. `bd` and `sp` are two files, one per game. `sv` is one file for Scarlet, Violet and both DLCs: it is shipped for Scarlet and
 * Violet only, as the same rows with the shared state, and for neither DLC, because the file holds no DLC split (only location numbers, whose ranges would be a guess).
 * `hyperspace` is the Hyperspace file of Legends: Z-A, shipped for the Mega Dimension DLC.
 */
export const WILD_GAMES: Readonly<Record<PkhexWildGame, WildGame>> = {
  la: { group: 'legends-arceus', versions: ['legends-arceus'], coverage: WILD_COVERAGE.own, formes: 'pkhex' },
  bd: { group: 'brilliant-diamond-shining-pearl', versions: ['brilliant-diamond'], coverage: WILD_COVERAGE.own, formes: 'pkhex' },
  sp: { group: 'brilliant-diamond-shining-pearl', versions: ['shining-pearl'], coverage: WILD_COVERAGE.own, formes: 'pkhex' },
  sv: { group: 'scarlet-violet', versions: ['scarlet', 'violet'], coverage: WILD_COVERAGE.shared, formes: 'pkhex' },
  za: { group: 'legends-za', versions: ['legends-za'], coverage: WILD_COVERAGE.own, formes: 'za' },
  hyperspace: { group: 'mega-dimension', versions: ['mega-dimension'], coverage: WILD_COVERAGE.own, formes: 'za' },
};

/** The versions that carry a wild index, with the coverage state each one must be curated as. */
export const WILD_VERSIONS: Readonly<Record<string, (typeof WILD_COVERAGE)[keyof typeof WILD_COVERAGE]>> = Object.fromEntries(
  PKHEX_WILD_GAMES.flatMap(game => WILD_GAMES[game].versions.map(version => [version, WILD_GAMES[game].coverage] as const)),
);

/** One row of `indexes/forme-wild-levels/{formeId}.json`. */
export interface WildLevel {
  version: string;
  forme: string;
  minLevel: number;
  maxLevel: number;
}

interface MapEntry { forme: string; national: number; form: number }
/** A committed forme map: the source's national number and form index for each pkdex forme. */
export interface WildFormeMap { entries: readonly MapEntry[] }

export interface WildInput {
  data: PkhexWildData;
  /** `tables/pkhex-formes.json`. */
  pkhexMap: WildFormeMap;
  /** `tables/za-textport-formes.json`. */
  zaMap: WildFormeMap;
  /** Every shipped forme: id and species id. */
  formes: Readonly<Record<string, { id: string; species: string }>>;
  species: Readonly<Record<string, { id: string; num: number }>>;
  /** Each version group's forme roster. */
  rosters: Readonly<Record<string, { formes?: { present: readonly string[] } }>>;
}

export type LeftOutReason = 'no-forme' | 'ambiguous';

export interface WildResult {
  /** Forme id to its rows, in version order. */
  levels: Record<string, WildLevel[]>;
  /** Rows shipped per version. */
  counts: Record<string, number>;
  /** Per file: (species, form) pairs in it, pairs shipped, and pairs left out by reason. */
  files: Record<PkhexWildGame, { pairs: number; shipped: number; left: Record<LeftOutReason, number> }>;
  findings: Finding[];
}

/**
 * Maps a file's (species, form) pairs to pkdex formes and builds the rows. A pair the map has no forme for (a cosmetic form pkdex holds as an appearance, a random-form
 * sentinel, a form the map lacks) is left out and counted. Where one pair names several formes (Genesect with a Drive, Tatsugiri's colours) only the species' default forme
 * is that pair's, and a pair with none is left out as ambiguous. Nothing is guessed.
 */
export function buildWildLevels({ data, pkhexMap, zaMap, formes, species, rosters }: WildInput): WildResult {
  const findings: Finding[] = [];
  const error = (message: string) => findings.push({ severity: 'error', check: 'pkhexwild:rows', message });
  const index = (map: WildFormeMap) => {
    const out = new Map<string, string[]>();
    for (const { forme, national, form } of map.entries) out.set(`${national}:${form}`, [...(out.get(`${national}:${form}`) ?? []), forme]);
    return out;
  };
  const indexes = { pkhex: index(pkhexMap), za: index(zaMap) };
  const levels: Record<string, WildLevel[]> = {};
  const counts: Record<string, number> = {};
  const files = {} as WildResult['files'];

  for (const game of PKHEX_WILD_GAMES) {
    const { group, versions, formes: mapName } = WILD_GAMES[game];
    const roster = new Set(rosters[group]?.formes?.present ?? []);
    const table = data.games[game];
    files[game] = { pairs: table.rows.length, shipped: 0, left: { 'no-forme': 0, ambiguous: 0 } };
    const taken = new Map<string, string>();
    for (const [national, form, minLevel, maxLevel] of table.rows) {
      const candidates = indexes[mapName].get(`${national}:${form}`) ?? [];
      if (candidates.length === 0) { files[game].left['no-forme']++; continue; }
      const defaults = candidates.filter(id => formes[id]?.species === id);
      const forme = candidates.length === 1 ? candidates[0]! : defaults.length === 1 ? defaults[0]! : undefined;
      if (forme === undefined) { files[game].left.ambiguous++; continue; }
      const record = formes[forme];
      if (!record) { error(`${game}: ${forme} is mapped for ${national}:${form} but is no forme`); continue; }
      if (species[record.species]?.num !== national) { error(`${game}: ${forme} maps to national number ${national}, but its species has number ${species[record.species]?.num}`); continue; }
      if (!roster.has(forme)) { error(`${game}: ${national}:${form} is ${forme}, which is not on the ${group} forme roster`); continue; }
      if (taken.has(forme)) { error(`${game}: ${forme} is the forme of both ${taken.get(forme)} and ${national}:${form}`); continue; }
      taken.set(forme, `${national}:${form}`);
      files[game].shipped++;
      for (const version of versions) {
        (levels[forme] ??= []).push({ version, forme, minLevel, maxLevel });
        counts[version] = (counts[version] ?? 0) + 1;
      }
    }
    if (files[game].shipped === 0) error(`${game}: no pair of the file maps to a forme`);
  }
  const order = (version: string) => Object.keys(WILD_VERSIONS).indexOf(version);
  for (const id of Object.keys(levels)) levels[id]!.sort((a, b) => order(a.version) - order(b.version));
  const sorted = Object.fromEntries(Object.keys(levels).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).map(id => [id, levels[id]!]));

  for (const game of PKHEX_WILD_GAMES) {
    const f = files[game];
    findings.push({ severity: 'report', check: 'pkhexwild:left-out', message: `${game}: ${f.pairs} (species, form) pairs, ${f.shipped} shipped, ${f.left['no-forme']} left out with no forme in the map, ${f.left.ambiguous} left out as ambiguous` });
  }
  return { levels: sorted, counts, files, findings };
}
