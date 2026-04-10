import { type AbilityId, type AbilityTag, ABILITY_PATTERNS } from "@types";
import { TagBuilder } from "./base";
import { Dex } from "@pkmn/dex";
import { log } from "@utils/logger";


export class AbilityTagBuilder extends TagBuilder {
  protected requiredCollections(): ('pokemon' | 'evolutions' | 'moves' | 'items' | 'abilities')[] {
    return ['abilities'];
  }

  protected async buildTags(): Promise<void> {
    for (const [abilityId, ability] of Object.entries(this.abilities)) {
      const showdownAbility = Dex.abilities.get(ability.id);

      if (showdownAbility.flags.breakable) ability.tags.push('breakable' as AbilityTag);
      if (showdownAbility.flags.cantsuppress) ability.tags.push('cant-suppress' as AbilityTag);
      if (showdownAbility.suppressWeather) ability.tags.push('item-suppress' as AbilityTag);

      const descriptionTags = this._readAbilityDescription(abilityId as AbilityId);
      descriptionTags.forEach(tag => {
        if (!ability.tags.includes(tag)) {
          ability.tags.push(tag);
        }
      });

      ability.tags = Array.from(new Set(ability.tags)); // Ensure tags are unique
    }

    console.log(`Finished building tags. Writing to abilities.json...`);
    await this.save('abilities', this.abilities);
  }

  private _readAbilityDescription(abilityId: AbilityId): AbilityTag[] {
    const ability = this.abilities[abilityId];
    const tags: Set<AbilityTag> = new Set();
    if (!ability) {
      log('abilityTags', `No ability found for id ${abilityId}`);
      return [];
    }

    for (const pattern of ABILITY_PATTERNS) {
      if (pattern.match(ability.effect)) {
        pattern.tags.forEach(tag => tags.add(tag as AbilityTag));
      }
    }
    return Array.from(tags);
  }
}
