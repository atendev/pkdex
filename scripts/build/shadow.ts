import { isDeepStrictEqual } from 'node:util';
import { Dex } from '@pkmn/dex';
import { SHADOW_TYPE_ID } from '../history/chart.ts';
import { marker } from '../history/markers.ts';
import type { Comparison } from '../history/conflicts.ts';
import type { TargetRow } from '../history/targets.ts';
import { bulbapediaEffects, checkBulbapediaShadow, checkEffectText, hpCutOf, readEffectText, type ShadowExtract, type ShadowRushExtract, type TableReading } from '../history/bulbapediaShadow';
import { effectFields, XD_GROUP, XDCODE_NAME, type XdCode } from '../history/xdCode.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import type { AlmarsShadowMove } from '../history/almarsSource';
import type { Finding } from '../pipeline/report';
import { toId } from '../ids/toId.ts';
import type { RawMoveValues, RawShadowMove } from '../pipeline/rawTypes';
import type { TextRedactions } from '../pipeline/redactions';

/** PokeAPI ids of the Shadow moves. Any other move id over 10000 fails the build (spec 9.2). */
const FIRST_SHADOW_ID = 10001;
const LAST_SHADOW_ID = 10018;

/** The move fields a Shadow move marks `no-source` where the XD tables give no value (spec 9.2). */
export const SHADOW_MISSING_FIELDS = ['num', 'pp', 'flags', 'critRatio', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko', 'hpCut', 'weather', 'removesScreens'] as const;
/** The fields a Shadow move's effect number decides. They are all marked when the build cannot read the number. */
const EFFECT_FIELDS = ['critRatio', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko', 'hpCut', 'weather', 'removesScreens'] as const;

export interface PkmnMoveValue {
  id: string;
  accuracy: number | true;
  target: string;
}

const gen3Moves = (): PkmnMoveValue[] => Dex.forGen(3).moves.all()
  .filter(m => m.exists && m.gen <= 3 && m.isNonstandard !== 'CAP' && !m.placeholderFor)
  .map(m => ({ id: m.id, accuracy: m.accuracy, target: m.target }));

/** Moves both sources have, matched on the `@pkmn` ID (the PokeAPI name without hyphens). */
const shared = (values: readonly RawMoveValues[], moves: readonly PkmnMoveValue[]) => {
  const byId = new Map(moves.map(m => [m.id, m]));
  return values.flatMap(v => {
    const pkmn = byId.get(v.name.replaceAll('-', ''));
    return pkmn ? [{ pokeapi: v, pkmn }] : [];
  });
};

const strictMajority = (matches: number, total: number) => matches * 2 > total;

export interface ShadowMoveInput {
  rows: readonly RawShadowMove[];
  values: readonly RawMoveValues[];
  targets: readonly TargetRow[];
  redactions: TextRedactions;
  /** `@pkmn`'s Generation 3 moves. */
  moves?: readonly PkmnMoveValue[];
  /** The XD tables. Where a row has a value, it fills the field or wins over PokeAPI's, and a disagreement goes to `comparisons`. */
  xd?: XdCode;
  comparisons?: Comparison[];
  /** Bulbapedia's Shadow move page, read into numbers and join keys. It fills the effect fields of a move whose effect number the XD build cannot read (ticket 125). */
  bulbapedia?: ShadowExtract;
  /** Bulbapedia's Shadow Rush page. With `bulbapedia` it gives Colosseum's Shadow Rush its power and HP cost (ticket 153). */
  rush?: ShadowRushExtract;
  /** Almar's Colosseum Shadow move list, which must give the page's power. */
  almars?: readonly AlmarsShadowMove[];
  findings?: Finding[];
}

/** Colosseum's official description of Shadow Rush, from Bulbapedia's move page, revision 4629696. */
const COLOSSEUM_RUSH_TEXT = { text: 'An attack that is so harsh, it also hurts the attacker.', versionGroups: ['colosseum' as const] };

/**
 * Colosseum's overlay for Shadow Rush, the one Shadow move that game has. Its effect text is PokeAPI's, which is wrong for Colosseum, so it is marked.
 * Without both Bulbapedia pages the power and cost are marked too, so a Colosseum view never reads XD's.
 */
function colosseumRush({ bulbapedia, rush, almars, findings }: Pick<ShadowMoveInput, 'bulbapedia' | 'rush' | 'almars' | 'findings'>, text: { effect: boolean; shortEffect: boolean }) {
  const prose = {
    ...(text.effect ? { effect: marker('no-source') } : {}),
    ...(text.shortEffect ? { shortEffect: marker('no-source') } : {}),
  };
  if (!bulbapedia || !rush) {
    findings?.push({ severity: 'warn', check: 'shadow:colosseum-rush', message: "a Bulbapedia page is missing, so Colosseum's Shadow Rush has no power or HP cut" });
    return { power: marker('no-source'), ...prose, hpCut: marker('no-source') };
  }
  const colosseum = bulbapedia['colosseum/shadow-rush'];
  if (!colosseum?.recoil || bulbapedia['xd/shadow-rush']?.recoil) throw new Error("Bulbapedia's Shadow move page no longer gives Shadow Rush a cost to its user in Colosseum alone");
  if (colosseum.power !== rush.power) throw new Error(`Colosseum Shadow Rush: the Shadow move page gives power ${colosseum.power}, the Shadow Rush page ${rush.power}`);
  const listed = almars?.find(m => m.key === 'shadowrush');
  if (listed?.power !== rush.power) throw new Error(`Colosseum Shadow Rush: Bulbapedia gives power ${rush.power}, Almar's ${listed?.power ?? 'no row'}`);
  return { power: rush.power, ...prose, hpCut: rush.hpCut };
}

/**
 * The Shadow move records, with PokeAPI values at the top level and a `no-source` marker for each field no source supplies.
 * Throws when a PokeAPI row over id 10000 is not a Shadow move, and when the reading of a null accuracy or a mapped target
 * is not what most moves both sources have in Generation 3 say.
 */
export function buildShadowMoves({ rows, values, targets, redactions, moves = gen3Moves(), xd, comparisons, bulbapedia, rush, almars, findings }: ShadowMoveInput) {
  const both = shared(values, moves);
  const nulls = both.filter(m => m.pokeapi.accuracy === null);
  if (!strictMajority(nulls.filter(m => m.pkmn.accuracy === true).length, nulls.length)) {
    throw new Error('a null PokeAPI accuracy no longer reads as "always" on most moves both sources have');
  }
  const mapped = new Map<string, string>();
  const targetOf = (pokeapi: string): string => {
    const held = mapped.get(pokeapi);
    if (held) return held;
    const row = targets.find(t => t.pokeapi === pokeapi);
    if (!row) throw new Error(`no pokeapi-move-targets row maps "${pokeapi}"`);
    const same = both.filter(m => m.pokeapi.movetarget?.name === pokeapi);
    const agree = same.filter(m => m.pkmn.target === row.pkmn).length;
    if (!strictMajority(agree, same.length)) throw new Error(`pokeapi-move-targets "${pokeapi}": ${row.pkmn} is ${agree} of ${same.length} in Generation 3, not a strict majority`);
    mapped.set(pokeapi, row.pkmn);
    return row.pkmn;
  };

  if (bulbapedia && xd) {
    // The page must give the table's power and accuracy for every move, and the sentence rules what the table gives for every move whose effect number the build reads, before they fill the rest.
    const reads = new Map<string, TableReading>();
    for (const row of rows) {
      const table = xd.move(toId(row.movenames[0]?.name ?? ''));
      if (table) reads.set(toId(row.movenames[0]!.name), { fields: effectFields(table, xd.harshlyLowers), power: table.power, accuracy: table.accuracy });
    }
    const problems = checkBulbapediaShadow(bulbapedia, reads);
    if (problems.length > 0) throw new Error(`Bulbapedia's Shadow move page disagrees with the XD table: ${problems.slice(0, 3).join('; ')}`);
  }

  return [...rows].sort((a, b) => a.id - b.id).map(row => {
    if (row.id < FIRST_SHADOW_ID || row.id > LAST_SHADOW_ID || row.type.name !== SHADOW_TYPE_ID) {
      throw new Error(`PokeAPI move ${row.name} (id ${row.id}) is over 10000 and is not a Shadow move`);
    }
    const name = row.movenames[0]?.name;
    const category = row.movedamageclass?.name;
    const target = row.movetarget?.name;
    if (!name || !category || !target || row.priority === null) throw new Error(`Shadow move ${row.name}: PokeAPI lacks its name, damage class, target or priority`);
    const id = toId(name);
    const prose = row.moveeffect?.moveeffecteffecttexts[0];
    const effect = redactions.text('move', id, 'effect', prose?.effect);
    const shortEffect = redactions.text('move', id, 'shortEffect', prose?.short_effect);
    const missing = Object.fromEntries(SHADOW_MISSING_FIELDS.map(field => [field, marker('no-source')])) as Record<(typeof SHADOW_MISSING_FIELDS)[number], ReturnType<typeof marker>>;
    const table = xd?.move(id);
    const power = row.power === null ? undefined : row.power;
    const accuracy = row.accuracy ?? ('always' as const);
    // The table is the game's own value and wins (ADR 0005). It is XD's, so the Shadow record holds it for the moves XD has.
    const compared = (fieldPath: string, held: unknown, value: unknown): unknown => {
      if (table && !isDeepStrictEqual(held, value)) comparisons?.push({ kind: 'move', id, fieldPath, versionGroup: XD_GROUP, a: { source: XDCODE_NAME, value }, b: { source: 'pokeapi', value: held } });
      return table ? value : held;
    };
    // The fields the table fills. Where it gives no effect number the build can read, the effect fields keep their marker.
    const fields: Record<string, unknown> = { ...missing };
    const read = table ? effectFields(table, xd?.harshlyLowers) : undefined;
    if (table) {
      Object.assign(fields, { num: table.row, pp: table.pp, flags: table.flags });
      if (read) {
        for (const field of EFFECT_FIELDS) delete fields[field];
        Object.assign(fields, { critRatio: read.critRatio, ...(read.statChanges ? { statChanges: read.statChanges } : {}), ...(read.ailments ? { ailments: read.ailments } : {}) });
      } else if (bulbapedia?.[`xd/${id}`]) {
        // The effect number is one no ordinary move shares. Bulbapedia's sentence gives the fields it names, and PokeAPI's effect text the user's HP loss of Shadow End. `critRatio` keeps its marker.
        const said = bulbapediaEffects(bulbapedia[`xd/${id}`]!);
        const text = readEffectText(prose?.effect);
        const problems = checkEffectText(said, text);
        if (problems.length > 0) throw new Error(`Shadow move ${id}: Bulbapedia's sentence and PokeAPI's effect text disagree: ${problems.join('; ')}`);
        const screens = said.removesScreens ? text.removesScreens : undefined;
        for (const removed of screens ?? []) if (!moves.some(m => m.id === removed.replaceAll('-', ''))) throw new Error(`Shadow move ${id}: PokeAPI's effect text removes "${removed}", which is not a Generation 3 move`);
        for (const field of EFFECT_FIELDS) if (field !== 'critRatio') delete fields[field];
        const hpCut = hpCutOf(said, text);
        Object.assign(fields, {
          ...(said.statChanges ? { statChanges: said.statChanges } : {}),
          ...(said.ailments ? { ailments: said.ailments } : {}),
          ...(hpCut ? { hpCut } : {}),
          ...(said.weather ? { weather: said.weather } : {}),
          ...(screens ? { removesScreens: screens } : {}),
        });
      }
    }
    const finalPower = table ? compared('power', power ?? null, table.power) : power ?? null;
    return {
      id,
      name,
      sourceIds: sourceIds(undefined, row.name),
      introducedIn: row.generation_id,
      availability: 'past' as const,
      type: SHADOW_TYPE_ID,
      category,
      ...(finalPower === null ? {} : { power: finalPower as number }),
      accuracy: compared('accuracy', accuracy, table?.accuracy) as number | 'always',
      priority: compared('priority', row.priority, table?.priority) as number,
      target: targetOf(target),
      ...(effect ? { effect } : {}),
      ...(shortEffect ? { shortEffect } : {}),
      ...fields,
      ...(id === 'shadow-rush' ? {
        flavorText: [COLOSSEUM_RUSH_TEXT],
        history: { colosseum: colosseumRush({ bulbapedia, rush, almars, findings }, { effect: !!effect, shortEffect: !!shortEffect }) },
      } : {}),
    };
  });
}
