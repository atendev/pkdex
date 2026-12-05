import type { z } from 'zod';
import type { Availability } from '../../schema/primitives.ts';

export type AvailabilityValue = z.infer<typeof Availability>;

/** Maps @pkmn `isNonstandard` to the shared availability enum (spec 4.6, 6.1). CAP content never ships. */
export function availabilityOf(isNonstandard: string | null | undefined): AvailabilityValue {
  switch (isNonstandard) {
    case null:
    case undefined: return 'standard';
    case 'Past':
    case 'Gmax':
    case 'Legends': return 'past';
    case 'Future': return 'future';
    case 'LGPE': return 'lgpe';
    case 'Unobtainable': return 'unobtainable';
    default: throw new Error(`no availability for isNonstandard ${JSON.stringify(isNonstandard)}`);
  }
}
