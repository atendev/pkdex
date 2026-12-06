import { describe, expect, test } from 'bun:test';
import table from '../../tables/simulator-devices.json';
import { DeviceTableSchema, SimulatorDevices } from '../../scripts/history/devices';

const devices = () => new SimulatorDevices(DeviceTableSchema.parse(table).entries);

describe('simulator devices', () => {
  test('ships the tabled values', () => {
    const d = devices();
    expect(d.moveType('bide', 1, '???')).toBe('normal');
    expect(d.moveType('curse', 3, '???')).toBe('unknown');
    expect(d.accuracy('swift', 1, true)).toBe('always');
    expect(d.accuracy('pound', 1, 100)).toBe(100);
    expect(d.damageTaken('unknown', 2, {}, ['fire', 'water'])).toEqual({ fire: 0, water: 0 });
    d.future('terablast', 1);
    expect(d.findings()).toEqual([]);
  });

  test('fails a device-shaped value no row covers', () => {
    const d = devices();
    d.moveType('curse', 5, '???');
    d.damageTaken('fire', 2, {}, ['fire']);
    expect(d.findings().filter(f => f.check === 'history:device')).toHaveLength(2);
  });

  test('fails a row that covers nothing', () => {
    expect(devices().findings().filter(f => f.check === 'history:device-stale')).toHaveLength(12);
  });
});
