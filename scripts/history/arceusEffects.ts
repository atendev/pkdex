/**
 * The Legends: Arceus move effects, read from the effect sentence of a move (ticket 121). Serebii's attacks and new attacks pages and Bulbapedia's move list each give a
 * move a description whose later sentences state its effect. The reader below turns those sentences into a reading of numbers and join keys, and the text is dropped (ADR 0005:
 * Bulbapedia's prose is never kept). A sentence the rule does not know makes the whole move unread, so every field of it stays `no-source`.
 *
 * The sentences name a status ("frostbite", "drowsy") but give no number: no stage count, no fraction, no chance. So a reading fills `ailments` as rows of a status and a target,
 * and for `statChanges`, `drain`, `recoil`, `heal` and `multihit` (a move that restores HP names `drain` and `heal` together) it knows only that the effect is there, which leaves the field `no-source`. Where a damaging move's sentences name
 * no such effect, the field is absent from the move.
 */

export const EFFECT_FIELDS = ['statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko'] as const;
export type EffectField = (typeof EFFECT_FIELDS)[number];

/** What one source's description of one move comes to. `statuses` are the statuses the sentences name, sorted; `fields` hold the effects named without a number, sorted. */
export interface ArceusReading {
  /** The move's name as a join key (`squash`). */
  key: string;
  read: boolean;
  statuses: string[];
  fields: string[];
  /** True when the description says "may", which an effect with a chance does and a certain one does not. */
  may?: true;
}

const STATUSES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bburn\b/, 'burn'], [/\bparalysis\b|\bparalyzed\b/, 'paralysis'], [/\bpoison(?:ed)?\b/, 'poison'], [/\bfrostbite\b/, 'frostbite'], [/\bdrowsy\b/, 'drowsy'],
];

/** The text of a cell, as one lower-case line with the apostrophes and accents the two pages spell differently made alike. */
export const plain = (text: string): string =>
  text.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'{2,}/g, '').replace(/\{\{[^}]*\}\}/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&(?:#0*39|apos|rsquo);|[’�]/g, "'").replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

const sentences = (text: string): string[] => text.split(/(?<=[.!])\s+/).filter(s => s.length > 0);

/** A sentence that states an effect no field holds: it is read and adds nothing. */
const NO_FIELD = /never misses|power is doubled|heightened chance|greater this move's power|type varies|it flees|at least 1 hp|switched out|splinters|spikes left behind|chance of its future attacks/;
const STAT = /\b(?:lowers?|raises?|raised|raising|lowering|increases?)\b.*\b(?:stats?|speed|damage)\b|more likely to miss/;
const OHKO = /in one hit|one-hit knock/;
const RECOIL = /damages the user|damage the user a little/;
const MULTI = /\b(?:twice|two to five times|several times|times in a row|consecutive)\b/;

/** Reads a description, whose first sentence is the move's flavour and whose later sentences state its effect. */
export function readEffect(description: string, key: string): ArceusReading {
  const [flavour = '', ...rest] = sentences(plain(description));
  const statuses: string[] = [];
  const fields = new Set<string>();
  let read = flavour.length > 0;
  const take = (sentence: string, effect: boolean): boolean => {
    let hit = NO_FIELD.test(sentence);
    if (/leave the target|leaves the target|poison the target/.test(sentence)) {
      for (const [pattern, status] of STATUSES) if (pattern.test(sentence)) { hit = true; if (!statuses.includes(status)) statuses.push(status); }
    }
    if (STAT.test(sentence)) { hit = true; fields.add('statChanges'); }
    if (OHKO.test(sentence)) { hit = true; fields.add('ohko'); }
    if (/recoil from this move lowers/.test(sentence)) { hit = true; fields.add('statChanges'); }
    if (RECOIL.test(sentence)) { hit = true; fields.add('recoil'); }
    // Restoring HP is a drain on a move that hits and a heal on one that does not, and the reader does not know which, so both fields are named.
    if (/absorbed by the user|restor\w*[^.]*\bhp\b/.test(sentence)) { hit = true; fields.add('drain'); fields.add('heal'); }
    if (/lowers the (?:target's|user's)|raises the (?:user's|target's)/.test(sentence) && !fields.has('statChanges')) fields.add('statChanges');
    return hit || !effect;
  };
  take(flavour, false);
  if (MULTI.test(flavour)) fields.add('multihit');
  for (const sentence of rest) if (!take(sentence, true)) read = false;
  return { key, read, statuses: statuses.sort(), fields: [...fields].sort(), ...(/\bmay\b/.test(plain(description)) ? { may: true as const } : {}) };
}

const same = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

/** Two sources' readings of one move agree when both read it (a move neither can read is unread, not a disagreement) and name the same statuses and effects. A move only one source lists ships nothing: a value needs both, and that is no disagreement. */
export function agreeReadings(a: ArceusReading | undefined, b: ArceusReading | undefined): { reading: ArceusReading | undefined; conflict: boolean } {
  if (!a || !b) return { reading: undefined, conflict: false };
  if (!a.read && !b.read) return { reading: undefined, conflict: false };
  const ok = a.read && b.read && same([...a.statuses].sort(), [...b.statuses].sort()) && same(a.fields, b.fields);
  return { reading: ok ? { ...a, statuses: [...a.statuses].sort() } : undefined, conflict: !ok };
}

export interface EffectValue { has: boolean; value?: unknown }

/**
 * The value of one effect field of a move, from its reading. `has: false` is no source. `has: true` with no value is a move the sentences read as having none of it, which holds
 * only for a move that deals damage: a status move's sentence is its whole effect and the page may state it in the flavour, so a field it does not name stays unknown.
 */
export function effectValue(reading: ArceusReading | undefined, category: unknown, field: EffectField): EffectValue {
  if (!reading?.read) return { has: false };
  if (field === 'ailments') {
    if (reading.statuses.length > 0) return { has: true, value: reading.statuses.map(status => ({ status, target: 'target' })) };
    return category === 'status' ? { has: false } : { has: true };
  }
  if (reading.fields.includes(field)) return { has: false };
  return category === 'status' ? { has: false } : { has: true };
}
