import { existsSync, readFileSync } from 'node:fs';
import ts from 'typescript';

export interface FieldDoc {
  name: string;
  optional: boolean;
  type: string;
  summary: string;
  sources: string[];
  crosschecks: string[];
  /** Carries the `@history` tag: an overlay may hold the field. */
  history?: boolean;
  /** The `@mechanic` tag text: the governors and their scope, or `none`. Empty when the tag is absent. */
  mechanic?: string;
}

export interface InterfaceDoc {
  name: string;
  extends: string[];
  fields: FieldDoc[];
}

export const SOURCE_PATTERN = /^(pret|xdcode|za-textport|pkhex|serebii|bulbapedia|showdown|pkmn|pokeapi|derived|curated:\S+)( > (pret|xdcode|za-textport|pkhex|serebii|bulbapedia|pkmn|pokeapi|curated:\S+)){0,3}$/;
const CROSSCHECK_PATTERN = /^(pkmn|pokeapi|pkhex)$/;

/** The non-generic type aliases a file declares, name to definition text with comments removed. Imported aliases are not included. */
export function parseAliases(path: string): Map<string, string> {
  const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
  const printer = ts.createPrinter({ removeComments: true });
  const out = new Map<string, string>();
  for (const node of file.statements) {
    if (!ts.isTypeAliasDeclaration(node) || node.typeParameters) continue;
    out.set(node.name.text, printer.printNode(ts.EmitHint.Unspecified, node.type, file).replace(/\s+/g, ' '));
  }
  return out;
}

/** The records split into a standard and a Shadow interface (spec 9.2). */
const SPLIT_RECORDS: ReadonlySet<string> = new Set(['Move', 'PokemonType']);

export function parseRecords(path: string): Map<string, InterfaceDoc> {
  const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
  const out = new Map<string, InterfaceDoc>();
  for (const node of file.statements) {
    if (!ts.isInterfaceDeclaration(node)) continue;
    const fields: FieldDoc[] = [];
    for (const member of node.members) {
      if (!ts.isPropertySignature(member) || !member.type) continue;
      const doc = ts.getJSDocCommentsAndTags(member).filter(ts.isJSDoc)[0];
      const tags = ts.getJSDocTags(member);
      const tagTexts = (name: string) => tags.filter(t => t.tagName.text === name).map(t => (ts.getTextOfJSDocComment(t.comment) ?? '').trim());
      fields.push({
        name: member.name.getText(file),
        optional: member.questionToken !== undefined,
        type: member.type.getText(file).replace(/\s+/g, ' '),
        summary: ((doc && ts.getTextOfJSDocComment(doc.comment)) ?? '').replace(/\s+/g, ' ').trim(),
        sources: tagTexts('source'),
        crosschecks: tagTexts('crosscheck'),
        history: tags.some(t => t.tagName.text === 'history'),
        mechanic: tagTexts('mechanic')[0] ?? '',
      });
    }
    out.set(node.name.text, {
      name: node.name.text,
      extends: (node.heritageClauses ?? []).flatMap(h => h.types.map(t => t.expression.getText(file))),
      fields,
    });
  }
  // A union of interfaces reads as its first member under the alias name, so `Move` is the standard move.
  for (const node of file.statements) {
    if (!ts.isTypeAliasDeclaration(node) || !ts.isUnionTypeNode(node.type) || !SPLIT_RECORDS.has(node.name.text)) continue;
    const members = node.type.types.map(t => out.get(t.getText(file)));
    if (members.length === 0 || !members.every(Boolean)) continue;
    out.delete(members[0]!.name);
    out.set(node.name.text, { ...members[0]!, name: node.name.text });
  }
  return out;
}

/** Fields of an interface with inherited fields first; a child redeclaring a field wins in place. */
export function resolveFields(all: Map<string, InterfaceDoc>, name: string): FieldDoc[] {
  const doc = all.get(name);
  if (!doc) throw new Error(`unknown interface ${name}`);
  const merged = new Map<string, FieldDoc>();
  for (const parent of doc.extends) for (const f of resolveFields(all, parent)) merged.set(f.name, f);
  for (const f of doc.fields) merged.set(f.name, f);
  return [...merged.values()];
}

/** The root interface plus the interfaces its field types name, in first-seen order. Inherited-only interfaces are merged away. */
export function pageInterfaces(all: Map<string, InterfaceDoc>, root: string): string[] {
  const order: string[] = [];
  const queue = [root];
  while (queue.length > 0) {
    const name = queue.shift()!;
    if (order.includes(name)) continue;
    order.push(name);
    for (const f of resolveFields(all, name)) {
      for (const id of f.type.match(/[A-Za-z_]\w*/g) ?? []) if (all.has(id) && !order.includes(id) && id !== 'Keyed') queue.push(id);
    }
  }
  return order;
}

export function lintFields(all: Map<string, InterfaceDoc>, names: Iterable<string>, root: string): string[] {
  const problems: string[] = [];
  for (const name of names) {
    const own = all.get(name)!;
    for (const f of own.fields) {
      const at = `${name}.${f.name}`;
      if (f.summary === '') problems.push(`${at}: missing TSDoc summary`);
      if (f.sources.length !== 1) {
        problems.push(`${at}: needs exactly one @source, found ${f.sources.length}`);
        continue;
      }
      const source = f.sources[0]!;
      if (f.history && !f.mechanic) problems.push(`${at}: an @history field needs an @mechanic tag (use "none" for no governor)`);
      if (f.name === 'history' && /^History\b/.test(f.type) && source !== 'derived') problems.push(`${at}: the history map must be @source derived, found "${source}"`);
      if (!SOURCE_PATTERN.test(source)) problems.push(`${at}: invalid @source "${source}"`);
      for (const part of source.split(' > ')) {
        if (part.startsWith('curated:') && !existsSync(`${root}/${part.slice('curated:'.length)}`)) problems.push(`${at}: curated path "${part.slice(8)}" does not exist`);
      }
      for (const c of f.crosschecks) if (!CROSSCHECK_PATTERN.test(c)) problems.push(`${at}: invalid @crosscheck "${c}"`);
    }
  }
  return [...new Set(problems)];
}
