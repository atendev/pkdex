import type { Ability, EvolutionChain, Item, Move, Pokemon } from "@types";
import { loadJson } from "@utils/read";
import { writeDataFile } from "@utils/write";


export abstract class TagBuilder {
  protected pokemon!: Record<string, Pokemon>;
  protected evolutionChains!: Record<string, EvolutionChain>;
  protected moves!: Record<string, Move>;
  protected items!: Record<string, Item>;
  protected abilities!: Record<string, Ability>;


  protected abstract requiredCollections(): ('pokemon' | 'evolutions' | 'moves' | 'items' | 'abilities')[];
  protected abstract buildTags(): Promise<void>;

  public async run(): Promise<void> {
    const required = this.requiredCollections();

    await Promise.all([
      required.includes('pokemon') && loadJson<Record<string, Pokemon>>('pokemon.json').then(data => this.pokemon = data),
      required.includes('evolutions') && loadJson<Record<string, EvolutionChain>>('evolutions.json').then(data => this.evolutionChains = data),
      required.includes('moves') && loadJson<Record<string, Move>>('moves.json').then(data => this.moves = data),
      required.includes('items') && loadJson<Record<string, Item>>('items.json').then(data => this.items = data),
      required.includes('abilities') && loadJson<Record<string, Ability>>('abilities.json').then(data => this.abilities = data),
    ]);

    await this.buildTags();
  }

  protected async save(collection: 'pokemon' | 'evolutions' | 'moves' | 'items' | 'abilities', data: unknown): Promise<void> {
    await writeDataFile(`${collection}.json`, data);
  }
}
