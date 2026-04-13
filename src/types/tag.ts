import type { As } from "./index.js";


export type Tag = string & As<'Tag'>;

export type SpeciesTag = Tag & As<'SpeciesTag'>;
export type MoveTag = Tag & As<'MoveTag'>;
export type ItemTag = Tag & As<'ItemTag'>;
export type AbilityTag = Tag & As<'AbilityTag'>;


export const SPECIES_TAGS = {
  LEGENDARY: 'legendary' as SpeciesTag,
  MYTHICAL: 'mythical' as SpeciesTag,
  ULTRA_BEAST: 'ultra-beast' as SpeciesTag,
  PARADOX: 'paradox' as SpeciesTag,
  STARTER: 'starter' as SpeciesTag,
  PSEUDO_LEGENDARY: 'pseudo-legendary' as SpeciesTag,
  BABY: 'baby' as SpeciesTag,
  GMAX: 'gmax' as SpeciesTag,
  REGIONAL: 'regional' as SpeciesTag,
  MEGA: 'mega' as SpeciesTag,
  PRIMAL: 'primal' as SpeciesTag,
  ORIGIN: 'origin' as SpeciesTag,
  TOTEM: 'totem' as SpeciesTag,
  COSMETIC: 'cosmetic' as SpeciesTag,
  BATTLE_ONLY: 'battle-only' as SpeciesTag,
  OTHER_FORM: 'other-form' as SpeciesTag,
} as const;

const SPECIES_TAG_VALUES = Object.values(SPECIES_TAGS);

export type SpeciesTagValue = (typeof SPECIES_TAGS)[keyof typeof SPECIES_TAGS];

export const isSpeciesTag = (tag: string): tag is SpeciesTag => {
  return SPECIES_TAG_VALUES.includes(tag as SpeciesTagValue);
};

export const toSpeciesTag = (tag: string): SpeciesTag | null => {
  return isSpeciesTag(tag) ? tag : null;
};

export const MOVE_TAGS = {
  BYPASS_SUB:         'bypass-sub'        as MoveTag, // Bypass substitue
  BITE:               'bite'              as MoveTag,
  BULLET:             'bullet'            as MoveTag,
  CHARGE:             'charge'            as MoveTag,
  CONTACT:            'contact'           as MoveTag,
  DANCE:              'dance'             as MoveTag,
  DEFROST:            'defrost'           as MoveTag,
  DISTANCE:           'distance'          as MoveTag,
  GRAVITY:            'gravity'           as MoveTag,
  HEAL:               'heal'              as MoveTag,
  METRONOME:          'metronome'         as MoveTag,
  MIRROR:             'mirror'            as MoveTag,
  POWDER:             'powder'            as MoveTag,
  PROTECT:            'protect'           as MoveTag,
  PULSE:              'pulse'             as MoveTag,
  PUNCH:              'punch'             as MoveTag,
  RECHARGE:           'recharge'          as MoveTag,
  SOUND:              'sound'             as MoveTag,
  WIND:               'wind'              as MoveTag,
  SIGNATURE:          'signature'         as MoveTag,
  Z_MOVE:             'z-move'            as MoveTag,
  MAX_MOVE:           'max-move'          as MoveTag,
} as const;

const MOVE_TAG_VALUES = Object.values(MOVE_TAGS);

export type MoveTagValue = (typeof MOVE_TAGS)[keyof typeof MOVE_TAGS];

export const isMoveTag = (tag: string): tag is MoveTag => {
  return MOVE_TAG_VALUES.includes(tag as MoveTagValue);
};

export const toMoveTag = (tag: string): MoveTag | null => {
  return isMoveTag(tag) ? tag : null;
}

export const ITEM_TAGS = {
  // Mechanical
  HOLDABLE:           'holdable'          as ItemTag,
  CONSUMABLE:         'consumable'        as ItemTag,
  BATTLE_ONLY:        'battle-only'       as ItemTag,
  RESIDUAL:           'residual'          as ItemTag,
  CONTACT_RESPONSE:   'contact-response'  as ItemTag,
  CHOICE:             'choice'            as ItemTag,
  BOOSTING:           'boosting'          as ItemTag,
  TYPE_ENHANCING:     'type-enhancing'    as ItemTag,
  MEGA_STONE:         'mega-stone'        as ItemTag,
  GEM:                'gem'               as ItemTag,
  Z_CRYSTAL:          'z-crystal'         as ItemTag,
  IGNORE_KLUTZ:       'ignore-klutz'      as ItemTag,

  // Usage
  USABLE_IN_BATTLE:   'usable-in-battle'  as ItemTag,
  USABLE_IN_FIELD:    'usable-in-field'   as ItemTag,
  TOSSABLE:           'tossable'          as ItemTag,
  KEY:                'key'               as ItemTag,
  MAIL:               'mail'              as ItemTag,

  // Family
  BERRY:              'berry'             as ItemTag,
  POKEBALL:           'pokeball'          as ItemTag,
  MEDICINE:           'medicine'          as ItemTag,
  VITAMIN:            'vitamin'           as ItemTag,
  CANDY:              'candy'             as ItemTag,
  TM:                 'tm'                as ItemTag,
  TR:                 'tr'                as ItemTag,
  EVOLUTION:          'evolution'         as ItemTag,
  FOSSIL:             'fossil'            as ItemTag,
  PLATE:              'held-plate'        as ItemTag,
  MEMORY:             'memory'            as ItemTag,
  DRIVE:              'drive'             as ItemTag,
  INCENSE:            'incense'           as ItemTag,
  TREASURE:           'treasure'          as ItemTag,

  // Berry Subcategory
  BERRY_HEALING:      'berry-healing'     as ItemTag,
  BERRY_STAT:         'berry-stat'        as ItemTag,
  BERRY_RESIST:       'berry-resist'      as ItemTag,
  BERRY_PINCH:        'berry-pinch'       as ItemTag,
  BERRY_STATUS:       'berry-status'      as ItemTag,
  BERRY_NATURAL_GIFT: 'berry-natural-gift' as ItemTag,
} as const;

const ITEM_TAG_VALUES = Object.values(ITEM_TAGS);

export type ItemTagValue = (typeof ITEM_TAGS)[keyof typeof ITEM_TAGS];

export const isItemTag = (tag: string): tag is ItemTag => {
  return ITEM_TAG_VALUES.includes(tag as ItemTagValue);
};

export const toItemTag = (tag: string): ItemTag | null => {
  return isItemTag(tag) ? tag : null;
};

export const ABILITY_TAGS = {
  // Battle Mechanics
  SUPRESS_WEATHER:      'suppress-weather'  as AbilityTag,
  SET_WEATHER:          'set-weather'       as AbilityTag,
  SET_TERRAIN:          'set-terrain'       as AbilityTag,
  SET_HAZARD:           'set-hazard'        as AbilityTag,
  SPEED_CONTROL:        'speed-control'     as AbilityTag,
  CONTACT_EFFECT:       'contact-effect'    as AbilityTag,
  TYPE_IMMUNITY:        'type-immunity'     as AbilityTag, // e.g. Levitate
  STATUS_IMMUNITY:      'status-immunity'   as AbilityTag,
  HAZZARD_IMMUNITY:     'hazard-immunity'   as AbilityTag,
  MOVE_IMMUNITY:        'move-immunity'     as AbilityTag, // e.g. Soundproof
  BREAKABLE:            'breakable'         as AbilityTag, // Can be suppressed by Mold Breaker, etc.
  CANT_SUPPRESS:        'cant-suppress'     as AbilityTag, // Mold Breaker, etc. have no effect on this ability
  ITEM_SUPPRESS:        'item-suppress'     as AbilityTag,
  STAT_BUFF:            'stat-buff'         as AbilityTag,
  STAT_DEBUFF:          'stat-debuff'       as AbilityTag,
  STAT_COPY:            'stat-copy'         as AbilityTag,
  TYPE_CHANGE:          'type-change'       as AbilityTag,

  // Activation Timing
  ON_HIT:               'on-hit'            as AbilityTag,
  ON_ENTRY:             'on-entry'          as AbilityTag,
  PINCH:                'pinch'             as AbilityTag,
  END_TURN:             'end-turn'          as AbilityTag,
  ON_ATTACK:            'on-attack'         as AbilityTag,
  ON_KO:                'on-ko'             as AbilityTag,
  ON_DAMAGE:            'on-damage'         as AbilityTag,
  ON_CRIT:              'on-crit'           as AbilityTag,

  // Move Interaction
  PRIORITY_CONTROL:     'priority-control'  as AbilityTag,
  BYPASS_PROTECT:       'bypass-protect'    as AbilityTag,
  BYPASS_SUB:           'bypass-sub'        as AbilityTag,
  MOVE_BOOST:           'move-boost'        as AbilityTag,

  // Other
  FORME_CHANGE:           'forme-change'      as AbilityTag,
} as const;

const ABILITY_TAG_VALUES = Object.values(ABILITY_TAGS);

export type AbilityTagValue = (typeof ABILITY_TAGS)[keyof typeof ABILITY_TAGS];

export const isAbilityTag = (tag: string): tag is AbilityTag => {
  return ABILITY_TAG_VALUES.includes(tag as AbilityTagValue);
};

export const toAbilityTag = (tag: string): AbilityTag | null => {
  return isAbilityTag(tag) ? tag : null;
};

export interface AbilityPattern {
  tags: AbilityTag[];
  match: (desc:string) => boolean;
}

export const ABILITY_PATTERNS: AbilityPattern[] = [
  {
    tags: ['set-weather' as AbilityTag],
    match: d => /summons? (Rain Dance|Sunny Day|Snow|Hail|Sandstorm)/i.test(d)
  },
  {
    tags: ['set-terrain' as AbilityTag],
    match: d => /summons? (Electric|Grassy|Misty|Psychic) Terrain/i.test(d)
  },
  {
    tags: ['set-hazard' as AbilityTag],
    match: d => /(Toxic Spikes | Spikes) are set/i.test(d)
  },
  {
    tags: ['speed-control' as AbilityTag],
    match: d => /speed/i.test(d) && /\d+(\.\d+)?x?|doubled|halved|raised|lowered/i.test(d)
  },
  {
    tags: ['contact-effect' as AbilityTag],
    match: d => /contact/i.test(d)
  },
  {
    tags: ['type-immunity' as AbilityTag],
    match: d => /immune to/i.test(d) && /\-type moves/i.test(d)
  },
  {
    tags: ['status-immunity' as AbilityTag],
    match: d => /cannot/i.test(d) && /status|paralyze|sleep|freeze|burn|poison|confuse|Yawn/i.test(d)
  },
  {
    tags: ['status-immunity' as AbilityTag],
    match: d => /not affected/i.test(d) && /paralyze|sleep|freeze|burn|poison|confuse/i.test(d)
  },
  {
    tags: ['hazard-immunity' as AbilityTag],
    match: d => /immune to|unaffected by/i.test(d) && /(Spikes|Toxic Spikes|Sticky Web|Stealth Rock)/i.test(d)
  },
  {
    tags: ['move-immunity' as AbilityTag],
    match: d => /immune to/i.test(d) && /moves/i.test(d)
  },
  {
    tags: ['item-suppress' as AbilityTag],
    match: d => /cannot/i.test(d) && /by/i.test(d) && /item/i.test(d)
  },
  {
    tags: ['item-suppress' as AbilityTag],
    match: d => /item/i.test(d) && /no effect/i.test(d)
  },
  {
    tags: ['stat-buff' as AbilityTag],
    match: d => /stat|attack|defense|speed|special attack|special defense/i.test(d) && /raised by.+stage/i.test(d)
  },
  {
    tags: ['stat-debuff' as AbilityTag],
    match: d => /stat|attack|defense|speed|special attack|special defense/i.test(d) && /lowered by.+stage/i.test(d)
  },
  {
    tags: ['stat-copy' as AbilityTag],
    match: d => /stat|attack|defense|speed|special attack|special defense/i.test(d) && /copy/i.test(d)
  },
  {
    tags: ['type-change' as AbilityTag],
    match: d => /(-type)?moves.+(change|become).+type/i.test(d)
  },
  {
    tags: ['on-hit' as AbilityTag],
    match: d => /struck|hit/i.test(d) && /-type move|attack|surf/i.test(d)
  },
  {
    tags: ['on-entry' as AbilityTag],
    match: d => /on switch-in/i.test(d)
  },
  {
    tags: ['pinch' as AbilityTag],
    match: d => /when|has/i.test(d) && /or less/i.test(d)
  },
  {
    tags: ['end-turn' as AbilityTag],
    match: d => /end of/i.test(d) && /turn/i.test(d)
  },
  {
    tags: ['on-attack' as AbilityTag],
    match: d => /(hits with|contact with|hit by).+(attack|this pokemon|move)/i.test(d)
  },
  {
    tags: ['on-attack' as AbilityTag],
    match: d => /(attacks|moves).+(power.+multiplied by)/i.test(d)
  },
  {
    tags: ['on-ko' as AbilityTag],
    match: d => /knocks out|faints|knocked out/i.test(d)
  },
  {
    tags: ['on-damage' as AbilityTag],
    match: d => /(recieves|take|attack|halve|strikes).+(\d)?.+damage/i.test(d)
  },
  {
    tags: ['on-crit' as AbilityTag],
    match: d => /(struck|strikes).+crit/i.test(d)
  },
  {
    tags: ['priority-control' as AbilityTag],
    match: d => /priority.+(increased|decreased|prevented|moves)/i.test(d)
  },
  {
    tags: ['bypass-protect' as AbilityTag],
    match: d => /ignore.+protect/i.test(d)
  },
  {
    tags: ['bypass-sub' as AbilityTag],
    match: d => /ignore.+substitute/i.test(d)
  },
  {
    tags: ['move-boost' as AbilityTag],
    match: d => /type.+power multiplied/i.test(d)
  },
  {
    tags: ['forme-change' as AbilityTag],
    match: d => /(changes|transform).+form|form.+changes|transform/i.test(d)
  }
];
