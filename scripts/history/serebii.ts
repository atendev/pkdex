import { z } from 'zod';
import type { Finding } from '../pipeline/report';
import { ARCEUS_CRIT_MOVES, squash, type SerebiiArceusCrit, type SerebiiArceusMove, type SerebiiData, type SerebiiHeldRow } from './serebiiSource';

/** The name this source goes by in comparisons and conflict entries. */
export const SEREBII_NAME = 'serebii';

/** The one version group the pages describe. */
export const SEREBII_GROUP = 'legends-arceus';

/** The attacks page lists exactly the Legends: Arceus move roster. A list of another length is a new page layout. */
export const ARCEUS_MOVE_ROWS = 177;

/**
 * The wild held item lists: each page's games, its version group (for the roster check) and the rows it had when the check was written. A list of another length is a new page layout.
 * The Sword and Shield list is for those two games only: it names no species of The Isle of Armor or The Crown Tundra (the highest number on it is 879), so those two games have no row.
 */
export const HELD_PAGES = {
  bdsp: { games: ['brilliant-diamond', 'shining-pearl'], group: 'brilliant-diamond-shining-pearl', rows: 172 },
  sv: { games: ['scarlet', 'violet'], group: 'scarlet-violet', rows: 43 },
  swsh: { games: ['sword', 'shield'], group: 'sword-shield', rows: 217 },
} as const;
export type HeldPage = keyof typeof HELD_PAGES;
export const SEREBII_HELD_GAMES: readonly string[] = Object.values(HELD_PAGES).flatMap(p => p.games);

/** The Legends: Z-A wild zone list and the Legends: Arceus mass outbreak list, with the games they describe and the rows they had when the check was written. */
export const ZONE_PAGES = {
  za: { game: 'legends-za', kind: 'wild-zone', zones: 20 },
  arceus: { game: 'legends-arceus', kind: 'mass-outbreak', zones: 5 },
} as const;

/**
 * The three maps of area pages: the games each is shipped for and the version group whose forme roster each forme must be on. A page does not say which version a
 * Pokémon is in unless the map's own exclusive layers do; a Pokémon in neither is shipped for both games of the map.
 */
export const PLACE_GAMES = {
  paldea: { games: ['scarlet', 'violet'], group: 'scarlet-violet' },
  kitakami: { games: ['the-teal-mask-scarlet', 'the-teal-mask-violet'], group: 'the-teal-mask' },
  terarium: { games: ['the-indigo-disk-scarlet', 'the-indigo-disk-violet'], group: 'the-indigo-disk' },
} as const;

/** The committed name map: join keys the page spells differently from pkdex. */
const MapSchema = z.object({
  /** A move's join key to its pkdex id. */
  moves: z.record(z.string().regex(/^[a-z0-9]+$/), z.object({ id: z.string().min(1), reason: z.string().min(1) }).strict()),
  /** An item's join key to the PokeAPI name of the item, where the page spells it differently from pkdex (the item resolves through the crosswalk from there). */
  items: z.record(z.string().regex(/^[a-z0-9]+$/), z.object({ name: z.string().min(1), reason: z.string().min(1) }).strict()),
  /** Held item rows that are not read, as `<page>:<species key>`, with the reason. A listed row that is not on the page fails the check, so an entry cannot go stale. */
  heldSkip: z.record(z.string().regex(/^(bdsp|sv|swsh):[a-z0-9]+(-[a-z]+)?$/), z.string().min(1)),
  /** A held item list row with a form icon: `<national number>-<the icon's suffix>` to the pkdex forme it is. A form is never guessed: an entry is needed for every one, and an entry no row uses fails. */
  heldForms: z.record(z.string().regex(/^\d+-[a-z]+$/), z.object({ forme: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), reason: z.string().min(1) }).strict()),
  /** A zone key of the Legends: Arceus outbreak page to the zone id pkdex ships, and the one of its page. */
  zones: z.record(z.string().regex(/^[a-z0-9]+$/), z.object({ id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), reason: z.string().min(1) }).strict()),
  /** A species list entry of an area page with a form: `<national number>:<the page's form number>` to the pkdex forme it is. A form is never guessed: an entry is needed for every one. */
  placeForms: z.record(z.string().regex(/^\d+:\d+$/), z.object({ forme: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), reason: z.string().min(1) }).strict()),
  /** The same for the fixed spawns and the Tera battles, which carry no form number: `<national number>-<the sprite's suffix>` to the pkdex forme. */
  placeTags: z.record(z.string().regex(/^\d+-[a-z]+$/), z.object({ forme: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), reason: z.string().min(1) }).strict()),
}).strict();
export const SerebiiNamesSchema = MapSchema;
export type SerebiiNames = z.infer<typeof MapSchema>;

/** What the page gives for one move: power and accuracy as pkdex writes them. A move with no power has none; a move that never misses has `'always'`. */
export interface ArceusMoveValues {
  power: number | undefined;
  accuracy: number | 'always';
}

/** The key of a held list row in `heldSkip`: the page and the species' join key, with `-<suffix>` for a row with a form icon. */
export const heldRowKey = (page: HeldPage, row: SerebiiHeldRow): string => `${page}:${row.key}${row.tag === undefined ? '' : `-${row.tag}`}`;

/**
 * The percent-to-stage rule for the Legends: Arceus base critical hit rate (ticket 114). The standard style's rate in percent, as the page writes it, to pkdex's `critRatio`,
 * which is `@pkmn`'s: the critical-hit stage plus one (1 is the base stage). Stage 0 is 1 in 24 (4.17), stage 1 is 1 in 8 (12.5). The page gives no other rate for the 153 moves read, and
 * a rate that is not in the table fails the build, so a stage 2 (50) or an always-critical move (100, which pkdex holds as ratio 1 with no flag) needs a decision and not a guess.
 * A status move shows None, which Sword and Shield's own block shows for every status move too, and pkdex holds a status move at ratio 1.
 */
export const CRIT_RATIO_OF_PERCENT: Readonly<Record<string, number>> = { '4.17': 1, '12.5': 2 };
export const critRatioOf = (percent: number | null, category: string): number | undefined =>
  percent === null ? (category === 'status' ? 1 : undefined) : CRIT_RATIO_OF_PERCENT[String(percent)];

const byKey = (ids: Iterable<string>): Map<string, string> => new Map([...ids].map(id => [squash(id), id] as const));

/** The parsed pages with the committed name map. */
export class Serebii {
  private readonly moveByKey: Map<string, string>;
  private readonly rows = new Map<string, SerebiiArceusMove>();
  private readonly crits = new Map<string, SerebiiArceusCrit>();

  constructor(readonly data: SerebiiData, readonly names: SerebiiNames, moveIds: Iterable<string>) {
    this.moveByKey = byKey(moveIds);
    for (const row of data.arceus.moves) {
      const id = this.moveId(row.key);
      if (id !== undefined) this.rows.set(id, row);
    }
    for (const row of data.arceus.crit) {
      const id = this.moveId(row.key);
      if (id !== undefined) this.crits.set(id, row);
    }
  }

  moveId(key: string): string | undefined {
    return this.names.moves[key]?.id ?? this.moveByKey.get(key);
  }

  /** The PokeAPI item name a held item key maps to by the committed table, or `undefined` when the key joins by its own spelling. */
  itemName(key: string): string | undefined {
    return this.names.items[key]?.name;
  }

  /**
   * The held items one of a page's games gives a forme: the rows of the page whose species key is the forme's own and whose national number is the
   * species'. A row with a form icon goes to the forme `heldForms` names for its number and suffix, and to no other. A skipped row (`heldSkip`) gives none. A forme that is not
   * named by a row never matches, because the page names species only.
   */
  heldItems(formeId: string, num: number, game: string): { item: string; rarity: number }[] {
    const page = (Object.keys(HELD_PAGES) as HeldPage[]).find(p => (HELD_PAGES[p].games as readonly string[]).includes(game));
    if (page === undefined) return [];
    const key = squash(formeId);
    return this.data.heldItems[page]
      .filter(r => r.dex === num && this.names.heldSkip[heldRowKey(page, r)] === undefined && (r.tag === undefined ? r.key === key : this.names.heldForms[`${r.dex}-${r.tag}`]?.forme === formeId))
      .flatMap(r => r.items);
  }

  /** The page's per-move row for a move of `ARCEUS_CRIT_MOVES`, or `undefined`. */
  critRow(id: string): SerebiiArceusCrit | undefined {
    return this.crits.get(id);
  }

  /**
   * The `critRatio` of a Legends: Arceus move from its per-move page (`CRIT_RATIO_OF_PERCENT`), or `undefined` when the page has no row, the row's type or category disagrees with the
   * shipped one or with the attacks page's row (it then describes a different move than the record does, as for `arceus`), or the rate has no entry in the rule.
   */
  arceusCrit(id: string, shipped: { type?: unknown; category?: unknown }): number | undefined {
    const row = this.rows.get(id);
    const crit = this.crits.get(id);
    if (!row || !crit || row.type !== shipped.type || row.category !== shipped.category || crit.type !== row.type || crit.category !== row.category) return undefined;
    return critRatioOf(crit.arceus, crit.category);
  }

  /** The page's row for a move, or `undefined` when it lists none. */
  row(id: string): SerebiiArceusMove | undefined {
    return this.rows.get(id);
  }

  /**
   * Power and accuracy for a Legends: Arceus move, or `undefined` when the page has no row or the row cannot be trusted for this record: its type or
   * category disagrees with the shipped one, so it describes a different move than the record does (ADR 0005, 2026-12-10).
   */
  arceus(id: string, shipped: { type?: unknown; category?: unknown }): ArceusMoveValues | undefined {
    const row = this.rows.get(id);
    if (!row || row.type !== shipped.type || row.category !== shipped.category) return undefined;
    return { power: row.power === 0 ? undefined : row.power, accuracy: row.accuracy === 101 ? 'always' : row.accuracy };
  }
}

type Fields = Readonly<Record<string, unknown>>;

export interface SerebiiCheckInput {
  serebii: Serebii;
  /** Every shipped record, after history: the effective value of a group is its overlay's value, else the record's. */
  moves: Readonly<Record<string, { id: string; num?: number; type?: unknown; category?: unknown; power?: unknown; accuracy?: unknown; pp?: unknown; history?: Record<string, Fields> }>>;
  /** The Legends: Arceus move roster, `presence/legends-arceus.json`. */
  roster: ReadonlySet<string>;
  /** PKHeX's PP of a Legends: Arceus move by move number. */
  pkhexPp(moveNum: number): number | undefined;
  /** Whether a comparison between two values is allowed by an entry of `exceptions/history-conflicts.json`. */
  allows(key: string): boolean;
}

export interface SerebiiChecked {
  findings: Finding[];
  /** What the pages give that the shipped values do not, and which are excused. Counted in the report. */
  disagreements: { group: string; id: string; field: string; serebii: unknown; shipped: unknown; excused: boolean }[];
}

const effective = (record: SerebiiCheckInput['moves'][string], field: 'type' | 'category'): unknown => {
  const overlay = record.history?.[SEREBII_GROUP];
  return overlay && field in overlay ? overlay[field] : record[field];
};

/**
 * `serebii:names`: every move the attacks page names resolves to a pkdex move, and the page has the length it had when the check was written.
 * `serebii:roster`: the attacks page lists exactly the Legends: Arceus move roster, no move more and none fewer.
 * `serebii:mastery`: where the move mastery page also gives a move's standard power and accuracy, they equal the attacks page's.
 * `serebii:pp`: the page's PP equals PKHeX's table. PKHeX is the game's own table and wins; a difference is a warning unless recorded.
 * `serebii:conflict`: the page's type or category differs from the shipped value. The page is community compiled, so the shipped value wins and
 * the page's power and accuracy for that move are not read. A warning unless `exceptions/history-conflicts.json` records it.
 */
export function checkSerebii({ serebii, moves, roster, pkhexPp, allows }: SerebiiCheckInput): SerebiiChecked {
  const findings: Finding[] = [];
  const disagreements: SerebiiChecked['disagreements'] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const warn = (check: string, message: string) => findings.push({ severity: 'warn', check, message });

  for (const [key, entry] of Object.entries(serebii.names.moves)) if (!moves[entry.id]) error('serebii:names', `the move name ${key} maps to ${entry.id}, which is no move`);
  const listed = new Set<string>();
  for (const row of serebii.data.arceus.moves) {
    const id = serebii.moveId(row.key);
    if (id === undefined || !moves[id]) error('serebii:names', `the attacks page names "${row.key}", which has no pkdex move, and no entry in tables/serebii-names.json`);
    else listed.add(id);
  }
  if (serebii.data.arceus.moves.length !== ARCEUS_MOVE_ROWS) error('serebii:names', `the attacks page lists ${serebii.data.arceus.moves.length} moves, not ${ARCEUS_MOVE_ROWS}`);

  for (const id of roster) if (!listed.has(id)) error('serebii:roster', `${id} is on the Legends: Arceus roster and not on the attacks page`);
  for (const id of listed) if (!roster.has(id)) error('serebii:roster', `${id} is on the attacks page and not on the Legends: Arceus roster`);

  const attacks = new Map(serebii.data.arceus.moves.map(m => [m.key, m]));
  for (const mastery of serebii.data.arceus.mastery) {
    const row = attacks.get(mastery.key);
    if (!row) error('serebii:mastery', `the move mastery page names "${mastery.key}", which the attacks page does not list`);
    else if (row.power !== mastery.power || row.accuracy !== mastery.accuracy) error('serebii:mastery', `${mastery.key}: the attacks page has power ${row.power} and accuracy ${row.accuracy}, the move mastery page ${mastery.power} and ${mastery.accuracy}`);
  }

  for (const id of listed) {
    const record = moves[id];
    const row = serebii.row(id);
    if (!record || !row) continue;
    const pp = typeof record.num === 'number' ? pkhexPp(record.num) : undefined;
    if (pp !== undefined && pp !== row.pp) {
      const excused = allows(`move:${id}:pp:${SEREBII_GROUP}`);
      disagreements.push({ group: SEREBII_GROUP, id, field: 'pp', serebii: row.pp, shipped: pp, excused });
      if (!excused) warn('serebii:pp', `move:${id}:pp:${SEREBII_GROUP}: the page lists ${row.pp}, PKHeX's table ${pp}. PKHeX is used: record it in exceptions/history-conflicts.json`);
    }
    for (const [field, value] of [['type', row.type], ['category', row.category]] as const) {
      const shipped = effective(record, field);
      if (shipped === value) continue;
      const excused = allows(`move:${id}:${field}:${SEREBII_GROUP}`);
      disagreements.push({ group: SEREBII_GROUP, id, field, serebii: value, shipped, excused });
      if (!excused) warn('serebii:conflict', `move:${id}:${field}:${SEREBII_GROUP}: the page lists ${value}, pkdex ships ${JSON.stringify(shipped)}. Not overridden: record it in exceptions/history-conflicts.json`);
    }
  }
  return { findings, disagreements };
}

export interface SerebiiHeldCheckInput {
  serebii: Serebii;
  /** Every forme: its species. */
  formes: Readonly<Record<string, { species: string }>>;
  /** Every species: its national number. */
  species: Readonly<Record<string, { num: number }>>;
  /** Each version group's rosters, `presence/{group}.json`. */
  presence: Readonly<Record<string, { formes?: { present?: readonly string[]; unknown?: readonly string[] } }>>;
}

/**
 * The chances a row of a list may carry, where the game's own table limits them. Brilliant Diamond and Shining Pearl read 50 and 5, the file's two item slots. Sword and Shield read 50, 5
 * and 100, its three item slots (50, 5 and a guaranteed one). A row that merges two slots reads another number and is skipped. Scarlet and Violet's table has no item slots, so it has no limit.
 */
const HELD_CHANCES: Readonly<Partial<Record<HeldPage, ReadonlySet<number>>>> = { bdsp: new Set([5, 50]), swsh: new Set([5, 50, 100]) };

/**
 * `serebii:held-rows`: each wild held item list has the length it had when the check was written.
 * `serebii:held-names`: every row names a forme of pkdex whose species has the row's national number (a row with a form icon, the forme `heldForms` maps its number and suffix to), or is a skipped row; a skipped row is on its page, and a form entry is used.
 * `serebii:held-roster`: the forme is on the roster of the page's version group, so a list that "includes Pokémon not obtainable" cannot give a forme the game lacks.
 * `serebii:held-chance`: a row of a list with limits (`HELD_CHANCES`) reads one of them. Any other chance needs a skip entry.
 * `serebii:held-items`: an item name map entry names an item that a page lists.
 */
export function checkSerebiiHeld({ serebii, formes, species, presence }: SerebiiHeldCheckInput): Finding[] {
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const formeByKey = new Map(Object.keys(formes).map(id => [squash(id), id] as const));
  const listedItems = new Set<string>();
  const usedForms = new Set<string>();
  for (const page of Object.keys(HELD_PAGES) as HeldPage[]) {
    const { rows, group } = HELD_PAGES[page];
    const list: readonly SerebiiHeldRow[] = serebii.data.heldItems[page];
    if (list.length !== rows) error('serebii:held-rows', `the ${page} held item list has ${list.length} rows, not ${rows}`);
    const roster = new Set([...(presence[group]?.formes?.present ?? []), ...(presence[group]?.formes?.unknown ?? [])]);
    const seen = new Set<string>();
    for (const row of list) {
      const skip = heldRowKey(page, row);
      seen.add(skip);
      for (const i of row.items) listedItems.add(i.item);
      if (serebii.names.heldSkip[skip] !== undefined) continue;
      let id: string | undefined;
      if (row.tag === undefined) id = formeByKey.get(row.key);
      else {
        const formKey = `${row.dex}-${row.tag}`;
        usedForms.add(formKey);
        id = serebii.names.heldForms[formKey]?.forme;
        if (id === undefined) { error('serebii:held-names', `${page}: "${row.key}" (#${row.dex}) has the form icon "${row.tag}", which has no entry ${formKey} in heldForms of tables/serebii-names.json`); continue; }
        if (formes[id] === undefined) { error('serebii:held-names', `${page}: heldForms ${formKey} names ${id}, which is no forme`); continue; }
      }
      const num = id === undefined ? undefined : species[formes[id]!.species]?.num;
      if (id === undefined || num !== row.dex) { error('serebii:held-names', `${page}: "${row.key}" (#${row.dex}) has no pkdex forme with that name and number${id === undefined ? '' : `, ${id} is #${num}`}`); continue; }
      if (!roster.has(id)) error('serebii:held-roster', `${page}: ${id} is not on the ${group} forme roster`);
      const allowed = HELD_CHANCES[page];
      if (allowed) for (const i of row.items) if (!allowed.has(i.rarity)) error('serebii:held-chance', `${page}: ${row.key} lists ${i.item} at ${i.rarity}%, not ${[...allowed].join(' or ')}`);
    }
    for (const skip of Object.keys(serebii.names.heldSkip)) if (skip.startsWith(`${page}:`) && !seen.has(skip)) error('serebii:held-names', `heldSkip has ${skip}, which is not on the ${page} list`);
  }
  for (const key of Object.keys(serebii.names.heldForms)) if (!usedForms.has(key)) error('serebii:held-names', `heldForms has ${key}, which no held item list row uses`);
  for (const key of Object.keys(serebii.names.items)) if (!listedItems.has(key)) error('serebii:held-items', `the item map has ${key}, which no held item list names`);
  return findings;
}

export interface SerebiiCritCheckInput {
  serebii: Serebii;
  /** Every move: its type and category as shipped. */
  moves: Readonly<Record<string, { id: string; type?: unknown; category?: unknown }>>;
  /** The Sword and Shield move roster, `presence/sword-shield.json`. */
  swshRoster: ReadonlySet<string>;
  /** The `critRatio` of a move in Sword and Shield as `@pkmn` gives it (the Generation 8 value with the group's mod), or `undefined` when it has none there. */
  swshCritRatio(id: string): number | undefined;
}

export interface SerebiiCritChecked {
  findings: Finding[];
  /** Rows whose Sword and Shield block was compared with `@pkmn`'s Generation 8 value, and how many agreed (all of them, or the build fails). */
  verified: number;
  /** Rows whose Arceus rate differs from their Sword and Shield rate: the move changed in the game. */
  changed: string[];
}

/**
 * `serebii:crit-rows`: the per-move pages are exactly `ARCEUS_CRIT_MOVES`, each a move of the attacks page, with the type and category of that page's row.
 * `serebii:crit-percent`: every rate is in `CRIT_RATIO_OF_PERCENT`, and a None is on a status move. A rate outside the rule fails the build and nothing is filled by a guess.
 * `serebii:crit-rule`: for every move that Sword and Shield has, the rule applied to the page's Sword and Shield block equals `@pkmn`'s Generation 8 `critRatio`. One miss is an error, because
 * then the rule is not known to read the page right, so the same rule is not trusted for the Arceus block.
 */
export function checkSerebiiCrit({ serebii, moves, swshRoster, swshCritRatio }: SerebiiCritCheckInput): SerebiiCritChecked {
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const rows = serebii.data.arceus.crit;
  if (rows.length !== ARCEUS_CRIT_MOVES.length) error('serebii:crit-rows', `${rows.length} per-move pages, not ${ARCEUS_CRIT_MOVES.length}`);
  const keys = new Set(ARCEUS_CRIT_MOVES.map(squash));
  let verified = 0;
  const changed: string[] = [];
  for (const row of rows) {
    const id = serebii.moveId(row.key);
    const list = id === undefined ? undefined : serebii.row(id);
    if (!keys.has(row.key)) error('serebii:crit-rows', `the per-move page "${row.key}" is not on the move list`);
    if (id === undefined || !moves[id] || !list) { error('serebii:crit-rows', `the per-move page "${row.key}" has no pkdex move on the attacks page`); continue; }
    if (row.type !== list.type || row.category !== list.category) error('serebii:crit-rows', `${id}: the per-move page has type ${row.type} and category ${row.category}, the attacks page ${list.type} and ${list.category}`);
    for (const [where, percent] of [['Arceus', row.arceus], ['Sword and Shield', row.swsh]] as const) {
      if (percent !== null && CRIT_RATIO_OF_PERCENT[String(percent)] === undefined) error('serebii:crit-percent', `${id}: the ${where} block has a base critical hit rate of ${percent}%, which the rule has no entry for`);
    }
    if (row.arceus === null && row.category !== 'status') error('serebii:crit-percent', `${id}: the Arceus block says None for a ${row.category} move`);
    if (row.swsh !== row.arceus) changed.push(id);
    if (!swshRoster.has(id)) continue;
    const expected = swshCritRatio(id);
    const got = critRatioOf(row.swsh, String(moves[id]!.category));
    if (got === undefined || got !== (expected ?? 1)) error('serebii:crit-rule', `${id}: the rule reads the Sword and Shield block (${row.swsh === null ? 'None' : `${row.swsh}%`}) as critRatio ${got}, @pkmn's Generation 8 value is ${expected ?? 1}`);
    else verified++;
  }
  return { findings, verified, changed };
}
