import type { Condition } from '../schema/index.ts';

/**
 * Translates a PokeAPI `condition_expression` (RPN) into typed conditions (spec 8.3).
 * Only the shapes PokeAPI carries today are accepted, so an unknown expression fails the build.
 */
export function parseConditionExpression(expression: string, percentageChance: number | null): Condition[] | { error: string } {
  const text = expression.trim();
  if (text === '') return [];

  const dirSec = /^SPIN_DIR ([01]) == SPIN_SEC (\d+) (<|>=) &&$/.exec(text);
  if (dirSec) {
    const direction = dirSec[1] === '0' ? 'clockwise' : 'counterclockwise';
    const seconds = Number(dirSec[2]);
    return [{ kind: 'spin', direction, ...(dirSec[3] === '<' ? { belowSeconds: seconds } : { minSeconds: seconds }) }];
  }
  const sec = /^SPIN_SEC (\d+) (<|>=)$/.exec(text);
  if (sec) {
    const seconds = Number(sec[1]);
    return [{ kind: 'spin', ...(sec[2] === '<' ? { belowSeconds: seconds } : { minSeconds: seconds }) }];
  }

  // Hidden-value splits (Wurmple, Tandemaus): the row's own percentage is the chance.
  if (/^(?:EC|PID) 100 % 0 (?:==|!=)$/.test(text) || /^(?:EC|PID) 16 >> 10 % \d+ (?:<=|>=)$/.test(text)) {
    if (percentageChance === null) return { error: `individual-chance expression "${text}" has no percentage_chance` };
    return [{ kind: 'individualChance', percent: percentageChance }];
  }
  return { error: `unknown condition_expression "${text}"` };
}
