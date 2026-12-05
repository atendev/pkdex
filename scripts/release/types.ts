import ts from 'typescript';

const PRIMITIVES = new Set([ts.SyntaxKind.StringKeyword, ts.SyntaxKind.NumberKeyword, ts.SyntaxKind.BooleanKeyword]);

interface Parsed { file: ts.SourceFile; type: ts.TypeNode }

function parseType(text: string): Parsed {
  const file = ts.createSourceFile('type.ts', `type _ = ${text};`, ts.ScriptTarget.Latest, true);
  return { file, type: (file.statements[0] as ts.TypeAliasDeclaration).type };
}

function references(node: ts.Node, out: ts.TypeReferenceNode[] = []): ts.TypeReferenceNode[] {
  if (ts.isTypeReferenceNode(node)) out.push(node);
  ts.forEachChild(node, child => { references(child, out); });
  return out;
}

/** Names of every type a type text refers to. */
export const referencedNames = (text: string): string[] => {
  const { file, type } = parseType(text);
  return references(type).map(r => r.typeName.getText(file));
};

/**
 * A field type with each alias it names replaced by the alias definition, one level deep. An alias of a primitive keeps its name, as `SpeciesId<string>`, so that swapping one ID type for another still shows. `Missing` is never expanded.
 */
export function expandAliases(text: string, aliases: ReadonlyMap<string, string>): string {
  const { file, type } = parseType(text);
  const offset = type.getStart(file);
  let out = type.getText(file);
  const found = references(type).filter(r => !r.typeArguments).sort((a, b) => b.getStart(file) - a.getStart(file));
  for (const ref of found) {
    const name = ref.typeName.getText(file);
    const definition = name === 'Missing' ? undefined : aliases.get(name);
    if (definition === undefined) continue;
    const kind = parseType(definition).type.kind;
    const replacement = PRIMITIVES.has(kind) ? `${name}<${definition}>` : ref === type ? definition : `(${definition})`;
    out = out.slice(0, ref.getStart(file) - offset) + replacement + out.slice(ref.getEnd() - offset);
  }
  return out;
}

function unwrap(node: ts.TypeNode): ts.TypeNode {
  return ts.isParenthesizedTypeNode(node) ? unwrap(node.type) : node;
}

function members(node: ts.TypeNode): ts.TypeNode[] {
  const inner = unwrap(node);
  return ts.isUnionTypeNode(inner) ? inner.types.flatMap(members) : [inner];
}

const text = (node: ts.Node) => node.getText().replace(/\s+/g, ' ');

const isNull = (node: ts.TypeNode) => ts.isLiteralTypeNode(node) && node.literal.kind === ts.SyntaxKind.NullKeyword;
const isVariant = (node: ts.TypeNode) => ts.isLiteralTypeNode(node) || ts.isTypeLiteralNode(node);

/** True when `big` is `small` or `small` with literal or object variants added to a union of such variants, at any depth. */
function widens(small: ts.TypeNode, big: ts.TypeNode): boolean {
  const from = members(small);
  const to = members(big);
  if (from.length > 1 || to.length > 1) {
    if (!from.every(m => to.some(n => widensOne(m, n)))) return false;
    const added = to.filter(n => !from.some(m => widensOne(m, n)));
    return added.length === 0 || (from.every(isVariant) && added.every(n => isVariant(n) && !isNull(n)));
  }
  return widensOne(from[0]!, to[0]!);
}

function widensOne(a: ts.TypeNode, b: ts.TypeNode): boolean {
  if (text(a) === text(b)) return true;
  if (ts.isArrayTypeNode(a) && ts.isArrayTypeNode(b)) return widens(a.elementType, b.elementType);
  if (ts.isTypeOperatorNode(a) && ts.isTypeOperatorNode(b)) return a.operator === b.operator && widens(a.type, b.type);
  if (ts.isTupleTypeNode(a) && ts.isTupleTypeNode(b)) {
    return a.elements.length === b.elements.length && a.elements.every((e, i) => widens(e, b.elements[i]!));
  }
  if (ts.isTypeReferenceNode(a) && ts.isTypeReferenceNode(b)) {
    const x = a.typeArguments ?? ts.factory.createNodeArray<ts.TypeNode>();
    const y = b.typeArguments ?? ts.factory.createNodeArray<ts.TypeNode>();
    return text(a.typeName) === text(b.typeName) && x.length === y.length && x.every((t, i) => widens(t, y[i]!));
  }
  if (ts.isTypeLiteralNode(a) && ts.isTypeLiteralNode(b)) {
    if (a.members.length !== b.members.length) return false;
    return a.members.every(m => {
      if (!ts.isPropertySignature(m) || !m.type) return b.members.some(n => text(n) === text(m));
      const n = b.members.find((p): p is ts.PropertySignature => ts.isPropertySignature(p) && text(p.name) === text(m.name));
      return !!n?.type && !n.questionToken === !m.questionToken && widens(m.type, n.type);
    });
  }
  return false;
}

const missingCount = (type: string) => referencedNames(type).filter(n => n === 'Missing').length;

export type TypeChange = 'same' | 'widened' | 'narrowed' | 'retyped';

/** How an expanded field type changed. A type that gains `Missing` anywhere is retyped. */
export function classifyTypeChange(before: string, after: string): TypeChange {
  if (before === after) return 'same';
  if (missingCount(after) > missingCount(before)) return 'retyped';
  const a = parseType(before).type;
  const b = parseType(after).type;
  const wider = widens(a, b);
  const narrower = widens(b, a);
  if (wider && narrower) return 'same';
  return wider ? 'widened' : narrower ? 'narrowed' : 'retyped';
}
