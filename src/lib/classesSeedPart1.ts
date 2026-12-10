import type { ClassEntry } from './types';

export const CLASSES_PART_1: ClassEntry[] = [
  // =========================================================================
  // 1. BARBARIAN
  // =========================================================================
  {
    id: 'barbarian',
    name: 'Barbarian',
    hitDie: 12,
    caster: 'none',
    primaryAbility: ['str'],
    saves: ['str', 'con'],
    builtin: true,
    features: [
      {
        id: 'barb-rage',
        name: 'Rage',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 1,
        usesFormula: 'RAGE_USES',
        reset: 'long',
        rechargeFormula: '1',
        tiers: [
          { level: 1, value: '2 Rages · +2 Rage Damage' },
          { level: 3, value: '3 Rages · +2 Rage Damage' },
          { level: 6, value: '4 Rages · +2 Rage Damage' },
          { level: 9, value: '4 Rages · +3 Rage Damage' },
          { level: 12, value: '5 Rages · +3 Rage Damage' },
          { level: 16, value: '5 Rages · +4 Rage Damage' },
          { level: 17, value: '6 Rages · +4 Rage Damage' },
        ],
        description:
          'As a Bonus Action, enter a Rage for up to 10 minutes if you aren\'t wearing Heavy armor. While active:\n• *Damage Resistance:* Resistance to Bludgeoning, Piercing, and Slashing damage.\n• *Rage Damage:* Add your Rage Damage bonus (+2 at L1, +3 at L9, +4 at L16) to Strength-based weapon or Unarmed Strike rolls.\n• *Strength Advantage:* Advantage on Strength checks and Strength saving throws.\n• *Maintain:* Extend your Rage each turn by making an attack roll against an enemy, forcing an enemy to save, or taking a Bonus Action. Regain 1 expended use on a Short Rest and all uses on a Long Rest.',
        grants: [
          {
            id: 'g-barb-rage-act',
            kind: 'inline-action',
            action: {
              name: 'Enter / Extend Rage (1 Rage)',
              actionTime: 'bonus',
              range: 'Self',
              description:
                'Enter Rage for up to 10 minutes (if not wearing Heavy armor): Resistance to Bludgeoning, Piercing & Slashing, +Rage Damage (+2/+3/+4) on STR attacks, and Advantage on STR checks & saves (move up to half Speed on activation at L7+).',
            },
          },
        ],
      },
      {
        id: 'barb-unarmored-defense',
        name: 'Unarmored Defense',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 1,
        reset: 'none',
        description:
          'While you aren\'t wearing any armor, your base Armor Class equals 10 + your Dexterity modifier + your Constitution modifier. You can use a Shield and still gain this benefit.',
      },
      {
        id: 'barb-weapon-mastery',
        name: 'Weapon Mastery',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 1,
        reset: 'none',
        tiers: [
          { level: 1, value: '2 Melee Weapon Masteries' },
          { level: 4, value: '3 Melee Weapon Masteries' },
          { level: 10, value: '4 Melee Weapon Masteries' },
        ],
        description:
          'Your training with weapons allows you to use the mastery properties of two kinds of Simple or Martial Melee weapons of your choice (3 at level 4, 4 at level 10). Whenever you finish a Long Rest, you can change one of those weapon choices.',
      },
      {
        id: 'barb-danger-sense',
        name: 'Danger Sense',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 2,
        reset: 'none',
        description:
          'You have Advantage on Dexterity saving throws unless you have the Incapacitated condition.',
      },
      {
        id: 'barb-reckless-attack',
        name: 'Reckless Attack',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 2,
        reset: 'none',
        description:
          'You can throw aside all concern for defense to attack with fierce desperation. When you make your first attack roll on your turn, you can decide to attack recklessly. Doing so gives you Advantage on attack rolls using Strength until the start of your next turn, but attack rolls against you have Advantage during that time.',
        grants: [
          {
            id: 'g-barb-reckless',
            kind: 'inline-action',
            action: {
              name: 'Reckless Attack (On First Attack)',
              actionTime: 'free',
              range: 'Self',
              description:
                'On your first attack roll on your turn, gain Advantage on Strength-based attack rolls until the start of your next turn, while attack rolls against you have Advantage.',
            },
          },
        ],
      },
      {
        id: 'barb-primal-knowledge',
        name: 'Primal Knowledge',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 3,
        reset: 'none',
        description:
          'You gain proficiency in another skill of your choice from the Barbarian skill list (Animal Handling, Athletics, Intimidation, Nature, Perception, or Survival). In addition, while your Rage is active, you can channel primal power when you attempt certain tasks: whenever you make an ability check using Acrobatics, Intimidation, Perception, Stealth, or Survival, you can make it as a Strength check even if it normally uses a different ability.',
      },
      {
        id: 'barb-extra-attack',
        name: 'Extra Attack',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 5,
        reset: 'none',
        description:
          'You can attack twice instead of once whenever you take the Attack action on your turn.',
      },
      {
        id: 'barb-fast-movement',
        name: 'Fast Movement',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 5,
        reset: 'none',
        description:
          'Your Speed increases by 10 feet while you aren\'t wearing Heavy armor.',
        grants: [
          { id: 'g-barb-fast-move', kind: 'bonus', target: { type: 'scalar', key: 'speed' }, value: 10 },
        ],
      },
      {
        id: 'barb-feral-instinct',
        name: 'Feral Instinct',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 7,
        reset: 'none',
        description:
          'Your instincts are so honed that you have Advantage on Initiative rolls.',
      },
      {
        id: 'barb-instinctive-pounce',
        name: 'Instinctive Pounce',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 7,
        reset: 'none',
        description:
          'As part of the Bonus Action you take to enter your Rage, you can move up to half your Speed.',
      },
      {
        id: 'barb-brutal-strike',
        name: 'Brutal Strike',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 9,
        reset: 'none',
        tiers: [
          { level: 9, value: '+1d10 damage · 1 Brutal Strike effect' },
          { level: 13, value: '+1d10 damage · Staggering & Sundering Blow unlocked' },
          { level: 17, value: '+2d10 damage · 2 Brutal Strike effects' },
        ],
        description:
          'If you use Reckless Attack, you can forgo any Advantage on one Strength-based attack roll of your choice on your turn. The chosen attack roll mustn\'t have Disadvantage. If the chosen attack roll hits, the target takes an extra 1d10 damage (2d10 at level 17) of the same type dealt by the weapon or Unarmed Strike, and you can cause one Brutal Strike effect of your choice:\n• *Forceful Blow:* Push the target 15 ft straight away, then move up to half your Speed straight toward it without provoking Opportunity Attacks.\n• *Hamstring Blow:* Target\'s Speed is reduced by 15 ft until the start of your next turn.',
      },
      {
        id: 'barb-relentless-rage',
        name: 'Relentless Rage',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 11,
        reset: 'none',
        description:
          'Your Rage can keep you fighting despite grievous wounds. If you drop to 0 Hit Points while your Rage is active and don\'t die outright, you can make a DC 10 Constitution saving throw. If you succeed, your Hit Points instead change to a number equal to twice your Barbarian level. Each time you use this feature after the first, the DC increases by 5, resetting to 10 after a Short or Long Rest.',
      },
      {
        id: 'barb-improved-brutal-strike-13',
        name: 'Improved Brutal Strike',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 13,
        reset: 'none',
        description:
          'You have honed new ways to attack furiously. Two additional Brutal Strike options are available:\n• *Staggering Blow:* The target has Disadvantage on the next saving throw it makes, and it can\'t make Opportunity Attacks until the start of your next turn.\n• *Sundering Blow:* Before the start of your next turn, the next attack roll made by another creature against the target gains a +5 bonus to the roll.',
      },
      {
        id: 'barb-persistent-rage',
        name: 'Persistent Rage',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 15,
        usesFormula: '1',
        reset: 'long',
        description:
          'When you roll Initiative, you can regain all expended uses of Rage (once per Long Rest). In addition, your Rage is so fierce that it now lasts for 10 minutes without you needing to do anything to extend it from turn to turn (ending early only if you have the Unconscious condition or don Heavy armor).',
      },
      {
        id: 'barb-improved-brutal-strike-17',
        name: 'Improved Brutal Strike (2d10)',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 17,
        reset: 'none',
        description:
          'The extra damage of your Brutal Strike increases to 2d10. In addition, you can use two different Brutal Strike effects whenever you use your Brutal Strike feature.',
      },
      {
        id: 'barb-indomitable-might',
        name: 'Indomitable Might',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 18,
        reset: 'none',
        description:
          'If your total for a Strength check or a Strength saving throw is less than your Strength score, you can use that score in place of the total.',
      },
      {
        id: 'barb-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify.',
      },
      {
        id: 'barb-primal-champion',
        name: 'Primal Champion',
        source: 'class',
        sourceLabel: 'Barbarian',
        level: 20,
        reset: 'none',
        description:
          'You embody primal power. Your Strength and Constitution scores increase by 4, to a maximum of 25.',
        grants: [
          { id: 'g-barb-pc-str', kind: 'bonus', target: { type: 'ability', key: 'str' }, value: 4 },
          { id: 'g-barb-pc-con', kind: 'bonus', target: { type: 'ability', key: 'con' }, value: 4 },
        ],
      },
    ],
    subclasses: [
      {
        id: 'barbarian-berserker',
        name: 'Path of the Berserker',
        description: 'Channel Rage into violent fury and reckless retaliation.',
        features: [
          {
            id: 'barb-ber-frenzy',
            name: 'Frenzy',
            source: 'class',
            sourceLabel: 'Path of the Berserker',
            level: 3,
            reset: 'none',
            description:
              'If you use Reckless Attack while your Rage is active, you deal extra damage to the first target you hit on your turn with a Strength-based attack. To determine the extra damage, roll a number of d6s equal to your Rage Damage bonus (2d6 at L3, 3d6 at L9, 4d6 at L16) and add them together.',
          },
          {
            id: 'barb-ber-mindless',
            name: 'Mindless Rage',
            source: 'class',
            sourceLabel: 'Path of the Berserker',
            level: 6,
            reset: 'none',
            description:
              'You have Immunity to the Charmed and Frightened conditions while your Rage is active. If you\'re Charmed or Frightened when you enter your Rage, the condition ends on you.',
          },
          {
            id: 'barb-ber-retaliation',
            name: 'Retaliation',
            source: 'class',
            sourceLabel: 'Path of the Berserker',
            level: 10,
            reset: 'none',
            description:
              'When you take damage from a creature that is within 5 feet of you, you can take a Reaction to make one melee attack against that creature, using a weapon or an Unarmed Strike.',
            grants: [
              {
                id: 'g-ber-retaliation',
                kind: 'inline-action',
                action: {
                  name: 'Retaliation (Melee Attack)',
                  actionTime: 'reaction',
                  range: '5 ft',
                  description:
                    'When you take damage from a creature within 5 feet of you, make one melee attack against that creature with a weapon or Unarmed Strike.',
                },
              },
            ],
          },
          {
            id: 'barb-ber-intimidating',
            name: 'Intimidating Presence',
            source: 'class',
            sourceLabel: 'Path of the Berserker',
            level: 14,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, strike terror into others within a 30-foot Emanation. Each creature of your choice in the area must make a Wisdom saving throw (DC 8 + STR + PB) or have the Frightened condition for 1 minute. Restore use on a Long Rest or by expending 1 Rage use.',
            grants: [
              {
                id: 'g-ber-intimidating',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Intimidating Presence',
                  actionTime: 'bonus',
                  range: '30-ft Emanation',
                  ability: 'str',
                  saveAbility: 'wis',
                  description:
                    'Chosen creatures in a 30-ft Emanation make a WIS save (DC 8 + STR + PB) or are Frightened for 1 minute (1/Long Rest, or spend 1 Rage to restore).',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'barbarian-wild-heart',
        name: 'Path of the Wild Heart',
        description: 'Walk in community with the animalスピrits of nature and channel bestial aspects.',
        features: [
          {
            id: 'barb-wh-animal-speaker',
            name: 'Animal Speaker',
            source: 'class',
            sourceLabel: 'Path of the Wild Heart',
            level: 3,
            reset: 'none',
            description:
              'You can cast the *Beast Sense* and *Speak with Animals* spells but only as Rituals. Wisdom is your spellcasting ability for them.',
            grants: [
              { id: 'g-wh-bs', kind: 'spell', librarySpellId: 'beast-sense', alwaysPrepared: true, level: 3 },
              { id: 'g-wh-swa', kind: 'spell', librarySpellId: 'speak-with-animals', alwaysPrepared: true, level: 3 },
            ],
          },
          {
            id: 'barb-wh-rage-wilds',
            name: 'Rage of the Wilds',
            source: 'class',
            sourceLabel: 'Path of the Wild Heart',
            level: 3,
            reset: 'none',
            description:
              'Whenever you activate your Rage, choose one animal option:\n• *Bear:* While your Rage is active, you have Resistance to every damage type except Force, Necrotic, Psychic, and Radiant.\n• *Eagle:* When you activate your Rage and as a Bonus Action while active, you can take both the Disengage and Dash actions.\n• *Wolf:* While your Rage is active, your allies have Advantage on attack rolls against any enemy of yours within 5 feet of you.',
          },
          {
            id: 'barb-wh-aspect',
            name: 'Aspect of the Wilds',
            source: 'class',
            sourceLabel: 'Path of the Wild Heart',
            level: 6,
            reset: 'none',
            description:
              'Choose one of the following options (changeable on a Long Rest):\n• *Owl:* Darkvision 60 ft (or +60 ft if you already have Darkvision).\n• *Panther:* You have a Climb Speed equal to your Speed.\n• *Salmon:* You have a Swim Speed equal to your Speed.',
          },
          {
            id: 'barb-wh-nature-speaker',
            name: 'Nature Speaker',
            source: 'class',
            sourceLabel: 'Path of the Wild Heart',
            level: 10,
            reset: 'none',
            description:
              'You can cast the *Commune with Nature* spell but only as a Ritual. Wisdom is your spellcasting ability for it.',
            grants: [
              { id: 'g-wh-cwn', kind: 'spell', librarySpellId: 'commune-with-nature', alwaysPrepared: true, level: 10 },
            ],
          },
          {
            id: 'barb-wh-power-wilds',
            name: 'Power of the Wilds',
            source: 'class',
            sourceLabel: 'Path of the Wild Heart',
            level: 14,
            reset: 'none',
            description:
              'Whenever you activate your Rage, choose one of the following options:\n• *Falcon:* While your Rage is active, you have a Fly Speed equal to your Speed if you aren\'t wearing any armor.\n• *Lion:* While your Rage is active, any of your enemies within 5 feet of you have Disadvantage on attack rolls against targets other than you or another Lion Barbarian.\n• *Ram:* While your Rage is active, you can cause a Large or smaller creature you hit with a melee attack to have the Prone condition.',
          },
        ],
      },
      {
        id: 'barbarian-world-tree',
        name: 'Path of the World Tree',
        description: 'Trace the cosmic roots and branches of Yggdrasil for vitality and teleportation.',
        features: [
          {
            id: 'barb-wt-vitality',
            name: 'Vitality of the Tree',
            source: 'class',
            sourceLabel: 'Path of the World Tree',
            level: 3,
            reset: 'none',
            description:
              'Your Rage taps into the life force of the World Tree:\n• *Vitality Surge:* When you activate your Rage, you gain Temporary Hit Points equal to your Barbarian level.\n• *Life-Giving Force:* At the start of each of your turns while your Rage is active, choose another creature within 10 feet of you to gain Temporary Hit Points equal to a roll of a number of d6s equal to your Rage Damage bonus.',
          },
          {
            id: 'barb-wt-branches',
            name: 'Branches of the Tree',
            source: 'class',
            sourceLabel: 'Path of the World Tree',
            level: 6,
            reset: 'none',
            description:
              'Whenever a creature you can see starts its turn within 30 feet of you while your Rage is active, you can take a Reaction to summon spectral branches of the World Tree around it. The target must succeed on a Strength saving throw (DC 8 + STR + PB) or be teleported to an unoccupied space you can see within 5 feet of you, and you can reduce its Speed to 0 until the end of the current turn.',
            grants: [
              {
                id: 'g-wt-branches',
                kind: 'inline-action',
                action: {
                  name: 'Branches of the Tree (While Raging)',
                  actionTime: 'reaction',
                  range: '30 ft',
                  ability: 'str',
                  saveAbility: 'str',
                  description:
                    'When a visible creature starts its turn within 30 ft while you are Raging, force a STR save or teleport it to a space within 5 ft of you and reduce its Speed to 0.',
                },
              },
            ],
          },
          {
            id: 'barb-wt-battering-roots',
            name: 'Battering Roots',
            source: 'class',
            sourceLabel: 'Path of the World Tree',
            level: 10,
            reset: 'none',
            description:
              'During your turn, your reach is 10 feet greater with any Melee weapon that has the Heavy or Versatile property. When you hit with such a weapon on your turn, you can activate the Push or Topple mastery property in addition to a different mastery property you\'re using with that weapon.',
          },
          {
            id: 'barb-wt-travel',
            name: 'Travel along the Tree',
            source: 'class',
            sourceLabel: 'Path of the World Tree',
            level: 14,
            reset: 'none',
            description:
              'When you activate your Rage and as a Bonus Action while your Rage is active, you can teleport up to 60 feet to an unoccupied space you can see. Once per Rage, you can instead teleport up to 150 feet and bring up to six willing creatures within 10 feet of you along.',
            grants: [
              {
                id: 'g-wt-travel',
                kind: 'inline-action',
                action: {
                  name: 'Travel along the Tree (Teleport 60/150 ft)',
                  actionTime: 'bonus',
                  range: '60 ft (150 ft 1/Rage)',
                  description:
                    'While Raging, teleport up to 60 ft to a visible unoccupied space (or 1/Rage teleport up to 150 ft with up to 6 willing allies within 10 ft).',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'barbarian-zealot',
        name: 'Path of the Zealot',
        description: 'Rage in ecstatic union with a god, dealing radiant or necrotic fury and defying death.',
        features: [
          {
            id: 'barb-zea-divine-fury',
            name: 'Divine Fury',
            source: 'class',
            sourceLabel: 'Path of the Zealot',
            level: 3,
            reset: 'none',
            description:
              'You can channel divine fury into your strikes. On each of your turns while your Rage is active, the first creature you hit with a weapon or an Unarmed Strike takes extra damage equal to 1d6 plus half your Barbarian level (round down). The extra damage is Necrotic or Radiant (choose each time).',
          },
          {
            id: 'barb-zea-warrior-gods',
            name: 'Warrior of the Gods',
            source: 'class',
            sourceLabel: 'Path of the Zealot',
            level: 3,
            usesFormula: 'ZEALOT_HEALING_DICE',
            reset: 'long',
            tiers: [
              { level: 3, value: '4d12 healing pool' },
              { level: 6, value: '5d12 healing pool' },
              { level: 12, value: '6d12 healing pool' },
              { level: 17, value: '7d12 healing pool' },
            ],
            description:
              'A divine entity helps ensure you can continue the fight. You have a pool of four d12s (5d12 at L6, 6d12 at L12, 7d12 at L17) that you can spend to heal yourself. As a Bonus Action, you can expend dice from the pool, roll them, and regain Hit Points equal to the roll\'s total.',
            grants: [
              {
                id: 'g-zea-heal',
                kind: 'inline-action',
                action: {
                  name: 'Warrior of the Gods (Spend d12s to Heal)',
                  actionTime: 'bonus',
                  range: 'Self',
                  damageDice: '1d12',
                  damageType: 'healing',
                  description:
                    'Expend d12s from your Warrior of the Gods pool, roll them, and regain Hit Points equal to the total.',
                },
              },
            ],
          },
          {
            id: 'barb-zea-fanatical-focus',
            name: 'Fanatical Focus',
            source: 'class',
            sourceLabel: 'Path of the Zealot',
            level: 6,
            reset: 'none',
            description:
              'Once per active Rage, if you fail a saving throw, you can reroll it with a bonus equal to your Rage Damage bonus, and you must use the new roll.',
          },
          {
            id: 'barb-zea-zealous-presence',
            name: 'Zealous Presence',
            source: 'class',
            sourceLabel: 'Path of the Zealot',
            level: 10,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, unleash a battle cry infused with divine energy. Up to ten other creatures of your choice within 60 feet of you gain Advantage on attack rolls and saving throws until the start of your next turn. Restore use on a Long Rest or by expending 1 Rage use.',
            grants: [
              {
                id: 'g-zea-presence',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Zealous Presence',
                  actionTime: 'bonus',
                  range: '60 ft (up to 10 allies)',
                  description:
                    'Up to 10 chosen creatures within 60 ft gain Advantage on attack rolls and saving throws until the start of your next turn (1/Long Rest, or spend 1 Rage to restore).',
                },
              },
            ],
          },
          {
            id: 'barb-zea-rage-gods',
            name: 'Rage of the Gods',
            source: 'class',
            sourceLabel: 'Path of the Zealot',
            level: 14,
            usesFormula: '1',
            reset: 'long',
            description:
              'When you activate your Rage, you can assume the form of a divine warrior for 1 minute (once per Long Rest): gain a Fly Speed equal to your Speed (hover), Resistance to Necrotic, Psychic, and Radiant damage, and when a creature within 30 ft would drop to 0 HP, you can take a Reaction to expend a Rage use to change its HP to your Barbarian level instead.',
            grants: [
              {
                id: 'g-zea-prevent-death',
                kind: 'inline-action',
                action: {
                  name: 'Rage of the Gods: Prevent 0 HP (1 Rage)',
                  actionTime: 'reaction',
                  range: '30 ft',
                  description:
                    'While Rage of the Gods is active, when a creature within 30 ft would drop to 0 HP, expend 1 Rage use to change its HP to your Barbarian level instead.',
                },
              },
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. BARD
  // =========================================================================
  {
    id: 'bard',
    name: 'Bard',
    hitDie: 8,
    caster: 'full',
    primaryAbility: ['cha'],
    saves: ['dex', 'cha'],
    builtin: true,
    features: [
      {
        id: 'bard-inspiration',
        name: 'Bardic Inspiration',
        source: 'class',
        sourceLabel: 'Bard',
        level: 1,
        usesFormula: 'CHA',
        reset: 'long',
        tiers: [
          { level: 1, value: 'd6 Bardic Inspiration die (Long Rest)' },
          { level: 5, value: 'd8 Bardic Inspiration die (Short/Long Rest)' },
          { level: 10, value: 'd10 Bardic Inspiration die (Short/Long Rest)' },
          { level: 15, value: 'd12 Bardic Inspiration die (Short/Long Rest)' },
        ],
        description:
          'As a Bonus Action, inspire another creature within 60 feet of yourself who can see or hear you. That creature gains one of your Bardic Inspiration dice (d6; d8 at L5, d10 at L10, d12 at L15). Within the next hour, when the creature fails a D20 Test, the creature can roll the Bardic Inspiration die and add the number rolled to the d20, potentially turning the failure into a success.',
        grants: [
          {
            id: 'g-bard-inspire',
            kind: 'inline-action',
            action: {
              name: 'Bardic Inspiration (1 Die)',
              actionTime: 'bonus',
              range: '60 ft',
              description:
                'Grant a creature within 60 ft one Bardic Inspiration die (1d6 / 1d8 at L5 / 1d10 at L10 / 1d12 at L15) for 1 hour to add to a failed D20 Test.',
            },
          },
        ],
      },
      {
        id: 'bard-spellcasting',
        name: 'Spellcasting',
        source: 'class',
        sourceLabel: 'Bard',
        level: 1,
        reset: 'none',
        description:
          'You have learned to cast spells through your bardic arts. Charisma is your spellcasting ability for your Bard spells, and you can use a Musical Instrument as a Spellcasting Focus.',
      },
      {
        id: 'bard-expertise',
        name: 'Expertise',
        source: 'class',
        sourceLabel: 'Bard',
        level: 2,
        reset: 'none',
        description:
          'You gain Expertise in two of your skill proficiencies of your choice. At Bard level 9, you gain Expertise in two more of your skill proficiencies of your choice.',
        grants: [
          { id: 'g-bard-exp-1', kind: 'skill-proficiency', tier: 'expert', level: 2 },
          { id: 'g-bard-exp-2', kind: 'skill-proficiency', tier: 'expert', level: 2 },
        ],
      },
      {
        id: 'bard-jack-of-all-trades',
        name: 'Jack of All Trades',
        source: 'class',
        sourceLabel: 'Bard',
        level: 2,
        reset: 'none',
        description:
          'You can add half your Proficiency Bonus (round down) to any ability check you make that uses a skill proficiency you lack and that doesn\'t otherwise use your Proficiency Bonus.',
      },
      {
        id: 'bard-font-of-inspiration',
        name: 'Font of Inspiration',
        source: 'class',
        sourceLabel: 'Bard',
        level: 5,
        reset: 'none',
        description:
          'You now regain all your expended uses of Bardic Inspiration when you finish a Short or Long Rest. In addition, you can expend a spell slot (no action required) to regain one expended use of Bardic Inspiration.',
      },
      {
        id: 'bard-countercharm',
        name: 'Countercharm',
        source: 'class',
        sourceLabel: 'Bard',
        level: 7,
        reset: 'none',
        description:
          'You can use musical notes or words of power to disrupt mind-influencing effects. If you or a creature within 30 feet of you fails a saving throw against an effect that applies the Charmed or Frightened condition, you can take a Reaction to cause the save to be rerolled, and the new roll has Advantage.',
        grants: [
          {
            id: 'g-bard-countercharm',
            kind: 'inline-action',
            action: {
              name: 'Countercharm',
              actionTime: 'reaction',
              range: '30 ft',
              description:
                'When you or a creature within 30 ft fails a save against Charmed or Frightened, cause the save to be rerolled with Advantage.',
            },
          },
        ],
      },
      {
        id: 'bard-expertise-9',
        name: 'Expertise (Additional)',
        source: 'class',
        sourceLabel: 'Bard',
        level: 9,
        reset: 'none',
        description:
          'You gain Expertise in two more of your skill proficiencies of your choice.',
        grants: [
          { id: 'g-bard-exp-3', kind: 'skill-proficiency', tier: 'expert', level: 9 },
          { id: 'g-bard-exp-4', kind: 'skill-proficiency', tier: 'expert', level: 9 },
        ],
      },
      {
        id: 'bard-magical-secrets',
        name: 'Magical Secrets',
        source: 'class',
        sourceLabel: 'Bard',
        level: 10,
        reset: 'none',
        description:
          'You\'ve learned secrets from various magical traditions. Whenever you reach a Bard level (including this level) and the Prepared Spells number in the Bard Features table increases, you can choose any of your new prepared spells from the Bard, Cleric, Druid, and Wizard spell lists, and the chosen spells count as Bard spells for you.',
      },
      {
        id: 'bard-superior-inspiration',
        name: 'Superior Inspiration',
        source: 'class',
        sourceLabel: 'Bard',
        level: 18,
        reset: 'none',
        description:
          'When you roll Initiative and have fewer than two uses of Bardic Inspiration left, you regain expended uses until you have two.',
      },
      {
        id: 'bard-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Bard',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify.',
      },
      {
        id: 'bard-words-of-creation',
        name: 'Words of Creation',
        source: 'class',
        sourceLabel: 'Bard',
        level: 20,
        reset: 'none',
        description:
          'You have mastered two of the Primeval Words of Creation: the words of life and death. You therefore always have the *Power Word Heal* and *Power Word Kill* spells prepared. When you cast either spell, you can target a second creature with it if that creature is within 10 feet of the first target.',
        grants: [
          { id: 'g-bard-pwh', kind: 'spell', librarySpellId: 'power-word-heal', alwaysPrepared: true, level: 20 },
          { id: 'g-bard-pwk', kind: 'spell', librarySpellId: 'power-word-kill', alwaysPrepared: true, level: 20 },
        ],
      },
    ],
    subclasses: [
      {
        id: 'bard-dance',
        name: 'College of Dance',
        description: 'Move in harmony with the cosmos, weaving agile unarmed strikes and inspiring footwork.',
        features: [
          {
            id: 'bard-dance-dazzling',
            name: 'Dazzling Footwork',
            source: 'class',
            sourceLabel: 'College of Dance',
            level: 3,
            reset: 'none',
            description:
              'While you aren\'t wearing armor or wielding a Shield, you gain the following benefits:\n• *Dance Virtuoso:* Advantage on any Charisma (Performance) check that involves you dancing.\n• *Unarmored Defense:* Your base Armor Class equals 10 + your Dexterity modifier + your Charisma modifier.\n• *Agile Strikes:* When you expend a use of your Bardic Inspiration as part of an action, a Bonus Action, or a Reaction, you can make one Unarmed Strike as part of that same action, Bonus Action, or Reaction.\n• *Bardic Damage:* You can use Dexterity instead of Strength for the attack rolls of your Unarmed Strikes, and deal Bludgeoning damage equal to a roll of your Bardic Inspiration die + your Dexterity modifier.',
          },
          {
            id: 'bard-dance-inspiring-movement',
            name: 'Inspiring Movement',
            source: 'class',
            sourceLabel: 'College of Dance',
            level: 6,
            reset: 'none',
            description:
              'When an enemy you can see ends its turn within 5 feet of you, you can take a Reaction and expend one use of your Bardic Inspiration to move up to half your Speed. Then one ally of your choice within 30 feet of you can also move up to half their Speed using their Reaction. None of this feature\'s movement provokes Opportunity Attacks.',
            grants: [
              {
                id: 'g-dance-inspiring-move',
                kind: 'inline-action',
                action: {
                  name: 'Inspiring Movement (1 Bardic Insp.)',
                  actionTime: 'reaction',
                  range: '5 ft trigger / 30 ft ally',
                  description:
                    'When an enemy ends its turn within 5 ft, spend 1 Bardic Inspiration to move up to half your Speed (plus 1 ally within 30 ft moves up to half Speed as Reaction) without Opportunity Attacks.',
                },
              },
            ],
          },
          {
            id: 'bard-dance-tandem-footwork',
            name: 'Tandem Footwork',
            source: 'class',
            sourceLabel: 'College of Dance',
            level: 6,
            reset: 'none',
            description:
              'When you roll Initiative, you can expend one use of your Bardic Inspiration if you don\'t have the Incapacitated condition. When you do so, roll your Bardic Inspiration die; you and each ally within 30 feet of you who can see or hear you gains a bonus to Initiative equal to the number rolled.',
          },
          {
            id: 'bard-dance-leading-evasion',
            name: 'Leading Evasion',
            source: 'class',
            sourceLabel: 'College of Dance',
            level: 14,
            reset: 'none',
            description:
              'When you are subjected to an effect that allows you to make a Dexterity saving throw to take only half damage, you instead take no damage if you succeed on the saving throw and only half damage if you fail. You can share this benefit with creatures within 5 feet of you.',
          },
        ],
      },
      {
        id: 'bard-glamour',
        name: 'College of Glamour',
        description: 'Weave beguiling Feywild magic into songs and stories of otherworldly majesty.',
        features: [
          {
            id: 'bard-glamour-beguiling',
            name: 'Beguiling Magic',
            source: 'class',
            sourceLabel: 'College of Glamour',
            level: 3,
            usesFormula: '1',
            reset: 'long',
            description:
              'You always have the *Charm Person* and *Mirror Image* spells prepared. In addition, immediately after you cast an Enchantment or Illusion spell using a spell slot, you can cause a creature you can see within 60 feet of yourself to make a Wisdom saving throw against your spell save DC. On a failed save, the target has the Charmed or Frightened condition (your choice) for 1 minute. Restore use on a Long Rest or by expending one use of Bardic Inspiration.',
            grants: [
              { id: 'g-glam-cp', kind: 'spell', librarySpellId: 'charm-person', alwaysPrepared: true, level: 3 },
              { id: 'g-glam-mi', kind: 'spell', librarySpellId: 'mirror-image', alwaysPrepared: true, level: 3 },
            ],
          },
          {
            id: 'bard-glamour-mantle-inspiration',
            name: 'Mantle of Inspiration',
            source: 'class',
            sourceLabel: 'College of Glamour',
            level: 3,
            reset: 'none',
            description:
              'As a Bonus Action, expend a use of Bardic Inspiration, rolling a Bardic Inspiration die. Choose a number of other creatures within 60 feet of yourself, up to your Charisma modifier (minimum 1). Each of those creatures gains Temporary Hit Points equal to two times the number rolled on the Bardic Inspiration die, and each can then use its Reaction to move up to its Speed without provoking Opportunity Attacks.',
            grants: [
              {
                id: 'g-glam-mantle-insp',
                kind: 'inline-action',
                action: {
                  name: 'Mantle of Inspiration (1 Bardic Insp.)',
                  actionTime: 'bonus',
                  range: '60 ft (up to CHA allies)',
                  description:
                    'Spend 1 Bardic Inspiration: up to CHA modifier allies within 60 ft gain Temp HP equal to 2× the roll and can use their Reaction to move up to their Speed without Opportunity Attacks.',
                },
              },
            ],
          },
          {
            id: 'bard-glamour-mantle-majesty',
            name: 'Mantle of Majesty',
            source: 'class',
            sourceLabel: 'College of Glamour',
            level: 6,
            usesFormula: '1',
            reset: 'long',
            description:
              'You always have the *Command* spell prepared. As a Bonus Action, cast *Command* without expending a spell slot, and you take on an unearthly appearance for 1 minute (Concentration). During this time, you can cast *Command* as a Bonus Action without expending a spell slot, and any creature Charmed by you automatically fails its saving throw against the *Command* you cast with this feature. Restore on a Long Rest or by expending a level 3+ spell slot.',
            grants: [
              { id: 'g-glam-cmd', kind: 'spell', librarySpellId: 'command', alwaysPrepared: true, level: 6 },
              {
                id: 'g-glam-mantle-majesty',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Mantle of Majesty (Free Command)',
                  actionTime: 'bonus',
                  range: '60 ft',
                  ability: 'cha',
                  saveAbility: 'wis',
                  description:
                    'Cast Command without a slot and assume Mantle of Majesty for 1 min (Concentration), casting Command as a Bonus Action each turn (Charmed targets auto-fail).',
                },
              },
            ],
          },
          {
            id: 'bard-glamour-unbreakable',
            name: 'Unbreakable Majesty',
            source: 'class',
            sourceLabel: 'College of Glamour',
            level: 14,
            usesFormula: '1',
            reset: 'short',
            description:
              'As a Bonus Action, assume a majesticallyouard presence for 1 minute. Whenever any creature hits you with an attack roll for the first time on a turn, the attacker must succeed on a Charisma saving throw against your spell save DC, or the attack misses instead.',
            grants: [
              {
                id: 'g-glam-unbreakable',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'short' },
                action: {
                  name: 'Unbreakable Majesty',
                  actionTime: 'bonus',
                  range: 'Self',
                  ability: 'cha',
                  saveAbility: 'cha',
                  description:
                    'For 1 minute, the first time each turn a creature hits you with an attack roll, it must pass a CHA save vs. your spell save DC or the attack misses (1/Short or Long Rest).',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'bard-lore',
        name: 'College of Lore',
        description: 'Plumb the depths of magical knowledge, cutting words, and scholarly secrets.',
        features: [
          {
            id: 'bard-lore-proficiencies',
            name: 'Bonus Proficiencies',
            source: 'class',
            sourceLabel: 'College of Lore',
            level: 3,
            reset: 'none',
            description:
              'You gain proficiency with three skills of your choice.',
            grants: [
              { id: 'g-lore-sk-1', kind: 'skill-proficiency', tier: 'prof', level: 3 },
              { id: 'g-lore-sk-2', kind: 'skill-proficiency', tier: 'prof', level: 3 },
              { id: 'g-lore-sk-3', kind: 'skill-proficiency', tier: 'prof', level: 3 },
            ],
          },
          {
            id: 'bard-lore-cutting-words',
            name: 'Cutting Words',
            source: 'class',
            sourceLabel: 'College of Lore',
            level: 3,
            reset: 'none',
            description:
              'When a creature that you can see within 60 feet of yourself makes a damage roll or succeeds on an ability check or attack roll, you can take a Reaction to expend one use of your Bardic Inspiration; roll your Bardic Inspiration die, and subtract the number rolled from the creature\'s roll, reducing the damage or potentially turning the success into a failure.',
            grants: [
              {
                id: 'g-lore-cutting-words',
                kind: 'inline-action',
                action: {
                  name: 'Cutting Words (1 Bardic Insp.)',
                  actionTime: 'reaction',
                  range: '60 ft',
                  description:
                    'When a visible creature within 60 ft makes a damage roll or succeeds on an ability check or attack roll, spend 1 Bardic Inspiration and subtract the roll from their total.',
                },
              },
            ],
          },
          {
            id: 'bard-lore-magical-discoveries',
            name: 'Magical Discoveries',
            source: 'class',
            sourceLabel: 'College of Lore',
            level: 6,
            reset: 'none',
            description:
              'You learn two spells of your choice from the Cleric, Druid, or Wizard spell list (a cantrip or a spell for which you have spell slots). You always have the chosen spells prepared, and whenever you gain a Bard level, you can replace one of the spells with another eligible spell.',
            grants: [
              {
                id: 'g-lore-md-1',
                kind: 'spell-choice',
                constraints: { minLevel: 0, maxLevel: 9, classes: ['Cleric', 'Druid', 'Wizard'] },
                alwaysPrepared: true,
                level: 6,
              },
              {
                id: 'g-lore-md-2',
                kind: 'spell-choice',
                constraints: { minLevel: 0, maxLevel: 9, classes: ['Cleric', 'Druid', 'Wizard'] },
                alwaysPrepared: true,
                level: 6,
              },
            ],
          },
          {
            id: 'bard-lore-peerless-skill',
            name: 'Peerless Skill',
            source: 'class',
            sourceLabel: 'College of Lore',
            level: 14,
            reset: 'none',
            description:
              'When you make an ability check or attack roll and fail, you can expend one use of Bardic Inspiration; roll the Bardic Inspiration die, and add the number rolled to the d20, potentially turning a failure into a success. On a failure, the Bardic Inspiration isn\'t expended.',
          },
        ],
      },
      {
        id: 'bard-valor',
        name: 'College of Valor',
        description: 'Sing the deeds of heroes on the front lines with martial arms, armor, and battle magic.',
        features: [
          {
            id: 'bard-valor-combat-inspiration',
            name: 'Combat Inspiration',
            source: 'class',
            sourceLabel: 'College of Valor',
            level: 3,
            reset: 'none',
            description:
              'A creature that has a Bardic Inspiration die from you can use it for either of the following effects:\n• *Defense:* When the creature is hit by an attack roll, that creature can use its Reaction to roll the Bardic Inspiration die and add the number rolled to its AC against that attack, potentially causing the attack to miss.\n• *Offense:* Immediately after the creature hits a target with an attack roll, the creature can roll the Bardic Inspiration die and add the number rolled to the attack\'s damage against the target.',
          },
          {
            id: 'bard-valor-martial-training',
            name: 'Martial Training',
            source: 'class',
            sourceLabel: 'College of Valor',
            level: 3,
            reset: 'none',
            proficiencyGrants: { armor: ['Medium Armor', 'Shields'], weapons: ['Martial Weapons'] },
            description:
              'You gain proficiency with Martial weapons and training with Medium armor and Shields. In addition, you can use a Simple or Martial weapon as a Spellcasting Focus to cast spells from your Bard spell list.',
          },
          {
            id: 'bard-valor-extra-attack',
            name: 'Extra Attack',
            source: 'class',
            sourceLabel: 'College of Valor',
            level: 6,
            reset: 'none',
            description:
              'You can attack twice instead of once whenever you take the Attack action on your turn. In addition, you can cast one of your cantrips that has a casting time of an action in place of one of those attacks.',
          },
          {
            id: 'bard-valor-battle-magic',
            name: 'Battle Magic',
            source: 'class',
            sourceLabel: 'College of Valor',
            level: 14,
            reset: 'none',
            description:
              'After you cast a spell that has a casting time of an action, you can make one attack with a weapon as a Bonus Action.',
            grants: [
              {
                id: 'g-valor-battle-magic',
                kind: 'inline-action',
                action: {
                  name: 'Battle Magic (Bonus Weapon Attack)',
                  actionTime: 'bonus',
                  range: 'Weapon Range',
                  description:
                    'After you cast a spell that has a casting time of an action, make one attack with a weapon as a Bonus Action.',
                },
              },
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. CLERIC
  // =========================================================================
  {
    id: 'cleric',
    name: 'Cleric',
    hitDie: 8,
    caster: 'full',
    primaryAbility: ['wis'],
    saves: ['wis', 'cha'],
    builtin: true,
    features: [
      {
        id: 'cleric-spellcasting',
        name: 'Spellcasting',
        source: 'class',
        sourceLabel: 'Cleric',
        level: 1,
        reset: 'none',
        description:
          'You have learned to cast spells through prayer and meditation. Wisdom is your spellcasting ability for your Cleric spells, and you can use a Holy Symbol as a Spellcasting Focus.',
      },
      {
        id: 'cleric-divine-order',
        name: 'Divine Order',
        source: 'class',
        sourceLabel: 'Cleric',
        level: 1,
        reset: 'none',
        description:
          'You have dedicated yourself to one of the following sacred roles of your choice:\n• *Protector:* Trained for battle, you gain proficiency with Martial weapons and training with Heavy armor.\n• *Thaumaturge:* You know one extra cantrip from the Cleric spell list. In addition, your mystical connection to the divine gives you a bonus to your Intelligence (Arcana or Religion) checks equal to your Wisdom modifier (minimum of +1).',
      },
      {
        id: 'cleric-channel-divinity',
        name: 'Channel Divinity',
        source: 'class',
        sourceLabel: 'Cleric',
        level: 2,
        usesFormula: 'CHANNEL_DIVINITY_CLERIC',
        reset: 'long',
        rechargeFormula: '1',
        tiers: [
          { level: 2, value: '2 Channel Divinity uses · Divine Spark (1d8 + WIS)' },
          { level: 6, value: '3 Channel Divinity uses · Divine Spark (1d8 + WIS)' },
          { level: 7, value: '3 Channel Divinity uses · Divine Spark (2d8 + WIS)' },
          { level: 13, value: '3 Channel Divinity uses · Divine Spark (3d8 + WIS)' },
          { level: 18, value: '4 Channel Divinity uses · Divine Spark (4d8 + WIS)' },
        ],
        description:
          'You can channel divine energy directly from the Outer Planes to fuel magical effects. You start with two such effects:\n• *Divine Spark:* As a Magic action, point your Holy Symbol at another creature you can see within 30 feet and roll 1d8 (2d8 at L7, 3d8 at L13, 4d8 at L18) + your Wisdom modifier. You either restore Hit Points to the creature equal to that total, or force it to make a Constitution saving throw (Necrotic or Radiant damage on a failed save, or half on a success).\n• *Turn Undead:* As a Magic action, present your Holy Symbol and censure Undead creatures. Each Undead of your choice within 30 feet of you must make a Wisdom saving throw. If the creature fails its save, it has the Frightened and Incapacitated conditions for 1 minute.\nYou regain 1 expended use on a Short Rest and all uses on a Long Rest.',
        grants: [
          {
            id: 'g-cleric-divine-spark',
            kind: 'inline-action',
            action: {
              name: 'Channel Divinity: Divine Spark',
              actionTime: 'action',
              range: '30 ft',
              ability: 'wis',
              saveAbility: 'con',
              damageDice: '1d8',
              damageType: 'radiant / necrotic / healing',
              description:
                'Spend 1 Channel Divinity: heal a creature within 30 ft for 1d8 (2d8 L7, 3d8 L13, 4d8 L18) + WIS mod, OR force a CON save for Radiant/Necrotic damage (half on success).',
            },
          },
          {
            id: 'g-cleric-turn-undead',
            kind: 'inline-action',
            action: {
              name: 'Channel Divinity: Turn Undead',
              actionTime: 'action',
              range: '30 ft',
              ability: 'wis',
              saveAbility: 'wis',
              description:
                'Spend 1 Channel Divinity: each chosen Undead within 30 ft must make a WIS save or be Frightened and Incapacitated for 1 minute (plus take WIS mod d8s Radiant damage at L5+ from Sear Undead).',
            },
          },
        ],
      },
      {
        id: 'cleric-sear-undead',
        name: 'Sear Undead',
        source: 'class',
        sourceLabel: 'Cleric',
        level: 5,
        reset: 'none',
        description:
          'Whenever you use Turn Undead, you can roll a number of d8s equal to your Wisdom modifier (minimum of 1d8) and add the rolls together. Each Undead that fails its saving throw against that use of Turn Undead takes Radiant damage equal to the roll\'s total. This damage doesn\'t end the turn effect.',
      },
      {
        id: 'cleric-blessed-strikes',
        name: 'Blessed Strikes',
        source: 'class',
        sourceLabel: 'Cleric',
        level: 7,
        reset: 'none',
        description:
          'Divine power infuses you in battle. Choose one of the following options:\n• *Divine Strike:* Once on each of your turns when you hit a creature with an attack roll using a weapon, you can cause the target to take an extra 1d8 Necrotic or Radiant damage (your choice).\n• *Potent Spellcasting:* Add your Wisdom modifier to the damage you deal with any Cleric cantrip.',
      },
      {
        id: 'cleric-divine-intervention',
        name: 'Divine Intervention',
        source: 'class',
        sourceLabel: 'Cleric',
        level: 10,
        usesFormula: '1',
        reset: 'long',
        description:
          'You can call on your deity or pantheon to intervene on your behalf. As a Magic action, choose any Cleric spell of level 5 or lower that doesn\'t require a Reaction to cast. As part of the same action, you cast that spell without expending a spell slot or needing Material components. You can\'t use this feature again until you finish a Long Rest.',
        grants: [
          {
            id: 'g-cleric-divine-intervention',
            kind: 'inline-action',
            uses: { formula: '1', reset: 'long' },
            action: {
              name: 'Divine Intervention (Cast L5 or Lower Cleric Spell)',
              actionTime: 'action',
              range: 'Special',
              description:
                'As a Magic action, cast any Cleric spell of level 5 or lower (that doesn\'t require a Reaction) without expending a spell slot or Material components (1/Long Rest).',
            },
          },
        ],
      },
      {
        id: 'cleric-improved-blessed-strikes',
        name: 'Improved Blessed Strikes',
        source: 'class',
        sourceLabel: 'Cleric',
        level: 14,
        reset: 'none',
        description:
          'The option you chose for Blessed Strikes grows more powerful:\n• *Divine Strike:* The extra damage of your Divine Strike increases to 2d8.\n• *Potent Spellcasting:* When you cast a Cleric cantrip and deal damage to a creature with it, you can give vitality to yourself or another creature within 60 feet of yourself, granting Temporary Hit Points equal to twice your Wisdom modifier.',
      },
      {
        id: 'cleric-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Cleric',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify.',
      },
      {
        id: 'cleric-greater-divine-intervention',
        name: 'Greater Divine Intervention',
        source: 'class',
        sourceLabel: 'Cleric',
        level: 20,
        reset: 'none',
        description:
          'You can call on even more powerful divine intervention. When you use your Divine Intervention feature, you can choose *Wish* when you select a spell. If you do so, you can\'t use Divine Intervention again until you finish 2d4 Long Rests.',
      },
    ],
    subclasses: [
      {
        id: 'cleric-life',
        name: 'Life Domain',
        description: 'Soothe the hurts of the world with positive energy and supreme healing.',
        features: [
          {
            id: 'cleric-life-disciple',
            name: 'Disciple of Life',
            source: 'class',
            sourceLabel: 'Life Domain',
            level: 3,
            reset: 'none',
            description:
              'When a spell you cast with a spell slot restores Hit Points to a creature, that creature regains additional Hit Points on the turn you cast the spell. The additional Hit Points equal 2 plus the spell slot\'s level.',
          },
          {
            id: 'cleric-life-spells',
            name: 'Life Domain Spells',
            source: 'class',
            sourceLabel: 'Life Domain',
            level: 3,
            reset: 'none',
            description:
              'Your connection to this divine domain ensures you always have certain spells ready:\n• *Level 3:* Aid, Bless, Cure Wounds, Lesser Restoration\n• *Level 5:* Mass Healing Word, Revivify\n• *Level 7:* Aura of Life, Death Ward\n• *Level 9:* Greater Restoration, Mass Cure Wounds',
            grants: [
              { id: 'g-life-aid', kind: 'spell', librarySpellId: 'aid', alwaysPrepared: true, level: 3 },
              { id: 'g-life-bless', kind: 'spell', librarySpellId: 'bless', alwaysPrepared: true, level: 3 },
              { id: 'g-life-cw', kind: 'spell', librarySpellId: 'cure-wounds', alwaysPrepared: true, level: 3 },
              { id: 'g-life-lr', kind: 'spell', librarySpellId: 'lesser-restoration', alwaysPrepared: true, level: 3 },
              { id: 'g-life-mhw', kind: 'spell', librarySpellId: 'mass-healing-word', alwaysPrepared: true, level: 5 },
              { id: 'g-life-rev', kind: 'spell', librarySpellId: 'revivify', alwaysPrepared: true, level: 5 },
              { id: 'g-life-aol', kind: 'spell', librarySpellId: 'aura-of-life', alwaysPrepared: true, level: 7 },
              { id: 'g-life-dw', kind: 'spell', librarySpellId: 'death-ward', alwaysPrepared: true, level: 7 },
              { id: 'g-life-gr', kind: 'spell', librarySpellId: 'greater-restoration', alwaysPrepared: true, level: 9 },
              { id: 'g-life-mcw', kind: 'spell', librarySpellId: 'mass-cure-wounds', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'cleric-life-preserve',
            name: 'Preserve Life',
            source: 'class',
            sourceLabel: 'Life Domain',
            level: 3,
            reset: 'none',
            description:
              'As a Magic action, present your Holy Symbol and expend a use of your Channel Divinity to evoke healing energy that can restore a number of Hit Points equal to five times your Cleric level. Choose Bloodied creatures within 30 feet of yourself (which can include you), and divide those Hit Points among them. This feature can restore a creature to no more than half its Hit Point maximum.',
            grants: [
              {
                id: 'g-life-preserve',
                kind: 'inline-action',
                action: {
                  name: 'Channel Divinity: Preserve Life',
                  actionTime: 'action',
                  range: '30 ft',
                  damageType: 'healing',
                  description:
                    'Spend 1 Channel Divinity to restore up to 5 × Cleric level HP divided among Bloodied creatures within 30 ft (up to half each target\'s max HP).',
                },
              },
            ],
          },
          {
            id: 'cleric-life-blessed-healer',
            name: 'Blessed Healer',
            source: 'class',
            sourceLabel: 'Life Domain',
            level: 6,
            reset: 'none',
            description:
              'The healing spells you cast on others heal you as well. Immediately after you cast a spell with a spell slot that restores Hit Points to one or more creatures other than yourself, you regain Hit Points equal to 2 plus the spell slot\'s level.',
          },
          {
            id: 'cleric-life-supreme-healing',
            name: 'Supreme Healing',
            source: 'class',
            sourceLabel: 'Life Domain',
            level: 17,
            reset: 'none',
            description:
              'When you would normally roll one or more dice to restore Hit Points to a creature with a spell or Channel Divinity, don\'t roll those dice for the healing; instead use the highest number possible for each die.',
          },
        ],
      },
      {
        id: 'cleric-light',
        name: 'Light Domain',
        description: 'Bring divine power to bear as searing flame, warding flares, and revelation.',
        features: [
          {
            id: 'cleric-light-spells',
            name: 'Light Domain Spells',
            source: 'class',
            sourceLabel: 'Light Domain',
            level: 3,
            reset: 'none',
            description:
              'Your connection to this divine domain ensures you always have certain spells ready:\n• *Level 3:* Burning Hands, Faerie Fire, Scorching Ray, See Invisibility\n• *Level 5:* Daylight, Fireball\n• *Level 7:* Arcane Eye, Wall of Fire\n• *Level 9:* Flame Strike, Scrying',
            grants: [
              { id: 'g-light-bh', kind: 'spell', librarySpellId: 'burning-hands', alwaysPrepared: true, level: 3 },
              { id: 'g-light-ff', kind: 'spell', librarySpellId: 'faerie-fire', alwaysPrepared: true, level: 3 },
              { id: 'g-light-sr', kind: 'spell', librarySpellId: 'scorching-ray', alwaysPrepared: true, level: 3 },
              { id: 'g-light-si', kind: 'spell', librarySpellId: 'see-invisibility', alwaysPrepared: true, level: 3 },
              { id: 'g-light-day', kind: 'spell', librarySpellId: 'daylight', alwaysPrepared: true, level: 5 },
              { id: 'g-light-fb', kind: 'spell', librarySpellId: 'fireball', alwaysPrepared: true, level: 5 },
              { id: 'g-light-ae', kind: 'spell', librarySpellId: 'arcane-eye', alwaysPrepared: true, level: 7 },
              { id: 'g-light-wof', kind: 'spell', librarySpellId: 'wall-of-fire', alwaysPrepared: true, level: 7 },
              { id: 'g-light-fs', kind: 'spell', librarySpellId: 'flame-strike', alwaysPrepared: true, level: 9 },
              { id: 'g-light-scry', kind: 'spell', librarySpellId: 'scrying', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'cleric-light-radiance',
            name: 'Radiance of the Dawn',
            source: 'class',
            sourceLabel: 'Light Domain',
            level: 3,
            reset: 'none',
            description:
              'As a Magic action, present your Holy Symbol and expend a use of your Channel Divinity to emit a flash of light in a 30-foot Emanation originating from yourself. Any Magical Darkness in that area is dispelled. Additionally, each creature of your choice in that area must make a Constitution saving throw, taking Radiant damage equal to 2d10 plus your Cleric level on a failed save or half as much damage on a successful one.',
            grants: [
              {
                id: 'g-light-radiance',
                kind: 'inline-action',
                action: {
                  name: 'Channel Divinity: Radiance of the Dawn',
                  actionTime: 'action',
                  range: '30-ft Emanation',
                  ability: 'wis',
                  saveAbility: 'con',
                  damageDice: '2d10',
                  damageType: 'radiant',
                  description:
                    'Spend 1 Channel Divinity: dispel Magical Darkness in 30-ft Emanation; chosen creatures make a CON save or take 2d10 + Cleric level Radiant damage (half on success).',
                },
              },
            ],
          },
          {
            id: 'cleric-light-warding-flare',
            name: 'Warding Flare',
            source: 'class',
            sourceLabel: 'Light Domain',
            level: 3,
            usesFormula: 'WIS',
            reset: 'long',
            description:
              'When a creature that you can see within 30 feet of yourself makes an attack roll, you can take a Reaction to impose Disadvantage on the attack roll, causing light to flare before it hits or misses.',
            grants: [
              {
                id: 'g-light-warding-flare',
                kind: 'inline-action',
                action: {
                  name: 'Warding Flare',
                  actionTime: 'reaction',
                  range: '30 ft',
                  description:
                    'When a visible creature within 30 ft makes an attack roll, impose Disadvantage on the roll (at L6+, also grant target 2d6 + WIS Temp HP).',
                },
              },
            ],
          },
          {
            id: 'cleric-light-improved-flare',
            name: 'Improved Warding Flare',
            source: 'class',
            sourceLabel: 'Light Domain',
            level: 6,
            reset: 'none',
            description:
              'You regain all expended uses of your Warding Flare when you finish a Short or Long Rest. In addition, whenever you use Warding Flare, you can give the target of the triggering attack a number of Temporary Hit Points equal to 2d6 plus your Wisdom modifier.',
          },
          {
            id: 'cleric-light-corona',
            name: 'Corona of Light',
            source: 'class',
            sourceLabel: 'Light Domain',
            level: 17,
            reset: 'none',
            description:
              'As a Magic action, cause yourself to emit an aura of sunlight that lasts for 1 minute (60 ft Bright Light, +30 ft Dim Light). Your enemies in the Bright Light have Disadvantage on saving throws against your Radiance of the Dawn and any spell that deals Fire or Radiant damage.',
            grants: [
              {
                id: 'g-light-corona',
                kind: 'inline-action',
                action: {
                  name: 'Corona of Light',
                  actionTime: 'action',
                  range: 'Self (60 ft Bright Light)',
                  description:
                    'Emit sunlight for 1 minute (60 ft Bright / +30 ft Dim). Enemies in Bright Light have Disadvantage on saves vs. Radiance of the Dawn and Fire/Radiant spells.',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'cleric-trickery',
        name: 'Trickery Domain',
        description: 'Delight in deception, illusion, and stealth to subvert tyranny and mock the proud.',
        features: [
          {
            id: 'cleric-trickery-blessing',
            name: 'Blessing of the Trickster',
            source: 'class',
            sourceLabel: 'Trickery Domain',
            level: 3,
            reset: 'none',
            description:
              'As a Magic action, choose yourself or a willing creature within 30 feet of yourself to have Advantage on Dexterity (Stealth) checks until you finish a Long Rest or use this feature again.',
            grants: [
              {
                id: 'g-trk-blessing',
                kind: 'inline-action',
                action: {
                  name: 'Blessing of the Trickster',
                  actionTime: 'action',
                  range: '30 ft',
                  description:
                    'Grant yourself or a willing creature within 30 ft Advantage on Dexterity (Stealth) checks until your next Long Rest or you use this feature again.',
                },
              },
            ],
          },
          {
            id: 'cleric-trickery-duplicity',
            name: 'Invoke Duplicity',
            source: 'class',
            sourceLabel: 'Trickery Domain',
            level: 3,
            reset: 'none',
            description:
              'As a Bonus Action, expend one use of your Channel Divinity to create a perfect visual illusion of yourself in an unoccupied space you can see within 30 feet for 1 minute:\n• *Cast Spells:* You can cast spells as though you were in the illusion\'s space, using your own senses.\n• *Distract:* When both you and your illusion are within 5 feet of a creature that can see the illusion, you have Advantage on attack rolls against that creature.\n• *Move:* As a Bonus Action, move the illusion up to 30 feet to an unoccupied space you can see within 120 feet of yourself.',
            grants: [
              {
                id: 'g-trk-duplicity',
                kind: 'inline-action',
                action: {
                  name: 'Channel Divinity: Invoke Duplicity (Create / Move)',
                  actionTime: 'bonus',
                  range: '30 ft (move 30 ft within 120 ft)',
                  description:
                    'Spend 1 Channel Divinity to create an illusory duplicate for 1 minute (cast spells from its space; Advantage on attacks when both within 5 ft). Move it up to 30 ft as a Bonus Action (swap places at L6+).',
                },
              },
            ],
          },
          {
            id: 'cleric-trickery-spells',
            name: 'Trickery Domain Spells',
            source: 'class',
            sourceLabel: 'Trickery Domain',
            level: 3,
            reset: 'none',
            description:
              'Your connection to this divine domain ensures you always have certain spells ready:\n• *Level 3:* Charm Person, Disguise Self, Invisibility, Pass without Trace\n• *Level 5:* Hypnotic Pattern, Nondetection\n• *Level 7:* Confusion, Dimension Door\n• *Level 9:* Dominate Person, Modify Memory',
            grants: [
              { id: 'g-trk-cp', kind: 'spell', librarySpellId: 'charm-person', alwaysPrepared: true, level: 3 },
              { id: 'g-trk-ds', kind: 'spell', librarySpellId: 'disguise-self', alwaysPrepared: true, level: 3 },
              { id: 'g-trk-inv', kind: 'spell', librarySpellId: 'invisibility', alwaysPrepared: true, level: 3 },
              { id: 'g-trk-pwt', kind: 'spell', librarySpellId: 'pass-without-trace', alwaysPrepared: true, level: 3 },
              { id: 'g-trk-hp', kind: 'spell', librarySpellId: 'hypnotic-pattern', alwaysPrepared: true, level: 5 },
              { id: 'g-trk-nd', kind: 'spell', librarySpellId: 'nondetection', alwaysPrepared: true, level: 5 },
              { id: 'g-trk-conf', kind: 'spell', librarySpellId: 'confusion', alwaysPrepared: true, level: 7 },
              { id: 'g-trk-dd', kind: 'spell', librarySpellId: 'dimension-door', alwaysPrepared: true, level: 7 },
              { id: 'g-trk-dp', kind: 'spell', librarySpellId: 'dominate-person', alwaysPrepared: true, level: 9 },
              { id: 'g-trk-mm', kind: 'spell', librarySpellId: 'modify-memory', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'cleric-trickery-transposition',
            name: 'Trickster\'s Transposition',
            source: 'class',
            sourceLabel: 'Trickery Domain',
            level: 6,
            reset: 'none',
            description:
              'Whenever you take the Bonus Action to create or move the illusion of your Invoke Duplicity, you can teleport, swapping places with the illusion.',
          },
          {
            id: 'cleric-trickery-improved-duplicity',
            name: 'Improved Duplicity',
            source: 'class',
            sourceLabel: 'Trickery Domain',
            level: 17,
            reset: 'none',
            description:
              'The illusion of your Invoke Duplicity has grown more powerful: while the illusion is within 5 feet of a creature, you and your allies have Advantage on attack rolls against that creature; and when the illusion ends, you or a creature of your choice within 5 feet of it regains Hit Points equal to your Cleric level.',
          },
        ],
      },
      {
        id: 'cleric-war',
        name: 'War Domain',
        description: 'Excel in battle, inspiring others to fight the good fight with guided strikes and martial valor.',
        features: [
          {
            id: 'cleric-war-guided-strike',
            name: 'Guided Strike',
            source: 'class',
            sourceLabel: 'War Domain',
            level: 3,
            reset: 'none',
            description:
              'When you or a creature within 30 feet of you misses with an attack roll, you can expend one use of your Channel Divinity and give that roll a +10 bonus, potentially causing it to hit. When you use this feature to benefit another creature\'s attack roll, you must take a Reaction to do so.',
            grants: [
              {
                id: 'g-war-guided-strike',
                kind: 'inline-action',
                action: {
                  name: 'Channel Divinity: Guided Strike (+10 to Hit)',
                  actionTime: 'reaction',
                  range: 'Self (no action) / 30 ft (Reaction)',
                  description:
                    'When you or a creature within 30 ft misses an attack roll, spend 1 Channel Divinity to add +10 to that roll (Reaction for an ally).',
                },
              },
            ],
          },
          {
            id: 'cleric-war-spells',
            name: 'War Domain Spells',
            source: 'class',
            sourceLabel: 'War Domain',
            level: 3,
            reset: 'none',
            description:
              'Your connection to this divine domain ensures you always have certain spells ready:\n• *Level 3:* Guiding Bolt, Magic Weapon, Shield of Faith, Spiritual Weapon\n• *Level 5:* Crusader\'s Mantle, Spirit Guardians\n• *Level 7:* Fire Shield, Freedom of Movement\n• *Level 9:* Hold Monster, Steel Wind Strike',
            grants: [
              { id: 'g-war-gb', kind: 'spell', librarySpellId: 'guiding-bolt', alwaysPrepared: true, level: 3 },
              { id: 'g-war-mw', kind: 'spell', librarySpellId: 'magic-weapon', alwaysPrepared: true, level: 3 },
              { id: 'g-war-sof', kind: 'spell', librarySpellId: 'shield-of-faith', alwaysPrepared: true, level: 3 },
              { id: 'g-war-sw', kind: 'spell', librarySpellId: 'spiritual-weapon', alwaysPrepared: true, level: 3 },
              { id: 'g-war-cm', kind: 'spell', librarySpellId: 'crusaders-mantle', alwaysPrepared: true, level: 5 },
              { id: 'g-war-sg', kind: 'spell', librarySpellId: 'spirit-guardians', alwaysPrepared: true, level: 5 },
              { id: 'g-war-fs', kind: 'spell', librarySpellId: 'fire-shield', alwaysPrepared: true, level: 7 },
              { id: 'g-war-fom', kind: 'spell', librarySpellId: 'freedom-of-movement', alwaysPrepared: true, level: 7 },
              { id: 'g-war-hm', kind: 'spell', librarySpellId: 'hold-monster', alwaysPrepared: true, level: 9 },
              { id: 'g-war-sws', kind: 'spell', librarySpellId: 'steel-wind-strike', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'cleric-war-priest',
            name: 'War Priest',
            source: 'class',
            sourceLabel: 'War Domain',
            level: 3,
            usesFormula: 'WIS',
            reset: 'short',
            description:
              'As a Bonus Action, you can make one attack with a weapon or an Unarmed Strike. You can use this Bonus Action a number of times equal to your Wisdom modifier (minimum of once), and you regain all expended uses when you finish a Short or Long Rest.',
            grants: [
              {
                id: 'g-war-priest-atk',
                kind: 'inline-action',
                action: {
                  name: 'War Priest (Bonus Attack)',
                  actionTime: 'bonus',
                  range: 'Weapon / Unarmed',
                  description:
                    'Make one weapon attack or Unarmed Strike as a Bonus Action (WIS mod uses / Short or Long Rest).',
                },
              },
            ],
          },
          {
            id: 'cleric-war-blessing',
            name: 'War God\'s Blessing',
            source: 'class',
            sourceLabel: 'War Domain',
            level: 6,
            reset: 'none',
            description:
              'You can expend a use of your Channel Divinity to cast *Shield of Faith* or *Spiritual Weapon* rather than expending a spell slot. When you cast either spell in this way, the spell doesn\'t require Concentration. Instead the spell lasts for 1 minute.',
            grants: [
              {
                id: 'g-war-gods-blessing',
                kind: 'inline-action',
                action: {
                  name: "Channel Divinity: War God's Blessing (No Conc. Shield of Faith / Spiritual Weapon)",
                  actionTime: 'bonus',
                  range: '60 ft',
                  resourceCost: { resourceId: 'cleric-channel-divinity', resourceName: 'Channel Divinity', amount: 1 },
                  description: 'Expend 1 Channel Divinity to cast Shield of Faith or Spiritual Weapon without a spell slot or Concentration (lasts 1 minute).',
                },
              },
            ],
          },
          {
            id: 'cleric-war-avatar',
            name: 'Avatar of Battle',
            source: 'class',
            sourceLabel: 'War Domain',
            level: 17,
            reset: 'none',
            description:
              'You gain Resistance to Bludgeoning, Piercing, and Slashing damage.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. DRUID
  // =========================================================================
  {
    id: 'druid',
    name: 'Druid',
    hitDie: 8,
    caster: 'full',
    primaryAbility: ['wis'],
    saves: ['int', 'wis'],
    builtin: true,
    features: [
      {
        id: 'druid-spellcasting',
        name: 'Spellcasting',
        source: 'class',
        sourceLabel: 'Druid',
        level: 1,
        reset: 'none',
        description:
          'You have learned to cast spells through studying the mystical forces of nature. Wisdom is your spellcasting ability for your Druid spells, and you can use a Druidic Focus as a Spellcasting Focus.',
      },
      {
        id: 'druid-druidic',
        name: 'Druidic',
        source: 'class',
        sourceLabel: 'Druid',
        level: 1,
        reset: 'none',
        description:
          'You know Druidic, the secret language of Druids. While learning this ancient tongue, you also unlocked the magic of communicating with animals; you always have the *Speak with Animals* spell prepared.',
        grants: [
          { id: 'g-druid-swa', kind: 'spell', librarySpellId: 'speak-with-animals', alwaysPrepared: true, level: 1 },
        ],
      },
      {
        id: 'druid-primal-order',
        name: 'Primal Order',
        source: 'class',
        sourceLabel: 'Druid',
        level: 1,
        reset: 'none',
        description:
          'You have dedicated yourself to one of the following sacred roles of your choice:\n• *Magician:* You know one extra cantrip from the Druid spell list. In addition, your mystical connection to nature gives you a bonus to your Intelligence (Arcana or Nature) checks equal to your Wisdom modifier (minimum of +1).\n• *Warden:* Trained for battle, you gain proficiency with Martial weapons and training with Medium armor.',
      },
      {
        id: 'druid-wild-shape',
        name: 'Wild Shape',
        source: 'class',
        sourceLabel: 'Druid',
        level: 2,
        usesFormula: 'WILD_SHAPE_USES',
        reset: 'long',
        rechargeFormula: '1',
        tiers: [
          { level: 2, value: '2 Wild Shapes · 4 Beast forms · Max CR 1/4 (no Fly)' },
          { level: 4, value: '2 Wild Shapes · 6 Beast forms · Max CR 1/2 (no Fly)' },
          { level: 6, value: '3 Wild Shapes · 6 Beast forms · Max CR 1/2 (no Fly)' },
          { level: 8, value: '3 Wild Shapes · 8 Beast forms · Max CR 1 (Fly allowed)' },
          { level: 17, value: '4 Wild Shapes · 8 Beast forms · Max CR 1 (Fly allowed)' },
        ],
        description:
          'As a Bonus Action, shape-shift into a Beast form that you have learned for this feature (up to half your Druid level in hours). While in a form, you gain Temporary Hit Points equal to your Druid level, retain your personality and INT/WIS/CHA scores, and can speak. You regain 1 expended use on a Short Rest and all uses on a Long Rest.',
        grants: [
          {
            id: 'g-druid-wild-shape',
            kind: 'inline-action',
            action: {
              name: 'Wild Shape (1 Wild Shape)',
              actionTime: 'bonus',
              range: 'Self',
              description:
                'Shape-shift into a known Beast form for up to half your Druid level in hours and gain Temp HP equal to your Druid level (or 3× Druid level for Circle of the Moon).',
            },
          },
        ],
      },
      {
        id: 'druid-wild-companion',
        name: 'Wild Companion',
        source: 'class',
        sourceLabel: 'Druid',
        level: 2,
        reset: 'none',
        description:
          'You can summon a nature spirit that assumes an animal form to aid you. As a Magic action, you can expend a spell slot or a use of Wild Shape to cast the *Find Familiar* spell without Material components. When you cast the spell in this way, the familiar is Fey and disappears when you finish a Long Rest.',
        grants: [
          { id: 'g-druid-ff', kind: 'spell', librarySpellId: 'find-familiar', alwaysPrepared: true, level: 2 },
        ],
      },
      {
        id: 'druid-wild-resurgence',
        name: 'Wild Resurgence',
        source: 'class',
        sourceLabel: 'Druid',
        level: 5,
        usesFormula: '1',
        reset: 'long',
        description:
          'Once on each of your turns, if you have no uses of Wild Shape left, you can give yourself one use by expending a spell slot (no action required). In addition, you can expend one use of Wild Shape (no action required) to give yourself a level 1 spell slot, but you can\'t do so again until you finish a Long Rest.',
      },
      {
        id: 'druid-elemental-fury',
        name: 'Elemental Fury',
        source: 'class',
        sourceLabel: 'Druid',
        level: 7,
        reset: 'none',
        description:
          'The might of the elements flows through you. Choose one of the following options:\n• *Potent Spellcasting:* Add your Wisdom modifier to the damage you deal with any Druid cantrip.\n• *Primal Strike:* Once on each of your turns when you hit a creature with an attack roll using a weapon or a Beast form\'s attack in Wild Shape, you can cause the target to take an extra 1d8 Cold, Fire, Lightning, or Thunder damage (choose when you hit).',
      },
      {
        id: 'druid-improved-elemental-fury',
        name: 'Improved Elemental Fury',
        source: 'class',
        sourceLabel: 'Druid',
        level: 15,
        reset: 'none',
        description:
          'The option you chose for Elemental Fury grows more powerful:\n• *Potent Spellcasting:* When you cast a Druid cantrip with a range of 10 feet or greater, the spell\'s range increases by 300 feet.\n• *Primal Strike:* The extra damage of your Primal Strike increases to 2d8.',
      },
      {
        id: 'druid-beast-spells',
        name: 'Beast Spells',
        source: 'class',
        sourceLabel: 'Druid',
        level: 18,
        reset: 'none',
        description:
          'While using Wild Shape, you can cast spells in Beast form, except for any spell that has a Material component with a cost specified or that consumes its Material component.',
      },
      {
        id: 'druid-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Druid',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify.',
      },
      {
        id: 'druid-archdruid',
        name: 'Archdruid',
        source: 'class',
        sourceLabel: 'Druid',
        level: 20,
        usesFormula: '1',
        reset: 'long',
        description:
          'The vitality of nature constantly blooms within you:\n• *Evergreen Wild Shape:* Whenever you roll Initiative and have no uses of Wild Shape left, you regain one expended use of it.\n• *Nature Magician:* You can convert uses of Wild Shape into a spell slot (no action required). Choose a number of your unexpended uses of Wild Shape and convert them into a single spell slot, with each use contributing 2 spell levels (once per Long Rest).\n• *Longevity:* You age only 1 year for every 10 years that pass.',
      },
    ],
    subclasses: [
      {
        id: 'druid-land',
        name: 'Circle of the Land',
        description: 'Draw power from Arid, Polar, Temperate, or Tropical lands to aid allies and recover magic.',
        features: [
          {
            id: 'druid-land-spells',
            name: 'Circle of the Land Spells',
            source: 'class',
            sourceLabel: 'Circle of the Land',
            level: 3,
            reset: 'none',
            description:
              'Whenever you finish a Long Rest, choose one type of land — Arid, Polar, Temperate, or Tropical — to have its spells prepared:\n• *Arid:* Blur, Burning Hands, Fire Bolt (L3); Fireball (L5); Blight (L7); Wall of Stone (L9)\n• *Polar:* Fog Cloud, Hold Person, Ray of Frost (L3); Sleet Storm (L5); Ice Storm (L7); Cone of Cold (L9)\n• *Temperate:* Misty Step, Shocking Grasp, Sleep (L3); Lightning Bolt (L5); Freedom of Movement (L7); Tree Stride (L9)\n• *Tropical:* Acid Splash, Ray of Sickness, Web (L3); Stinking Cloud (L5); Polymorph (L7); Insect Plague (L9)',
            grants: [
              {
                id: 'g-land-c0',
                kind: 'spell-choice',
                constraints: { minLevel: 0, maxLevel: 0, classes: ['Druid', 'Sorcerer', 'Wizard'] },
                alwaysPrepared: true,
                level: 3,
              },
              {
                id: 'g-land-l1',
                kind: 'spell-choice',
                constraints: { minLevel: 1, maxLevel: 1, classes: ['Druid', 'Sorcerer', 'Wizard'] },
                alwaysPrepared: true,
                level: 3,
              },
              {
                id: 'g-land-l2',
                kind: 'spell-choice',
                constraints: { minLevel: 2, maxLevel: 2, classes: ['Druid', 'Sorcerer', 'Wizard'] },
                alwaysPrepared: true,
                level: 3,
              },
              {
                id: 'g-land-l3',
                kind: 'spell-choice',
                constraints: { minLevel: 3, maxLevel: 3, classes: ['Druid', 'Sorcerer', 'Wizard'] },
                alwaysPrepared: true,
                level: 5,
              },
              {
                id: 'g-land-l4',
                kind: 'spell-choice',
                constraints: { minLevel: 4, maxLevel: 4, classes: ['Druid', 'Sorcerer', 'Wizard'] },
                alwaysPrepared: true,
                level: 7,
              },
              {
                id: 'g-land-l5',
                kind: 'spell-choice',
                constraints: { minLevel: 5, maxLevel: 5, classes: ['Druid', 'Sorcerer', 'Wizard'] },
                alwaysPrepared: true,
                level: 9,
              },
            ],
          },
          {
            id: 'druid-land-aid',
            name: 'Land\'s Aid',
            source: 'class',
            sourceLabel: 'Circle of the Land',
            level: 3,
            reset: 'none',
            description:
              'As a Magic action, expend a use of your Wild Shape and choose a point within 60 feet of yourself. Vitality-giving flowers and life-draining thorns appear in a 10-foot-radius Sphere centered on that point. Each creature of your choice in the Sphere must make a Constitution saving throw, taking 2d6 Necrotic damage (3d6 at L10, 4d6 at L14) on a failed save or half on a success. In addition, one creature of your choice in that area regains 2d6 Hit Points (3d6 at L10, 4d6 at L14).',
            grants: [
              {
                id: 'g-land-aid',
                kind: 'inline-action',
                action: {
                  name: "Land's Aid (1 Wild Shape)",
                  actionTime: 'action',
                  range: '60 ft (10-ft Sphere)',
                  ability: 'wis',
                  saveAbility: 'con',
                  damageDice: '2d6',
                  damageType: 'necrotic / healing',
                  description:
                    'Spend 1 Wild Shape: chosen creatures in 10-ft Sphere make a CON save or take 2d6 (3d6 L10, 4d6 L14) Necrotic damage (half on success), and 1 creature in the Sphere regains 2d6 (3d6/4d6) HP.',
                },
              },
            ],
          },
          {
            id: 'druid-land-natural-recovery',
            name: 'Natural Recovery',
            source: 'class',
            sourceLabel: 'Circle of the Land',
            level: 6,
            usesFormula: '1',
            reset: 'long',
            description:
              'You can cast one of the level 1+ spells that you have prepared from your Circle Spells feature without expending a spell slot (once per Long Rest). In addition, when you finish a Short Rest, you can choose expended spell slots to recover with a combined level up to half your Druid level (round up), none of which can be level 6+ (once per Long Rest).',
          },
          {
            id: 'druid-land-natures-ward',
            name: 'Nature\'s Ward',
            source: 'class',
            sourceLabel: 'Circle of the Land',
            level: 10,
            reset: 'none',
            description:
              'You are immune to the Poisoned condition, and you have Resistance to a damage type associated with your current land choice: Fire (Arid), Cold (Polar), Lightning (Temperate), or Poison (Tropical).',
          },
          {
            id: 'druid-land-sanctuary',
            name: 'Nature\'s Sanctuary',
            source: 'class',
            sourceLabel: 'Circle of the Land',
            level: 14,
            reset: 'none',
            description:
              'As a Magic action, expend a use of your Wild Shape and cause spectral trees and vines to appear in a 15-foot Cube on the ground within 120 feet for 1 minute. You and your allies have Half Cover while in the Cube, and your allies gain the current Resistance of your Nature\'s Ward while there. You can move the Cube up to 60 feet as a Bonus Action.',
            grants: [
              {
                id: 'g-land-sanctuary',
                kind: 'inline-action',
                action: {
                  name: "Nature's Sanctuary (1 Wild Shape)",
                  actionTime: 'action',
                  range: '120 ft (15-ft Cube)',
                  description:
                    'Spend 1 Wild Shape to create a 15-ft Cube for 1 min granting allies Half Cover and your Nature\'s Ward Resistance (move 60 ft as Bonus Action).',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'druid-moon',
        name: 'Circle of the Moon',
        description: 'Draw on lunar magic to assume mighty combat Beast forms and call down moonlight.',
        features: [
          {
            id: 'druid-moon-circle-forms',
            name: 'Circle Forms',
            source: 'class',
            sourceLabel: 'Circle of the Moon',
            level: 3,
            reset: 'none',
            tiers: [
              { level: 3, value: 'Max CR 1 · AC 13 + WIS · 3× Level Temp HP' },
              { level: 6, value: 'Max CR 2 · AC 13 + WIS · 3× Level Temp HP · +WIS CON saves' },
              { level: 9, value: 'Max CR 3 · AC 13 + WIS · 3× Level Temp HP · +WIS CON saves' },
              { level: 12, value: 'Max CR 4 · AC 13 + WIS · 3× Level Temp HP · +WIS CON saves' },
              { level: 15, value: 'Max CR 5 · AC 13 + WIS · 3× Level Temp HP · +WIS CON saves' },
              { level: 18, value: 'Max CR 6 · AC 13 + WIS · 3× Level Temp HP · +WIS CON saves' },
            ],
            description:
              'You can channel lunar magic when you assume a Wild Shape form:\n• *Challenge Rating:* The maximum Challenge Rating for the form equals your Druid level divided by 3 (round down).\n• *Armor Class:* Until you leave the form, your AC equals 13 plus your Wisdom modifier if that total is higher than the Beast\'s AC.\n• *Temporary Hit Points:* You gain Temporary Hit Points equal to three times your Druid level.',
          },
          {
            id: 'druid-moon-spells',
            name: 'Circle of the Moon Spells',
            source: 'class',
            sourceLabel: 'Circle of the Moon',
            level: 3,
            reset: 'none',
            description:
              'Your connection to this circle ensures you always have certain spells ready, and you can cast them while in a Wild Shape form:\n• *Level 3:* Cure Wounds, Moonbeam, Starry Wisp\n• *Level 5:* Conjure Animals\n• *Level 7:* Fount of Moonlight\n• *Level 9:* Mass Cure Wounds',
            grants: [
              { id: 'g-moon-cw', kind: 'spell', librarySpellId: 'cure-wounds', alwaysPrepared: true, level: 3 },
              { id: 'g-moon-mb', kind: 'spell', librarySpellId: 'moonbeam', alwaysPrepared: true, level: 3 },
              { id: 'g-moon-sw', kind: 'spell', librarySpellId: 'starry-wisp', alwaysPrepared: true, level: 3 },
              { id: 'g-moon-ca', kind: 'spell', librarySpellId: 'conjure-animals', alwaysPrepared: true, level: 5 },
              { id: 'g-moon-fom', kind: 'spell', librarySpellId: 'fount-of-moonlight', alwaysPrepared: true, level: 7 },
              { id: 'g-moon-mcw', kind: 'spell', librarySpellId: 'mass-cure-wounds', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'druid-moon-improved-forms',
            name: 'Improved Circle Forms',
            source: 'class',
            sourceLabel: 'Circle of the Moon',
            level: 6,
            reset: 'none',
            description:
              'While in a Wild Shape form, your attacks can deal their normal damage type or Radiant damage (choose each hit), and you can add your Wisdom modifier to your Constitution saving throws.',
          },
          {
            id: 'druid-moon-moonlight-step',
            name: 'Moonlight Step',
            source: 'class',
            sourceLabel: 'Circle of the Moon',
            level: 10,
            usesFormula: 'WIS',
            reset: 'long',
            description:
              'As a Bonus Action, teleport up to 30 feet to an unoccupied space you can see, and you have Advantage on the next attack roll you make before the end of this turn. Restore uses on a Long Rest or by expending a level 2+ spell slot.',
            grants: [
              {
                id: 'g-moon-step',
                kind: 'inline-action',
                action: {
                  name: 'Moonlight Step (Teleport 30 ft)',
                  actionTime: 'bonus',
                  range: '30 ft',
                  description:
                    'Teleport up to 30 ft to a visible unoccupied space and gain Advantage on your next attack roll this turn (WIS uses/LR, or spend a L2+ slot).',
                },
              },
            ],
          },
          {
            id: 'druid-moon-lunar-form',
            name: 'Lunar Form',
            source: 'class',
            sourceLabel: 'Circle of the Moon',
            level: 14,
            reset: 'none',
            description:
              'The power of the moon suffuses you:\n• *Improved Lunar Radiance:* Once per turn, you can deal an extra 2d10 Radiant damage to a target you hit with a Wild Shape form\'s attack.\n• *Shared Moonlight:* Whenever you use Moonlight Step, you can also teleport one willing creature within 10 feet of you.',
          },
        ],
      },
      {
        id: 'druid-sea',
        name: 'Circle of the Sea',
        description: 'Tap into the tempestuous forces of oceans and storms.',
        features: [
          {
            id: 'druid-sea-spells',
            name: 'Circle of the Sea Spells',
            source: 'class',
            sourceLabel: 'Circle of the Sea',
            level: 3,
            reset: 'none',
            description:
              'Your connection to this circle ensures you always have certain spells ready:\n• *Level 3:* Fog Cloud, Gust of Wind, Ray of Frost, Shatter, Thunderwave\n• *Level 5:* Lightning Bolt, Water Breathing\n• *Level 7:* Control Water, Ice Storm\n• *Level 9:* Conjure Elemental, Hold Monster',
            grants: [
              { id: 'g-sea-fc', kind: 'spell', librarySpellId: 'fog-cloud', alwaysPrepared: true, level: 3 },
              { id: 'g-sea-gow', kind: 'spell', librarySpellId: 'gust-of-wind', alwaysPrepared: true, level: 3 },
              { id: 'g-sea-rof', kind: 'spell', librarySpellId: 'ray-of-frost', alwaysPrepared: true, level: 3 },
              { id: 'g-sea-sh', kind: 'spell', librarySpellId: 'shatter', alwaysPrepared: true, level: 3 },
              { id: 'g-sea-tw', kind: 'spell', librarySpellId: 'thunderwave', alwaysPrepared: true, level: 3 },
              { id: 'g-sea-lb', kind: 'spell', librarySpellId: 'lightning-bolt', alwaysPrepared: true, level: 5 },
              { id: 'g-sea-wb', kind: 'spell', librarySpellId: 'water-breathing', alwaysPrepared: true, level: 5 },
              { id: 'g-sea-cw', kind: 'spell', librarySpellId: 'control-water', alwaysPrepared: true, level: 7 },
              { id: 'g-sea-is', kind: 'spell', librarySpellId: 'ice-storm', alwaysPrepared: true, level: 7 },
              { id: 'g-sea-ce', kind: 'spell', librarySpellId: 'conjure-elemental', alwaysPrepared: true, level: 9 },
              { id: 'g-sea-hm', kind: 'spell', librarySpellId: 'hold-monster', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'druid-sea-wrath',
            name: 'Wrath of the Sea',
            source: 'class',
            sourceLabel: 'Circle of the Sea',
            level: 3,
            reset: 'none',
            description:
              'As a Bonus Action, expend a use of your Wild Shape to manifest a 5-foot Emanation of ocean spray around yourself for 10 minutes (10-ft Emanation at L6). When you manifest it and as a Bonus Action on subsequent turns, choose another creature you can see in the Emanation to make a Constitution saving throw. On a failed save, the target takes Cold damage equal to a roll of a number of d6s equal to your Wisdom modifier (minimum 1d6) and is pushed up to 15 feet away if Large or smaller.',
            grants: [
              {
                id: 'g-sea-wrath',
                kind: 'inline-action',
                action: {
                  name: 'Wrath of the Sea (Activate / Surge)',
                  actionTime: 'bonus',
                  range: '5-ft / 10-ft Emanation',
                  ability: 'wis',
                  saveAbility: 'con',
                  damageType: 'cold',
                  description:
                    'Spend 1 Wild Shape to manifest for 10 min (and trigger each turn as Bonus Action): 1 visible creature in Emanation makes a CON save or takes WIS mod d6s Cold damage and is pushed up to 15 ft.',
                },
              },
            ],
          },
          {
            id: 'druid-sea-aquatic',
            name: 'Aquatic Affinity',
            source: 'class',
            sourceLabel: 'Circle of the Sea',
            level: 6,
            reset: 'none',
            description:
              'The size of the Emanation created by your Wrath of the Sea increases to 10 feet. In addition, you gain a Swim Speed equal to your Speed.',
          },
          {
            id: 'druid-sea-stormborn',
            name: 'Stormborn',
            source: 'class',
            sourceLabel: 'Circle of the Sea',
            level: 10,
            reset: 'none',
            description:
              'Your Wrath of the Sea confers two more benefits while active:\n• *Flight:* You gain a Fly Speed equal to your Speed.\n• *Resistance:* You have Resistance to Cold, Lightning, and Thunder damage.',
          },
          {
            id: 'druid-sea-oceanic-gift',
            name: 'Oceanic Gift',
            source: 'class',
            sourceLabel: 'Circle of the Sea',
            level: 14,
            reset: 'none',
            description:
              'Instead of manifesting the Emanation of Wrath of the Sea around yourself, you can manifest it around one willing creature within 60 feet of yourself, or around both of you by expending two uses of Wild Shape.',
          },
        ],
      },
      {
        id: 'druid-stars',
        name: 'Circle of the Stars',
        description: 'Harness the secrets hidden in constellations through a Star Map and luminous Starry Forms.',
        features: [
          {
            id: 'druid-stars-map',
            name: 'Star Map',
            source: 'class',
            sourceLabel: 'Circle of the Stars',
            level: 3,
            usesFormula: 'WIS',
            reset: 'long',
            description:
              'You\'ve created a star chart as part of your heavenly studies. It is a Tiny object that can serve as a Spellcasting Focus for your Druid spells. While holding the map, you have the *Guidance* and *Guiding Bolt* spells prepared, and you can cast *Guiding Bolt* without expending a spell slot a number of times equal to your Wisdom modifier (minimum of once) per Long Rest.',
            grants: [
              { id: 'g-stars-guid', kind: 'spell', librarySpellId: 'guidance', alwaysPrepared: true, level: 3 },
              {
                id: 'g-stars-gb',
                kind: 'spell',
                librarySpellId: 'guiding-bolt',
                alwaysPrepared: true,
                uses: { formula: 'WIS', reset: 'long' },
                level: 3,
              },
            ],
          },
          {
            id: 'druid-stars-form',
            name: 'Starry Form',
            source: 'class',
            sourceLabel: 'Circle of the Stars',
            level: 3,
            reset: 'none',
            description:
              'As a Bonus Action, expend a use of your Wild Shape to take on a starry form for 10 minutes (emitting 10 ft Bright Light + 10 ft Dim Light). Choose one constellation:\n• *Archer:* When you activate this form and as a Bonus Action on subsequent turns, make a ranged spell attack (60 ft) dealing 1d8 + WIS Radiant damage (2d8 + WIS at L10).\n• *Chalice:* Whenever you cast a spell using a spell slot that restores Hit Points to a creature, you or another creature within 30 feet regains Hit Points equal to 1d8 + WIS (2d8 + WIS at L10).\n• *Dragon:* When you make an Intelligence or a Wisdom check or a Constitution saving throw to maintain Concentration, you can treat a roll of 9 or lower on the d20 as a 10 (plus 20 ft Fly Speed with hover at L10).',
            grants: [
              {
                id: 'g-stars-form',
                kind: 'inline-action',
                action: {
                  name: 'Starry Form (1 Wild Shape) / Archer Shot',
                  actionTime: 'bonus',
                  range: 'Self / 60 ft (Archer)',
                  ability: 'wis',
                  proficient: true,
                  damageDice: '1d8',
                  damageType: 'radiant',
                  description:
                    'Spend 1 Wild Shape to enter Starry Form for 10 min (Archer, Chalice, or Dragon). While in Archer form, fire a luminous arrow as a Bonus Action (60 ft, ranged spell attack, 1d8 + WIS Radiant; 2d8 + WIS at L10).',
                },
              },
            ],
          },
          {
            id: 'druid-stars-omen',
            name: 'Cosmic Omen',
            source: 'class',
            sourceLabel: 'Circle of the Stars',
            level: 6,
            usesFormula: 'WIS',
            reset: 'long',
            description:
              'Whenever you finish a Long Rest, consult your Star Map and roll a die (even = *Weal*, odd = *Woe*). Whenever a creature you can see within 30 feet of you is about to make a D20 Test, you can take a Reaction to roll 1d6 and add it (*Weal*) or subtract it (*Woe*) from the total.',
            grants: [
              {
                id: 'g-stars-omen',
                kind: 'inline-action',
                action: {
                  name: 'Cosmic Omen (Weal +1d6 / Woe −1d6)',
                  actionTime: 'reaction',
                  range: '30 ft',
                  description:
                    'When a visible creature within 30 ft is about to make a D20 Test, roll 1d6 and add (Weal) or subtract (Woe) it from the total.',
                },
              },
            ],
          },
          {
            id: 'druid-stars-twinkling',
            name: 'Twinkling Constellations',
            source: 'class',
            sourceLabel: 'Circle of the Stars',
            level: 10,
            reset: 'none',
            description:
              'The 1d8 of Archer and Chalice becomes 2d8, Dragon grants a Fly Speed of 20 feet (hover), and at the start of each of your turns while in your Starry Form, you can change which constellation glimmers on your body.',
          },
          {
            id: 'druid-stars-full',
            name: 'Full of Stars',
            source: 'class',
            sourceLabel: 'Circle of the Stars',
            level: 14,
            reset: 'none',
            description:
              'While in your Starry Form, you become partially incorporeal, giving you Resistance to Bludgeoning, Piercing, and Slashing damage.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 5. FIGHTER
  // =========================================================================
  {
    id: 'fighter',
    name: 'Fighter',
    hitDie: 10,
    caster: 'none',
    primaryAbility: ['str', 'dex'],
    saves: ['str', 'con'],
    builtin: true,
    features: [
      {
        id: 'fighter-fighting-style',
        name: 'Fighting Style',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 1,
        reset: 'none',
        description:
          'You have honed your martial prowess and gain a Fighting Style feat of your choice (such as Archery, Blind Fighting, Defense, Dueling, Great Weapon Fighting, Interception, Protection, Thrown Weapon Fighting, Two-Weapon Fighting, or Unarmed Fighting). Whenever you gain a Fighter level, you can replace the feat you chose with a different Fighting Style feat.',
      },
      {
        id: 'fighter-second-wind',
        name: 'Second Wind',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 1,
        usesFormula: 'SECOND_WIND_USES',
        reset: 'long',
        rechargeFormula: '1',
        tiers: [
          { level: 1, value: '2 uses of Second Wind (1d10 + Fighter level)' },
          { level: 4, value: '3 uses of Second Wind (1d10 + Fighter level)' },
          { level: 10, value: '4 uses of Second Wind (1d10 + Fighter level)' },
        ],
        description:
          'You have a limited well of physical and mental stamina that you can draw on. As a Bonus Action, you can use it to regain Hit Points equal to 1d10 plus your Fighter level. You regain 1 expended use when you finish a Short Rest, and all expended uses when you finish a Long Rest.',
        grants: [
          {
            id: 'g-fighter-second-wind',
            kind: 'inline-action',
            action: {
              name: 'Second Wind (1 Second Wind)',
              actionTime: 'bonus',
              range: 'Self',
              damageDice: '1d10',
              damageType: 'healing',
              description:
                'Regain 1d10 + Fighter level Hit Points (at L5+, Tactical Shift lets you also move up to half your Speed without Opportunity Attacks).',
            },
          },
        ],
      },
      {
        id: 'fighter-weapon-mastery',
        name: 'Weapon Mastery',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 1,
        reset: 'none',
        tiers: [
          { level: 1, value: '3 Weapon Masteries' },
          { level: 4, value: '4 Weapon Masteries' },
          { level: 10, value: '5 Weapon Masteries' },
          { level: 16, value: '6 Weapon Masteries' },
        ],
        description:
          'Your training with weapons allows you to use the mastery properties of three kinds of Simple or Martial weapons of your choice (4 at L4, 5 at L10, 6 at L16). Whenever you finish a Long Rest, you can practice weapon drills and change one of those weapon choices.',
      },
      {
        id: 'fighter-action-surge',
        name: 'Action Surge',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 2,
        usesFormula: 'ACTION_SURGE_USES',
        reset: 'short',
        tiers: [
          { level: 2, value: '1 Action Surge per Short/Long Rest' },
          { level: 17, value: '2 Action Surges per Short/Long Rest (max 1 per turn)' },
        ],
        description:
          'You can push yourself beyond your normal limits for a moment. On your turn, you can take one additional action, except the Magic action. Once you use this feature, you can\'t do so again until you finish a Short or Long Rest (2 uses at level 17).',
        grants: [
          {
            id: 'g-fighter-action-surge',
            kind: 'inline-action',
            action: {
              name: 'Action Surge (Extra Action)',
              actionTime: 'free',
              range: 'Self (On Your Turn)',
              description:
                'Take one additional action on your turn, except the Magic action (1/Short or Long Rest; 2 uses at L17, max 1 per turn).',
            },
          },
        ],
      },
      {
        id: 'fighter-tactical-mind',
        name: 'Tactical Mind',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 2,
        reset: 'none',
        description:
          'You have a mind for tactics on and off the battlefield. When you fail an ability check, you can expend a use of your Second Wind to push yourself toward success. Rather than regaining Hit Points, you roll 1d10 and add the number rolled to the ability check, potentially turning it into a success. If the check still fails, this use of Second Wind isn\'t expended.',
      },
      {
        id: 'fighter-extra-attack',
        name: 'Extra Attack',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 5,
        reset: 'none',
        tiers: [
          { level: 5, value: '2 attacks per Attack action' },
          { level: 11, value: '3 attacks per Attack action (Two Extra Attacks)' },
          { level: 20, value: '4 attacks per Attack action (Three Extra Attacks)' },
        ],
        description:
          'You can attack twice instead of once whenever you take the Attack action on your turn (3 times at level 11, 4 times at level 20).',
      },
      {
        id: 'fighter-tactical-shift',
        name: 'Tactical Shift',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 5,
        reset: 'none',
        description:
          'Whenever you activate your Second Wind with a Bonus Action, you can move up to half your Speed without provoking Opportunity Attacks.',
      },
      {
        id: 'fighter-indomitable',
        name: 'Indomitable',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 9,
        usesFormula: 'INDOMITABLE_USES',
        reset: 'long',
        tiers: [
          { level: 9, value: '1 Indomitable use per Long Rest' },
          { level: 13, value: '2 Indomitable uses per Long Rest' },
          { level: 17, value: '3 Indomitable uses per Long Rest' },
        ],
        description:
          'If you fail a saving throw, you can reroll it with a bonus equal to your Fighter level. You must use the new roll, and you can\'t use this feature again until you finish a Long Rest (2 uses at L13, 3 uses at L17).',
        grants: [
          {
            id: 'g-fighter-indomitable',
            kind: 'inline-action',
            action: {
              name: 'Indomitable (Reroll Save + Fighter Level)',
              actionTime: 'free',
              range: 'Self (On Failed Save)',
              description:
                'When you fail a saving throw, reroll it with a bonus equal to your Fighter level and use the new roll.',
            },
          },
        ],
      },
      {
        id: 'fighter-tactical-master',
        name: 'Tactical Master',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 9,
        reset: 'none',
        description:
          'When you attack with a weapon whose mastery property you can use, you can replace that property with the Push, Sap, or Slow property for that attack.',
      },
      {
        id: 'fighter-two-extra-attacks',
        name: 'Two Extra Attacks',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 11,
        reset: 'none',
        description:
          'You can attack three times instead of once whenever you take the Attack action on your turn.',
      },
      {
        id: 'fighter-studied-attacks',
        name: 'Studied Attacks',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 13,
        reset: 'none',
        description:
          'You study your opponents and learn from each attack you make. If you make an attack roll against a creature and miss, you have Advantage on your next attack roll against that creature before the end of your next turn.',
      },
      {
        id: 'fighter-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify.',
      },
      {
        id: 'fighter-three-extra-attacks',
        name: 'Three Extra Attacks',
        source: 'class',
        sourceLabel: 'Fighter',
        level: 20,
        reset: 'none',
        description:
          'You can attack four times instead of once whenever you take the Attack action on your turn.',
      },
    ],
    subclasses: [
      {
        id: 'fighter-battle-master',
        name: 'Battle Master',
        description: 'Master martial maneuvers and Superiority Dice to dominate every tactical exchange.',
        features: [
          {
            id: 'fighter-bm-combat-superiority',
            name: 'Combat Superiority',
            source: 'class',
            sourceLabel: 'Battle Master',
            level: 3,
            usesFormula: 'SUPERIORITY_DICE',
            reset: 'short',
            tiers: [
              { level: 3, value: '4 Superiority Dice (d8) · 3 Maneuvers' },
              { level: 7, value: '5 Superiority Dice (d8) · 5 Maneuvers' },
              { level: 10, value: '5 Superiority Dice (d10) · 7 Maneuvers' },
              { level: 15, value: '6 Superiority Dice (d10) · 9 Maneuvers' },
              { level: 18, value: '6 Superiority Dice (d12) · 9 Maneuvers' },
            ],
            description:
              'You learn three Maneuvers of your choice (such as Ambush, Bait and Switch, Commander\'s Strike, Commanding Presence, Disarming Attack, Distracting Strike, Evasive Footwork, Feinting Attack, Goading Attack, Lunging Attack, Maneuvering Attack, Menacing Attack, Parry, Precision Attack, Pushing Attack, Rally, Riposte, Sweeping Attack, Tactical Assessment, or Trip Attack), fueled by four d8 Superiority Dice (5 at L7, 6 at L15; d10 at L10, d12 at L18). Save DC = 8 + STR or DEX + PB. Regain all expended Superiority Dice on a Short or Long Rest.',
          },
          {
            id: 'fighter-bm-student-of-war',
            name: 'Student of War',
            source: 'class',
            sourceLabel: 'Battle Master',
            level: 3,
            reset: 'none',
            description:
              'You gain proficiency with one type of Artisan\'s Tools of your choice, and you gain proficiency in one skill of your choice from the skills available to Fighters at level 1.',
            grants: [
              {
                id: 'g-bm-sow-skill',
                kind: 'skill-proficiency',
                tier: 'prof',
                options: [
                  'acrobatics',
                  'animal-handling',
                  'athletics',
                  'history',
                  'insight',
                  'intimidation',
                  'perception',
                  'persuasion',
                  'survival',
                ],
              },
            ],
          },
          {
            id: 'fighter-bm-know-your-enemy',
            name: 'Know Your Enemy',
            source: 'class',
            sourceLabel: 'Battle Master',
            level: 7,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, you can discern certain strengths and weaknesses of a creature you can see within 30 feet of yourself; you know whether that creature has any Immunities, Resistances, or Vulnerabilities, and if the creature has any, you know what they are. Restore on a Long Rest or by expending 1 Superiority Die.',
            grants: [
              {
                id: 'g-bm-know-enemy',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Know Your Enemy',
                  actionTime: 'bonus',
                  range: '30 ft',
                  description:
                    'Learn whether a visible creature within 30 ft has any Immunities, Resistances, or Vulnerabilities and what they are (1/LR or spend 1 Superiority Die).',
                },
              },
            ],
          },
          {
            id: 'fighter-bm-improved-superiority',
            name: 'Improved Combat Superiority',
            source: 'class',
            sourceLabel: 'Battle Master',
            level: 10,
            reset: 'none',
            description:
              'Your Superiority Die becomes a d10.',
          },
          {
            id: 'fighter-bm-relentless',
            name: 'Relentless',
            source: 'class',
            sourceLabel: 'Battle Master',
            level: 15,
            reset: 'none',
            description:
              'Once per turn, when you use a Maneuver, you can roll 1d8 and use the number rolled instead of expending a Superiority Die.',
          },
          {
            id: 'fighter-bm-ultimate-superiority',
            name: 'Ultimate Combat Superiority',
            source: 'class',
            sourceLabel: 'Battle Master',
            level: 18,
            reset: 'none',
            description:
              'Your Superiority Die becomes a d12.',
          },
        ],
      },
      {
        id: 'fighter-champion',
        name: 'Champion',
        description: 'Pursue physical perfection with devastating critical hits, athleticism, and heroic resilience.',
        features: [
          {
            id: 'fighter-champ-improved-crit',
            name: 'Improved Critical',
            source: 'class',
            sourceLabel: 'Champion',
            level: 3,
            reset: 'none',
            description:
              'Your attack rolls with weapons and Unarmed Strikes can score a Critical Hit on a roll of 19 or 20 on the d20.',
          },
          {
            id: 'fighter-champ-remarkable-athlete',
            name: 'Remarkable Athlete',
            source: 'class',
            sourceLabel: 'Champion',
            level: 3,
            reset: 'none',
            description:
              'Thanks to your athleticism, you have Advantage on Initiative rolls and Strength (Athletics) checks. In addition, immediately after you score a Critical Hit, you can move up to half your Speed without provoking Opportunity Attacks.',
          },
          {
            id: 'fighter-champ-additional-style',
            name: 'Additional Fighting Style',
            source: 'class',
            sourceLabel: 'Champion',
            level: 7,
            reset: 'none',
            description:
              'You gain another Fighting Style feat of your choice.',
          },
          {
            id: 'fighter-champ-heroic-warrior',
            name: 'Heroic Warrior',
            source: 'class',
            sourceLabel: 'Champion',
            level: 10,
            reset: 'none',
            description:
              'The thrill of battle drives you toward victory. During combat, you can give yourself Heroic Inspiration whenever you start your turn without it.',
          },
          {
            id: 'fighter-champ-superior-crit',
            name: 'Superior Critical',
            source: 'class',
            sourceLabel: 'Champion',
            level: 15,
            reset: 'none',
            description:
              'Your attack rolls with weapons and Unarmed Strikes can now score a Critical Hit on a roll of 18–20 on the d20.',
          },
          {
            id: 'fighter-champ-survivor',
            name: 'Survivor',
            source: 'class',
            sourceLabel: 'Champion',
            level: 18,
            reset: 'none',
            description:
              'You attain the pinnacle of resilience in battle:\n• *Defy Death:* You have Advantage on Death Saving Throws. Moreover, when you roll 18–20 on a Death Saving Throw, you gain the benefit of rolling a 20 on it.\n• *Heroic Rally:* At the start of each of your turns, you regain Hit Points equal to 5 plus your Constitution modifier if you are Bloodied and have at least 1 Hit Point.',
          },
        ],
      },
      {
        id: 'fighter-eldritch-knight',
        name: 'Eldritch Knight',
        caster: 'third',
        description: 'Combine martial mastery of weapons and armor with Wizard spellcasting and War Magic.',
        features: [
          {
            id: 'fighter-ek-spellcasting',
            name: 'Spellcasting (Wizard List)',
            source: 'class',
            sourceLabel: 'Eldritch Knight',
            level: 3,
            reset: 'none',
            description:
              'You have learned to cast spells from the Wizard spell list. Intelligence is your spellcasting ability for your Wizard spells, and you can use an Arcane Focus as a Spellcasting Focus.',
          },
          {
            id: 'fighter-ek-war-bond',
            name: 'War Bond',
            source: 'class',
            sourceLabel: 'Eldritch Knight',
            level: 3,
            reset: 'none',
            description:
              'You learn a ritual that creates a magical bond between yourself and up to two weapons. You can\'t be disarmed of a bonded weapon unless you have the Incapacitated condition, and if it is on the same plane of existence, you can summon that weapon as a Bonus Action, causing it to teleport instantly to your hand.',
            grants: [
              {
                id: 'g-ek-summon-weapon',
                kind: 'inline-action',
                action: {
                  name: 'War Bond: Summon Bonded Weapon',
                  actionTime: 'bonus',
                  range: 'Same Plane',
                  description:
                    'Teleport one of your bonded weapons instantly into your hand.',
                },
              },
            ],
          },
          {
            id: 'fighter-ek-war-magic',
            name: 'War Magic',
            source: 'class',
            sourceLabel: 'Eldritch Knight',
            level: 7,
            reset: 'none',
            description:
              'When you take the Attack action on your turn, you can replace one of the attacks with a casting of one of your Wizard cantrips that has a casting time of an action.',
          },
          {
            id: 'fighter-ek-eldritch-strike',
            name: 'Eldritch Strike',
            source: 'class',
            sourceLabel: 'Eldritch Knight',
            level: 10,
            reset: 'none',
            description:
              'You learn how to make your weapon strikes undercut a creature\'s ability to withstand your spells. When you hit a creature with an attack using a weapon, that creature has Disadvantage on the next saving throw it makes against a spell you cast before the end of your next turn.',
          },
          {
            id: 'fighter-ek-arcane-charge',
            name: 'Arcane Charge',
            source: 'class',
            sourceLabel: 'Eldritch Knight',
            level: 15,
            reset: 'none',
            description:
              'When you use your Action Surge, you can teleport up to 30 feet to an unoccupied space you can see. You can teleport before or after the additional action.',
          },
          {
            id: 'fighter-ek-improved-war-magic',
            name: 'Improved War Magic',
            source: 'class',
            sourceLabel: 'Eldritch Knight',
            level: 18,
            reset: 'none',
            description:
              'When you take the Attack action on your turn, you can replace two of the attacks with a casting of one of your level 1 or level 2 Wizard spells that has a casting time of an action.',
          },
        ],
      },
      {
        id: 'fighter-psi-warrior',
        name: 'Psi Warrior',
        description: 'Augment physical might with psionic energy dice, telekinetic strikes, and protective fields.',
        features: [
          {
            id: 'fighter-psi-power',
            name: 'Psionic Power',
            source: 'class',
            sourceLabel: 'Psi Warrior',
            level: 3,
            usesFormula: 'PSIONIC_DICE',
            reset: 'long',
            rechargeFormula: '1',
            tiers: [
              { level: 3, value: '4 Psionic Energy Dice (d6)' },
              { level: 5, value: '6 Psionic Energy Dice (d8)' },
              { level: 9, value: '8 Psionic Energy Dice (d8)' },
              { level: 11, value: '8 Psionic Energy Dice (d10)' },
              { level: 13, value: '10 Psionic Energy Dice (d10)' },
              { level: 17, value: '12 Psionic Energy Dice (d12)' },
            ],
            description:
              'You harbor a wellspring of psionic energy within yourself, represented by Psionic Energy Dice (d6 at L3, d8 at L5, d10 at L11, d12 at L17):\n• *Protective Field:* When you or a creature within 30 ft takes damage, take a Reaction to expend 1 die, reducing damage by the roll + your Intelligence modifier (min 1).\n• *Psionic Strike:* Once per turn after hitting a target within 30 ft and dealing damage, expend 1 die to deal extra Force damage equal to the roll + INT.\n• *Telekinetic Movement:* As a Magic action, move a Large or smaller loose object or willing creature up to 30 ft (1/Short Rest free, or expend 1 die).\nRegain 1 expended die on a Short Rest and all on a Long Rest.',
            grants: [
              {
                id: 'g-psi-protective-field',
                kind: 'inline-action',
                action: {
                  name: 'Protective Field (1 Psionic Die)',
                  actionTime: 'reaction',
                  range: '30 ft',
                  description:
                    'When you or a creature within 30 ft takes damage, expend 1 Psionic Energy Die to reduce the damage by the die roll + INT mod (min 1).',
                },
              },
              {
                id: 'g-psi-telekinetic-move',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'short' },
                action: {
                  name: 'Telekinetic Movement (1/SR Free or 1 Die)',
                  actionTime: 'action',
                  range: '30 ft',
                  description:
                    'Move a Large or smaller loose object or willing creature within 30 ft up to 30 ft to another visible unoccupied space (1/Short Rest free, or spend 1 Psionic Die).',
                },
              },
            ],
          },
          {
            id: 'fighter-psi-telekinetic-adept',
            name: 'Telekinetic Adept',
            source: 'class',
            sourceLabel: 'Psi Warrior',
            level: 7,
            reset: 'none',
            description:
              'You have mastered new ways to use your telekinetic abilities:\n• *Psi-Powered Leap:* As a Bonus Action, gain a Fly Speed equal to twice your Speed until the end of the current turn (1/Short Rest free, or expend 1 die).\n• *Telekinetic Thrust:* When you deal damage to a target with your Psionic Strike, you can force the target to make a Strength saving throw (DC 8 + INT + PB) or be knocked Prone or moved up to 10 feet horizontally.',
            grants: [
              {
                id: 'g-psi-leap',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'short' },
                action: {
                  name: 'Psi-Powered Leap (1/SR Free or 1 Die)',
                  actionTime: 'bonus',
                  range: 'Self',
                  description:
                    'Gain a Fly Speed equal to twice your Speed until the end of your turn (1/Short Rest free, or spend 1 Psionic Die).',
                },
              },
            ],
          },
          {
            id: 'fighter-psi-guarded-mind',
            name: 'Guarded Mind',
            source: 'class',
            sourceLabel: 'Psi Warrior',
            level: 10,
            reset: 'none',
            description:
              'You have Resistance to Psychic damage. Moreover, if you start your turn with the Charmed or Frightened condition, you can expend a Psionic Energy Die (no action required) and end every effect on yourself giving you those conditions.',
          },
          {
            id: 'fighter-psi-bulwark',
            name: 'Bulwark of Force',
            source: 'class',
            sourceLabel: 'Psi Warrior',
            level: 15,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, choose creatures including yourself within 30 feet, up to your Intelligence modifier (minimum 1). Each of the chosen creatures has Half Cover for 1 minute. Restore on a Long Rest or by expending 1 Psionic Energy Die.',
            grants: [
              {
                id: 'g-psi-bulwark',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Bulwark of Force',
                  actionTime: 'bonus',
                  range: '30 ft (up to INT creatures)',
                  description:
                    'Grant up to INT mod creatures within 30 ft Half Cover (+2 AC & DEX saves) for 1 minute (1/LR or spend 1 Psionic Die).',
                },
              },
            ],
          },
          {
            id: 'fighter-psi-telekinetic-master',
            name: 'Telekinetic Master',
            source: 'class',
            sourceLabel: 'Psi Warrior',
            level: 18,
            reset: 'none',
            description:
              'You always have the *Telekinesis* spell prepared. You can cast it once per Long Rest without a spell slot or components (or by expending 1 Psionic Energy Die). On each of your turns while you maintain Concentration on it, including the turn you cast it, you can make one attack with a weapon as a Bonus Action.',
            grants: [
              {
                id: 'g-psi-tk',
                kind: 'spell',
                librarySpellId: 'telekinesis',
                alwaysPrepared: true,
                uses: { formula: '1', reset: 'long' },
                level: 18,
              },
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 6. MONK
  // =========================================================================
  {
    id: 'monk',
    name: 'Monk',
    hitDie: 8,
    caster: 'none',
    primaryAbility: ['dex', 'wis'],
    saves: ['str', 'dex'],
    builtin: true,
    features: [
      {
        id: 'monk-martial-arts',
        name: 'Martial Arts',
        source: 'class',
        sourceLabel: 'Monk',
        level: 1,
        reset: 'none',
        tiers: [
          { level: 1, value: '1d6 Martial Arts die' },
          { level: 5, value: '1d8 Martial Arts die' },
          { level: 11, value: '1d10 Martial Arts die' },
          { level: 17, value: '1d12 Martial Arts die' },
        ],
        description:
          'While you are unarmed or wielding only Monk weapons (Simple Melee weapons and Martial Melee weapons with the Light property) and you aren\'t wearing armor or wielding a Shield, you gain the following benefits:\n• *Bonus Unarmed Strike:* You can make an Unarmed Strike as a Bonus Action.\n• *Martial Arts Die:* You can roll 1d6 (1d8 at L5, 1d10 at L11, 1d12 at L17) in place of the normal damage of your Unarmed Strike or Monk weapons.\n• *Dexterous Attacks:* You can use your Dexterity modifier instead of your Strength modifier for the attack and damage rolls of your Unarmed Strikes and Monk weapons, as well as your Grapple/Shove save DC.',
        grants: [
          {
            id: 'g-monk-bonus-unarmed',
            kind: 'inline-action',
            action: {
              name: 'Bonus Unarmed Strike',
              actionTime: 'bonus',
              range: '5 ft',
              proficient: true,
              description:
                'Make one Unarmed Strike as a Bonus Action using your Martial Arts die (1d6 / 1d8 / 1d10 / 1d12) and the higher of your DEX or STR modifier.',
            },
          },
        ],
      },
      {
        id: 'monk-unarmored-defense',
        name: 'Unarmored Defense',
        source: 'class',
        sourceLabel: 'Monk',
        level: 1,
        reset: 'none',
        description:
          'While you aren\'t wearing armor or wielding a Shield, your base Armor Class equals 10 + your Dexterity modifier + your Wisdom modifier.',
      },
      {
        id: 'monk-focus',
        name: 'Monk\'s Focus',
        source: 'class',
        sourceLabel: 'Monk',
        level: 2,
        usesFormula: 'LEVEL',
        reset: 'short',
        description:
          'You have Focus Points equal to your Monk level, regained on a Short or Long Rest (Save DC = 8 + WIS + PB):\n• *Flurry of Blows:* Spend 1 Focus Point to make two Unarmed Strikes as a Bonus Action (three at L10).\n• *Patient Defense:* Take the Disengage action as a Bonus Action, or spend 1 Focus Point to take both the Disengage and the Dodge actions as a Bonus Action.\n• *Step of the Wind:* Take the Dash action as a Bonus Action, or spend 1 Focus Point to take both the Disengage and Dash actions as a Bonus Action, and your jump distance is doubled for the turn.',
        grants: [
          {
            id: 'g-monk-flurry',
            kind: 'inline-action',
            action: {
              name: 'Flurry of Blows (1 Focus Pt)',
              actionTime: 'bonus',
              range: '5 ft',
              proficient: true,
              description:
                'Spend 1 Focus Point to make two Unarmed Strikes as a Bonus Action (three Unarmed Strikes at Monk level 10+ with Heightened Focus).',
            },
          },
          {
            id: 'g-monk-patient-defense',
            kind: 'inline-action',
            action: {
              name: 'Patient Defense (Free / 1 Focus Pt)',
              actionTime: 'bonus',
              range: 'Self',
              description:
                'Take the Disengage action as a Bonus Action, OR spend 1 Focus Point to take both the Disengage and Dodge actions as a Bonus Action (plus gain 2 Martial Arts dice Temporary HP at L10+).',
            },
          },
          {
            id: 'g-monk-step-of-the-wind',
            kind: 'inline-action',
            action: {
              name: 'Step of the Wind (Free / 1 Focus Pt)',
              actionTime: 'bonus',
              range: 'Self',
              description:
                'Take the Dash action as a Bonus Action, OR spend 1 Focus Point to take both the Disengage and Dash actions as a Bonus Action and double your jump distance for the turn (plus carry 1 willing Large or smaller creature within 5 ft at L10+).',
            },
          },
        ],
      },
      {
        id: 'monk-unarmored-movement',
        name: 'Unarmored Movement',
        source: 'class',
        sourceLabel: 'Monk',
        level: 2,
        reset: 'none',
        tiers: [
          { level: 2, value: '+10 ft Speed' },
          { level: 6, value: '+15 ft Speed' },
          { level: 10, value: '+20 ft Speed' },
          { level: 14, value: '+25 ft Speed' },
          { level: 18, value: '+30 ft Speed' },
        ],
        description:
          'Your Speed increases by 10 feet while you aren\'t wearing armor or wielding a Shield (+15 ft at L6, +20 ft at L10, +25 ft at L14, +30 ft at L18).',
        grants: [
          { id: 'g-monk-move', kind: 'bonus', target: { type: 'scalar', key: 'speed' }, value: 10 },
        ],
      },
      {
        id: 'monk-uncanny-metabolism',
        name: 'Uncanny Metabolism',
        source: 'class',
        sourceLabel: 'Monk',
        level: 2,
        usesFormula: '1',
        reset: 'long',
        description:
          'When you roll Initiative, you can regain all expended Focus Points. When you do so, roll your Martial Arts die, and regain a number of Hit Points equal to your Monk level plus the number rolled. Once you use this feature, you can\'t use it again until you finish a Long Rest.',
        grants: [
          {
            id: 'g-monk-uncanny-met',
            kind: 'inline-action',
            uses: { formula: '1', reset: 'long' },
            action: {
              name: 'Uncanny Metabolism (On Initiative)',
              actionTime: 'free',
              range: 'Self',
              description:
                'When you roll Initiative, regain all expended Focus Points, roll your Martial Arts die, and regain Hit Points equal to your Monk level + the roll (1/Long Rest).',
            },
          },
        ],
      },
      {
        id: 'monk-deflect-attacks',
        name: 'Deflect Attacks',
        source: 'class',
        sourceLabel: 'Monk',
        level: 3,
        reset: 'none',
        description:
          'When an attack roll hits you and its damage includes Bludgeoning, Piercing, or Slashing damage, you can take a Reaction to reduce the attack\'s total damage against you by 1d10 + your Dexterity modifier + your Monk level. If you reduce the damage to 0, you can expend 1 Focus Point to redirect some of the attack\'s force at a creature within 5 ft (melee) or 60 ft (ranged), forcing a DEX save or dealing two rolls of your Martial Arts die + DEX damage.',
        grants: [
          {
            id: 'g-monk-deflect',
            kind: 'inline-action',
            action: {
              name: 'Deflect Attacks',
              actionTime: 'reaction',
              range: 'Self (redirect 5 ft / 60 ft)',
              ability: 'wis',
              saveAbility: 'dex',
              damageDice: '1d10',
              damageType: 'reduction',
              description:
                'Reduce hit damage by 1d10 + DEX mod + Monk level (any damage type at L13+). If reduced to 0, spend 1 Focus Point to redirect at a target within 5 ft (melee) or 60 ft (ranged): DEX save vs. Focus DC or take 2 Martial Arts dice + DEX mod damage.',
            },
          },
        ],
      },
      {
        id: 'monk-slow-fall',
        name: 'Slow Fall',
        source: 'class',
        sourceLabel: 'Monk',
        level: 4,
        reset: 'none',
        description:
          'You can take a Reaction when you fall to reduce any damage you take from the fall by an amount equal to five times your Monk level.',
        grants: [
          {
            id: 'g-monk-slow-fall',
            kind: 'inline-action',
            action: {
              name: 'Slow Fall',
              actionTime: 'reaction',
              range: 'Self',
              description:
                'When you fall, take a Reaction to reduce any falling damage you take by 5 × your Monk level.',
            },
          },
        ],
      },
      {
        id: 'monk-extra-attack',
        name: 'Extra Attack',
        source: 'class',
        sourceLabel: 'Monk',
        level: 5,
        reset: 'none',
        description:
          'You can attack twice instead of once whenever you take the Attack action on your turn.',
      },
      {
        id: 'monk-stunning-strike',
        name: 'Stunning Strike',
        source: 'class',
        sourceLabel: 'Monk',
        level: 5,
        reset: 'none',
        description:
          'Once per turn when you hit a creature with a Monk weapon or an Unarmed Strike, you can expend 1 Focus Point to attempt a stunning strike. The target must make a Constitution saving throw. On a failed save, the target has the Stunned condition until the start of your next turn. On a successful save, the target\'s Speed is halved until the start of your next turn, and the next attack roll made against the target before then has Advantage.',
        grants: [
          {
            id: 'g-monk-stunning-strike',
            kind: 'inline-action',
            action: {
              name: 'Stunning Strike (1 Focus Pt, On Hit)',
              actionTime: 'free',
              range: 'On Hit (1/turn)',
              ability: 'wis',
              saveAbility: 'con',
              description:
                'Once per turn when you hit with a Monk weapon or Unarmed Strike, spend 1 Focus Point to force a CON save. Failure: Stunned until the start of your next turn. Success: Speed halved and next attack against it has Advantage.',
            },
          },
        ],
      },
      {
        id: 'monk-empowered-strikes',
        name: 'Empowered Strikes',
        source: 'class',
        sourceLabel: 'Monk',
        level: 6,
        reset: 'none',
        description:
          'Whenever you deal damage with your Unarmed Strike, it can deal your choice of Force damage or its normal damage type.',
      },
      {
        id: 'monk-evasion',
        name: 'Evasion',
        source: 'class',
        sourceLabel: 'Monk',
        level: 7,
        reset: 'none',
        description:
          'When you\'re subjected to an effect that allows you to make a Dexterity saving throw to take only half damage, you instead take no damage if you succeed on the saving throw and only half damage if you fail (unless Incapacitated).',
      },
      {
        id: 'monk-acrobatic-movement',
        name: 'Acrobatic Movement',
        source: 'class',
        sourceLabel: 'Monk',
        level: 9,
        reset: 'none',
        description:
          'While you aren\'t wearing armor or wielding a Shield, you gain the ability to move along vertical surfaces and across liquids on your turn without falling during the movement.',
      },
      {
        id: 'monk-heightened-focus',
        name: 'Heightened Focus',
        source: 'class',
        sourceLabel: 'Monk',
        level: 10,
        reset: 'none',
        description:
          'Your Flurry of Blows, Patient Defense, and Step of the Wind gain the following benefits:\n• *Flurry of Blows:* You can expend 1 Focus Point to use Flurry of Blows and make three Unarmed Strikes with it instead of two.\n• *Patient Defense:* When you expend a Focus Point to use Patient Defense, you gain Temporary Hit Points equal to two rolls of your Martial Arts die.\n• *Step of the Wind:* When you expend a Focus Point to use Step of the Wind, you can choose a willing Large or smaller creature within 5 feet of yourself to move with you until the end of your turn.',
      },
      {
        id: 'monk-self-restoration',
        name: 'Self-Restoration',
        source: 'class',
        sourceLabel: 'Monk',
        level: 10,
        reset: 'none',
        description:
          'Through sheer force of will, you can remove one of the following conditions from yourself at the end of each of your turns: Charmed, Frightened, or Poisoned. In addition, forgoing food and drink doesn\'t give you levels of Exhaustion.',
        grants: [
          {
            id: 'g-monk-self-restoration',
            kind: 'inline-action',
            action: {
              name: 'Self-Restoration (End of Turn)',
              actionTime: 'free',
              range: 'Self',
              description:
                'At the end of each of your turns (no action required), remove one of the following conditions from yourself: Charmed, Frightened, or Poisoned.',
            },
          },
        ],
      },
      {
        id: 'monk-deflect-energy',
        name: 'Deflect Energy',
        source: 'class',
        sourceLabel: 'Monk',
        level: 13,
        reset: 'none',
        description:
          'You can now use your Deflect Attacks feature against attacks that deal any damage type, not just Bludgeoning, Piercing, or Slashing.',
      },
      {
        id: 'monk-disciplined-survivor',
        name: 'Disciplined Survivor',
        source: 'class',
        sourceLabel: 'Monk',
        level: 14,
        reset: 'none',
        proficiencyGrants: {
          savingThrows: ['str', 'dex', 'con', 'int', 'wis', 'cha'],
        },
        description:
          'Your physical and mental discipline grant you proficiency in all saving throws. Additionally, whenever you make a saving throw and fail, you can expend 1 Focus Point to reroll it, and you must use the new roll.',
        grants: [
          {
            id: 'g-monk-disciplined-reroll',
            kind: 'inline-action',
            action: {
              name: 'Disciplined Survivor: Reroll Save (1 Focus Pt)',
              actionTime: 'free',
              range: 'Self',
              description:
                'Whenever you make a saving throw and fail, expend 1 Focus Point to reroll it and use the new roll.',
            },
          },
        ],
      },
      {
        id: 'monk-perfect-focus',
        name: 'Perfect Focus',
        source: 'class',
        sourceLabel: 'Monk',
        level: 15,
        reset: 'none',
        description:
          'When you roll Initiative and don\'t use Uncanny Metabolism, you regain expended Focus Points until you have 4 if you have 3 or fewer.',
      },
      {
        id: 'monk-superior-defense',
        name: 'Superior Defense',
        source: 'class',
        sourceLabel: 'Monk',
        level: 18,
        reset: 'none',
        description:
          'At the start of your turn, you can expend 3 Focus Points to bolster yourself against harm for 1 minute. During that time, you have Resistance to all damage except Force damage.',
        grants: [
          {
            id: 'g-monk-superior-defense',
            kind: 'inline-action',
            action: {
              name: 'Superior Defense (3 Focus Pts)',
              actionTime: 'free',
              range: 'Self (Start of Turn)',
              description:
                'At the start of your turn (no action required), expend 3 Focus Points to gain Resistance to all damage except Force damage for 1 minute.',
            },
          },
        ],
      },
      {
        id: 'monk-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Monk',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify.',
      },
      {
        id: 'monk-body-and-mind',
        name: 'Body and Mind',
        source: 'class',
        sourceLabel: 'Monk',
        level: 20,
        reset: 'none',
        description:
          'You have developed your body and mind to new heights. Your Dexterity and Wisdom scores increase by 4, to a maximum of 25.',
        grants: [
          { id: 'g-monk-bm-dex', kind: 'bonus', target: { type: 'ability', key: 'dex' }, value: 4 },
          { id: 'g-monk-bm-wis', kind: 'bonus', target: { type: 'ability', key: 'wis' }, value: 4 },
        ],
      },
    ],
    subclasses: [
      {
        id: 'monk-mercy',
        name: 'Warrior of Mercy',
        description: 'Manipulate the life force of others with Hands of Healing and Harm.',
        features: [
          {
            id: 'monk-mercy-harm',
            name: 'Hand of Harm',
            source: 'class',
            sourceLabel: 'Warrior of Mercy',
            level: 3,
            reset: 'none',
            description:
              'Once per turn when you hit a creature with an Unarmed Strike and deal damage, you can expend 1 Focus Point to deal extra Necrotic damage equal to one roll of your Martial Arts die plus your Wisdom modifier.',
            grants: [
              {
                id: 'g-mercy-harm',
                kind: 'inline-action',
                action: {
                  name: 'Hand of Harm (1 Focus Pt, On Hit)',
                  actionTime: 'free',
                  range: 'On Unarmed Hit (1/turn)',
                  damageType: 'necrotic',
                  description:
                    'Once per turn when you hit with an Unarmed Strike, spend 1 Focus Point to deal extra Necrotic damage equal to 1 Martial Arts die + WIS modifier (and inflict Poisoned until end of next turn at L6+).',
                },
              },
            ],
          },
          {
            id: 'monk-mercy-healing',
            name: 'Hand of Healing',
            source: 'class',
            sourceLabel: 'Warrior of Mercy',
            level: 3,
            reset: 'none',
            description:
              'As a Magic action, expend 1 Focus Point to touch a creature and restore a number of Hit Points equal to a roll of your Martial Arts die plus your Wisdom modifier. When you use your Flurry of Blows, you can replace one of the Unarmed Strikes with a use of this feature without expending a Focus Point for the healing.',
            grants: [
              {
                id: 'g-mercy-healing',
                kind: 'inline-action',
                action: {
                  name: 'Hand of Healing (1 Focus Pt / Flurry)',
                  actionTime: 'action',
                  range: 'Touch',
                  damageType: 'healing',
                  description:
                    'As a Magic action (or replacing 1 Flurry of Blows strike for free), spend 1 Focus Point to touch a creature and restore 1 Martial Arts die + WIS modifier HP (and end Blinded, Deafened, Paralyzed, Poisoned, or Stunned at L6+).',
                },
              },
            ],
          },
          {
            id: 'monk-mercy-implements',
            name: 'Implements of Mercy',
            source: 'class',
            sourceLabel: 'Warrior of Mercy',
            level: 3,
            reset: 'none',
            proficiencyGrants: {
              tools: ['Herbalism Kit'],
            },
            description:
              'You gain proficiency in the Insight and Medicine skills and proficiency with the Herbalism Kit.',
            grants: [
              { id: 'g-mercy-sk-insight', kind: 'skill-proficiency', tier: 'prof', skillId: 'insight' },
              { id: 'g-mercy-sk-medicine', kind: 'skill-proficiency', tier: 'prof', skillId: 'medicine' },
            ],
          },
          {
            id: 'monk-mercy-physician',
            name: 'Physician\'s Touch',
            source: 'class',
            sourceLabel: 'Warrior of Mercy',
            level: 6,
            reset: 'none',
            description:
              'Your Hand of Harm and Hand of Healing improve:\n• *Hand of Harm:* When you use Hand of Harm on a creature, you can also give that creature the Poisoned condition until the end of your next turn.\n• *Hand of Healing:* When you use Hand of Healing, you can also end one of the following conditions on the creature you heal: Blinded, Deafened, Paralyzed, Poisoned, or Stunned.',
          },
          {
            id: 'monk-mercy-flurry',
            name: 'Flurry of Healing and Harm',
            source: 'class',
            sourceLabel: 'Warrior of Mercy',
            level: 11,
            usesFormula: 'WIS',
            reset: 'long',
            description:
              'When you use Flurry of Blows, you can replace each of the Unarmed Strikes with a use of Hand of Healing without expending Focus Points for the healing. In addition, when you make an Unarmed Strike with Flurry of Blows and deal damage, you can use Hand of Harm with that strike without expending a Focus Point for Hand of Harm (up to your Wisdom modifier times per Long Rest).',
          },
          {
            id: 'monk-mercy-ultimate',
            name: 'Hand of Ultimate Mercy',
            source: 'class',
            sourceLabel: 'Warrior of Mercy',
            level: 17,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Magic action, touch the corpse of a creature that died within the past 24 hours and expend 5 Focus Points. The creature then returns to life with Hit Points equal to 4d10 plus your Wisdom modifier, and any Blinded, Deafened, Paralyzed, Poisoned, or Stunned conditions on it are removed.',
            grants: [
              {
                id: 'g-mercy-ultimate',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Hand of Ultimate Mercy (5 Focus Pts)',
                  actionTime: 'action',
                  range: 'Touch',
                  damageDice: '4d10',
                  damageType: 'healing',
                  description:
                    'Touch a creature that died within 24 hours and spend 5 Focus Points to restore it to life with 4d10 + WIS modifier HP and remove Blinded, Deafened, Paralyzed, Poisoned, and Stunned (1/Long Rest).',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'monk-shadow',
        name: 'Warrior of Shadow',
        description: 'Harness the power of the Shadowfell to conjure darkness, step through shadows, and strike unseen.',
        features: [
          {
            id: 'monk-shadow-arts',
            name: 'Shadow Arts',
            source: 'class',
            sourceLabel: 'Warrior of Shadow',
            level: 3,
            reset: 'none',
            description:
              'You can expend 1 Focus Point to cast the *Darkness* spell without spell components; you can see within the spell\'s area when you cast it with this feature, and can move its area up to 60 ft at the start of each of your turns. You also gain Darkvision (60 ft, or +60 ft) and know the *Minor Illusion* cantrip (Wisdom is your spellcasting ability).',
            grants: [
              { id: 'g-shd-dark', kind: 'spell', librarySpellId: 'darkness', alwaysPrepared: true, level: 3 },
              { id: 'g-shd-mi', kind: 'spell', librarySpellId: 'minor-illusion', alwaysPrepared: true, level: 3 },
            ],
          },
          {
            id: 'monk-shadow-step',
            name: 'Shadow Step',
            source: 'class',
            sourceLabel: 'Warrior of Shadow',
            level: 6,
            reset: 'none',
            description:
              'While entirely within Dim Light or Darkness, you can use a Bonus Action to teleport up to 60 feet to an unoccupied space you can see that is also in Dim Light or Darkness. You then have Advantage on the next melee attack you make before the end of the current turn.',
            grants: [
              {
                id: 'g-shadow-step',
                kind: 'inline-action',
                action: {
                  name: 'Shadow Step (Teleport 60 ft)',
                  actionTime: 'bonus',
                  range: '60 ft',
                  description:
                    'While in Dim Light or Darkness, teleport up to 60 ft to an unoccupied space in Dim Light or Darkness and gain Advantage on your next melee attack this turn (at L11+, spend 1 Focus Pt to ignore lighting and make an immediate Unarmed Strike).',
                },
              },
            ],
          },
          {
            id: 'monk-shadow-improved-step',
            name: 'Improved Shadow Step',
            source: 'class',
            sourceLabel: 'Warrior of Shadow',
            level: 11,
            reset: 'none',
            description:
              'When you use your Shadow Step, you can expend 1 Focus Point to remove the requirement that you must start and end in Dim Light or Darkness. As part of this Bonus Action, you can make an Unarmed Strike immediately after you teleport.',
          },
          {
            id: 'monk-shadow-cloak',
            name: 'Cloak of Shadows',
            source: 'class',
            sourceLabel: 'Warrior of Shadow',
            level: 17,
            reset: 'none',
            description:
              'While entirely within Dim Light or Darkness, you can use a Bonus Action and expend 3 Focus Points to shroud yourself with shadows for 1 minute. You gain the Invisible condition (even when attacking/casting), can move through occupied spaces, and can use your Flurry of Blows without expending any Focus Points.',
            grants: [
              {
                id: 'g-shadow-cloak',
                kind: 'inline-action',
                action: {
                  name: 'Cloak of Shadows (3 Focus Pts)',
                  actionTime: 'bonus',
                  range: 'Self',
                  description:
                    'While in Dim Light or Darkness, spend 3 Focus Points to become Invisible for 1 minute, move through creatures, and use Flurry of Blows for 0 Focus Points.',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'monk-elements',
        name: 'Warrior of the Elements',
        description: 'Tap into the Elemental Planes to unleash elemental strikes, bursts, and flight.',
        features: [
          {
            id: 'monk-elem-attunement',
            name: 'Elemental Attunement',
            source: 'class',
            sourceLabel: 'Warrior of the Elements',
            level: 3,
            reset: 'none',
            description:
              'At the start of your turn, you can expend 1 Focus Point to imbue yourself with elemental energy for 10 minutes:\n• *Reach:* Your Unarmed Strike reach increases by 10 feet (total 15 ft).\n• *Elemental Strikes:* Your Unarmed Strike can deal Acid, Cold, Fire, Lightning, or Thunder damage, and you can force a hit target to make a Strength saving throw or be moved up to 10 feet toward or away from you.',
            grants: [
              {
                id: 'g-elem-attune',
                kind: 'inline-action',
                action: {
                  name: 'Elemental Attunement (1 Focus Pt)',
                  actionTime: 'free',
                  range: 'Self (15 ft reach)',
                  ability: 'wis',
                  saveAbility: 'str',
                  description:
                    'At the start of your turn (no action required), spend 1 Focus Point to imbue yourself for 10 minutes: +10 ft Unarmed Strike reach (15 ft total), deal Acid/Cold/Fire/Lightning/Thunder damage, and force hit targets to make a STR save or be pushed/pulled 10 ft.',
                },
              },
            ],
          },
          {
            id: 'monk-elem-manipulate',
            name: 'Manipulate Elements',
            source: 'class',
            sourceLabel: 'Warrior of the Elements',
            level: 3,
            reset: 'none',
            description:
              'You know the *Elementalism* cantrip. Wisdom is your spellcasting ability for it.',
            grants: [
              { id: 'g-elem-cantrip', kind: 'spell', librarySpellId: 'elementalism', alwaysPrepared: true, level: 3 },
            ],
          },
          {
            id: 'monk-elem-burst',
            name: 'Elemental Burst',
            source: 'class',
            sourceLabel: 'Warrior of the Elements',
            level: 6,
            reset: 'none',
            description:
              'As a Magic action, expend 2 Focus Points to cause elemental energy to burst in a 20-foot-radius Sphere centered on a point within 120 feet of yourself. Choose Acid, Cold, Fire, Lightning, or Thunder. Each creature in the Sphere must make a Dexterity saving throw, taking damage equal to three rolls of your Martial Arts die on a failed save or half on a success.',
            grants: [
              {
                id: 'g-elem-burst',
                kind: 'inline-action',
                action: {
                  name: 'Elemental Burst (2 Focus Pts)',
                  actionTime: 'action',
                  range: '120 ft (20-ft Sphere)',
                  ability: 'wis',
                  saveAbility: 'dex',
                  description:
                    'As a Magic action, spend 2 Focus Points to cause a 20-ft-radius Sphere within 120 ft to burst with Acid, Cold, Fire, Lightning, or Thunder. Targets make a DEX save, taking 3 Martial Arts dice damage on a failure or half on a success.',
                },
              },
            ],
          },
          {
            id: 'monk-elem-stride',
            name: 'Stride of the Elements',
            source: 'class',
            sourceLabel: 'Warrior of the Elements',
            level: 11,
            reset: 'none',
            description:
              'While your Elemental Attunement is active, you also have a Fly Speed and a Swim Speed equal to your Speed.',
          },
          {
            id: 'monk-elem-epitome',
            name: 'Elemental Epitome',
            source: 'class',
            sourceLabel: 'Warrior of the Elements',
            level: 17,
            reset: 'none',
            description:
              'While your Elemental Attunement is active, you gain Resistance to Acid, Cold, Fire, Lightning, or Thunder damage (changeable at the start of each turn), your Speed increases by 20 feet with destructive Step of the Wind, and once per turn you deal extra damage equal to one roll of your Martial Arts die on an Unarmed Strike hit.',
          },
        ],
      },
      {
        id: 'monk-open-hand',
        name: 'Warrior of the Open Hand',
        description: 'Master unarmed combat techniques to topple, push, addle, and set up lethal vibrations.',
        features: [
          {
            id: 'monk-oh-technique',
            name: 'Open Hand Technique',
            source: 'class',
            sourceLabel: 'Warrior of the Open Hand',
            level: 3,
            reset: 'none',
            description:
              'Whenever you hit a creature with an attack granted by your Flurry of Blows, you can impose one of the following effects on that target:\n• *Addle:* The target can\'t make Opportunity Attacks until the start of its next turn.\n• *Push:* The target must succeed on a Strength saving throw or be pushed up to 15 feet away from you.\n• *Topple:* The target must succeed on a Dexterity saving throw or have the Prone condition.',
            grants: [
              {
                id: 'g-oh-technique',
                kind: 'inline-action',
                action: {
                  name: 'Open Hand Technique (On Flurry Hit)',
                  actionTime: 'bonus',
                  range: 'On Flurry of Blows Hit',
                  ability: 'wis',
                  saveAbility: 'dex',
                  saveAbility2: 'str',
                  description:
                    'On each Flurry of Blows hit, impose one effect: Addle (target cannot make Opportunity Attacks), Push (STR save or pushed up to 15 ft), or Topple (DEX save or knocked Prone).',
                },
              },
            ],
          },
          {
            id: 'monk-oh-wholeness',
            name: 'Wholeness of Body',
            source: 'class',
            sourceLabel: 'Warrior of the Open Hand',
            level: 6,
            usesFormula: 'WIS',
            reset: 'long',
            description:
              'As a Bonus Action, roll your Martial Arts die and regain Hit Points equal to the number rolled plus your Wisdom modifier (minimum of 1 Hit Point regained).',
            grants: [
              {
                id: 'g-oh-wholeness',
                kind: 'inline-action',
                uses: { formula: 'WIS', reset: 'long' },
                action: {
                  name: 'Wholeness of Body',
                  actionTime: 'bonus',
                  range: 'Self',
                  damageType: 'healing',
                  description:
                    'Roll your Martial Arts die and regain Hit Points equal to the roll + your Wisdom modifier (WIS mod uses / Long Rest).',
                },
              },
            ],
          },
          {
            id: 'monk-oh-fleet-step',
            name: 'Fleet Step',
            source: 'class',
            sourceLabel: 'Warrior of the Open Hand',
            level: 11,
            reset: 'none',
            description:
              'When you take a Bonus Action other than Step of the Wind, you can also use Step of the Wind immediately after that Bonus Action.',
            grants: [
              {
                id: 'g-oh-fleet-step',
                kind: 'inline-action',
                action: {
                  name: 'Fleet Step (Free Step of the Wind)',
                  actionTime: 'bonus',
                  range: 'Self',
                  description:
                    'Whenever you take a Bonus Action other than Step of the Wind, you can also use Step of the Wind immediately after that Bonus Action.',
                },
              },
            ],
          },
          {
            id: 'monk-oh-quivering-palm',
            name: 'Quivering Palm',
            source: 'class',
            sourceLabel: 'Warrior of the Open Hand',
            level: 17,
            reset: 'none',
            description:
              'When you hit a creature with an Unarmed Strike, you can expend 4 Focus Points to start imperceptible vibrations that last for a number of days equal to your Monk level. As a Magic action while on the same plane, you can end the vibrations, forcing the target to make a Constitution saving throw: 10d12 Force damage on a failed save, or half as much on a success.',
            grants: [
              {
                id: 'g-oh-quivering-palm',
                kind: 'inline-action',
                action: {
                  name: 'Quivering Palm (4 Focus Pts)',
                  actionTime: 'action',
                  range: 'On Hit / Same Plane',
                  ability: 'wis',
                  saveAbility: 'con',
                  damageDice: '10d12',
                  damageType: 'force',
                  description:
                    'On an Unarmed Strike hit, spend 4 Focus Points to start vibrations for up to Monk level days. As a Magic action, end the vibrations: CON save or take 10d12 Force damage (half on success).',
                },
              },
            ],
          },
        ],
      },
    ],
  },
];
