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
