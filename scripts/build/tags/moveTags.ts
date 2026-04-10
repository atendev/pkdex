import type { MoveId, MoveTag } from "@types";
import { TagBuilder } from "./base";
import { Dex } from "@pkmn/dex";
import { log } from "@utils/logger";

export class MoveTagBuilder extends TagBuilder {
  protected requiredCollections(): ('pokemon' | 'evolutions' | 'moves' | 'items' | 'abilities')[] {
    return ['moves'];
  }

  protected async buildTags(): Promise<void> {
    for (const moveId in this.moves) {
      const tags: MoveTag[] = [];
      const showdownTags = await this._getShowdownTags(moveId as MoveId);
      tags.push(...showdownTags);
      this.moves[moveId]!.tags = tags;
    }

    console.log(`Finished building move tags. Writing to moves.json...`);
    await this.save('moves', this.moves);
  }

  private _getShowdownTags = async (moveId: MoveId): Promise<MoveTag[]> => {
    const tags: MoveTag[] = [];
    const showdownMove = Dex.moves.get(moveId);
    const moveFlags = showdownMove.flags;

    if (!showdownMove) {
      await log('buildMoveTags', `Move ${moveId} not found in showdown Dex. Skipping tags.`);
      return tags;
    }

    if (showdownMove.isZ) tags.push('z-move' as MoveTag);
    if (showdownMove.isMax) tags.push('max-move' as MoveTag);

    // Move Flags
    if (moveFlags.bypasssub) tags.push('bypass-sub' as MoveTag);
    if (moveFlags.bite) tags.push('bite' as MoveTag);
    if (moveFlags.bullet) tags.push('bullet' as MoveTag);
    if (moveFlags.charge) tags.push('charge' as MoveTag);
    if (moveFlags.contact) tags.push('contact' as MoveTag);
    if (moveFlags.dance) tags.push('dance' as MoveTag);
    if (moveFlags.defrost) tags.push('defrost' as MoveTag);
    if (moveFlags.distance) tags.push('distance' as MoveTag);
    if (moveFlags.gravity) tags.push('gravity' as MoveTag);
    if (moveFlags.heal) tags.push('heal' as MoveTag);
    if (moveFlags.metronome) tags.push('metronome' as MoveTag);
    if (moveFlags.mirror) tags.push('mirror' as MoveTag);
    if (moveFlags.powder) tags.push('powder' as MoveTag);
    if (moveFlags.protect) tags.push('protect' as MoveTag);
    if (moveFlags.pulse) tags.push('pulse' as MoveTag);
    if (moveFlags.punch) tags.push('punch' as MoveTag);
    if (moveFlags.recharge) tags.push('recharge' as MoveTag);
    if (moveFlags.sound) tags.push('sound' as MoveTag);
    if (moveFlags.wind) tags.push('wind' as MoveTag);


    return tags;
  }
}
