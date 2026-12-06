export type Granularity = 'version-group' | 'generation';

/** How each (field, group) was sourced. It never says the value was checked. */
export class GranularityRecord {
  private readonly specific = new Set<string>();

  /** Notes that a source specific to the group has a row or override for the field there. */
  note(field: string, versionGroup: string): void {
    this.specific.add(`${field}:${versionGroup}`);
  }

  of(field: string, versionGroup: string): Granularity {
    return this.specific.has(`${field}:${versionGroup}`) ? 'version-group' : 'generation';
  }
}
