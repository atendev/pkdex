import type { Ability, EvolutionChain, Item, Move, Pokemon } from "@types";
import type { RawItemSupplement } from "../../pipeline/rawTypes";

type Collection = 'pokemon' | 'evolutions' | 'moves' | 'items' | 'abilities';

export interface TagInputs {
  pokemon?: Readonly<Record<string, Pokemon>>;
  evolutions?: Readonly<Record<string, EvolutionChain>>;
  moves?: Readonly<Record<string, Move>>;
  items?: Readonly<Record<string, Item>>;
  abilities?: Readonly<Record<string, Ability>>;
  itemSupplements?: readonly RawItemSupplement[];
}

/**
 * Adds tags to one collection. `run` clones the collections it needs, so the step's frozen
 * inputs stay untouched, and returns the collection the builder saved.
 */
export abstract class TagBuilder {
  protected pokemon!: Record<string, Pokemon>;
  protected evolutionChains!: Record<string, EvolutionChain>;
  protected moves!: Record<string, Move>;
  protected items!: Record<string, Item>;
  protected abilities!: Record<string, Ability>;
  protected itemSupplements: readonly RawItemSupplement[] = [];

  private saved: unknown;

  protected abstract requiredCollections(): Collection[];
  protected abstract buildTags(): Promise<void>;

  public async run(inputs: TagInputs): Promise<unknown> {
    const required = this.requiredCollections();
    const need = <T>(name: Collection, value: T | undefined): T => {
      if (value === undefined) throw new Error(`${this.constructor.name} needs the "${name}" collection`);
      return structuredClone(value);
    };

    if (required.includes('pokemon')) this.pokemon = need('pokemon', inputs.pokemon) as Record<string, Pokemon>;
    if (required.includes('evolutions')) this.evolutionChains = need('evolutions', inputs.evolutions) as Record<string, EvolutionChain>;
    if (required.includes('moves')) this.moves = need('moves', inputs.moves) as Record<string, Move>;
    if (required.includes('items')) this.items = need('items', inputs.items) as Record<string, Item>;
    if (required.includes('abilities')) this.abilities = need('abilities', inputs.abilities) as Record<string, Ability>;
    this.itemSupplements = inputs.itemSupplements ?? [];

    await this.buildTags();
    if (this.saved === undefined) throw new Error(`${this.constructor.name} saved nothing`);
    return this.saved;
  }

  protected async save(_collection: Collection, data: unknown): Promise<void> {
    this.saved = data;
  }
}
