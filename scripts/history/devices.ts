import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import type { Finding } from '../pipeline/report';

const Row = z.object({
  id: z.string().min(1),
  field: z.enum(['move.type', 'move.power', 'move.accuracy', 'type.damageTaken', 'isNonstandard']),
  entity: z.string().optional(),
  generations: z.array(z.number().int()).optional(),
  holds: z.unknown(),
  ships: z.string().min(1),
  source: z.string().min(1),
}).strict();

export const DeviceTableSchema = z.object({ entries: z.array(Row) }).strict();
export type DeviceRow = z.infer<typeof Row>;
export type DeviceField = DeviceRow['field'];

const error = (check: string, message: string): Finding => ({ severity: 'error', check, message });

/** The closed table of values `@pkmn` holds only for its simulator. Only a row makes a value a device. */
export class SimulatorDevices {
  private readonly used = new Set<string>();
  private readonly missing = new Map<string, Finding>();

  constructor(private readonly rows: readonly DeviceRow[]) {}

  private find(field: DeviceField, entity: string, generation: number, held: unknown): DeviceRow | undefined {
    const row = this.rows.find(r => r.field === field && isDeepStrictEqual(r.holds, held)
      && (r.entity === undefined || r.entity === entity) && (r.generations === undefined || r.generations.includes(generation)));
    if (row) this.used.add(row.id);
    return row;
  }

  private require(field: DeviceField, entity: string, generation: number, held: unknown): DeviceRow | undefined {
    const row = this.find(field, entity, generation, held);
    if (!row) {
      const place = `${field} of ${entity} in generation ${generation}`;
      this.missing.set(place, error('history:device', `${place} holds ${JSON.stringify(held)}, which no simulator-devices row covers`));
    }
    return row;
  }

  moveType(move: string, generation: number, type: string): string {
    return type === '???' ? this.require('move.type', move, generation, type)?.ships ?? type : type;
  }

  /** A power of 1 stands for no fixed number and ships as none. The caller leaves out Max and generic Z placeholders. */
  power(move: string, generation: number, power: number): number | null {
    return power === 1 && this.require('move.power', move, generation, power) ? null : power;
  }

  /** `true` ships as `always`. Numbers, 100 included, ship as they are. */
  accuracy(move: string, generation: number, accuracy: number | true): number | string {
    return accuracy === true ? this.require('move.accuracy', move, generation, accuracy)?.ships ?? 'always' : accuracy;
  }

  /** An empty chart ships as neutral to every attacking type. */
  damageTaken(type: string, generation: number, chart: Readonly<Record<string, number>>, attacking: readonly string[]): Record<string, number> {
    if (Object.keys(chart).length || !this.require('type.damageTaken', type, generation, {})) return { ...chart };
    return Object.fromEntries(attacking.map(name => [name, 0]));
  }

  /** Notes an entry the base hides because the simulator keeps it only as `Future`. */
  future(entity: string, generation: number): void {
    this.require('isNonstandard', entity, generation, 'Future');
  }

  /** Values no row covers, then rows that covered nothing. */
  findings(): Finding[] {
    const stale = this.rows.filter(r => !this.used.has(r.id)).map(r => error('history:device-stale', `simulator-devices row "${r.id}" covers nothing`));
    return [...this.missing.values(), ...stale];
  }
}
