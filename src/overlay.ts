/** One version group's differences from the snapshot: each field holds a value or a missing marker. */
export type Overlay = Readonly<Record<string, unknown>>;

/** The `history` of a record, keyed by version group ID in `version-groups.json` order. */
export type History = Readonly<Record<string, Overlay>>;

/**
 * The record as of one version group: the snapshot with the group's overlay laid over it, and `history` removed.
 * An overlay value replaces the whole snapshot value, an object or array included, and may add a field the snapshot lacks.
 * A group with no overlay gives the snapshot. Pure: no I/O, and the input is not changed.
 */
export function applyOverlay<R extends { history?: History }>(record: R, versionGroup: string): Omit<R, 'history'> {
  const { history, ...snapshot } = record;
  const overlay = history !== undefined && Object.hasOwn(history, versionGroup) ? history[versionGroup] : undefined;
  return (overlay === undefined ? snapshot : { ...snapshot, ...overlay }) as Omit<R, 'history'>;
}
