import type { CapBuild } from '../build/cap.ts';
import type { Finding } from '../pipeline/report';
import type { SpecialEntry } from '../schema/apart.ts';

type Records = Readonly<Record<string, unknown>>;

type Abilities = { abilities?: Record<string, string> };

export interface ApartInput {
  cap: Partial<CapBuild>;
  special: Readonly<Record<string, SpecialEntry>>;
  /** Ordinary records by type. */
  species: Records;
  formes: Records;
  moves: Records;
  abilities: Records;
  items: Records;
  /** Pokémon Conquest's own ability IDs, which its files name. */
  conquestAbilities: Records;
  /** Every ordinary file of the tree, as written. */
  files: ReadonlyMap<string, string>;
}

/** CAP and special IDs stay out of ordinary data: none equals an ordinary ID of its type, and no ordinary file names one. */
export function checkApart(input: ApartInput): Finding[] {
  const findings: Finding[] = [];
  const err = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const { cap, special } = input;
  const types = [
    ['species', cap.species, input.species], ['formes', cap.formes, input.formes], ['moves', cap.moves, input.moves],
    ['abilities', cap.abilities, input.abilities], ['items', cap.items, input.items],
    ['species', special, input.species], ['formes', special, input.formes], ['species and CAP', special, cap.species ?? {}], ['formes and CAP', special, cap.formes ?? {}],
  ] as const;
  for (const [type, apart, ordinary] of types) {
    for (const id of Object.keys(apart ?? {})) if (Object.hasOwn(ordinary, id)) err('apart-collision', `"${id}" is in both ${type}`);
  }

  // An ID that is also an ordinary ID of another type, such as the move and CAP ability `rebound`, can only be told apart by field.
  const ordinary = new Set([input.species, input.formes, input.moves, input.abilities, input.items, input.conquestAbilities].flatMap(r => Object.keys(r)));
  const apart = new Set([cap.species, cap.formes, cap.moves, cap.abilities, cap.items, special].flatMap(r => Object.keys(r ?? {})));
  const only = [...apart].filter(id => !ordinary.has(id));
  if (only.length > 0) {
    const named = new RegExp(`"(${only.join('|')})"`);
    for (const [path, content] of input.files) {
      const found = named.exec(content);
      if (found) err('apart-reference', `${path} names the CAP or special ID "${found[1]}"`);
    }
  }
  const capAbilities = Object.keys(cap.abilities ?? {}).filter(id => ordinary.has(id) && !Object.hasOwn(input.abilities, id));
  for (const [id, forme] of Object.entries(input.formes)) {
    const { abilities, history } = forme as Abilities & { history?: Record<string, Abilities> };
    for (const own of [abilities, ...Object.values(history ?? {}).map(h => h.abilities)]) {
      for (const ability of Object.values(own ?? {})) {
        if (capAbilities.includes(ability)) err('apart-reference', `forme ${id} names the CAP ability "${ability}"`);
      }
    }
  }
  return findings;
}
