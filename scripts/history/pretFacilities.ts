/**
 * pret's battle facility tables (ADR 0005, 2026-12-27): sets, which trainer draws from which, wild Pokémon and the moves an apprentice may ask about. Constant names
 * are kept without their prefix, for the build to join to IDs. Trainer names and speech are not read.
 */

export interface PretSet {
  species: string;
  moves: string[];
  item?: string;
  nature?: string;
  /** The stats the set is trained in, in pret's order of names. */
  trained?: string[];
  level?: number;
  /** For a Battle Pike Pokémon: how far below the player's level it is. */
  levelDelta?: number;
  form?: number;
  dvs?: Record<'atk' | 'def' | 'spe' | 'special', number>;
  statExperience?: Record<'hp' | 'atk' | 'def' | 'spe' | 'special', number>;
}

export interface PretTrainer {
  /** pret's class, as its constant or number. It may only pick a class Bulbapedia names. */
  class: string;
  /** Positions in the facility's list of sets, from 0. */
  sets: number[];
  /** Platinum's file of the trainer, whose name ends in theirs: a join key. */
  file?: string;
}

const fail = (where: string, why: string): never => { throw new Error(`pret ${where}: ${why}`); };

const bare = (constant: string, prefix: string): string => constant.replace(prefix, '').toLowerCase();

const uncommented = (text: string): string => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');

/** The body of the braced initializer of the array `name`. */
function arrayBody(text: string, name: string, where: string): string {
  const start = new RegExp(`\\b${name}\\s*(?:\\[[^\\]]*\\]\\s*)+=\\s*\\{`).exec(text) ?? fail(where, `no array ${name}`);
  let depth = 1;
  let i = start.index + start[0].length;
  const from = i;
  for (; i < text.length && depth > 0; i++) depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0;
  if (depth > 0) fail(where, `${name} is not closed`);
  return text.slice(from, i - 1);
}

/** The outermost `{…}` entries of an array body, each with its `[KEY]` where it has one. */
function entries(body: string): { key?: string; fields: Map<string, string> }[] {
  const out: { key?: string; fields: Map<string, string> }[] = [];
  let depth = 0;
  let from = 0;
  let key: string | undefined;
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '{') {
      if (depth++ === 0) {
        key = /\[\s*(\w+)\s*\]\s*=\s*$/.exec(body.slice(from, i))?.[1];
        from = i + 1;
      }
    } else if (body[i] === '}' && --depth === 0) {
      const inner = body.slice(from, i);
      // A field's value runs to the next field; speech and names are braced or called, and are never asked for.
      const fields = new Map([...inner.matchAll(/\.(\w+)\s*=\s*(\{[^}]*\}|[^,{}]+)/g)].map(m => [m[1]!, m[2]!.trim()] as const));
      out.push({ ...(key && { key }), fields });
      from = i + 1;
    }
  }
  return out;
}

const list = (braced: string): string[] => braced.replace(/[{}\\]/g, ' ').split(',').map(s => s.trim()).filter(Boolean);

const moves = (braced: string): string[] => list(braced).filter(m => m !== 'MOVE_NONE').map(m => bare(m, 'MOVE_'));

const field = (fields: Map<string, string>, name: string, where: string): string => fields.get(name) ?? fail(where, `an entry has no ${name}`);

const EV_FLAGS = /F_EV_SPREAD_(\w+)/g;

/** A `FacilityMon` array of Emerald, the frontier's or a tent's, in order, with the constant of each entry. */
export function emeraldSets(text: string, name: string): { key: string; set: PretSet }[] {
  const where = `pokeemerald ${name}`;
  return entries(arrayBody(uncommented(text), name, where)).map(({ key, fields }) => ({
    key: key ?? fail(where, 'an entry has no constant'),
    set: {
      species: bare(field(fields, 'species', where), 'SPECIES_'),
      moves: moves(field(fields, 'moves', where)),
      item: bare(field(fields, 'itemTableId', where), 'BATTLE_FRONTIER_ITEM_'),
      nature: bare(field(fields, 'nature', where), 'NATURE_'),
      trained: [...field(fields, 'evSpread', where).matchAll(EV_FLAGS)].map(m => m[1]!.toLowerCase()),
    },
  }));
}

/** The `#define`d lists of a header, and a way to expand a list's items through them, arguments included. */
function defines(text: string): (items: string) => string[] {
  const macros = new Map<string, { params: string[]; body: string }>();
  for (const [, name, params, body] of text.matchAll(/^#define\s+(\w+)(?:\(([^)]*)\))?[ \t]*\\\n((?:.*\\\n)*.*)/gm)) {
    macros.set(name!, { params: params ? list(params) : [], body: body! });
  }
  const expand = (items: string): string[] => [...items.replace(/\\/g, ' ').matchAll(/([\w#-]+)(?:\s*\(([^)]*)\))?/g)].flatMap(([, name, args]) => {
    const macro = macros.get(name!);
    if (!macro) return [name!];
    const values = list(args ?? '');
    return expand(macro.params.reduce((body, param, i) => body.replace(new RegExp(`(?:##)?\\b${param}\\b(?:##)?`, 'g'), values[i]!), macro.body));
  });
  return expand;
}

/** The trainers of Emerald's Battle Frontier or of a tent. `lists` is the header that holds their set lists, and `keys` the constants of the facility's sets. */
export function emeraldTrainers(trainers: string, lists: string, name: string, keys: readonly string[]): PretTrainer[] {
  const where = `pokeemerald ${name}`;
  const text = uncommented(lists);
  const expand = defines(text);
  const position = new Map(keys.map((k, i) => [k, i] as const));
  return entries(arrayBody(uncommented(trainers), name, where)).map(({ fields }) => {
    const monSet = field(fields, 'monSet', where);
    const sets = expand(arrayBody(text, monSet, where))
      .filter(item => item !== '-1' && item !== '0xFFFF')
      .map(item => position.get(item) ?? fail(where, `${monSet} names ${item}`));
    return { class: bare(field(fields, 'facilityClass', where), 'FACILITY_CLASS_'), sets };
  });
}

/** The Battle Pyramid's wild Pokémon, round by round. `name` is one round's array. */
export function emeraldPyramid(text: string): { round: number; open: boolean; sets: PretSet[] }[] {
  return [...uncommented(text).matchAll(/\bs(Level50|OpenLevel)WildMons_Round(\d+)\s*\[\]/g)].map(match => {
    const name = `s${match[1]}WildMons_Round${match[2]}`;
    const where = `pokeemerald ${name}`;
    return {
      round: Number(match[2]),
      open: match[1] === 'OpenLevel',
      sets: entries(arrayBody(uncommented(text), name, where)).map(({ fields }) => ({
        species: bare(field(fields, 'species', where), 'SPECIES_'),
        moves: moves(field(fields, 'moves', where)),
        level: Number(field(fields, 'lvl', where)),
      })),
    };
  });
}

/** The Battle Pyramid's item tables, with the chances of each floor and of Pickup worked out from the game's running totals. */
export function emeraldPyramidItems(source: string): { level50: string[][]; open: string[][]; floors: number[][]; pickup: number[] } {
  const text = uncommented(source);
  const body = (name: string) => arrayBody(text, name, `pokeemerald ${name}`);
  const rounds = (name: string) => [...body(name).matchAll(/\{(\s*ITEM_[^{}]*)\}/g)].map(row => [...row[1]!.matchAll(/ITEM_(\w+)/g)].map(m => m[1]!.toLowerCase()));
  const share = (totals: readonly number[]) => totals.map((total, i) => total - (totals[i - 1] ?? 0));
  const floors: number[][] = [];
  for (const [, total, slot] of body('sPickupItemSlots').matchAll(/\{\s*(\d+),\s*(\d+)\s*\}/g)) {
    if (slot === '0') floors.push([]);
    floors.at(-1)![Number(slot)] = Number(total);
  }
  // The last floor entry of a slot the floor never gives is left out, so its total is the one before.
  const whole = floors.map(floor => share(Array.from({ length: 10 }, (_, i) => floor.slice(0, i + 1).findLast(n => n !== undefined) ?? 0)));
  const pickup = share([...body('sPickupPercentages').matchAll(/\d+/g)].map(Number));
  return { level50: rounds('sPickupItemsLvl50'), open: rounds('sPickupItemsLvlOpen'), floors: whole, pickup };
}

/** The Battle Pike's wild Pokémon. `list` is the number of the array, from 1 to 4, one for each step of the streak. */
export function emeraldPike(source: string): { list: number; open: boolean; sets: PretSet[] }[] {
  const text = uncommented(source);
  return [...text.matchAll(/\bs(Lvl50|LvlOpen)_Mons(\d+)\s*\[\]/g)].map(match => {
    const name = `s${match[1]}_Mons${match[2]}`;
    const where = `pokeemerald ${name}`;
    return {
      list: Number(match[2]),
      open: match[1] === 'LvlOpen',
      sets: entries(arrayBody(text, name, where)).map(({ fields }) => ({
        species: bare(field(fields, 'species', where), 'SPECIES_'),
        moves: moves(field(fields, 'moves', where)),
        levelDelta: Number(field(fields, 'levelDelta', where)),
      })),
    };
  });
}

/** The IVs of the Battle Factory's opponents by round: an ordinary trainer's, then the round's last. */
export function emeraldFactoryIvs(source: string): [number, number][] {
  const where = 'pokeemerald sFixedIVTable';
  const body = /\bsFixedIVTable\s*\[\]\[2\]\s*=\s*\{([\s\S]*?)\};/.exec(uncommented(source))?.[1] ?? fail(where, 'no array');
  return [...body.matchAll(/\{\s*(\d+),\s*(\d+)\s*\}/g)].map(m => [Number(m[1]), Number(m[2])]);
}

/** The moves an apprentice of Emerald may ask about. */
export function emeraldApprenticeMoves(text: string): string[] {
  const body = arrayBody(uncommented(text), 'sValidApprenticeMoves', 'pokeemerald sValidApprenticeMoves');
  return [...body.matchAll(/\[MOVE_(\w+)\]\s*=\s*TRUE/g)].map(m => m[1]!.toLowerCase());
}

/** Ruby's Battle Tower sets of one level. */
export function rubySets(text: string, name: string): PretSet[] {
  const where = `pokeruby ${name}`;
  return entries(arrayBody(uncommented(text), name, where)).map(({ fields }) => ({
    species: bare(field(fields, 'species', where), 'SPECIES_'),
    moves: moves(field(fields, 'moves', where)),
    item: bare(field(fields, 'heldItem', where), 'BATTLE_TOWER_ITEM_'),
    nature: bare(field(fields, 'nature', where), 'NATURE_'),
    trained: [...field(fields, 'evSpread', where).matchAll(EV_FLAGS)].map(m => m[1]!.toLowerCase()),
  }));
}

/** Crystal's Battle Tower: ten level groups of 21 sets. A group is a tenth level. */
export function crystalSets(asm: string): PretSet[][] {
  const where = 'pokecrystal parties.asm';
  const groups = asm.split(/^; BattleTowerMons group \d+$/m).slice(1);
  if (groups.length !== 10) fail(where, `${groups.length} level groups`);
  return groups.map(group => group.split(/^\tdb (?=\w+\n\tdb \w+\n\tdb [\w, ]+\n\tdw)/m).slice(1).map(block => {
    const lines = block.split('\n').map(line => line.replace(/;.*/, '').trim()).filter(Boolean);
    const statExp = lines.filter(line => line.startsWith('bigdw')).slice(0, 5).map(line => Number(line.split(/\s+/)[1]));
    const dvs = /^dn (\d+), (\d+), (\d+), (\d+)$/.exec(lines.find(line => line.startsWith('dn ')) ?? '') ?? fail(where, `${lines[0]} has no DVs`);
    const level = lines.map(line => /^db (\d+)$/.exec(line)?.[1]).filter(v => v !== undefined);
    const [hp, atk, def, spe, special] = statExp as [number, number, number, number, number];
    return {
      species: lines[0]!.toLowerCase(),
      item: lines[1]!.replace(/^db /, '').toLowerCase().replace(/^no_item$/, 'none'),
      moves: lines[2]!.replace(/^db /, '').split(',').map(m => m.trim()).filter(m => m !== 'NO_MOVE' && m !== '0').map(m => m.toLowerCase()),
      // Happiness stands before the level: the last bare number is the level.
      level: Number(level.at(-1)),
      dvs: { atk: Number(dvs[1]), def: Number(dvs[2]), spe: Number(dvs[3]), special: Number(dvs[4]) },
      statExperience: { hp, atk, def, spe, special },
    };
  }));
}

/** One set file of Platinum's frontier (`res/trainers/frontier/pokemon/`). */
export function platinumSet(json: string): PretSet {
  const raw = JSON.parse(json) as { species: string; moves: string[]; evFlags: Record<string, boolean>; nature: string; item: string; form: number };
  return {
    species: bare(raw.species, 'SPECIES_'),
    moves: moves(raw.moves.join(',')),
    item: bare(raw.item, 'ITEM_'),
    nature: bare(raw.nature, 'NATURE_'),
    trained: Object.entries(raw.evFlags).flatMap(([stat, on]) => (on ? [stat] : [])),
    ...(raw.form !== 0 && { form: raw.form }),
  };
}

/** The set names of one trainer file of Platinum's frontier. */
export function platinumTrainer(json: string): { class: string; sets: string[] } {
  const raw = JSON.parse(json) as { class: string; availableSets: string[] };
  return { class: bare(raw.class, 'TRAINER_CLASS_'), sets: raw.availableSets };
}

/** The names of the numbers a Generation 4 set record holds, as bare constants. */
export interface PretNumbers {
  species(n: number): string;
  moves(n: number): string;
  items(n: number): string;
  natures(n: number): string;
}

const EV_BITS = ['hp', 'attack', 'defense', 'speed', 'special_attack', 'special_defense'] as const;

/** A set of the Generation 4 archives, 16 bytes: species, four moves, a byte of EV flags, a nature, an item and a form. */
export function binarySet(bytes: Uint8Array, names: PretNumbers, where: string): PretSet {
  if (bytes.byteLength < 16) fail(where, `${bytes.byteLength} bytes`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const form = view.getUint16(14, true);
  return {
    species: names.species(view.getUint16(0, true)),
    moves: [2, 4, 6, 8].map(at => view.getUint16(at, true)).filter(n => n !== 0).map(n => names.moves(n)),
    item: names.items(view.getUint16(12, true)),
    nature: names.natures(view.getUint8(11)),
    trained: EV_BITS.filter((_, bit) => view.getUint8(10) & (1 << bit)),
    ...(form !== 0 && { form }),
  };
}

/** A trainer of the Generation 4 archives (Diamond's `btdtr`, HeartGold's `a/2/0/2`): class, count, then set numbers, two bytes each. */
export function binaryTrainer(bytes: Uint8Array, where: string): PretTrainer {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint16(2, true);
  if (4 + 2 * count > bytes.byteLength) fail(where, `${count} sets in ${bytes.byteLength} bytes`);
  return { class: String(view.getUint16(0, true)), sets: Array.from({ length: count }, (_, i) => view.getUint16(4 + 2 * i, true)) };
}

/** The members of a NARC archive, as HeartGold stores its tables. */
export function narcMembers(bytes: Uint8Array, where: string): Uint8Array[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (magic(0) !== 'NARC' || magic(16) !== 'BTAF') fail(where, 'not a NARC archive');
  const files = view.getUint32(24, true);
  const names = 16 + view.getUint32(20, true);
  const data = names + view.getUint32(names + 4, true) + 8;
  return Array.from({ length: files }, (_, i) => bytes.subarray(data + view.getUint32(28 + 8 * i, true), data + view.getUint32(32 + 8 * i, true)));
}
