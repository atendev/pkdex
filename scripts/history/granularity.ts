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
