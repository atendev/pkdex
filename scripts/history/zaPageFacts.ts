import type { MoveVariant } from '../../src/records.ts';

/**
 * The Legends: Z-A values single Bulbapedia move pages state (ticket 013 of restore-omitted-data). They are few and fixed, so they are written here with the revision each was read at
 * and not read by the build. Numbers and join keys only (ADR 0005).
 */
export const ZA_PAGE_FACTS: Readonly<Record<string, Readonly<Partial<Record<'ohko' | 'hpCut' | 'ailments', unknown>>>>> = {
  // Fissure, revision 4680656.
  fissure: { ohko: false },
  // Sheer Cold, revision 4681385: no one-hit KO, and it always freezes.
  'sheer-cold': { ohko: false, ailments: [{ status: 'freeze', target: 'target' }] },
  // Substitute, revision 4681208.
  substitute: { hpCut: [{ target: 'user', fraction: [1, 8], of: 'max' }] },
  // Self-Destruct, revision 4692572, and Explosion, revision 4681312: the user faints.
  'self-destruct': { hpCut: [{ target: 'user', fraction: [1, 1], of: 'current' }] },
  explosion: { hpCut: [{ target: 'user', fraction: [1, 1], of: 'current' }] },
};

/** What single moves gain as Plus Moves (Bulbapedia, Plus Move, revision 4663448). */
export const ZA_PLUS_EFFECTS: Readonly<Record<string, Readonly<Pick<MoveVariant, 'heal' | 'drain' | 'chance' | 'critRatio'>>>> = {
  recover: { heal: [2, 5] },
  'morning-sun': { heal: [2, 5] },
  synthesis: { heal: [2, 5] },
  moonlight: { heal: [2, 5] },
  wish: { heal: [2, 5] },
  'shore-up': { heal: [3, 5] },
  'dream-eater': { drain: [13, 20] },
  'ancient-power': { chance: 60 },
  'ominous-wind': { chance: 60 },
  'charge-beam': { chance: 100 },
  scald: { chance: 50 },
  'fake-out': { critRatio: 7 },
  'first-impression': { critRatio: 7 },
};

/**
 * The five moves whose move box states another duration, in seconds, than the za-textport dump. `page` ships only where the dump's 0 means no value; elsewhere the dump wins.
 * Every one is a recorded conflict.
 */
export const ZA_DURATIONS: Readonly<Record<string, { page: number; wins: 'page' | 'dump' }>> = {
  'meteor-beam': { page: 15, wins: 'page' },
  'plasma-fists': { page: 15, wins: 'page' },
  'rage-fist': { page: 8, wins: 'page' },
  'power-up-punch': { page: 20, wins: 'dump' },
  'spicy-extract': { page: 15, wins: 'dump' },
};
