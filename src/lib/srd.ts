import type {
  ClassEntry,
  SpeciesEntry,
  BackgroundEntry,
  SpellEntry,
  InventoryItem,
  CharacterFeature,
  BasicActionEntry,
  GlossaryTerm,
  WeaponMastery,
} from './types';
import { SPELLS_PART_1 } from './spellsSeedPart1';
import { SPELLS_PART_2 } from './spellsSeedPart2';
import { CLASSES_PART_1 } from './classesSeedPart1';
import { CLASSES_PART_2 } from './classesSeedPart2';
import { applyFeatureOptionsToClasses } from './featureOptionsSeed';
import { SEED_FEATS_2024 } from './featsSeed';

export const WEAPON_MASTERIES: WeaponMastery[] = [
  { id: 'cleave', name: 'Cleave', description: 'On a melee hit with this weapon, you can make a melee attack roll with the weapon against a second creature within 5 ft of the first that is also within your reach. On a hit, the second creature takes the weapon\'s damage, but don\'t add your ability modifier to that damage unless that modifier is negative. Once per turn.' },
  { id: 'graze', name: 'Graze', description: 'If your attack roll with this weapon misses a creature, you can deal damage to that creature equal to the ability modifier you used to make the attack roll. This damage is the same type dealt by the weapon, and the damage can be increased only by increasing the ability modifier.' },
  { id: 'nick', name: 'Nick', description: 'When you make the extra attack of the Light property, you can make it as part of the Attack action instead of as a Bonus Action. You can make this extra attack only once per turn.' },
  { id: 'push', name: 'Push', description: 'If you hit a creature with this weapon, you can push the creature up to 10 ft straight away from yourself if it is Large or smaller.' },
  { id: 'sap', name: 'Sap', description: 'If you hit a creature with this weapon, that creature has Disadvantage on its next attack roll before the start of your next turn.' },
  { id: 'slow', name: 'Slow', description: 'If you hit a creature with this weapon and deal damage to it, you can reduce its Speed by 10 ft until the start of your next turn. If the creature is hit more than once by weapons that have this property, the Speed reduction doesn\'t exceed 10 ft.' },
  { id: 'topple', name: 'Topple', description: 'If you hit a creature with this weapon, you can force the creature to make a Constitution saving throw (DC 8 + your Proficiency Bonus + the ability modifier used to make the attack roll). On a failed save, the creature has the Prone condition.' },
  { id: 'vex', name: 'Vex', description: 'If you hit a creature with this weapon and deal damage to the creature, you have Advantage on your next attack roll against that creature before the end of your next turn.' },
];

export const SEED_GLOSSARY: GlossaryTerm[] = [
  // Conditions
  { id: 'blinded', name: 'Blinded', description: "You can't see and automatically fail any ability check that requires sight. Attack rolls against you have Advantage, and your attack rolls have Disadvantage." },
  { id: 'charmed', name: 'Charmed', description: "You can't attack the charmer or target the charmer with damaging abilities or magical effects. The charmer has Advantage on any ability check to interact socially with you." },
  { id: 'deafened', name: 'Deafened', description: "You can't hear and automatically fail any ability check that requires hearing." },
  { id: 'exhaustion', name: 'Exhaustion', description: 'Each level imposes a -2 penalty to all D20 Tests (attack rolls, ability checks, saving throws) and reduces your Speed by 5 ft. At level 6, you die. Finishing a Long Rest removes 1 level of Exhaustion.' },
  { id: 'frightened', name: 'Frightened', description: "You have Disadvantage on ability checks and attack rolls while the source of fear is within line of sight. You can't willingly move closer to the source of fear." },
  { id: 'grappled', name: 'Grappled', description: 'Your Speed is 0 and can\'t increase. You have Disadvantage on attack rolls against any target other than the grappler. The condition ends if the grappler has the Incapacitated condition or if the distance between you and the grappler exceeds the grapple\'s range.' },
  { id: 'incapacitated', name: 'Incapacitated', description: "You can't take any Action, Bonus Action, or Reaction. Your Concentration is broken, and you can't speak. If you are Incapacitated when you roll Initiative, you have Disadvantage on the roll." },
  { id: 'invisible', name: 'Invisible', description: "You have Advantage on Initiative rolls. You aren't affected by any effect that requires its target to be seen unless the effect's creator can somehow see you. Attack rolls against you have Disadvantage, and your attack rolls have Advantage." },
  { id: 'paralyzed', name: 'Paralyzed', description: "You have the Incapacitated condition, can't move or speak, and automatically fail Strength and Dexterity saving throws. Attack rolls against you have Advantage. Any attack that hits you is a Critical Hit if the attacker is within 5 ft of you." },
  { id: 'petrified', name: 'Petrified', description: 'You are transformed, along with any nonmagical objects you are wearing and carrying, into a solid inanimate substance. You have the Incapacitated condition,自动 fail STR and DEX saves, and have Resistance to all damage and Immunity to the Poisoned condition.' },
  { id: 'poisoned', name: 'Poisoned', description: 'You have Disadvantage on attack rolls and ability checks.' },
  { id: 'prone', name: 'Prone', description: 'Your only movement options are to crawl or to spend an amount of movement equal to half your Speed (round down) to right yourself. You have Disadvantage on attack rolls. An attack roll against you has Advantage if the attacker is within 5 ft of you; otherwise, that attack roll has Disadvantage.' },
  { id: 'restrained', name: 'Restrained', description: 'Your Speed is 0 and can\'t increase. Attack rolls against you have Advantage, and your attack rolls have Disadvantage. You have Disadvantage on Dexterity saving throws.' },
  { id: 'stunned', name: 'Stunned', description: 'You have the Incapacitated condition. You automatically fail Strength and Dexterity saving throws. Attack rolls against you have Advantage.' },
  { id: 'unconscious', name: 'Unconscious', description: 'You have the Incapacitated and Prone conditions, and you drop whatever you\'re holding. You automatically fail Strength and Dexterity saving throws. Attack rolls against you have Advantage, and any hit within 5 ft is a Critical Hit.' },
  // Weapon Masteries in Glossary for keyword hover
  ...WEAPON_MASTERIES.map((m) => ({
    id: `mastery-${m.id}`,
    name: m.name,
    description: `*Weapon Mastery.* ${m.description}`,
  })),
  // Weapon Properties
  { id: 'prop-ammunition', name: 'Ammunition', description: '*Weapon Property.* You can use a weapon that has the Ammunition property to make a ranged attack only if you have ammunition to fire from it. Drawing the ammunition is part of the attack.' },
  { id: 'prop-finesse', name: 'Finesse', description: '*Weapon Property.* When making an attack with a Finesse weapon, use your choice of your Strength or Dexterity modifier for the attack and damage rolls. You must use the same modifier for both rolls.' },
  { id: 'prop-heavy', name: 'Heavy', description: '*Weapon Property.* You have Disadvantage on attack rolls with a Heavy weapon if it\'s a Melee weapon and your Strength score isn\'t at least 13 or if it\'s a Ranged weapon and your Dexterity score isn\'t at least 13.' },
  { id: 'prop-light', name: 'Light', description: '*Weapon Property.* When you take the Attack action on your turn and attack with a Light weapon, you can make one extra attack as a Bonus Action later on the same turn with a different Light weapon. You don\'t add your ability modifier to the extra attack\'s damage unless that modifier is negative.' },
  { id: 'prop-loading', name: 'Loading', description: '*Weapon Property.* You can fire only one piece of ammunition from a Loading weapon when you use an action, a Bonus Action, or a Reaction to fire it, regardless of the number of attacks you can normally make.' },
  { id: 'prop-reach', name: 'Reach', description: '*Weapon Property.* A Reach weapon adds 5 feet to your reach when you attack with it, as well as when determining your reach for Opportunity Attacks with it.' },
  { id: 'prop-thrown', name: 'Thrown', description: '*Weapon Property.* If a weapon has the Thrown property, you can throw the weapon to make a ranged attack, using the same ability modifier as a melee attack with that weapon.' },
  { id: 'prop-two-handed', name: 'Two-Handed', description: '*Weapon Property.* A Two-Handed weapon requires two hands when you attack with it.' },
  { id: 'prop-versatile', name: 'Versatile', description: '*Weapon Property.* A Versatile weapon can be used with one or two hands. A damage value in parentheses appears with the property—the damage when the weapon is used with two hands to make a melee attack.' },
  // Core 2024 rules terms
  { id: 'advantage', name: 'Advantage', description: 'Roll two d20s for the D20 Test and use the higher roll. Cancelled out by Disadvantage.' },
  { id: 'disadvantage', name: 'Disadvantage', description: 'Roll two d20s for the D20 Test and use the lower roll. Cancelled out by Advantage.' },
  { id: 'concentration', name: 'Concentration', description: 'Some spells and effects require Concentration to remain active. Taking damage forces a Constitution saving throw (DC 10 or half the damage taken, whichever is higher, up to DC 30) to maintain Concentration.' },
  { id: 'ritual', name: 'Ritual', description: 'A spell with the Ritual tag can be cast without expending a spell slot if you spend an extra 10 minutes casting it and have the spell prepared.' },
  { id: 'resistance', name: 'Resistance', description: 'If you have Resistance to a damage type, damage of that type is halved against you (round down). Resistance is applied only once to any instance of damage.' },
  { id: 'immunity', name: 'Immunity', description: 'If you have Immunity to a damage type or a condition, it does not affect you in any way.' },
  { id: 'vulnerability', name: 'Vulnerability', description: 'If you have Vulnerability to a damage type, damage of that type is doubled against you.' },
  { id: 'temporary-hit-points', name: 'Temporary Hit Points', aliases: ['Temp HP'], description: 'Temporary Hit Points are a buffer against damage rather than actual Hit Points. They do not stack (choose which value to keep), cannot be restored by healing, and last until depleted or until you finish a Long Rest.' },
  { id: 'heroic-inspiration', name: 'Heroic Inspiration', description: 'If you have Heroic Inspiration, you can expend it to reroll any die immediately after rolling it, and you must use the new roll.' },
  { id: 'd20-test', name: 'D20 Test', aliases: ['D20 Tests'], description: 'Encompasses the three main d20 rolls of the game: ability checks, attack rolls, and saving throws.' },
  { id: 'opportunity-attack', name: 'Opportunity Attack', aliases: ['Opportunity Attacks'], description: 'When a creature you can see leaves your reach using its action, Bonus Action, Reaction, or one of its speeds, you can take a Reaction to make one melee attack with a weapon or an Unarmed Strike against that creature.' },
  { id: 'bonus-action', name: 'Bonus Action', description: 'A special action that you can take on your turn in addition to your regular action. You can take at most one Bonus Action on your turn.' },
  { id: 'reaction', name: 'Reaction', description: 'An instant response to a trigger of some kind, which can occur on your turn or on someone else\'s. Once you take a Reaction, you cannot take another until the start of your next turn.' },
  { id: 'magic-action', name: 'Magic Action', aliases: ['Magic action'], description: 'When you take the Magic action, you cast a spell that has a casting time of an action or use a feature or magic item that requires a Magic action to be activated.' },
  { id: 'unarmed-strike', name: 'Unarmed Strike', aliases: ['Unarmed Strikes'], description: 'A melee attack using your body to deal Bludgeoning damage (1 + STR mod), Grapple, or Shove a target within 5 feet (escape/save DC = 8 + STR mod + PB).' },
  { id: 'darkvision', name: 'Darkvision', description: 'You can see in Dim Light within the specified range as if it were Bright Light and in Darkness as if it were Dim Light, discerning colors in Darkness only as shades of gray.' },
  { id: 'blindsight', name: 'Blindsight', description: 'You can perceive your surroundings within the specified range without relying on physical sight, even in Darkness, while Blinded, or against Invisible creatures that aren\'t behind Total Cover.' },
  { id: 'truesight', name: 'Truesight', description: 'Within the specified range, you can see in normal and magical Darkness, see Invisible creatures and objects, automatically detect visual illusions, perceive the original form of shapechangers, and see into the Ethereal Plane.' },
  { id: 'tremorsense', name: 'Tremorsense', description: 'Pinpoint the location of creatures and moving objects within a specific range, provided you and the target are both in contact with the same surface or liquid.' },
  { id: 'emanation', name: 'Emanation', description: 'An area of effect that extends in straight lines from a creature or an object in all directions and moves with the creature or object that is its origin.' },
  { id: 'half-cover', name: 'Half Cover', description: 'A target with Half Cover has a +2 bonus to AC and Dexterity saving throws.' },
  { id: 'three-quarters-cover', name: 'Three-Quarters Cover', description: 'A target with Three-Quarters Cover has a +5 bonus to AC and Dexterity saving throws.' },
  { id: 'total-cover', name: 'Total Cover', description: 'A target with Total Cover cannot be targeted directly by an attack or a spell.' },
  { id: 'expertise', name: 'Expertise', description: 'Your Proficiency Bonus is doubled for any ability check you make that uses the chosen skill proficiency.' },
  { id: 'critical-hit', name: 'Critical Hit', description: 'When you roll a 20 on the d20 for an attack roll, the attack hits regardless of modifiers or AC, and you roll all of the attack\'s damage dice twice and add them together before adding modifiers.' },
  { id: 'dash', name: 'Dash', description: 'When you take the Dash action, you gain extra movement for the current turn equal to your Speed after applying any modifiers.' },
  { id: 'disengage', name: 'Disengage', description: 'If you take the Disengage action, your movement doesn\'t provoke Opportunity Attacks for the rest of the current turn.' },
  { id: 'dodge', name: 'Dodge', description: 'Until the start of your next turn, any attack roll made against you has Disadvantage if you can see the attacker, and you make Dexterity saving throws with Advantage.' },
  { id: 'help', name: 'Help', description: 'Grant Advantage on another creature\'s next ability check or on the next attack roll against an enemy within 5 feet of you.' },
  { id: 'hide', name: 'Hide', description: 'Make a DC 15 Dexterity (Stealth) check while Heavily Obscured or behind Three-Quarters/Total Cover; on a success, you have the Invisible condition while hidden.' },
  { id: 'search', name: 'Search', description: 'When you take the Search action, you make a Wisdom check (Insight, Medicine, Perception, or Survival) to discern something that isn\'t obvious.' },
  { id: 'study', name: 'Study', description: 'When you take the Study action, you make an Intelligence check (Arcana, History, Investigation, Nature, or Religion) to study your memory, a book, a clue, or another source of knowledge.' },
  { id: 'influence', name: 'Influence', description: 'When you take the Influence action, you urge a monster to do something, making a Charisma (Deception, Intimidation, Performance, or Persuasion) or Wisdom (Animal Handling) check.' },
  { id: 'utilize', name: 'Utilize', description: 'You normally interact with an object while doing something else, such as when you draw a sword as part of the Attack action. When an object requires an action for its use, you take the Utilize action.' },
  { id: 'bright-light', name: 'Bright Light', description: 'Bright Light lets most creatures see normally. Even gloomy days provide Bright Light, as do torches, lanterns, fires, and other sources of illumination within a specific radius.' },
  { id: 'dim-light', name: 'Dim Light', description: 'Dim Light, also called shadows, creates a Lightly Obscured area. An area of Dim Light is usually a boundary between Bright Light and surrounding Darkness.' },
];

export const SEED_CLASSES: ClassEntry[] = applyFeatureOptionsToClasses([
  ...CLASSES_PART_1,
  ...CLASSES_PART_2,
]);

const SPECIES_SKILL_CHOICE_OPTIONS = [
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

const DRACONIC_ANCESTORS: { id: string; dragon: string; damageType: string }[] = [
  { id: 'black', dragon: 'Black', damageType: 'Acid' },
  { id: 'blue', dragon: 'Blue', damageType: 'Lightning' },
  { id: 'brass', dragon: 'Brass', damageType: 'Fire' },
  { id: 'bronze', dragon: 'Bronze', damageType: 'Lightning' },
  { id: 'copper', dragon: 'Copper', damageType: 'Acid' },
  { id: 'gold', dragon: 'Gold', damageType: 'Fire' },
  { id: 'green', dragon: 'Green', damageType: 'Poison' },
  { id: 'red', dragon: 'Red', damageType: 'Fire' },
  { id: 'silver', dragon: 'Silver', damageType: 'Cold' },
  { id: 'white', dragon: 'White', damageType: 'Cold' },
];

export const SEED_SPECIES: SpeciesEntry[] = [
  // 1. Aasimar (p. 186)
  {
    id: 'sp-aasimar',
    name: 'Aasimar',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Medium (4–7 ft) or Small (2–4 ft)',
    speed: 30,
    darkvision: 60,
    description:
      'Aasimar are mortals who carry a spark of the Upper Planes within their souls. Whether descended from an angelic being or infused with celestial power, they can fan that spark to bring light, healing, and heavenly fury.',
    features: [
      {
        id: 'aas-celestial-resistance',
        name: 'Celestial Resistance',
        source: 'species',
        sourceLabel: 'Aasimar',
        level: 1,
        reset: 'none',
        description: 'You have Resistance to Necrotic damage and Radiant damage.',
      },
      {
        id: 'aas-darkvision',
        name: 'Darkvision',
        source: 'species',
        sourceLabel: 'Aasimar',
        level: 1,
        reset: 'none',
        description: 'You have Darkvision with a range of 60 feet.',
      },
      {
        id: 'aas-heal',
        name: 'Healing Hands',
        source: 'species',
        sourceLabel: 'Aasimar',
        level: 1,
        usesFormula: '1',
        reset: 'long',
        description:
          "As a Magic action, you touch a creature and roll a number of d4s equal to your Proficiency Bonus. The creature regains a number of Hit Points equal to the total rolled. Once you use this trait, you can't use it again until you finish a Long Rest.",
        grants: [
          {
            id: 'g-aas-healing-hands',
            kind: 'inline-action',
            uses: { formula: '1', reset: 'long' },
            action: {
              name: 'Healing Hands (Roll PB d4s)',
              actionTime: 'action',
              range: 'Touch',
              damageDice: 'PBd4',
              description:
                'As a Magic action, touch a creature and roll a number of d4s equal to your Proficiency Bonus. The creature regains Hit Points equal to the total rolled (1/Long Rest).',
            },
          },
        ],
      },
      {
        id: 'aas-light-bearer',
        name: 'Light Bearer',
        source: 'species',
        sourceLabel: 'Aasimar',
        level: 1,
        reset: 'none',
        description: 'You know the *Light* cantrip. Charisma is your spellcasting ability for it.',
        grants: [
          { id: 'g-aas-light', kind: 'spell', librarySpellId: 'light', alwaysPrepared: true, level: 1 },
        ],
      },
      {
        id: 'aas-rev',
        name: 'Celestial Revelation',
        source: 'species',
        sourceLabel: 'Aasimar',
        level: 3,
        usesFormula: '1',
        reset: 'long',
        optionPrompt: 'Choose Celestial Revelation Form (chosen each time you transform)',
        optionChoicesCount: 1,
        options: [
          {
            id: 'aas-rev-wings',
            name: 'Heavenly Wings (+PB Radiant)',
            description:
              'Two spectral wings sprout from your back temporarily. Until the transformation ends (1 minute), you have a Fly Speed equal to your Speed, and once on each of your turns you can deal extra Radiant damage equal to your Proficiency Bonus to one target you damage with an attack or spell.',
          },
          {
            id: 'aas-rev-radiance',
            name: 'Inner Radiance (+PB Radiant)',
            description:
              'Searing light radiates from your eyes and mouth (Bright Light 10 ft, Dim Light +10 ft). At the end of each of your turns, each creature within 10 feet of you takes Radiant damage equal to your Proficiency Bonus, and once on each of your turns you can deal +PB Radiant damage to one target you damage with an attack or spell.',
          },
          {
            id: 'aas-rev-shroud',
            name: 'Necrotic Shroud (+PB Necrotic)',
            description:
              'Your eyes briefly become pools of darkness, and flightless wings sprout from your back. Creatures other than your allies within 10 feet of you must succeed on a Charisma saving throw (DC 8 + CHA mod + PB) or have the Frightened condition until the end of your next turn. Once on each of your turns you can deal +PB Necrotic damage to one target you damage with an attack or spell.',
          },
        ],
        description:
          "When you reach character level 3, you can transform as a Bonus Action using Heavenly Wings, Inner Radiance, or Necrotic Shroud (choose the option each time you transform). The transformation lasts for 1 minute or until you end it (no action required). Once on each of your turns before the transformation ends, you can deal extra damage equal to your Proficiency Bonus (Necrotic for Necrotic Shroud, or Radiant for Heavenly Wings and Inner Radiance) to one target when you deal damage to it with an attack or a spell. Once you transform, you can't do so again until you finish a Long Rest.",
        grants: [
          {
            id: 'g-aas-rev-act',
            kind: 'inline-action',
            level: 3,
            uses: { formula: '1', reset: 'long' },
            action: {
              name: 'Celestial Revelation (Transform 1 Min)',
              actionTime: 'bonus',
              ability: 'cha',
              proficient: true,
              description:
                'Transform for 1 minute into Heavenly Wings (Fly Speed = Speed), Inner Radiance (10-ft Bright Light + PB Radiant AoE at end of turn), or Necrotic Shroud (10-ft CHA save vs Frightened). Deal +PB Radiant/Necrotic damage once per turn on hit/spell (1/Long Rest).',
            },
          },
        ],
      },
    ],
  },

  // 2. Dragonborn (p. 187)
  {
    id: 'sp-dragonborn',
    name: 'Dragonborn',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Medium (5–7 ft)',
    speed: 30,
    darkvision: 60,
    description:
      'The ancestors of dragonborn hatched from the eggs of chromatic and metallic dragons. Dragonborn look like wingless, bipedal dragons—scaly, bright-eyed, and thick-boned with horns on their heads—and their coloration and other features are reminiscent of their draconic ancestors.',
    features: [
      {
        id: 'drg-breath',
        name: 'Draconic Ancestry, Breath Weapon & Damage Resistance',
        source: 'species',
        sourceLabel: 'Dragonborn',
        level: 1,
        usesFormula: 'PB',
        reset: 'long',
        tiers: [
          { level: 1, value: '1d10' },
          { level: 5, value: '2d10' },
          { level: 11, value: '3d10' },
          { level: 17, value: '4d10' },
        ],
        optionPrompt: 'Choose Draconic Ancestry (Determines Breath Weapon & Damage Resistance)',
        optionChoicesCount: 1,
        options: DRACONIC_ANCESTORS.map((da) => ({
          id: `drg-anc-${da.id}`,
          name: `${da.dragon} Dragon (${da.damageType})`,
          description: `You have Resistance to ${da.damageType} damage, and your Breath Weapon deals ${da.damageType} damage (15-ft Cone or 30-ft × 5-ft Line, DEX save vs DC 8 + CON + PB).`,
          resistances: [da.damageType],
          grants: [
            {
              id: `g-drg-bw-${da.id}`,
              kind: 'inline-action',
              uses: { formula: 'PB', reset: 'long' },
              action: {
                name: `Breath Weapon (${da.damageType} · 15-ft Cone / 30-ft Line)`,
                actionTime: 'action',
                range: '15-ft Cone or 30-ft Line',
                saveAbility: 'dex',
                damageDice: '1d10 (2d10 L5, 3d10 L11, 4d10 L17)',
                damageType: da.damageType.toLowerCase(),
                description: `Replace one of your attacks during the Attack action with an exhalation of ${da.damageType} energy in a 15-ft Cone or 30-ft Line (5 ft wide). Creatures in the area make a DEX save (DC 8 + CON mod + PB), taking 1d10 ${da.damageType} damage on a failed save (2d10 at L5, 3d10 at L11, 4d10 at L17) or half as much on a success (PB/Long Rest).`,
              },
            },
          ],
        })),
        description:
          'Choose your Draconic Ancestry from the Draconic Ancestors table. You have Resistance to the damage type determined by your Draconic Ancestry. When you take the Attack action on your turn, you can replace one of your attacks with an exhalation of magical energy in either a 15-foot Cone or a 30-foot Line that is 5 feet wide (choose the shape each time). Each creature in that area must make a Dexterity saving throw (DC 8 + CON mod + PB), taking 1d10 damage on a failed save or half on a success (increases to 2d10 at L5, 3d10 at L11, and 4d10 at L17). Usable PB times per Long Rest.',
      },
      {
        id: 'drg-darkvision',
        name: 'Darkvision',
        source: 'species',
        sourceLabel: 'Dragonborn',
        level: 1,
        reset: 'none',
        description: 'You have Darkvision with a range of 60 feet.',
      },
      {
        id: 'drg-flight',
        name: 'Draconic Flight',
        source: 'species',
        sourceLabel: 'Dragonborn',
        level: 5,
        usesFormula: '1',
        reset: 'long',
        description:
          "When you reach character level 5, you can channel draconic magic to give yourself temporary flight. As a Bonus Action, you sprout spectral wings on your back that last for 10 minutes or until you retract the wings (no action required) or have the Incapacitated condition. During that time, you have a Fly Speed equal to your Speed. Once you use this trait, you can't use it again until you finish a Long Rest.",
        grants: [
          {
            id: 'g-drg-flight-act',
            kind: 'inline-action',
            level: 5,
            uses: { formula: '1', reset: 'long' },
            action: {
              name: 'Draconic Flight (Fly Speed 10 Min)',
              actionTime: 'bonus',
              description:
                'Sprout spectral wings for 10 minutes, gaining a Fly Speed equal to your Speed (1/Long Rest).',
            },
          },
        ],
      },
    ],
  },

  // 3. Dwarf (p. 188)
  {
    id: 'sp-dwarf',
    name: 'Dwarf',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Medium (4–5 ft)',
    speed: 30,
    darkvision: 120,
    description:
      'Dwarves were raised from the earth in the elder days by a deity of the forge. Squat and often bearded, dwarves have an affinity for stone and metal and for living underground, resilient like the mountains with a life span of about 350 years.',
    features: [
      {
        id: 'dwf-darkvision',
        name: 'Darkvision',
        source: 'species',
        sourceLabel: 'Dwarf',
        level: 1,
        reset: 'none',
        description: 'You have Darkvision with a range of 120 feet.',
      },
      {
        id: 'dwf-resilience',
        name: 'Dwarven Resilience',
        source: 'species',
        sourceLabel: 'Dwarf',
        level: 1,
        reset: 'none',
        description:
          'You have Resistance to Poison damage. You also have Advantage on saving throws you make to avoid or end the Poisoned condition.',
      },
      {
        id: 'dwf-toughness',
        name: 'Dwarven Toughness',
        source: 'species',
        sourceLabel: 'Dwarf',
        level: 1,
        reset: 'none',
        description:
          'Your Hit Point maximum increases by 1, and it increases by 1 again whenever you gain a level.',
      },
      {
        id: 'dwf-stonecunning',
        name: 'Stonecunning',
        source: 'species',
        sourceLabel: 'Dwarf',
        level: 1,
        usesFormula: 'PB',
        reset: 'long',
        description:
          'As a Bonus Action, you gain Tremorsense with a range of 60 feet for 10 minutes. You must be on a stone surface or touching a stone surface to use this Tremorsense. The stone can be natural or worked. You can use this Bonus Action a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest.',
        grants: [
          {
            id: 'g-dwf-stonecunning',
            kind: 'inline-action',
            uses: { formula: 'PB', reset: 'long' },
            action: {
              name: 'Stonecunning (Tremorsense 60 ft · 10 Min)',
              actionTime: 'bonus',
              range: '60 ft',
              description:
                'While on or touching a natural or worked stone surface, gain Tremorsense with a range of 60 feet for 10 minutes (PB/Long Rest).',
            },
          },
        ],
      },
    ],
  },

  // 4. Elf (pp. 189–190)
  {
    id: 'sp-elf',
    name: 'Elf',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Medium (5–6 ft)',
    speed: 30,
    darkvision: 60,
    description:
      'Created by the god Corellon, elves are magical people with pointed ears who live for around 750 years and enter a conscious meditation called Trance instead of sleeping. Environments subtly transform elves into Drow, High Elves, and Wood Elves.',
    features: [
      {
        id: 'elf-darkvision',
        name: 'Darkvision',
        source: 'species',
        sourceLabel: 'Elf',
        level: 1,
        reset: 'none',
        description: 'You have Darkvision with a range of 60 feet (increases to 120 feet for Drow).',
      },
      {
        id: 'elf-lineage',
        name: 'Elven Lineage',
        source: 'species',
        sourceLabel: 'Elf',
        level: 1,
        reset: 'none',
        description:
          'Choose a lineage from the Elven Lineages table. You gain the level 1 benefit of that lineage, and at character levels 3 and 5 you learn a higher-level spell that is always prepared and can be cast once without a spell slot per Long Rest (or with spell slots). Intelligence, Wisdom, or Charisma is your spellcasting ability.',
        optionPrompt: 'Choose Elven Lineage',
        optionChoicesCount: 1,
        options: [
          {
            id: 'elf-drow',
            name: 'Drow',
            description:
              'The range of your Darkvision increases to 120 feet. You also know the *Dancing Lights* cantrip. At Level 3 you learn *Faerie Fire*, and at Level 5 you learn *Darkness* (each always prepared and castable 1/Long Rest without a spell slot).',
            grants: [
              { id: 'g-elf-drow-c', kind: 'spell', librarySpellId: 'dancing-lights', alwaysPrepared: true, level: 1 },
              { id: 'g-elf-drow-3', kind: 'spell', librarySpellId: 'faerie-fire', alwaysPrepared: true, level: 3, uses: { formula: '1', reset: 'long' } },
              { id: 'g-elf-drow-5', kind: 'spell', librarySpellId: 'darkness', alwaysPrepared: true, level: 5, uses: { formula: '1', reset: 'long' } },
            ],
          },
          {
            id: 'elf-high',
            name: 'High Elf',
            description:
              'You know the *Prestidigitation* cantrip (whenever you finish a Long Rest, you can replace that cantrip with a different cantrip from the Wizard spell list). At Level 3 you learn *Detect Magic*, and at Level 5 you learn *Misty Step* (each always prepared and castable 1/Long Rest without a spell slot).',
            grants: [
              {
                id: 'g-elf-high-c',
                kind: 'spell-choice',
                chosenSpellId: 'prestidigitation',
                constraints: { minLevel: 0, maxLevel: 0, classes: ['Wizard'] },
                alwaysPrepared: true,
                level: 1,
              },
              { id: 'g-elf-high-3', kind: 'spell', librarySpellId: 'detect-magic', alwaysPrepared: true, level: 3, uses: { formula: '1', reset: 'long' } },
              { id: 'g-elf-high-5', kind: 'spell', librarySpellId: 'misty-step', alwaysPrepared: true, level: 5, uses: { formula: '1', reset: 'long' } },
            ],
          },
          {
            id: 'elf-wood',
            name: 'Wood Elf',
            description:
              'Your Speed increases to 35 feet (+5 ft). You also know the *Druidcraft* cantrip. At Level 3 you learn *Longstrider*, and at Level 5 you learn *Pass without Trace* (each always prepared and castable 1/Long Rest without a spell slot).',
            grants: [
              { id: 'g-elf-wood-spd', kind: 'bonus', target: { type: 'scalar', key: 'speed' }, value: 5, level: 1 },
              { id: 'g-elf-wood-c', kind: 'spell', librarySpellId: 'druidcraft', alwaysPrepared: true, level: 1 },
              { id: 'g-elf-wood-3', kind: 'spell', librarySpellId: 'longstrider', alwaysPrepared: true, level: 3, uses: { formula: '1', reset: 'long' } },
              { id: 'g-elf-wood-5', kind: 'spell', librarySpellId: 'pass-without-trace', alwaysPrepared: true, level: 5, uses: { formula: '1', reset: 'long' } },
            ],
          },
        ],
      },
      {
        id: 'elf-fey-ancestry',
        name: 'Fey Ancestry',
        source: 'species',
        sourceLabel: 'Elf',
        level: 1,
        reset: 'none',
        description:
          'You have Advantage on saving throws you make to avoid or end the Charmed condition.',
      },
      {
        id: 'elf-keen-senses',
        name: 'Keen Senses',
        source: 'species',
        sourceLabel: 'Elf',
        level: 1,
        reset: 'none',
        optionPrompt: 'Choose Keen Senses Skill Proficiency (Insight, Perception, or Survival)',
        optionChoicesCount: 1,
        options: [
          { id: 'elf-ks-insight', name: 'Insight', description: 'Gain proficiency in the Insight skill.', skillProficiencies: ['insight'] },
          { id: 'elf-ks-perception', name: 'Perception', description: 'Gain proficiency in the Perception skill.', skillProficiencies: ['perception'] },
          { id: 'elf-ks-survival', name: 'Survival', description: 'Gain proficiency in the Survival skill.', skillProficiencies: ['survival'] },
        ],
        description: 'You have proficiency in the Insight, Perception, or Survival skill.',
      },
      {
        id: 'elf-trance',
        name: 'Trance',
        source: 'species',
        sourceLabel: 'Elf',
        level: 1,
        reset: 'none',
        description:
          "You don't need to sleep, and magic can't put you to sleep. You can finish a Long Rest in 4 hours if you spend those hours in a trancelike meditation, during which you retain consciousness.",
      },
    ],
  },

  // 5. Gnome (p. 191)
  {
    id: 'sp-gnome',
    name: 'Gnome',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Small (3–4 ft)',
    speed: 30,
    darkvision: 60,
    description:
      'Gnomes are magical folk created by gods of invention, illusions, and life underground. Petite folk with big eyes and pointed ears who live around 425 years, what they lacked in size they made up for in cleverness.',
    features: [
      {
        id: 'gnm-darkvision',
        name: 'Darkvision',
        source: 'species',
        sourceLabel: 'Gnome',
        level: 1,
        reset: 'none',
        description: 'You have Darkvision with a range of 60 feet.',
      },
      {
        id: 'gnm-cunning',
        name: 'Gnomish Cunning',
        source: 'species',
        sourceLabel: 'Gnome',
        level: 1,
        reset: 'none',
        description:
          'You have Advantage on Intelligence, Wisdom, and Charisma saving throws.',
      },
      {
        id: 'gnm-lineage',
        name: 'Gnomish Lineage',
        source: 'species',
        sourceLabel: 'Gnome',
        level: 1,
        reset: 'none',
        description:
          'Choose Forest Gnome or Rock Gnome. Intelligence, Wisdom, or Charisma is your spellcasting ability for the spells you cast with this trait.',
        optionPrompt: 'Choose Gnomish Lineage',
        optionChoicesCount: 1,
        options: [
          {
            id: 'gnm-forest',
            name: 'Forest Gnome',
            description:
              'You know the *Minor Illusion* cantrip. You also always have the *Speak with Animals* spell prepared. You can cast it without a spell slot a number of times equal to your Proficiency Bonus per Long Rest, and can also use any spell slots you have to cast it.',
            grants: [
              { id: 'g-gnm-for-mi', kind: 'spell', librarySpellId: 'minor-illusion', alwaysPrepared: true, level: 1 },
              { id: 'g-gnm-for-swa', kind: 'spell', librarySpellId: 'speak-with-animals', alwaysPrepared: true, level: 1, uses: { formula: 'PB', reset: 'long' } },
            ],
          },
          {
            id: 'gnm-rock',
            name: 'Rock Gnome',
            description:
              'You know the *Mending* and *Prestidigitation* cantrips. In addition, you can spend 10 minutes casting *Prestidigitation* to create a Tiny clockwork device (AC 5, 1 HP), such as a toy, fire starter, or music box, which produces one chosen effect from *Prestidigitation* when activated with a touch as a Bonus Action (up to 3 devices at a time, lasting 8 hours).',
            grants: [
              { id: 'g-gnm-rck-mnd', kind: 'spell', librarySpellId: 'mending', alwaysPrepared: true, level: 1 },
              { id: 'g-gnm-rck-prs', kind: 'spell', librarySpellId: 'prestidigitation', alwaysPrepared: true, level: 1 },
              {
                id: 'g-gnm-rck-device',
                kind: 'inline-action',
                action: {
                  name: 'Activate Clockwork Device (Touch)',
                  actionTime: 'bonus',
                  range: 'Touch',
                  description:
                    'Touch one of your Tiny Rock Gnome clockwork devices (up to 3 active at a time, lasting 8 hours) to produce its preset Prestidigitation effect.',
                },
              },
            ],
          },
        ],
      },
    ],
  },

  // 6. Goliath (p. 192)
  {
    id: 'sp-goliath',
    name: 'Goliath',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Medium (7–8 ft)',
    speed: 35,
    description:
      "Towering over most folk, goliaths are distant descendants of giants. Each goliath bears the favors of the first giants—favors that manifest in various supernatural boons, including the ability to quickly grow and temporarily approach the height of goliaths' gigantic kin.",
    features: [
      {
        id: 'gol-giant',
        name: 'Giant Ancestry',
        source: 'species',
        sourceLabel: 'Goliath',
        level: 1,
        usesFormula: 'PB',
        reset: 'long',
        optionPrompt: 'Choose Giant Ancestry Supernatural Boon (PB uses / Long Rest)',
        optionChoicesCount: 1,
        options: [
          {
            id: 'gol-cloud',
            name: "Cloud's Jaunt (Cloud Giant)",
            description:
              'As a Bonus Action, you magically teleport up to 30 feet to an unoccupied space you can see (PB/Long Rest).',
            grants: [
              {
                id: 'g-gol-cloud-act',
                kind: 'inline-action',
                uses: { formula: 'PB', reset: 'long' },
                action: {
                  name: "Cloud's Jaunt (Teleport 30 ft)",
                  actionTime: 'bonus',
                  range: '30 ft',
                  description:
                    'Magically teleport up to 30 feet to an unoccupied space you can see (PB/Long Rest).',
                },
              },
            ],
          },
          {
            id: 'gol-fire',
            name: "Fire's Burn (Fire Giant)",
            description:
              'When you hit a target with an attack roll and deal damage to it, you can also deal 1d10 Fire damage to that target (PB/Long Rest).',
            grants: [
              {
                id: 'g-gol-fire-act',
                kind: 'inline-action',
                uses: { formula: 'PB', reset: 'long' },
                action: {
                  name: "Fire's Burn (+1d10 Fire on Hit)",
                  actionTime: 'free',
                  damageDice: '1d10',
                  damageType: 'fire',
                  description:
                    'When you hit a target with an attack roll and deal damage to it, deal an extra 1d10 Fire damage to that target (PB/Long Rest).',
                },
              },
            ],
          },
          {
            id: 'gol-frost',
            name: "Frost's Chill (Frost Giant)",
            description:
              'When you hit a target with an attack roll and deal damage to it, you can also deal 1d6 Cold damage to that target and reduce its Speed by 10 feet until the start of your next turn (PB/Long Rest).',
            grants: [
              {
                id: 'g-gol-frost-act',
                kind: 'inline-action',
                uses: { formula: 'PB', reset: 'long' },
                action: {
                  name: "Frost's Chill (+1d6 Cold & -10 ft Speed on Hit)",
                  actionTime: 'free',
                  damageDice: '1d6',
                  damageType: 'cold',
                  description:
                    'When you hit a target with an attack roll and deal damage to it, deal an extra 1d6 Cold damage and reduce its Speed by 10 feet until the start of your next turn (PB/Long Rest).',
                },
              },
            ],
          },
          {
            id: 'gol-hill',
            name: "Hill's Tumble (Hill Giant)",
            description:
              'When you hit a Large or smaller creature with an attack roll and deal damage to it, you can give that target the Prone condition (PB/Long Rest).',
            grants: [
              {
                id: 'g-gol-hill-act',
                kind: 'inline-action',
                uses: { formula: 'PB', reset: 'long' },
                action: {
                  name: "Hill's Tumble (Knock Prone on Hit)",
                  actionTime: 'free',
                  description:
                    'When you hit a Large or smaller creature with an attack roll and deal damage to it, give that target the Prone condition (PB/Long Rest).',
                },
              },
            ],
          },
          {
            id: 'gol-stone',
            name: "Stone's Endurance (Stone Giant)",
            description:
              'When you take damage, you can take a Reaction to roll 1d12. Add your Constitution modifier to the number rolled and reduce the damage by that total (PB/Long Rest).',
            grants: [
              {
                id: 'g-gol-stone-act',
                kind: 'inline-action',
                uses: { formula: 'PB', reset: 'long' },
                action: {
                  name: "Stone's Endurance (Reduce Damage by 1d12 + CON)",
                  actionTime: 'reaction',
                  damageDice: '1d12+CON',
                  description:
                    'When you take damage, roll 1d12 + CON modifier and reduce the damage by that total (PB/Long Rest).',
                },
              },
            ],
          },
          {
            id: 'gol-storm',
            name: "Storm's Thunder (Storm Giant)",
            description:
              'When you take damage from a creature within 60 feet of you, you can take a Reaction to deal 1d8 Thunder damage to that creature (PB/Long Rest).',
            grants: [
              {
                id: 'g-gol-storm-act',
                kind: 'inline-action',
                uses: { formula: 'PB', reset: 'long' },
                action: {
                  name: "Storm's Thunder (1d8 Thunder Retaliation)",
                  actionTime: 'reaction',
                  range: '60 ft',
                  damageDice: '1d8',
                  damageType: 'thunder',
                  description:
                    'When you take damage from a creature within 60 feet of you, take a Reaction to deal 1d8 Thunder damage to that creature (PB/Long Rest).',
                },
              },
            ],
          },
        ],
        description:
          'You are descended from Giants. Choose one supernatural boon from your ancestry (Cloud\'s Jaunt, Fire\'s Burn, Frost\'s Chill, Hill\'s Tumble, Stone\'s Endurance, or Storm\'s Thunder); you can use the chosen benefit a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest.',
      },
      {
        id: 'gol-large',
        name: 'Large Form',
        source: 'species',
        sourceLabel: 'Goliath',
        level: 5,
        usesFormula: '1',
        reset: 'long',
        description:
          "Starting at character level 5, you can change your size to Large as a Bonus Action if you're in a big enough space. This transformation lasts for 10 minutes or until you end it (no action required). For that duration, you have Advantage on Strength checks, and your Speed increases by 10 feet. Once you use this trait, you can't use it again until you finish a Long Rest.",
        grants: [
          {
            id: 'g-gol-large-act',
            kind: 'inline-action',
            level: 5,
            uses: { formula: '1', reset: 'long' },
            action: {
              name: 'Large Form (Size Large · +10 ft Speed · STR Adv)',
              actionTime: 'bonus',
              description:
                'Change your size to Large for 10 minutes: gain Advantage on Strength checks and +10 ft Speed (1/Long Rest).',
            },
          },
        ],
      },
      {
        id: 'gol-powerful-build',
        name: 'Powerful Build',
        source: 'species',
        sourceLabel: 'Goliath',
        level: 1,
        reset: 'none',
        description:
          'You have Advantage on any saving throw you make to end the Grappled condition. You also count as one size larger when determining your carrying capacity.',
      },
    ],
  },

  // 7. Halfling (p. 193)
  {
    id: 'sp-halfling',
    name: 'Halfling',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Small (2–3 ft)',
    speed: 30,
    description:
      'Cherished and guided by gods who value life, home, and hearth, halflings possess a brave and adventurous spirit and the storied "luck of the halflings," allowing them to slip through tight spaces and crowds unnoticed.',
    features: [
      {
        id: 'hlf-brave',
        name: 'Brave',
        source: 'species',
        sourceLabel: 'Halfling',
        level: 1,
        reset: 'none',
        description:
          'You have Advantage on saving throws you make to avoid or end the Frightened condition.',
      },
      {
        id: 'hlf-nimbleness',
        name: 'Halfling Nimbleness',
        source: 'species',
        sourceLabel: 'Halfling',
        level: 1,
        reset: 'none',
        description:
          "You can move through the space of any creature that is a size larger than you, but you can't stop in the same space.",
      },
      {
        id: 'hlf-luck',
        name: 'Luck',
        source: 'species',
        sourceLabel: 'Halfling',
        level: 1,
        reset: 'none',
        description:
          'When you roll a 1 on the d20 of a D20 Test, you can reroll the die, and you must use the new roll.',
      },
      {
        id: 'hlf-naturally-stealthy',
        name: 'Naturally Stealthy',
        source: 'species',
        sourceLabel: 'Halfling',
        level: 1,
        reset: 'none',
        description:
          'You can take the Hide action even when you are obscured only by a creature that is at least one size larger than you.',
      },
    ],
  },

  // 8. Human (p. 194)
  {
    id: 'sp-human',
    name: 'Human',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Medium (4–7 ft) or Small (2–4 ft)',
    speed: 30,
    description:
      'Found throughout the multiverse, humans are as varied as they are numerous, and they endeavor to achieve as much as they can in the years they are given. Their ambition and resourcefulness are commended, respected, and feared on many worlds.',
    features: [
      {
        id: 'hum-resourceful',
        name: 'Resourceful',
        source: 'species',
        sourceLabel: 'Human',
        level: 1,
        reset: 'none',
        description: 'You gain Heroic Inspiration whenever you finish a Long Rest.',
      },
      {
        id: 'hum-skillful',
        name: 'Skillful',
        source: 'species',
        sourceLabel: 'Human',
        level: 1,
        reset: 'none',
        optionPrompt: 'Choose Skillful Proficiency (1 Skill of Choice)',
        optionChoicesCount: 1,
        options: SPECIES_SKILL_CHOICE_OPTIONS.map((sk) => ({
          id: `hum-sk-${sk.id}`,
          name: sk.name,
          description: `Gain proficiency in the ${sk.name} skill.`,
          skillProficiencies: [sk.id],
        })),
        description: 'You gain proficiency in one skill of your choice.',
      },
      {
        id: 'hum-versatile',
        name: 'Versatile',
        source: 'species',
        sourceLabel: 'Human',
        level: 1,
        reset: 'none',
        optionPrompt: 'Choose Versatile Origin Feat (Skilled is recommended)',
        optionChoicesCount: 1,
        options: [
          {
            id: 'hum-of-skilled',
            name: 'Skilled (Recommended)',
            description: 'You gain proficiency in any combination of three skills or tools of your choice.',
          },
          {
            id: 'hum-of-alert',
            name: 'Alert',
            description:
              'Add your Proficiency Bonus to Initiative rolls, and immediately after rolling Initiative you can swap Initiative with a willing ally.',
            grants: [{ id: 'g-feat-alert', kind: 'bonus', target: { type: 'scalar', key: 'initiative' }, value: 2 }],
          },
          {
            id: 'hum-of-crafter',
            name: 'Crafter',
            description:
              "Gain proficiency with three Artisan's Tools, a 20% discount on nonmagical items, and Fast Crafting on a Long Rest.",
          },
          {
            id: 'hum-of-healer',
            name: 'Healer',
            description:
              "Use a Healer's Kit as a Utilize action to let a creature spend 1 Hit Die + PB, and reroll 1s on healing dice.",
            grants: SEED_FEATS_2024.find((f) => f.id === 'feat-healer')?.grants,
          },
          {
            id: 'hum-of-lucky',
            name: 'Lucky',
            description:
              'You have Luck Points equal to your Proficiency Bonus (regained on a Long Rest). Spend 1 Luck Point to gain Advantage on a D20 Test or impose Disadvantage on an attack roll against you.',
          },
          {
            id: 'hum-of-mi-cleric',
            name: 'Magic Initiate (Cleric)',
            description:
              'Learn two Cleric cantrips and one Level 1 Cleric spell (always prepared, castable 1/Long Rest without a spell slot).',
            grants: [
              { id: 'g-hum-mic-c1', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Cleric'] }, alwaysPrepared: true },
              { id: 'g-hum-mic-c2', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Cleric'] }, alwaysPrepared: true },
              { id: 'g-hum-mic-l1', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, classes: ['Cleric'] }, alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
            ],
          },
          {
            id: 'hum-of-mi-druid',
            name: 'Magic Initiate (Druid)',
            description:
              'Learn two Druid cantrips and one Level 1 Druid spell (always prepared, castable 1/Long Rest without a spell slot).',
            grants: [
              { id: 'g-hum-mid-c1', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Druid'] }, alwaysPrepared: true },
              { id: 'g-hum-mid-c2', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Druid'] }, alwaysPrepared: true },
              { id: 'g-hum-mid-l1', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, classes: ['Druid'] }, alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
            ],
          },
          {
            id: 'hum-of-mi-wizard',
            name: 'Magic Initiate (Wizard)',
            description:
              'Learn two Wizard cantrips and one Level 1 Wizard spell (always prepared, castable 1/Long Rest without a spell slot).',
            grants: [
              { id: 'g-hum-miw-c1', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Wizard'] }, alwaysPrepared: true },
              { id: 'g-hum-miw-c2', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Wizard'] }, alwaysPrepared: true },
              { id: 'g-hum-miw-l1', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, classes: ['Wizard'] }, alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
            ],
          },
          {
            id: 'hum-of-musician',
            name: 'Musician',
            description:
              'Gain proficiency with three Musical Instruments and play an Encouraging Song after a Short or Long Rest to grant Heroic Inspiration to up to PB allies.',
          },
          {
            id: 'hum-of-savage-attacker',
            name: 'Savage Attacker',
            description:
              'Once per turn when you hit a target with a weapon, roll the weapon\'s damage dice twice and use either roll.',
          },
          {
            id: 'hum-of-tavern-brawler',
            name: 'Tavern Brawler',
            description:
              'Enhanced Unarmed Strike (1d4 + STR Bludgeoning), reroll 1s on Unarmed Strike damage, proficiency with Improvised Weapons, and push 5 ft once per turn.',
          },
          {
            id: 'hum-of-tough',
            name: 'Tough',
            description:
              'Your Hit Point maximum increases by an amount equal to twice your character level.',
          },
        ],
        description:
          'You gain an Origin feat of your choice (see chapter 5). Skilled is recommended.',
      },
    ],
  },

  // 9. Orc (p. 195)
  {
    id: 'sp-orc',
    name: 'Orc',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Medium (6–7 ft)',
    speed: 30,
    darkvision: 120,
    description:
      'Orcs trace their creation to Gruumsh, a powerful god who roamed the wide open spaces of the Material Plane and equipped his children with gifts of endurance, determination, and the ability to see in darkness.',
    features: [
      {
        id: 'orc-rush',
        name: 'Adrenaline Rush',
        source: 'species',
        sourceLabel: 'Orc',
        level: 1,
        usesFormula: 'PB',
        reset: 'short',
        description:
          'You can take the Dash action as a Bonus Action. When you do so, you gain a number of Temporary Hit Points equal to your Proficiency Bonus. You can use this trait a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Short or Long Rest.',
        grants: [
          {
            id: 'g-orc-rush-act',
            kind: 'inline-action',
            uses: { formula: 'PB', reset: 'short' },
            action: {
              name: 'Adrenaline Rush (Dash + PB Temp HP)',
              actionTime: 'bonus',
              description:
                'Take the Dash action as a Bonus Action and gain Temporary Hit Points equal to your Proficiency Bonus (PB/Short or Long Rest).',
            },
          },
        ],
      },
      {
        id: 'orc-darkvision',
        name: 'Darkvision',
        source: 'species',
        sourceLabel: 'Orc',
        level: 1,
        reset: 'none',
        description: 'You have Darkvision with a range of 120 feet.',
      },
      {
        id: 'orc-endurance',
        name: 'Relentless Endurance',
        source: 'species',
        sourceLabel: 'Orc',
        level: 1,
        usesFormula: '1',
        reset: 'long',
        description:
          "When you are reduced to 0 Hit Points but not killed outright, you can drop to 1 Hit Point instead. Once you use this trait, you can't do so again until you finish a Long Rest.",
        grants: [
          {
            id: 'g-orc-endurance-act',
            kind: 'inline-action',
            uses: { formula: '1', reset: 'long' },
            action: {
              name: 'Relentless Endurance (Drop to 1 HP)',
              actionTime: 'reaction',
              description:
                'When you are reduced to 0 Hit Points but not killed outright, drop to 1 Hit Point instead (1/Long Rest).',
            },
          },
        ],
      },
    ],
  },

  // 10. Tiefling (pp. 196–197)
  {
    id: 'sp-tiefling',
    name: 'Tiefling',
    builtin: true,
    creatureType: 'Humanoid',
    size: 'Medium (4–7 ft) or Small (3–4 ft)',
    speed: 30,
    darkvision: 60,
    description:
      'Tieflings are either born in the Lower Planes or have fiendish ancestors who originated there. Linked by blood to a devil, a demon, or some other Fiend, tieflings carry an Abyssal, Chthonic, or Infernal fiendish legacy.',
    features: [
      {
        id: 'tfl-darkvision',
        name: 'Darkvision',
        source: 'species',
        sourceLabel: 'Tiefling',
        level: 1,
        reset: 'none',
        description: 'You have Darkvision with a range of 60 feet.',
      },
      {
        id: 'tfl-legacy',
        name: 'Fiendish Legacy',
        source: 'species',
        sourceLabel: 'Tiefling',
        level: 1,
        reset: 'none',
        description:
          'Choose a legacy from the Fiendish Legacies table (Abyssal, Chthonic, or Infernal). You gain the level 1 benefit of the chosen legacy, and at character levels 3 and 5 you learn a higher-level spell that is always prepared and can be cast once without a spell slot per Long Rest (or using spell slots). Intelligence, Wisdom, or Charisma is your spellcasting ability.',
        optionPrompt: 'Choose Fiendish Legacy',
        optionChoicesCount: 1,
        options: [
          {
            id: 'tfl-abyssal',
            name: 'Abyssal Legacy (Poison · Poison Spray / Ray of Sickness / Hold Person)',
            description:
              'You have Resistance to Poison damage and know the *Poison Spray* cantrip. At Level 3 you always have *Ray of Sickness* prepared, and at Level 5 you always have *Hold Person* prepared (each castable 1/Long Rest without a spell slot).',
            resistances: ['Poison'],
            grants: [
              { id: 'g-tfl-ab-c', kind: 'spell', librarySpellId: 'poison-spray', alwaysPrepared: true, level: 1 },
              { id: 'g-tfl-ab-3', kind: 'spell', librarySpellId: 'ray-of-sickness', alwaysPrepared: true, level: 3, uses: { formula: '1', reset: 'long' } },
              { id: 'g-tfl-ab-5', kind: 'spell', librarySpellId: 'hold-person', alwaysPrepared: true, level: 5, uses: { formula: '1', reset: 'long' } },
            ],
          },
          {
            id: 'tfl-chthonic',
            name: 'Chthonic Legacy (Necrotic · Chill Touch / False Life / Ray of Enfeeblement)',
            description:
              'You have Resistance to Necrotic damage and know the *Chill Touch* cantrip. At Level 3 you always have *False Life* prepared, and at Level 5 you always have *Ray of Enfeeblement* prepared (each castable 1/Long Rest without a spell slot).',
            resistances: ['Necrotic'],
            grants: [
              { id: 'g-tfl-ch-c', kind: 'spell', librarySpellId: 'chill-touch', alwaysPrepared: true, level: 1 },
              { id: 'g-tfl-ch-3', kind: 'spell', librarySpellId: 'false-life', alwaysPrepared: true, level: 3, uses: { formula: '1', reset: 'long' } },
              { id: 'g-tfl-ch-5', kind: 'spell', librarySpellId: 'ray-of-enfeeblement', alwaysPrepared: true, level: 5, uses: { formula: '1', reset: 'long' } },
            ],
          },
          {
            id: 'tfl-infernal',
            name: 'Infernal Legacy (Fire · Fire Bolt / Hellish Rebuke / Darkness)',
            description:
              'You have Resistance to Fire damage and know the *Fire Bolt* cantrip. At Level 3 you always have *Hellish Rebuke* prepared, and at Level 5 you always have *Darkness* prepared (each castable 1/Long Rest without a spell slot).',
            resistances: ['Fire'],
            grants: [
              { id: 'g-tfl-in-c', kind: 'spell', librarySpellId: 'fire-bolt', alwaysPrepared: true, level: 1 },
              { id: 'g-tfl-in-3', kind: 'spell', librarySpellId: 'hellish-rebuke', alwaysPrepared: true, level: 3, uses: { formula: '1', reset: 'long' } },
              { id: 'g-tfl-in-5', kind: 'spell', librarySpellId: 'darkness', alwaysPrepared: true, level: 5, uses: { formula: '1', reset: 'long' } },
            ],
          },
        ],
      },
      {
        id: 'tfl-otherworldly-presence',
        name: 'Otherworldly Presence',
        source: 'species',
        sourceLabel: 'Tiefling',
        level: 1,
        reset: 'none',
        description:
          'You know the *Thaumaturgy* cantrip. When you cast it with this trait, the spell uses the same spellcasting ability you use for your Fiendish Legacy trait.',
        grants: [
          { id: 'g-tfl-thaum', kind: 'spell', librarySpellId: 'thaumaturgy', alwaysPrepared: true, level: 1 },
        ],
      },
    ],
  },
];

export const ARTISAN_TOOLS_2024: string[] = [
  "Alchemist's Supplies",
  "Brewer's Supplies",
  "Calligrapher's Supplies",
  "Carpenter's Tools",
  "Cartographer's Tools",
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
];

export const MUSICAL_INSTRUMENTS_2024: string[] = [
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
];

export const GAMING_SETS_2024: string[] = [
  'Dice Set',
  'Dragonchess Set',
  'Playing Card Set',
  'Three-Dragon Ante Set',
];

export const getToolChoicesForCategory = (
  category?: 'artisan' | 'musical' | 'gaming',
): string[] => {
  if (category === 'artisan') return ARTISAN_TOOLS_2024;
  if (category === 'musical') return MUSICAL_INSTRUMENTS_2024;
  if (category === 'gaming') return GAMING_SETS_2024;
  return [];
};

export const SEED_BACKGROUNDS: BackgroundEntry[] = [
  {
    id: 'bg-acolyte',
    name: 'Acolyte',
    builtin: true,
    abilities: ['int', 'wis', 'cha'],
    featName: 'Magic Initiate (Cleric)',
    skills: ['insight', 'religion'],
    toolProficiency: "Calligrapher's Supplies",
    equipmentOptionA: {
      label: "(A) Calligrapher's Supplies, Book (prayers), Holy Symbol, Parchment (10 sheets), Robe, 8 GP",
      gp: 8,
      items: [
        { name: "Calligrapher's Supplies", qty: 1, weight: 5, description: 'Used to write text with impressive flourishes that guard against forgery.' },
        { name: 'Book (prayers)', qty: 1, weight: 5, description: 'A bound volume of sacred prayers and devotional rites.' },
        { name: 'Holy Symbol', qty: 1, weight: 1, description: 'A sacred emblem representing a deity or pantheon; can be used as a Divine Spellcasting Focus.' },
        { name: 'Parchment (sheet)', qty: 10, weight: 0, description: 'Sheets of parchment suitable for scribing.' },
        { name: 'Robe', qty: 1, weight: 4, description: 'Traditional vestments or ceremonial robe.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      "You devoted yourself to service in a temple, either nestled in a town or secluded in a sacred grove. There you performed rites in honor of a god or pantheon. You served under a priest and studied religion. Thanks to your priest's instruction and your own devotion, you also learned how to channel a modicum of divine power in service to your place of worship and the people who prayed there.",
    features: [
      {
        id: 'bg-f-acolyte',
        name: 'Origin Feat: Magic Initiate (Cleric)',
        source: 'background',
        sourceLabel: 'Acolyte',
        reset: 'none',
        description:
          '• *Two Cantrips:* You learn two cantrips of your choice from the Cleric spell list (choose Intelligence, Wisdom, or Charisma as your spellcasting ability).\n• *Level 1 Spell:* Choose a level 1 spell from the Cleric spell list. You always have that spell prepared. You can cast it once without a spell slot, regaining the ability to cast it in that way when you finish a Long Rest. You can also cast the spell using any spell slots you have.',
        grants: [
          { id: 'g-bg-aco-c1', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Cleric'] }, alwaysPrepared: true },
          { id: 'g-bg-aco-c2', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Cleric'] }, alwaysPrepared: true },
          { id: 'g-bg-aco-l1', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, classes: ['Cleric'] }, alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
        ],
      },
    ],
  },
  {
    id: 'bg-artisan',
    name: 'Artisan',
    builtin: true,
    abilities: ['str', 'dex', 'int'],
    featName: 'Crafter',
    skills: ['investigation', 'persuasion'],
    toolProficiency: "Choose one kind of Artisan's Tools",
    toolChoiceCategory: 'artisan',
    equipmentOptionA: {
      label: "(A) Artisan's Tools (same as above), 2 Pouches, Traveler's Clothes, 32 GP",
      gp: 32,
      items: [
        { name: "Artisan's Tools", qty: 1, weight: 5, useChosenTool: true, toolChoiceCategory: 'artisan', description: "A set of Artisan's Tools matching your background tool proficiency." },
        { name: 'Pouch', qty: 2, weight: 1, description: 'A cloth or leather pouch that can hold up to 6 pounds (or 1/5 cubic foot) of gear.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      "You began mopping floors and scrubbing counters in an artisan's workshop for a few coppers per day as soon as you were strong enough to carry a bucket. When you were old enough to apprentice, you learned to create basic crafts of your own, as well as how to sweet-talk the occasional demanding customer. Your trade has also given you a keen eye for detail.",
    features: [
      {
        id: 'bg-f-artisan',
        name: 'Origin Feat: Crafter',
        source: 'background',
        sourceLabel: 'Artisan',
        reset: 'none',
        optionPrompt: "Choose 3 Artisan's Tools",
        optionChoicesCount: 3,
        options: SEED_FEATS_2024.find((f) => f.id === 'feat-crafter')?.options,
        description:
          "• *Tool Proficiency:* You gain proficiency with three different Artisan's Tools of your choice from the Fast Crafting table.\n• *Discount:* Whenever you buy a nonmagical item, you receive a 20 percent discount on it.\n• *Fast Crafting:* When you finish a Long Rest, you can craft one piece of gear from the Fast Crafting table, provided you have the Artisan's Tools associated with that item and have proficiency with those tools. The item lasts until you finish another Long Rest.",
      },
    ],
  },
  {
    id: 'bg-charlatan',
    name: 'Charlatan',
    builtin: true,
    abilities: ['dex', 'con', 'cha'],
    featName: 'Skilled',
    skills: ['deception', 'sleight-of-hand'],
    extraAnySkills: 3,
    toolProficiency: 'Forgery Kit',
    equipmentOptionA: {
      label: '(A) Forgery Kit, Costume, Fine Clothes, 15 GP',
      gp: 15,
      items: [
        { name: 'Forgery Kit', qty: 1, weight: 5, description: 'Inks, parchment, seals, and tools used to duplicate documents and handwriting.' },
        { name: 'Costume', qty: 1, weight: 4, description: 'A set of theatrical or disguise attire.' },
        { name: 'Fine Clothes', qty: 1, weight: 6, description: 'Well-tailored garments suited for high society.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'Once you were old enough to order an ale, you soon had a favorite stool in every tavern within ten miles of where you were born. As you traveled the circuit from public house to watering hole, you learned to prey on unfortunates who were in the market for a comforting lie or two—perhaps a sham potion or forged ancestry records.',
    features: [
      {
        id: 'bg-f-charlatan',
        name: 'Origin Feat: Skilled',
        source: 'background',
        sourceLabel: 'Charlatan',
        reset: 'none',
        optionPrompt: 'Choose 3 Skills or Tools',
        optionChoicesCount: 3,
        options: SEED_FEATS_2024.find((f) => f.id === 'feat-skilled')?.options,
        description:
          'You gain proficiency in any combination of three skills or tools of your choice.',
      },
    ],
  },
  {
    id: 'bg-criminal',
    name: 'Criminal',
    builtin: true,
    abilities: ['dex', 'con', 'int'],
    featName: 'Alert',
    skills: ['sleight-of-hand', 'stealth'],
    toolProficiency: "Thieves' Tools",
    equipmentOptionA: {
      label: "(A) 2 Daggers, Thieves' Tools, Crowbar, 2 Pouches, Traveler's Clothes, 16 GP",
      gp: 16,
      items: [
        {
          name: 'Dagger',
          qty: 2,
          weight: 1,
          notes: 'Finesse, Light, Thrown (20/60) · Nick',
          description: 'A balanced simple blade that can be wielded in close quarters or thrown. Mastery: Nick.',
          weapon: { ability: 'dex', damageDice: '1d4', damageType: 'piercing', proficient: true, masteryId: 'nick', rangeNormal: 20, rangeLong: 60 },
        },
        { name: "Thieves' Tools", qty: 1, weight: 1, description: 'Lockpicks, a small file, pliers, and a mirror used to pick locks and disarm traps.' },
        { name: 'Crowbar', qty: 1, weight: 5, description: "Using a Crowbar grants Advantage on Strength checks where the Crowbar's leverage can be applied." },
        { name: 'Pouch', qty: 2, weight: 1, description: 'A cloth or leather pouch that can hold up to 6 pounds of gear.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      "You eked out a living in dark alleyways, cutting purses or burgling shops. Perhaps you were part of a small gang of like-minded wrongdoers who looked out for each other. Or maybe you were a lone wolf, fending for yourself against the local thieves' guild and more fearsome lawbreakers.",
    features: [
      {
        id: 'bg-f-criminal',
        name: 'Origin Feat: Alert',
        source: 'background',
        sourceLabel: 'Criminal',
        reset: 'none',
        description:
          "• *Initiative Proficiency:* When you roll Initiative, you can add your Proficiency Bonus to the roll.\n• *Initiative Swap:* Immediately after you roll Initiative, you can swap your Initiative with the Initiative of one willing ally in the same combat. You can't make this swap if you or the ally has the Incapacitated condition.",
        grants: [{ id: 'g-crim-alert', kind: 'bonus', target: { type: 'scalar', key: 'initiative' }, value: 2 }],
      },
    ],
  },
  {
    id: 'bg-entertainer',
    name: 'Entertainer',
    builtin: true,
    abilities: ['str', 'dex', 'cha'],
    featName: 'Musician',
    skills: ['acrobatics', 'performance'],
    toolProficiency: 'Choose one kind of Musical Instrument',
    toolChoiceCategory: 'musical',
    equipmentOptionA: {
      label: "(A) Musical Instrument (same as above), 2 Costumes, Mirror, Perfume, Traveler's Clothes, 11 GP",
      gp: 11,
      items: [
        { name: 'Musical Instrument', qty: 1, weight: 2, useChosenTool: true, toolChoiceCategory: 'musical', description: 'A musical instrument matching your background tool proficiency.' },
        { name: 'Costume', qty: 2, weight: 4, description: 'A set of theatrical or performance attire.' },
        { name: 'Mirror', qty: 1, weight: 0.5, description: 'A handheld steel mirror useful for checking your appearance or peeking around corners.' },
        { name: 'Perfume', qty: 1, weight: 0, description: 'A vial of fragrant perfume.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'You spent much of your youth following roving fairs and carnivals, performing odd jobs for musicians and acrobats in exchange for lessons. You may have learned how to walk a tightrope, how to play a lute in a distinct style, or how to recite poetry with impeccable diction. To this day, you thrive on applause and long for the stage.',
    features: [
      {
        id: 'bg-f-entertainer',
        name: 'Origin Feat: Musician',
        source: 'background',
        sourceLabel: 'Entertainer',
        reset: 'none',
        optionPrompt: 'Choose 3 Musical Instruments',
        optionChoicesCount: 3,
        options: SEED_FEATS_2024.find((f) => f.id === 'feat-musician')?.options,
        description:
          '• *Instrument Training:* You gain proficiency with three Musical Instruments of your choice.\n• *Encouraging Song:* As you finish a Short or Long Rest, you can play a song on a Musical Instrument with which you have proficiency and give Heroic Inspiration to allies who hear the song (up to a number of allies equal to your Proficiency Bonus).',
      },
    ],
  },
  {
    id: 'bg-farmer',
    name: 'Farmer',
    builtin: true,
    abilities: ['str', 'con', 'wis'],
    featName: 'Tough',
    skills: ['animal-handling', 'nature'],
    toolProficiency: "Carpenter's Tools",
    equipmentOptionA: {
      label: "(A) Sickle, Carpenter's Tools, Healer's Kit, Iron Pot, Shovel, Traveler's Clothes, 30 GP",
      gp: 30,
      items: [
        {
          name: 'Sickle',
          qty: 1,
          weight: 2,
          notes: 'Light · Nick',
          description: 'A curved harvesting blade used as a simple melee weapon. Mastery: Nick.',
          weapon: { ability: 'str', damageDice: '1d4', damageType: 'slashing', proficient: true, masteryId: 'nick' },
        },
        { name: "Carpenter's Tools", qty: 1, weight: 6, description: 'Tools for working wood, bracing doors, and building structures.' },
        { name: "Healer's Kit", qty: 1, weight: 3, usesFormula: '10', reset: 'none', description: 'Has 10 uses. As a Utilize action, expend 1 use to stabilize a creature that has 0 Hit Points without needing a Medicine check.' },
        { name: 'Iron Pot', qty: 1, weight: 10, description: 'A heavy iron cooking pot that holds up to 1 gallon.' },
        { name: 'Shovel', qty: 1, weight: 5, description: 'A sturdy shovel for digging soil or trenches.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      "You grew up close to the land. Years tending animals and cultivating the earth rewarded you with patience and good health. You have a keen appreciation for nature's bounty alongside a healthy respect for nature's wrath.",
    features: [
      {
        id: 'bg-f-farmer',
        name: 'Origin Feat: Tough',
        source: 'background',
        sourceLabel: 'Farmer',
        reset: 'none',
        description:
          'Your Hit Point maximum increases by an amount equal to twice your character level when you gain this feat. Whenever you gain a character level thereafter, your Hit Point maximum increases by an additional 2 Hit Points.',
      },
    ],
  },
  {
    id: 'bg-guard',
    name: 'Guard',
    builtin: true,
    abilities: ['str', 'int', 'wis'],
    featName: 'Alert',
    skills: ['athletics', 'perception'],
    toolProficiency: 'Choose one kind of Gaming Set',
    toolChoiceCategory: 'gaming',
    equipmentOptionA: {
      label: "(A) Spear, Light Crossbow, 20 Bolts, Gaming Set (same as above), Hooded Lantern, Manacles, Quiver, Traveler's Clothes, 12 GP",
      gp: 12,
      items: [
        {
          name: 'Spear',
          qty: 1,
          weight: 3,
          notes: 'Thrown (20/60), Versatile (1d8) · Sap',
          description: 'A versatile pole weapon that can be thrust or thrown. Mastery: Sap.',
          weapon: { ability: 'str', damageDice: '1d6', damageType: 'piercing', proficient: true, masteryId: 'sap', rangeNormal: 20, rangeLong: 60 },
        },
        {
          name: 'Light Crossbow',
          qty: 1,
          weight: 5,
          notes: 'Ammunition (80/320), Loading, Two-Handed · Slow',
          description: 'A ranged simple crossbow. Mastery: Slow.',
          weapon: { ability: 'dex', damageDice: '1d8', damageType: 'piercing', proficient: true, masteryId: 'slow', rangeNormal: 80, rangeLong: 320 },
        },
        { name: 'Crossbow Bolts', qty: 20, weight: 0.075, description: 'Ammunition for a Light or Heavy Crossbow.' },
        { name: 'Gaming Set', qty: 1, weight: 0.5, useChosenTool: true, toolChoiceCategory: 'gaming', description: 'A gaming set matching your background tool proficiency.' },
        { name: 'Hooded Lantern', qty: 1, weight: 2, description: 'Casts Bright Light in a 30-foot radius and Dim Light for an additional 30 feet (or Dim Light in a 5-foot radius when hood is lowered).' },
        { name: 'Manacles', qty: 1, weight: 6, description: 'Metal restraints that can bind a Small or Medium creature (DC 20 DEX to escape, DC 25 STR to break).' },
        { name: 'Quiver', qty: 1, weight: 1, description: 'Holds up to 20 arrows or bolts.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'Your feet ache when you remember the countless hours you spent at your post in the tower. You were trained to keep one eye looking outside the wall, watching for marauders sweeping from the nearby forest, and your other eye looking inside the wall, searching for cutpurses and troublemakers.',
    features: [
      {
        id: 'bg-f-guard',
        name: 'Origin Feat: Alert',
        source: 'background',
        sourceLabel: 'Guard',
        reset: 'none',
        description:
          "• *Initiative Proficiency:* When you roll Initiative, you can add your Proficiency Bonus to the roll.\n• *Initiative Swap:* Immediately after you roll Initiative, you can swap your Initiative with the Initiative of one willing ally in the same combat. You can't make this swap if you or the ally has the Incapacitated condition.",
        grants: [{ id: 'g-guard-alert', kind: 'bonus', target: { type: 'scalar', key: 'initiative' }, value: 2 }],
      },
    ],
  },
  {
    id: 'bg-guide',
    name: 'Guide',
    builtin: true,
    abilities: ['dex', 'con', 'wis'],
    featName: 'Magic Initiate (Druid)',
    skills: ['stealth', 'survival'],
    toolProficiency: "Cartographer's Tools",
    equipmentOptionA: {
      label: "(A) Shortbow, 20 Arrows, Cartographer's Tools, Bedroll, Quiver, Tent, Traveler's Clothes, 3 GP",
      gp: 3,
      items: [
        {
          name: 'Shortbow',
          qty: 1,
          weight: 2,
          notes: 'Ammunition (80/320), Two-Handed · Vex',
          description: 'A compact simple bow. Mastery: Vex.',
          weapon: { ability: 'dex', damageDice: '1d6', damageType: 'piercing', proficient: true, masteryId: 'vex', rangeNormal: 80, rangeLong: 320 },
        },
        { name: 'Arrows', qty: 20, weight: 0.05, description: 'Ammunition for a Shortbow or Longbow.' },
        { name: "Cartographer's Tools", qty: 1, weight: 6, description: 'Tools for drafting accurate maps and charting terrain.' },
        { name: 'Bedroll', qty: 1, weight: 7, description: 'A warm roll of bedding for camping outdoors.' },
        { name: 'Quiver', qty: 1, weight: 1, description: 'Holds up to 20 arrows.' },
        { name: 'Tent', qty: 1, weight: 20, description: 'A simple canvas shelter that sleeps up to two Medium creatures.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'You came of age outdoors, far from settled lands. Your home was anywhere you chose to spread your bedroll. There are wonders in the wilderness—strange monsters, pristine forests and streams, overgrown ruins of great halls once trod by giants—and you learned to fend for yourself as you explored them. From time to time, you guided friendly nature priests who instructed you in the fundamentals of channeling the magic of the wild.',
    features: [
      {
        id: 'bg-f-guide',
        name: 'Origin Feat: Magic Initiate (Druid)',
        source: 'background',
        sourceLabel: 'Guide',
        reset: 'none',
        description:
          '• *Two Cantrips:* You learn two cantrips of your choice from the Druid spell list (choose Intelligence, Wisdom, or Charisma as your spellcasting ability).\n• *Level 1 Spell:* Choose a level 1 spell from the Druid spell list. You always have that spell prepared. You can cast it once without a spell slot, regaining the ability to cast it in that way when you finish a Long Rest. You can also cast the spell using any spell slots you have.',
        grants: [
          { id: 'g-bg-gui-c1', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Druid'] }, alwaysPrepared: true },
          { id: 'g-bg-gui-c2', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Druid'] }, alwaysPrepared: true },
          { id: 'g-bg-gui-l1', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, classes: ['Druid'] }, alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
        ],
      },
    ],
  },
  {
    id: 'bg-hermit',
    name: 'Hermit',
    builtin: true,
    abilities: ['con', 'wis', 'cha'],
    featName: 'Healer',
    skills: ['medicine', 'religion'],
    toolProficiency: 'Herbalism Kit',
    equipmentOptionA: {
      label: "(A) Quarterstaff, Herbalism Kit, Bedroll, Book (philosophy), Lamp, Oil (3 flasks), Traveler's Clothes, 16 GP",
      gp: 16,
      items: [
        {
          name: 'Quarterstaff',
          qty: 1,
          weight: 4,
          notes: 'Versatile (1d8) · Topple',
          description: 'A sturdy wooden staff used by travelers, monks, and mages alike. Mastery: Topple.',
          weapon: { ability: 'str', damageDice: '1d6', damageType: 'bludgeoning', proficient: true, masteryId: 'topple' },
        },
        { name: 'Herbalism Kit', qty: 1, weight: 3, description: 'Pouches, clippers, and mortar and pestle used to identify herbs and brew remedies and potions.' },
        { name: 'Bedroll', qty: 1, weight: 7, description: 'A warm roll of bedding for camping outdoors.' },
        { name: 'Book (philosophy)', qty: 1, weight: 5, description: 'A treatise pondering the mysteries of creation and philosophy.' },
        { name: 'Lamp', qty: 1, weight: 1, description: 'Casts Bright Light in a 15-foot radius and Dim Light for an additional 30 feet.' },
        { name: 'Oil (flask)', qty: 3, weight: 1, description: 'A flask of oil that can fuel a lamp for 6 hours or be thrown/poured to burn.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'You spent your early years secluded in a hut or monastery located well beyond the outskirts of the nearest settlement. In those days, your only companions were the creatures of the forest and those who would occasionally visit to bring news of the outside world and supplies. The solitude allowed you to spend many hours pondering the mysteries of creation.',
    features: [
      {
        id: 'bg-f-hermit',
        name: 'Origin Feat: Healer',
        source: 'background',
        sourceLabel: 'Hermit',
        reset: 'none',
        description:
          "• *Battle Medic:* If you have a Healer's Kit, you can expend one use of it and tend to a creature within 5 feet of yourself as a Utilize action. That creature can expend one of its Hit Point Dice, and you then roll that die. The creature regains a number of Hit Points equal to the roll plus your Proficiency Bonus.\n• *Healing Rerolls:* Whenever you roll a die to determine the number of Hit Points you restore with a spell or with this feat's Battle Medic benefit, you can reroll the die if it rolls a 1, and you must use the new roll.",
        grants: SEED_FEATS_2024.find((f) => f.id === 'feat-healer')?.grants,
      },
    ],
  },
  {
    id: 'bg-merchant',
    name: 'Merchant',
    builtin: true,
    abilities: ['con', 'int', 'cha'],
    featName: 'Lucky',
    skills: ['animal-handling', 'persuasion'],
    toolProficiency: "Navigator's Tools",
    equipmentOptionA: {
      label: "(A) Navigator's Tools, 2 Pouches, Traveler's Clothes, 22 GP",
      gp: 22,
      items: [
        { name: "Navigator's Tools", qty: 1, weight: 2, description: 'Sextant, compass, and charts used for navigation at sea or overland.' },
        { name: 'Pouch', qty: 2, weight: 1, description: 'A cloth or leather pouch that can hold up to 6 pounds of gear.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'You were apprenticed to a trader, caravan master, or shopkeeper, learning the fundamentals of commerce. You traveled broadly, and you earned a living by buying and selling the raw materials artisans need to practice their craft or finished works from such crafters. You might have transported goods from one place to another (by ship, wagon, or caravan) or bought them from traveling traders and sold them in your own shop.',
    features: [
      {
        id: 'bg-f-merchant',
        name: 'Origin Feat: Lucky',
        source: 'background',
        sourceLabel: 'Merchant',
        usesFormula: 'PB',
        reset: 'long',
        description:
          '• *Luck Points:* You have a number of Luck Points equal to your Proficiency Bonus and can spend the points on the benefits below. You regain your expended Luck Points when you finish a Long Rest.\n• *Advantage:* When you roll a d20 for a D20 Test, you can spend 1 Luck Point to give yourself Advantage on the roll.\n• *Disadvantage:* When a creature rolls a d20 for an attack roll against you, you can spend 1 Luck Point to impose Disadvantage on that roll.',
      },
    ],
  },
  {
    id: 'bg-noble',
    name: 'Noble',
    builtin: true,
    abilities: ['str', 'int', 'cha'],
    featName: 'Skilled',
    skills: ['history', 'persuasion'],
    extraAnySkills: 3,
    toolProficiency: 'Choose one kind of Gaming Set',
    toolChoiceCategory: 'gaming',
    equipmentOptionA: {
      label: '(A) Gaming Set (same as above), Fine Clothes, Perfume, 29 GP',
      gp: 29,
      items: [
        { name: 'Gaming Set', qty: 1, weight: 0.5, useChosenTool: true, toolChoiceCategory: 'gaming', description: 'A gaming set matching your background tool proficiency.' },
        { name: 'Fine Clothes', qty: 1, weight: 6, description: 'Well-tailored garments suited for nobility and court.' },
        { name: 'Perfume', qty: 1, weight: 0, description: 'A vial of fragrant perfume.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'You were raised in a castle, surrounded by wealth, power, and privilege. Your family of minor aristocrats ensured that you received a first-class education, some of which you appreciated and some of which you resented. Your time in the castle, especially the many hours you spent observing your family at court, also taught you a great deal about leadership.',
    features: [
      {
        id: 'bg-f-noble',
        name: 'Origin Feat: Skilled',
        source: 'background',
        sourceLabel: 'Noble',
        reset: 'none',
        optionPrompt: 'Choose 3 Skills or Tools',
        optionChoicesCount: 3,
        options: SEED_FEATS_2024.find((f) => f.id === 'feat-skilled')?.options,
        description:
          'You gain proficiency in any combination of three skills or tools of your choice.',
      },
    ],
  },
  {
    id: 'bg-sage',
    name: 'Sage',
    builtin: true,
    abilities: ['con', 'int', 'wis'],
    featName: 'Magic Initiate (Wizard)',
    skills: ['arcana', 'history'],
    toolProficiency: "Calligrapher's Supplies",
    equipmentOptionA: {
      label: "(A) Quarterstaff, Calligrapher's Supplies, Book (history), Parchment (8 sheets), Robe, 8 GP",
      gp: 8,
      items: [
        {
          name: 'Quarterstaff',
          qty: 1,
          weight: 4,
          notes: 'Versatile (1d8) · Topple',
          description: 'A sturdy wooden staff used by travelers, monks, and mages alike. Mastery: Topple.',
          weapon: { ability: 'str', damageDice: '1d6', damageType: 'bludgeoning', proficient: true, masteryId: 'topple' },
        },
        { name: "Calligrapher's Supplies", qty: 1, weight: 5, description: 'Used to write text with impressive flourishes that guard against forgery.' },
        { name: 'Book (history)', qty: 1, weight: 5, description: 'A scholarly volume of historical records and lore.' },
        { name: 'Parchment (sheet)', qty: 8, weight: 0, description: 'Sheets of parchment suitable for scribing.' },
        { name: 'Robe', qty: 1, weight: 4, description: 'Scholarly robes.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'You spent your formative years traveling between manors and monasteries, performing various odd jobs and services in exchange for access to their libraries. You whiled away many a long evening studying books and scrolls, learning the lore of the multiverse—even the rudiments of magic—and your mind yearns for more.',
    features: [
      {
        id: 'bg-f-sage',
        name: 'Origin Feat: Magic Initiate (Wizard)',
        source: 'background',
        sourceLabel: 'Sage',
        reset: 'none',
        description:
          '• *Two Cantrips:* You learn two cantrips of your choice from the Wizard spell list (choose Intelligence, Wisdom, or Charisma as your spellcasting ability).\n• *Level 1 Spell:* Choose a level 1 spell from the Wizard spell list. You always have that spell prepared. You can cast it once without a spell slot, regaining the ability to cast it in that way when you finish a Long Rest. You can also cast the spell using any spell slots you have.',
        grants: [
          { id: 'g-bg-sag-c1', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Wizard'] }, alwaysPrepared: true },
          { id: 'g-bg-sag-c2', kind: 'spell-choice', constraints: { minLevel: 0, maxLevel: 0, classes: ['Wizard'] }, alwaysPrepared: true },
          { id: 'g-bg-sag-l1', kind: 'spell-choice', constraints: { minLevel: 1, maxLevel: 1, classes: ['Wizard'] }, alwaysPrepared: true, uses: { formula: '1', reset: 'long' } },
        ],
      },
    ],
  },
  {
    id: 'bg-sailor',
    name: 'Sailor',
    builtin: true,
    abilities: ['str', 'dex', 'wis'],
    featName: 'Tavern Brawler',
    skills: ['acrobatics', 'perception'],
    toolProficiency: "Navigator's Tools",
    equipmentOptionA: {
      label: "(A) Dagger, Navigator's Tools, Rope, Traveler's Clothes, 20 GP",
      gp: 20,
      items: [
        {
          name: 'Dagger',
          qty: 1,
          weight: 1,
          notes: 'Finesse, Light, Thrown (20/60) · Nick',
          description: 'A balanced simple blade that can be wielded in close quarters or thrown. Mastery: Nick.',
          weapon: { ability: 'dex', damageDice: '1d4', damageType: 'piercing', proficient: true, masteryId: 'nick', rangeNormal: 20, rangeLong: 60 },
        },
        { name: "Navigator's Tools", qty: 1, weight: 2, description: 'Sextant, compass, and charts used for navigation at sea.' },
        { name: 'Rope', qty: 1, weight: 5, description: '50 feet of sturdy rope.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      "You lived as a seafarer, wind at your back and decks swaying beneath your feet. You've perched on barstools in more ports of call than you can remember, faced mighty storms, and swapped stories with folk who live beneath the waves.",
    features: [
      {
        id: 'bg-f-sailor',
        name: 'Origin Feat: Tavern Brawler',
        source: 'background',
        sourceLabel: 'Sailor',
        reset: 'none',
        proficiencyGrants: { weapons: ['Improvised Weapons'] },
        description:
          '• *Enhanced Unarmed Strike:* Deal Bludgeoning damage equal to 1d4 plus your Strength modifier with your Unarmed Strike.\n• *Damage Rerolls:* Whenever you roll a damage die for your Unarmed Strike, you can reroll the die if it rolls a 1, and you must use the new roll.\n• *Improvised Weaponry:* You have proficiency with improvised weapons.\n• *Push:*When you hit a creature with an Unarmed Strike as part of the Attack action on your turn, you can deal damage to the target and also push it 5 feet away from you. You can use this benefit only once per turn.',
      },
    ],
  },
  {
    id: 'bg-scribe',
    name: 'Scribe',
    builtin: true,
    abilities: ['dex', 'int', 'wis'],
    featName: 'Skilled',
    skills: ['investigation', 'perception'],
    extraAnySkills: 3,
    toolProficiency: "Calligrapher's Supplies",
    equipmentOptionA: {
      label: "(A) Calligrapher's Supplies, Fine Clothes, Lamp, Oil (3 flasks), Parchment (12 sheets), 23 GP",
      gp: 23,
      items: [
        { name: "Calligrapher's Supplies", qty: 1, weight: 5, description: 'Used to write text with impressive flourishes that guard against forgery.' },
        { name: 'Fine Clothes', qty: 1, weight: 6, description: 'Well-tailored garments.' },
        { name: 'Lamp', qty: 1, weight: 1, description: 'Casts Bright Light in a 15-foot radius and Dim Light for an additional 30 feet.' },
        { name: 'Oil (flask)', qty: 3, weight: 1, description: 'A flask of oil that can fuel a lamp for 6 hours.' },
        { name: 'Parchment (sheet)', qty: 12, weight: 0, description: 'Sheets of parchment suitable for scribing.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'You spent formative years in a scriptorium, a monastery dedicated to the preservation of knowledge, or a government agency, where you learned to write with a clear hand and produce finely written texts. Perhaps you scribed government documents or copied tomes of literature. You might have some skill as a writer of poetry, narrative, or scholarly research. Above all, you have a careful attention to detail, helping you avoid introducing mistakes to the documents you copy and create.',
    features: [
      {
        id: 'bg-f-scribe',
        name: 'Origin Feat: Skilled',
        source: 'background',
        sourceLabel: 'Scribe',
        reset: 'none',
        optionPrompt: 'Choose 3 Skills or Tools',
        optionChoicesCount: 3,
        options: SEED_FEATS_2024.find((f) => f.id === 'feat-skilled')?.options,
        description:
          'You gain proficiency in any combination of three skills or tools of your choice.',
      },
    ],
  },
  {
    id: 'bg-soldier',
    name: 'Soldier',
    builtin: true,
    abilities: ['str', 'dex', 'con'],
    featName: 'Savage Attacker',
    skills: ['athletics', 'intimidation'],
    toolProficiency: 'Choose one kind of Gaming Set',
    toolChoiceCategory: 'gaming',
    equipmentOptionA: {
      label: "(A) Spear, Shortbow, 20 Arrows, Gaming Set (same as above), Healer's Kit, Quiver, Traveler's Clothes, 14 GP",
      gp: 14,
      items: [
        {
          name: 'Spear',
          qty: 1,
          weight: 3,
          notes: 'Thrown (20/60), Versatile (1d8) · Sap',
          description: 'A versatile pole weapon that can be thrust or thrown. Mastery: Sap.',
          weapon: { ability: 'str', damageDice: '1d6', damageType: 'piercing', proficient: true, masteryId: 'sap', rangeNormal: 20, rangeLong: 60 },
        },
        {
          name: 'Shortbow',
          qty: 1,
          weight: 2,
          notes: 'Ammunition (80/320), Two-Handed · Vex',
          description: 'A compact simple bow. Mastery: Vex.',
          weapon: { ability: 'dex', damageDice: '1d6', damageType: 'piercing', proficient: true, masteryId: 'vex', rangeNormal: 80, rangeLong: 320 },
        },
        { name: 'Arrows', qty: 20, weight: 0.05, description: 'Ammunition for a Shortbow or Longbow.' },
        { name: 'Gaming Set', qty: 1, weight: 0.5, useChosenTool: true, toolChoiceCategory: 'gaming', description: 'A gaming set matching your background tool proficiency.' },
        { name: "Healer's Kit", qty: 1, weight: 3, usesFormula: '10', reset: 'none', description: 'Has 10 uses. As a Utilize action, expend 1 use to stabilize a creature that has 0 Hit Points without needing a Medicine check.' },
        { name: 'Quiver', qty: 1, weight: 1, description: 'Holds up to 20 arrows.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'You began training for war as soon as you reached adulthood and carry precious few memories of life before you took up arms. Battle is in your blood. Sometimes you catch yourself reflexively performing the basic fighting exercises you learned first. Eventually, you put that training to use on the battlefield, protecting the realm by waging war.',
    features: [
      {
        id: 'bg-f-soldier',
        name: 'Origin Feat: Savage Attacker',
        source: 'background',
        sourceLabel: 'Soldier',
        reset: 'none',
        description:
          "You've trained to deal particularly damaging strikes. Once per turn when you hit a target with a weapon, you can roll the weapon's damage dice twice and use either roll against the target.",
      },
    ],
  },
  {
    id: 'bg-wayfarer',
    name: 'Wayfarer',
    builtin: true,
    abilities: ['dex', 'wis', 'cha'],
    featName: 'Lucky',
    skills: ['insight', 'stealth'],
    toolProficiency: "Thieves' Tools",
    equipmentOptionA: {
      label: "(A) 2 Daggers, Thieves' Tools, Gaming Set (any), Bedroll, 2 Pouches, Traveler's Clothes, 16 GP",
      gp: 16,
      items: [
        {
          name: 'Dagger',
          qty: 2,
          weight: 1,
          notes: 'Finesse, Light, Thrown (20/60) · Nick',
          description: 'A balanced simple blade that can be wielded in close quarters or thrown. Mastery: Nick.',
          weapon: { ability: 'dex', damageDice: '1d4', damageType: 'piercing', proficient: true, masteryId: 'nick', rangeNormal: 20, rangeLong: 60 },
        },
        { name: "Thieves' Tools", qty: 1, weight: 1, description: 'Lockpicks, a small file, pliers, and a mirror used to pick locks and disarm traps.' },
        { name: 'Gaming Set', qty: 1, weight: 0.5, useChosenTool: true, toolChoiceCategory: 'gaming', description: 'A gaming set of your choice (e.g. Dice Set, Playing Card Set, Dragonchess Set, or Three-Dragon Ante Set).' },
        { name: 'Bedroll', qty: 1, weight: 7, description: 'A warm roll of bedding for camping outdoors.' },
        { name: 'Pouch', qty: 2, weight: 1, description: 'A cloth or leather pouch that can hold up to 6 pounds of gear.' },
        { name: "Traveler's Clothes", qty: 1, weight: 4, description: 'Sturdy garments made for travel and work.' },
      ],
    },
    equipmentOptionB: {
      label: '(B) 50 GP',
      gp: 50,
      items: [],
    },
    description:
      'You grew up on the streets surrounded by similarly ill-fated castoffs, a few of them friends and a few of them rivals. You slept where you could and did odd jobs for food. At times, when the hunger became unbearable, you resorted to theft. Still, you never lost your pride and never abandoned hope. Fate is not yet finished with you.',
    features: [
      {
        id: 'bg-f-wayfarer',
        name: 'Origin Feat: Lucky',
        source: 'background',
        sourceLabel: 'Wayfarer',
        usesFormula: 'PB',
        reset: 'long',
        description:
          '• *Luck Points:* You have a number of Luck Points equal to your Proficiency Bonus and can spend the points on the benefits below. You regain your expended Luck Points when you finish a Long Rest.\n• *Advantage:* When you roll a d20 for a D20 Test, you can spend 1 Luck Point to give yourself Advantage on the roll.\n• *Disadvantage:* When a creature rolls a d20 for an attack roll against you, you can spend 1 Luck Point to impose Disadvantage on that roll.',
      },
    ],
  },
];

export const SEED_SPELLS: SpellEntry[] = [...SPELLS_PART_1, ...SPELLS_PART_2];

export const SEED_ITEMS: InventoryItem[] = [
  // Basic Weapons
  {
    id: 'item-longsword', name: 'Longsword', qty: 1, weight: 3, equipped: false,
    notes: 'Versatile (1d10) · Sap',
    description: 'A classic versatile martial blade. Mastery: Sap.',
    weapon: { ability: 'str', damageDice: '1d8', damageType: 'slashing', proficient: true, masteryId: 'sap' },
  },
  {
    id: 'item-shortsword', name: 'Shortsword', qty: 1, weight: 2, equipped: false,
    notes: 'Finesse, Light · Vex',
    description: 'A nimble blade with the Finesse and Light properties. Mastery: Vex.',
    weapon: { ability: 'dex', damageDice: '1d6', damageType: 'piercing', proficient: true, masteryId: 'vex' },
  },
  {
    id: 'item-dagger', name: 'Dagger', qty: 1, weight: 1, equipped: false,
    notes: 'Finesse, Light, Thrown (20/60) · Nick',
    description: 'A balanced simple blade that can be wielded in close quarters or thrown. Mastery: Nick.',
    weapon: { ability: 'dex', damageDice: '1d4', damageType: 'piercing', proficient: true, masteryId: 'nick', rangeNormal: 20, rangeLong: 60 },
  },
  {
    id: 'item-greatsword', name: 'Greatsword', qty: 1, weight: 6, equipped: false,
    notes: 'Heavy, Two-Handed · Graze',
    description: 'A massive two-handed martial sword. Mastery: Graze.',
    weapon: { ability: 'str', damageDice: '2d6', damageType: 'slashing', proficient: true, masteryId: 'graze' },
  },
  {
    id: 'item-greataxe', name: 'Greataxe', qty: 1, weight: 7, equipped: false,
    notes: 'Heavy, Two-Handed · Cleave',
    description: 'A heavy two-handed battleaxe capable of sweeping strikes. Mastery: Cleave.',
    weapon: { ability: 'str', damageDice: '1d12', damageType: 'slashing', proficient: true, masteryId: 'cleave' },
  },
  {
    id: 'item-rapier', name: 'Rapier', qty: 1, weight: 2, equipped: false,
    notes: 'Finesse · Vex',
    description: 'A slender, sharply pointed dueling blade. Mastery: Vex.',
    weapon: { ability: 'dex', damageDice: '1d8', damageType: 'piercing', proficient: true, masteryId: 'vex' },
  },
  {
    id: 'item-warhammer', name: 'Warhammer', qty: 1, weight: 5, equipped: false,
    notes: 'Versatile (1d10) · Push',
    description: 'A heavy martial hammer that can knock foes back. Mastery: Push.',
    weapon: { ability: 'str', damageDice: '1d8', damageType: 'bludgeoning', proficient: true, masteryId: 'push' },
  },
  {
    id: 'item-quarterstaff', name: 'Quarterstaff', qty: 1, weight: 4, equipped: false,
    notes: 'Versatile (1d8) · Topple',
    description: 'A sturdy wooden staff used by travelers, monks, and mages alike. Mastery: Topple.',
    weapon: { ability: 'str', damageDice: '1d6', damageType: 'bludgeoning', proficient: true, masteryId: 'topple' },
  },
  {
    id: 'item-longbow', name: 'Longbow', qty: 1, weight: 2, equipped: false,
    notes: 'Ammunition (150/600), Heavy, Two-Handed · Slow',
    description: 'A tall martial bow with long range. Mastery: Slow.',
    weapon: {
      ability: 'dex', damageDice: '1d8', damageType: 'piercing', proficient: true, masteryId: 'slow',
      rangeNormal: 150, rangeLong: 600,
      ammo: { mode: 'quiver', ammoType: 'Arrows', reserve: 20, recoverable: true, spentSinceRecover: 0 },
    },
  },
  {
    id: 'item-shortbow', name: 'Shortbow', qty: 1, weight: 2, equipped: false,
    notes: 'Ammunition (80/320), Two-Handed · Vex',
    description: 'A compact simple bow. Mastery: Vex.',
    weapon: {
      ability: 'dex', damageDice: '1d6', damageType: 'piercing', proficient: true, masteryId: 'vex',
      rangeNormal: 80, rangeLong: 320,
      ammo: { mode: 'quiver', ammoType: 'Arrows', reserve: 20, recoverable: true, spentSinceRecover: 0 },
    },
  },
  {
    id: 'item-spear', name: 'Spear', qty: 1, weight: 3, equipped: false,
    notes: 'Thrown (20/60), Versatile (1d8) · Sap',
    description: 'A versatile pole weapon that can be thrust or thrown. Mastery: Sap.',
    weapon: { ability: 'str', damageDice: '1d6', damageType: 'piercing', proficient: true, masteryId: 'sap', rangeNormal: 20, rangeLong: 60 },
  },
  {
    id: 'item-light-crossbow', name: 'Light Crossbow', qty: 1, weight: 5, equipped: false,
    notes: 'Ammunition (80/320), Loading, Two-Handed · Slow',
    description: 'A ranged simple crossbow. Mastery: Slow.',
    weapon: {
      ability: 'dex', damageDice: '1d8', damageType: 'piercing', proficient: true, masteryId: 'slow',
      rangeNormal: 80, rangeLong: 320,
      ammo: { mode: 'loading', ammoType: 'Bolts', reserve: 19, capacity: 1, loaded: 1, reloadCost: 'free', recoverable: true, spentSinceRecover: 0 },
    },
  },
  {
    id: 'item-heavy-crossbow', name: 'Heavy Crossbow', qty: 1, weight: 18, equipped: false,
    notes: 'Ammunition (100/400), Heavy, Loading, Two-Handed · Push',
    description: 'A powerful martial crossbow that drives bolts with heavy impact. Mastery: Push.',
    weapon: {
      ability: 'dex', damageDice: '1d10', damageType: 'piercing', proficient: true, masteryId: 'push',
      rangeNormal: 100, rangeLong: 400,
      ammo: { mode: 'loading', ammoType: 'Bolts', reserve: 19, capacity: 1, loaded: 1, reloadCost: 'free', recoverable: true, spentSinceRecover: 0 },
    },
  },
  {
    id: 'item-hand-crossbow', name: 'Hand Crossbow', qty: 1, weight: 3, equipped: false,
    notes: 'Ammunition (30/120), Light, Loading · Vex',
    description: 'A compact one-handed martial crossbow. Mastery: Vex.',
    weapon: {
      ability: 'dex', damageDice: '1d6', damageType: 'piercing', proficient: true, masteryId: 'vex',
      rangeNormal: 30, rangeLong: 120,
      ammo: { mode: 'loading', ammoType: 'Bolts', reserve: 19, capacity: 1, loaded: 1, reloadCost: 'free', recoverable: true, spentSinceRecover: 0 },
    },
  },
  {
    id: 'item-repeating-crossbow', name: 'Repeating Crossbow', qty: 1, weight: 6, equipped: false,
    notes: 'Ammunition (80/320), Magazine (6), Two-Handed · Vex',
    description: 'A clip-fed repeating crossbow holding 6 bolts in a top-mounted magazine. Reload as a Bonus Action.',
    weapon: {
      ability: 'dex', damageDice: '1d8', damageType: 'piercing', proficient: true, masteryId: 'vex',
      rangeNormal: 80, rangeLong: 320,
      ammo: { mode: 'magazine', ammoType: 'Bolts', reserve: 18, capacity: 6, loaded: 6, reloadCost: 'bonus', recoverable: true, spentSinceRecover: 0 },
    },
  },
  {
    id: 'item-pistol', name: 'Pistol', qty: 1, weight: 3, equipped: false,
    notes: 'Ammunition (30/90), Loading · Vex',
    description: 'A 2024 martial black-powder firearm. Mastery: Vex.',
    weapon: {
      ability: 'dex', damageDice: '1d10', damageType: 'piercing', proficient: true, masteryId: 'vex',
      rangeNormal: 30, rangeLong: 90,
      ammo: { mode: 'loading', ammoType: 'Bullets', reserve: 19, capacity: 1, loaded: 1, reloadCost: 'free', recoverable: false },
    },
  },
  {
    id: 'item-musket', name: 'Musket', qty: 1, weight: 10, equipped: false,
    notes: 'Ammunition (40/120), Loading, Two-Handed · Slow',
    description: 'A 2024 two-handed martial firearm. Mastery: Slow.',
    weapon: {
      ability: 'dex', damageDice: '1d12', damageType: 'piercing', proficient: true, masteryId: 'slow',
      rangeNormal: 40, rangeLong: 120,
      ammo: { mode: 'loading', ammoType: 'Bullets', reserve: 19, capacity: 1, loaded: 1, reloadCost: 'free', recoverable: false },
    },
  },
  {
    id: 'item-revolver', name: 'Revolver', qty: 1, weight: 3, equipped: false,
    notes: 'Ammunition (40/120), Reload (6 shots) · Vex',
    description: 'A 6-shot cylinder-fed firearm. Reloading the cylinder takes 1 Attack or a Bonus Action.',
    weapon: {
      ability: 'dex', damageDice: '2d6', damageType: 'piercing', proficient: true, masteryId: 'vex',
      rangeNormal: 40, rangeLong: 120,
      ammo: { mode: 'magazine', ammoType: 'Bullets', reserve: 18, capacity: 6, loaded: 6, reloadCost: 'bonus', recoverable: false },
    },
  },
  {
    id: 'item-rifle', name: 'Hunting Rifle (Magazine-Fed)', qty: 1, weight: 8, equipped: false,
    notes: 'Ammunition (80/240), Magazine (10), Two-Handed · Slow',
    description: 'A magazine-fed precision rifle holding 10 rounds. Reloading a fresh magazine takes an Action or Bonus Action.',
    weapon: {
      ability: 'dex', damageDice: '2d8', damageType: 'piercing', proficient: true, masteryId: 'slow',
      rangeNormal: 80, rangeLong: 240,
      ammo: { mode: 'magazine', ammoType: 'Bullets', reserve: 20, capacity: 10, loaded: 10, reloadCost: 'action', recoverable: false },
    },
  },
  {
    id: 'item-sling', name: 'Sling', qty: 1, weight: 0, equipped: false,
    notes: 'Ammunition (30/120) · Slow',
    description: 'A simple leather strap for hurling bullets or stones. Mastery: Slow.',
    weapon: {
      ability: 'dex', damageDice: '1d4', damageType: 'bludgeoning', proficient: true, masteryId: 'slow',
      rangeNormal: 30, rangeLong: 120,
      ammo: { mode: 'quiver', ammoType: 'Sling Bullets', reserve: 20, recoverable: true, spentSinceRecover: 0 },
    },
  },
  {
    id: 'item-arrows', name: 'Arrows', qty: 20, weight: 0.05,
    description: 'Standard bow ammunition (20 arrows per quiver). Can be linked to any Bow.',
  },
  {
    id: 'item-bolts', name: 'Crossbow Bolts', qty: 20, weight: 0.075,
    description: 'Standard crossbow ammunition. Can be linked to any Crossbow or Repeating Crossbow.',
  },
  {
    id: 'item-bullets', name: 'Firearm Bullets', qty: 20, weight: 0.1,
    description: 'Ammunition for Pistols, Muskets, Revolvers, and Magazine-Fed Rifles.',
  },
  {
    id: 'item-sickle', name: 'Sickle', qty: 1, weight: 2, equipped: false,
    notes: 'Light · Nick',
    description: 'A curved harvesting blade used as a simple melee weapon. Mastery: Nick.',
    weapon: { ability: 'str', damageDice: '1d4', damageType: 'slashing', proficient: true, masteryId: 'nick' },
  },
  // Basic Gear & Magic Items
  {
    id: 'item-healers-kit', name: "Healer's Kit", qty: 1, weight: 3,
    usesFormula: '10', reset: 'none',
    description: 'Has 10 uses. As a Utilize action, expend 1 use to stabilize a creature that has 0 Hit Points without needing a Medicine check.',
  },
  {
    id: 'item-shield', name: 'Shield', qty: 1, weight: 6, equipped: false,
    description: 'Grants +2 to Armor Class while equipped.',
    grants: [{ id: 'g-shield-ac', kind: 'bonus', target: { type: 'scalar', key: 'ac' }, value: 2 }],
  },
  {
    id: 'item-potion-healing', name: 'Potion of Healing', qty: 1, weight: 0.5,
    usesFormula: '1', reset: 'none',
    description: 'As a Bonus Action, drink this potion or administer it to another creature within 5 ft to restore 2d4 + 2 Hit Points.',
  },
  {
    id: 'item-cloak-protection', name: 'Cloak of Protection', qty: 1, weight: 1,
    attunable: true, attuned: false, equipped: false,
    description: 'You gain a +1 bonus to Armor Class and saving throws while you wear this cloak.',
    grants: [
      { id: 'g-cloak-ac', kind: 'bonus', target: { type: 'scalar', key: 'ac' }, value: 1 },
    ],
  },
  {
    id: 'item-bag-holding', name: 'Bag of Holding', qty: 1, weight: 5,
    description: 'This bag has an interior space considerably larger than its outside dimensions, holding up to 500 lb (64 cubic ft) while always weighing 5 lb.',
  },
  {
    id: 'item-wand-of-web', name: 'Wand of Web', qty: 1, weight: 1,
    attunable: true, attuned: true, equipped: true,
    usesFormula: '7', reset: 'dawn', rechargeFormula: '1d6+1',
    description: 'While holding this wand, you can expend 1 of its 7 charges to cast the *Web* spell (save DC 15) from it.',
    grants: [
      { id: 'g-wand-web', kind: 'spell', librarySpellId: 'web', alwaysPrepared: true, uses: { formula: '7', reset: 'dawn', rechargeFormula: '1d6+1' } },
    ],
  },
  {
    id: 'item-circlet-of-blasting', name: 'Circlet of Blasting', qty: 1, weight: 1,
    equipped: true,
    description: 'While wearing this circlet, you can cast *Scorching Ray* (+5 to hit) with it once per dawn.',
    grants: [
      { id: 'g-circlet-sr', kind: 'spell', librarySpellId: 'scorching-ray', alwaysPrepared: true, uses: { formula: '1', reset: 'dawn' } },
    ],
  },
];

export const SEED_FEATURES: CharacterFeature[] = SEED_FEATS_2024;

export const SEED_BASIC_ACTIONS: BasicActionEntry[] = [
  { id: 'ba-attack', name: 'Attack', slot: 'action', meta: 'Standard combat action', description: 'Make one melee or ranged attack. Some features (like Extra Attack) let you make more.', builtin: true },
  { id: 'ba-unarmed', name: 'Unarmed Strike', slot: 'action', meta: 'Melee · 5 ft', description: 'Choose Damage, Grapple, or Shove. Damage: melee attack, 1 + STR bludgeoning. Grapple: target makes STR or DEX save vs your Unarmed Strike DC (8 + STR + PB), on fail it is Grappled. Shove: same save, push 5 ft or knock Prone.', builtin: true },
  { id: 'ba-dash', name: 'Dash', slot: 'action', description: 'Gain extra movement equal to your Speed for the current turn.', builtin: true },
  { id: 'ba-disengage', name: 'Disengage', slot: 'action', description: 'Your movement doesn\'t provoke Opportunity Attacks for the rest of the turn.', builtin: true },
  { id: 'ba-dodge', name: 'Dodge', slot: 'action', description: 'Until the start of your next turn, attack rolls against you have Disadvantage (if you can see the attacker) and you have Advantage on DEX saves. Lost if Incapacitated or Speed 0.', builtin: true },
  { id: 'ba-help', name: 'Help', slot: 'action', description: 'Aid an ally: give them Advantage on their next ability check (within 5 ft, before your next turn) OR Advantage on the next attack roll against a creature within 5 ft of you.', builtin: true },
  { id: 'ba-hide', name: 'Hide', slot: 'action', description: 'Make a DEX (Stealth) check while out of any enemy\'s line of sight to gain the Invisible condition.', builtin: true },
  { id: 'ba-influence', name: 'Influence', slot: 'action', meta: 'Social', description: 'Interact socially to change a creature\'s attitude. The DM may call for a Charisma check (Deception, Intimidation, Performance, or Persuasion) or Wisdom (Animal Handling).', builtin: true },
  { id: 'ba-magic', name: 'Magic', slot: 'action', description: 'Cast a spell with a casting time of an action, or use a magic feature that requires a Magic action.', builtin: true },
  { id: 'ba-ready', name: 'Ready', slot: 'action', description: 'Choose a trigger and a prepared action or movement. When the trigger occurs before the start of your next turn, you may use your Reaction to act. Concentration is required.', builtin: true },
  { id: 'ba-search', name: 'Search', slot: 'action', description: 'Make a Wisdom check (Insight, Medicine, Perception, or Survival) to look for something.', builtin: true },
  { id: 'ba-study', name: 'Study', slot: 'action', description: 'Make an Intelligence check (Arcana, History, Investigation, Nature, or Religion) to recall lore or analyze.', builtin: true },
  { id: 'ba-utilize', name: 'Utilize', slot: 'action', description: 'Use a non-magical object, such as drinking a potion you give to another creature or activating a mundane device.', builtin: true },
  { id: 'ba-twf', name: 'Two-Weapon Fighting (offhand)', slot: 'bonus', description: 'After taking the Attack action with a Light weapon in one hand, use a Bonus Action to attack with a different Light weapon in the other hand. No ability mod on damage unless negative.', builtin: true },
  { id: 'ba-opp', name: 'Opportunity Attack', slot: 'reaction', description: 'When a creature you can see moves out of your reach, use your Reaction to make one melee attack against it.', builtin: true },
  { id: 'ba-ready-trig', name: 'Ready (triggered)', slot: 'reaction', description: 'When the trigger from a Ready action occurs, take the prepared action as your Reaction.', builtin: true },
];
