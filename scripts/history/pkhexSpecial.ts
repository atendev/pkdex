/**
 * Decodes the one-time Pokémon of PKHeX's static, gift, egg and trade lists (ticket 017, ADR 0005). Only numbers, flags and enum values are kept. Comments are
 * dropped before parsing, and names, trainer names and trainer IDs are parsed past and never stored. Anything the decoder does not know fails.
 */

export type SpecialStat = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';

const ROAMING_GEN2 = new Set([243, 244, 245]);
const TIN_TOWER = 23;

export interface PkhexSpecialRow {
  /** The PKHeX list the row comes from, as `File.Name`: list names repeat between files. */
  array: string;
  /** pkdex game ids. */
  games: string[];
  /** National number. */
  species: number;
  form: number;
  level?: number;
  /** The highest level, where the encounter has a range from `level` up. */
  levelMax?: number;
  trade?: true;
  egg?: true;
  location?: number;
  eggLocation?: number;
  gender?: 'male' | 'female' | 'genderless';
  nature?: string;
  abilitySlot?: '0' | '1' | 'H';
  /** A count of perfect IVs, or the IVs the game fixes. In Generations 1 and 2 these are DVs, with `spa` and `spd` both Special. */
  ivs?: { perfect: number } | Partial<Record<SpecialStat, number>>;
  moves?: number[];
  /** A DreamWorld Pokémon arrives with one of these moves. */
  moveChoices?: number[];
  ball?: string;
  /** Game item number. */
  heldItem?: number;
  teraType?: string;
  shinyLocked?: true;
  shinyAlways?: true;
  titan?: true;
  alpha?: true;
  /** The game picks the form (Vivillon patterns), so `form` is 0 and means nothing. */
  randomForm?: true;
  /** It wanders the region, so `location` is one route of its roaming area and not where it is. */
  roaming?: true;
  /** A DreamWorld Pokémon given only during an event, so it is an event distribution and no one-time Pokémon. */
  promotion?: true;
  /** A Sword and Shield row that names the weathers it is met in: a respawning Wild Area spawn, or a one-time legendary. */
  weather?: true;
  /** It is also met in areas next to `location`, which lets a one-time Pokémon wander out of it. */
  crossover?: true;
}

const fail = (where: string, why: string): never => { throw new Error(`PKHeX special ${where}: ${why}`); };

type Value =
  | { kind: 'number'; value: number }
  | { kind: 'string' }
  | { kind: 'ident'; name: string }
  | { kind: 'or'; parts: Value[] }
  | { kind: 'list'; items: Value[] }
  | { kind: 'new'; args: Arg[]; props: Map<string, Value> }
  | { kind: 'with'; base: string; props: Map<string, Value> }
  | { kind: 'call'; name: string; args: Arg[] };
interface Arg { name?: string; value: Value }

const TOKEN = /"(?:\\.|[^"\\])*"(?:u8)?|'(?:\\.|[^'\\])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|^[ \t]*#[^\n]*|-?0x[0-9A-Fa-f]+|-?\d+|[\p{L}_][\p{L}\p{N}_]*|=>|\.\.|\S/gmu;

function tokenize(source: string): string[] {
  return [...source.matchAll(TOKEN)].map(m => m[0]).filter(t => !t.startsWith('//') && !t.startsWith('/*') && !/^\s*#/.test(t));
}

const OPEN = new Set(['(', '[', '{']);
const CLOSE = new Set([')', ']', '}']);

class Reader {
  private at = 0;
  constructor(private readonly tokens: readonly string[], private readonly where: string) {}

  done(): boolean { return this.at >= this.tokens.length; }
  peek(): string | undefined { return this.tokens[this.at]; }
  next(): string { return this.tokens[this.at++] ?? fail(this.where, 'ends early'); }
  eat(token: string): boolean {
    if (this.peek() !== token) return false;
    this.at++;
    return true;
  }
  expect(token: string): void {
    const found = this.next();
    if (found !== token) fail(this.where, `expected "${token}", found "${found}"`);
  }
  end(): void { if (!this.done()) fail(this.where, `has "${this.peek()}" after its value`); }

  value(): Value {
    const first = this.single();
    if (this.peek() !== '|') return first;
    const parts = [first];
    while (this.eat('|')) parts.push(this.single());
    return { kind: 'or', parts };
  }

  private single(): Value {
    const token = this.next();
    if (token === '[') return { kind: 'list', items: this.items(']', () => this.value()) };
    if (token === '(') {
      this.expect('int');
      this.expect(')');
      return this.single();
    }
    if (token === '..') return this.single();
    if (/^-?(0x[0-9A-Fa-f]+|\d+)$/.test(token)) return { kind: 'number', value: token.startsWith('-0x') ? -Number(token.slice(1)) : Number(token) };
    if (token.startsWith('"')) return { kind: 'string' };
    if (token === 'new') {
      this.expect('(');
      const args = this.args();
      return { kind: 'new', args, props: this.peek() === '{' ? this.props() : new Map() };
    }
    if (!/^[\p{L}_]/u.test(token)) return fail(this.where, `"${token}" is no value`);
    let name = token;
    while (this.eat('.')) name += `.${this.next()}`;
    if (this.eat('(')) return { kind: 'call', name, args: this.args() };
    if (this.eat('with')) return { kind: 'with', base: name, props: this.props() };
    return { kind: 'ident', name };
  }

  private items<T>(close: string, read: () => T): T[] {
    const out: T[] = [];
    while (!this.eat(close)) {
      out.push(read());
      if (!this.eat(',') && this.peek() !== close) fail(this.where, `expected "," or "${close}", found "${this.peek()}"`);
    }
    return out;
  }

  private args(): Arg[] {
    return this.items(')', () => {
      if (this.tokens[this.at + 1] !== ':') return { value: this.value() };
      const name = this.next();
      this.next();
      return { name, value: this.value() };
    });
  }

  private props(): Map<string, Value> {
    this.expect('{');
    const props = new Map<string, Value>();
    for (const [name, value] of this.items('}', () => {
      const name = this.next();
      this.expect('=');
      return [name, this.value()] as const;
    })) {
      if (props.has(name)) fail(this.where, `sets ${name} twice`);
      props.set(name, value);
    }
    return props;
  }
}

interface Field {
  name: string;
  type: string;
  body: string[];
}

/** The fields and properties of a file's one class. Methods are passed over. */
function fieldsOf(source: string, file: string): Field[] {
  const tokens = tokenize(source);
  const open = tokens.indexOf('{');
  if (!tokens.includes('class') || open < 0) fail(file, 'holds no class');
  const fields: Field[] = [];
  let member: string[] = [];
  let depth = 0;
  let assign = -1;
  let method = false;
  for (const token of tokens.slice(open + 1, tokens.lastIndexOf('}'))) {
    member.push(token);
    if (OPEN.has(token)) {
      if (token === '(' && depth === 0 && assign < 0) method = true;
      depth++;
    } else if (CLOSE.has(token)) depth--;
    if (depth === 0 && assign < 0 && (token === '=' || token === '=>')) assign = member.length - 1;
    if (depth !== 0 || !(token === ';' || (token === '}' && assign < 0))) continue;
    if (!method) {
      if (assign < 2) fail(file, `has a member that is no field: ${member.slice(0, 8).join(' ')}`);
      const type = member.slice(0, assign - 1).filter(t => !['public', 'internal', 'private', 'static', 'readonly', 'const'].includes(t)).join('');
      fields.push({ name: member[assign - 1]!, type, body: member.slice(assign + 1, -1) });
    }
    member = [];
    assign = -1;
    method = false;
  }
  if (member.length > 0) fail(file, 'ends inside a member');
  return fields;
}

const RBY = ['red', 'blue', 'yellow', 'red-japan', 'green-japan', 'blue-japan'];
const RB = ['red', 'blue', 'red-japan', 'green-japan', 'blue-japan'];
const GS = ['gold', 'silver'];
const GSC = [...GS, 'crystal'];
const RS = ['ruby', 'sapphire'];
const FRLG = ['firered', 'leafgreen'];
const DP = ['diamond', 'pearl'];
const HGSS = ['heartgold', 'soulsilver'];
const BW = ['black', 'white'];
const B2W2 = ['black-2', 'white-2'];
const XY = ['x', 'y'];
const ORAS = ['omega-ruby', 'alpha-sapphire'];
const SM = ['sun', 'moon'];
const USUM = ['ultra-sun', 'ultra-moon'];
const GG = ['lets-go-pikachu', 'lets-go-eevee'];
const SWSH = ['sword', 'shield'];
const BDSP = ['brilliant-diamond', 'shining-pearl'];
const SV = ['scarlet', 'violet'];

/** PKHeX's `GameVersion` members the lists use. */
const VERSIONS: Readonly<Record<string, readonly string[]>> = {
  RBY, RB, YW: ['yellow'], BU: ['blue-japan'], GSC, GS, GD: ['gold'], SI: ['silver'], C: ['crystal'],
  RSE: [...RS, 'emerald'], RS, R: ['ruby'], S: ['sapphire'], E: ['emerald'], FRLG, FR: ['firered'], LG: ['leafgreen'],
  // The one `CXD` gift is Colosseum's.
  CXD: ['colosseum'],
  DPPt: [...DP, 'platinum'], DP, D: ['diamond'], P: ['pearl'], Pt: ['platinum'], HGSS, HG: ['heartgold'], SS: ['soulsilver'],
  Gen5: [...BW, ...B2W2], BW, B: ['black'], W: ['white'], B2W2, B2: ['black-2'], W2: ['white-2'],
  XY, X: ['x'], Y: ['y'], ORAS, AS: ['alpha-sapphire'], OR: ['omega-ruby'],
  SM, SN: ['sun'], MN: ['moon'], USUM, US: ['ultra-sun'], UM: ['ultra-moon'],
  GG, GP: ['lets-go-pikachu'], GE: ['lets-go-eevee'], SWSH, SW: ['sword'], SH: ['shield'],
  BDSP, BD: ['brilliant-diamond'], SP: ['shining-pearl'], SV, SL: ['scarlet'], VL: ['violet'],
};

const NATURES = ['hardy', 'lonely', 'brave', 'adamant', 'naughty', 'bold', 'docile', 'relaxed', 'impish', 'lax', 'timid', 'hasty', 'serious', 'jolly', 'naive', 'modest', 'mild', 'quiet', 'bashful', 'rash', 'calm', 'gentle', 'sassy', 'careful', 'quirky'];
const TERA_TYPES = ['Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy', 'Stellar'];
const BALLS: Readonly<Record<string, string>> = {
  Poke: 'poke-ball', Safari: 'safari-ball', Cherish: 'cherish-ball', Luxury: 'luxury-ball', Beast: 'beast-ball', Dream: 'dream-ball', Quick: 'quick-ball', Nest: 'nest-ball', Heavy: 'heavy-ball',
  LAPoke: 'lapoke-ball', LAOrigin: 'laorigin-ball',
};
const ABILITIES: Readonly<Record<string, PkhexSpecialRow['abilitySlot'] | null>> = { Any12: null, Any12H: null, OnlyFirst: '0', OnlySecond: '1', OnlyHidden: 'H' };
/** The `Move` members the lists name instead of a number. */
const MOVES: Readonly<Record<string, number>> = {
  Pound: 1, Tackle: 33, Wrap: 35, Leer: 43, Growl: 45, Sing: 47, Ember: 52, ThunderShock: 84, ThunderWave: 86, QuickAttack: 98, Lick: 122, DizzyPunch: 146, Charm: 204, Twister: 239,
  ExtremeSpeed: 245, MeteorMash: 309, Extrasensory: 326, IcicleCrash: 556, FlyingPress: 560, DrainingKiss: 577, ElectricTerrain: 604,
};
const NO_LOCATION = 65535;
const CONSTANTS: Readonly<Record<string, number>> = { 'Locations.Default8bNone': NO_LOCATION, 'EncounterStatic7.FormVivillon': 30 };
const RANDOM_FORM = 30;
/** `IndividualValueSet`'s constructor order: Speed comes fourth. -1 leaves a stat random. */
const IV_ORDER: readonly SpecialStat[] = ['hp', 'atk', 'def', 'spe', 'spa', 'spd'];
/** The properties whose values are read. Every other property a class allows is parsed and dropped. */
const READ = new Set(['Species', 'Form', 'Level', 'LevelMax', 'Location', 'MetLocation', 'EggLocation', 'Gender', 'Nature', 'Ability', 'IVs', 'FlawlessIVCount', 'Moves', 'FixedBall', 'HeldItem', 'TeraType', 'Shiny', 'IsTitan', 'IsEgg', 'IsAlpha', 'Weather', 'IsRoaming', 'Crossover']);

interface Class {
  /** Constructor parameters in order. `_` is parsed and dropped. A trailing `?` marks an optional one. */
  args: readonly string[];
  /** The parameters of a second, shorter constructor, used when an entry has exactly this many arguments. */
  short?: readonly string[];
  /** Object initializer properties the class is allowed to set. */
  props: string;
  /** Games of a class whose entries do not name a `GameVersion`. */
  games?: readonly string[];
  trade?: true;
  /** What the class fixes itself, where the entry does not say. */
  defaults?: { ball?: string; shiny?: string; ability?: string; location?: number; gender?: number };
  /** Gen 1 and 2 have no abilities and store no ball. */
  noBall?: true;
}

const GB = { noBall: true } as const;
const POKE = { ball: 'Poke' } as const;

const CLASSES: Readonly<Record<string, Class>> = {
  EncounterStatic1: { args: ['species', 'level', 'version'], props: '', ...GB },
  EncounterTrade1: { args: ['_', '_', 'species', 'version', '_', '_?'], props: 'EvolveOnTrade', trade: true, ...GB },
  EncounterStatic2: { args: ['species', 'level', 'version'], props: 'Location IsEgg Shiny Gender IVs Moves', ...GB },
  EncounterTrade2: { args: ['_', '_', 'species', '_', '_'], props: 'Gender IVs OTGender Shiny', games: GSC, trade: true, defaults: { shiny: 'Never', gender: 0 }, ...GB },
  EncounterStarter3Colo: { args: ['species', 'level'], props: 'Moves', games: ['colosseum'], defaults: { ...POKE, shiny: 'Never', location: 254, gender: 0 } },
  EncounterGift3Colo: { args: ['species', 'level', '_', 'version'], props: 'Location TID16 OriginalTrainerGender Moves', defaults: { ...POKE, shiny: 'Never' } },
  EncounterStatic3: { args: ['species', 'level', 'version'], props: 'IsRoaming Location FixedBall IsEgg Moves FatefulEncounter Form' },
  // A Generation 3 trade arrives at the level of the Pokémon given for it, so its level is only a minimum. Its PID and trainer are fixed, so it is never shiny.
  EncounterTrade3: { args: ['_', '_', 'version', 'pid', 'species', '_'], props: 'Ability TID16 SID16 OTGender Gender IVs Contest', trade: true, defaults: { ...POKE, shiny: 'FixedValue' } },
  EncounterStatic3XD: { args: ['species', 'level'], props: 'Location Moves', games: ['xd'], defaults: POKE },
  EncounterTrade3XD: { args: ['species', 'level', '_', '_?'], props: 'Location TID16 Moves', games: ['xd'], trade: true, defaults: POKE },
  EncounterStatic4: { args: ['version'], props: 'FixedBall Species Level Location EggLocation GroundTile IsRoaming Form HeldItem FatefulEncounter Shiny Gender Nature Moves' },
  EncounterTrade4PID: { args: ['_', '_', 'version', 'pid', 'species', 'level'], props: 'Ability TID16 SID16 OTGender Gender IVs Contest MetLocation Moves', trade: true, defaults: { ...POKE, shiny: 'FixedValue' } },
  // PKHeX marks these Diamond; My Pokémon Ranch links with Diamond and Pearl.
  EncounterTrade4RanchGift: { args: ['pid', 'species', '_', 'level'], short: ['species', '_', 'level'], props: 'Moves SID16 OTGender Location Gender Ability FixedBall EggLocation Form', games: DP, trade: true, defaults: { ...POKE, shiny: 'FixedValue' } },
  EncounterStatic5: { args: ['version'], props: 'FixedBall Species Level Location Ability Shiny Gender EggLocation Form IsRoaming' },
  EncounterStatic5N: { args: ['_'], props: 'Species Level Location Ability Nature', games: B2W2, defaults: { shiny: 'FixedValue' } },
  // A Dream Radar level depends on the badges held, so none is kept.
  EncounterStatic5Radar: { args: ['species', 'form', 'ability?'], props: '', games: B2W2, defaults: { ball: 'Dream', shiny: 'Never', ability: 'OnlyHidden', location: 30015 } },
  EncounterStatic5Entree: { args: ['species', 'level', 'move1?', 'move2?', 'move3?', 'form?', 'gender?', 'promotion?', 'version?'], props: '', defaults: { shiny: 'Never', location: 75 } },
  EncounterTrade5BW: { args: ['_', '_', 'version', '_'], props: 'Species Level Ability TID16 OTGender Gender IVs Nature Form', trade: true, defaults: { ...POKE, shiny: 'Never' } },
  EncounterTrade5B2W2: { args: ['_', '_', 'version'], short: ['_', 'version'], props: 'Species Level Ability ID32 OTGender Gender IVs Nature IsFixedNickname Form', trade: true, defaults: { ...POKE, shiny: 'Never' } },
  EncounterStatic6: { args: ['version'], props: 'FixedBall Species Level Location Ability IVs Nature Gender Shiny FlawlessIVCount Form EggLocation EggCycles ContestCool ContestBeauty ContestCute ContestTough ContestSmart FatefulEncounter Moves' },
  EncounterTrade6: { args: ['_', '_', 'version', '_', '_', '_', '_'], props: 'Species Level Ability TID16 Gender OTGender IVs Nature IsFixedNickname', trade: true, defaults: { ...POKE, shiny: 'Never' } },
  // Generation 7's `Relearn` is the move set the Pokémon arrives with.
  EncounterStatic7: { args: ['version'], props: 'FixedBall Species Level Location EggLocation FlawlessIVCount Shiny Ability Form FatefulEncounter Relearn Gender IVs Nature' },
  EncounterTrade7: { args: ['_', '_', 'version'], props: 'Species Form Level Ability ID32 IVs OTGender Gender Nature EvolveOnTrade', trade: true, defaults: { ...POKE, shiny: 'Never' } },
  EncounterStatic7b: { args: ['version'], props: 'Species Level Location FlawlessIVCount FixedBall IVs Shiny Form' },
  EncounterTrade7b: { args: ['version'], props: 'Species Form Level TrainerNames ID32 OTGender IVs', trade: true, defaults: POKE },
  EncounterStatic8: { args: ['version?'], props: 'FixedBall Species Shiny Level Location FlawlessIVCount IVs CanGigantamax Ability Form Gender Nature ScriptedNoMarks Moves Relearn Weather Crossover DynamaxLevel FatefulEncounter', games: SWSH },
  EncounterTrade8: { args: ['_', '_', 'version', 'species', 'level', '_', '_', '_', '_'], short: ['_', 'version', 'species', 'level', '_', '_', '_', '_'], props: 'Ability ID32 IVs DynamaxLevel OTGender Gender Nature Relearn Form FlawlessIVCount', trade: true, defaults: { ...POKE, shiny: 'Never' } },
  EncounterStatic8a: { args: ['species', 'form', 'level', '_?', '_?'], props: 'Location FixedBall Method FlawlessIVCount Shiny LevelMax FatefulEncounter Moves Gender IsAlpha', games: ['legends-arceus'], defaults: { shiny: 'Never' } },
  EncounterStatic8b: { args: ['version'], props: 'FixedBall Species Level Location EggLocation FlawlessIVCount Ability Shiny FatefulEncounter IsRoaming' },
  EncounterTrade8b: { args: ['_', '_', 'version'], props: 'Species EncryptionConstant PID Level Ability Gender OTGender TID16 IVs Moves HeightScalar WeightScalar Nature', trade: true, defaults: { ...POKE, shiny: 'Never' } },
  EncounterStatic9: { args: ['version'], props: 'FixedBall Species Shiny Level Location EggLocation Ability Size FlawlessIVCount Gender Nature IVs Moves IsTitan TeraType Form' },
  EncounterTrade9: { args: ['_', '_', 'version', 'species', 'level'], props: 'FixedBall ID32 Ability OTGender Gender Nature TeraType Weight Scale IVs EvolveOnTrade Moves Form Shiny', trade: true, defaults: { shiny: 'Never' } },
  EncounterGift9a: { args: ['species', 'form', 'level', '_?'], props: 'Location FlawlessIVCount Moves Gender Nature IVs Trainer Shiny IsAlpha', games: ['legends-za'], defaults: { ...POKE, shiny: 'Never' } },
  EncounterStatic9a: { args: ['species', 'form', 'level', '_?'], props: 'Location FlawlessIVCount Moves Nature IVs Gender IsAlpha Shiny', games: ['legends-za'], defaults: { shiny: 'Never' } },
  EncounterTrade9a: { args: ['_', '_', 'species', 'form', 'level'], props: 'ID32 OTGender Gender Nature IVs Moves FlawlessIVCount', games: ['legends-za'], trade: true, defaults: { ...POKE, shiny: 'Never' } },
};

/** Every list that is decoded, as `File.Name`. The class is the list's element type. */
export const DECODED: readonly string[] = [
  'Encounters1.StaticRBY', 'Encounters1.StaticRB', 'Encounters1.StaticYW', 'Encounters1.StaticBU', 'Encounters1.TradeGift_RB', 'Encounters1.TradeGift_YW', 'Encounters1.TradeGift_BU',
  'Encounters2.StaticGSC', 'Encounters2.StaticGS', 'Encounters2.StaticGD', 'Encounters2.StaticSI', 'Encounters2.StaticC', 'Encounters2.StaticOddEggC', 'Encounters2.CelebiVC', 'Encounters2.TradeGift_GSC',
  'Encounters3Colo.Starters', 'Encounters3Colo.Gifts',
  'Encounters3FRLG.StaticFRLG', 'Encounters3FRLG.StaticFR', 'Encounters3FRLG.StaticLG', 'Encounters3FRLG.TradeGift_FRLG', 'Encounters3FRLG.TradeGift_FR', 'Encounters3FRLG.TradeGift_LG',
  'Encounters3RSE.ColoGiftsR', 'Encounters3RSE.ColoGiftsS', 'Encounters3RSE.StaticRSE', 'Encounters3RSE.StaticR', 'Encounters3RSE.StaticS', 'Encounters3RSE.StaticE', 'Encounters3RSE.TradeGift_RS', 'Encounters3RSE.TradeGift_E',
  'Encounters3XD.Gifts', 'Encounters3XD.Trades',
  'Encounters4DPPt.StaticDPPt', 'Encounters4DPPt.StaticDP', 'Encounters4DPPt.StaticPt', 'Encounters4DPPt.StaticD', 'Encounters4DPPt.StaticP', 'Encounters4DPPt.RanchGifts', 'Encounters4DPPt.TradeGift_DPPtIngame',
  'Encounters4HGSS.Encounter_HGSS', 'Encounters4HGSS.StaticHG', 'Encounters4HGSS.StaticSS', 'Encounters4HGSS.TradeGift_HGSS',
  'Encounters5B2W2.Encounter_B2W2_Regular', 'Encounters5B2W2.StaticB2', 'Encounters5B2W2.StaticW2', 'Encounters5B2W2.Encounter_B2W2_N', 'Encounters5B2W2.TradeGift_B2W2', 'Encounters5B2W2.TradeGift_W2', 'Encounters5B2W2.TradeGift_B2', 'Encounters5B2W2.DreamRadar',
  'Encounters5BW.Encounter_BW', 'Encounters5BW.StaticB', 'Encounters5BW.StaticW', 'Encounters5BW.TradeGift_BW', 'Encounters5BW.TradeGift_B', 'Encounters5BW.TradeGift_W',
  'Encounters5Dream.Common', 'Encounters5Dream.Demo', 'Encounters5Dream.BW', 'Encounters5Dream.B2W2',
  'Encounters6XY.Encounter_XY', 'Encounters6XY.StaticX', 'Encounters6XY.StaticY', 'Encounters6XY.TradeGift_XY',
  'Encounters6AO.Encounter_AO_Regular', 'Encounters6AO.StaticA', 'Encounters6AO.StaticO', 'Encounters6AO.TradeGift_AO',
  'Encounters7GG.Encounter_GG', 'Encounters7GG.StaticGP', 'Encounters7GG.StaticGE', 'Encounters7GG.TradeGift_GG', 'Encounters7GG.TradeGift_GP', 'Encounters7GG.TradeGift_GE',
  'Encounters7SM.StaticSM', 'Encounters7SM.StaticSN', 'Encounters7SM.StaticMN', 'Encounters7SM.TradeGift_SM',
  'Encounters7USUM.StaticUSUM', 'Encounters7USUM.StaticUS', 'Encounters7USUM.StaticUM', 'Encounters7USUM.TradeGift_USUM',
  'Encounters8.StaticSWSH', 'Encounters8.StaticSW', 'Encounters8.StaticSH', 'Encounters8.TradeSWSH', 'Encounters8.TradeSW', 'Encounters8.TradeSH',
  'Encounters8a.StaticLA',
  'Encounters8b.Encounter_BDSP', 'Encounters8b.StaticBD', 'Encounters8b.StaticSP', 'Encounters8b.TradeGift_BDSP',
  'Encounters9.Encounter_SV', 'Encounters9.StaticSL', 'Encounters9.StaticVL', 'Encounters9.TradeGift_SV',
  'Encounters9a.Gifts', 'Encounters9a.Static', 'Encounters9a.Trades',
];

/** Lists left out because of what they hold, by element type. */
const EXCLUDED_TYPES: readonly RegExp[] = [
  // Trainer names and nicknames.
  /^string(\[\])+$/,
  // Contest stats of Generation 3 trades.
  /^ReadOnlySpan<byte>$/,
  // Trainer team lists.
  /^TeamLock(\[\])?$/,
  // Wild areas and slots.
  /^EncounterArea(3|3XD|4|5|6AO|6XY|7|7b|8|8a|8b|9|9a|1|2)(\[\])?$/,
  // Shadow Pokémon, which `pkhexSource.ts` reads.
  /^EncounterShadow3(Colo|XD)\[\]$/,
  // Raid, outbreak, distribution and fixed-spawn binary files.
  /^Encounter(Tera|Dist|Might|Fixed|Outbreak)9\[\]$/,
  // Max Raid dens and Max Lair.
  /^EncounterStatic8(N|NC|ND|U)\[\]$/,
  // Pokéwalker, which `pkhexSource.ts` reads.
  /^EncounterStatic4Pokewalker\[\]$/,
  // Event gifts: the Game Boy era and Generation 3 distributions.
  /^EncounterGift(1|2)(\[\])?$/,
  /^EncounterGift3(NY|JPN)?\[\]$/,
];
/** Lists left out by name: `BaseCosplay` is the template the cosplay Pikachu entries copy, and `Encounter_AO` is another name for `Encounter_AO_Regular`. */
const EXCLUDED_NAMES = new Set(['Encounters6AO.BaseCosplay', 'Encounters6AO.Encounter_AO']);

/** A property's name as a constructor parameter would spell it. */
const fieldName = (property: string): string => (property === 'Relearn' ? 'moves' : property === 'IVs' ? 'ivs' : property.charAt(0).toLowerCase() + property.slice(1));

interface Context {
  where: string;
  array: string;
  cls: Class;
  constants: ReadonlyMap<string, Value>;
  /** Whether a species and form has a hidden ability in the Black 2 and White 2 table. */
  hasHidden: (species: number, form: number) => boolean;
}

/** One `new(...)`, `with` or template reference as its constructor arguments and properties. */
function construct(value: Value, ctx: Context): { args: Arg[]; props: Map<string, Value> } {
  if (value.kind === 'new') return value;
  const [base, props] = value.kind === 'with' ? [value.base, value.props] : value.kind === 'ident' ? [value.name, new Map<string, Value>()] : fail(ctx.where, `is a ${value.kind}, not an entry`);
  const template = ctx.constants.get(base);
  if (template?.kind !== 'new') return fail(ctx.where, `copies ${base}, which is no entry`);
  return { args: template.args, props: new Map([...template.props, ...props]) };
}

function decodeEntry(value: Value, ctx: Context): PkhexSpecialRow {
  const { cls, where, constants } = ctx;
  const resolve = (v: Value): Value => (v.kind === 'ident' ? constants.get(v.name) ?? v : v);
  const num = (v: Value, what: string): number => {
    const r = resolve(v);
    if (r.kind === 'number') return r.value;
    if (r.kind === 'ident' && Object.hasOwn(CONSTANTS, r.name)) return CONSTANTS[r.name]!;
    return fail(where, `${what} is not a number`);
  };
  const member = (v: Value, prefix: string, what: string): string => {
    const r = resolve(v);
    if (r.kind !== 'ident') return fail(where, `${what} is not an enum value`);
    const name = r.name.startsWith(`${prefix}.`) ? r.name.slice(prefix.length + 1) : r.name;
    return name.includes('.') ? fail(where, `${what} is ${r.name}, not a ${prefix}`) : name;
  };
  const flag = (v: Value, what: string): boolean => {
    const r = resolve(v);
    return r.kind === 'ident' && (r.name === 'true' || r.name === 'false') ? r.name === 'true' : fail(where, `${what} is not true or false`);
  };

  const { args, props } = construct(value, ctx);
  const allowed = new Set(cls.props.split(' '));
  for (const name of props.keys()) if (!allowed.has(name)) fail(where, `sets ${name}, which its class is not known to have`);

  const short = args.length === cls.short?.length;
  const parameters = short ? cls.short! : cls.args;
  // The Ranch's short constructor makes fateful gifts with no PID: not trades, never shiny, and of a random nature.
  const fateful = short && cls === CLASSES.EncounterTrade4RanchGift;
  const fields = new Map<string, Value>();
  let at = 0;
  for (const arg of args) {
    if (arg.name !== undefined) {
      const name = arg.name.toLowerCase();
      if (!cls.args.includes(`${name}?`)) fail(where, `names the argument ${arg.name}`);
      fields.set(name, arg.value);
      continue;
    }
    const parameter = parameters[at++] ?? fail(where, `has ${args.length} arguments, more than its class takes`);
    const name = parameter.replace('?', '');
    if (name !== '_') fields.set(name, arg.value);
  }
  const missing = parameters.slice(at).find(p => !p.endsWith('?'));
  if (missing !== undefined) fail(where, `has ${args.length} arguments, and ${missing} is missing`);
  for (const [name, v] of props) if (READ.has(name) || (name === 'Relearn' && cls === CLASSES.EncounterStatic7)) fields.set(fieldName(name), v);
  const get = (name: string) => fields.get(name);
  const read = (name: string): number | undefined => {
    const v = get(name);
    return v === undefined ? undefined : num(v, name);
  };

  const version = get('version');
  const games = version ? VERSIONS[member(version, 'GameVersion', 'version')] ?? fail(where, 'names an unknown GameVersion') : cls.games ?? fail(where, 'names no GameVersion');
  const species = read('species') ?? fail(where, 'names no species');
  if (species < 1 || species > 1025) fail(where, `names species ${species}`);
  const form = read('form') ?? 0;
  const row: PkhexSpecialRow = { array: ctx.array, games: [...games], species, form: form === RANDOM_FORM ? 0 : form };
  if (form === RANDOM_FORM) row.randomForm = true;

  const level = read('level');
  if (level !== undefined) {
    if (level < 1 || level > 100) fail(where, `has level ${level}`);
    row.level = level;
  }
  const levelMax = read('levelMax');
  if (levelMax !== undefined && levelMax !== level) row.levelMax = levelMax;
  if (cls.trade && !fateful) row.trade = true;

  const eggLocation = read('eggLocation');
  const hasEggLocation = eggLocation !== undefined && eggLocation !== 0 && eggLocation !== NO_LOCATION;
  const isEgg = get('isEgg');
  const egg = hasEggLocation || (isEgg !== undefined && flag(isEgg, 'IsEgg'));
  if (egg) row.egg = true;
  if (hasEggLocation) row.eggLocation = eggLocation;
  // A trade with no `MetLocation` is met at the NPC trade marker, which is no place.
  const location = (cls.trade && cls !== CLASSES.EncounterTrade4RanchGift && cls !== CLASSES.EncounterTrade3XD ? read('metLocation') : read('location')) ?? cls.defaults?.location;
  if (location !== undefined && location !== NO_LOCATION && !(egg && location === 0)) row.location = location;

  const ivValue = get('ivs');
  const set = ivValue && resolve(ivValue);
  const gender = read('gender') ?? (cls === CLASSES.EncounterTrade2 && !set ? undefined : cls.defaults?.gender);
  if (gender !== undefined) row.gender = (['male', 'female', 'genderless'] as const)[gender] ?? fail(where, `has gender ${gender}`);

  const nature = get('nature');
  const pid = get('pid');
  if (nature) {
    const name = member(nature, 'Nature', 'Nature').toLowerCase();
    if (name !== 'random') row.nature = NATURES.includes(name) ? name : fail(where, `has nature ${name}`);
  } else if (pid && (cls === CLASSES.EncounterTrade3 || cls === CLASSES.EncounterTrade4PID || cls === CLASSES.EncounterTrade4RanchGift)) {
    row.nature = NATURES[num(pid, 'PID') % 25]!;
  }

  if (!cls.noBall) {
    const ball = get('fixedBall');
    const name = ball ? member(ball, 'Ball', 'FixedBall') : cls === CLASSES.EncounterStatic5N && species === 570 ? 'Poke' : cls.defaults?.ball;
    if (name !== undefined && name !== 'None') row.ball = BALLS[name] ?? fail(where, `has ball ${name}`);
    const ability = get('ability');
    const permission = ability
      ? member(ability, 'AbilityPermission', 'Ability')
      : cls === CLASSES.EncounterStatic5Entree
        ? (ctx.hasHidden(species, row.form) ? 'OnlyHidden' : 'OnlyFirst')
        : cls.defaults?.ability ?? 'Any12';
    const slot = Object.hasOwn(ABILITIES, permission) ? ABILITIES[permission] : fail(where, `has ability ${permission}`);
    if (slot) row.abilitySlot = slot;
  }

  const flawless = read('flawlessIVCount');
  if (cls === CLASSES.EncounterStatic5N) row.ivs = Object.fromEntries(IV_ORDER.map(stat => [stat, 30]));
  if (flawless !== undefined && flawless !== 0) row.ivs = { perfect: flawless };
  if (set && !(set.kind === 'ident' && set.name === 'default')) {
    if (set.kind !== 'new' || set.args.length !== IV_ORDER.length || set.props.size > 0) fail(where, 'has IVs that are not six values');
    const values = (set as Extract<Value, { kind: 'new' }>).args.map(a => num(a.value, 'IV'));
    const known = IV_ORDER.map((stat, i) => [stat, values[i]!] as const).filter(([, v]) => v !== -1);
    if (known.some(([, v]) => v < 0 || v > 31)) fail(where, `has IVs ${values.join(',')}`);
    if (known.length > 0) {
      if (row.ivs) fail(where, 'fixes both IVs and a perfect count');
      row.ivs = Object.fromEntries(known);
    }
  }

  const moveSet = get('moves');
  const moveValues = moveSet ? resolve(moveSet) : undefined;
  if (moveValues && (moveValues.kind !== 'new' || moveValues.args.length > 4)) fail(where, 'has moves that are not a move set');
  const toMove = (v: Value): number => {
    const name = v.kind === 'ident' && v.name.startsWith('Move.') ? v.name.slice(5) : undefined;
    return name === undefined ? num(v, 'move') : MOVES[name] ?? fail(where, `names move ${name}`);
  };
  const moves = (moveValues?.kind === 'new' ? moveValues.args.map(a => toMove(a.value)) : []).filter(move => move !== 0);
  if (moves.length > 0) row.moves = moves;
  // Each move of a DreamWorld entry is its own encounter with that one move.
  const choices = ['move1', 'move2', 'move3'].flatMap(name => get(name) ?? []).map(toMove).filter(move => move !== 0);
  if (choices.length === 1) row.moves = choices;
  else if (choices.length > 1) row.moveChoices = choices;

  const held = read('heldItem');
  if (held) row.heldItem = held;
  const tera = get('teraType');
  if (tera) {
    const name = member(tera, 'GemType', 'TeraType');
    row.teraType = TERA_TYPES.includes(name) ? name.toLowerCase() : fail(where, `has Tera type ${name}`);
  }
  const shinyValue = get('shiny');
  const shiny = fateful ? 'Never' : shinyValue ? member(shinyValue, 'Shiny', 'Shiny') : short && cls === CLASSES.EncounterTrade8 ? 'Random' : cls.defaults?.shiny ?? 'Random';
  // `FixedValue` is a fixed PID under a fixed trainer, none of which is shiny.
  if (shiny === 'Never' || shiny === 'FixedValue') row.shinyLocked = true;
  else if (shiny === 'Always') row.shinyAlways = true;
  else if (shiny !== 'Random') fail(where, `has shiny ${shiny}`);

  const titan = get('isTitan');
  if (titan && flag(titan, 'IsTitan')) row.titan = true;
  const alpha = get('isAlpha');
  if (alpha && flag(alpha, 'IsAlpha')) row.alpha = true;
  const promotion = get('promotion');
  if (promotion && member(promotion, 'GlobalLinkPromotion', 'promotion') !== 'NotPromotion') row.promotion = true;
  if (get('weather')) row.weather = true;
  if (get('crossover')) row.crossover = true;
  const roaming = get('isRoaming');
  // `EncounterStatic2` sets no flag: its `IsRoaming` computes it as Raikou, Entei or Suicune anywhere but location 23, the Tin Tower.
  if ((roaming && flag(roaming, 'IsRoaming')) || (cls === CLASSES.EncounterStatic2 && ROAMING_GEN2.has(species) && row.location !== TIN_TOWER)) row.roaming = true;
  return row;
}

/** A DreamWorld list is `DreamWorldEntry.GetArray(version, [entries])`, which names the version once for all of them. */
function entriesOf(value: Value, className: string, where: string): Value[] {
  if (className === 'EncounterStatic5Entree') {
    if (value.kind !== 'call' || value.name !== 'DreamWorldEntry.GetArray' || value.args.length !== 2) return fail(where, 'is not a DreamWorld list');
    const [version, list] = value.args.map(a => a.value);
    if (list?.kind !== 'list') return fail(where, 'holds no list');
    return list.items.map(item => (item.kind === 'new' ? { ...item, args: [...item.args, { name: 'version', value: version! }] } : fail(where, `holds a ${item.kind}`)));
  }
  return value.kind === 'list' ? value.items : [value];
}

export interface PkhexSpecialInput {
  /** File name without directory or extension (`Encounters9`) to its source. */
  sources: Readonly<Record<string, string>>;
  hasHidden: (species: number, form: number) => boolean;
  /** The lists that must be present: `DECODED` for the pinned commit. */
  expected?: readonly string[];
}

/** Reads every one-time Pokémon of the sources, one row for each distinct entry in the order first seen. */
export function decodeSpecial({ sources, hasHidden, expected = DECODED }: PkhexSpecialInput): PkhexSpecialRow[] {
  const rows = new Map<string, PkhexSpecialRow>();
  const seen = new Set<string>();
  const known = new Set(DECODED);
  for (const [file, source] of Object.entries(sources)) {
    const fields = fieldsOf(source, file);
    const constants = new Map<string, Value>();
    const parse = (field: Field) => {
      const reader = new Reader(field.body, `${file}.${field.name}`);
      const value = reader.value();
      reader.end();
      return value;
    };
    for (const field of fields) {
      // Constants and templates the entries name: trainer IDs, IV sets and the cosplay base.
      if (/^(ushort|byte|IndividualValueSet)$/.test(field.type) || `${file}.${field.name}` === 'Encounters6AO.BaseCosplay') constants.set(field.name, parse(field));
    }
    for (const field of fields) {
      const id = `${file}.${field.name}`;
      // Single strings and the constants read above are no lists. Every other field must be known, whatever it is typed as.
      if (/^(string|int|AbilityPermission)$/.test(field.type) || constants.has(field.name)) continue;
      if (EXCLUDED_NAMES.has(id) || EXCLUDED_TYPES.some(t => t.test(field.type))) continue;
      if (!known.has(id)) fail(id, `is a new list of ${field.type}, neither decoded nor excluded`);
      const className = field.type.replace('[]', '');
      const cls = CLASSES[className] ?? fail(id, `is of the unknown class ${className}`);
      seen.add(id);
      entriesOf(parse(field), className, id).forEach((entry, i) => {
        const row = decodeEntry(entry, { where: `${id}[${i}]`, array: id, cls, constants, hasHidden });
        const { array: _array, ...kept } = row;
        const key = JSON.stringify(kept);
        if (!rows.has(key)) rows.set(key, row);
      });
    }
  }
  for (const id of expected) if (!seen.has(id)) fail(id, 'is missing');
  return [...rows.values()];
}
