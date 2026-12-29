export const SIMULATOR_TAGS = ['true-past', 'past-unobtainable'] as const;
export type SimulatorTag = (typeof SIMULATOR_TAGS)[number];

const BY_LABEL: Readonly<Record<string, SimulatorTag>> = { 'True Past': 'true-past', 'Past Unobtainable': 'past-unobtainable' };

/** Showdown's labels for why something is `past`, or undefined where it gives none. Its other tags are species tags. */
export function simulatorTagsOf(entry: object): SimulatorTag[] | undefined {
  const tags = ((entry as { tags?: readonly string[] }).tags ?? []).flatMap(label => BY_LABEL[label] ?? []);
  return tags.length > 0 ? tags.sort() : undefined;
}
