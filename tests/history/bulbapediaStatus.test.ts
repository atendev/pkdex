import { describe, expect, test } from 'bun:test';
import { buildStatusConditions } from '../../scripts/build/statusConditions';
import { extractStatusConditions } from '../../scripts/history/bulbapediaStatus';
import { proseProblems, type BulbapediaData } from '../../scripts/history/bulbapediaSource';

const FROST = `=====Frostbite=====
Frostbite is a status condition exclusive to {{g|Legends: Arceus}}, replacing the freeze condition. It inflicts damage equal to 1/12 of the target's maximum HP every turn, and it halves damage dealt by its [[special move]]s. {{type|Ice}} Pokémon cannot get frostbite.

{{movedesc|ice}}
`;
const DROWSY = `=====Drowsy=====
Drowsy is a status condition exclusive to {{g|Legends: Arceus}} and {{g|Legends: Z-A}}, replacing the sleep condition. In Legends: Arceus, it may cause the afflicted Pokémon to be unable to move. They take 1.33 times the damage. In Legends: Z-A, it instead doubles the length of the Pokémon's attack [[cooldown]]s.

{{movedesc|status}}
`;
const PAGE = `intro\n${FROST}\nmiddle\n${DROWSY}\ntail`;
const where = 'statusCondition';

describe('extractStatusConditions', () => {
  test('reads the numbers, the version groups and the types', () => {
    const out = extractStatusConditions(PAGE, where);
    expect(out).toEqual({
      frostbite: { replaces: 'freeze', rules: [{ versionGroups: ['legends-arceus'], residualDamage: [1, 12], specialDamageDealt: 0.5, immuneTypes: ['ice'] }] },
      drowsy: { replaces: 'sleep', rules: [{ versionGroups: ['legends-arceus'], damageTaken: 1.33, mayFailToAct: true }, { versionGroups: ['legends-za'], cooldownMultiplier: 2 }] },
    });
    expect(proseProblems(out)).toEqual([]);
  });

  test.each([
    ['a missing section', PAGE.replace('=====Frostbite=====', '=====Frost====='), 'no section "Frostbite"'],
    ['another fraction', PAGE.replace('1/12', '1/16'), null],
    ['a game outside the list', PAGE.replace('{{g|Legends: Z-A}}', '{{g|Pokémon Champions}}'), 'unknown game'],
    ['frostbite in a second game', PAGE.replace('exclusive to {{g|Legends: Arceus}}, replacing the freeze', 'exclusive to {{g|Legends: Arceus}} and {{g|Legends: Z-A}}, replacing the freeze'), 'no longer Legends: Arceus only'],
    ['no immunity', PAGE.replace('Pokémon cannot get frostbite', 'Pokémon can get frostbite'), 'no frostbite immunity'],
    ['no halving', PAGE.replace('halves damage dealt by its', 'changes damage dealt by its'), 'no special move halving'],
    ['no damage multiplier', PAGE.replace('1.33 times the damage', 'more damage'), 'no drowsy damage taken'],
    ['no cooldown doubling', PAGE.replace('doubles the length', 'changes the length'), 'no Z-A cooldown doubling'],
    ['a status that replaces another', PAGE.replace('replacing the sleep', 'replacing the burn'), 'expected to replace sleep'],
  ])('stops on %s', (_name, wikitext, message) => {
    if (message === null) {
      expect(extractStatusConditions(wikitext, where).frostbite!.rules[0]!.residualDamage).toEqual([1, 16]);
      return;
    }
    expect(() => extractStatusConditions(wikitext, where)).toThrow(message);
  });
});

describe('buildStatusConditions', () => {
  const raw = (extract: unknown): BulbapediaData => ({ site: 's', retrieved: null, pages: {}, revisions: {}, extracts: { statusCondition: extract } });
  const groups = new Set(['legends-arceus', 'legends-za']);
  const types = new Set(['ice']);
  const good = extractStatusConditions(PAGE, where);

  test('names both statuses and checks them against the schema', () => {
    const out = buildStatusConditions(raw(good), groups, types);
    expect(Object.keys(out)).toEqual(['frostbite', 'drowsy']);
    expect(out.frostbite!.name).toBe('Frostbite');
    expect(out.drowsy!.rules).toHaveLength(2);
  });

  test('stops when the page was not read, a version group or type is unknown, or a status is missing', () => {
    expect(() => buildStatusConditions({ ...raw(good), extracts: {} }, groups, types)).toThrow('was not read');
    expect(() => buildStatusConditions(raw(good), new Set(['legends-arceus']), types)).toThrow('unknown version group legends-za');
    expect(() => buildStatusConditions(raw(good), groups, new Set())).toThrow('unknown type ice');
    expect(() => buildStatusConditions(raw({ frostbite: good.frostbite }), groups, types)).toThrow('drowsy: not on the page');
    expect(() => buildStatusConditions(raw({ ...good, thaw: good.frostbite }), groups, types)).toThrow('outside the closed set');
  });

  test('a version group in two rules of one status fails the schema', () => {
    const dup = { ...good, drowsy: { replaces: 'sleep', rules: [{ versionGroups: ['legends-za'] }, { versionGroups: ['legends-za'], cooldownMultiplier: 2 }] } };
    expect(() => buildStatusConditions(raw(dup), groups, types)).toThrow();
  });
});
