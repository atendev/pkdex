import ts from 'typescript';

export type DataValue = string | number | boolean | null | undefined | DataValue[] | { [key: string]: DataValue };

/** Stands in for a method or function body, which is never read or run. */
export const CODE = Symbol('code');

const unwrap = (node: ts.Expression): ts.Expression =>
  ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node;

function literal(node: ts.Expression, where: string): DataValue {
  const expr = unwrap(node);
  if (ts.isStringLiteralLike(expr)) return expr.text;
  if (ts.isNumericLiteral(expr)) return Number(expr.text);
  if (ts.isPrefixUnaryExpression(expr) && expr.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(expr.operand)) return -Number(expr.operand.text);
  if (expr.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (expr.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (expr.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isIdentifier(expr) && expr.text === 'undefined') return undefined;
  if (ts.isArrayLiteralExpression(expr)) return expr.elements.map((e, i) => literal(e, `${where}[${i}]`));
  if (ts.isObjectLiteralExpression(expr)) return object(expr, where);
  if (ts.isArrowFunction(expr) || ts.isFunctionExpression(expr)) return CODE as unknown as DataValue;
  throw new Error(`${where}: not a literal (${ts.SyntaxKind[expr.kind]})`);
}

function object(node: ts.ObjectLiteralExpression, where: string): { [key: string]: DataValue } {
  const result: { [key: string]: DataValue } = {};
  for (const property of node.properties) {
    const name = property.name;
    if (!name || !(ts.isIdentifier(name) || ts.isStringLiteralLike(name) || ts.isNumericLiteral(name))) {
      throw new Error(`${where}: a spread or computed property cannot be read as data`);
    }
    const path = `${where}.${name.text}`;
    if (ts.isPropertyAssignment(property)) result[name.text] = literal(property.initializer, path);
    else if (ts.isMethodDeclaration(property)) result[name.text] = CODE as unknown as DataValue;
    else throw new Error(`${path}: not a literal property`);
  }
  return result;
}

/**
 * Reads one exported table of a Showdown data file, such as `export const Learnsets = {...}`, from its syntax tree.
 * Nothing is executed. Anything but literals and function bodies throws.
 */
export function parseShowdownTable(file: string, source: string, exportName: string): Record<string, DataValue> {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
  const problems = (tree as unknown as { parseDiagnostics: ts.Diagnostic[] }).parseDiagnostics;
  if (problems.length) throw new Error(`${file}: ${ts.flattenDiagnosticMessageText(problems[0]!.messageText, ' ')}`);
  for (const statement of tree.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== exportName || !declaration.initializer) continue;
      const value = unwrap(declaration.initializer);
      if (!ts.isObjectLiteralExpression(value)) throw new Error(`${file}: ${exportName} is not an object literal`);
      return object(value, `${file}:${exportName}`);
    }
  }
  throw new Error(`${file}: no table "${exportName}"`);
}

export interface ShowdownEntry {
  /** The property name in an object table; absent for an array element. */
  key?: string;
  /** The asked-for properties, or null for an entry written as `null`. */
  fields: Record<string, DataValue> | null;
  /** Whether the entry holds a function anywhere. */
  hasCode: boolean;
}

const holdsCode = (node: ts.Node): boolean =>
  ts.isMethodDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node) || (ts.forEachChild(node, child => holdsCode(child) || undefined) ?? false);

const nameOf = (name: ts.PropertyName | undefined) => (name && (ts.isIdentifier(name) || ts.isStringLiteralLike(name) || ts.isNumericLiteral(name)) ? name.text : undefined);

function fieldsOf(node: ts.ObjectLiteralExpression, keys: readonly string[], where: string): Record<string, DataValue> {
  const result: Record<string, DataValue> = {};
  for (const property of node.properties) {
    if (ts.isSpreadAssignment(property)) throw new Error(`${where}: a spread cannot be read as data`);
    const name = nameOf(property.name);
    if (name === undefined || !keys.includes(name)) continue;
    if (!ts.isPropertyAssignment(property)) throw new Error(`${where}.${name}: not a literal property`);
    result[name] = literal(property.initializer, `${where}.${name}`);
  }
  return result;
}

function exported(file: string, source: string, exportName: string): ts.Expression {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
  const problems = (tree as unknown as { parseDiagnostics: ts.Diagnostic[] }).parseDiagnostics;
  if (problems.length) throw new Error(`${file}: ${ts.flattenDiagnosticMessageText(problems[0]!.messageText, ' ')}`);
  for (const statement of tree.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === exportName && declaration.initializer) return unwrap(declaration.initializer);
    }
  }
  throw new Error(`${file}: no table "${exportName}"`);
}

/**
 * Reads only the named properties of each entry of an exported object table or array, leaving everything else unread.
 * Use it for files whose entries hold code beside their data.
 */
export function readShowdownEntries(file: string, source: string, exportName: string, keys: readonly string[]): ShowdownEntry[] {
  const table = exported(file, source, exportName);
  const entry = (node: ts.Expression, key: string | undefined, where: string): ShowdownEntry => {
    const value = unwrap(node);
    const named = key === undefined ? {} : { key };
    if (value.kind === ts.SyntaxKind.NullKeyword) return { ...named, fields: null, hasCode: false };
    if (!ts.isObjectLiteralExpression(value)) throw new Error(`${where}: not an object literal`);
    return { ...named, fields: fieldsOf(value, keys, where), hasCode: holdsCode(value) };
  };
  if (ts.isArrayLiteralExpression(table)) return table.elements.map((e, i) => entry(e, undefined, `${file}:${exportName}[${i}]`));
  if (!ts.isObjectLiteralExpression(table)) throw new Error(`${file}: ${exportName} is not a table`);
  return table.properties.map(property => {
    const name = nameOf(property.name);
    if (name === undefined || !ts.isPropertyAssignment(property)) throw new Error(`${file}:${exportName}: an entry cannot be read as data`);
    return entry(property.initializer, name, `${file}:${exportName}.${name}`);
  });
}

/** The named properties of an exported object, such as a mod's `Scripts`. */
export function readShowdownObject(file: string, source: string, exportName: string, keys: readonly string[]): Record<string, DataValue> {
  const value = exported(file, source, exportName);
  if (!ts.isObjectLiteralExpression(value)) throw new Error(`${file}: ${exportName} is not an object literal`);
  return fieldsOf(value, keys, `${file}:${exportName}`);
}
