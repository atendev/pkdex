import { unwrap } from '../../scripts/build/lib/gameText';
import { describe, expect, test } from 'bun:test';
import { addFlavorText, type FlavorTextInput } from '../../scripts/build/descriptions';
import { ExceptionSet } from '../../scripts/pipeline/exceptions';
import { TextRedactions } from '../../scripts/pipeline/redactions';
import type { RawEntityFlavorText } from '../../scripts/pipeline/rawTypes';

type Item = { id: string; sourceIds: { pokeapi?: string }; effect?: string };

const redactions = (...keys: string[]) => new TextRedactions(new ExceptionSet('text-redactions', keys.map(key => ({ key, reason: 'test', added: '2026-12-28' }))));
const row = (group: string, text: string): RawEntityFlavorText => ({ item: { name: 'master-ball' }, versiongroup: { name: group }, flavor_text: text });

const build = (rows: RawEntityFlavorText[], extra: Partial<FlavorTextInput<Item>> = {}) => addFlavorText<Item>({
  kind: 'item',
  records: { masterball: { id: 'masterball', sourceIds: { pokeapi: 'master-ball' } } },
  rows,
  bulbapedia: {},
  groups: {
    'x-y': { generation: 6 },
    'omega-ruby-alpha-sapphire': { generation: 6 },
    'sword-shield': { generation: 8 },
    'the-isle-of-armor': { generation: 8, expansionOf: 'sword-shield' },
  },
  presence: {},
  redactions: redactions(),
  ...extra,
});

describe('flavorText', () => {
  test('identical text appears once with all its version groups, oldest first', () => {
    const built = build([row('sword-shield', 'B'), row('omega-ruby-alpha-sapphire', 'A\nball.'), row('x-y', 'A ball.')]);
    expect(built.masterball!.flavorText).toEqual([
      { text: 'A ball.', versionGroups: ['x-y', 'omega-ruby-alpha-sapphire'] },
      { text: 'B', versionGroups: ['sword-shield'] },
    ]);
  });

  test('placeholders, unfilled variables and removed moves do not ship', () => {
    const texts = ['N/A', '---', '—', 'Dummy Data', 'Restores [VAR 0100] HP.', 'This move can’t be used.\nIt’s recommended that this move is forgotten.'];
    for (const text of texts) expect(build([row('x-y', text)]).masterball).not.toHaveProperty('flavorText');
  });

  test('a move that only forbids using it twice in a row keeps its text', () => {
    expect(build([row('x-y', 'This move can’t be used twice in a row.')]).masterball!.flavorText).toHaveLength(1);
  });

  test('Bulbapedia fills only the groups PokeAPI has no text for, and no DLC group whose base game has text', () => {
    const built = build([row('x-y', 'PokeAPI')], {
      bulbapedia: { masterball: [
        { group: 'x-y', text: 'wiki' }, { group: 'sword-shield', text: 'wiki' }, { group: 'the-isle-of-armor', text: 'other' },
      ] },
    });
    expect(built.masterball!.flavorText).toEqual([
      { text: 'PokeAPI', versionGroups: ['x-y'] },
      { text: 'wiki', versionGroups: ['sword-shield'] },
    ]);
  });

  test('a generation row fills the groups of that generation where the record is present', () => {
    const built = build([], {
      bulbapedia: { masterball: [{ generation: 6, text: 'six' }] },
      presence: { 'x-y': { items: { present: ['masterball'] } } as never },
    });
    expect(built.masterball!.flavorText).toEqual([{ text: 'six', versionGroups: ['x-y'] }]);
  });

  test('a redaction removes the field it names', () => {
    const built = build([row('x-y', 'A ball.')], { redactions: redactions('item:masterball:flavorText') });
    expect(built.masterball).not.toHaveProperty('flavorText');
  });

  test('a redaction of a record with no text fails as stale', () => {
    expect(() => build([], { redactions: redactions('item:masterball:flavorText') })).toThrow('stale text redactions: item:masterball:flavorText');
  });
});

test('invisible layout characters never ship', () => {
  expect(unwrap('Dragon-​ and Water­\ntype')).toBe('Dragon- and Watertype');
});
