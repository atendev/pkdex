import { isMissing } from '../../src/missing.ts';
import type { HistoryValues } from './compare.ts';
import type { Source } from './resolve.ts';

/** The sources that speak for more than one group, so a value of theirs is not a group's own. */
const SHARED_SOURCES: ReadonlySet<Source> = new Set(['@pkmn', 'pokeapi', 'mechanics', 'unsourced']);

export type Granularity = 'version-group' | 'generation';

/** How each (field, group) was sourced. It never says the value was checked. */
export class GranularityRecord {
  private readonly specific = new Set<string>();

  /** Notes that a source specific to the group has a row or override for the field there. */
  note(field: string, versionGroup: string): void {
    this.specific.add(`${field}:${versionGroup}`);
  }

  /** The `kind.field` keys sourced for the group, with a path such as `forme.baseStats.hp` cut to its history field. */
  fieldsIn(versionGroup: string): string[] {
    const keys = [...this.specific].flatMap(entry => {
      const [path = '', group] = entry.split(':');
      return group === versionGroup ? [path.split('.').slice(0, 2).join('.')] : [];
    });
    return [...new Set(keys)];
  }

  of(field: string, versionGroup: string): Granularity {
    return this.specific.has(`${field}:${versionGroup}`) ? 'version-group' : 'generation';
  }
}

/** Names every field where some entity's settled value is the group's own, by its source. */
export function ownGranularity(values: HistoryValues): GranularityRecord {
  const record = new GranularityRecord();
  for (const [kind, entities] of Object.entries(values)) {
    for (const groups of Object.values(entities)) {
      for (const [group, fields] of Object.entries(groups)) {
        for (const [path, { value, source, own = !SHARED_SOURCES.has(source) }] of Object.entries(fields)) {
          if (own && !isMissing(value)) record.note(`${kind}.${path}`, group);
        }
      }
    }
  }
  return record;
}
