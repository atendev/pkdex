/**
 * Reads the trainer tables (`Trainerentry`) and team blocks (`Party`, `Pokémon`) of one Bulbapedia page into numbers and join keys. Headings and tooltip notes are
 * kept as short keys for the condition table. A block that cannot be read is counted by reason, so nothing is dropped without being listed.
 */

import trainerPages from '../../tables/trainer-pages.json';
import type { BulbapediaPage } from './bulbapediaSource';

/** One value of a cell and the tooltip note it holds under. */
export interface Value {
  v: string;
  note?: string;
}

export interface TrainerMonRow {
  dex: string;
  form?: string;
  gender?: Value[];
  level?: Value[];
  item?: Value[];
  ability?: string;
  moves?: string[];
  tera?: string;
  shadow?: true;
  shiny?: true;
}

export interface TrainerRow {
  class: string;
  name: string;
  /** Tooltip notes on the name, such as a rematch number. */
  notes?: string[];
  prize: Value[];
  mons: TrainerMonRow[];
}

export interface TrainerBlock {
  /** `row` is a line of a location table, `party` a team block. */
  kind: 'row' | 'party';
  /** The headings the block stands under, outermost first. */
  headings: string[];
  game?: string;
  location?: string;
  caption?: string;
  /** Set for a row under a `Rematch` divider of its table. */
  rematch?: true;
  /** The floor the divider over a row states, as in `2F`. */
  floor?: number;
  /** For a team of a list that one is drawn from: how many Pokémon the trainer brings, by the battle type the page names. */
  picks?: Partial<Record<'single' | 'double' | 'rotation' | 'triple', number>>;
  /** For such a team: the name of the Pokémon always sent out first. */
  leads?: string;
  /** Two for a team block of two people. */
  trainers: TrainerRow[];
}

export interface TrainerPage {
  blocks: TrainerBlock[];
  skipped: Record<string, number>;
}

/** The longest key the prose guard of the extract lets through. */
const KEY_LENGTH = 40;

interface Template {
  start: number;
  name: string;
  positional: string[];
  named: Map<string, string>;
}

function splitArguments(body: string): string[] {
  const out = [''];
  let depth = 0;
  for (const token of body.split(/(\{\{|\}\}|\[\[|\]\]|\|)/)) {
    if (token === '{{' || token === '[[') depth++;
    else if (token === '}}' || token === ']]') depth--;
    if (token === '|' && depth === 0) out.push('');
    else out[out.length - 1] += token;
  }
  return out.map(a => a.trim());
}

/** Every template of the wikitext, in the order they open. */
function templates(wikitext: string): Template[] {
  const open: number[] = [];
  const found: { start: number; body: string }[] = [];
  for (const match of wikitext.matchAll(/\{\{|\}\}/g)) {
    if (match[0] === '{{') { open.push(match.index); continue; }
    const start = open.pop();
    if (start !== undefined) found.push({ start, body: wikitext.slice(start + 2, match.index) });
  }
  return found.sort((a, b) => a.start - b.start).map(({ start, body }) => {
    const [name, ...rest] = splitArguments(body);
    const positional: string[] = [];
    const named = new Map<string, string>();
    for (const argument of rest) {
      const match = /^([A-Za-z0-9_-]+)\s*=([\s\S]*)$/.exec(argument);
      if (match) named.set(match[1]!, match[2]!.trim());
      else positional.push(argument);
    }
    return { start, name: name!.toLowerCase(), positional, named };
  });
}

/** A footnote stands inside the cell it is on, and is no part of its value. */
const withoutNotes = (text: string): string => text.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref\b[^>]*\/>|<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '');

/** Wiki markup down to the words a reader sees. */
export function plainText(text: string): string {
  let out = withoutNotes(text).replace(/&nbsp;|&#8239;/g, ' ').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/'{2,}/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  for (let previous = ''; previous !== out;) {
    previous = out;
    out = out.replace(/\{\{([^{}]*)\}\}/g, (_, body: string) => {
      const [name, ...rest] = body.split('|').map(a => a.trim());
      const key = name!.toLowerCase();
      // The sign of the money, and the day a trainer calls, are no part of a prize.
      if (/dollar/.test(key) || key === 'dotw') return '';
      if (key === 'tt' || key.startsWith('color') || key === 'dl') return rest[1] ?? rest[0] ?? '';
      if (key === 'game2') return rest.join(' ');
      if (key === 'game' || key === 'g' || key === 'gen') return rest[0] ?? '';
      // A setting of a template, such as `evolved=no`, is not what it shows.
      return rest.findLast(a => !/^\w+=/.test(a)) ?? name!;
    });
  }
  return out.replace(/\s+/g, ' ').trim();
}

/** A string the condition and join tables can key on: short and free of sentence breaks. */
export const key = (text: string): string => plainText(text).replace(/[{}<>]|\[\[|\]\]/g, '').replace(/([.!?]) /g, '$1').slice(0, KEY_LENGTH).trim();

/** A cell as its values: `{{tt|36|Second rematch}}/{{tt|38|Third rematch}}` is two, each with its note. A tooltip of `*` is a note on the value before it. */
export function cell(text: string): Value[] {
  const out: Value[] = [];
  // A small line under a value is a note on it, as a tooltip is.
  let rest = withoutNotes(text).replace(/(?:<br\s*\/?>\s*)?<small>([\s\S]*?)<\/small>/gi, '{{tt|*|$1}}').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '')
    // A superscript marks the games a value holds in.
    .replace(/\{\{sup[^|{}]*\|([^{}]*)\}\}/gi, '{{tt|*|$1}}').trim();
  const tooltip = /\{\{tt\|((?:[^{}|]|\{\{(?:[^{}]|\{\{[^{}]*\}\})*\}\})*)\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}/g;
  let last = 0;
  const bare = (piece: string) => {
    // A slash inside a template's name does not split.
    for (const part of piece.split(/\/(?![^{}]*\}\})/)) {
      const v = key(part);
      if (v) out.push({ v });
    }
  };
  // N/A is one value, not two.
  rest = rest.replace(/N\/A/g, 'NA');
  for (const match of rest.matchAll(tooltip)) {
    bare(rest.slice(last, match.index));
    last = match.index + match[0].length;
    const [, shown, note] = match;
    if (shown!.trim() === '*') {
      const previous = out.at(-1);
      // A second note on one value is another case it holds in.
      if (previous?.note !== undefined) out.push({ v: previous.v, note: key(note!) });
      else if (previous) previous.note = key(note!);
      else out.push({ v: '', note: key(note!) });
    } else out.push({ v: key(shown!), note: key(note!) });
  }
  bare(rest.slice(last));
  return out;
}

const DEX = /^\d{1,4}([A-Z]{0,2}|-[A-Za-z' -]+)?$/;

function mon(dex: string, gender: string, level: string, item: string): TrainerMonRow {
  const out: TrainerMonRow = { dex: dex.replace(/^0+/, '') };
  const genders = cell(gender);
  const levels = cell(level);
  const items = cell(item).filter(i => i.v !== 'None');
  if (genders.length > 0) out.gender = genders;
  if (levels.length > 0) out.level = levels;
  if (items.length > 0) out.item = items;
  // A star beside the level marks a shiny Pokémon in a table row.
  if (/\{\{shinystar/i.test(level)) out.shiny = true;
  return out;
}

/** A link's target tells pages of one name apart, as in `Silver (game)`; the words after the name are no part of it. */
const unqualified = (text: string): string => text.replace(/ \([^)]*\)?$/, '');

/** The name cell: the name, and the tooltips on it. */
function named(text: string): { name: string; notes?: string[] } {
  const values = cell(text);
  const notes = values.flatMap(v => v.note ?? []);
  const name = [...new Set(values.map(v => unqualified(v.v)).filter(Boolean))].join('/');
  return notes.length > 0 ? { name, notes } : { name };
}

/** The people of a location table's name cell: `Jill{{sup/3|RuSa}}/Paula{{sup/3|E}}` is one person in some games and another in the rest. */
function namedByGame(text: string): { name: string; notes?: string[] }[] {
  const values = cell(text);
  const names = new Set(values.map(v => v.v));
  if (names.size < 2 || !values.every(({ v, note }) => v && note && /^[A-Za-z]{1,4}$/.test(note))) return [named(text)];
  return [...names].map(name => ({ name: unqualified(name), notes: values.filter(({ v }) => v === name).map(({ note }) => note!) }));
}

/**
 * One `Trainerentry` line: sprite, class, name, prize, count, then number, species, gender, level and item for each Pokémon. Trailing cells may be left out.
 * Gives the reason as a string where the line does not have that form.
 */
function entry({ positional }: Template): TrainerRow[] | string {
  const [, cls, nameCell, prize, count, ...rest] = positional;
  if (!/^\d$/.test(count ?? '')) return 'row without a Pokémon count';
  const size = Number(count);
  if (rest.slice(size * 5).some(extra => extra !== '' && extra !== 'None')) return 'row with more Pokémon than its count';
  const mons: TrainerMonRow[] = [];
  for (let i = 0; i < size; i++) {
    const [dex = '', , gender = '', level = '', item = ''] = rest.slice(i * 5, i * 5 + 5);
    if (!DEX.test(dex)) return 'row with an unreadable Pokémon number';
    mons.push(mon(dex, gender, level, item));
  }
  return namedByGame(nameCell!).map(person => ({ class: unqualified(key(cls!)), ...person, prize: cell(prize!), mons }));
}

/** One `Trainerentry/master` line: a single Pokémon with its moves. */
function masterEntry({ positional }: Template): TrainerRow[] | string {
  const [, cls, nameCell, dex = '', , gender = '', level = '', ...moves] = positional;
  if (!DEX.test(dex)) return 'master row with an unreadable Pokémon number';
  const known = moves.filter((_, i) => i % 2 === 1).map(key).filter(Boolean);
  return [{ class: unqualified(key(cls!)), ...named(nameCell!), prize: [], mons: [{ ...mon(dex, gender, level, ''), moves: known }] }];
}

function partyMon({ named: args }: Template): TrainerMonRow | string {
  const dex = plainText(args.get('ndex') ?? '');
  if (!DEX.test(dex)) return 'team with an unreadable Pokémon number';
  const out = mon(dex, args.get('gender') ?? '', args.get('level') ?? '', args.get('held') ?? '');
  const form = key(args.get('form') ?? '');
  const ability = key(args.get('ability') ?? '');
  const tera = key(args.get('tera') ?? '');
  const moves = [1, 2, 3, 4].map(i => key(args.get(`move${i}`) ?? '')).filter(m => m && m !== 'None' && m !== '—');
  if (form) out.form = form;
  if (ability && ability !== 'None') out.ability = ability;
  if (tera) out.tera = tera;
  if (moves.length > 0) out.moves = moves;
  if (args.get('shadow')) out.shadow = true;
  if (args.get('shiny') === 'yes') out.shiny = true;
  return out;
}

const COUNTS: Readonly<Record<string, number>> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const BATTLE_TYPES = ['single', 'double', 'rotation', 'triple'] as const;

/**
 * The sentence over a trainer's World Tournament lists, such as `X uses three of these Pokémon in Single Battles, four in Double and Rotation Battles, and all six in
 * Triple Battles. He will always lead with his signature Pokémon, {{p|Y}}.`: only its numbers and the Pokémon's name are read.
 */
function drawn(wikitext: string): Pick<TrainerBlock, 'picks' | 'leads'> | undefined {
  const text = plainText(wikitext);
  const uses = / uses? (one|two|three|four|five|six)\b[^.]*? in [^.]*?Battles?[^.]*\./.exec(text)?.[0];
  if (!uses) return undefined;
  const picks: NonNullable<TrainerBlock['picks']> = {};
  // Each number holds for the battle types named after it.
  const parts = uses.split(/\b(one|two|three|four|five|six)\b/);
  for (let i = 1; i < parts.length; i += 2) {
    for (const type of BATTLE_TYPES) if (new RegExp(type, 'i').test(parts[i + 1]!)) picks[type] = COUNTS[parts[i]!]!;
  }
  const leads = /always (?:leads?|sends? out)[^.]*?\{\{p\|([^{}|]+)/i.exec(wikitext)?.[1];
  return { picks, ...(leads && { leads: key(leads) }) };
}

/** The trainer of a `Party` head. `suffix` is `2` for the second person of a `Party/2`. */
function head(args: ReadonlyMap<string, string>, suffix: '' | '2'): TrainerRow {
  return {
    class: unqualified(key(args.get(`class${suffix}`) ?? '')),
    ...named(args.get(`name${suffix}`) ?? ''),
    prize: suffix === '' ? cell(args.get('prize') ?? '') : [],
    mons: [],
  };
}

export interface TitledTrainerPage extends TrainerPage {
  title: string;
}

/** The pages of `tables/trainer-pages.json`, in entries small enough that a changed page list does not read them all again. */
const PAGES_PER_ENTRY = 150;
export const TRAINER_PAGE_IDS: readonly string[] = Array.from({ length: Math.ceil(trainerPages.titles.length / PAGES_PER_ENTRY) }, (_, i) => `trainers-${i + 1}`);

export const TRAINER_PAGES: Readonly<Record<string, BulbapediaPage>> = Object.fromEntries(TRAINER_PAGE_IDS.map((id, i) => [id, {
  title: `Trainer pages ${i + 1}`,
  titles: trainerPages.titles.slice(i * PAGES_PER_ENTRY, (i + 1) * PAGES_PER_ENTRY),
  version: 4,
  extract: () => [],
  extractMembers: (pages: readonly { title: string; wikitext: string }[]): TitledTrainerPage[] => pages.flatMap(page => {
    const read = extractTrainers(page.wikitext);
    return read.blocks.length > 0 || Object.keys(read.skipped).length > 0 ? [{ title: page.title, ...read }] : [];
  }),
}]));

export function extractTrainers(wikitext: string): TrainerPage {
  const headings = [...wikitext.matchAll(/^(={2,6})\s*(.*?)\s*\1\s*$/gm)].map(m => ({ at: m.index, level: m[1]!.length, text: key(m[2]!) }));
  const open: { level: number; text: string }[] = [];
  let next = 0;
  const under = (at: number): string[] => {
    while (next < headings.length && headings[next]!.at < at) {
      const heading = headings[next++]!;
      while (open.length > 0 && open.at(-1)!.level >= heading.level) open.pop();
      open.push(heading);
    }
    return open.map(h => h.text);
  };

  const blocks: TrainerBlock[] = [];
  const skipped: Record<string, number> = {};
  const skip = (reason: string) => { skipped[reason] = (skipped[reason] ?? 0) + 1; };
  let party: { block: TrainerBlock; second: boolean; broken?: string } | undefined;
  const close = () => {
    if (!party) return;
    const { block, broken } = party;
    party = undefined;
    if (broken) skip(broken);
    else if (block.trainers.some(t => t.mons.length === 0)) skip('team without Pokémon');
    else blocks.push(block);
  };

  // The sentence about a list stands over it, under the same heading or a heading above.
  const statements = [...wikitext.matchAll(/^.*\buses? (?:one|two|three|four|five|six)\b.*$/gm)].flatMap(line => {
    const read = drawn(line[0]);
    return read ? [{ at: line.index, depth: under(line.index).length, path: under(line.index).join('\n'), ...read }] : [];
  });
  open.length = 0;
  next = 0;
  const statementAt = (at: number, headings: readonly string[]) =>
    statements.findLast(s => s.at < at && headings.slice(0, s.depth).join('\n') === s.path);

  // The table a `Rematch` divider stands in: its rows are rematches up to the next divider with words, or the end of the table.
  let rematch = false;
  let floor: number | undefined;
  for (const template of templates(wikitext)) {
    const { name, start } = template;
    if (name === 'trainerdiv') {
      const label = plainText(template.positional[1] ?? '');
      if (label) {
        rematch = label === 'Rematch';
        const number = /^(\d+)F$/.exec(label)?.[1];
        floor = number ? Number(number) : undefined;
      }
    } else if (name === 'trainerheader' || name === 'trainerfooter') {
      rematch = false;
      floor = undefined;
    }
    else if (name.startsWith('trainerentry')) {
      const rows = name === 'trainerentry/master' ? masterEntry(template) : entry(template);
      const game = key(template.named.get('game') ?? '');
      if (typeof rows === 'string') skip(rows);
      else {
        const headings = under(start);
        for (const row of rows) blocks.push({ kind: 'row', headings, ...(game && { game }), ...(rematch && { rematch: true as const }), ...(floor !== undefined && { floor }), trainers: [row] });
      }
    } else if (name === 'party' || name === 'party/2' || name === 'party/single') {
      close();
      const args = template.named;
      const block: TrainerBlock = { kind: 'party', headings: under(start), trainers: [head(args, '')] };
      if (name === 'party/2') block.trainers.push(head(args, '2'));
      const game = key(args.get('game') ?? '');
      const location = key(args.get('location') ?? '');
      const caption = key(args.get('caption') ?? '');
      if (game) block.game = game;
      if (location) block.location = location;
      if (caption) block.caption = caption;
      if (location === 'Pokémon World Tournament') {
        const statement = statementAt(start, block.headings);
        if (statement) Object.assign(block, { picks: statement.picks, ...(statement.leads && { leads: statement.leads }) });
      }
      party = { block, second: false };
    } else if (name === 'party/2/div') {
      if (party) party.second = true;
    } else if (name === 'party/end' || name === 'party/footer') {
      close();
    } else if (name === 'pokémon' && party) {
      const read = partyMon(template);
      if (typeof read === 'string') party.broken = read;
      else party.block.trainers[party.second ? 1 : 0]!.mons.push(read);
    }
  }
  close();
  return { blocks, skipped };
}
