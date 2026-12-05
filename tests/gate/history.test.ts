import { expect, test } from 'bun:test';
import { validate } from '../../scripts/checks/gate';
import { checkHistoryKeys } from '../../scripts/checks/history';

const data = new Map<string, unknown>([
  ['versionGroups', [{ id: 'red-blue' }]],
  ['moves', [{ id: 'tackle', history: { 'red-blue': {}, 'red-green-blue': {} } }]],
]);

test('history:keys fails a history key that is no version group, alone and through the gate', () => {
  const message = 'moves "tackle": history key "red-green-blue" is not a version group';
  expect(checkHistoryKeys(data).map(f => f.message)).toEqual([message]);
  const { findings } = validate({ data, outputFiles: {}, fetched: { paged: {} } as never, exceptions: [] });
  expect(findings).toContainEqual({ severity: 'error', check: 'history:keys', message });
});
