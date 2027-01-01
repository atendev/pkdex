import { z } from 'zod';
import type { Crosswalk } from '../ids/crosswalk.ts';
import type { ExceptionSet } from '../pipeline/exceptions.ts';
import type { RawFormSprite, RawGameVersion, RawItemSprite, RawSprite } from '../pipeline/rawTypes.ts';
import type { Finding } from '../pipeline/report.ts';
import type { SpriteTree } from '../pipeline/spriteSource.ts';
import type { Item } from '../schema/item.ts';
import { SpriteFileSchema, SPRITE_VARIANTS, type SpriteEntry, type SpriteFile, type SpriteVariant } from '../schema/sprite.ts';
import type { Forme } from '../schema/species.ts';

/** The host and folder PokeAPI's own sprite URLs start with. Only the part after it is ever compared or derived. */
export const SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/';
const TREE_PREFIX = 'sprites/';
const CHECK = 'sprites';

const Variant = z.enum(SPRITE_VARIANTS);

export const SpriteVocabularySchema = z.object({
  sets: z.record(z.string().min(1), z.object({
    kind: z.enum(['game', 'style']),
    link: z.object({ versionGroup: z.string().optional(), version: z.string().optional() }).strict().optional(),
  }).strict()),
  keys: z.array(z.object({
    key: z.string().min(1),
    set: z.string().min(1),
    variant: Variant,
    folder: z.string().min(1),
    extension: z.string().min(1),
  }).strict()),
  item: z.object({ folder: z.string().min(1), extension: z.string().min(1) }).strict(),
}).strict();
export type SpriteVocabulary = z.infer<typeof SpriteVocabularySchema>;

const pairKey = (set: string, variant: string) => `${set}\u0000${variant}`;

/** `base + folder + "/" + stem + extension` for one present (set, variant) (spec 9.4). */
export function spriteUrl(vocab: SpriteVocabulary, base: string, set: string, variant: SpriteVariant, stem: string): string | undefined {
  const entry = vocab.keys.find(k => k.set === set && k.variant === variant);
  return entry ? `${base}${entry.folder}/${stem}.${entry.extension}` : undefined;
}

interface Resolved {
  set: string;
  variant: SpriteVariant;
  stem: string;
  path: string;
}

const flatten = (node: unknown, trail: string[], out: [string, string][]): void => {
  if (typeof node === 'string') out.push([trail.join('/'), node]);
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) flatten(v, [...trail, k], out);
};

const splitPath = (rel: string) => {
  const slash = rel.lastIndexOf('/');
  const file = rel.slice(slash + 1);
  const dot = file.lastIndexOf('.');
  return { folder: rel.slice(0, slash), stem: file.slice(0, dot), extension: file.slice(dot + 1) };
};

interface Ctx {
  vocab: SpriteVocabulary;
  byKey: ReadonlyMap<string, SpriteVocabulary['keys'][number]>;
  tree: ReadonlySet<string>;
  findings: Finding[];
  dropped: string[];
  shipped: Set<string>;
}

const error = (ctx: Ctx, message: string) => ctx.findings.push({ severity: 'error', check: CHECK, message });

/** Checks 6, 1, 2 and 3 for one subject's PokeAPI sprite JSON. Returns the entries that survive. */
function resolveSubject(ctx: Ctx, label: string, sprites: object | undefined): Resolved[] {
  const pairs: [string, string][] = [];
  flatten(sprites ?? {}, [], pairs);
  const out: Resolved[] = [];
  const seen = new Map<string, string>();
  for (const [key, url] of pairs.sort(([a], [b]) => (a < b ? -1 : 1))) {
    const entry = ctx.byKey.get(key);
    if (!entry) { error(ctx, `${label}: PokeAPI sprite key ${key} is not in the sprite vocabulary table`); continue; }
    if (!url.startsWith(SPRITE_BASE)) { error(ctx, `${label}: ${key} points at ${url}, which is not the PokeAPI/sprites host`); continue; }
    const rel = url.slice(SPRITE_BASE.length);
    const parts = splitPath(rel);
    const derived = `${entry.folder}/${parts.stem}.${entry.extension}`;
    if (derived !== rel) { error(ctx, `${label}: ${key} derives ${derived} but PokeAPI says ${rel}`); continue; }
    if (!ctx.tree.has(TREE_PREFIX + rel)) { ctx.dropped.push(`${label}: ${key} ${rel}`); continue; }
    const twin = seen.get(rel);
    if (twin) { error(ctx, `${label}: ${twin} and ${entry.set}/${entry.variant} share the path ${rel}`); continue; }
    seen.set(rel, `${entry.set}/${entry.variant}`);
    ctx.shipped.add(rel);
    out.push({ set: entry.set, variant: entry.variant, stem: parts.stem, path: rel });
  }
  return out.sort((a, b) => (a.set === b.set ? SPRITE_VARIANTS.indexOf(a.variant) - SPRITE_VARIANTS.indexOf(b.variant) : a.set < b.set ? -1 : 1));
}

const overlay = (base: readonly Resolved[], over: readonly Resolved[]): Resolved[] => {
  const byPair = new Map([...base, ...over].map(r => [pairKey(r.set, r.variant), r]));
  return [...byPair.values()];
};

/** The compact encoding of spec 9.4: the most common stem once, the variants per set, and only the stems that differ. */
export function encodeEntry(resolved: readonly Resolved[]): SpriteEntry {
  const counts = new Map<string, number>();
  for (const r of resolved) counts.set(r.stem, (counts.get(r.stem) ?? 0) + 1);
  const stem = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]![0];
  const sets: Record<string, SpriteVariant[]> = {};
  const stems: Record<string, Partial<Record<SpriteVariant, string>>> = {};
  for (const r of resolved) {
    (sets[r.set] ??= []).push(r.variant);
    if (r.stem !== stem) (stems[r.set] ??= {})[r.variant] = r.stem;
  }
  return { stem, sets, ...(Object.keys(stems).length ? { stems } : {}) };
}

/** The sprite map of an entry in its logical shape, set → variant → stem. */
export function decodeEntry(entry: SpriteEntry): Record<string, Partial<Record<SpriteVariant, string>>> {
  const out: Record<string, Partial<Record<SpriteVariant, string>>> = {};
  for (const [set, variants] of Object.entries(entry.sets)) {
    out[set] = Object.fromEntries(variants.map(v => [v, entry.stems?.[set]?.[v] ?? entry.stem]));
  }
  return out;
}

const treeSet = (tree: SpriteTree): Set<string> => new Set(tree.files);

const makeCtx = (vocab: SpriteVocabulary, tree: SpriteTree, findings: Finding[]): Ctx => ({
  vocab,
  byKey: new Map(vocab.keys.map(k => [k.key, k])),
  tree: treeSet(tree),
  findings,
  dropped: [],
  shipped: new Set(),
});

/** An item's sprite is a single stem. Check 1 and 2 apply to it as well. Items without one stay without (gap list, check 5). */
export function attachItemSprites(
  items: Readonly<Record<string, Item>>,
  rows: readonly RawItemSprite[],
  vocab: SpriteVocabulary,
  tree: SpriteTree,
): { items: Record<string, Item>; findings: Finding[]; used: Set<string> } {
  const findings: Finding[] = [];
  const treeFiles = treeSet(tree);
  const byName = new Map(rows.map(r => [r.name, r.itemsprites[0]?.sprites as { default?: string | null } | undefined]));
  const used = new Set<string>();
  const dropped: string[] = [];
  const out: Record<string, Item> = {};
  for (const [id, item] of Object.entries(items)) {
    const url = item.sourceIds.pokeapi ? byName.get(item.sourceIds.pokeapi)?.default : undefined;
    if (typeof url !== 'string' || !url.startsWith(SPRITE_BASE)) {
      if (typeof url === 'string') findings.push({ severity: 'error', check: CHECK, message: `item ${id}: sprite ${url} is not on the PokeAPI/sprites host` });
      out[id] = item;
      continue;
    }
    const rel = url.slice(SPRITE_BASE.length);
    const parts = splitPath(rel);
    if (`${vocab.item.folder}/${parts.stem}.${vocab.item.extension}` !== rel) {
      findings.push({ severity: 'error', check: CHECK, message: `item ${id}: sprite path ${rel} is not ${vocab.item.folder}/<stem>.${vocab.item.extension}` });
      out[id] = item;
      continue;
    }
    if (!treeFiles.has(TREE_PREFIX + rel)) { dropped.push(`item ${id}: ${rel}`); out[id] = item; continue; }
    used.add(rel);
    out[id] = { ...item, sprites: { default: parts.stem } };
  }
  if (dropped.length) findings.push({ severity: 'report', check: CHECK, message: `${dropped.length} PokeAPI item sprite path(s) are missing from the pinned tree: ${dropped.slice(0, 10).join('; ')}` });
  return { items: out, findings, used };
}

export interface SpriteInputs {
  formes: Readonly<Record<string, Forme>>;
  /** Formes with no `pokemon` row and the exactly matched non-default `pokemon-form` row they read sprites from (spec 9.2, ticket 046). */
  formeSpriteRows?: Readonly<Record<string, { row: string; parent: string }>>;
  /** Formes whose default look has its own `pokemon-form` row. Its sprites replace the `pokemon` row's where they differ (Xerneas). */
  defaultLookRows?: Readonly<Record<string, string>>;
  rawSprites: readonly RawSprite[];
  rawFormSprites: readonly RawFormSprite[];
  items: Readonly<Record<string, Item>>;
  tree: SpriteTree;
  rawGames: readonly RawGameVersion[];
  crosswalk: Crosswalk;
  vocab: SpriteVocabulary;
  gaps: ExceptionSet;
}

export interface SpriteBuild {
  sprites: Record<string, SpriteFile>;
  findings: Finding[];
}

type Resource = 'pokemon' | 'pokemon-form' | 'item';
const RESOURCES: readonly Resource[] = ['pokemon', 'pokemon-form', 'item'];

/** A crosswalk `split` names at most one target as sprite owner. The other targets, or all of them with no owner, have no sprites (spec 9.2). */
const blockedBySplit = (crosswalk: Crosswalk, resource: Resource, row: string | undefined, id: string): boolean => {
  if (row === undefined) return false;
  const entry = crosswalk.byRow.get(resource)?.get(row);
  return entry?.kind === 'split' && entry.spriteOwner !== id;
};

/** Pure sprite transform (spec 9). Every build check of spec 9.5 reports through `findings`. */
export function transformSprites(input: SpriteInputs): SpriteBuild {
  const findings: Finding[] = [];
  const ctx = makeCtx(input.vocab, input.tree, findings);
  const pokemonRows = new Map(input.rawSprites.map(r => [r.name, r.pokemonsprites[0]?.sprites]));
  const formRows = new Map(input.rawFormSprites.map(r => [r.name, r.pokemonformsprites[0]?.sprites]));

  for (const entry of input.crosswalk.entries) {
    if (entry.kind !== 'split' || !entry.spriteOwner || !(RESOURCES as readonly string[]).includes(entry.resource)) continue;
    if (!entry.ids.includes(entry.spriteOwner)) error(ctx, `crosswalk split of ${entry.resource} ${entry.row}: sprite owner ${entry.spriteOwner} is not one of its targets`);
  }
  const versionGroups = new Set(input.rawGames.map(g => g.versiongroup.name));
  const versions = new Set(input.rawGames.map(g => g.name));
  for (const [set, def] of Object.entries(input.vocab.sets)) {
    const { versionGroup, version } = def.link ?? {};
    if (versionGroup !== undefined && !versionGroups.has(versionGroup)) error(ctx, `sprite set ${set} links version group ${versionGroup}, which does not exist`);
    if (version !== undefined && !versions.has(version)) error(ctx, `sprite set ${set} links version ${version}, which does not exist`);
  }
  const vocabSets = new Set(Object.keys(input.vocab.sets));
  for (const k of input.vocab.keys) if (!vocabSets.has(k.set)) error(ctx, `sprite key ${k.key} names set ${k.set}, which has no set record`);

  const sprites: Record<string, SpriteFile> = {};
  const needGap = (key: string, what: string) => {
    if (!input.gaps.allows(key)) error(ctx, `${what} has no sprite and no entry ${key} on the sprite-gap list`);
  };
  const subjects = new Set<string>();
  const pokemonPaths = new Map<string, Map<string, string>>();
  const formRowFormes: { forme: string; parent: string; paths: Map<string, string> }[] = [];

  for (const forme of Object.values(input.formes).sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const file = (sprites[forme.species] ??= { species: forme.species, formes: {}, appearances: [] });
    const row = forme.sourceIds.pokeapi;
    const formRow = row === undefined ? input.formeSpriteRows?.[forme.id] : undefined;
    const lookRow = input.defaultLookRows?.[forme.id];
    const base = blockedBySplit(input.crosswalk, 'pokemon', row, forme.id)
      ? []
      : formRow
        ? resolveSubject(ctx, `forme ${forme.id}`, formRows.get(formRow.row))
        : resolveSubject(ctx, `forme ${forme.id}`, row !== undefined ? pokemonRows.get(row) : undefined);
    const look = lookRow === undefined ? [] : resolveSubject(ctx, `forme ${forme.id} default look`, formRows.get(lookRow));
    const own = overlay(base, look);
    // The default look has no picture of these pairs, so the forme shows the `pokemon` row's. An appearance row naming the same file does not get it a second time.
    const lookPairs = new Set(look.map(r => pairKey(r.set, r.variant)));
    const inherited = new Map(lookRow === undefined ? [] : base.filter(r => !lookPairs.has(pairKey(r.set, r.variant))).map(r => [pairKey(r.set, r.variant), r.path]));
    subjects.add(`forme:${forme.id}`);
    if (own.length) file.formes[forme.id] = encodeEntry(own);
    else needGap(`forme:${forme.id}`, `forme ${forme.id}`);
    const ownPaths = new Map(own.map(r => [pairKey(r.set, r.variant), r.path]));
    if (formRow) formRowFormes.push({ forme: forme.id, parent: formRow.parent, paths: ownPaths });
    else if (row !== undefined) pokemonPaths.set(row, ownPaths);

    for (const appearance of forme.appearances ?? []) {
      if (appearance.id === forme.defaultAppearance) continue;
      const key = `appearance:${forme.id}/${appearance.id}`;
      subjects.add(key);
      const arow = appearance.sourceIds.pokeapi;
      const resolved = (blockedBySplit(input.crosswalk, 'pokemon-form', arow, appearance.id)
        ? []
        : resolveSubject(ctx, `appearance ${forme.id}/${appearance.id}`, arow !== undefined ? formRows.get(arow) : undefined)
      ).filter(r => inherited.get(pairKey(r.set, r.variant)) !== r.path);
      for (const r of resolved) {
        if (ownPaths.get(pairKey(r.set, r.variant)) === r.path) error(ctx, `appearance ${forme.id}/${appearance.id} has the same path as its forme for ${r.set}/${r.variant}: ${r.path}`);
      }
      if (resolved.length) file.appearances.push({ forme: forme.id, appearance: appearance.id, ...encodeEntry(resolved) });
      else needGap(key, `appearance ${forme.id}/${appearance.id}`);
    }
  }
  // Check 11: a forme that reads a form row never repeats its parent `pokemon` row's path for the same (set, variant). Pairs present on one side only are skipped.
  for (const { forme, parent, paths } of formRowFormes) {
    const parentPaths = pokemonPaths.get(parent);
    for (const [key, path] of paths) {
      if (parentPaths?.get(key) === path) error(ctx, `forme ${forme} reads form row sprites with the same path as its pokemon row ${parent} for ${key.replace('\u0000', '/')}: ${path}`);
    }
  }
  for (const file of Object.values(sprites)) file.appearances.sort((a, b) => (a.forme === b.forme ? (a.appearance < b.appearance ? -1 : 1) : a.forme < b.forme ? -1 : 1));

  for (const item of Object.values(input.items).sort((a, b) => (a.id < b.id ? -1 : 1))) {
    subjects.add(`item:${item.id}`);
    if (!item.sprites) needGap(`item:${item.id}`, `item ${item.id}`);
  }
  for (const [id, item] of Object.entries(input.items)) {
    if (item.sprites && input.gaps.allows(`item:${id}`)) error(ctx, `sprite-gap entry item:${id} is stale: the item has a sprite`);
  }
  for (const [id, file] of Object.entries(sprites)) {
    for (const forme of Object.keys(file.formes)) if (input.gaps.allows(`forme:${forme}`)) error(ctx, `sprite-gap entry forme:${forme} is stale: the forme has sprites`);
    for (const a of file.appearances) if (input.gaps.allows(`appearance:${a.forme}/${a.appearance}`)) error(ctx, `sprite-gap entry appearance:${a.forme}/${a.appearance} is stale: the appearance has sprites`);
    const parsed = SpriteFileSchema.safeParse(file);
    if (!parsed.success) error(ctx, `sprites/${id}.json: ${parsed.error.issues.map(i => `${i.path.join('.')} ${i.message}`).join('; ')}`);
  }
  for (const stale of input.gaps.stale()) {
    findings.push({ severity: 'error', check: CHECK, message: `sprite-gap entry ${stale.key} is stale${subjects.has(stale.key) ? '' : ': no such subject'}` });
  }

  if (ctx.dropped.length) findings.push({ severity: 'report', check: CHECK, message: `${ctx.dropped.length} PokeAPI sprite path(s) are missing from the pinned tree and were dropped: ${ctx.dropped.slice(0, 10).join('; ')}` });
  const referenced = ctx.shipped.size;
  const treeSprites = input.tree.files.filter(f => f.startsWith(`${TREE_PREFIX}pokemon/`) || f.startsWith(`${TREE_PREFIX}${input.vocab.item.folder}/`)).length;
  findings.push({ severity: 'report', check: CHECK, message: `${Math.max(0, treeSprites - referenced - itemShipped(input))} file(s) in the pinned tree under pokemon/ and items/ are used by no entry` });
  return { sprites, findings };
}

const itemShipped = (input: SpriteInputs): number => Object.values(input.items).filter(i => i.sprites).length;
