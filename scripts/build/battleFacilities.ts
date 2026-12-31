/**
 * The files of `battle-facilities/`: each facility's sets once, and the pools that say which trainers or stages draw from them. Bulbapedia's lists supply the sets,
 * pret checks them where it has the same pool, and supplies the Verdanturf and Fallarbor Battle Tent sets.
 */

import type { BattleFacility, BattleFacilityIndexRow, BattlePyramidItems, FacilityCondition, FacilityIvs, FacilityPool, FacilitySet, FacilityTeam, FacilityTrainer } from '../../src/records';
import type { FacilityListRow, FacilityTable, FacilityTableRow } from '../history/bulbapediaFacilityLists';
import type { FacilityPage } from '../history/bulbapediaFacilityPages';
import type { PretSet, PretTrainer } from '../history/pretFacilities';
import type { PretFacilityData } from '../history/pretFacilitiesSource';
import { checkAgainstPret, compared, EV_SHARE, joiner, keySets, PRET_STATS, setFromRow, trainerPools, type EvShare, type FacilityNames, type ListReading, type TrainerList } from './battleFacilitySets';
import { cellClass, trainerLists, type ClassPage } from './battleFacilityTrainers';
import { idOf } from './trainers';
import type { TrainerContext } from './trainerBattles';

export interface FacilityFileTable {
  files: Record<string, {
    usedBy: BattleFacility['usedBy'];
    coverage: BattleFacility['coverage'];
    /** Each step is `[min, max, value]`; `every` is one value for the whole file. */
    ivs?: { facilities?: string[]; by?: 'trainers' | 'ranks'; steps?: number[][]; every?: number }[];
  }>;
  corrections: { page: string; dex: string; from: string; to: string }[];
  tentClasses?: Record<string, string>;
  /** What the Galar Battle Tower page says in prose about Leon, one rank for each tier's last battle, and about its rental teams. */
  leon: { ranks: number[]; picks: Record<string, number>; always: string; dynamaxes: string };
  rentalDynamaxLevel: number;
  conflicts: string[];
}

export interface FacilityBuildInput {
  pages: readonly (FacilityPage & { title: string })[];
  pret: PretFacilityData;
  names: FacilityNames;
  table: FacilityFileTable;
}

export interface FacilityBuild {
  files: [path: string, value: BattleFacility | BattleFacilityIndexRow[]][];
  findings: string[];
  /** The label of each class slug the files use, for `trainers/classes.json`. */
  classes: Record<string, string>;
}

type Keyed = [key: string, set: FacilitySet];
type Body = Pick<BattleFacility, 'sets' | 'pools'> & Partial<Pick<BattleFacility, 'ivs' | 'apprentices' | 'apprenticeMoves' | 'pyramidItems'>>;

/** pret's constants that name a species in a way no ID does. */
const PRET_SPECIES: Readonly<Record<string, string>> = { nidoran_f: 'nidoran-f', nidoran_m: 'nidoran-m' };

/** pret's form numbers of a species whose sets name one, from 1. A form missing here has no forme. */
const PRET_FORMS: Readonly<Record<string, readonly string[]>> = { wormadam: ['wormadam-sandy', 'wormadam-trash'] };

/** The rank the page writes as `MAX`, above the tenth. */
const MAX_RANK = 11;

/** Moves as older pages and pret write them. pokecrystal tells the move Psychic apart from the type of that name. */
const OLD_MOVES: Readonly<Record<string, string>> = {
  faintattack: 'feint-attack', hijumpkick: 'high-jump-kick', smellingsalt: 'smelling-salts', vicegrip: 'vise-grip', psychicm: 'psychic',
};

const bare = (name: string) => idOf(name).replaceAll('-', '');

/** The names of a facility's sources, read as the trainer pages' names are. */
export function facilityNames(context: TrainerContext, forms: Readonly<Record<string, Pick<FacilitySet, 'forme' | 'appearance'>>>, formeIds: readonly string[]): FacilityNames {
  const byConstant = new Map(formeIds.map(id => [bare(id), id]));
  return {
    forme(cell) {
      const dex = cell.replace(/^0+(?=\d)/, '');
      return forms[dex] ?? context.forme(dex, undefined);
    },
    item: context.item,
    move: name => context.move(OLD_MOVES[bare(name)] ?? name),
    ability: context.ability,
    species(constant, form) {
      const id = PRET_SPECIES[constant] ?? byConstant.get(bare(constant));
      return form ? id && PRET_FORMS[id]?.[form - 1] : id;
    },
  };
}

const fail = (where: string, why: string): never => { throw new Error(`battle facilities: ${where} ${why}`); };
const need = <T>(value: T | undefined, where: string, why: string): T => value ?? fail(where, why);

const L = 'List of Battle ';

export function buildBattleFacilities({ pages, pret, names, table }: FacilityBuildInput): FacilityBuild {
  const findings: string[] = [];
  const classes: Record<string, string> = {};
  const classOf = (label: string) => {
    const id = idOf(label);
    classes[id] ??= label;
    return id;
  };
  const unused = new Set(table.conflicts);
  const recorded = (conflict: string) => unused.delete(conflict) || table.conflicts.includes(conflict);
  const byTitle = new Map(pages.map(page => [page.title, page]));
  const page = (title: string) => need(byTitle.get(title), title, 'was not read');

  const corrected = (title: string, row: FacilityListRow): FacilityListRow => table.corrections
    .filter(c => c.page === title && c.dex === row.dex && row.moves.includes(c.from))
    .reduce((fixed, c) => ({ ...fixed, moves: fixed.moves.map(move => (move === c.from ? c.to : move)) }), row);
  const rowsOf = (title: string) => {
    const found = page(title).rows.map(row => corrected(title, row));
    return found.length > 0 ? found : fail(title, 'lists no set');
  };
  const setsOf = (titles: readonly string[], reading: Omit<ListReading, 'where'> = {}) =>
    titles.flatMap(title => rowsOf(title).map(row => setFromRow(row, names, { ...reading, where: title })));
  const classPages = (base: string): ClassPage[] => pages.filter(p => p.title.startsWith(`${base}/`)).map(p => ({ class: p.title.slice(base.length + 1), rows: p.rows }));
  const tables = (title: string): FacilityTable[] => (page(title).tables.length > 0 ? page(title).tables : fail(title, 'has no trainer table'));
  const cell = (tb: FacilityTable, row: FacilityTableRow, column: string) => row.cells[need(tb.columns.includes(column) ? tb.columns.indexOf(column) : undefined, column, 'is no column')]!;

  const pretCheck = (sets: readonly Keyed[], theirs: readonly PretSet[], share: EvShare, game: string) => {
    const checked = checkAgainstPret(sets, theirs, names, recorded, share, game);
    findings.push(`${game}: ${checked.raised} EVs the page writes as 252 are 255 in the game, ${checked.single} of one trained stat are 254, and ${checked.conflicts.length} recorded conflicts`);
    return checked.keys;
  };

  /** pret's list of each trainer wins where it differs from the page's, and the difference is recorded. */
  const pretTrainerLists = (lists: readonly TrainerList[], theirs: readonly PretTrainer[], keys: readonly string[], game: string): TrainerList[] => lists.map(list => {
    const number = need(list.trainer.number, game, `${list.trainer.name} has no number`);
    const listed = [...new Set(need(theirs[number - 1], game, `has no trainer ${number}`).sets.map(i => keys[i]!))];
    const ours = new Set(list.sets);
    const added = listed.filter(key => !ours.has(key));
    const dropped = list.sets.filter(key => !listed.includes(key));
    if (added.length === 0 && dropped.length === 0) return list;
    const conflict = `${game} trainer ${number}: page only ${dropped.join(' ') || '-'}; pret only ${added.join(' ') || '-'}`;
    if (!recorded(conflict)) fail(conflict, 'is an unrecorded conflict');
    return { trainer: list.trainer, sets: listed };
  });

  const when = (pools: readonly FacilityPool[], condition: FacilityCondition): FacilityPool[] => pools.map(pool => ({ ...pool, when: { ...condition, ...pool.when } }));

  const record = (keyed: readonly Keyed[]) => Object.fromEntries(keyed);
  const allKeys = (keyed: readonly Keyed[]) => keyed.map(([key]) => key);

  /** A facility whose trainers each have a list on their class's page. */
  const listed = (title: string, base: string, keyed: readonly Keyed[], options: { column?: string; anchor?: (a: string) => string; missing?: (name: string) => void; unusedNature?: boolean } = {}) => {
    const { column: name, ...reading } = options;
    return tables(title).map(tb => ({ table: tb, lists: trainerLists(tb, classPages(base), keyed, names, { name, classOf, ...reading }, title) }));
  };

  const crystal = (): Body => {
    const title = `${L}Tower Pokémon in Generation II`;
    const blocks = page(title).blocks;
    const levels = [...Map.groupBy(blocks, row => Number(/^Level (\d+)$/.exec(row.under.at(-1) ?? '')?.[1] ?? fail(title, 'has a Pokémon under no level')))];
    const sets: FacilitySet[] = [];
    const groups = levels.map(([level, rows]) => {
      const own = rows.map(row => {
        const set = setFromRow(corrected(title, row), names, { where: title });
        return { ...set, ...(row.gender && { gender: need(({ male: 'M', female: 'F' } as const)[row.gender.toLowerCase() as 'male' | 'female'], title, `has the gender ${row.gender}`) }) };
      });
      const from = sets.length;
      sets.push(...own);
      return { level, from, count: own.length };
    });
    const keyed = keySets(sets);
    for (const { level, from, count } of groups) {
      const theirs = need(pret.crystal[level / 10 - 1], title, `has level ${level}, which pret has not`);
      const own = keyed.slice(from, from + count);
      if (theirs.length !== own.length) fail(title, `has ${own.length} sets at level ${level}, and pret ${theirs.length}`);
      const keys = pretCheck(own, theirs.map(({ dvs: _dvs, statExperience: _exp, level: _level, ...set }) => set), EV_SHARE.gen3, `crystal level ${level}`);
      const by = new Map(own);
      theirs.forEach((row, i) => Object.assign(by.get(keys[i]!)!, { dvs: row.dvs, statExperience: row.statExperience }));
    }
    const trainers = tables('Battle Tower (Generation II)').flatMap(tb => tb.rows.flatMap(row => row.cells.filter(text => text !== '' && !text.startsWith('File:'))))
      .map((text): FacilityTrainer => {
        const [, cls, name] = /^(.+?) (Van \S+|\S+)$/.exec(text) ?? fail('Battle Tower (Generation II)', `has the trainer ${text}`);
        return { class: classOf(cls!), name: name! };
      });
    return { sets: record(keyed), pools: groups.map(({ level, from, count }) => ({ when: { level }, trainers, sets: allKeys(keyed.slice(from, from + count)) })) };
  };

  const rubySapphire = (): Body => {
    const title = `${L}Tower Pokémon (Ruby and Sapphire)`;
    const trainersPage = `${L}Tower Trainers (Ruby and Sapphire)`;
    const rows = rowsOf(title);
    const keyed = keySets(rows.map(row => setFromRow(row, names, { where: title })));
    const pools: FacilityPool[] = [];
    for (const level of [50, 100] as const) {
      const own = keyed.filter((_, i) => rows[i]!.under.includes(`Level ${level}`));
      pretCheck(own, level === 50 ? pret.ruby.level50 : pret.ruby.level100, EV_SHARE.gen3, `ruby-sapphire level ${level}`);
      const lists = listed(trainersPage, `${L}Tower Trainers in Pokémon Ruby and Sapphire`, own, { anchor: a => `${a}${level}` }).flatMap(t => t.lists);
      pools.push(...when(trainerPools(lists), { level }));
    }
    const ivs: FacilityIvs[] = [];
    for (const tb of tables(trainersPage)) {
      for (const row of tb.rows) {
        const [number, value] = [Number(cell(tb, row, '#')), Number(cell(tb, row, 'IVs'))];
        const last = ivs.at(-1);
        if (last && last.ivs.hp === value && last.trainers!.max === number - 1) last.trainers!.max = number;
        else ivs.push({ trainers: { min: number, max: number }, ivs: everyStat(value) });
      }
    }
    return { sets: record(keyed), pools, ivs };
  };

  /** pret's class of each Frontier trainer, with the class Bulbapedia names for the same number. */
  const tentClasses = new Map<string, string>(Object.entries(table.tentClasses ?? {}));

  const emerald = (): Body => {
    const title = `${L}Frontier Pokémon in Generation III`;
    const keyed = keySets(setsOf([title]));
    const keys = pretCheck(keyed, pret.emerald.sets, EV_SHARE.gen3, 'emerald');
    const position = new Map(keys.map((key, i) => [key, i]));
    const base = `${L}Frontier Trainers in Generation III`;
    const lists = pretTrainerLists(listed(base, base, keyed).flatMap(t => t.lists), pret.emerald.trainers, keys, 'emerald');
    for (const { trainer } of lists) tentClasses.set(pret.emerald.trainers[trainer.number! - 1]!.class, trainer.class!);
    const pools = trainerPools(lists, key => (position.get(key) ?? -1) > pret.emerald.highTier);
    const sets = record(keyed);
    const wild = wildPools();
    const apprentices = page('Apprentice').apprentices.map((row, i) => ({
      number: i + 1, class: classOf(row.class), name: row.name,
      formes: row.dex.map(dex => formeId(dex, 'Apprentice')),
    }));
    return {
      sets: { ...sets, ...wild.sets }, pools: [...pools, ...wild.pools], apprentices, ivs: factoryIvs(pret.emerald.factoryIvs),
      pyramidItems: pyramidItems(),
      apprenticeMoves: pret.emerald.apprenticeMoves.map(move => need(names.move(move), 'apprentice', `may ask about ${move}`)),
    };
  };

  /** The Pyramid's item tables, which pret checks cell by cell. */
  const pyramidItems = (): BattlePyramidItems => {
    const title = 'Battle Pyramid';
    const theirs = pret.emerald.pyramidItems;
    const read = need(page(title).pyramidItems, title, 'has no item table');
    const item = (name: string) => need(names.item(name), title, `lists the unknown item ${name}`);
    const rounds = read.rounds.map(round => round.map(item));
    const same = (a: unknown, b: unknown, what: string) => { if (JSON.stringify(a) !== JSON.stringify(b)) fail(title, `differs from pret in ${what}`); };
    rounds.forEach((round, i) => same(round, rounds[i % theirs.level50.length], `the repeat of round ${i + 1}`));
    const own = rounds.slice(0, theirs.level50.length);
    for (const list of [theirs.level50, theirs.open]) same(own, list.map(round => round.map(item)), 'the items');
    same(read.floors, theirs.floors, 'the floor chances');
    same(read.pickup, theirs.pickup, 'the Pickup chances');
    for (const chances of [...read.floors, read.pickup]) if (chances.reduce((a, b) => a + b, 0) !== 100) fail(title, 'has chances that do not total 100');
    return { rounds: own as BattlePyramidItems['rounds'], floorChances: read.floors, pickupChances: read.pickup, roundsAfterLast: { floor: 'wrap', pickup: 'last' } };
  };

  const formeId = (dex: string, where: string) => {
    const forme = need(names.forme(dex), where, `names ${dex}`);
    return typeof forme === 'string' ? forme : forme.forme;
  };

  /** A wild Pokémon of one level rule: the page's level or range, or how far below the player's it is. */
  const wildSet = (row: FacilityListRow, variant: number, where: string): FacilitySet => {
    const { level: _level, ...set } = setFromRow({ ...row, level: undefined }, names, { where });
    const gender = row.gender === 'male' ? 'M' : row.gender === 'female' ? 'F' : undefined;
    const stated = row.levels ? need(row.levels[variant], where, `${row.name} has no such level`) : { shown: need(row.level, where, `${row.name} has no level`), below: undefined };
    if (stated.below) return { ...set, ...(gender && { gender }), levelBelow: stated.below };
    const [, min, max] = /^(\d+)(?:-(\d+))?$/.exec(stated.shown) ?? fail(where, `${row.name} has the level ${stated.shown}`);
    return { ...set, ...(gender && { gender }), level: max ? { min: Number(min), max: Number(max) } : Number(min) };
  };

  /** The Battle Pyramid's and Battle Pike's Pokémon, one entry of `sets` for each different set and a slot of a pool for each row. */
  const wildPools = () => {
    const seen = new Map<string, string>();
    const count = new Map<string, number>();
    const sets: Record<string, FacilitySet> = {};
    const keyOf = (set: FacilitySet) => {
      const id = JSON.stringify(set);
      const known = seen.get(id);
      if (known) return known;
      const n = (count.get(set.forme) ?? 0) + 1;
      count.set(set.forme, n);
      const key = `${set.forme}-wild-${n}`;
      seen.set(id, key);
      sets[key] = set;
      return key;
    };
    const matches = (set: FacilitySet, row: PretSet) => set.forme === names.species(row.species, row.form)
      && set.moves.toSorted().join() === row.moves.map(move => names.move(move)).toSorted().join();
    const pools: FacilityPool[] = [];
    const pyramidTitle = 'List of wild Pokémon in the Battle Pyramid';
    const rounds = Map.groupBy(page(pyramidTitle).blocks, row => Number(/^Round (\d+)$/.exec(row.under.at(-1) ?? '')?.[1] ?? fail(pyramidTitle, 'has a Pokémon under no round')));
    for (const [variant, level] of ([50, 'open'] as const).entries()) {
      for (const [round, rows] of rounds) {
        const own = rows.map(row => wildSet(row, variant, pyramidTitle));
        const theirs = need(pret.emerald.pyramid.find(p => p.round === round && p.open === (level === 'open')), pyramidTitle, `round ${round} is not in pret`).sets;
        if (own.length !== theirs.length || !theirs.every(row => own.some(set => matches(set, row)))) fail(pyramidTitle, `round ${round} ${level} differs from pret`);
        pools.push({ when: { facility: 'battle-pyramid', level, round }, wild: true, sets: own.map(keyOf) });
      }
    }
    const pike = page('Battle Pike').blocks;
    for (const list of pret.emerald.pike) {
      const [level, heading] = list.open ? ['open' as const, 'Open Level'] : [50, 'Level 50'];
      const rows = pike.filter(row => row.under.at(-1) === heading).map(row => wildSet(row, 0, 'Battle Pike'));
      const own = list.sets.map(row => need(rows.find(set => matches(set, row)), 'Battle Pike', `has no ${row.species} with pret's moves at ${heading}`));
      // Bulbapedia states the chance of each of a list's three slots; pret's code gives the lists.
      pools.push({ when: { facility: 'battle-pike', level, group: list.list }, wild: true, rates: [26, 26, 48], sets: own.map(keyOf) });
    }
    return { sets, pools };
  };

  const tents = (): Body => {
    const sets: Record<string, FacilitySet> = {};
    const pools: FacilityPool[] = [];
    const count = new Map<string, number>();
    const add = (set: FacilitySet) => {
      const n = (count.get(set.forme) ?? 0) + 1;
      count.set(set.forme, n);
      sets[`${set.forme}-${n}`] = set;
      return `${set.forme}-${n}`;
    };
    for (const [tent, { sets: theirs, trainers }] of Object.entries(pret.emerald.tents)) {
      const facility = `${tent}-battle-tent`;
      const keys = theirs.map((row, i) => {
        const where = `${tent} tent set ${i + 1}`;
        const trained = row.trained ?? fail(where, 'is trained in no stat');
        const value = EV_SHARE.gen3(trained.length);
        return add({
          forme: need(names.species(row.species, row.form), where, `has no forme ${row.species}`),
          heldItem: row.item === undefined || row.item === 'none' ? null : need(names.item(row.item), where, `has the item ${row.item}`),
          moves: row.moves.map(move => need(names.move(move), where, `has the move ${move}`)),
          ...(row.nature && { nature: row.nature }),
          evs: Object.fromEntries(trained.map(stat => [need(PRET_STATS[stat], where, `is trained in ${stat}`), value])),
        });
      });
      const lists = trainers.map((trainer, i): TrainerList => {
        const cls = tentClasses.get(trainer.class);
        if (!cls) findings.push(`${tent} tent trainer ${i + 1}: no page names the class ${trainer.class}`);
        return { trainer: { number: i + 1, ...(cls && { class: cls }) }, sets: trainer.sets.map(n => keys[n]!) };
      });
      pools.push(...when(trainerPools(lists), { facility }));
      if (tent !== 'slateport') continue;
      const join = joiner(keys.map(key => [key, sets[key]!]), { strict: true });
      const rental = setsOf(['Battle Tent']).map(set => join(set) ?? add(set));
      pools.push({ when: { facility }, rental: true, sets: rental });
    }
    return { sets, pools };
  };

  /** The Diamond and Pearl Battle Tower, and the Platinum, HeartGold and SoulSilver Battle Frontier. */
  const sinnoh = (setsPage: string, trainersPage: string, base: string, theirs: PretSet[], game: string, reading: Omit<ListReading, 'where'> = {}) => {
    const keyed = keySets(setsOf([`${setsPage}/Group 1`, `${setsPage}/Group 2`], reading));
    const keys = pretCheck(keyed, theirs, EV_SHARE.gen4, game);
    return { keyed, keys, lists: listed(trainersPage, base, keyed, { unusedNature: reading.unusedNature }).flatMap(t => t.lists) };
  };

  const diamondPearl = (): Body => {
    const { keyed, keys, lists } = sinnoh(`${L}Tower Pokémon (Diamond and Pearl)`, `${L}Tower Trainers (Diamond and Pearl)`, `${L}Tower Trainers in Pokémon Diamond and Pearl`,
      pret.diamond.sets, 'diamond-pearl', { unusedNature: true });
    return { sets: record(keyed), pools: trainerPools(pretTrainerLists(lists, pret.diamond.trainers, keys, 'diamond-pearl')) };
  };

  const platinum = (): Body => {
    const base = `${L}Frontier Trainers in Generation IV`;
    const { keyed, keys, lists } = sinnoh(`${L}Frontier Pokémon in Generation IV`, base, base, pret.platinum.sets, 'platinum');
    // HeartGold's trainers are numbered as the page numbers them; Platinum's are in no such order, so theirs are found by the name in the file's name.
    const norm = (list: readonly string[]) => [...new Set(list)].sort().join(' ');
    const absent = lists.filter(({ trainer, sets }) => {
      const suffix = `_${idOf(trainer.name!).replaceAll('-', '_')}`;
      return !pret.platinum.trainers.some(t => t.file!.endsWith(suffix) && norm(t.sets.map(i => keys[i]!)) === norm(sets));
    });
    if (absent.length > 0) fail(base, `${absent.length} lists differ from pret's Platinum trainer of that name, such as ${absent[0]!.trainer.name}`);
    return { sets: record(keyed), pools: trainerPools(pretTrainerLists(lists, pret.heartgold.trainers, keys, 'heartgold-soulsilver')) };
  };

  const hall = (): Body => {
    const title = `${L}Hall Pokémon`;
    const rows = rowsOf(title);
    const keyed = keySets(rows.map(row => setFromRow(row, names, { where: title })));
    pretCheck(keyed, pret.platinum.hall, EV_SHARE.gen4, 'hall');
    const groups = Map.groupBy(keyed.map(([key], i) => [key, Number(/^Group (\d+)$/.exec(rows[i]!.under.at(-1) ?? '')?.[1] ?? fail(title, 'has a set under no group'))] as const), ([, group]) => group);
    return { sets: record(keyed), pools: [...groups].map(([group, own]) => ({ when: { group }, sets: own.map(([key]) => key) })) };
  };

  const subway = (): Body => {
    const keyed = keySets(setsOf([`${L}Subway Pokémon`]));
    const base = `${L}Subway Trainers`;
    const pools = listed(base, base, keyed).flatMap(({ table: tb, lists }) => when(trainerPools(lists), { course: courseOf(tb, base) }));
    return { sets: record(keyed), pools };
  };

  const courseOf = (tb: FacilityTable, where: string) => (/^(Normal|Super) Course/.exec(tb.under.at(-1) ?? '')?.[1] ?? fail(where, 'has a table under no course')).toLowerCase();

  const maison = (): Body => {
    const keyed = keySets(setsOf([`${L}Maison Pokémon`, `${L}Maison Pokémon/Super`]));
    const base = `${L}Maison Trainers`;
    // The two pairs of games give one list to trainers of different names.
    const pools = listed(base, base, keyed, { column: 'XY' }).flatMap(({ table: tb, lists }) => {
      const course = courseOf(tb, base);
      const renamed = lists.map(({ trainer, sets }) => {
        const row = need(tb.rows.find(r => cell(tb, r, 'XY') === trainer.name), base, `lost ${trainer.name}`);
        return { trainer: { ...trainer, name: cell(tb, row, 'ORAS') }, sets };
      });
      return [...when(trainerPools(lists), { course, games: ['x', 'y'] }), ...when(trainerPools(renamed), { course, games: ['omega-ruby', 'alpha-sapphire'] })];
    });
    return { sets: record(keyed), pools };
  };

  const tree = (): Body => {
    const agency = 'Battle Agency';
    const bosses = rowsOf(agency);
    const keyed = keySets([...setsOf([`${L}Tree Pokémon`]), ...bosses.map(row => setFromRow(row, names, { where: agency }))]);
    const main = keyed.slice(0, -bosses.length);
    const own = keyed.slice(-bosses.length);
    const base = `${L}Tree Trainers`;
    const pools = trainerPools(listed(base, base, main).flatMap(t => t.lists));
    const stages: [heading: string, condition: FacilityCondition][] = [
      ['Before starting Episode RR', { before: 'episode-rr' }], ['After starting Episode RR', { after: 'episode-rr' }], ['Episode RR', { after: 'episode-rr', battles: { min: 1 } }],
    ];
    const boss = stages.map(([heading, condition]) => {
      const sets = own.filter((_, i) => bosses[i]!.under.at(-1) === heading).map(([key]) => key);
      return { when: { facility: 'battle-agency', ...condition }, sets: sets.length > 0 ? sets : fail(agency, `has no set under ${heading}`) };
    });
    if (boss.reduce((n, pool) => n + pool.sets.length, 0) !== own.length) fail(agency, 'has a set under an unknown heading');
    return { sets: record(keyed), pools: [...pools, ...boss] };
  };

  const royal = (): Body => {
    const keyed = keySets(setsOf([`${L}Royal Dome Pokémon`]));
    const base = `${L}Royal Dome Trainers`;
    const pools = listed(base, base, keyed).flatMap(({ table: tb, lists }) => ['Normal', 'Super', 'Hyper', 'Master'].flatMap(rank => {
      const ticked = new Set(tb.rows.filter(row => cell(tb, row, rank) !== '').map(row => cell(tb, row, 'Name')));
      return when(trainerPools(lists.filter(list => ticked.has(list.trainer.name!))), { course: rank.toLowerCase() });
    }));
    return { sets: record(keyed), pools };
  };

  /** Each tier's roster is a pool of its own: Leon is one known opponent, but his sets are those of the whole Tower. */
  const leonPools = (keyed: readonly Keyed[]): FacilityPool[] => {
    const title = 'Battle Tower (Galar)';
    const join = joiner(keyed);
    const sets = new Map(keyed);
    const tiers = [...Map.groupBy(rowsOf(title), row => row.under.at(-1)!)];
    const { ranks, picks, always, dynamaxes } = table.leon;
    if (tiers.length !== ranks.length) fail(title, `has ${tiers.length} rosters for Leon`);
    return tiers.map(([tier, rows], i) => {
      const own = rows.map(row => {
        const theirs = setFromRow(row, names, { where: title });
        // The join leaves out nature and EVs, which may differ from tier to tier. The list writes a Pokémon that Gigantamaxes under that forme, and Leon's page under its species.
        const wanted = { forme: theirs.forme, moves: theirs.moves, heldItem: theirs.heldItem };
        const key = need(join(wanted) ?? (theirs.forme === always ? join({ ...wanted, forme: dynamaxes as FacilitySet['forme'] }) : undefined), `${title} ${tier} ${row.name}`, 'is no set of the Tower');
        const ours = sets.get(key)!;
        for (const field of ['evs', 'nature', 'heldItem'] as const) {
          if (compared(ours[field]) === compared(theirs[field])) continue;
          const conflict = `leon ${tier}: ${field} of ${key}`;
          if (!recorded(conflict)) fail(conflict, 'is an unrecorded conflict');
        }
        return key;
      });
      const brought = need(own.find(key => [always, dynamaxes].includes(sets.get(key)!.forme)), `${title} ${tier}`, `has no ${always}`);
      // The last tier's rank never advances, and Leon comes back every tenth win.
      const last = i === ranks.length - 1;
      return {
        trainers: [{ class: classOf('Pokémon Trainer'), name: 'Leon', ranks: { min: ranks[i]!, max: ranks[i]! }, battles: [last ? { every: 10 } : { last: 'only' as const }], dynamaxes: [dynamaxes] }],
        picks, always: [brought], sets: own,
      };
    });
  };

  const rentals = (): { sets: Record<string, FacilitySet>; pool: FacilityPool } => {
    const title = 'Battle Tower (Galar)';
    const sets: Record<string, FacilitySet> = {};
    const teams = [...Map.groupBy(page(title).blocks.filter(row => row.under.includes('Rental teams')), row => row.under.at(-1)!)].map(([name, rows]) => ({
      name,
      sets: rows.map(row => {
        const set = setFromRow(row, names, { where: title });
        const gender = row.gender === 'male' ? 'M' as const : row.gender === 'female' ? 'F' as const : undefined;
        const key = `${set.forme}-rental-${Object.values(sets).filter(s => s.forme === set.forme).length + 1}`;
        sets[key] = { ...set, ...(gender && { gender }), dynamaxLevel: table.rentalDynamaxLevel };
        return key;
      }),
    }));
    if (teams.length === 0) fail(title, 'lists no rental team');
    return { sets, pool: { rental: true, teams } };
  };

  const swordShield = (): Body => {
    const keyed = keySets(setsOf([`${L}Tower Pokémon in Pokémon Sword and Shield`]));
    const base = `${L}Tower Trainers in Pokémon Sword and Shield`;
    const missing: string[] = [];
    const pools = listed(base, base, keyed, { missing: name => missing.push(name) }).flatMap(({ table: tb, lists }) => trainerPools(lists.map(({ trainer, sets }) => {
      const row = need(tb.rows.find(r => cell(tb, r, 'Name') === trainer.name && cell(tb, r, 'Trainer class') !== ''), base, `lost ${trainer.name}`);
      const dynamaxes = cell(tb, row, 'Dynamax Band').split(/,\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+|\s*\/\s*/).filter(Boolean).map(name => need(names.species(name), base, `Dynamaxes ${name}`));
      const rank = (column: string) => {
        const text = cell(tb, row, column);
        if (text === 'MAX') return MAX_RANK;
        return /^\d+$/.test(text) ? Number(text) : fail(base, `has the rank ${text}`);
      };
      return { trainer: { ...trainer, ranks: { min: rank('Min Rank'), max: rank('Max Rank') }, ...(dynamaxes.length > 0 && { dynamaxes }) }, sets };
    })));
    findings.push(`sword-shield: no page lists the sets of ${missing.length} trainers: ${missing.join(', ')}`);
    const rented = rentals();
    return { sets: { ...record(keyed), ...rented.sets }, pools: [...pools, ...leonPools(keyed), rented.pool] };
  };

  const restricted = (): Body => {
    const keyed = keySets(setsOf(['List of Restricted Sparring Pokémon']));
    return { sets: record(keyed), pools: [{ sets: allKeys(keyed) }] };
  };

  const reverie = (): Body => {
    const title = 'List of Eternal Battle Reverie Pokémon';
    const rows = rowsOf(title);
    const keyed = keySets(rows.map(row => setFromRow(row, names, { where: title })));
    const groups = Map.groupBy(keyed.map(([key], i) => [key, rows[i]!.under.join(' > ')] as const), ([, heading]) => heading);
    const pools = [...groups].map(([heading, own]): FacilityPool => {
      const [, min, max, open, type] = /Battles (?:(\d+) to (\d+)|(\d+)\+) > (Single|Multi) Battles$/.exec(heading) ?? fail(title, `has sets under ${heading}`);
      return { when: { battleType: type!.toLowerCase() as 'single' | 'multi', battles: open ? { min: Number(open) } : { min: Number(min), max: Number(max) } }, sets: own.map(([key]) => key) };
    });
    return { sets: record(keyed), pools };
  };

  /** Brilliant Diamond and Shining Pearl's trainers each bring one of their fixed teams; in Master Class Double Battles two trainers bring two Pokémon each. */
  const bdsp = (): Body => {
    const base = `${L}Tower Trainers in Pokémon Brilliant Diamond and Shining Pearl`;
    const doubles = `${base}/Master Class Double Battles`;
    const sets: Record<string, FacilitySet> = {};
    const seen = new Map<string, string>();
    const count = new Map<string, number>();
    const keyOf = (row: FacilityListRow, where: string) => {
      const set = setFromRow(row, names, { where });
      const id = JSON.stringify(set);
      const known = seen.get(id);
      if (known) return known;
      const n = (count.get(set.forme) ?? 0) + 1;
      count.set(set.forme, n);
      const key = `${set.forme}-${n}`;
      seen.set(id, key);
      sets[key] = set;
      return key;
    };
    const condition = (team: string, where: string): FacilityCondition => {
      const [, master, type, stage] = /^(Master Class )?(?:(Single|Double) Battles)? ?(?:Set (\d))?:? ?Team \w+$/.exec(team) ?? fail(where, `has the team ${team}`);
      return {
        ...(master && { course: 'master-class' }),
        ...(type && { battleType: type.toLowerCase() as 'single' | 'double' }),
        ...(stage && { battles: { min: (Number(stage) - 1) * 7 + 1, max: Number(stage) * 7 } }),
      };
    };
    const pairs = new Map<string, FacilityTrainer[]>();
    for (const tb of tables(doubles)) {
      for (const row of tb.rows) {
        // The first row carries the header over it, and a class is written with its sex.
        const [first, a, second, b] = row.cells.slice(-4).map(text => text.replace('†', '')) as [string, string, string, string];
        pairs.set(`${a} ${b}`, [{ class: classOf(cellClass(first)), name: a }, { class: classOf(cellClass(second)), name: b }]);
      }
    }
    const pools: FacilityPool[] = [];
    for (const source of pages.filter(p => p.title.startsWith(`${base}/`) && p.title !== doubles)) {
      const paired = source.title.startsWith(`${doubles}/`);
      const groups = Map.groupBy(source.rows, row => JSON.stringify([row.trainers ?? fail(source.title, 'has a team under no trainer'), row.team ?? fail(source.title, 'has a set in no team')]));
      const teams = new Map<string, FacilityPool & { teams: FacilityTeam[] }>();
      for (const [group, rows] of groups) {
        const [named, team] = JSON.parse(group) as [string[], string];
        const where = `${source.title} ${named.join(' and ')} ${team}`;
        // The page lists one pair the game can never pick: one trainer twice.
        if (paired && named[0] === named[1]) continue;
        const trainers = paired
          ? need(pairs.get(named.join(' ')), where, 'is no pair of the index')
          : named.map(name => ({ class: classOf(source.title.slice(base.length + 1)), name }));
        const keys = rows.map(row => keyOf(row, source.title));
        if (paired && keys.length !== 4) fail(where, `has ${keys.length} Pokémon for two trainers`);
        const when = condition(team, where);
        const id = JSON.stringify([trainers, when]);
        const pool: FacilityPool & { teams: FacilityTeam[] } = teams.get(id) ?? { ...(Object.keys(when).length > 0 && { when }), trainers, teams: [] };
        pool.teams.push(paired ? { sets: keys.slice(0, 2), secondSets: keys.slice(2) } : { sets: keys });
        teams.set(id, pool);
      }
      pools.push(...teams.values());
    }
    return { sets, pools };
  };

  // Emerald comes before its tents, which take their trainers' classes from the Frontier's.
  const bodies: [id: string, build: () => Body][] = [
    ['battle-tower-crystal', crystal], ['battle-tower-ruby-sapphire', rubySapphire], ['battle-frontier-emerald', emerald], ['battle-tents-emerald', tents],
    ['battle-tower-diamond-pearl', diamondPearl], ['battle-frontier-platinum-hgss', platinum], ['battle-hall', hall], ['battle-subway', subway], ['battle-maison', maison],
    ['battle-tower-bdsp', bdsp], ['battle-tree', tree], ['battle-royal-dome', royal], ['battle-tower-sword-shield', swordShield], ['restricted-sparring', restricted], ['eternal-battle-reverie', reverie],
  ];
  const files: FacilityBuild['files'] = [];
  const index: BattleFacilityIndexRow[] = [];
  for (const [id, build] of bodies) {
    const { usedBy, coverage, ivs: stated } = need(table.files[id], id, 'is not in tables/battle-facilities.json');
    const body = build();
    const ivs = [...(statedIvs(stated) ?? []), ...(body.ivs ?? [])];
    files.push([`battle-facilities/${id}.json`, { id, usedBy, coverage, ...body, ...(ivs.length > 0 && { ivs }) } as BattleFacility]);
    index.push({ id, usedBy, sets: Object.keys(body.sets).length, coverage } as BattleFacilityIndexRow);
  }
  if (unused.size > 0) fail([...unused][0]!, 'is recorded and no longer found');
  files.push(['battle-facilities/index.json', index]);
  return { files, findings, classes };
}

/**
 * The Emerald Battle Factory's rows, from its table of a first and a last trainer's IVs by round of seven battles. The game counts the round from the Battle
 * Tower's Level 50 streak. The round after the table's last reads past it and gives random IVs, so it has no row; later rounds use the last.
 */
export function factoryIvs(table: readonly (readonly [number, number])[]): FacilityIvs[] {
  const row = (min: number, max: number | undefined, value: number): FacilityIvs => ({
    facility: 'battle-factory', streakOf: 'battle-tower', battles: { min, ...(max !== undefined && { max }) }, ivs: everyStat(value),
  });
  const rounds = table.flatMap(([first, last], i) => (first === last ? [row(i * 7 + 1, i * 7 + 7, first)] : [row(i * 7 + 1, i * 7 + 6, first), row(i * 7 + 7, i * 7 + 7, last)]));
  return [...rounds, row((table.length + 1) * 7 + 1, undefined, table.at(-1)![0])];
}

const everyStat = (value: number) => ({ hp: value, atk: value, def: value, spa: value, spd: value, spe: value });

function statedIvs(blocks: FacilityFileTable['files'][string]['ivs']): FacilityIvs[] | undefined {
  return blocks?.flatMap(({ facilities, by, steps, every }) => (facilities ?? [undefined]).flatMap(facility => {
    const rows = every === undefined ? steps!.map(([min, max, value]) => ({ [by!]: { min: min!, max: max! }, ivs: everyStat(value!) })) : [{ ivs: everyStat(every) }];
    return rows.map(row => ({ ...(facility && { facility }), ...row }) as FacilityIvs);
  }));
}
