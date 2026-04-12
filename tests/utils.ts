import { expect } from 'bun:test';

export interface TestExpect {
  isNull?: true;
  notNull?: true;
  equals?: unknown;                    // deep exact match
  matches?: Record<string, unknown>;   // partial match on single object result
  count?: number;
  minCount?: number;
  maxCount?: number;
  includes?: unknown[];                // each entry must partially match ≥1 result item
  excludes?: unknown[];                // each entry must partially match 0 result items
}

export interface TestCase {
  name: string;
  method: string;
  args: unknown[];
  expect: TestExpect;
}

// Returns true if `item` contains all key/value pairs in `partial` (recursive)
function partialMatch(item: unknown, partial: unknown): boolean {
  if (partial === null || partial === undefined) return item === partial;
  if (typeof partial !== 'object' || typeof item !== 'object' || item === null) {
    return item === partial;
  }
  return Object.entries(partial as Record<string, unknown>).every(([key, val]) => {
    const itemVal = (item as Record<string, unknown>)[key];
    if (typeof val === 'object' && val !== null) return partialMatch(itemVal, val);
    return itemVal === val;
  });
}

export function assertCase(result: unknown, ex: TestExpect): void {
  if (ex.isNull) {
    expect(result == null).toBe(true);
    return;
  }

  if (ex.notNull) {
    expect(result).not.toBeNull();
    expect(result).not.toBeUndefined();
  }

  if (ex.equals !== undefined) {
    expect(result).toEqual(ex.equals);
  }

  if (ex.matches !== undefined) {
    expect(partialMatch(result, ex.matches)).toBe(true);
  }

  if (Array.isArray(result)) {
    if (ex.count !== undefined)    expect(result.length).toBe(ex.count);
    if (ex.minCount !== undefined) expect(result.length).toBeGreaterThanOrEqual(ex.minCount);
    if (ex.maxCount !== undefined) expect(result.length).toBeLessThanOrEqual(ex.maxCount);

    if (ex.includes) {
      for (const partial of ex.includes) {
        const found = result.some(item => partialMatch(item, partial));
        expect(found, `expected result to include ${JSON.stringify(partial)}`).toBe(true);
      }
    }

    if (ex.excludes) {
      for (const partial of ex.excludes) {
        const found = result.some(item => partialMatch(item, partial));
        expect(found, `expected result to NOT include ${JSON.stringify(partial)}`).toBe(false);
      }
    }
  }
}
