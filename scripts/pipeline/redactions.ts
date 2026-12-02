import { loadExceptions, type ExceptionSet } from './exceptions';

/**
 * The text redaction list (spec 3.2). An entry `type:id:field` drops one upstream prose field.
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

  /** Throws for an unmatched entry of one of `types`. Entries of other types belong to other steps. */
  assertNoStale(types: readonly string[]): void {
    const stale = this.set.stale().filter(entry => types.includes(entry.key.split(':')[0]!));
    if (stale.length > 0) throw new Error(`stale text redactions: ${stale.map(e => e.key).join(', ')}`);
  }
}
