import { isDeepStrictEqual } from 'node:util';
import { isMissing } from '../../src/missing.ts';
import { applyOverlay, type History } from '../../src/overlay.ts';
import { hasOverlayPlace, type Rosters } from '../history/entityGate.ts';
import type { FormeGroup } from '../history/formeOverlays.ts';
import { hiddenIsUnreleased } from '../history/hiddenAbility.ts';
import type { Mechanics } from '../schema/world.ts';
import type { ExceptionSet } from '../pipeline/exceptions.ts';
import { marker } from '../history/markers.ts';
import { ZA_GROUPS } from '../history/zaMod.ts';
import type { Finding } from '../pipeline/report';
import type { Forme } from '../schema/species.ts';

const values = <T>(value: unknown): T[] => (Array.isArray(value) ? value : value instanceof Map ? [...value.values()] : value ? Object.values(value as object) : []) as T[];

/**
 * `history:gen1-special`: where the Special stat is combined, `spa` equals `spd`.
 * `history:hidden-mark`: the formes marked `hiddenAbilityUnreleased` in a group are exactly those its `@pkmn` entries flag or `exceptions/unreleased-hidden.json` lists,
 * the field is never `false`, and a group without hidden abilities holds its marker, `abilities.H` included (spec 2.1 rule 6, 4.2).
 */
export function checkFormeHistory(data: ReadonlyMap<string, unknown>, listed?: ExceptionSet): Finding[] {
  const out: Finding[] = [];
  const error = (check: string, message: string) => out.push({ severity: 'error', check, message });
  const groups = values<FormeGroup & { id: string; mechanics: Mechanics }>(data.get('versionGroups')).filter(g => g.mechanics);
  const rosters = (data.get('presence') ?? {}) as Rosters;
  for (const forme of values<Forme & { history?: History }>(data.get('formes'))) {
    for (const { id: group, generation, mechanics } of groups) {
      if (!hasOverlayPlace(forme, generation, rosters[group]?.formes)) continue;
      const view = applyOverlay(forme, group) as unknown as Record<string, any>;
      const at = `forme "${forme.id}" in ${group}`;
      if (mechanics.specialStat === 'combined' && view.baseStats?.spa !== view.baseStats?.spd) {
        error('history:gen1-special', `${at}: Special is combined and spa ${view.baseStats?.spa} differs from spd ${view.baseStats?.spd}`);
      }
      const mark = view.hiddenAbilityUnreleased;
      if ((mechanics.hiddenAbilities === 'present' || mechanics.hiddenAbilities === 'stored') && (ZA_GROUPS as readonly string[]).includes(group)) {
        // The dump gives the hidden slot and no release flag, so a forme with a slot reads `no-source` and one without has no flag.
        const hasSlot = Boolean(view.abilities?.H) && !isMissing(view.abilities.H);
        const matches = hasSlot ? isDeepStrictEqual(mark, marker('no-source'))
          : mark === undefined || ((forme as { hiddenAbilityUnreleased?: unknown }).hiddenAbilityUnreleased !== undefined && isDeepStrictEqual(mark, marker('none-in-this-game')));
        if (!matches) error('history:hidden-mark', `${at}: the hidden slot is ${hasSlot ? 'set' : 'unset'} and hiddenAbilityUnreleased reads ${JSON.stringify(mark)}`);
        continue;
      }
      if (mechanics.hiddenAbilities === 'present') {
        const flagged = hiddenIsUnreleased(forme.id, forme.sourceIds.showdown, generation, group, listed);
        if (flagged && !view.abilities?.H) error('history:hidden-mark', `${at}: the hidden slot is marked unreleased and the forme has no hidden slot there`);
        const matches = flagged ? mark === true : mark === undefined || ((forme as { hiddenAbilityUnreleased?: unknown }).hiddenAbilityUnreleased !== undefined && isDeepStrictEqual(mark, marker('none-in-this-game')));
        if (!matches) error('history:hidden-mark', `${at}: the @pkmn flag or an unreleased-hidden entry is ${flagged} and hiddenAbilityUnreleased reads ${JSON.stringify(mark)}`);
        continue;
      }
      const missing = marker(mechanics.hiddenAbilities === 'absent' ? 'did-not-exist' : 'no-source');
      if (!isDeepStrictEqual(mark, missing)) error('history:hidden-mark', `${at}: hidden abilities are ${mechanics.hiddenAbilities} and hiddenAbilityUnreleased reads ${JSON.stringify(mark)}`);
      if (mechanics.abilities === 'present' && (forme.abilities?.H || view.abilities?.H) && !isDeepStrictEqual(view.abilities?.H, missing)) {
        error('history:hidden-mark', `${at}: hidden abilities are ${mechanics.hiddenAbilities} and abilities.H reads ${JSON.stringify(view.abilities?.H)}`);
      }
    }
  }
  return out;
}
