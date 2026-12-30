import type { AbilityId, FormeEvent, FormeId, ItemId, MoveId, NatureId } from '../../src/records';
import type { ChampionsGift } from '../history/bulbapediaGiftsSource';
import type { SerebiiGift } from '../history/serebiiGiftsSource';
import { squash } from '../history/serebiiSource';

/** Champions has no levels: it battles every Pokémon at 50. */
const CHAMPIONS_LEVEL = 50;
const BALLS: Readonly<Record<string, ItemId>> = { cherish: 'cherish-ball' };

// The page of event distributions writes Icy Wind this way on one gift; Serebii's row of the same gift has Icy Wind.
const MOVE_MISSPELLINGS: Readonly<Record<string, string>> = { icewind: 'icywind' };

export interface ChampionsGiftInput {
  /** Bulbapedia's gifts, with what Serebii adds. */
  gifts: readonly ChampionsGift[];
  /** Gifts only Serebii lists, which give no gender, form or ball. */
  serebiiOnly: readonly SerebiiGift[];
  species: Readonly<Record<string, { num: number; formes: readonly FormeId[] }>>;
  formes: ReadonlySet<FormeId>;
  moves: ReadonlySet<MoveId>;
  abilities: ReadonlySet<AbilityId>;
}

/** The `Forme.events` rows of the Champions gifts, by forme, in date order. */
export function buildChampionsGifts({ gifts, serebiiOnly, species, formes, moves, abilities }: ChampionsGiftInput): Map<FormeId, FormeEvent[]> {
  const byDex = new Map(Object.values(species).map(s => [s.num, s.formes[0]!]));
  const idsBySquash = (ids: ReadonlySet<string>) => new Map([...ids].map(id => [squash(id), id]));
  const moveIds = idsBySquash(moves);
  const abilityIds = idsBySquash(abilities);
  const known = (ids: ReadonlyMap<string, string>, name: string, at: string): string => {
    const id = ids.get(name);
    if (id === undefined) throw new Error(`${at}: ${name} is unknown`);
    return id;
  };
  const out = new Map<FormeId, FormeEvent[]>();
  for (const gift of [...gifts, ...serebiiOnly.map(g => ({ ...g, form: undefined, gender: undefined, ball: undefined, shiny: undefined }))]) {
    const at = `Champions gift ${gift.species}`;
    const base = byDex.get(gift.dex);
    if (base === undefined) throw new Error(`${at}: no species ${gift.dex}`);
    const suffix = gift.form === 'battlebond' ? 'bond' : gift.form;
    // Tatsugiri's Curly form and the male or female of a species with one forme are the base forme.
    const named = `${base}-${suffix}`;
    const forme = suffix !== undefined && formes.has(named) ? named : base;
    if (suffix === 'alola' || suffix === 'bond') if (forme === base) throw new Error(`${at}: no forme ${named}`);
    const event: FormeEvent = {
      generation: 9,
      level: CHAMPIONS_LEVEL,
      moves: gift.moves.map(m => known(moveIds, MOVE_MISSPELLINGS[m] ?? m, at)),
      ...(gift.shiny ? { shiny: gift.shiny } : {}),
      ...(gift.gender ? { gender: gift.gender === 'male' ? 'M' : 'F' } : {}),
      nature: gift.nature as NatureId,
      abilities: [known(abilityIds, gift.ability, at)],
      ...(gift.ball ? { ball: BALLS[gift.ball] ?? known(new Map(), gift.ball, at) } : {}),
      versionGroup: 'champions',
      statPoints: gift.statPoints,
      ...(gift.startDate ? { startDate: gift.startDate } : {}),
      ...(gift.endDate ? { endDate: gift.endDate } : {}),
    };
    out.set(forme, [...(out.get(forme) ?? []), event]);
  }
  for (const events of out.values()) events.sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? ''));
  return out;
}
