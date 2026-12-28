import { loadExceptions, type ExceptionSet } from './exceptions';

export const isFlavorText = (key: string) => key.endsWith(':flavorText');

/**
 * The text redaction list (spec 3.2). An entry `type:id:field` drops one upstream prose field, or the whole `flavorText` of a record.
 * An entry that names a missing entity or a field with no upstream value is stale and fails the build.
 */
export class TextRedactions {
  constructor(private readonly set: ExceptionSet) {}

  static async load(dir?: string): Promise<TextRedactions> {
    const set = await loadExceptions('text-redactions', dir);
    if (set.errors.length > 0) throw new Error(set.errors.join('\n'));
    return new TextRedactions(set);
  }

  /** Returns the prose, or `undefined` when the field has no upstream value or the list redacts it. */
  text(type: string, id: string, field: string, value: string | undefined): string | undefined {
    if (!value) return undefined;
    return this.set.allows(`${type}:${id}:${field}`) ? undefined : value;
  }

  /** Drops the `flavorText` of each record of `type` the list names. Throws for an entry that names a record with no text. */
  removeFlavorText(type: string, texts: Map<string, unknown>): void {
    const stale: string[] = [];
    for (const { key } of this.set.entries()) {
      const [kind, id] = key.split(':');
      if (kind !== type || !isFlavorText(key)) continue;
      this.set.allows(key);
      if (!texts.delete(id!)) stale.push(key);
    }
    if (stale.length > 0) throw new Error(`stale text redactions: ${stale.join(', ')}`);
  }

  /** Throws for an unmatched entry of one of `types`. Entries of other types belong to other steps. */
  assertNoStale(types: readonly string[]): void {
    const stale = this.set.stale().filter(entry => types.includes(entry.key.split(':')[0]!) && !isFlavorText(entry.key));
    if (stale.length > 0) throw new Error(`stale text redactions: ${stale.map(e => e.key).join(', ')}`);
  }
}
