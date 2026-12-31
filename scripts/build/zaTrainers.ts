/**
 * Legends: Z-A's trainer teams from za-textport. A row joins a Bulbapedia team on formes and levels and adds its values there; every other row is a battle of its
 * own, with no name and no place.
 */

import type { ZaTrainerData, ZaTrainerMon, ZaTrainerRow } from '../history/zaTrainersSource';
import type { TrainerBattle, TrainerPokemon, TrainerTeam, TrainerTeamCondition } from '../../src/records';
import { idOf } from './trainers';

export interface ZaTrainerInput {
  data: ZaTrainerData;
  /** The forme of a national number and form index. */
  forme(national: number, form: number): string;
  move(num: number): string;
  item(num: number): string;
  /** `tables/za-trainer-suffixes.json`. */
  suffixes: Readonly<Record<string, TrainerTeamCondition>>;
  /** The segment of an ID that marks someone who fights beside the player, from the same table. */
  partner: string;
}

/** The forme of each national number and form index. Formes that share a row are listed base first, and the appearance rows name the cosmetic forms. */
export function zaFormes(entries: readonly { forme: string; national: number; form: number }[], appearances: readonly { forme: string; national: number; forms: readonly number[] }[]): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  for (const e of entries) if (!map.has(`${e.national}:${e.form}`)) map.set(`${e.national}:${e.form}`, e.forme);
  for (const a of appearances) for (const form of a.forms) map.set(`${a.national}:${form}`, a.forme);
  return map;
}

const shape = (members: readonly { forme: string; level?: number }[]) => members.map(m => `${m.forme}:${m.level}`).sort().join(' ');

function member(mon: ZaTrainerMon, { forme, move, item }: ZaTrainerInput): TrainerPokemon {
  const evs = Object.fromEntries((['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const).flatMap((stat, i) => (mon.evs[i] ? [[stat, mon.evs[i]]] : [])));
  return {
    forme: forme(mon.national, mon.form) as TrainerPokemon['forme'],
    level: mon.level,
    ...(mon.gender && { gender: mon.gender }),
    ...(mon.item && { heldItem: item(mon.item) as TrainerPokemon['heldItem'] }),
    ...(mon.moves.length > 0 ? { moves: mon.moves.map(move) as TrainerPokemon['moves'] } : { defaultMoves: true as const }),
    ...(mon.plus.length > 0 && { plusMoves: mon.plus.map(move) as TrainerPokemon['plusMoves'] }),
    ...(Object.keys(evs).length > 0 && { evs }),
    ...(mon.alpha && { alpha: true as const }),
  };
}

/** The Hyperspace pool a row is drawn from: the ID of a `dim_rank` row without its number. */
const poolOf = (id: string) => (id.startsWith('dim_rank') ? idOf(id.replace(/_\d+$/, '').replaceAll('_', ' ')) : undefined);

interface ZaTeam {
  ids: string[];
  pools: string[];
  type: string;
  team: TrainerTeam;
}

/** Rows that are equal in everything but their ID are one team. */
function teams(input: ZaTrainerInput): ZaTeam[] {
  const byValues = new Map<string, ZaTrainerRow[]>();
  for (const row of input.data.rows) {
    const { id: _, ...values } = row;
    const key = JSON.stringify(values);
    byValues.set(key, [...(byValues.get(key) ?? []), row]);
  }
  return [...byValues.values()].map((rows): ZaTeam => {
    const [{ type, rank, money, mega, ai, party }] = rows as [ZaTrainerRow];
    const ids = rows.map(row => row.id);
    const pools = [...new Set(ids.flatMap(id => poolOf(id) ?? []))];
    return {
      ids, pools, type,
      team: {
        ...(ai.length > 0 && { aiFlags: ai }),
        ...(mega && { megaEvolves: true as const }),
        sourceIds: ids,
        ...(rank > 0 && { royaleRank: rank }),
        ...(money > 0 && { prizeRate: money }),
        ...(pools.length > 0 && { pools }),
        members: party.map(mon => member(mon, input)),
      },
    };
  });
}

export interface ZaTrainers {
  battles: TrainerBattle[];
  /** The IDs of the rows that no Bulbapedia team names. */
  unnamed: string[];
  /** The ID endings of the table that no joined team bears out, so they are not applied. */
  unproven: string[];
}

const suffixOf = (id: string) => id.slice(id.lastIndexOf('_') + 1);

const ZA_GAMES: readonly string[] = ['legends-za', 'mega-dimension'];

export function joinZa(battles: readonly TrainerBattle[], input: ZaTrainerInput): ZaTrainers {
  const isZa = (battle: TrainerBattle) => battle.games.some(game => ZA_GAMES.includes(game));
  const all = teams(input);
  const places = new Map<string, { team: TrainerTeam; cls?: string; partner: boolean }[]>();
  for (const battle of battles.filter(isZa)) {
    for (const trainer of battle.trainers) {
      for (const team of trainer.teams) {
        const at = shape(team.members);
        places.set(at, [...(places.get(at) ?? []), { team, cls: trainer.class, partner: trainer.role === 'partner' }]);
      }
    }
  }
  const byShape = Map.groupBy(all, one => shape(one.team.members));
  const joined = new Map<TrainerTeam, ZaTeam>();
  const classes = new Map<string, Set<string | undefined>>();
  const isPartner = (ids: readonly string[]) => ids.every(id => id.split('_').includes(input.partner));
  let partnerProven = false;
  for (const [at, [one, ...more]] of byShape) {
    const [place, ...others] = places.get(at) ?? [];
    // One row and one team, else nothing says which is which.
    if (!place || others.length > 0 || more.length > 0) continue;
    joined.set(place.team, one!);
    partnerProven ||= place.partner && isPartner(one!.ids);
    classes.set(one!.type, (classes.get(one!.type) ?? new Set()).add(place.cls));
  }
  const classOf = (type: string) => {
    const found = classes.get(type);
    return found?.size === 1 ? [...found][0] : undefined;
  };
  const added = new Set([...joined.values()]);
  const proven = new Map(Object.entries(input.suffixes).filter(([suffix, when]) => [...joined].some(([team, one]) =>
    one.ids.some(id => suffixOf(id) === suffix) && Object.entries(when).every(([key, value]) => team.when?.[key as keyof TrainerTeamCondition] === value))));
  /** The condition every ID of a team ends in. */
  const conditionOf = (ids: readonly string[]) => (new Set(ids.map(suffixOf)).size === 1 ? proven.get(suffixOf(ids[0]!)) : undefined);
  const out = battles.map((battle): TrainerBattle => (!isZa(battle) ? battle : {
    ...battle,
    trainers: battle.trainers.map(trainer => ({
      ...trainer,
      teams: trainer.teams.map((team): TrainerTeam => {
        const row = joined.get(team)?.team;
        if (!row) return team;
        const left = [...row.members];
        const members = team.members.map(m => {
          const [from] = left.splice(left.findIndex(x => x.forme === m.forme && x.level === m.level), 1);
          // The game's own numbers win over the page's.
          const { defaultMoves, ...rest } = from!;
          return { ...m, ...rest, ...(!m.moves && defaultMoves && { defaultMoves }) };
        });
        return { ...team, ...row, members };
      }),
    })),
  }));
  const unnamed: string[] = [];
  for (const one of all) {
    if (added.has(one)) continue;
    unnamed.push(...one.ids);
    const cls = classOf(one.type);
    const when = conditionOf(one.ids);
    out.push({
      id: ['no-place', ...(cls ? [cls] : []), idOf(one.ids[0]!.replaceAll('_', ' '))].join('-'),
      games: [(one.pools.length > 0 ? 'mega-dimension' : 'legends-za') as TrainerBattle['games'][number]],
      trainers: [{ ...(cls && { class: cls }), ...(partnerProven && isPartner(one.ids) && { role: 'partner' as const }), teams: [{ ...(when && { when }), ...one.team }] }],
    });
  }
  return { battles: out, unnamed, unproven: [...Object.keys(input.suffixes).filter(suffix => !proven.has(suffix)), ...(partnerProven ? [] : [input.partner])] };
}
