import { describe, expect, test } from 'bun:test';
import { buildPresence, DLC_BASE } from '../../scripts/presence/build';
import { PresenceRosterSchema } from '../../scripts/schema/world.ts';
import { marker } from '../../scripts/history/markers';
import golden from '../golden/presence.json';
import { entry, presenceInput } from './fixture';

describe('buildPresence', () => {
  test('matches the golden rosters', () => {
    expect(buildPresence(presenceInput()).presence).toEqual(golden as never);
  });

  test('every golden roster passes the output schema', () => {
    for (const roster of Object.values(golden)) expect(PresenceRosterSchema.safeParse(roster).success).toBe(true);
  });

  test('a DLC group is its base game, and a not-in-sources kind has no key', () => {
    const built = buildPresence(presenceInput()).presence;
    for (const [dlc, base] of Object.entries(DLC_BASE)) if (built[dlc] && built[base]) expect(JSON.stringify(built[dlc])).toBe(JSON.stringify(built[base]));
    expect(built.xd!.formes).toBeUndefined();
    expect(built['legends-za']!.items).toBeUndefined();
  });

  test('the counts are the length of each present list', () => {
    const { counts, presence } = buildPresence(presenceInput());
    expect(counts['presence.scarlet-violet.items']).toBe(presence['scarlet-violet']!.items!.present.length);
    expect(counts['presence.xd.moves']).toBe(1);
    expect(counts['presence.xd.formes']).toBeUndefined();
  });

  test('an item @pkmn lists and PokeAPI indexes only for other generations is a conflict at a reference group; an item with no index at all is no conflict; the reverse is counted', () => {
    const { comparisons, findings } = buildPresence(presenceInput());
    const disagree = comparisons.filter(c => c.a.value !== c.b.value);
    expect(disagree.map(c => `${c.id}:${c.versionGroup}`)).toEqual(['leftovers:crystal']);
    expect(comparisons.some(c => c.id === 'choice-band')).toBe(false);
    expect(comparisons.every(c => c.kind === 'item' && c.fieldPath === 'presence')).toBe(true);
    expect(findings.filter(f => f.check === 'presence:item-indexed-only').map(f => f.message)).toEqual([
      'sword-shield: 1 items have a PokeAPI game index and are absent in @pkmn (game data, not battle legality)',
    ]);
  });

  test('exception entries that name nothing real are errors', () => {
    const { findings } = buildPresence(presenceInput([
      entry('forme:no-such:sword-shield:unknown'),
      entry('forme:bulbasaur:the-teal-mask:unknown'),
      entry('forme:bulbasaur:xd:unknown'),
      entry('forme:bulbasaur:nowhere:unknown'),
    ]));
    const messages = findings.filter(f => f.check === 'presence:exception').map(f => f.message);
    expect(messages).toHaveLength(4);
    expect(messages[0]).toContain('no formes record "no-such"');
    expect(messages[1]).toContain('name the base game');
    expect(messages[2]).toContain('not-in-sources');
    expect(messages[3]).toContain('unknown version group');
  });

  test('an entry counts as used only when it changes its cell; one the sources already agree with is stale', () => {
    const input = presenceInput([
      entry('move:thunderbolt:legends-za:present'),
      entry('move:nihil-light:legends-za:present'),
      entry('forme:chikorita:sword-shield:unknown'),
    ]);
    buildPresence(input);
    expect(input.exceptions.stale().map(e => e.key)).toEqual(['move:thunderbolt:legends-za:present']);
  });

  test('a marker introducedIn is left out of the roster entity, and the item stays listed', () => {
    const input = presenceInput();
    const withMarker = { ...input.items, 'choice-band': { ...input.items['choice-band']!, introducedIn: marker('no-source') } };
    const { introducedIn: _gone, ...bare } = input.items['choice-band']!;
    const without = { ...input.items, 'choice-band': bare };
    expect(buildPresence({ ...input, items: withMarker }).presence).toEqual(buildPresence({ ...input, items: without }).presence);
    expect(buildPresence({ ...input, items: withMarker }).presence['sword-shield']!.items!.present).toContain('choice-band');
  });

  test('a second entry for one cell is an error', () => {
    const { findings } = buildPresence(presenceInput([entry('forme:bulbasaur:yellow:unknown'), entry('forme:bulbasaur:yellow:present')]));
    expect(findings.map(f => f.message).join('\n')).toContain('the cell already has an entry');
  });
});
