import { z } from 'zod';
import { orMissing } from '../history/markers.ts';
import { overlaySchemas } from './overlay.ts';
import { Id } from './primitives.ts';

const sparse = <T extends z.ZodRawShape>(shape: T) =>
  z.record(Id, z.object(shape).strict().refine(row => Object.keys(row).length > 0, { message: 'an index row with no difference is left out' }))
    .refine(rows => Object.keys(rows).length > 0, { message: 'a kind with no rows is left out' }).optional();

/**
 * `indexes/version-groups/{vg}.json` (spec 10.2) and `indexes/item-holders.json`. The row fields take their shapes from the derived
 * overlay schemas, so a field holds a marker only where the record's overlay can.
 */
export function indexSchemas() {
  const { forme, move, ability, item } = overlaySchemas();
  return {
    versionGroupIndex: z.object({
      formes: sparse({ types: forme.shape.types!, abilities: orMissing(z.array(Id).min(1)).optional() }),
      moves: sparse({
        name: move.shape.name!, type: move.shape.type!, category: move.shape.category!, power: move.shape.power!,
        accuracy: move.shape.accuracy!, pp: move.shape.pp!, flags: move.shape.flags!,
      }),
      abilities: sparse({ name: ability.shape.name!, flags: ability.shape.flags! }),
      items: sparse({ name: item.shape.name!, pocket: item.shape.pocket! }),
    }).strict(),
    itemHolders: z.record(Id, z.array(z.tuple([Id, Id, z.number().int().min(1).max(100)])).min(1)),
  };
}
