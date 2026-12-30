/**
 * The Legends: Arceus and Japanese Generation 1 values single Bulbapedia move pages state (ticket 013 of restore-omitted-data), by version group and move. Like `zaPageFacts.ts`,
 * they are few and fixed, so they are written here with the revision each was read at. Numbers and join keys only (ADR 0005).
 */
import { marker } from './markers.ts';

export type PageFact = Readonly<Partial<Record<'category' | 'power' | 'accuracy' | 'ailments' | 'statChanges' | 'swapsStats', unknown>>>;

const ALL = ['atk', 'def', 'spa', 'spd'] as const;
const unknownChance = () => marker('no-source');

const ARCEUS: Readonly<Record<string, PageFact>> = {
  // Spikes, revision 4681955, and Stealth Rock, revision 4686669.
  spikes: { category: 'physical' },
  'stealth-rock': { category: 'physical' },
  // Double Hit, revision 4680615.
  'double-hit': { category: 'status' },
  // Tri Attack, revision 4692657, and Dire Claw, revision 4577630: one chance over several statuses.
  'tri-attack': { ailments: [{ oneOf: ['burn', 'frostbite', 'paralysis'], target: 'target', chance: 30 }] },
  'dire-claw': { ailments: [{ oneOf: ['poison', 'paralysis', 'drowsy'], target: 'target', chance: 50 }] },
  // Springtide Storm, revision 4512124: the Incarnate Forme raises the user's stats, the Therian Forme lowers the target's.
  'springtide-storm': {
    statChanges: [
      ...ALL.map(stat => ({ stat, stages: 1, target: 'user', chance: 30, forme: 'enamorus' })),
      ...ALL.map(stat => ({ stat, stages: -1, target: 'target', chance: 30, forme: 'enamorus-therian' })),
    ],
  },
  // Mystical Power, revision 4527955. A tie counts as offense.
  'mystical-power': {
    statChanges: ALL.map(stat => ({ stat, stages: 1, target: 'user', when: stat === 'atk' || stat === 'spa' ? 'higher-offense' : 'higher-defense' })),
  },
  // Power Shift, revision 4682599.
  'power-shift': { swapsStats: [['atk', 'def'], ['spa', 'spd']] },
  // Sandsear Storm, revision 4676153. The move box states the chance.
  'sandsear-storm': { ailments: [{ status: 'burn', target: 'target', chance: 30 }] },
  // Psychic, revision 4685069, and Psyshield Bash, revision 4593171: the description says "may" and no page gives a number.
  psychic: { statChanges: ['def', 'spd'].map(stat => ({ stat, stages: -1, target: 'target', chance: unknownChance() })) },
  'psyshield-bash': { statChanges: ['def', 'spd'].map(stat => ({ stat, stages: 1, target: 'user', chance: unknownChance() })) },
};

/** Blizzard, revision 4688191, and Swift, revision 4649338: the Japanese Generation 1 games. */
const JAPAN: Readonly<Record<string, PageFact>> = {
  blizzard: { ailments: [{ status: 'frz', target: 'target', chance: 30 }] },
  swift: { accuracy: 100 },
};

export const PAGE_FACTS: Readonly<Record<string, Readonly<Record<string, PageFact>>>> = {
  'legends-arceus': ARCEUS,
  'red-green-japan': JAPAN,
  'blue-japan': JAPAN,
};
