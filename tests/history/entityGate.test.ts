import { describe, expect, test } from 'bun:test';
import { hasSpeciesPlace } from '../../scripts/history/entityGate';

describe('hasSpeciesPlace', () => {
  const species = { id: 'a', introducedIn: 3 };
  const formes = [{ id: 'a', introducedIn: 3 }, { id: 'amega', introducedIn: 6 }];

  test('is placed when any forme is present or unknown', () => {
    expect(hasSpeciesPlace(species, formes, 6, { present: ['amega'] })).toBe(true);
    expect(hasSpeciesPlace(species, formes, 6, { present: [], unknown: ['a'] })).toBe(true);
    expect(hasSpeciesPlace(species, formes, 6, { present: ['b'] })).toBe(false);
  });

  test('a group with no forme roster places every species introduced by then', () => {
    expect(hasSpeciesPlace(species, formes, 3, undefined)).toBe(true);
    expect(hasSpeciesPlace(species, formes, 2, undefined)).toBe(false);
  });

  test('a forme introduced later does not place the species', () => {
    expect(hasSpeciesPlace(species, formes, 5, { present: ['amega'] })).toBe(false);
  });
});
