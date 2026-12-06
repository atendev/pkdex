// PROTOTYPE, throw away. The proposed public types for asking about one game, with type tests.
// Check: node_modules/.bin/tsc --noEmit --strict --target es2022 --module nodenext --skipLibCheck .plan/maps/all-generations/assets/011-client-api-prototype-types.ts

type TypeId = 'normal' | 'electric' | 'dark' | 'fairy' | 'shadow' | 'unknown';
type VersionGroupId = string;
type GameId = string;
interface CallOptions { signal?: AbortSignal }

/** Stand-ins for the records after ticket 016. History-bearing fields are marked in comments. */
interface StandardMove {
  id: string; name: string; introducedIn: number;
  type: Exclude<TypeId, 'shadow'>; // history
  category: 'physical' | 'special' | 'status'; // history, governed by moveCategory
  power?: number; // history
  pp: number; // history
  flags: string[]; // history
  history?: Record<VersionGroupId, object>;
}
interface ShadowMove {
  id: string; name: string; introducedIn: 3;
  type: 'shadow';
  category: 'physical' | 'special' | 'status';
  power?: number;
  num?: never; pp?: never; flags?: never;
  history?: Record<VersionGroupId, object>;
}
type Move = StandardMove | ShadowMove;

interface StandardType {
  id: Exclude<TypeId, 'shadow'>; name: string; introducedIn: number;
  damageTaken: Partial<Record<TypeId, number>>; // history; Colosseum and XD name damageTaken.shadow unsourced
  history?: Record<VersionGroupId, object>;
}
interface ShadowType {
  id: 'shadow'; name: string; introducedIn: 3;
  damageTaken?: never; // Shadow effectiveness is unsourced (ticket 016)
  history?: Record<VersionGroupId, object>;
}
type PokemonType = StandardType | ShadowType;

interface HeldItem { item: string; game: GameId; rarity: number }
interface Forme {
  id: string; name: string; introducedIn: number;
  types: TypeId[]; // history
  abilities: { '0': string; '1'?: string; H?: string } | null; // history, governed by abilities (snapshot never null here)
  effortYield: Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>; // history, governed by effortYield
  heldItems?: HeldItem[]; // per game, not history
  history?: Record<VersionGroupId, object>;
}

/** Where the entity stands in the view's group. */
type InGroupPresence = 'present' | 'unknown';
/** One member per literal: TypeScript narrows `!==` checks only on single-literal discriminants. */
type Missing = { id: string; name: string; presence: 'absent' } | { id: string; name: string; presence: 'future' };

/**
 * A record as of one version group. `Loose` names the fields that can be missing: fields with a governor
 * that can be `not-in-sources`, and optional history fields that can be `unset`. Codegen derives it from
 * the `@history` and `@mechanic` tags. Other fields keep their snapshot types, and the build fails if one
 * of them is ever named in `unsourced`.
 */
type InGroup<Rec, Loose extends PropertyKey> = Omit<Rec, 'history' | Loose> & Partial<Pick<Rec, Loose & keyof Rec>> & {
  presence: InGroupPresence;
  unobtainable?: true;
  /** Field names or key paths no source supplies in this group. Never holds a value. */
  unsourced: readonly string[];
};
/** Distributes over record unions, so `Move` keeps its Shadow narrowing. */
type AsOf<Rec, Loose extends PropertyKey = never> = Rec extends unknown ? InGroup<Rec, Loose> | Missing : never;

type FormeAsOf = AsOf<Omit<Forme, 'heldItems'> & { heldItems: HeldItem[] | null }, 'effortYield' | 'heldItems'>;
type MoveAsOf = AsOf<Move>;
type TypeAsOf = AsOf<PokemonType>;
interface LearnsetOptions extends CallOptions { method?: string; includeEvents?: boolean; includePrevoEggMoves?: boolean }
interface Learnset { forme: string; versionGroup: VersionGroupId }

interface GameView {
  readonly versionGroup: { id: VersionGroupId; generation: number; games: readonly GameId[] };
  formes: {
    get(id: string, options?: CallOptions): Promise<FormeAsOf | undefined>;
    list(filter?: { types?: TypeId; presence?: InGroupPresence }, options?: CallOptions): Promise<readonly { id: string; presence: InGroupPresence }[]>;
  };
  moves: { get(id: string, options?: CallOptions): Promise<MoveAsOf | undefined> };
  types: { get(id: string, options?: CallOptions): Promise<TypeAsOf | undefined> };
  learnsets: { get(id: string, options?: LearnsetOptions): Promise<Learnset | undefined> };
  items: { heldBy(itemId: string, options?: CallOptions): Promise<readonly { forme: string; game: GameId; rarity: number }[] | undefined> };
}
interface Dex {
  formes: { get(id: string, options?: CallOptions): Promise<Forme | undefined> };
  /** Today's default order (scarlet-violet, legends-za, then newest with data). No versionGroup option: a named group goes through `at`. */
  learnsets: { get(id: string, options?: LearnsetOptions): Promise<Learnset | undefined> };
  /** A view for one version group, or one game of it. Rejects with `bad-argument` for an unknown ID. */
  at(selector: VersionGroupId | { game: GameId }): Promise<GameView>;
}

// ---- Type tests ----
declare const dex: Dex;
async function tests() {
  const rb = await dex.at('red-blue');
  await dex.at({ game: 'diamond' });
  // @ts-expect-error a view takes a group ID or { game }, nothing else
  await dex.at({ versionGroup: 'red-blue' });
  // @ts-expect-error the plain dex has no versionGroup option
  await dex.formes.get('pikachu', { versionGroup: 'red-blue' });
  // @ts-expect-error nor do learnsets: the group comes from the view
  await dex.learnsets.get('pikachu', { versionGroup: 'red-blue' });
  // @ts-expect-error a view does not take a group override either
  await rb.learnsets.get('pikachu', { versionGroup: 'gold-silver' });

  const f = await rb.formes.get('clefairy');
  if (f === undefined) return;
  // @ts-expect-error presence must be checked before values are read
  f.types;
  if (f.presence === 'absent' || f.presence === 'future') return;
  const types: TypeId[] = f.types;
  const abilities = f.abilities; // null where the game has no abilities
  // @ts-expect-error effortYield can be unsourced, so it is optional
  const ey: Forme['effortYield'] = f.effortYield;
  const held: HeldItem[] | null | undefined = f.heldItems;
  void types; void abilities; void ey; void held;

  const g = await rb.formes.get('pikachu');
  if (g !== undefined && g.presence === 'present') void g.types; // a positive check narrows too

  const m = await rb.moves.get('shadow-rush');
  if (m === undefined || m.presence === 'absent' || m.presence === 'future') return;
  if (m.type === 'shadow') {
    // @ts-expect-error a Shadow move never has pp
    const pp: number = m.pp;
    void pp;
  } else {
    const pp: number = m.pp; // a standard move keeps pp required
    void pp;
  }
}
async function typeTests(view: GameView) {
  const t = await view.types.get('shadow');
  if (t === undefined || t.presence === 'absent' || t.presence === 'future') return;
  if (t.id === 'shadow') {
    // @ts-expect-error the Shadow type has no damageTaken
    const dt: Partial<Record<TypeId, number>> = t.damageTaken;
    void dt;
  } else {
    const dt: Partial<Record<TypeId, number>> = t.damageTaken; // a standard type keeps damageTaken
    void dt;
  }
}
void tests; void typeTests;
