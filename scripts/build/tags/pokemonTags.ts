import { Dex } from "@pkmn/dex";
import { TagBuilder } from "./base";
import type { Pokemon, SpeciesId, SpeciesTag, StatTable } from "@types";
import { slugify } from "@utils/slugify";
import { log } from "@utils/logger";


export class PokemonTagBuilder extends TagBuilder {
  protected requiredCollections(): ('pokemon' | 'evolutions' | 'moves' | 'items' | 'abilities')[] {
    return ['pokemon', 'evolutions'];
  }

  protected async buildTags(): Promise<void> {
    for (const speciesId in this.pokemon) {
      const species = Dex.species.get(speciesId);
      const tags: SpeciesTag[] = [];

      // Check showdown kept tags
      const showdownTags = species.tags || [];
      if (showdownTags.includes('Mythical')) tags.push('mythical' as SpeciesTag);
      if (showdownTags.includes('Restricted Legendary')) tags.push('legendary' as SpeciesTag);
      if (showdownTags.includes('Sub-Legendary')) tags.push('legendary' as SpeciesTag);
      if (showdownTags.includes('Paradox')) tags.push('paradox' as SpeciesTag);
      if (showdownTags.includes('Ultra Beast')) tags.push('ultra-beast' as SpeciesTag);

      // Starters all have either Overgrow, Blaze, or Torrent as their first and only ability.
      if (this._isStarter(slugify(species.name) as SpeciesId)) tags.push('starter' as SpeciesTag);

      if (this._isPseudoLegendary(slugify(species.name) as SpeciesId)) tags.push('pseudo-legendary' as SpeciesTag);
      if (await this._isBaby(slugify(species.name) as SpeciesId)) tags.push('baby' as SpeciesTag);
      if (this._isCosmetic(slugify(species.name) as SpeciesId)) tags.push('cosmetic' as SpeciesTag);
      if (this._isRegional(slugify(species.name) as SpeciesId)) tags.push('regional' as SpeciesTag);

      if (species.id.endsWith('gmax')) tags.push('gmax' as SpeciesTag);
      if (species.id.endsWith('totem')) tags.push('totem' as SpeciesTag);
      if (species.id.endsWith('mega') || species.id.includes('mega')) tags.push('mega' as SpeciesTag);
      if (species.id.endsWith('primal')) tags.push('primal' as SpeciesTag);
      if (species.id.endsWith('origin')) tags.push('origin' as SpeciesTag);

      if (species.battleOnly) tags.push('battle-only' as SpeciesTag);
      if (species.otherFormes) tags.push('other-form' as SpeciesTag);

      this.pokemon[speciesId]!.tags = tags;
    }

    console.log(`    built tags for ${Object.keys(this.pokemon).length} pokemon`);
    await this.save('pokemon', this.pokemon);
  }

  protected _isStarter(speciesId: SpeciesId): boolean {
    // Starter pikachu and eevee from lets go games
    if ((speciesId as string).endsWith('-starter')) return true;
    // Partner pikachu from yellow
    if ((speciesId as string).endsWith('-partner')) return true;


    let species = this.pokemon[speciesId] as Pokemon;

    // If we have a forme, we need to check base form instead. For example, Mega Charizard X should be tagged as a starter because its base form, Charizard, is a starter.
    if (species.baseForme) {
      species = this.pokemon[species.baseForme] as Pokemon;
    }
    if (!species) {
      log('buildPokemonTags(_isStarter):missing-species', speciesId);
      return false;
    }

    const abilities = species.abilities;

    // Starters all have either Overgrow, Blaze, or Torrent in ability slot 1
    // Cannot have an ability slot 2
    // Can have a 'H' slot ability
    const hasStarterAbility = ['overgrow', 'blaze', 'torrent'].some(ability => abilities[0]?.slot === 1 && abilities[0]?.ability === ability);
    const hasSlot2Ability = abilities.map(a => a?.slot).includes(2);

    return hasStarterAbility && !hasSlot2Ability;
  }

  protected _isBaby = async (speciesId: SpeciesId): Promise<boolean> => {
    // Babies are defined by being in the Undiscovered egg group
    // And having an evolution that is not in the Undiscovered egg group
    if (!this.pokemon[speciesId]) {
      await log('buildPokemonTags(_isBaby):missing-species', speciesId);
      return false;
    }

    const species = this.pokemon[speciesId] as Pokemon;
    if (!species.eggGroups.includes('Undiscovered')) return false; // not in the Undiscovered egg group

    const chain = Object.values(this.evolutionChains).find(c => c.allSpecies.includes(speciesId as SpeciesId));
    if (!chain) return false; // no evolution chain found

    const evolvedSpeciesIds = chain.allSpecies.filter(id => id !== speciesId) as SpeciesId[];
    const evolvedSpecies = evolvedSpeciesIds.map(id => this.pokemon[id] as Pokemon);

    return evolvedSpecies.some(s => !s.eggGroups.includes('Undiscovered')); // at least one evolution is not in the Undiscovered egg group
  }

  protected _isCosmetic = (speciesId: SpeciesId): boolean => {
    const species = this.pokemon[speciesId];
    if (!species) return false;
    if (!species.baseForme) return false;

    const baseForme = this.pokemon[species.baseForme];
    if (!baseForme) return false;

    if (!baseForme.formes) return false;

    const formeInfo = baseForme.formes[species.id];
    if (!formeInfo) return false;

    return formeInfo.isCosmetic;
  }

  protected _isPseudoLegendary = (speciesId: SpeciesId): boolean => {
    // Psuedo-legendaries are 3 stage evolutions with a base stat total of 600 and a slow growth rate.
    const chain = Object.values(this.evolutionChains).find(c => c.allSpecies.includes(speciesId as SpeciesId));

    if (!chain) return false;
    if (chain.allSpecies.length > 3) return false; // not a 3 stage evolution

    const lastSpeciesId = chain.allSpecies[chain.allSpecies.length - 1] as SpeciesId;
    const lastSpecies = this.pokemon[lastSpeciesId] as Pokemon;

    if (this._getBaseStatTotal(lastSpecies.baseStats) !== 600) return false; // base stat total is not 600
    if (lastSpecies.growthRate !== 'Slow') return false; // growth rate is not slow

    return true;
  }

  protected _getBaseStatTotal = (stats: StatTable): number => {
    return stats.hp + stats.attack + stats.defense + stats.specialAttack + stats.specialDefense + stats.speed;
  }

  protected _isRegional = (speciesId: SpeciesId): boolean => {
    // regional forms have the region in the species id after the base name
    const parts = (speciesId as string).split('-');
    if (parts.length < 2) return false; // no region part

    if (['galar', 'alola', 'hisui', 'paldea'].some(region => parts[1] === region)) return true; // region part matches known regions

    return false;
  }
}
