import type { ClassEntry, CharacterFeature, FeatureOption } from './types';
import { SEED_FEATS_2024 } from './featsSeed';

const EPIC_BOON_OPTIONS: FeatureOption[] = SEED_FEATS_2024.filter((f) =>
  f.id.startsWith('feat-boon-'),
).map((f) => ({
  id: `eb-${f.id.replace('feat-boon-', '')}`,
  name: f.name,
  description: f.description,
  grants: f.grants,
}));

interface FeatureOptionsSpec {
  optionPrompt: string;
  optionChoicesCount?: number;
  optionChoicesByLevel?: { level: number; count: number }[];
  /** If true, clear the feature's default generic `grants` because the grants live on the selected option(s). */
  replaceBaseGrants?: boolean;
  options: FeatureOption[];
}

const CLASS_WEAPON_MASTERY_OPTIONS: FeatureOption[] = [
  { id: 'wm-cleave', name: 'Cleave (Greataxe, Halberd)', description: 'On hit with a melee attack, make an extra melee attack against a second creature within 5 ft (no ability mod to damage unless negative; 1/turn).', weaponMasteryId: 'cleave' },
  { id: 'wm-graze', name: 'Graze (Glaive, Greatsword)', description: 'When your attack roll misses a creature, deal damage equal to the ability modifier used to make the attack.', weaponMasteryId: 'graze' },
  { id: 'wm-nick', name: 'Nick (Dagger, Light Hammer, Scimitar, Sickle)', description: 'Make the extra attack of the Light property as part of the Attack action instead of a Bonus Action (1/turn).', weaponMasteryId: 'nick' },
  { id: 'wm-push', name: 'Push (Greatclub, Heavy Crossbow, Pike, Warhammer)', description: 'On hit, push a Large or smaller creature up to 10 feet straight away from you.', weaponMasteryId: 'push' },
  { id: 'wm-sap', name: 'Sap (Flail, Longsword, Mace, Morningstar, Spear, War Pick)', description: 'On hit, the target has Disadvantage on its next attack roll before the start of your next turn.', weaponMasteryId: 'sap' },
  { id: 'wm-slow', name: 'Slow (Club, Javelin, Light Crossbow, Longbow, Musket, Sling, Whip)', description: "On hit and damage, reduce the target's Speed by 10 feet until the start of your next turn.", weaponMasteryId: 'slow' },
  { id: 'wm-topple', name: 'Topple (Battleaxe, Lance, Maul, Quarterstaff, Trident)', description: 'On hit, force the target to make a CON save (DC 8 + mod + PB) or fall Prone.', weaponMasteryId: 'topple' },
  { id: 'wm-vex', name: 'Vex (Blowgun, Dart, Handaxe, Hand Crossbow, Pistol, Rapier, Shortbow, Shortsword)', description: 'On hit and damage, gain Advantage on your next attack roll against that creature before the end of your next turn.', weaponMasteryId: 'vex' },
];

const FIGHTING_STYLE_OPTIONS: FeatureOption[] = [
  {
    id: 'fs-archery',
    name: 'Archery',
    description: 'You gain a +2 bonus to attack rolls you make with Ranged weapons.',
  },
  {
    id: 'fs-blind-fighting',
    name: 'Blind Fighting',
    description: 'You have Blindsight with a range of 10 feet.',
  },
  {
    id: 'fs-defense',
    name: 'Defense (+1 AC)',
    description: 'While you are wearing Light, Medium, or Heavy armor, you gain a +1 bonus to Armor Class.',
    grants: [
      { id: 'g-fs-def-ac', kind: 'bonus', target: { type: 'scalar', key: 'ac' }, value: 1 },
    ],
  },
  {
    id: 'fs-dueling',
    name: 'Dueling',
    description:
      'When you are wielding a Melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.',
  },
  {
    id: 'fs-great-weapon',
    name: 'Great Weapon Fighting',
    description:
      'When you roll damage for an attack you make with a Melee weapon that you are holding with two hands (Heavy or Versatile), you can treat any 1 or 2 on a damage die as a 3.',
  },
  {
    id: 'fs-interception',
    name: 'Interception',
    description:
      'When a creature you can see hits another creature within 5 feet of you with an attack roll, you can take a Reaction to reduce the damage dealt to the target by 1d10 + your Proficiency Bonus (requires a Shield or a Simple/Martial weapon).',
    grants: [
      {
        id: 'g-fs-interception',
        kind: 'inline-action',
        action: {
          name: 'Interception (Reduce Damage)',
          actionTime: 'reaction',
          range: '5 ft',
          damageDice: '1d10',
          damageType: 'damage reduced (+PB)',
          description: 'When a visible creature hits an ally within 5 ft, reduce the damage by 1d10 + PB (requires Shield or weapon).',
        },
      },
    ],
  },
  {
    id: 'fs-protection',
    name: 'Protection',
    description:
      'When a creature you can see attacks a target other than you that is within 5 feet of you, you can take a Reaction to interpose your Shield and impose Disadvantage on attack rolls against that target until the start of your next turn.',
    grants: [
      {
        id: 'g-fs-protection',
        kind: 'inline-action',
        action: {
          name: 'Protection (Impose Disadvantage)',
          actionTime: 'reaction',
          range: '5 ft',
          description: 'Interpose your Shield to impose Disadvantage on attack rolls against an ally within 5 ft until the start of your next turn.',
        },
      },
    ],
  },
  {
    id: 'fs-thrown',
    name: 'Thrown Weapon Fighting',
    description:
      'Whenever you hit with a ranged attack roll using a weapon that has the Thrown property, you gain a +2 bonus to the damage roll.',
  },
  {
    id: 'fs-two-weapon',
    name: 'Two-Weapon Fighting',
    description:
      'When you make an extra attack as a result of using a weapon that has the Light property, you can add your ability modifier to the damage of that attack.',
  },
  {
    id: 'fs-unarmed',
    name: 'Unarmed Fighting',
    description:
      'Your Unarmed Strikes can deal Bludgeoning damage equal to 1d6 + STR modifier (or 1d8 if not holding any weapons or a Shield). At the start of each of your turns, you can deal 1d4 Bludgeoning damage to one creature Grappled by you.',
  },
];

export const FEATURE_OPTIONS_BY_ID: Record<string, FeatureOptionsSpec> = {
  // =========================================================================
  // 1. BARBARIAN & SUBCLASSES
  // =========================================================================
  'barb-primal-knowledge': {
    optionPrompt: 'Choose Bonus Barbarian Skill Proficiency',
    optionChoicesCount: 1,
    options: [
      { id: 'pk-animal-handling', name: 'Animal Handling', description: 'Gain proficiency in Animal Handling.', skillProficiencies: ['animal-handling'] },
      { id: 'pk-athletics', name: 'Athletics', description: 'Gain proficiency in Athletics.', skillProficiencies: ['athletics'] },
      { id: 'pk-intimidation', name: 'Intimidation', description: 'Gain proficiency in Intimidation.', skillProficiencies: ['intimidation'] },
      { id: 'pk-nature', name: 'Nature', description: 'Gain proficiency in Nature.', skillProficiencies: ['nature'] },
      { id: 'pk-perception', name: 'Perception', description: 'Gain proficiency in Perception.', skillProficiencies: ['perception'] },
      { id: 'pk-survival', name: 'Survival', description: 'Gain proficiency in Survival.', skillProficiencies: ['survival'] },
    ],
  },
  'barb-brutal-strike': {
    optionPrompt: 'Active Brutal Strike Effect (Choose on Hit)',
    optionChoicesByLevel: [
      { level: 9, count: 1 },
      { level: 17, count: 2 },
    ],
    options: [
      {
        id: 'bs-forceful',
        name: 'Forceful Blow',
        description:
          'The target is pushed 15 feet straight away from you. You can then move up to half your Speed straight toward the target without provoking Opportunity Attacks.',
      },
      {
        id: 'bs-hamstring',
        name: 'Hamstring Blow',
        description:
          'The target\'s Speed is reduced by 15 feet until the start of your next turn. A target can be affected by only one Hamstring Blow at a time.',
      },
      {
        id: 'bs-staggering',
        name: 'Staggering Blow (L13+)',
        level: 13,
        description:
          'The target has Disadvantage on the next saving throw it makes, and it can\'t make Opportunity Attacks until the start of your next turn.',
      },
      {
        id: 'bs-sundering',
        name: 'Sundering Blow (L13+)',
        level: 13,
        description:
          'Before the start of your next turn, the next attack roll made by another creature against the target gains a +5 bonus to the roll.',
      },
    ],
  },
  // Path of the Wild Heart
  'barb-wh-rage-wilds': {
    optionPrompt: 'Choose Wild Heart Rage Aspect (Chosen when activating Rage)',
    optionChoicesCount: 1,
    options: [
      {
        id: 'wh-rage-bear',
        name: 'Bear',
        description:
          'While your Rage is active, you have Resistance to every damage type except Force, Necrotic, Psychic, and Radiant.',
      },
      {
        id: 'wh-rage-eagle',
        name: 'Eagle',
        description:
          'When you activate your Rage, you can take the Disengage and Dash actions as part of that Bonus Action. While your Rage is active, you can take a Bonus Action to take both of those actions.',
        grants: [
          {
            id: 'g-wh-eagle-dash',
            kind: 'inline-action',
            action: {
              name: 'Eagle Rage: Disengage & Dash (While Raging)',
              actionTime: 'bonus',
              range: 'Self',
              description: 'While Raging, take both the Disengage and Dash actions as a Bonus Action.',
            },
          },
        ],
      },
      {
        id: 'wh-rage-wolf',
        name: 'Wolf',
        description:
          'While your Rage is active, your allies have Advantage on attack rolls against any enemy of yours within 5 feet of you.',
      },
    ],
  },
  'barb-wh-aspect': {
    optionPrompt: 'Choose Aspect of the Wilds (Changeable on Long Rest)',
    optionChoicesCount: 1,
    options: [
      {
        id: 'wh-aspect-owl',
        name: 'Owl',
        description:
          'You have Darkvision with a range of 60 feet. If you already have Darkvision, its range increases by 60 feet.',
      },
      {
        id: 'wh-aspect-panther',
        name: 'Panther',
        description: 'You have a Climb Speed equal to your Speed.',
      },
      {
        id: 'wh-aspect-salmon',
        name: 'Salmon',
        description: 'You have a Swim Speed equal to your Speed.',
      },
    ],
  },
  'barb-wh-power-wilds': {
    optionPrompt: 'Choose Power of the Wilds Aspect (Chosen when activating Rage)',
    optionChoicesCount: 1,
    options: [
      {
        id: 'wh-power-falcon',
        name: 'Falcon',
        description:
          'While your Rage is active, you have a Fly Speed equal to your Speed if you aren\'t wearing any armor.',
      },
      {
        id: 'wh-power-lion',
        name: 'Lion',
        description:
          'While your Rage is active, any of your enemies within 5 feet of you have Disadvantage on attack rolls against targets other than you or another Barbarian who has this option active.',
      },
      {
        id: 'wh-power-ram',
        name: 'Ram',
        description:
          'While your Rage is active, you can cause a Large or smaller creature you hit with a melee attack to have the Prone condition.',
      },
    ],
  },
  // Path of the World Tree
  'barb-wt-battering-roots': {
    optionPrompt: 'Choose Bonus Weapon Mastery Property',
    optionChoicesCount: 1,
    options: [
      {
        id: 'wt-push',
        name: 'Push',
        description:
          'Drive the target up to 10 feet straight away from you if it is Large or smaller.',
      },
      {
        id: 'wt-topple',
        name: 'Topple',
        description:
          'Force the target to make a Constitution saving throw (DC 8 + STR + PB) or have the Prone condition.',
      },
    ],
  },
  // Path of the Zealot
  'barb-zea-divine-fury': {
    optionPrompt: 'Choose Divine Fury Damage Type',
    optionChoicesCount: 1,
    options: [
      {
        id: 'zea-radiant',
        name: 'Radiant Fury',
        description:
          'Your Divine Fury deals extra Radiant damage equal to 1d6 + half your Barbarian level on your first hit each turn while raging.',
      },
      {
        id: 'zea-necrotic',
        name: 'Necrotic Fury',
        description:
          'Your Divine Fury deals extra Necrotic damage equal to 1d6 + half your Barbarian level on your first hit each turn while raging.',
      },
    ],
  },

  // =========================================================================
  // 2. CLERIC & SUBCLASSES
  // =========================================================================
  'cleric-divine-order': {
    optionPrompt: 'Choose Divine Order',
    optionChoicesCount: 1,
    options: [
      {
        id: 'do-protector',
        name: 'Protector',
        description:
          'Trained for battle, you gain proficiency with Martial weapons and training with Heavy armor.',
        armorProficiencies: ['Heavy Armor'],
        weaponProficiencies: ['Martial Weapons'],
      },
      {
        id: 'do-thaumaturge',
        name: 'Thaumaturge',
        description:
          'You know one extra cantrip from the Cleric spell list. In addition, your mystical connection to the divine gives you a bonus to your Intelligence (Arcana or Religion) checks equal to your Wisdom modifier (minimum of +1).',
        grants: [
          {
            id: 'g-cleric-thaumaturge-cantrip',
            kind: 'spell-choice',
            constraints: { classes: ['Cleric'], minLevel: 0, maxLevel: 0 },
            alwaysPrepared: true,
          },
        ],
      },
    ],
  },
  'cleric-blessed-strikes': {
    optionPrompt: 'Choose Blessed Strikes Option',
    optionChoicesCount: 1,
    options: [
      {
        id: 'bs-divine-strike',
        name: 'Divine Strike',
        description:
          'Once on each of your turns when you hit a creature with an attack roll using a weapon, you can cause the target to take an extra 1d8 Necrotic or Radiant damage (your choice). At level 14 (Improved Blessed Strikes), the extra damage increases to 2d8.',
      },
      {
        id: 'bs-potent-spellcasting',
        name: 'Potent Spellcasting',
        description:
          'Add your Wisdom modifier to the damage you deal with any Cleric cantrip. At level 14 (Improved Blessed Strikes), when you cast a Cleric cantrip and deal damage to a creature with it, you can give vitality to yourself or another creature within 60 feet, granting Temporary Hit Points equal to twice your Wisdom modifier.',
      },
    ],
  },

  // =========================================================================
  // 3. DRUID & SUBCLASSES
  // =========================================================================
  'druid-primal-order': {
    optionPrompt: 'Choose Primal Order',
    optionChoicesCount: 1,
    options: [
      {
        id: 'po-magician',
        name: 'Magician',
        description:
          'You know one extra cantrip from the Druid spell list. In addition, your mystical connection to nature gives you a bonus to your Intelligence (Arcana or Nature) checks equal to your Wisdom modifier (minimum of +1).',
        grants: [
          {
            id: 'g-druid-magician-cantrip',
            kind: 'spell-choice',
            constraints: { classes: ['Druid'], minLevel: 0, maxLevel: 0 },
            alwaysPrepared: true,
          },
        ],
      },
      {
        id: 'po-warden',
        name: 'Warden',
        description:
          'Trained for battle, you gain proficiency with Martial weapons and training with Medium armor.',
        armorProficiencies: ['Medium Armor'],
        weaponProficiencies: ['Martial Weapons'],
      },
    ],
  },
  'druid-elemental-fury': {
    optionPrompt: 'Choose Elemental Fury Option',
    optionChoicesCount: 1,
    options: [
      {
        id: 'ef-potent-spellcasting',
        name: 'Potent Spellcasting',
        description:
          'Add your Wisdom modifier to the damage you deal with any Druid cantrip. At level 15 (Improved Elemental Fury), the range of your Druid cantrips with a range of 10+ feet increases by 300 feet.',
      },
      {
        id: 'ef-primal-strike',
        name: 'Primal Strike',
        description:
          'Once on each of your turns when you hit a creature with an attack roll using a weapon or a Beast form\'s attack in Wild Shape, you can cause the target to take an extra 1d8 Cold, Fire, Lightning, or Thunder damage (choose when you hit). At level 15 (Improved Elemental Fury), this extra damage increases to 2d8.',
      },
    ],
  },
  // Circle of the Land
  'druid-land-spells': {
    optionPrompt: 'Choose Land Type (Changeable on a Long Rest)',
    optionChoicesCount: 1,
    replaceBaseGrants: true,
    options: [
      {
        id: 'land-arid',
        name: 'Arid Land',
        description:
          '• **Level 3:** *Blur, Burning Hands, Fire Bolt*\n• **Level 5:** *Fireball*\n• **Level 7:** *Blight*\n• **Level 9:** *Wall of Stone*',
        grants: [
          { id: 'g-land-arid-fb0', kind: 'spell', librarySpellId: 'fire-bolt', alwaysPrepared: true, level: 3 },
          { id: 'g-land-arid-bh', kind: 'spell', librarySpellId: 'burning-hands', alwaysPrepared: true, level: 3 },
          { id: 'g-land-arid-blr', kind: 'spell', librarySpellId: 'blur', alwaysPrepared: true, level: 3 },
          { id: 'g-land-arid-fbl', kind: 'spell', librarySpellId: 'fireball', alwaysPrepared: true, level: 5 },
          { id: 'g-land-arid-blt', kind: 'spell', librarySpellId: 'blight', alwaysPrepared: true, level: 7 },
          { id: 'g-land-arid-wos', kind: 'spell', librarySpellId: 'wall-of-stone', alwaysPrepared: true, level: 9 },
        ],
      },
      {
        id: 'land-polar',
        name: 'Polar Land',
        description:
          '• **Level 3:** *Fog Cloud, Hold Person, Ray of Frost*\n• **Level 5:** *Sleet Storm*\n• **Level 7:** *Ice Storm*\n• **Level 9:** *Cone of Cold*',
        grants: [
          { id: 'g-land-polar-rof', kind: 'spell', librarySpellId: 'ray-of-frost', alwaysPrepared: true, level: 3 },
          { id: 'g-land-polar-fc', kind: 'spell', librarySpellId: 'fog-cloud', alwaysPrepared: true, level: 3 },
          { id: 'g-land-polar-hp', kind: 'spell', librarySpellId: 'hold-person', alwaysPrepared: true, level: 3 },
          { id: 'g-land-polar-ss', kind: 'spell', librarySpellId: 'sleet-storm', alwaysPrepared: true, level: 5 },
          { id: 'g-land-polar-is', kind: 'spell', librarySpellId: 'ice-storm', alwaysPrepared: true, level: 7 },
          { id: 'g-land-polar-coc', kind: 'spell', librarySpellId: 'cone-of-cold', alwaysPrepared: true, level: 9 },
        ],
      },
      {
        id: 'land-temperate',
        name: 'Temperate Land',
        description:
          '• **Level 3:** *Misty Step, Shocking Grasp, Sleep*\n• **Level 5:** *Lightning Bolt*\n• **Level 7:** *Freedom of Movement*\n• **Level 9:** *Tree Stride*',
        grants: [
          { id: 'g-land-temp-sg', kind: 'spell', librarySpellId: 'shocking-grasp', alwaysPrepared: true, level: 3 },
          { id: 'g-land-temp-slp', kind: 'spell', librarySpellId: 'sleep', alwaysPrepared: true, level: 3 },
          { id: 'g-land-temp-ms', kind: 'spell', librarySpellId: 'misty-step', alwaysPrepared: true, level: 3 },
          { id: 'g-land-temp-lb', kind: 'spell', librarySpellId: 'lightning-bolt', alwaysPrepared: true, level: 5 },
          { id: 'g-land-temp-fom', kind: 'spell', librarySpellId: 'freedom-of-movement', alwaysPrepared: true, level: 7 },
          { id: 'g-land-temp-ts', kind: 'spell', librarySpellId: 'tree-stride', alwaysPrepared: true, level: 9 },
        ],
      },
      {
        id: 'land-tropical',
        name: 'Tropical Land',
        description:
          '• **Level 3:** *Acid Splash, Ray of Sickness, Web*\n• **Level 5:** *Stinking Cloud*\n• **Level 7:** *Polymorph*\n• **Level 9:** *Insect Plague*',
        grants: [
          { id: 'g-land-trop-as', kind: 'spell', librarySpellId: 'acid-splash', alwaysPrepared: true, level: 3 },
          { id: 'g-land-trop-ros', kind: 'spell', librarySpellId: 'ray-of-sickness', alwaysPrepared: true, level: 3 },
          { id: 'g-land-trop-web', kind: 'spell', librarySpellId: 'web', alwaysPrepared: true, level: 3 },
          { id: 'g-land-trop-sc', kind: 'spell', librarySpellId: 'stinking-cloud', alwaysPrepared: true, level: 5 },
          { id: 'g-land-trop-ply', kind: 'spell', librarySpellId: 'polymorph', alwaysPrepared: true, level: 7 },
          { id: 'g-land-trop-ip', kind: 'spell', librarySpellId: 'insect-plague', alwaysPrepared: true, level: 9 },
        ],
      },
    ],
  },
  'druid-land-natures-ward': {
    optionPrompt: 'Active Land Ward Resistance',
    optionChoicesCount: 1,
    options: [
      { id: 'ward-arid', name: 'Arid (Fire Resistance)', description: 'You have Resistance to Fire damage and Immunity to the Poisoned condition.' },
      { id: 'ward-polar', name: 'Polar (Cold Resistance)', description: 'You have Resistance to Cold damage and Immunity to the Poisoned condition.' },
      { id: 'ward-temperate', name: 'Temperate (Lightning Resistance)', description: 'You have Resistance to Lightning damage and Immunity to the Poisoned condition.' },
      { id: 'ward-tropical', name: 'Tropical (Poison Resistance)', description: 'You have Resistance to Poison damage and Immunity to the Poisoned condition.' },
    ],
  },
  // Circle of the Stars
  'druid-stars-form': {
    optionPrompt: 'Choose Active Starry Form Constellation',
    optionChoicesCount: 1,
    options: [
      {
        id: 'stars-archer',
        name: 'Archer',
        description:
          'A constellation of an archer appears on you. When you activate this form and as a Bonus Action on your subsequent turns while it lasts, you can make a ranged spell attack, hurling a luminous arrow that targets one creature within 60 feet. On a hit, the attack deals Radiant damage equal to 1d8 + your Wisdom modifier (2d8 + WIS at L10).',
      },
      {
        id: 'stars-chalice',
        name: 'Chalice',
        description:
          'A constellation of a life-giving goblet appears on you. Whenever you cast a spell using a spell slot that restores Hit Points to a creature, you or another creature within 30 feet of you can regain Hit Points equal to 1d8 + your Wisdom modifier (2d8 + WIS at L10).',
      },
      {
        id: 'stars-dragon',
        name: 'Dragon',
        description:
          'A constellation of a wise dragon appears on you. When you make an Intelligence or a Wisdom check or a Constitution saving throw to maintain Concentration, you can treat a roll of 9 or lower on the d20 as a 10. At level 10, you also gain a Fly Speed of 20 feet and can hover.',
      },
    ],
  },
  'druid-stars-omen': {
    optionPrompt: 'Active Cosmic Omen (Rolled on Long Rest)',
    optionChoicesCount: 1,
    options: [
      {
        id: 'omen-weal',
        name: 'Weal (Even)',
        description:
          'Whenever a creature you can see within 30 feet of you is about to make a D20 Test, you can take a Reaction to roll 1d6 and add the number rolled to the total.',
      },
      {
        id: 'omen-woe',
        name: 'Woe (Odd)',
        description:
          'Whenever a creature you can see within 30 feet of you is about to make a D20 Test, you can take a Reaction to roll 1d6 and subtract the number rolled from the total.',
      },
    ],
  },

  // =========================================================================
  // 4. FIGHTER & SUBCLASSES
  // =========================================================================
  'fighter-fighting-style': {
    optionPrompt: 'Choose Fighting Style',
    optionChoicesCount: 1,
    options: FIGHTING_STYLE_OPTIONS,
  },
  'fighter-champ-additional-style': {
    optionPrompt: 'Choose Additional Fighting Style',
    optionChoicesCount: 1,
    options: FIGHTING_STYLE_OPTIONS,
  },
  'fighter-bm-combat-superiority': {
    optionPrompt: 'Choose Battle Master Maneuvers',
    optionChoicesByLevel: [
      { level: 3, count: 3 },
      { level: 7, count: 5 },
      { level: 10, count: 7 },
      { level: 15, count: 9 },
    ],
    options: [
      { id: 'man-ambush', name: 'Ambush', description: 'When you make a Dexterity (Stealth) check or an Initiative roll, expend 1 Superiority Die and add the die to the roll.' },
      { id: 'man-bait-and-switch', name: 'Bait and Switch', description: 'Within 5 ft of a willing creature, expend 1 Superiority Die and spend 5 ft of movement to swap places; you or the ally gains AC bonus equal to the roll until the start of your next turn.' },
      {
        id: 'man-commanders-strike',
        name: "Commander's Strike",
        description: 'Forgo one of your attacks and use a Bonus Action + 1 Superiority Die to direct an ally to attack immediately as a Reaction, adding the Superiority Die to their damage.',
        grants: [{ id: 'g-man-cmd-strike', kind: 'inline-action', action: { name: "Commander's Strike (1 Superiority Die)", actionTime: 'bonus', range: 'Ally who can see/hear you', resourceCost: { resourceId: 'fighter-bm-combat-superiority', resourceName: 'Superiority Dice', amount: 1 }, description: 'Forgo 1 attack to let an ally attack immediately as a Reaction, adding your Superiority Die to damage.' } }],
      },
      { id: 'man-commanding-presence', name: 'Commanding Presence', description: 'When you make a Charisma (Intimidation, Performance, or Persuasion) check, expend 1 Superiority Die and add it to the roll.' },
      { id: 'man-disarming-attack', name: 'Disarming Attack', description: 'When you hit a creature, expend 1 Superiority Die to add it to the damage and force a STR save; on a fail, it drops one object it is holding.' },
      { id: 'man-distracting-strike', name: 'Distracting Strike', description: 'When you hit a creature, expend 1 Superiority Die to add it to damage; the next attack against the target by someone other than you has Advantage.' },
      {
        id: 'man-evasive-footwork',
        name: 'Evasive Footwork',
        description: 'As a Bonus Action, expend 1 Superiority Die and take the Disengage action, adding the roll to your AC until the start of your next turn.',
        grants: [{ id: 'g-man-evasive', kind: 'inline-action', action: { name: 'Evasive Footwork (1 Superiority Die)', actionTime: 'bonus', range: 'Self', resourceCost: { resourceId: 'fighter-bm-combat-superiority', resourceName: 'Superiority Dice', amount: 1 }, description: 'Take Disengage and add Superiority Die to AC until the start of your next turn.' } }],
      },
      {
        id: 'man-feinting-attack',
        name: 'Feinting Attack',
        description: 'As a Bonus Action, expend 1 Superiority Die to feint against a creature within 5 ft; you have Advantage on your next attack against it this turn and add the die to damage on a hit.',
        grants: [{ id: 'g-man-feinting', kind: 'inline-action', action: { name: 'Feinting Attack (1 Superiority Die)', actionTime: 'bonus', range: '5 ft', resourceCost: { resourceId: 'fighter-bm-combat-superiority', resourceName: 'Superiority Dice', amount: 1 }, description: 'Gain Advantage on your next attack against a target within 5 ft this turn and add Superiority Die to damage.' } }],
      },
      { id: 'man-goading-attack', name: 'Goading Attack', description: 'When you hit a creature, expend 1 Superiority Die to add it to damage and force a WIS save; on a fail, it has Disadvantage on attacks against targets other than you.' },
      {
        id: 'man-lunging-attack',
        name: 'Lunging Attack',
        description: 'As a Bonus Action, expend 1 Superiority Die and take the Dash action; if you move at least 5 ft straight before hitting with a melee attack, add the die to the damage.',
        grants: [{ id: 'g-man-lunging', kind: 'inline-action', action: { name: 'Lunging Attack (1 Superiority Die)', actionTime: 'bonus', range: 'Self', resourceCost: { resourceId: 'fighter-bm-combat-superiority', resourceName: 'Superiority Dice', amount: 1 }, description: 'Dash as a Bonus Action; if you move 5+ ft straight before hitting in melee, add Superiority Die to damage.' } }],
      },
      { id: 'man-maneuvering-attack', name: 'Maneuvering Attack', description: 'When you hit a creature, expend 1 Superiority Die to add it to damage and let one ally use its Reaction to move up to half its Speed without provoking Opportunity Attacks from the target.' },
      { id: 'man-menacing-attack', name: 'Menacing Attack', description: 'When you hit a creature, expend 1 Superiority Die to add it to damage and force a WIS save; on a fail, the target is Frightened of you until the end of your next turn.' },
      {
        id: 'man-parry',
        name: 'Parry',
        description: 'When another creature damages you with a melee attack, take a Reaction and expend 1 Superiority Die to reduce the damage by the roll + your STR or DEX modifier.',
        grants: [{ id: 'g-man-parry', kind: 'inline-action', action: { name: 'Parry (1 Superiority Die)', actionTime: 'reaction', range: 'Self', resourceCost: { resourceId: 'fighter-bm-combat-superiority', resourceName: 'Superiority Dice', amount: 1 }, description: 'Reduce melee attack damage taken by Superiority Die + STR or DEX mod.' } }],
      },
      { id: 'man-precision-attack', name: 'Precision Attack', description: 'When you miss with an attack roll, expend 1 Superiority Die and add it to the attack roll, potentially turning the miss into a hit.' },
      { id: 'man-pushing-attack', name: 'Pushing Attack', description: 'When you hit a creature, expend 1 Superiority Die to add it to damage and force a STR save (Large or smaller) or push it up to 15 feet away.' },
      {
        id: 'man-rally',
        name: 'Rally',
        description: 'As a Bonus Action, expend 1 Superiority Die to grant an ally within 30 feet Temporary Hit Points equal to the roll + half your Fighter level (round down).',
        grants: [{ id: 'g-man-rally', kind: 'inline-action', action: { name: 'Rally (1 Superiority Die)', actionTime: 'bonus', range: '30 ft', resourceCost: { resourceId: 'fighter-bm-combat-superiority', resourceName: 'Superiority Dice', amount: 1 }, description: 'Grant an ally within 30 ft Temp HP equal to Superiority Die + half Fighter level.' } }],
      },
      {
        id: 'man-riposte',
        name: 'Riposte',
        description: 'When a creature misses you with a melee attack, take a Reaction and expend 1 Superiority Die to make one melee attack against it, adding the die to damage on a hit.',
        grants: [{ id: 'g-man-riposte', kind: 'inline-action', action: { name: 'Riposte (1 Superiority Die)', actionTime: 'reaction', range: 'Melee', resourceCost: { resourceId: 'fighter-bm-combat-superiority', resourceName: 'Superiority Dice', amount: 1 }, description: 'When missed by a melee attack, make 1 melee attack as a Reaction and add Superiority Die to damage on hit.' } }],
      },
      { id: 'man-sweeping-attack', name: 'Sweeping Attack', description: 'When you hit a creature with a melee weapon attack, expend 1 Superiority Die to deal damage equal to the roll to another creature within 5 ft if the original attack roll would hit it.' },
      { id: 'man-tactical-assessment', name: 'Tactical Assessment', description: 'When you make an Intelligence (History or Investigation) or Wisdom (Insight) check, expend 1 Superiority Die and add it to the roll.' },
      { id: 'man-trip-attack', name: 'Trip Attack', description: 'When you hit a creature, expend 1 Superiority Die to add it to damage and force a STR save (Large or smaller) or knock it Prone.' },
    ],
  },
  'fighter-bm-student-of-war': {
    optionPrompt: "Choose Student of War Artisan's Tools Proficiency",
    optionChoicesCount: 1,
    options: [
      { id: 'sow-alchemist', name: "Alchemist's Supplies", description: "Gain proficiency with Alchemist's Supplies.", toolProficiencies: ["Alchemist's Supplies"] },
      { id: 'sow-brewer', name: "Brewer's Supplies", description: "Gain proficiency with Brewer's Supplies.", toolProficiencies: ["Brewer's Supplies"] },
      { id: 'sow-calligrapher', name: "Calligrapher's Supplies", description: "Gain proficiency with Calligrapher's Supplies.", toolProficiencies: ["Calligrapher's Supplies"] },
      { id: 'sow-carpenter', name: "Carpenter's Tools", description: "Gain proficiency with Carpenter's Tools.", toolProficiencies: ["Carpenter's Tools"] },
      { id: 'sow-cartographer', name: "Cartographer's Tools", description: "Gain proficiency with Cartographer's Tools.", toolProficiencies: ["Cartographer's Tools"] },
      { id: 'sow-cobbler', name: "Cobbler's Tools", description: "Gain proficiency with Cobbler's Tools.", toolProficiencies: ["Cobbler's Tools"] },
      { id: 'sow-cook', name: "Cook's Utensils", description: "Gain proficiency with Cook's Utensils.", toolProficiencies: ["Cook's Utensils"] },
      { id: 'sow-glassblower', name: "Glassblower's Tools", description: "Gain proficiency with Glassblower's Tools.", toolProficiencies: ["Glassblower's Tools"] },
      { id: 'sow-jeweler', name: "Jeweler's Tools", description: "Gain proficiency with Jeweler's Tools.", toolProficiencies: ["Jeweler's Tools"] },
      { id: 'sow-leatherworker', name: "Leatherworker's Tools", description: "Gain proficiency with Leatherworker's Tools.", toolProficiencies: ["Leatherworker's Tools"] },
      { id: 'sow-mason', name: "Mason's Tools", description: "Gain proficiency with Mason's Tools.", toolProficiencies: ["Mason's Tools"] },
      { id: 'sow-painter', name: "Painter's Supplies", description: "Gain proficiency with Painter's Supplies.", toolProficiencies: ["Painter's Supplies"] },
      { id: 'sow-potter', name: "Potter's Tools", description: "Gain proficiency with Potter's Tools.", toolProficiencies: ["Potter's Tools"] },
      { id: 'sow-smith', name: "Smith's Tools", description: "Gain proficiency with Smith's Tools.", toolProficiencies: ["Smith's Tools"] },
      { id: 'sow-tinker', name: "Tinker's Tools", description: "Gain proficiency with Tinker's Tools.", toolProficiencies: ["Tinker's Tools"] },
      { id: 'sow-weaver', name: "Weaver's Tools", description: "Gain proficiency with Weaver's Tools.", toolProficiencies: ["Weaver's Tools"] },
      { id: 'sow-woodcarver', name: "Woodcarver's Tools", description: "Gain proficiency with Woodcarver's Tools.", toolProficiencies: ["Woodcarver's Tools"] },
    ],
  },

  // =========================================================================
  // 5. MONK & SUBCLASSES
  // =========================================================================
  'monk-elem-attunement': {
    optionPrompt: 'Choose Active Elemental Strike Type',
    optionChoicesCount: 1,
    options: [
      { id: 'elem-acid', name: 'Acid', description: 'Your Elemental Strikes deal Acid damage with a 15-foot reach and can pull or push the target 10 feet on a failed STR save.' },
      { id: 'elem-cold', name: 'Cold', description: 'Your Elemental Strikes deal Cold damage with a 15-foot reach and can pull or push the target 10 feet on a failed STR save.' },
      { id: 'elem-fire', name: 'Fire', description: 'Your Elemental Strikes deal Fire damage with a 15-foot reach and can pull or push the target 10 feet on a failed STR save.' },
      { id: 'elem-lightning', name: 'Lightning', description: 'Your Elemental Strikes deal Lightning damage with a 15-foot reach and can pull or push the target 10 feet on a failed STR save.' },
      { id: 'elem-thunder', name: 'Thunder', description: 'Your Elemental Strikes deal Thunder damage with a 15-foot reach and can pull or push the target 10 feet on a failed STR save.' },
    ],
  },

  // =========================================================================
  // 6. PALADIN & SUBCLASSES
  // =========================================================================
  'paladin-fighting-style': {
    optionPrompt: 'Choose Paladin Fighting Style',
    optionChoicesCount: 1,
    options: [
      {
        id: 'fs-blessed-warrior',
        name: 'Blessed Warrior (2 Cleric Cantrips)',
        description:
          'You learn two Cleric cantrips of your choice. They count as Paladin spells for you, and Charisma is your spellcasting ability for them. Whenever you gain a Paladin level, you can replace one of these cantrips with another Cleric cantrip.',
        grants: [
          {
            id: 'g-paladin-bw-c1',
            kind: 'spell-choice',
            constraints: { classes: ['Cleric'], minLevel: 0, maxLevel: 0 },
            alwaysPrepared: true,
          },
          {
            id: 'g-paladin-bw-c2',
            kind: 'spell-choice',
            constraints: { classes: ['Cleric'], minLevel: 0, maxLevel: 0 },
            alwaysPrepared: true,
          },
        ],
      },
      ...FIGHTING_STYLE_OPTIONS,
    ],
  },

  // =========================================================================
  // 7. RANGER & SUBCLASSES
  // =========================================================================
  'ranger-fighting-style': {
    optionPrompt: 'Choose Ranger Fighting Style',
    optionChoicesCount: 1,
    options: [
      {
        id: 'fs-druidic-warrior',
        name: 'Druidic Warrior (2 Druid Cantrips)',
        description:
          'You learn two Druid cantrips of your choice. They count as Ranger spells for you, and Wisdom is your spellcasting ability for them. Whenever you gain a Ranger level, you can replace one of these cantrips with another Druid cantrip.',
        grants: [
          {
            id: 'g-ranger-dw-c1',
            kind: 'spell-choice',
            constraints: { classes: ['Druid'], minLevel: 0, maxLevel: 0 },
            alwaysPrepared: true,
          },
          {
            id: 'g-ranger-dw-c2',
            kind: 'spell-choice',
            constraints: { classes: ['Druid'], minLevel: 0, maxLevel: 0 },
            alwaysPrepared: true,
          },
        ],
      },
      ...FIGHTING_STYLE_OPTIONS,
    ],
  },
  // Beast Master
  'ranger-bm-primal-companion': {
    optionPrompt: 'Choose Primal Companion Form (Changeable on a Long Rest)',
    optionChoicesCount: 1,
    options: [
      {
        id: 'bm-beast-land',
        name: 'Beast of the Land',
        description:
          '• **Size & Speed:** Medium, Speed 40 ft, Climb 40 ft\n• **HP:** 5 + 5 × Ranger level · **AC:** 13 + WIS mod\n• **Maul:** Melee Spell Attack, reach 5 ft, 1d8 + 2 + WIS mod Slashing/Bludgeoning/Piercing damage. **Charge:** If the beast moved at least 20 ft straight toward a Large or smaller target before hitting, the target takes an extra 1d6 damage and has the Prone condition.',
      },
      {
        id: 'bm-beast-sea',
        name: 'Beast of the Sea',
        description:
          '• **Size & Speed:** Medium, Speed 5 ft, Swim 60 ft (Amphibious)\n• **HP:** 5 + 5 × Ranger level · **AC:** 13 + WIS mod\n• **Binding Strike:** Melee Spell Attack, reach 5 ft, 1d6 + 2 + WIS mod Piercing or Bludgeoning damage, and the target has the Grappled condition (escape DC = your spell save DC).',
      },
      {
        id: 'bm-beast-sky',
        name: 'Beast of the Sky',
        description:
          '• **Size & Speed:** Small, Speed 10 ft, Fly 60 ft (Flyby — doesn\'t provoke Opportunity Attacks when flying out of reach)\n• **HP:** 4 + 4 × Ranger level · **AC:** 13 + WIS mod\n• **Shred:** Melee Spell Attack, reach 5 ft, 1d4 + 3 + WIS mod Slashing damage.',
      },
    ],
  },
  // Fey Wanderer
  'ranger-fw-otherworldly-glamour': {
    optionPrompt: 'Choose Bonus Fey Wanderer Skill Proficiency',
    optionChoicesCount: 1,
    options: [
      { id: 'fw-deception', name: 'Deception', description: 'Gain proficiency in Deception (plus add WIS modifier to all Charisma checks).', skillProficiencies: ['deception'] },
      { id: 'fw-performance', name: 'Performance', description: 'Gain proficiency in Performance (plus add WIS modifier to all Charisma checks).', skillProficiencies: ['performance'] },
      { id: 'fw-persuasion', name: 'Persuasion', description: 'Gain proficiency in Persuasion (plus add WIS modifier to all Charisma checks).', skillProficiencies: ['persuasion'] },
    ],
  },
  // Hunter
  'ranger-hunter-prey': {
    optionPrompt: 'Choose Hunter\'s Prey Option (Changeable on a Short or Long Rest)',
    optionChoicesCount: 1,
    options: [
      {
        id: 'hp-colossus-slayer',
        name: 'Colossus Slayer',
        description:
          'Your tenacity can wear down the most potent foes. When you hit a creature with a weapon, the weapon deals an extra 1d8 damage to the target if it\'s missing any of its Hit Points. You can deal this extra damage only once per turn.',
      },
      {
        id: 'hp-horde-breaker',
        name: 'Horde Breaker',
        description:
          'Once on each of your turns when you make an attack with a weapon, you can make another attack with the same weapon against a different creature that is within 5 feet of the original target, that is within the weapon\'s range, and that you haven\'t attacked this turn.',
      },
    ],
  },
  'ranger-hunter-defensive-tactics': {
    optionPrompt: 'Choose Defensive Tactics Option (Changeable on a Short or Long Rest)',
    optionChoicesCount: 1,
    options: [
      {
        id: 'dt-escape-horde',
        name: 'Escape the Horde',
        description: 'Opportunity Attacks made against you have Disadvantage.',
      },
      {
        id: 'dt-multiattack-defense',
        name: 'Multiattack Defense',
        description:
          'When a creature hits you with an attack roll, that creature has Disadvantage on all other attack rolls against you this turn.',
      },
    ],
  },

  // =========================================================================
  // 8. SORCERER & SUBCLASSES
  // =========================================================================
  'sorcerer-metamagic': {
    optionPrompt: 'Choose Metamagic Options',
    optionChoicesByLevel: [
      { level: 2, count: 2 },
      { level: 10, count: 4 },
      { level: 17, count: 6 },
    ],
    options: [
      { id: 'mm-careful', name: 'Careful Spell (1 SP)', description: 'When you cast a spell that forces other creatures to make a saving throw, spend 1 Sorcery Point to protect up to CHA modifier creatures (minimum 1); they automatically succeed on their save and take no damage if they would normally take half.' },
      { id: 'mm-distant', name: 'Distant Spell (1 SP)', description: 'When you cast a spell that has a range of at least 5 feet, spend 1 Sorcery Point to double the spell\'s range (or make a Touch spell have a range of 30 feet).' },
      { id: 'mm-empowered', name: 'Empowered Spell (1 SP)', description: 'When you roll damage for a spell, spend 1 Sorcery Point to reroll up to CHA modifier damage dice (minimum 1); you must use the new rolls. Can be used even if you already used another Metamagic option.' },
      { id: 'mm-extended', name: 'Extended Spell (1 SP)', description: 'When you cast a spell that has a duration of 1 minute or longer, spend 1 Sorcery Point to double its duration (to a maximum of 24 hours). If the affected spell requires Concentration, you have Advantage on saves to maintain it.' },
      { id: 'mm-heightened', name: 'Heightened Spell (2 SP)', description: 'When you cast a spell that forces a creature to make a saving throw, spend 2 Sorcery Points to give one target of the spell Disadvantage on saves against the spell.' },
      { id: 'mm-quickened', name: 'Quickened Spell (2 SP)', description: 'When you cast a spell that has a casting time of an action, spend 2 Sorcery Points to change the casting time to a Bonus Action for this casting.' },
      { id: 'mm-seeking', name: 'Seeking Spell (1 SP)', description: 'If you make an attack roll for a spell and miss, spend 1 Sorcery Point to reroll the d20, and you must use the new roll. Can be used even if you already used another Metamagic option.' },
      { id: 'mm-subtle', name: 'Subtle Spell (1 SP)', description: 'When you cast a spell, spend 1 Sorcery Point to cast it without any Verbal, Somatic, or Material components, except Material components that are consumed or have a cost specified.' },
      { id: 'mm-transmuted', name: 'Transmuted Spell (1 SP)', description: 'When you cast a spell that deals Acid, Cold, Fire, Lightning, Poison, or Thunder damage, spend 1 Sorcery Point to change the damage type to another of those listed types.' },
      { id: 'mm-twinned', name: 'Twinned Spell (1 SP)', description: 'When you cast a spell, such as Charm Person, that can be cast with a higher-level spell slot to target an additional creature, spend 1 Sorcery Point to increase the spell\'s effective level by 1.' },
    ],
  },
  // Draconic Sorcery
  'sorcerer-dr-elemental-affinity': {
    optionPrompt: 'Choose Draconic Elemental Affinity Damage Type',
    optionChoicesCount: 1,
    options: [
      { id: 'drac-acid', name: 'Acid', description: 'You have Resistance to Acid damage, and once per turn when you cast a spell that deals Acid damage, add your Charisma modifier to one Acid damage roll of that spell.' },
      { id: 'drac-cold', name: 'Cold', description: 'You have Resistance to Cold damage, and once per turn when you cast a spell that deals Cold damage, add your Charisma modifier to one Cold damage roll of that spell.' },
      { id: 'drac-fire', name: 'Fire', description: 'You have Resistance to Fire damage, and once per turn when you cast a spell that deals Fire damage, add your Charisma modifier to one Fire damage roll of that spell.' },
      { id: 'drac-lightning', name: 'Lightning', description: 'You have Resistance to Lightning damage, and once per turn when you cast a spell that deals Lightning damage, add your Charisma modifier to one Lightning damage roll of that spell.' },
      { id: 'drac-poison', name: 'Poison', description: 'You have Resistance to Poison damage, and once per turn when you cast a spell that deals Poison damage, add your Charisma modifier to one Poison damage roll of that spell.' },
    ],
  },

  // =========================================================================
  // 9. WARLOCK & SUBCLASSES
  // =========================================================================
  'warlock-invocations': {
    optionPrompt: 'Choose Eldritch Invocations',
    optionChoicesByLevel: [
      { level: 1, count: 1 },
      { level: 2, count: 3 },
      { level: 5, count: 5 },
      { level: 7, count: 6 },
      { level: 9, count: 7 },
      { level: 12, count: 8 },
      { level: 15, count: 9 },
      { level: 18, count: 10 },
    ],
    options: [
      {
        id: 'inv-pact-blade',
        name: 'Pact of the Blade',
        level: 1,
        description:
          'As a Bonus Action, conjure a pact weapon in your hand or bond with a magic weapon. You have proficiency with it, can use it as a Spellcasting Focus, can use your Charisma modifier for its attack and damage rolls, and can cause it to deal Necrotic, Psychic, or Radiant damage.',
        grants: [
          {
            id: 'g-inv-pact-blade',
            kind: 'inline-action',
            action: {
              name: 'Conjure / Bond Pact Weapon',
              actionTime: 'bonus',
              range: 'Self',
              description: 'Conjure a Simple/Martial melee Pact Weapon or bond with a magic weapon (uses CHA, optional Necrotic/Psychic/Radiant damage).',
            },
          },
        ],
      },
      {
        id: 'inv-pact-chain',
        name: 'Pact of the Chain',
        level: 1,
        description:
          'You learn the *Find Familiar* spell and can cast it as a Magic action without expending a spell slot. You can choose special forms (Imp, Pseudodragon, Quasit, Skeleton, Slaad Tadpole, Sphinx of Wonder, Sprite, or Venomous Snake) and forgo one of your attacks to let your familiar attack.',
        grants: [
          {
            id: 'g-inv-find-familiar',
            kind: 'spell',
            librarySpellId: 'find-familiar',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-pact-tome',
        name: 'Pact of the Tome (3 Cantrips + 2 Rituals)',
        level: 1,
        description:
          'Stitch together a Book of Shadows during a Short or Long Rest. While the book is on your person, you have three chosen cantrips and two chosen level 1 Ritual spells from any class\'s spell list prepared.',
        grants: [
          { id: 'g-inv-tome-c1', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0 }, alwaysPrepared: true },
          { id: 'g-inv-tome-c2', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0 }, alwaysPrepared: true },
          { id: 'g-inv-tome-c3', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0 }, alwaysPrepared: true },
          { id: 'g-inv-tome-r1', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, ritualOnly: true }, alwaysPrepared: true },
          { id: 'g-inv-tome-r2', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, ritualOnly: true }, alwaysPrepared: true },
        ],
      },
      {
        id: 'inv-armor-of-shadows',
        name: 'Armor of Shadows',
        level: 1,
        description: 'You can cast *Mage Armor* on yourself without expending a spell slot.',
        grants: [
          {
            id: 'g-inv-mage-armor',
            kind: 'spell',
            librarySpellId: 'mage-armor',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-eldritch-mind',
        name: 'Eldritch Mind',
        level: 1,
        description: 'You have Advantage on Constitution saving throws that you make to maintain Concentration.',
      },
      {
        id: 'inv-agonizing-blast',
        name: 'Agonizing Blast (L2+)',
        level: 2,
        description: 'Choose one of your known Warlock cantrips that deals damage (such as *Eldritch Blast*). You can add your Charisma modifier to that spell\'s damage rolls.',
        spellLink: {
          prompt: 'Link to Warlock Cantrip',
          cantripOnly: true,
          effectSummary: 'Add CHA modifier to damage rolls',
          damageBonusAbility: 'cha',
        },
      },
      {
        id: 'inv-devils-sight',
        name: 'Devil\'s Sight (L2+)',
        level: 2,
        description: 'You can see normally in Dim Light and Darkness — both magical and nonmagical — within 120 feet of yourself.',
      },
      {
        id: 'inv-eldritch-spear',
        name: 'Eldritch Spear (L2+)',
        level: 2,
        description: 'Choose one of your known Warlock cantrips that deals damage and has a range of 10+ feet. Its range increases by a number of feet equal to 30 times your Warlock level.',
        spellLink: {
          prompt: 'Link to Warlock Cantrip',
          cantripOnly: true,
          effectSummary: '+30 × Warlock Level ft range',
          rangeBonusPerLevel: 30,
        },
      },
      {
        id: 'inv-fiendish-vigor',
        name: 'Fiendish Vigor (L2+)',
        level: 2,
        description: 'You can cast *False Life* on yourself without expending a spell slot, automatically getting the highest possible roll on the Temporary Hit Points die.',
        grants: [
          {
            id: 'g-inv-false-life',
            kind: 'spell',
            librarySpellId: 'false-life',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-lessons-first-ones',
        name: 'Lessons of the First Ones (L2+)',
        level: 2,
        description: 'You have received knowledge from an elder entity of the multiverse, allowing you to gain one Origin feat of your choice.',
      },
      {
        id: 'inv-mask-many-faces',
        name: 'Mask of Many Faces (L2+)',
        level: 2,
        description: 'You can cast *Disguise Self* without expending a spell slot.',
        grants: [
          {
            id: 'g-inv-disguise-self',
            kind: 'spell',
            librarySpellId: 'disguise-self',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-misty-visions',
        name: 'Misty Visions (L2+)',
        level: 2,
        description: 'You can cast *Silent Image* without expending a spell slot.',
        grants: [
          {
            id: 'g-inv-silent-image',
            kind: 'spell',
            librarySpellId: 'silent-image',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-otherworldly-leap',
        name: 'Otherworldly Leap (L2+)',
        level: 2,
        description: 'You can cast *Jump* on yourself without expending a spell slot.',
        grants: [
          {
            id: 'g-inv-jump',
            kind: 'spell',
            librarySpellId: 'jump',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-repelling-blast',
        name: 'Repelling Blast (L2+)',
        level: 2,
        description: 'Choose one of your known Warlock cantrips that requires an attack roll. When you hit a Large or smaller creature with that cantrip, you can push the creature up to 10 feet straight away from you.',
        spellLink: {
          prompt: 'Link to Warlock Cantrip',
          cantripOnly: true,
          effectSummary: 'Push Large or smaller target up to 10 ft on hit',
        },
      },
      {
        id: 'inv-ascendant-step',
        name: 'Ascendant Step (L5+)',
        level: 5,
        description: 'You can cast *Levitate* on yourself without expending a spell slot.',
        grants: [
          {
            id: 'g-inv-levitate',
            kind: 'spell',
            librarySpellId: 'levitate',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-gaze-two-minds',
        name: 'Gaze of Two Minds (L5+)',
        level: 5,
        description: 'Use a Bonus Action to touch a willing creature and perceive through its senses, and you can cast spells as if you were in your space or the creature\'s space while within 60 feet.',
        grants: [
          {
            id: 'g-inv-gaze-two-minds',
            kind: 'inline-action',
            action: {
              name: 'Gaze of Two Minds',
              actionTime: 'bonus',
              range: 'Touch (60 ft link)',
              description: 'Perceive through a willing creature\'s senses until the end of your next turn (extendable as a Bonus Action) and cast spells from its space within 60 ft.',
            },
          },
        ],
      },
      {
        id: 'inv-investment-chain-master',
        name: 'Investment of the Chain Master (L5+)',
        level: 5,
        description: 'Your familiar gains a Fly or Swim Speed of 40 ft, can attack as a Bonus Action, deals Radiant or Necrotic damage, uses your spell save DC, and you can use your Reaction to grant it Resistance to damage.',
      },
      {
        id: 'inv-master-myriad-forms',
        name: 'Master of Myriad Forms (L5+)',
        level: 5,
        description: 'You can cast *Alter Self* without expending a spell slot.',
        grants: [
          {
            id: 'g-inv-alter-self',
            kind: 'spell',
            librarySpellId: 'alter-self',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-one-with-shadows',
        name: 'One with Shadows (L5+)',
        level: 5,
        description: 'While you are in an area of Dim Light or Darkness, you can cast *Invisibility* on yourself without expending a spell slot.',
        grants: [
          {
            id: 'g-inv-invisibility',
            kind: 'spell',
            librarySpellId: 'invisibility',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-thirsting-blade',
        name: 'Thirsting Blade (L5+)',
        level: 5,
        description: 'You gain the Extra Attack feature for your pact weapon only, allowing you to attack twice with the weapon whenever you take the Attack action on your turn.',
      },
      {
        id: 'inv-whispers-grave',
        name: 'Whispers of the Grave (L7+)',
        level: 7,
        description: 'You can cast *Speak with Dead* without expending a spell slot.',
        grants: [
          {
            id: 'g-inv-speak-dead',
            kind: 'spell',
            librarySpellId: 'speak-with-dead',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-lifedrinker',
        name: 'Lifedrinker (L9+)',
        level: 9,
        description: 'Once per turn when you hit a creature with your pact weapon, you can deal an extra 1d6 Necrotic, Psychic, or Radiant damage, and you can expend one of your Hit Point Dice to roll it and regain Hit Points.',
      },
      {
        id: 'inv-visions-distant-realms',
        name: 'Visions of Distant Realms (L9+)',
        level: 9,
        description: 'You can cast *Arcane Eye* without expending a spell slot.',
        grants: [
          {
            id: 'g-inv-arcane-eye',
            kind: 'spell',
            librarySpellId: 'arcane-eye',
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'inv-devouring-blade',
        name: 'Devouring Blade (L12+)',
        level: 12,
        description: 'The Extra Attack of your Thirsting Blade invocation confers two extra attacks rather than one (3 attacks total with your pact weapon).',
      },
      {
        id: 'inv-witch-sight',
        name: 'Witch Sight (L15+)',
        level: 15,
        description: 'You have Truesight with a range of 30 feet.',
      },
    ],
  },
  // Fiend Patron
  'warlock-fnd-resilience': {
    optionPrompt: 'Choose Fiendish Resilience Damage Resistance (Changeable on Short/Long Rest)',
    optionChoicesCount: 1,
    options: [
      { id: 'fnd-res-acid', name: 'Acid', description: 'You have Resistance to Acid damage (except from Force).' },
      { id: 'fnd-res-bludgeoning', name: 'Bludgeoning', description: 'You have Resistance to Bludgeoning damage.' },
      { id: 'fnd-res-cold', name: 'Cold', description: 'You have Resistance to Cold damage.' },
      { id: 'fnd-res-fire', name: 'Fire', description: 'You have Resistance to Fire damage.' },
      { id: 'fnd-res-lightning', name: 'Lightning', description: 'You have Resistance to Lightning damage.' },
      { id: 'fnd-res-necrotic', name: 'Necrotic', description: 'You have Resistance to Necrotic damage.' },
      { id: 'fnd-res-piercing', name: 'Piercing', description: 'You have Resistance to Piercing damage.' },
      { id: 'fnd-res-poison', name: 'Poison', description: 'You have Resistance to Poison damage.' },
      { id: 'fnd-res-psychic', name: 'Psychic', description: 'You have Resistance to Psychic damage.' },
      { id: 'fnd-res-radiant', name: 'Radiant', description: 'You have Resistance to Radiant damage.' },
      { id: 'fnd-res-slashing', name: 'Slashing', description: 'You have Resistance to Slashing damage.' },
      { id: 'fnd-res-thunder', name: 'Thunder', description: 'You have Resistance to Thunder damage.' },
    ],
  },

  // =========================================================================
  // 10. WIZARD & SUBCLASSES
  // =========================================================================
  'wizard-scholar': {
    optionPrompt: 'Choose Skill for Expertise (Scholar)',
    optionChoicesCount: 1,
    options: [
      { id: 'sch-arcana', name: 'Arcana', description: 'Gain Expertise in Arcana.', skillExpertises: ['arcana'] },
      { id: 'sch-history', name: 'History', description: 'Gain Expertise in History.', skillExpertises: ['history'] },
      { id: 'sch-investigation', name: 'Investigation', description: 'Gain Expertise in Investigation.', skillExpertises: ['investigation'] },
      { id: 'sch-medicine', name: 'Medicine', description: 'Gain Expertise in Medicine.', skillExpertises: ['medicine'] },
      { id: 'sch-nature', name: 'Nature', description: 'Gain Expertise in Nature.', skillExpertises: ['nature'] },
      { id: 'sch-religion', name: 'Religion', description: 'Gain Expertise in Religion.', skillExpertises: ['religion'] },
    ],
  },
  // Diviner
  'wizard-div-third-eye': {
    optionPrompt: 'Choose Active Third Eye Sense (Changeable as a Bonus Action)',
    optionChoicesCount: 1,
    options: [
      { id: 'te-darkvision', name: 'Darkvision (120 ft)', description: 'You gain Darkvision with a range of 120 feet.' },
      { id: 'te-comprehension', name: 'Greater Comprehension', description: 'You can read any language.' },
      {
        id: 'te-invisibility',
        name: 'See Invisibility',
        description: 'You can cast *See Invisibility* without expending a spell slot.',
        grants: [
          {
            id: 'g-div-te-si',
            kind: 'spell',
            librarySpellId: 'see-invisibility',
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'short' },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // WEAPON MASTERY CHOICES (Barbarian, Fighter, Paladin, Ranger, Rogue)
  // =========================================================================
  'barb-weapon-mastery': {
    optionPrompt: 'Choose Active Weapon Masteries (Swap 1 on Long Rest)',
    optionChoicesByLevel: [
      { level: 1, count: 2 },
      { level: 4, count: 3 },
      { level: 10, count: 4 },
    ],
    options: CLASS_WEAPON_MASTERY_OPTIONS,
  },
  'fighter-weapon-mastery': {
    optionPrompt: 'Choose Active Weapon Masteries (Swap 1 on Long Rest)',
    optionChoicesByLevel: [
      { level: 1, count: 3 },
      { level: 4, count: 4 },
      { level: 10, count: 5 },
      { level: 16, count: 6 },
    ],
    options: CLASS_WEAPON_MASTERY_OPTIONS,
  },
  'paladin-weapon-mastery': {
    optionPrompt: 'Choose Active Weapon Masteries (2, Swap on Long Rest)',
    optionChoicesCount: 2,
    options: CLASS_WEAPON_MASTERY_OPTIONS,
  },
  'ranger-weapon-mastery': {
    optionPrompt: 'Choose Active Weapon Masteries (2, Swap on Long Rest)',
    optionChoicesCount: 2,
    options: CLASS_WEAPON_MASTERY_OPTIONS,
  },
  'rogue-weapon-mastery': {
    optionPrompt: 'Choose Active Weapon Masteries (2, Swap on Long Rest)',
    optionChoicesCount: 2,
    options: CLASS_WEAPON_MASTERY_OPTIONS,
  },

  // Gloom Stalker L7 Iron Mind (WIS save, or INT/CHA fallback if already proficient)
  'ranger-gs-iron-mind': {
    optionPrompt: 'Choose Iron Mind Saving Throw Proficiency (WIS, or INT/CHA if already proficient in WIS)',
    optionChoicesCount: 1,
    options: [
      { id: 'im-wis', name: 'Wisdom Saving Throws (Default)', description: 'Gain proficiency in Wisdom saving throws.', savingThrowProficiencies: ['wis'] },
      { id: 'im-int', name: 'Intelligence Saving Throws (Fallback)', description: 'Choose if you already have Wisdom saving throw proficiency.', savingThrowProficiencies: ['int'] },
      { id: 'im-cha', name: 'Charisma Saving Throws (Fallback)', description: 'Choose if you already have Wisdom saving throw proficiency.', savingThrowProficiencies: ['cha'] },
    ],
  },

  // Illusionist L3 Improved Illusions (Minor Illusion, or different Wizard cantrip if already known)
  'wizard-ill-improved-illusions': {
    optionPrompt: 'Choose Improved Illusions Cantrip (Minor Illusion, or another Wizard cantrip if already known)',
    optionChoicesCount: 1,
    replaceBaseGrants: true,
    options: [
      {
        id: 'ii-minor-illusion',
        name: 'Minor Illusion (Default)',
        description: 'Learn the Minor Illusion cantrip (always prepared).',
        grants: [{ id: 'g-ill-minor', kind: 'spell', librarySpellId: 'minor-illusion', alwaysPrepared: true }],
      },
      {
        id: 'ii-alt-cantrip',
        name: 'Different Wizard Cantrip (Already Know Minor Illusion)',
        description: 'Learn a different Wizard cantrip of your choice.',
        grants: [{ id: 'g-ill-alt-cantrip', kind: 'spell-choice', constraints: { classes: ['Wizard'], minLevel: 0, maxLevel: 0 }, alwaysPrepared: true }],
      },
    ],
  },

  // =========================================================================
  // LEVEL 19 EPIC BOON PICKERS (All 12 Classes)
  // =========================================================================
  'barb-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'bard-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'cleric-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'druid-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'fighter-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'monk-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'paladin-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'ranger-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'rogue-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'sorcerer-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'warlock-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
  'wizard-epic-boon': { optionPrompt: 'Choose Level 19 Epic Boon Feat', optionChoicesCount: 1, options: EPIC_BOON_OPTIONS },
};

const enrichFeatureWithOptions = (f: CharacterFeature): CharacterFeature => {
  const spec = FEATURE_OPTIONS_BY_ID[f.id];
  if (!spec) return f;
  return {
    ...f,
    optionPrompt: f.optionPrompt ?? spec.optionPrompt,
    optionChoicesCount: f.optionChoicesCount ?? spec.optionChoicesCount,
    optionChoicesByLevel: f.optionChoicesByLevel ?? spec.optionChoicesByLevel,
    options: f.options && f.options.length > 0 ? f.options : spec.options,
    grants: spec.replaceBaseGrants ? [] : f.grants,
  };
};

export const applyFeatureOptionsToClasses = (classes: ClassEntry[]): ClassEntry[] =>
  classes.map((cls) => ({
    ...cls,
    features: (cls.features ?? []).map(enrichFeatureWithOptions),
    subclasses: (cls.subclasses ?? []).map((sub) => ({
      ...sub,
      features: (sub.features ?? []).map(enrichFeatureWithOptions),
    })),
  }));
