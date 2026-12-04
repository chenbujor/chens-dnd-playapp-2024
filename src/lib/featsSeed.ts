import type { CharacterFeature, AbilityKey, FeatureOption } from './types';

const ALL_ABILITIES: AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const MENTAL_ABILITIES: AbilityKey[] = ['int', 'wis', 'cha'];
const MARTIAL_ABILITIES: AbilityKey[] = ['str', 'dex'];

const CRAFTER_ARTISAN_TOOLS: FeatureOption[] = [
  "Carpenter's Tools",
  "Cobbler's Tools",
  "Cook's Utensils",
  "Glassblower's Tools",
  "Jeweler's Tools",
  "Leatherworker's Tools",
  "Mason's Tools",
  "Painter's Supplies",
  "Potter's Tools",
  "Smith's Tools",
  "Tinker's Tools",
  "Weaver's Tools",
  "Woodcarver's Tools",
  "Alchemist's Supplies",
  "Brewer's Supplies",
  "Calligrapher's Supplies",
  "Cartographer's Tools",
].map((tool) => ({
  id: `crafter-${tool.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  name: tool,
  description: `Gain proficiency with ${tool}.`,
  toolProficiencies: [tool],
}));

const MUSICIAN_INSTRUMENTS: FeatureOption[] = [
  'Bagpipes',
  'Drum',
  'Dulcimer',
  'Flute',
  'Horn',
  'Lute',
  'Lyre',
  'Pan Flute',
  'Shawm',
  'Viol',
].map((inst) => ({
  id: `musician-${inst.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  name: inst,
  description: `Gain proficiency with the ${inst}.`,
  toolProficiencies: [inst],
}));

const ALL_SKILLS_META: { id: string; name: string }[] = [
  { id: 'acrobatics', name: 'Acrobatics' },
  { id: 'animal-handling', name: 'Animal Handling' },
  { id: 'arcana', name: 'Arcana' },
  { id: 'athletics', name: 'Athletics' },
  { id: 'deception', name: 'Deception' },
  { id: 'history', name: 'History' },
  { id: 'insight', name: 'Insight' },
  { id: 'intimidation', name: 'Intimidation' },
  { id: 'investigation', name: 'Investigation' },
  { id: 'medicine', name: 'Medicine' },
  { id: 'nature', name: 'Nature' },
  { id: 'perception', name: 'Perception' },
  { id: 'performance', name: 'Performance' },
  { id: 'persuasion', name: 'Persuasion' },
  { id: 'religion', name: 'Religion' },
  { id: 'sleight-of-hand', name: 'Sleight of Hand' },
  { id: 'stealth', name: 'Stealth' },
  { id: 'survival', name: 'Survival' },
];

const SKILLED_OPTIONS: FeatureOption[] = [
  ...ALL_SKILLS_META.map((sk) => ({
    id: `skilled-sk-${sk.id}`,
    name: `Skill: ${sk.name}`,
    description: `Gain proficiency in ${sk.name}.`,
    skillProficiencies: [sk.id],
  })),
  ...[
    "Thieves' Tools",
    'Herbalism Kit',
    'Forgery Kit',
    "Navigator's Tools",
    "Poisoner's Kit",
    'Disguise Kit',
    "Alchemist's Supplies",
    "Calligrapher's Supplies",
    "Carpenter's Tools",
    "Cartographer's Tools",
    "Cook's Utensils",
    "Smith's Tools",
    "Tinker's Tools",
  ].map((tool) => ({
    id: `skilled-tool-${tool.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: `Tool: ${tool}`,
    description: `Gain proficiency with ${tool}.`,
    toolProficiencies: [tool],
  })),
];

const ELEMENTAL_ADEPT_OPTIONS: FeatureOption[] = (
  ['Acid', 'Cold', 'Fire', 'Lightning', 'Thunder'] as const
).map((elem) => ({
  id: `ea-${elem.toLowerCase()}`,
  name: `${elem} Mastery`,
  description: `Spells you cast ignore Resistance to ${elem} damage, and when you roll damage for a spell you cast that deals ${elem} damage, you treat any 1 on a damage die as a 2.`,
  ignoreResistances: [elem],
}));

const BOON_ENERGY_RESISTANCE_OPTIONS: FeatureOption[] = (
  ['Acid', 'Cold', 'Fire', 'Lightning', 'Necrotic', 'Poison', 'Psychic', 'Radiant', 'Thunder'] as const
).map((elem) => ({
  id: `ber-${elem.toLowerCase()}`,
  name: `${elem} Resistance`,
  description: `Gain Resistance to ${elem} damage (and can redirect ${elem} damage with Energy Redirection).`,
  resistances: [elem],
}));

const WEAPON_MASTERY_OPTIONS: FeatureOption[] = [
  { id: 'wm-cleave', name: 'Cleave (Greataxe, Halberd)', description: 'On hit with a melee attack, make an extra melee attack against a second creature within 5 ft (no ability mod to damage unless negative; 1/turn).', weaponMasteryId: 'cleave' },
  { id: 'wm-graze', name: 'Graze (Glaive, Greatsword)', description: 'When your attack roll misses a creature, deal damage equal to the ability modifier used to make the attack.', weaponMasteryId: 'graze' },
  { id: 'wm-nick', name: 'Nick (Dagger, Light Hammer, Scimitar, Sickle)', description: 'Make the extra attack of the Light property as part of the Attack action instead of a Bonus Action (1/turn).', weaponMasteryId: 'nick' },
  { id: 'wm-push', name: 'Push (Greatclub, Heavy Crossbow, Pike, Warhammer)', description: 'On hit, push a Large or smaller creature up to 10 feet straight away from you.', weaponMasteryId: 'push' },
  { id: 'wm-sap', name: 'Sap (Flail, Longsword, Mace, Morningstar, Spear, War Pick)', description: 'On hit, the target has Disadvantage on its next attack roll before the start of your next turn.', weaponMasteryId: 'sap' },
  { id: 'wm-slow', name: 'Slow (Club, Javelin, Light Crossbow, Longbow, Musket, Sling, Whip)', description: 'On hit and damage, reduce the target\'s Speed by 10 feet until the start of your next turn.', weaponMasteryId: 'slow' },
  { id: 'wm-topple', name: 'Topple (Battleaxe, Lance, Maul, Quarterstaff, Trident)', description: 'On hit, force the target to make a CON save (DC 8 + mod + PB) or fall Prone.', weaponMasteryId: 'topple' },
  { id: 'wm-vex', name: 'Vex (Blowgun, Dart, Handaxe, Hand Crossbow,Pistol, Rapier, Shortbow, Shortsword)', description: 'On hit and damage, gain Advantage on your next attack roll against that creature before the end of your next turn.', weaponMasteryId: 'vex' },
];

export const SEED_FEATS_2024: CharacterFeature[] = [
  // =========================================================================
  // ORIGIN FEATS
  // =========================================================================
  {
    id: 'feat-alert',
    name: 'Alert',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    reset: 'none',
    description:
      '• *Initiative Proficiency:* When you roll Initiative, you can add your Proficiency Bonus to the roll.\n• *Initiative Swap:* Immediately after you roll Initiative, you can swap your Initiative with the Initiative of one willing ally in the same combat. You can\'t make this swap if you or the ally has the Incapacitated condition.',
    grants: [
      { id: 'g-feat-alert', kind: 'bonus', target: { type: 'scalar', key: 'initiative' }, value: 2 },
    ],
  },
  {
    id: 'feat-crafter',
    name: 'Crafter',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    reset: 'none',
    optionPrompt: "Choose 3 Artisan's Tools",
    optionChoicesCount: 3,
    options: CRAFTER_ARTISAN_TOOLS,
    description:
      '• *Tool Proficiency:* You gain proficiency with three different Artisan\'s Tools of your choice from the Fast Crafting table.\n• *Discount:* Whenever you buy a nonmagical item, you receive a 20 percent discount on it.\n• *Fast Crafting:* When you finish a Long Rest, you can craft one piece of gear from the Fast Crafting table, provided you have the Artisan\'s Tools associated with that item and have proficiency with those tools. The item lasts until you finish another Long Rest.',
  },
  {
    id: 'feat-healer',
    name: 'Healer',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    reset: 'none',
    description:
      '• *Battle Medic:* If you have a Healer\'s Kit, you can expend one use of it and tend to a creature within 5 feet of yourself as a Utilize action. That creature can expend one of its Hit Point Dice, and you then roll that die. The creature regains a number of Hit Points equal to the roll plus your Proficiency Bonus.\n• *Healing Rerolls:* Whenever you roll a die to determine the number of Hit Points you restore with a spell or with this feat\'s Battle Medic benefit, you can reroll the die if it rolls a 1, and you must use the new roll.',
    grants: [
      {
        id: 'g-healer-battle-medic',
        kind: 'inline-action',
        action: {
          name: "Battle Medic (Healer's Kit)",
          actionTime: 'action',
          range: '5 ft',
          description:
            "Expend 1 use of a Healer's Kit as a Utilize action to tend a creature within 5 ft. It expends 1 Hit Point Die and regains Hit Points equal to the roll + PB (rerolling 1s).",
        },
      },
    ],
  },
  {
    id: 'feat-lucky',
    name: 'Lucky',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    usesFormula: 'PB',
    reset: 'long',
    description:
      '• *Luck Points:* You have a number of Luck Points equal to your Proficiency Bonus and can spend the points on the benefits below. You regain your expended Luck Points when you finish a Long Rest.\n• *Advantage:* When you roll a d20 for a D20 Test, you can spend 1 Luck Point to give yourself Advantage on the roll.\n• *Disadvantage:* When a creature rolls a d20 for an attack roll against you, you can spend 1 Luck Point to impose Disadvantage on that roll.',
  },
  {
    id: 'feat-magic-initiate',
    name: 'Magic Initiate',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    reset: 'none',
    description:
      '• *Two Cantrips:* You learn two cantrips of your choice from the Cleric, Druid, or Wizard spell list. Intelligence, Wisdom, or Charisma is your spellcasting ability for this feat\'s spells (choose when you select this feat).\n• *Level 1 Spell:* Choose a level 1 spell from the same list you selected for this feat\'s cantrips. You always have that spell prepared. You can cast it once without a spell slot, and you regain the ability to cast it in that way when you finish a Long Rest. You can also cast the spell using any spell slots you have.\n• *Spell Change:* Whenever you gain a new level, you can replace one of the spells you chose for this feat with a different spell of the same level from the chosen spell list.',
    grants: [
      { id: 'g-mi-c1', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Cleric', 'Druid', 'Wizard'] }, alwaysPrepared: true },
      { id: 'g-mi-c2', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Cleric', 'Druid', 'Wizard'] }, alwaysPrepared: true },
      { id: 'g-mi-l1', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, classes: ['Cleric', 'Druid', 'Wizard'] }, alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
    ],
  },
  {
    id: 'feat-musician',
    name: 'Musician',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    reset: 'none',
    optionPrompt: 'Choose 3 Musical Instruments',
    optionChoicesCount: 3,
    options: MUSICIAN_INSTRUMENTS,
    description:
      '• *Instrument Training:* You gain proficiency with three Musical Instruments of your choice.\n• *Encouraging Song:* As you finish a Short or Long Rest, you can play a song on a Musical Instrument with which you have proficiency and give Heroic Inspiration to allies who hear the song (up to a number of allies equal to your Proficiency Bonus).',
  },
  {
    id: 'feat-savage-attacker',
    name: 'Savage Attacker',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    reset: 'none',
    description:
      'You\'ve trained to deal particularly damaging strikes. Once per turn when you hit a target with a weapon, you can roll the weapon\'s damage dice twice and use either roll against the target.',
  },
  {
    id: 'feat-skilled',
    name: 'Skilled',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    reset: 'none',
    optionPrompt: 'Choose 3 Skills or Tools',
    optionChoicesCount: 3,
    options: SKILLED_OPTIONS,
    description:
      'You gain proficiency in any combination of three skills or tools of your choice. Repeatable.',
  },
  {
    id: 'feat-tavern-brawler',
    name: 'Tavern Brawler',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    reset: 'none',
    proficiencyGrants: { weapons: ['Improvised Weapons'] },
    description:
      '• *Enhanced Unarmed Strike:* Deal Bludgeoning damage equal to 1d4 plus your Strength modifier with your Unarmed Strike.\n• *Damage Rerolls:* Reroll 1s on Unarmed Strike damage dice.\n• *Improvised Weaponry:* Proficiency with improvised weapons.\n• *Push:* Once per turn when you hit a creature with an Unarmed Strike as part of the Attack action, push it 5 feet away from you.',
  },
  {
    id: 'feat-tough',
    name: 'Tough',
    source: 'feat',
    sourceLabel: 'Origin Feat',
    reset: 'none',
    description:
      'Your Hit Point maximum increases by an amount equal to twice your character level when you gain this feat. Whenever you gain a character level thereafter, your Hit Point maximum increases by an additional 2 Hit Points.',
  },

  // =========================================================================
  // GENERAL FEATS (Level 4+ — All include Ability Score Increase choice)
  // =========================================================================
  {
    id: 'feat-asi',
    name: 'Ability Score Improvement',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      'Increase one ability score of your choice by 2, or increase two ability scores of your choice by 1 (to a maximum of 20). Pick the same ability in both slots for +2, or two different abilities for +1 / +1.',
    grants: [
      { id: 'g-asi-1', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
      { id: 'g-asi-2', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-actor',
    name: 'Actor',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Charisma score by 1, to a maximum of 20.\n• *Impersonation:* While you\'re disguised as a real or fictional person, you have Advantage on Charisma (Deception or Performance) checks to convince others that you are that person.\n• *Mimicry:* You can mimic the sounds of other creatures, including speech (Wisdom [Insight] check vs DC 8 + CHA + PB to detect).',
    grants: [
      { id: 'g-actor-asi', kind: 'ability-choice', options: ['cha'], value: 1 },
    ],
  },
  {
    id: 'feat-athlete',
    name: 'Athlete',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Climb Speed:* You gain a Climb Speed equal to your Speed.\n• *Hop Up:* When you have the Prone condition, you can right yourself with only 5 feet of movement.\n• *Jumping:* You can make a running Long or High Jump after moving only 5 feet.',
    grants: [
      { id: 'g-athlete-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-charger',
    name: 'Charger',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Improved Dash:* When you take the Dash action, your Speed increases by 10 feet for that action.\n• *Charge Attack:* If you move at least 10 feet in a straight line toward a target immediately before hitting it with a melee attack roll as part of the Attack action, choose one: gain a 1d8 bonus to the attack\'s damage roll, or push the target up to 10 feet away (once per turn).',
    grants: [
      { id: 'g-charger-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
      {
        id: 'g-charger-act',
        kind: 'inline-action',
        action: {
          name: 'Charge Attack (After 10+ ft Straight Move)',
          actionTime: 'action',
          damageDice: '+1d8',
          description:
            'Once per turn after moving at least 10 ft in a straight line immediately before hitting with a melee Attack action, deal +1d8 damage OR push the target up to 10 ft away. Also gain +10 ft Speed when taking the Dash action.',
        },
      },
    ],
  },
  {
    id: 'feat-chef',
    name: 'Chef',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    usesFormula: 'PB',
    reset: 'long',
    proficiencyGrants: { tools: ["Cook's Utensils"] },
    description:
      '• *Ability Score Increase:* Increase your Constitution or Wisdom score by 1, to a maximum of 20.\n• *Cook\'s Utensils:* You gain proficiency with Cook\'s Utensils.\n• *Replenishing Meal:* During a Short Rest, prepare special food for 4 + PB creatures; any creature who eats it and spends Hit Dice regains an extra 1d8 Hit Points.\n• *Bolstering Treats:* With 1 hour of work or a Long Rest, cook PB treats (Bonus Action to eat for PB Temporary Hit Points).',
    grants: [
      { id: 'g-chef-asi', kind: 'ability-choice', options: ['con', 'wis'], value: 1 },
      {
        id: 'g-chef-treat',
        kind: 'inline-action',
        uses: { formula: 'PB', reset: 'long' },
        action: {
          name: 'Eat Bolstering Treat',
          actionTime: 'bonus',
          description:
            'Eat one of your cooked Bolstering Treats as a Bonus Action to gain Temporary Hit Points equal to your Proficiency Bonus.',
        },
      },
    ],
  },
  {
    id: 'feat-crossbow-expert',
    name: 'Crossbow Expert',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Dexterity score by 1, to a maximum of 20.\n• *Ignore Loading:* Ignore the Loading property of Hand, Heavy, and Light Crossbows, and load them even without a free hand.\n• *Firing in Melee:* Being within 5 feet of an enemy doesn\'t impose Disadvantage on your attack rolls with crossbows.\n• *Dual Wielding:* Add your ability modifier to the damage of the extra attack of the Light property with a crossbow.',
    grants: [
      { id: 'g-cbe-asi', kind: 'ability-choice', options: ['dex'], value: 1 },
    ],
  },
  {
    id: 'feat-crusher',
    name: 'Crusher',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Constitution score by 1, to a maximum of 20.\n• *Push:* Once per turn, when you hit a creature with an attack that deals Bludgeoning damage, move it 5 feet to an unoccupied space if it is no more than one size larger than you.\n• *Enhanced Critical:* When you score a Critical Hit that deals Bludgeoning damage to a creature, attack rolls against that creature have Advantage until the start of your next turn.',
    grants: [
      { id: 'g-crusher-asi', kind: 'ability-choice', options: ['str', 'con'], value: 1 },
    ],
  },
  {
    id: 'feat-defensive-duelist',
    name: 'Defensive Duelist',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Dexterity score by 1, to a maximum of 20.\n• *Parry:* If you\'re holding a Finesse weapon and another creature hits you with a melee attack, you can take a Reaction to add your Proficiency Bonus to your Armor Class against melee attacks until the start of your next turn, potentially causing the attack to miss.',
    grants: [
      { id: 'g-dd-asi', kind: 'ability-choice', options: ['dex'], value: 1 },
      {
        id: 'g-dd-parry',
        kind: 'inline-action',
        action: {
          name: 'Parry (Finesse Weapon)',
          actionTime: 'reaction',
          description:
            'When hit by a melee attack while holding a Finesse weapon, add your Proficiency Bonus (+PB) to your AC against melee attacks until the start of your next turn.',
        },
      },
    ],
  },
  {
    id: 'feat-dual-wielder',
    name: 'Dual Wielder',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Enhanced Dual Wielding:* When you take the Attack action and attack with a weapon that has the Light property, you can make one extra attack as a Bonus Action later on the same turn with a different Melee weapon that lacks the Two-Handed property.\n• *Quick Draw:* Draw or stow two weapons that lack the Two-Handed property when you would normally draw or stow only one.',
    grants: [
      { id: 'g-dw-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
      {
        id: 'g-dw-bonus-atk',
        kind: 'inline-action',
        action: {
          name: 'Enhanced Dual Wielding Attack',
          actionTime: 'bonus',
          description:
            'After attacking with a Light weapon during the Attack action, make one extra melee attack as a Bonus Action with a different Melee weapon that lacks the Two-Handed property.',
        },
      },
    ],
  },
  {
    id: 'feat-durable',
    name: 'Durable',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Constitution score by 1, to a maximum of 20.\n• *Defy Death:* You have Advantage on Death Saving Throws.\n• *Speedy Recovery:* As a Bonus Action, expend one of your Hit Point Dice, roll the die, and regain a number of Hit Points equal to the roll.',
    grants: [
      { id: 'g-durable-asi', kind: 'ability-choice', options: ['con'], value: 1 },
      {
        id: 'g-durable-recovery',
        kind: 'inline-action',
        action: {
          name: 'Speedy Recovery (Spend 1 Hit Die)',
          actionTime: 'bonus',
          description:
            'As a Bonus Action, expend one of your Hit Point Dice, roll the die, and regain a number of Hit Points equal to the roll.',
        },
      },
    ],
  },
  {
    id: 'feat-elemental-adept',
    name: 'Elemental Adept',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    optionPrompt: 'Choose Elemental Damage Type (Energy Mastery)',
    optionChoicesCount: 1,
    options: ELEMENTAL_ADEPT_OPTIONS,
    description:
      '• *Ability Score Increase:* Increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20.\n• *Energy Mastery:* Choose Acid, Cold, Fire, Lightning, or Thunder. Spells you cast ignore Resistance to damage of the chosen type, and when you roll damage for a spell you cast that deals damage of that type, you can treat any 1 on a damage die as a 2.',
    grants: [
      { id: 'g-ea-asi', kind: 'ability-choice', options: MENTAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-fey-touched',
    name: 'Fey Touched',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20.\n• *Fey Magic:* Choose one level 1 spell from the Divination or Enchantment school of magic. You always have that spell and the *Misty Step* spell prepared. You can cast each of these spells without expending a spell slot. Once you cast either spell in this way, you can\'t cast that spell in this way again until you finish a Long Rest. You can also cast these spells using spell slots you have of the appropriate level. The spells\' spellcasting ability is the ability increased by this feat.',
    grants: [
      { id: 'g-ft-asi', kind: 'ability-choice', options: MENTAL_ABILITIES, value: 1 },
      { id: 'g-ft-ms', kind: 'spell', librarySpellId: 'misty-step', alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
      { id: 'g-ft-sp', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, schools: ['Divination', 'Enchantment'] }, alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
    ],
  },
  {
    id: 'feat-grappler',
    name: 'Grappler',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Punch and Grab:* When you hit a creature with an Unarmed Strike as part of the Attack action on your turn, you can use both the Damage and the Grapple option (once per turn).\n• *Attack Advantage:* You have Advantage on attack rolls against a creature Grappled by you.\n• *Fast Wrestler:* Your Speed isn\'t halved when you move a creature Grappled by you if the creature is your size or smaller.',
    grants: [
      { id: 'g-grappler-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-gwm',
    name: 'Great Weapon Master',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength score by 1, to a maximum of 20.\n• *Heavy Weapon Mastery:* When you hit a creature with a weapon that has the Heavy property as part of the Attack action on your turn, you can cause the weapon to deal extra damage equal to your Proficiency Bonus.\n• *Hew:* Immediately after you score a Critical Hit with a Melee weapon or reduce a creature to 0 Hit Points with one, you can make one attack with the same weapon as a Bonus Action.',
    grants: [
      { id: 'g-gwm-asi', kind: 'ability-choice', options: ['str'], value: 1 },
      {
        id: 'g-gwm-hew',
        kind: 'inline-action',
        action: {
          name: 'Hew (Extra Melee Attack on Crit / 0 HP)',
          actionTime: 'bonus',
          ability: 'str',
          proficient: true,
          description:
            'Immediately after scoring a Critical Hit with a Melee weapon or reducing a creature to 0 Hit Points with one, make one attack with the same weapon as a Bonus Action.',
        },
      },
    ],
  },
  {
    id: 'feat-heavily-armored',
    name: 'Heavily Armored',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    proficiencyGrants: { armor: ['Heavy Armor'] },
    description:
      '• *Ability Score Increase:* Increase your Constitution or Strength score by 1, to a maximum of 20.\n• *Armor Training:* You gain training with Heavy armor.',
    grants: [
      { id: 'g-ha-asi', kind: 'ability-choice', options: ['con', 'str'], value: 1 },
    ],
  },
  {
    id: 'feat-heavy-armor-master',
    name: 'Heavy Armor Master',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Constitution or Strength score by 1, to a maximum of 20.\n• *Damage Reduction:* When you\'re hit by an attack while you\'re wearing Heavy armor, any Bludgeoning, Piercing, and Slashing damage dealt to you by that attack is reduced by an amount equal to your Proficiency Bonus.',
    grants: [
      { id: 'g-ham-asi', kind: 'ability-choice', options: ['con', 'str'], value: 1 },
    ],
  },
  {
    id: 'feat-inspiring-leader',
    name: 'Inspiring Leader',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    usesFormula: '1',
    reset: 'short',
    description:
      '• *Ability Score Increase:* Increase your Wisdom or Charisma score by 1, to a maximum of 20.\n• *Bolstering Performance:* When you finish a Short or Long Rest, you can give an inspiring performance to up to six allies (including yourself) within 30 feet. Each gains Temporary Hit Points equal to your character level plus the modifier of the ability you increased with this feat.',
    grants: [
      { id: 'g-il-asi', kind: 'ability-choice', options: ['wis', 'cha'], value: 1 },
      {
        id: 'g-il-perf',
        kind: 'inline-action',
        uses: { formula: '1', reset: 'short' },
        action: {
          name: 'Bolstering Performance (Rest)',
          actionTime: 'action',
          range: '30 ft',
          description:
            'At the end of a Short or Long Rest, grant up to 6 allies (including yourself) within 30 ft Temporary Hit Points equal to your character level + your WIS or CHA modifier.',
        },
      },
    ],
  },
  {
    id: 'feat-keen-mind',
    name: 'Keen Mind',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    optionPrompt: 'Choose Lore Skill (Proficiency, or Expertise if already Proficient)',
    optionChoicesCount: 1,
    options: [
      { id: 'km-arcana', name: 'Arcana', description: 'Gain Proficiency in Arcana, or Expertise if already Proficient.', skillProfOrExpertise: ['arcana'] },
      { id: 'km-history', name: 'History', description: 'Gain Proficiency in History, or Expertise if already Proficient.', skillProfOrExpertise: ['history'] },
      { id: 'km-investigation', name: 'Investigation', description: 'Gain Proficiency in Investigation, or Expertise if already Proficient.', skillProfOrExpertise: ['investigation'] },
      { id: 'km-nature', name: 'Nature', description: 'Gain Proficiency in Nature, or Expertise if already Proficient.', skillProfOrExpertise: ['nature'] },
      { id: 'km-religion', name: 'Religion', description: 'Gain Proficiency in Religion, or Expertise if already Proficient.', skillProfOrExpertise: ['religion'] },
    ],
    description:
      '• *Ability Score Increase:* Increase your Intelligence score by 1, to a maximum of 20.\n• *Lore Knowledge:* Choose one of the following skills: Arcana, History, Investigation, Nature, or Religion. Gain proficiency in it, or Expertise if already proficient.\n• *Quick Study:* You can take the Study action as a Bonus Action.',
    grants: [
      { id: 'g-km-asi', kind: 'ability-choice', options: ['int'], value: 1 },
      {
        id: 'g-km-study',
        kind: 'inline-action',
        action: {
          name: 'Quick Study (Study Action)',
          actionTime: 'bonus',
          ability: 'int',
          description:
            'Take the Study action as a Bonus Action (make an Intelligence check — Arcana, History, Investigation, Nature, or Religion — to recall lore or analyze).',
        },
      },
    ],
  },
  {
    id: 'feat-lightly-armored',
    name: 'Lightly Armored',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    proficiencyGrants: { armor: ['Light Armor', 'Shields'] },
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Armor Training:* You gain training with Light armor and Shields.',
    grants: [
      { id: 'g-la-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-mage-slayer',
    name: 'Mage Slayer',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    usesFormula: '1',
    reset: 'short',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Concentration Breaker:* When you damage a creature that is concentrating, it has Disadvantage on the saving throw it makes to maintain Concentration.\n• *Guarded Mind:* If you fail an Intelligence, a Wisdom, or a Charisma saving throw, you can cause yourself to succeed instead (once per Short or Long Rest).',
    grants: [
      { id: 'g-ms-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
      {
        id: 'g-ms-guarded-mind',
        kind: 'inline-action',
        uses: { formula: '1', reset: 'short' },
        action: {
          name: 'Guarded Mind (Auto-Succeed Mental Save)',
          actionTime: 'reaction',
          description:
            'When you fail an Intelligence, Wisdom, or Charisma saving throw, cause yourself to succeed instead (1/Short or Long Rest).',
        },
      },
    ],
  },
  {
    id: 'feat-martial-weapon-training',
    name: 'Martial Weapon Training',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    proficiencyGrants: { weapons: ['Martial Weapons'] },
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Weapon Proficiency:* You gain proficiency with Martial weapons.',
    grants: [
      { id: 'g-mwt-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-medium-armor-master',
    name: 'Medium Armor Master',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Dexterous Wearer:* While you\'re wearing Medium armor, you can add 3, rather than 2, to your AC if you have a Dexterity score of 16 or higher.',
    grants: [
      { id: 'g-mam-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-moderately-armored',
    name: 'Moderately Armored',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    proficiencyGrants: { armor: ['Medium Armor'] },
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Armor Training:* You gain training with Medium armor.',
    grants: [
      { id: 'g-ma-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-mounted-combatant',
    name: 'Mounted Combatant',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength, Dexterity, or Wisdom score by 1, to a maximum of 20.\n• *Mounted Strike:* While mounted, you have Advantage on attack rolls against any unmounted creature within 5 feet of your mount that is at least one size smaller than the mount.\n• *Leap Aside:* Your mount takes no damage on a successful DEX save for half damage, and half damage on a failure.\n• *Veer:* Force an attack that hits your mount to hit you instead.',
    grants: [
      { id: 'g-mc-asi', kind: 'ability-choice', options: ['str', 'dex', 'wis'], value: 1 },
      {
        id: 'g-mc-veer',
        kind: 'inline-action',
        action: {
          name: 'Veer (Redirect Mount Hit to Yourself)',
          actionTime: 'reaction',
          description:
            'While mounted, when an attack hits your mount, force the attack to hit you instead.',
        },
      },
    ],
  },
  {
    id: 'feat-observant',
    name: 'Observant',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    optionPrompt: 'Choose Observation Skill (Proficiency, or Expertise if already Proficient)',
    optionChoicesCount: 1,
    options: [
      { id: 'obs-insight', name: 'Insight', description: 'Gain Proficiency in Insight, or Expertise if already Proficient.', skillProfOrExpertise: ['insight'] },
      { id: 'obs-investigation', name: 'Investigation', description: 'Gain Proficiency in Investigation, or Expertise if already Proficient.', skillProfOrExpertise: ['investigation'] },
      { id: 'obs-perception', name: 'Perception', description: 'Gain Proficiency in Perception, or Expertise if already Proficient.', skillProfOrExpertise: ['perception'] },
    ],
    description:
      '• *Ability Score Increase:* Increase your Intelligence or Wisdom score by 1, to a maximum of 20.\n• *Keen Observer:* Choose Insight, Investigation, or Perception. Gain proficiency in it, or Expertise if already proficient.\n• *Quick Search:* You can take the Search action as a Bonus Action.',
    grants: [
      { id: 'g-obs-asi', kind: 'ability-choice', options: ['int', 'wis'], value: 1 },
      {
        id: 'g-obs-search',
        kind: 'inline-action',
        action: {
          name: 'Quick Search (Search Action)',
          actionTime: 'bonus',
          ability: 'wis',
          skill: 'perception',
          description:
            'Take the Search action as a Bonus Action (make a Wisdom check — Insight, Medicine, Perception, or Survival — to discern something that isn\'t obvious).',
        },
      },
    ],
  },
  {
    id: 'feat-piercer',
    name: 'Piercer',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Puncture:* Once per turn, when you hit a creature with an attack that deals Piercing damage, you can reroll one of the attack\'s damage dice.\n• *Enhanced Critical:* When you score a Critical Hit that deals Piercing damage, roll one additional damage die.',
    grants: [
      { id: 'g-piercer-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-poisoner',
    name: 'Poisoner',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    usesFormula: 'PB',
    reset: 'long',
    proficiencyGrants: { tools: ["Poisoner's Kit"] },
    description:
      '• *Ability Score Increase:* Increase your Dexterity or Intelligence score by 1, to a maximum of 20.\n• *Potent Poison:* Damage rolls you make that deal Poison damage ignore Resistance to Poison damage.\n• *Brew Poison:* Gain proficiency with the Poisoner\'s Kit. Brew PB poison doses with 1 hour and 50 GP; apply as a Bonus Action (CON save vs DC 8 + mod + PB or take 2d8 Poison damage and Poisoned until end of your next turn).',
    grants: [
      { id: 'g-poisoner-asi', kind: 'ability-choice', options: ['dex', 'int'], value: 1 },
      {
        id: 'g-poisoner-apply',
        kind: 'inline-action',
        uses: { formula: 'PB', reset: 'long' },
        action: {
          name: 'Apply Potent Poison',
          actionTime: 'bonus',
          damageDice: '2d8',
          damageType: 'poison',
          saveAbility: 'con',
          description:
            'Apply one poison dose to a weapon or piece of ammunition (lasts 1 minute or until hit). A creature damaged by the coated item must succeed on a CON save (DC 8 + DEX/INT mod + PB) or take 2d8 Poison damage and have the Poisoned condition until the end of your next turn.',
        },
      },
    ],
  },
  {
    id: 'feat-polearm-master',
    name: 'Polearm Master',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Dexterity or Strength score by 1, to a maximum of 20.\n• *Pole Strike:* Immediately after taking the Attack action and attacking with a Quarterstaff, a Spear, or a weapon that has the Heavy and Reach properties, use a Bonus Action to make a melee attack with the opposite end (1d4 Bludgeoning damage).\n• *Reactive Strike:* While holding an eligible polearm, take a Reaction to make one melee attack against a creature that enters the reach you have with that weapon.',
    grants: [
      { id: 'g-pam-asi', kind: 'ability-choice', options: ['dex', 'str'], value: 1 },
      {
        id: 'g-pam-pole-strike',
        kind: 'inline-action',
        action: {
          name: 'Pole Strike (Butt-End Attack)',
          actionTime: 'bonus',
          ability: 'str',
          proficient: true,
          damageDice: '1d4',
          damageType: 'bludgeoning',
          description:
            'Immediately after taking the Attack action and attacking with a Quarterstaff, Spear, or Heavy+Reach weapon, make a melee attack with the opposite end (1d4 + ability mod Bludgeoning damage).',
        },
      },
      {
        id: 'g-pam-reactive-strike',
        kind: 'inline-action',
        action: {
          name: 'Reactive Strike (Enters Reach)',
          actionTime: 'reaction',
          ability: 'str',
          proficient: true,
          description:
            'While holding a Quarterstaff, Spear, or Heavy+Reach weapon, take a Reaction to make one melee attack against a creature that enters the reach you have with that weapon.',
        },
      },
    ],
  },
  {
    id: 'feat-resilient',
    name: 'Resilient',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Choose one ability in which you lack saving throw proficiency. Increase the chosen ability score by 1, to a maximum of 20.\n• *Saving Throw Proficiency:* You gain saving throw proficiency with the chosen ability.',
    grants: [
      { id: 'g-resilient-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1, alsoGrantSaveProficiency: true },
    ],
  },
  {
    id: 'feat-ritual-caster',
    name: 'Ritual Caster',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    usesFormula: '1',
    reset: 'long',
    description:
      '• *Ability Score Increase:* Increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20.\n• *Ritual Spells:* Choose a number of level 1 spells equal to your Proficiency Bonus that have the Ritual tag. You always have those spells prepared, and you can cast them with any spell slots you have. The spells\' spellcasting ability is the ability increased by this feat. Whenever your Proficiency Bonus increases thereafter, you can add an additional level 1 spell with the Ritual tag to the spells always prepared with this feature.\n• *Quick Ritual:* With this benefit, you can cast a Ritual spell that you have prepared using its regular casting time rather than the extended time for a Ritual. Doing so doesn\'t require a spell slot. Once you cast the spell in this way, you can\'t use this benefit again until you finish a Long Rest.',
    grants: [
      { id: 'g-rc-asi', kind: 'ability-choice', options: MENTAL_ABILITIES, value: 1 },
      { id: 'g-rc-1', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, ritualOnly: true }, alwaysPrepared: true, level: 1 },
      { id: 'g-rc-2', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, ritualOnly: true }, alwaysPrepared: true, level: 1 },
      { id: 'g-rc-3', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, ritualOnly: true }, alwaysPrepared: true, level: 5 },
      { id: 'g-rc-4', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, ritualOnly: true }, alwaysPrepared: true, level: 9 },
      { id: 'g-rc-5', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, ritualOnly: true }, alwaysPrepared: true, level: 13 },
      { id: 'g-rc-6', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, ritualOnly: true }, alwaysPrepared: true, level: 17 },
      {
        id: 'g-rc-quick-ritual',
        kind: 'inline-action',
        uses: { formula: '1', reset: 'long' },
        action: {
          name: 'Quick Ritual (Cast Ritual in Normal Time)',
          actionTime: 'action',
          description:
            'Cast one of your prepared Ritual spells using its regular casting time rather than the extended time for a Ritual, without expending a spell slot (1/Long Rest).',
        },
      },
    ],
  },
  {
    id: 'feat-sentinel',
    name: 'Sentinel',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Guardian:* Immediately after a creature within 5 feet of you takes the Disengage action or hits a target other than you with an attack, you can make an Opportunity Attack against that creature.\n• *Halt:* When you hit a creature with an Opportunity Attack, the creature\'s Speed becomes 0 for the rest of the current turn.',
    grants: [
      { id: 'g-sentinel-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
      {
        id: 'g-sentinel-guardian',
        kind: 'inline-action',
        action: {
          name: 'Guardian Opportunity Attack (Halt: Speed 0)',
          actionTime: 'reaction',
          range: '5 ft',
          description:
            'When a creature within 5 ft takes the Disengage action or hits a target other than you with an attack, make an Opportunity Attack against it. On hit, its Speed becomes 0 for the rest of the turn.',
        },
      },
    ],
  },
  {
    id: 'feat-shadow-touched',
    name: 'Shadow Touched',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20.\n• *Shadow Magic:* Choose one level 1 spell from the Illusion or Necromancy school of magic. You always have that spell and the *Invisibility* spell prepared. You can cast each of these spells without expending a spell slot. Once you cast either spell in this way, you can\'t cast that spell in this way again until you finish a Long Rest. You can also cast these spells using spell slots you have of the appropriate level. The spells\' spellcasting ability is the ability increased by this feat.',
    grants: [
      { id: 'g-st-asi', kind: 'ability-choice', options: MENTAL_ABILITIES, value: 1 },
      { id: 'g-st-inv', kind: 'spell', librarySpellId: 'invisibility', alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
      { id: 'g-st-sp', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, schools: ['Illusion', 'Necromancy'] }, alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
    ],
  },
  {
    id: 'feat-sharpshooter',
    name: 'Sharpshooter',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Dexterity score by 1, to a maximum of 20.\n• *Bypass Cover:* Your ranged attacks with weapons ignore Half Cover and Three-Quarters Cover.\n• *Firing in Melee:* Being within 5 feet of an enemy doesn\'t impose Disadvantage on your attack rolls with Ranged weapons.\n• *Long Shots:* Attacking at long range doesn\'t impose Disadvantage on your attack rolls with Ranged weapons.',
    grants: [
      { id: 'g-ss-asi', kind: 'ability-choice', options: ['dex'], value: 1 },
    ],
  },
  {
    id: 'feat-shield-master',
    name: 'Shield Master',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength score by 1, to a maximum of 20.\n• *Shield Bash:* If you attack a creature within 5 feet of you as part of the Attack action and hit with a Melee weapon, you can immediately bash the target with your Shield if equipped (STR save vs DC 8 + STR + PB or pushed 5 ft or knocked Prone, once per turn).\n• *Interpose Shield:* Take a Reaction when you succeed on a DEX save for half damage while holding a Shield to take no damage instead.',
    grants: [
      { id: 'g-sm-asi', kind: 'ability-choice', options: ['str'], value: 1 },
      {
        id: 'g-sm-bash',
        kind: 'inline-action',
        action: {
          name: 'Shield Bash (On Melee Hit)',
          actionTime: 'action',
          range: '5 ft',
          saveAbility: 'str',
          description:
            'Once per turn when you hit a creature within 5 ft with a Melee weapon during the Attack action while holding a Shield, force a STR save (DC 8 + STR + PB) or push it 5 ft away OR knock it Prone.',
        },
      },
      {
        id: 'g-sm-interpose',
        kind: 'inline-action',
        action: {
          name: 'Interpose Shield (0 Dmg on DEX Save)',
          actionTime: 'reaction',
          description:
            'When you succeed on a Dexterity saving throw against an effect that deals half damage on a success while holding a Shield, take no damage instead.',
        },
      },
    ],
  },
  {
    id: 'feat-skill-expert',
    name: 'Skill Expert',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    optionPrompt: 'Choose 1 Skill Proficiency & 1 Skill Expertise',
    optionChoicesCount: 2,
    options: [
      ...ALL_SKILLS_META.map((sk) => ({
        id: `se-prof-${sk.id}`,
        name: `Proficiency: ${sk.name}`,
        description: `Gain proficiency in ${sk.name}.`,
        skillProficiencies: [sk.id],
      })),
      ...ALL_SKILLS_META.map((sk) => ({
        id: `se-exp-${sk.id}`,
        name: `Expertise: ${sk.name}`,
        description: `Gain Expertise in ${sk.name}.`,
        skillExpertises: [sk.id],
      })),
    ],
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 20.\n• *Skill Proficiency:* You gain proficiency in one skill of your choice.\n• *Expertise:* Choose one skill in which you have proficiency but lack Expertise. You gain Expertise with that skill.',
    grants: [
      { id: 'g-se-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-skulker',
    name: 'Skulker',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Dexterity score by 1, to a maximum of 20.\n• *Blindsight:* You have Blindsight with a range of 10 feet.\n• *Fog of War:* You gain Advantage on any Dexterity (Stealth) check you make as part of the Hide action during combat.\n• *Sniper:* If you make an attack roll while hidden and the roll misses, making the attack roll doesn\'t reveal your location.',
    grants: [
      { id: 'g-skulker-asi', kind: 'ability-choice', options: ['dex'], value: 1 },
    ],
  },
  {
    id: 'feat-slasher',
    name: 'Slasher',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Hamstring:* Once per turn when you hit a creature with an attack that deals Slashing damage, you can reduce the Speed of that creature by 10 feet until the start of your next turn.\n• *Enhanced Critical:* When you score a Critical Hit that deals Slashing damage to a creature, it has Disadvantage on attack rolls until the start of your next turn.',
    grants: [
      { id: 'g-slasher-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-speedy',
    name: 'Speedy',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Dexterity or Constitution score by 1, to a maximum of 20.\n• *Speed Increase:* Your Speed increases by 10 feet.\n• *Dash over Difficult Terrain:* Difficult Terrain doesn\'t cost you extra movement when you take the Dash action.\n• *Agile Movement:* Opportunity Attacks have Disadvantage against you.',
    grants: [
      { id: 'g-speedy-asi', kind: 'ability-choice', options: ['dex', 'con'], value: 1 },
      { id: 'g-feat-speedy', kind: 'bonus', target: { type: 'scalar', key: 'speed' }, value: 10 },
    ],
  },
  {
    id: 'feat-spell-sniper',
    name: 'Spell Sniper',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20.\n• *Bypass Cover:* Your attack rolls for spells ignore Half Cover and Three-Quarters Cover.\n• *Casting in Melee:* Being within 5 feet of an enemy doesn\'t impose Disadvantage on your attack rolls with spells.\n• *Increased Range:* When you cast a spell that has a range of at least 10 feet and requires you to make an attack roll, you can increase the spell\'s range by 60 feet.',
    grants: [
      { id: 'g-ssniper-asi', kind: 'ability-choice', options: MENTAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-telekinetic',
    name: 'Telekinetic',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20.\n• *Minor Telekinesis:* You learn the *Mage Hand* spell. You can cast it without Verbal or Somatic components, you can make the spectral hand Invisible, and its range and the distance it can be away from you both increase by 30 feet when you cast it (range 60 feet if you already know it). Your spellcasting ability for the spell is the ability increased by this feat.\n• *Telekinetic Shove:* As a Bonus Action, you can telekinetically shove one creature you can see within 30 feet of yourself. When you do so, the target must succeed on a Strength saving throw (DC 8 plus the ability modifier of the score increased by this feat and your Proficiency Bonus) or be moved 5 feet toward you or away from you. A creature can willingly fail this save.',
    grants: [
      { id: 'g-tk-asi', kind: 'ability-choice', options: MENTAL_ABILITIES, value: 1 },
      { id: 'g-tk-mh', kind: 'spell', librarySpellId: 'mage-hand', alwaysPrepared: true },
      {
        id: 'g-tk-shove',
        kind: 'inline-action',
        action: {
          name: 'Telekinetic Shove',
          actionTime: 'bonus',
          range: '30 ft',
          saveAbility: 'str',
          description:
            'Telekinetically shove one creature you can see within 30 ft. Target must succeed on a STR save (DC 8 + INT/WIS/CHA mod + PB) or be moved 5 ft toward you or away from you (a creature can willingly fail this save).',
        },
      },
    ],
  },
  {
    id: 'feat-telepathic',
    name: 'Telepathic',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20.\n• *Telepathic Utterance:* You can speak telepathically to any creature you can see within 60 feet of yourself. Your telepathic utterances are in a language you know, and the creature understands you only if it knows that language. Your communication doesn\'t give the creature the ability to respond to you telepathically.\n• *Detect Thoughts:* You always have the *Detect Thoughts* spell prepared. You can cast it without a spell slot or spell components, and you must finish a Long Rest before you can cast it in this way again. You can also cast it using any spell slots you have of the appropriate level. Your spellcasting ability for the spell is the ability increased by this feat.',
    grants: [
      { id: 'g-tp-asi', kind: 'ability-choice', options: MENTAL_ABILITIES, value: 1 },
      { id: 'g-tp-dt', kind: 'spell', librarySpellId: 'detect-thoughts', alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
    ],
  },
  {
    id: 'feat-war-caster',
    name: 'War Caster',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20.\n• *Concentration:* You have Advantage on Constitution saving throws that you make to maintain Concentration.\n• *Reactive Spell:* When a creature provokes an Opportunity Attack from you by leaving your reach, you can take a Reaction to cast a spell at the creature (1 action casting time, targets only that creature).\n• *Somatic Components:* Perform Somatic components of spells even when holding weapons or a Shield in one or both hands.',
    grants: [
      { id: 'g-wc-asi', kind: 'ability-choice', options: MENTAL_ABILITIES, value: 1 },
      {
        id: 'g-wc-reactive-spell',
        kind: 'inline-action',
        action: {
          name: 'Reactive Spell (Opportunity Attack)',
          actionTime: 'reaction',
          description:
            'When a creature provokes an Opportunity Attack from you by leaving your reach, take a Reaction to cast a spell with a casting time of 1 action that targets only that creature.',
        },
      },
    ],
  },
  {
    id: 'feat-weapon-master',
    name: 'Weapon Master',
    source: 'feat',
    sourceLabel: 'General Feat (L4+)',
    reset: 'none',
    optionPrompt: 'Choose Weapon Mastery Property (changeable on Long Rest)',
    optionChoicesCount: 1,
    options: WEAPON_MASTERY_OPTIONS,
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 20.\n• *Mastery Property:* Your training with weapons allows you to use the mastery property of one kind of Simple or Martial weapon of your choice, provided you have proficiency with it. Whenever you finish a Long Rest, you can change the kind of weapon to another eligible kind.',
    grants: [
      { id: 'g-wm-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },

  // =========================================================================
  // FIGHTING STYLE FEATS
  // =========================================================================
  {
    id: 'feat-fs-archery',
    name: 'Fighting Style: Archery',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'You gain a +2 bonus to attack rolls you make with Ranged weapons.',
  },
  {
    id: 'feat-fs-blind-fighting',
    name: 'Fighting Style: Blind Fighting',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'You have Blindsight with a range of 10 feet.',
  },
  {
    id: 'feat-fs-defense',
    name: 'Fighting Style: Defense',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'While you\'re wearing Light, Medium, or Heavy armor, you gain a +1 bonus to Armor Class.',
    grants: [{ id: 'g-fs-def-ac', kind: 'bonus', target: { type: 'scalar', key: 'ac' }, value: 1 }],
  },
  {
    id: 'feat-fs-dueling',
    name: 'Fighting Style: Dueling',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'When you\'re holding a Melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.',
  },
  {
    id: 'feat-fs-great-weapon-fighting',
    name: 'Fighting Style: Great Weapon Fighting',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'When you roll damage for an attack you make with a Melee weapon that you are holding with two hands (Two-Handed or Versatile), you can treat any 1 or 2 on a damage die as a 3.',
  },
  {
    id: 'feat-fs-interception',
    name: 'Fighting Style: Interception',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'When a creature you can see hits another creature within 5 feet of you with an attack roll, you can take a Reaction to reduce the damage dealt to the target by 1d10 plus your Proficiency Bonus (requires holding a Shield or a Simple or Martial weapon).',
    grants: [
      {
        id: 'g-fs-interception-act',
        kind: 'inline-action',
        action: {
          name: 'Interception (Reduce Ally Damage by 1d10 + PB)',
          actionTime: 'reaction',
          range: '5 ft',
          damageDice: '1d10+PB',
          description:
            'When a creature you can see hits another creature within 5 ft of you with an attack roll while you hold a Shield or weapon, reduce the damage dealt to the target by 1d10 + PB.',
        },
      },
    ],
  },
  {
    id: 'feat-fs-protection',
    name: 'Fighting Style: Protection',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'When a creature you can see attacks a target other than you that is within 5 feet of you, you can take a Reaction to interpose your Shield if you\'re holding one, imposing Disadvantage on the triggering attack roll and all other attack rolls against the target until the start of your next turn while you remain within 5 feet.',
    grants: [
      {
        id: 'g-fs-protection-act',
        kind: 'inline-action',
        action: {
          name: 'Protection (Interpose Shield for Ally)',
          actionTime: 'reaction',
          range: '5 ft',
          description:
            'While holding a Shield, when a creature you can see attacks an ally within 5 ft of you, impose Disadvantage on that attack and all other attacks against that ally until the start of your next turn while within 5 ft.',
        },
      },
    ],
  },
  {
    id: 'feat-fs-thrown-weapon-fighting',
    name: 'Fighting Style: Thrown Weapon Fighting',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'When you hit with a ranged attack roll using a weapon that has the Thrown property, you gain a +2 bonus to the damage roll.',
  },
  {
    id: 'feat-fs-two-weapon-fighting',
    name: 'Fighting Style: Two-Weapon Fighting',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'When you make an extra attack as a result of using a weapon that has the Light property, you can add your ability modifier to the damage of that attack if you aren\'t already adding it to the damage.',
  },
  {
    id: 'feat-fs-unarmed-fighting',
    name: 'Fighting Style: Unarmed Fighting',
    source: 'feat',
    sourceLabel: 'Fighting Style Feat',
    reset: 'none',
    description: 'When you hit with your Unarmed Strike and deal damage, you can deal Bludgeoning damage equal to 1d6 plus your Strength modifier (1d8 if not holding any weapons or a Shield). At the start of each of your turns, you can deal 1d4 Bludgeoning damage to one creature Grappled by you.',
  },

  // =========================================================================
  // EPIC BOON FEATS (Level 19+ — All include +1 Ability Score Increase up to 30)
  // =========================================================================
  {
    id: 'feat-boon-combat-prowess',
    name: 'Boon of Combat Prowess',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *Peerless Aim:* When you miss with an attack roll, you can hit instead. Once you use this benefit, you can\'t use it again until the start of your next turn.',
    grants: [
      { id: 'g-bcp-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
      {
        id: 'g-bcp-aim',
        kind: 'inline-action',
        action: {
          name: 'Peerless Aim (Turn Miss into Hit, 1/Turn)',
          actionTime: 'action',
          description:
            'When you miss with an attack roll, you can hit instead (once per turn).',
        },
      },
    ],
  },
  {
    id: 'feat-boon-dimensional-travel',
    name: 'Boon of Dimensional Travel',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *Blink Steps:* Immediately after you take the Attack action or the Magic action, you can teleport up to 30 feet to an unoccupied space you can see.',
    grants: [
      { id: 'g-bdt-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
      {
        id: 'g-bdt-blink',
        kind: 'inline-action',
        action: {
          name: 'Blink Steps (Teleport 30 ft after Attack/Magic)',
          actionTime: 'action',
          range: '30 ft',
          description:
            'Immediately after taking the Attack action or the Magic action, teleport up to 30 feet to an unoccupied space you can see.',
        },
      },
    ],
  },
  {
    id: 'feat-boon-energy-resistance',
    name: 'Boon of Energy Resistance',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    optionPrompt: 'Choose 2 Energy Resistances (changeable on Long Rest)',
    optionChoicesCount: 2,
    options: BOON_ENERGY_RESISTANCE_OPTIONS,
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *Energy Resistances:* Gain Resistance to two of the following damage types of your choice (changeable on a Long Rest): Acid, Cold, Fire, Lightning, Necrotic, Poison, Psychic, Radiant, or Thunder.\n• *Energy Redirection:* When you take damage of one of the chosen types, take a Reaction to direct damage of the same type toward another creature within 60 feet (DEX save vs DC 8 + CON + PB or take 2d12 + CON damage).',
    grants: [
      { id: 'g-ber-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
      {
        id: 'g-ber-redirect',
        kind: 'inline-action',
        action: {
          name: 'Energy Redirection',
          actionTime: 'reaction',
          range: '60 ft',
          damageDice: '2d12+CON',
          saveAbility: 'dex',
          description:
            'When you take damage of one of your chosen resisted types, direct damage of the same type toward a creature within 60 ft (DEX save vs DC 8 + CON + PB or take 2d12 + CON mod damage).',
        },
      },
    ],
  },
  {
    id: 'feat-boon-fate',
    name: 'Boon of Fate',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    usesFormula: '1',
    reset: 'short',
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *Improve Fate:* When you or another creature within 60 feet of you succeeds on or fails a D20 Test, you can roll 2d4 and apply the total rolled as a bonus or penalty to the d20 roll. Regain use when you roll Initiative or finish a Short or Long Rest.',
    grants: [
      { id: 'g-bfate-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
      {
        id: 'g-bfate-improve',
        kind: 'inline-action',
        uses: { formula: '1', reset: 'short' },
        action: {
          name: 'Improve Fate (±2d4 to D20 Test)',
          actionTime: 'reaction',
          range: '60 ft',
          damageDice: '2d4',
          description:
            'When you or a creature within 60 ft succeeds on or fails a D20 Test, roll 2d4 and apply the total as a bonus or penalty to the d20 roll (1/Initiative or Short/Long Rest).',
        },
      },
    ],
  },
  {
    id: 'feat-boon-fortitude',
    name: 'Boon of Fortitude',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *Fortified Health:* Your Hit Point maximum increases by 40. In addition, whenever you regain Hit Points, you can regain additional Hit Points equal to your Constitution modifier (once per turn).',
    grants: [
      { id: 'g-bfort-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
      { id: 'g-bfort-hp', kind: 'bonus', target: { type: 'scalar', key: 'hpMax' }, value: 40 },
    ],
  },
  {
    id: 'feat-boon-irresistible-offense',
    name: 'Boon of Irresistible Offense',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Strength or Dexterity score by 1, to a maximum of 30.\n• *Overcome Defenses:* The Bludgeoning, Piercing, and Slashing damage you deal always ignores Resistance.\n• *Overwhelming Strike:* When you roll a 20 on the d20 for an attack roll, you can deal extra damage to the target equal to the ability score increased by this feat.',
    grants: [
      { id: 'g-bio-asi', kind: 'ability-choice', options: MARTIAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-boon-recovery',
    name: 'Boon of Recovery',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    usesFormula: '10',
    reset: 'long',
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *Last Stand:* When you would be reduced to 0 Hit Points, you can drop to 1 Hit Point instead and regain Hit Points equal to half your Hit Point maximum (once per Long Rest).\n• *Recover Vitality:* You have a pool of ten d10s. As a Bonus Action, expend dice from the pool, roll them, and regain Hit Points equal to the total. Regain all dice on a Long Rest.',
    grants: [
      { id: 'g-brec-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
      {
        id: 'g-brec-last-stand',
        kind: 'inline-action',
        uses: { formula: '1', reset: 'long' },
        action: {
          name: 'Last Stand (Drop to 1 HP + Heal Half Max HP)',
          actionTime: 'reaction',
          description:
            'When you would be reduced to 0 Hit Points, drop to 1 Hit Point instead and regain Hit Points equal to half your Hit Point maximum (1/Long Rest).',
        },
      },
      {
        id: 'g-brec-vitality',
        kind: 'inline-action',
        uses: { formula: '10', reset: 'long' },
        action: {
          name: 'Recover Vitality (Spend d10s from 10d10 Pool)',
          actionTime: 'bonus',
          damageDice: '1d10',
          description:
            'As a Bonus Action, expend any number of d10s from your 10d10 pool, roll them, and regain Hit Points equal to the total.',
        },
      },
    ],
  },
  {
    id: 'feat-boon-skill',
    name: 'Boon of Skill',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    proficiencyGrants: { allSkills: true },
    optionPrompt: 'Choose 1 Skill for Expertise',
    optionChoicesCount: 1,
    options: ALL_SKILLS_META.map((sk) => ({
      id: `bskill-exp-${sk.id}`,
      name: `Expertise: ${sk.name}`,
      description: `Gain Expertise in ${sk.name}.`,
      skillExpertises: [sk.id],
    })),
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *All-Around Adept:* You gain proficiency in all skills.\n• *Expertise:* Choose one skill in which you lack Expertise. You gain Expertise in that skill.',
    grants: [
      { id: 'g-bskill-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-boon-speed',
    name: 'Boon of Speed',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *Escape Artist:* As a Bonus Action, you can take the Disengage action, which also ends the Grappled condition on you.\n• *Quickness:* Your Speed increases by 30 feet.',
    grants: [
      { id: 'g-bspd-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
      { id: 'g-bspd-speed', kind: 'bonus', target: { type: 'scalar', key: 'speed' }, value: 30 },
      {
        id: 'g-bspd-escape',
        kind: 'inline-action',
        action: {
          name: 'Escape Artist (Disengage & End Grappled)',
          actionTime: 'bonus',
          description:
            'Take the Disengage action as a Bonus Action, which also ends the Grappled condition on you.',
        },
      },
    ],
  },
  {
    id: 'feat-boon-spell-recall',
    name: 'Boon of Spell Recall',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 30.\n• *Free Casting:* Whenever you cast a spell with a level 1–4 spell slot, roll 1d4. If the number you roll is the same as the slot\'s level, the slot isn\'t expended.',
    grants: [
      { id: 'g-bsr-asi', kind: 'ability-choice', options: MENTAL_ABILITIES, value: 1 },
    ],
  },
  {
    id: 'feat-boon-night-spirit',
    name: 'Boon of the Night Spirit',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *Merge with Shadows:* While within Dim Light or Darkness, you can give yourself the Invisible condition as a Bonus Action (ends immediately after you take an action, Bonus Action, or Reaction).\n• *Shadowy Form:* While within Dim Light or Darkness, you have Resistance to all damage except Psychic and Radiant.',
    grants: [
      { id: 'g-bns-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
      {
        id: 'g-bns-merge',
        kind: 'inline-action',
        action: {
          name: 'Merge with Shadows (Invisible in Dim/Dark)',
          actionTime: 'bonus',
          description:
            'While within Dim Light or Darkness, give yourself the Invisible condition as a Bonus Action (ends immediately after you take an action, Bonus Action, or Reaction).',
        },
      },
    ],
  },
  {
    id: 'feat-boon-truesight',
    name: 'Boon of Truesight',
    source: 'feat',
    sourceLabel: 'Epic Boon Feat (L19+)',
    reset: 'none',
    description:
      '• *Ability Score Increase:* Increase one ability score of your choice by 1, to a maximum of 30.\n• *Truesight:* You have Truesight with a range of 60 feet.',
    grants: [
      { id: 'g-bts-asi', kind: 'ability-choice', options: ALL_ABILITIES, value: 1 },
    ],
  },
];
