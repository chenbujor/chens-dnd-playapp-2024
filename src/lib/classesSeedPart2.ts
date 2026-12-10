import type { ClassEntry } from './types';

export const CLASSES_PART_2: ClassEntry[] = [
  // =========================================================================
  // 7. PALADIN
  // =========================================================================
  {
    id: 'paladin',
    name: 'Paladin',
    hitDie: 10,
    caster: 'half',
    primaryAbility: ['str', 'cha'],
    saves: ['wis', 'cha'],
    builtin: true,
    features: [
      {
        id: 'paladin-lay-on-hands',
        name: 'Lay On Hands',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 1,
        usesFormula: 'LEVEL * 5',
        reset: 'long',
        description:
          'Your blessed touch can heal wounds. You have a pool of healing power that replenishes when you finish a Long Rest. With that pool, you can restore a total number of Hit Points equal to 5 times your Paladin level.\n• *Heal:* As a Bonus Action, touch a creature (which could be yourself) and draw power from the pool of healing to restore a number of Hit Points to that creature, up to the maximum amount remaining in the pool.\n• *Purify Poison:* You can also expend 5 Hit Points from the pool of healing power to remove the Poisoned condition from the creature; those points don\'t also restore Hit Points to the creature.',
        grants: [
          {
            id: 'g-paladin-loh',
            kind: 'inline-action',
            action: {
              name: 'Lay On Hands (Heal / Purify Poison)',
              actionTime: 'bonus',
              range: 'Touch',
              damageType: 'healing',
              description:
                'Touch a creature to restore HP from your Lay On Hands pool (5 × Paladin level) or spend 5 HP from the pool to remove Poisoned (plus Blinded, Charmed, Deafened, Frightened, Paralyzed, or Stunned at L14+).',
            },
          },
        ],
      },
      {
        id: 'paladin-spellcasting',
        name: 'Spellcasting',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 1,
        reset: 'none',
        description:
          'You have learned to cast spells through prayer, meditation, and devotion. Charisma is your spellcasting ability for your Paladin spells. You can use a Holy Symbol as a Spellcasting Focus for your Paladin spells.',
      },
      {
        id: 'paladin-weapon-mastery',
        name: 'Weapon Mastery',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 1,
        reset: 'none',
        description:
          'Your training with weapons allows you to use the mastery properties of two kinds of weapons of your choice with which you have proficiency, such as Longswords and Javelins. Whenever you finish a Long Rest, you can change the kinds of weapons you chose.',
      },
      {
        id: 'paladin-fighting-style',
        name: 'Fighting Style',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 2,
        reset: 'none',
        description:
          'You have honed your martial prowess and gain a Fighting Style feat of your choice. Instead of choosing one of those feats, you can choose *Blessed Warrior*: you learn two Cleric cantrips of your choice (Charisma is your spellcasting ability for them), and whenever you gain a Paladin level, you can replace one of these cantrips with another Cleric cantrip.',
      },
      {
        id: 'paladin-smite',
        name: 'Paladin\'s Smite',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 2,
        reset: 'none',
        description:
          'You always have the *Divine Smite* spell prepared. In addition, you can cast it without expending a spell slot, and you must finish a Long Rest before you can cast it in this way again.',
        grants: [
          {
            id: 'g-paladin-divine-smite',
            kind: 'spell',
            librarySpellId: 'divine-smite',
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'long' },
          },
        ],
      },
      {
        id: 'paladin-channel-divinity',
        name: 'Channel Divinity',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 3,
        usesFormula: 'CHANNEL_DIVINITY_PALADIN',
        reset: 'long',
        rechargeFormula: '1',
        tiers: [
          { level: 3, value: '2 uses' },
          { level: 11, value: '3 uses' },
        ],
        description:
          'You can channel divine energy directly from the Outer Planes, using it to fuel magical effects. You start with one such effect: *Divine Sense*, and your subclass grants additional Channel Divinity options. You can use Channel Divinity twice (3 times at level 11), regaining 1 expended use when you finish a Short Rest and all expended uses when you finish a Long Rest.\n• *Divine Sense:* As a Bonus Action, you open your awareness to detect Celestials, Fiends, and Undead. For the next 10 minutes or until you have the Incapacitated condition, you know the location of any creature of those types within 60 feet of yourself, and you know its creature type. Within the same radius, you also detect the presence of any place or object that has been consecrated or desecrated, as with the *Hallow* spell.',
        grants: [
          {
            id: 'g-paladin-divine-sense',
            kind: 'inline-action',
            action: {
              name: 'Channel Divinity: Divine Sense',
              actionTime: 'bonus',
              range: '60 ft',
              description:
                'Spend 1 Channel Divinity: for 10 min, detect the location and type of Celestials, Fiends, and Undead within 60 ft, plus consecrated/desecrated places or objects.',
            },
          },
        ],
      },
      {
        id: 'paladin-extra-attack',
        name: 'Extra Attack',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 5,
        reset: 'none',
        description:
          'You can attack twice instead of once whenever you take the Attack action on your turn.',
      },
      {
        id: 'paladin-faithful-steed',
        name: 'Faithful Steed',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 5,
        reset: 'none',
        description:
          'You can call on the aid of an otherworldly steed. You always have the *Find Steed* spell prepared. You can also cast the spell once without expending a spell slot, and you regain the ability to do so when you finish a Long Rest.',
        grants: [
          {
            id: 'g-paladin-find-steed',
            kind: 'spell',
            librarySpellId: 'find-steed',
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'long' },
          },
        ],
      },
      {
        id: 'paladin-aura-of-protection',
        name: 'Aura of Protection',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 6,
        reset: 'none',
        tiers: [
          { level: 6, value: '10-ft Emanation' },
          { level: 18, value: '30-ft Emanation' },
        ],
        description:
          'You radiate a protective, unseeable aura in a 10-foot Emanation that originates from you (30-foot Emanation at level 18). The aura is inactive while you have the Incapacitated condition. You and your allies in the aura gain a bonus to saving throws equal to your Charisma modifier (minimum bonus of +1).',
      },
      {
        id: 'paladin-abjure-foes',
        name: 'Abjure Foes',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 9,
        reset: 'none',
        description:
          'As a Magic action, you can expend one use of this class\'s Channel Divinity to overwhelm foes with awe. As you present your Holy Symbol or weapon, you can target a number of creatures equal to your Charisma modifier (minimum of one creature) that you can see within 60 feet of yourself. Each target must succeed on a Wisdom saving throw or have the Frightened condition for 1 minute or until it takes any damage. While Frightened in this way, a target can do only one of the following on its turns: move, take an action, or take a Bonus Action.',
        grants: [
          {
            id: 'g-paladin-abjure-foes',
            kind: 'inline-action',
            action: {
              name: 'Channel Divinity: Abjure Foes',
              actionTime: 'action',
              range: '60 ft (up to CHA targets)',
              ability: 'cha',
              saveAbility: 'wis',
              description:
                'Spend 1 Channel Divinity: up to CHA mod visible creatures within 60 ft make a WIS save or are Frightened for 1 min (or until damaged) and restricted to only move, action, OR Bonus Action.',
            },
          },
        ],
      },
      {
        id: 'paladin-aura-of-courage',
        name: 'Aura of Courage',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 10,
        reset: 'none',
        description:
          'You and your allies have Immunity to the Frightened condition while in your Aura of Protection. If a Frightened ally enters the aura, that condition has no effect on that ally while there.',
      },
      {
        id: 'paladin-radiant-strikes',
        name: 'Radiant Strikes',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 11,
        reset: 'none',
        description:
          'Your strikes now carry supernatural power. Whenever you hit a target with an attack roll using a Melee weapon or an Unarmed Strike, the target takes an extra 1d8 Radiant damage.',
      },
      {
        id: 'paladin-restoring-touch',
        name: 'Restoring Touch',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 14,
        reset: 'none',
        description:
          'When you use Lay On Hands on a creature, you can also remove one or more of the following conditions from the creature: Blinded, Charmed, Deafened, Frightened, Paralyzed, or Stunned. You must expend 5 Hit Points from the healing pool of Lay On Hands for each of these conditions you remove; those points don\'t also restore Hit Points to the creature.',
      },
      {
        id: 'paladin-aura-expansion',
        name: 'Aura Expansion',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 18,
        reset: 'none',
        description: 'Your Aura of Protection is now a 30-foot Emanation.',
      },
      {
        id: 'paladin-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Paladin',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify. *Boon of Truesight* is recommended.',
      },
    ],
    subclasses: [
      {
        id: 'paladin-devotion',
        name: 'Oath of Devotion',
        builtin: true,
        features: [
          {
            id: 'paladin-devotion-spells',
            name: 'Oath of Devotion Spells',
            source: 'class',
            sourceLabel: 'Oath of Devotion',
            level: 3,
            reset: 'none',
            description:
              'The magic of your oath ensures you always have certain spells ready:\n• *Level 3:* Protection from Evil and Good, Shield of Faith\n• *Level 5:* Aid, Zone of Truth\n• *Level 9:* Beacon of Hope, Dispel Magic\n• *Level 13:* Freedom of Movement, Guardian of Faith\n• *Level 17:* Commune, Flame Strike',
            grants: [
              { id: 'g-dev-pfeg', kind: 'spell', librarySpellId: 'protection-from-evil-and-good', alwaysPrepared: true, level: 3 },
              { id: 'g-dev-sof', kind: 'spell', librarySpellId: 'shield-of-faith', alwaysPrepared: true, level: 3 },
              { id: 'g-dev-aid', kind: 'spell', librarySpellId: 'aid', alwaysPrepared: true, level: 5 },
              { id: 'g-dev-zot', kind: 'spell', librarySpellId: 'zone-of-truth', alwaysPrepared: true, level: 5 },
              { id: 'g-dev-boh', kind: 'spell', librarySpellId: 'beacon-of-hope', alwaysPrepared: true, level: 9 },
              { id: 'g-dev-dm', kind: 'spell', librarySpellId: 'dispel-magic', alwaysPrepared: true, level: 9 },
              { id: 'g-dev-fom', kind: 'spell', librarySpellId: 'freedom-of-movement', alwaysPrepared: true, level: 13 },
              { id: 'g-dev-gof', kind: 'spell', librarySpellId: 'guardian-of-faith', alwaysPrepared: true, level: 13 },
              { id: 'g-dev-com', kind: 'spell', librarySpellId: 'commune', alwaysPrepared: true, level: 17 },
              { id: 'g-dev-fs', kind: 'spell', librarySpellId: 'flame-strike', alwaysPrepared: true, level: 17 },
            ],
          },
          {
            id: 'paladin-devotion-sacred-weapon',
            name: 'Sacred Weapon',
            source: 'class',
            sourceLabel: 'Oath of Devotion',
            level: 3,
            reset: 'none',
            description:
              'When you take the Attack action, you can expend one use of your Channel Divinity to imbue one Melee weapon that you are holding with positive energy. For 10 minutes or until you use this feature again, you add your Charisma modifier to attack rolls you make with that weapon (minimum bonus of +1), and each time you hit with it, you cause it to deal its normal damage type or Radiant damage. The weapon also emits Bright Light in a 20-foot radius and Dim Light 20 feet beyond that.',
            grants: [
              {
                id: 'g-dev-sacred-weapon',
                kind: 'inline-action',
                action: {
                  name: 'Channel Divinity: Sacred Weapon (On Attack)',
                  actionTime: 'action',
                  range: 'Self (10 min)',
                  description:
                    'When you take the Attack action, spend 1 Channel Divinity to add CHA mod (min +1) to attack rolls with one held Melee weapon and optionally deal Radiant damage.',
                },
              },
            ],
          },
          {
            id: 'paladin-devotion-aura',
            name: 'Aura of Devotion',
            source: 'class',
            sourceLabel: 'Oath of Devotion',
            level: 7,
            reset: 'none',
            description:
              'You and your allies have Immunity to the Charmed condition while in your Aura of Protection. If a Charmed ally enters the aura, that condition has no effect on that ally while there.',
          },
          {
            id: 'paladin-devotion-smite-of-protection',
            name: 'Smite of Protection',
            source: 'class',
            sourceLabel: 'Oath of Devotion',
            level: 15,
            reset: 'none',
            description:
              'Your magical smite now radiates protective energy. Whenever you cast *Divine Smite*, you and your allies have Half Cover while in your Aura of Protection. The aura has this benefit until the start of your next turn.',
          },
          {
            id: 'paladin-devotion-holy-nimbus',
            name: 'Holy Nimbus',
            source: 'class',
            sourceLabel: 'Oath of Devotion',
            level: 20,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, you can imbue your Aura of Protection with holy power for 10 minutes:\n• *Holy Ward:* You have Advantage on any saving throw you are forced to make by a Fiend or an Undead.\n• *Radiant Damage:* Whenever an enemy starts its turn in the aura, that creature takes Radiant damage equal to your Charisma modifier plus your Proficiency Bonus.\n• *Sunlight:* The aura is filled with Bright Light that is sunlight.\nOnce you use this feature, you can\'t use it again until you finish a Long Rest. You can also restore your use of it by expending a level 5 spell slot (no action required).',
            grants: [
              {
                id: 'g-dev-holy-nimbus',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Holy Nimbus',
                  actionTime: 'bonus',
                  range: 'Aura of Protection',
                  description:
                    'For 10 min: Advantage on saves vs. Fiends/Undead, enemies starting turn in Aura take CHA + PB Radiant damage, and Aura emits Sunlight.',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'paladin-glory',
        name: 'Oath of Glory',
        builtin: true,
        features: [
          {
            id: 'paladin-glory-spells',
            name: 'Oath of Glory Spells',
            source: 'class',
            sourceLabel: 'Oath of Glory',
            level: 3,
            reset: 'none',
            description:
              'The magic of your oath ensures you always have certain spells ready:\n• *Level 3:* Guiding Bolt, Heroism\n• *Level 5:* Enhance Ability, Magic Weapon\n• *Level 9:* Haste, Protection from Energy\n• *Level 13:* Compulsion, Freedom of Movement\n• *Level 17:* Legend Lore, Yolande\'s Regal Presence',
            grants: [
              { id: 'g-glo-gb', kind: 'spell', librarySpellId: 'guiding-bolt', alwaysPrepared: true, level: 3 },
              { id: 'g-glo-her', kind: 'spell', librarySpellId: 'heroism', alwaysPrepared: true, level: 3 },
              { id: 'g-glo-ea', kind: 'spell', librarySpellId: 'enhance-ability', alwaysPrepared: true, level: 5 },
              { id: 'g-glo-mw', kind: 'spell', librarySpellId: 'magic-weapon', alwaysPrepared: true, level: 5 },
              { id: 'g-glo-has', kind: 'spell', librarySpellId: 'haste', alwaysPrepared: true, level: 9 },
              { id: 'g-glo-pfe', kind: 'spell', librarySpellId: 'protection-from-energy', alwaysPrepared: true, level: 9 },
              { id: 'g-glo-cmp', kind: 'spell', librarySpellId: 'compulsion', alwaysPrepared: true, level: 13 },
              { id: 'g-glo-fom', kind: 'spell', librarySpellId: 'freedom-of-movement', alwaysPrepared: true, level: 13 },
              { id: 'g-glo-ll', kind: 'spell', librarySpellId: 'legend-lore', alwaysPrepared: true, level: 17 },
              { id: 'g-glo-yrp', kind: 'spell', librarySpellId: 'yolandes-regal-presence', alwaysPrepared: true, level: 17 },
            ],
          },
          {
            id: 'paladin-glory-inspiring-smite',
            name: 'Inspiring Smite',
            source: 'class',
            sourceLabel: 'Oath of Glory',
            level: 3,
            reset: 'none',
            description:
              'Immediately after you cast *Divine Smite*, you can expend one use of your Channel Divinity and distribute Temporary Hit Points to creatures of your choice within 30 feet of yourself, which can include you. The total number of Temporary Hit Points equals 2d8 plus your Paladin level, divided among the chosen creatures however you like.',
            grants: [
              {
                id: 'g-glory-inspiring-smite',
                kind: 'inline-action',
                action: {
                  name: 'Channel Divinity: Inspiring Smite (After Divine Smite)',
                  actionTime: 'free',
                  range: '30 ft',
                  damageDice: '2d8',
                  damageType: 'temp HP (+Paladin level)',
                  resourceCost: { resourceId: 'paladin-channel-divinity', resourceName: 'Channel Divinity', amount: 1 },
                  description:
                    'Immediately after casting Divine Smite, expend 1 Channel Divinity to distribute 2d8 + Paladin level Temp HP among chosen creatures within 30 ft.',
                },
              },
            ],
          },
          {
            id: 'paladin-glory-peerless-athlete',
            name: 'Peerless Athlete',
            source: 'class',
            sourceLabel: 'Oath of Glory',
            level: 3,
            reset: 'none',
            description:
              'As a Bonus Action, you can expend one use of your Channel Divinity to augment your athleticism. For 1 hour, you have Advantage on Strength (Athletics) and Dexterity (Acrobatics) checks, and the distance of your Long and High Jumps increases by 10 feet (this extra distance costs movement as normal).',
            grants: [
              {
                id: 'g-glo-peerless-athlete',
                kind: 'inline-action',
                action: {
                  name: 'Channel Divinity: Peerless Athlete',
                  actionTime: 'bonus',
                  range: 'Self (1 hour)',
                  description:
                    'Spend 1 Channel Divinity: for 1 hour, gain Advantage on Athletics & Acrobatics checks and +10 ft Long/High Jump distance.',
                },
              },
            ],
          },
          {
            id: 'paladin-glory-aura-of-alacrity',
            name: 'Aura of Alacrity',
            source: 'class',
            sourceLabel: 'Oath of Glory',
            level: 7,
            reset: 'none',
            description:
              'Your Speed increases by 10 feet. In addition, whenever an ally enters your Aura of Protection for the first time on a turn or starts their turn there, the ally\'s Speed increases by 10 feet until the end of their next turn.',
            grants: [
              { id: 'g-glo-speed', kind: 'bonus', target: { type: 'scalar', key: 'speed' }, value: 10 },
            ],
          },
          {
            id: 'paladin-glory-glorious-defense',
            name: 'Glorious Defense',
            source: 'class',
            sourceLabel: 'Oath of Glory',
            level: 15,
            usesFormula: 'CHA',
            reset: 'long',
            description:
              'You can turn defense into a sudden strike. When you or another creature you can see within 10 feet of you is hit by an attack roll, you can take a Reaction to grant a bonus to the target\'s AC against that attack, potentially causing it to miss. The bonus equals your Charisma modifier (minimum of +1). If the attack misses, you can make one attack with a weapon against the attacker as part of this Reaction if the attacker is within your weapon\'s range. You can use this feature a number of times equal to your Charisma modifier (minimum of once), and you regain all expended uses when you finish a Long Rest.',
            grants: [
              {
                id: 'g-glo-glorious-defense',
                kind: 'inline-action',
                action: {
                  name: 'Glorious Defense (+CHA AC & Counterattack)',
                  actionTime: 'reaction',
                  range: '10 ft',
                  description:
                    'When you or an ally within 10 ft is hit, add +CHA mod (min +1) to their AC against that attack; if it misses, make 1 weapon attack against the attacker if in range.',
                },
              },
            ],
          },
          {
            id: 'paladin-glory-living-legend',
            name: 'Living Legend',
            source: 'class',
            sourceLabel: 'Oath of Glory',
            level: 20,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, empower yourself with legends for 10 minutes:\n• *Charismatic:* You are blessed with an otherworldly presence, gaining Advantage on all Charisma checks.\n• *Saving Throw Reroll:* If you fail a saving throw, you can take a Reaction to reroll it. You must use this new roll.\n• *Unerring Strike:* Once on each of your turns when you make an attack roll with a weapon and miss, you can cause that attack to hit instead.\nOnce you use this feature, you can\'t use it again until you finish a Long Rest, unless you expend a level 5 spell slot (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-glo-living-legend',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Living Legend',
                  actionTime: 'bonus',
                  range: 'Self (10 min)',
                  description:
                    'For 10 min: Advantage on CHA checks, Reaction to reroll failed saves, and 1/turn turn a missed weapon attack into a hit.',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'paladin-ancients',
        name: 'Oath of the Ancients',
        builtin: true,
        features: [
          {
            id: 'paladin-ancients-spells',
            name: 'Oath of the Ancients Spells',
            source: 'class',
            sourceLabel: 'Oath of the Ancients',
            level: 3,
            reset: 'none',
            description:
              'The magic of your oath ensures you always have certain spells ready:\n• *Level 3:* Ensnaring Strike, Speak with Animals\n• *Level 5:* Misty Step, Moonbeam\n• *Level 9:* Plant Growth, Protection from Energy\n• *Level 13:* Ice Storm, Stoneskin\n• *Level 17:* Commune with Nature, Tree Stride',
            grants: [
              { id: 'g-anc-es', kind: 'spell', librarySpellId: 'ensnaring-strike', alwaysPrepared: true, level: 3 },
              { id: 'g-anc-swa', kind: 'spell', librarySpellId: 'speak-with-animals', alwaysPrepared: true, level: 3 },
              { id: 'g-anc-ms', kind: 'spell', librarySpellId: 'misty-step', alwaysPrepared: true, level: 5 },
              { id: 'g-anc-mb', kind: 'spell', librarySpellId: 'moonbeam', alwaysPrepared: true, level: 5 },
              { id: 'g-anc-pg', kind: 'spell', librarySpellId: 'plant-growth', alwaysPrepared: true, level: 9 },
              { id: 'g-anc-pfe', kind: 'spell', librarySpellId: 'protection-from-energy', alwaysPrepared: true, level: 9 },
              { id: 'g-anc-is', kind: 'spell', librarySpellId: 'ice-storm', alwaysPrepared: true, level: 13 },
              { id: 'g-anc-ss', kind: 'spell', librarySpellId: 'stoneskin', alwaysPrepared: true, level: 13 },
              { id: 'g-anc-cwn', kind: 'spell', librarySpellId: 'commune-with-nature', alwaysPrepared: true, level: 17 },
              { id: 'g-anc-ts', kind: 'spell', librarySpellId: 'tree-stride', alwaysPrepared: true, level: 17 },
            ],
          },
          {
            id: 'paladin-ancients-natures-wrath',
            name: 'Nature\'s Wrath',
            source: 'class',
            sourceLabel: 'Oath of the Ancients',
            level: 3,
            reset: 'none',
            description:
              'As a Magic action, you can expend one use of your Channel Divinity to conjure spectral vines around nearby creatures. Each creature of your choice that you can see within 15 feet of yourself must succeed on a Strength saving throw or have the Restrained condition for 1 minute. A Restrained creature repeats the save at the end of each of its turns, ending the effect on itself on a success.',
            grants: [
              {
                id: 'g-anc-natures-wrath',
                kind: 'inline-action',
                action: {
                  name: "Channel Divinity: Nature's Wrath",
                  actionTime: 'action',
                  range: '15 ft',
                  ability: 'cha',
                  saveAbility: 'str',
                  description:
                    'Spend 1 Channel Divinity: chosen visible creatures within 15 ft make a STR save or are Restrained for 1 minute (repeat save end of each turn).',
                },
              },
            ],
          },
          {
            id: 'paladin-ancients-aura-of-warding',
            name: 'Aura of Warding',
            source: 'class',
            sourceLabel: 'Oath of the Ancients',
            level: 7,
            reset: 'none',
            description:
              'Ancient magic lies so heavily upon you that it forms an eldritch ward, blunting energy from beyond the Material Plane; you and your allies have Resistance to Necrotic, Psychic, and Radiant damage while in your Aura of Protection.',
          },
          {
            id: 'paladin-ancients-undying-sentinel',
            name: 'Undying Sentinel',
            source: 'class',
            sourceLabel: 'Oath of the Ancients',
            level: 15,
            usesFormula: '1',
            reset: 'long',
            description:
              'When you are reduced to 0 Hit Points and not killed outright, you can drop to 1 Hit Point instead, and you regain a number of Hit Points equal to three times your Paladin level. Once you use this feature, you can\'t do so again until you finish a Long Rest. Additionally, you can\'t be aged magically, and you cease visibly aging.',
          },
          {
            id: 'paladin-ancients-elder-champion',
            name: 'Elder Champion',
            source: 'class',
            sourceLabel: 'Oath of the Ancients',
            level: 20,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, imbue your Aura of Protection with primal power for 1 minute:\n• *Diminish Defiance:* Enemies in the aura have Disadvantage on saving throws against your spells and Channel Divinity options.\n• *Regeneration:* At the start of each of your turns, you regain 10 Hit Points.\n• *Swift Spells:* Whenever you cast a spell that has a casting time of an action, you can cast it using a Bonus Action instead.\nOnce you use this feature, you can\'t use it again until you finish a Long Rest, unless you expend a level 5 spell slot (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-anc-elder-champion',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Elder Champion',
                  actionTime: 'bonus',
                  range: 'Aura of Protection (1 min)',
                  description:
                    'For 1 min: enemies in Aura have Disadvantage on saves vs. your spells/CD, regain 10 HP start of turn, and cast Action spells as Bonus Actions.',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'paladin-vengeance',
        name: 'Oath of Vengeance',
        builtin: true,
        features: [
          {
            id: 'paladin-vengeance-spells',
            name: 'Oath of Vengeance Spells',
            source: 'class',
            sourceLabel: 'Oath of Vengeance',
            level: 3,
            reset: 'none',
            description:
              'The magic of your oath ensures you always have certain spells ready:\n• *Level 3:* Bane, Hunter\'s Mark\n• *Level 5:* Hold Person, Misty Step\n• *Level 9:* Haste, Protection from Energy\n• *Level 13:* Banishment, Dimension Door\n• *Level 17:* Hold Monster, Scrying',
            grants: [
              { id: 'g-ven-ban', kind: 'spell', librarySpellId: 'bane', alwaysPrepared: true, level: 3 },
              { id: 'g-ven-hm', kind: 'spell', librarySpellId: 'hunters-mark', alwaysPrepared: true, level: 3 },
              { id: 'g-ven-hp', kind: 'spell', librarySpellId: 'hold-person', alwaysPrepared: true, level: 5 },
              { id: 'g-ven-ms', kind: 'spell', librarySpellId: 'misty-step', alwaysPrepared: true, level: 5 },
              { id: 'g-ven-has', kind: 'spell', librarySpellId: 'haste', alwaysPrepared: true, level: 9 },
              { id: 'g-ven-pfe', kind: 'spell', librarySpellId: 'protection-from-energy', alwaysPrepared: true, level: 9 },
              { id: 'g-ven-bnsh', kind: 'spell', librarySpellId: 'banishment', alwaysPrepared: true, level: 13 },
              { id: 'g-ven-dd', kind: 'spell', librarySpellId: 'dimension-door', alwaysPrepared: true, level: 13 },
              { id: 'g-ven-hmon', kind: 'spell', librarySpellId: 'hold-monster', alwaysPrepared: true, level: 17 },
              { id: 'g-ven-scry', kind: 'spell', librarySpellId: 'scrying', alwaysPrepared: true, level: 17 },
            ],
          },
          {
            id: 'paladin-vengeance-vow-of-enmity',
            name: 'Vow of Enmity',
            source: 'class',
            sourceLabel: 'Oath of Vengeance',
            level: 3,
            reset: 'none',
            description:
              'When you take the Attack action, you can expend one use of your Channel Divinity to utter a vow of enmity against a creature you can see within 30 feet of yourself. You have Advantage on attack rolls against the creature for 1 minute or until you use this feature again. If the creature drops to 0 Hit Points before the vow ends, you can transfer the vow to a different creature within 30 feet of yourself (no action required).',
            grants: [
              {
                id: 'g-ven-vow-of-enmity',
                kind: 'inline-action',
                action: {
                  name: 'Channel Divinity: Vow of Enmity (On Attack)',
                  actionTime: 'action',
                  range: '30 ft (1 min)',
                  description:
                    'When you take the Attack action, spend 1 Channel Divinity to gain Advantage on attack rolls against a visible creature within 30 ft for 1 minute (transfers on 0 HP).',
                },
              },
            ],
          },
          {
            id: 'paladin-vengeance-relentless-avenger',
            name: 'Relentless Avenger',
            source: 'class',
            sourceLabel: 'Oath of Vengeance',
            level: 7,
            reset: 'none',
            description:
              'Your supernatural focus helps you close off a foe\'s retreat. When you hit a creature with an Opportunity Attack, you can reduce the creature\'s Speed to 0 until the end of the current turn. You can then move up to half your Speed as part of the same Reaction. This movement doesn\'t provoke Opportunity Attacks.',
          },
          {
            id: 'paladin-vengeance-soul-of-vengeance',
            name: 'Soul of Vengeance',
            source: 'class',
            sourceLabel: 'Oath of Vengeance',
            level: 15,
            reset: 'none',
            description:
              'Immediately after a creature under the effect of your Vow of Enmity hits or misses with an attack roll, you can take a Reaction to make a melee attack against that creature if it\'s within range.',
            grants: [
              {
                id: 'g-ven-soul-of-vengeance',
                kind: 'inline-action',
                action: {
                  name: 'Soul of Vengeance (Melee Attack)',
                  actionTime: 'reaction',
                  range: 'Melee Reach',
                  description:
                    'Immediately after your Vow of Enmity target hits or misses with an attack roll, make one melee attack against it if in range.',
                },
              },
            ],
          },
          {
            id: 'paladin-vengeance-avenging-angel',
            name: 'Avenging Angel',
            source: 'class',
            sourceLabel: 'Oath of Vengeance',
            level: 20,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, assume the form of an angelic avenger for 10 minutes:\n• *Flight:* Spectral wings sprout from your back, granting you a Fly Speed of 60 feet.\n• *Frightful Aura:* Whenever an enemy starts its turn in your Aura of Protection, that creature must succeed on a Wisdom saving throw or have the Frightened condition for 1 minute or until it takes any damage. Attack rolls against the Frightened creature have Advantage.\nOnce you use this feature, you can\'t use it again until you finish a Long Rest, unless you expend a level 5 spell slot (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-ven-avenging-angel',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Avenging Angel',
                  actionTime: 'bonus',
                  range: 'Self (10 min)',
                  ability: 'cha',
                  saveAbility: 'wis',
                  description:
                    'For 10 min: Fly Speed 60 ft, and enemies starting their turn in your Aura make a WIS save or are Frightened (attacks against them have Advantage).',
                },
              },
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 8. RANGER
  // =========================================================================
  {
    id: 'ranger',
    name: 'Ranger',
    hitDie: 10,
    caster: 'half',
    primaryAbility: ['dex', 'wis'],
    saves: ['str', 'dex'],
    builtin: true,
    features: [
      {
        id: 'ranger-spellcasting',
        name: 'Spellcasting',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 1,
        reset: 'none',
        description:
          'You have learned to channel the magical essence of nature to cast spells. Wisdom is your spellcasting ability for your Ranger spells. You can use a Druidic Focus as a Spellcasting Focus for your Ranger spells.',
      },
      {
        id: 'ranger-favored-enemy',
        name: 'Favored Enemy',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 1,
        usesFormula: 'FAVORED_ENEMY_USES',
        reset: 'long',
        tiers: [
          { level: 1, value: '2 free casts' },
          { level: 5, value: '3 free casts' },
          { level: 9, value: '4 free casts' },
          { level: 13, value: '5 free casts' },
          { level: 17, value: '6 free casts' },
        ],
        description:
          'You always have the *Hunter\'s Mark* spell prepared. You can cast it a number of times without expending a spell slot (2 at L1, 3 at L5, 4 at L9, 5 at L13, 6 at L17), and you regain all expended uses of this ability when you finish a Long Rest.',
        grants: [
          {
            id: 'g-ranger-hunters-mark',
            kind: 'spell',
            librarySpellId: 'hunters-mark',
            alwaysPrepared: true,
            uses: { formula: 'FAVORED_ENEMY_USES', reset: 'long' },
          },
        ],
      },
      {
        id: 'ranger-weapon-mastery',
        name: 'Weapon Mastery',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 1,
        reset: 'none',
        description:
          'Your training with weapons allows you to use the mastery properties of two kinds of weapons of your choice with which you have proficiency, such as Longbows and Shortswords. Whenever you finish a Long Rest, you can change the kinds of weapons you chose.',
      },
      {
        id: 'ranger-deft-explorer',
        name: 'Deft Explorer',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 2,
        reset: 'none',
        description:
          'Thanks to your travels, you gain the following benefits:\n• *Expertise:* Choose one of your skill proficiencies with which you lack Expertise. You gain Expertise in that skill.\n• *Languages:* You know two languages of your choice.',
        grants: [
          { id: 'g-ranger-deft-exp', kind: 'skill-proficiency', tier: 'expert', level: 2 },
        ],
      },
      {
        id: 'ranger-fighting-style',
        name: 'Fighting Style',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 2,
        reset: 'none',
        description:
          'You gain a Fighting Style feat of your choice. Instead of choosing one of those feats, you can choose *Druidic Warrior*: you learn two Druid cantrips of your choice (Wisdom is your spellcasting ability for them), and whenever you gain a Ranger level, you can replace one of these cantrips with another Druid cantrip.',
      },
      {
        id: 'ranger-extra-attack',
        name: 'Extra Attack',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 5,
        reset: 'none',
        description:
          'You can attack twice instead of once whenever you take the Attack action on your turn.',
      },
      {
        id: 'ranger-roving',
        name: 'Roving',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 6,
        reset: 'none',
        description:
          'Your Speed increases by 10 feet while you aren\'t wearing Heavy armor. You also have a Climb Speed and a Swim Speed equal to your Speed.',
        grants: [
          { id: 'g-ranger-roving-speed', kind: 'bonus', target: { type: 'scalar', key: 'speed' }, value: 10 },
        ],
      },
      {
        id: 'ranger-expertise',
        name: 'Expertise (Additional)',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 9,
        reset: 'none',
        description:
          'Choose two of your skill proficiencies with which you lack Expertise. You gain Expertise in those skills.',
        grants: [
          { id: 'g-ranger-exp-1', kind: 'skill-proficiency', tier: 'expert', level: 9 },
          { id: 'g-ranger-exp-2', kind: 'skill-proficiency', tier: 'expert', level: 9 },
        ],
      },
      {
        id: 'ranger-tireless',
        name: 'Tireless',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 10,
        usesFormula: 'WIS',
        reset: 'long',
        description:
          'Primal forces now help fuel you on your journeys:\n• *Temporary Hit Points:* As a Magic action, you can give yourself a number of Temporary Hit Points equal to 1d8 plus your Wisdom modifier (minimum of 1). You can use this action a number of times equal to your Wisdom modifier (minimum of once), and you regain all expended uses when you finish a Long Rest.\n• *Decrease Exhaustion:* Whenever you finish a Short Rest, your Exhaustion level, if any, decreases by 1.',
        grants: [
          {
            id: 'g-ranger-tireless',
            kind: 'inline-action',
            action: {
              name: 'Tireless (Gain 1d8 + WIS Temp HP)',
              actionTime: 'action',
              range: 'Self',
              damageDice: '1d8',
              damageType: 'temp hp',
              description:
                'Grant yourself 1d8 + WIS mod (min 1) Temporary Hit Points (WIS mod uses / Long Rest).',
            },
          },
        ],
      },
      {
        id: 'ranger-relentless-hunter',
        name: 'Relentless Hunter',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 13,
        reset: 'none',
        description:
          'Taking damage can\'t break your Concentration on *Hunter\'s Mark*.',
      },
      {
        id: 'ranger-natures-veil',
        name: 'Nature\'s Veil',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 14,
        usesFormula: 'WIS',
        reset: 'long',
        description:
          'You invoke spirits of nature to magically hide yourself. As a Bonus Action, you can give yourself the Invisible condition until the end of your next turn. You can use this feature a number of times equal to your Wisdom modifier (minimum of once), and you regain all expended uses when you finish a Long Rest.',
        grants: [
          {
            id: 'g-ranger-natures-veil',
            kind: 'inline-action',
            action: {
              name: "Nature's Veil (Become Invisible)",
              actionTime: 'bonus',
              range: 'Self',
              description:
                'Become Invisible until the end of your next turn (WIS mod uses / Long Rest).',
            },
          },
        ],
      },
      {
        id: 'ranger-precise-hunter',
        name: 'Precise Hunter',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 17,
        reset: 'none',
        description:
          'You have Advantage on attack rolls against the creature currently marked by your *Hunter\'s Mark*.',
      },
      {
        id: 'ranger-feral-senses',
        name: 'Feral Senses',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 18,
        reset: 'none',
        description:
          'Your connection to the forces of nature grants you Blindsight with a range of 30 feet.',
      },
      {
        id: 'ranger-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify. *Boon of Dimensional Travel* is recommended.',
      },
      {
        id: 'ranger-foe-slayer',
        name: 'Foe Slayer',
        source: 'class',
        sourceLabel: 'Ranger',
        level: 20,
        reset: 'none',
        description:
          'The damage die of your *Hunter\'s Mark* is a d10 rather than a d6.',
      },
    ],
    subclasses: [
      {
        id: 'ranger-beast-master',
        name: 'Beast Master',
        builtin: true,
        features: [
          {
            id: 'ranger-bm-primal-companion',
            name: 'Primal Companion',
            source: 'class',
            sourceLabel: 'Beast Master',
            level: 3,
            reset: 'none',
            description:
              'You magically summon a primal beast: choose a **Beast of the Land**, **Beast of the Sea**, or **Beast of the Sky**. The beast is friendly to you and your allies and obeys your commands. In combat, the beast acts during your turn; it can move and use its Reaction on its own, and you can take a Bonus Action to command it to take the Beast\'s Strike action or another action, or sacrifice one of your attacks when you take the Attack action to command it to take the Beast\'s Strike action. If it has died within the last hour, you can take a Magic action and expend a spell slot to restore it to life after 1 minute with all its Hit Points. Whenever you finish a Long Rest, you can summon a different primal beast.',
            grants: [
              {
                id: 'g-bm-command-beast',
                kind: 'inline-action',
                action: {
                  name: 'Command Primal Companion',
                  actionTime: 'bonus',
                  range: 'Sight',
                  description:
                    'Command your Primal Companion to take the Beast\'s Strike action (twice at L11+) or another action (plus Dash, Disengage, Dodge, or Help as its Bonus Action at L7+).',
                },
              },
            ],
          },
          {
            id: 'ranger-bm-exceptional-training',
            name: 'Exceptional Training',
            source: 'class',
            sourceLabel: 'Beast Master',
            level: 7,
            reset: 'none',
            description:
              'When you take a Bonus Action to command your Primal Companion beast to take an action, you can also command it to take the Dash, Disengage, Dodge, or Help action using its Bonus Action. In addition, whenever it hits with an attack roll and deals damage, it can deal your choice of Force damage or its normal damage type.',
          },
          {
            id: 'ranger-bm-bestial-fury',
            name: 'Bestial Fury',
            source: 'class',
            sourceLabel: 'Beast Master',
            level: 11,
            reset: 'none',
            description:
              'When you command your Primal Companion beast to take the Beast\'s Strike action, the beast can use it twice. In addition, the first time each turn it hits a creature under the effect of your *Hunter\'s Mark* spell, the beast deals extra Force damage equal to the bonus damage of that spell.',
          },
          {
            id: 'ranger-bm-share-spells',
            name: 'Share Spells',
            source: 'class',
            sourceLabel: 'Beast Master',
            level: 15,
            reset: 'none',
            description:
              'When you cast a spell targeting yourself, you can also affect your Primal Companion beast with the spell if the beast is within 30 feet of you.',
          },
        ],
      },
      {
        id: 'ranger-fey-wanderer',
        name: 'Fey Wanderer',
        builtin: true,
        features: [
          {
            id: 'ranger-fw-dreadful-strikes',
            name: 'Dreadful Strikes',
            source: 'class',
            sourceLabel: 'Fey Wanderer',
            level: 3,
            reset: 'none',
            tiers: [
              { level: 3, value: '1d4 Psychic' },
              { level: 11, value: '1d6 Psychic' },
            ],
            description:
              'You can augment your weapon strikes with mind-scarring magic drawn from the gloomy hollows of the Feywild. When you hit a creature with a weapon, you can deal an extra 1d4 Psychic damage to the target, which can take this extra damage only once per turn. The extra damage increases to 1d6 when you reach Ranger level 11.',
          },
          {
            id: 'ranger-fw-spells',
            name: 'Fey Wanderer Spells',
            source: 'class',
            sourceLabel: 'Fey Wanderer',
            level: 3,
            reset: 'none',
            description:
              'When you reach a Ranger level specified below, you always have the listed spells prepared:\n• *Level 3:* Charm Person\n• *Level 5:* Misty Step\n• *Level 9:* Summon Fey\n• *Level 13:* Dimension Door\n• *Level 17:* Mislead',
            grants: [
              { id: 'g-fw-cp', kind: 'spell', librarySpellId: 'charm-person', alwaysPrepared: true, level: 3 },
              { id: 'g-fw-ms', kind: 'spell', librarySpellId: 'misty-step', alwaysPrepared: true, level: 5 },
              { id: 'g-fw-sf', kind: 'spell', librarySpellId: 'summon-fey', alwaysPrepared: true, level: 9 },
              { id: 'g-fw-dd', kind: 'spell', librarySpellId: 'dimension-door', alwaysPrepared: true, level: 13 },
              { id: 'g-fw-mis', kind: 'spell', librarySpellId: 'mislead', alwaysPrepared: true, level: 17 },
            ],
          },
          {
            id: 'ranger-fw-otherworldly-glamour',
            name: 'Otherworldly Glamour',
            source: 'class',
            sourceLabel: 'Fey Wanderer',
            level: 3,
            reset: 'none',
            description:
              'Whenever you make a Charisma check, you gain a bonus to the check equal to your Wisdom modifier (minimum of +1). You also gain proficiency in one of the following skills of your choice: Deception, Performance, or Persuasion.',
          },
          {
            id: 'ranger-fw-beguiling-twist',
            name: 'Beguiling Twist',
            source: 'class',
            sourceLabel: 'Fey Wanderer',
            level: 7,
            reset: 'none',
            description:
              'The magic of the Feywild guards your mind. You have Advantage on saving throws to avoid or end the Charmed or Frightened condition. In addition, whenever you or a creature you can see within 120 feet of you succeeds on a saving throw to avoid or end the Charmed or Frightened condition, you can take a Reaction to force a different creature you can see within 120 feet of yourself to make a Wisdom saving throw against your spell save DC. On a failed save, the target is Charmed or Frightened (your choice) for 1 minute, repeating the save at the end of each of its turns.',
            grants: [
              {
                id: 'g-fw-beguiling-twist',
                kind: 'inline-action',
                action: {
                  name: 'Beguiling Twist (Redirect Charm/Fear)',
                  actionTime: 'reaction',
                  range: '120 ft',
                  ability: 'wis',
                  saveAbility: 'wis',
                  description:
                    'When you or a visible creature within 120 ft succeeds on a save vs. Charmed or Frightened, force another visible creature within 120 ft to pass a WIS save or be Charmed or Frightened for 1 min.',
                },
              },
            ],
          },
          {
            id: 'ranger-fw-fey-reinforcements',
            name: 'Fey Reinforcements',
            source: 'class',
            sourceLabel: 'Fey Wanderer',
            level: 11,
            usesFormula: '1',
            reset: 'long',
            description:
              'You can cast *Summon Fey* without a Material component. You can also cast it once without a spell slot, and you regain the ability to cast it in this way when you finish a Long Rest. Whenever you start casting the spell, you can modify it so that it doesn\'t require Concentration; if you do so, the spell\'s duration becomes 1 minute for that casting.',
            grants: [
              {
                id: 'g-fw-reinforce-sf',
                kind: 'spell',
                librarySpellId: 'summon-fey',
                alwaysPrepared: true,
                uses: { formula: '1', reset: 'long' },
                level: 11,
              },
            ],
          },
          {
            id: 'ranger-fw-misty-wanderer',
            name: 'Misty Wanderer',
            source: 'class',
            sourceLabel: 'Fey Wanderer',
            level: 15,
            usesFormula: 'WIS',
            reset: 'long',
            description:
              'You can cast *Misty Step* without expending a spell slot a number of times equal to your Wisdom modifier (minimum of once), and you regain all expended uses when you finish a Long Rest. In addition, whenever you cast *Misty Step*, you can bring along one willing creature you can see within 5 feet of yourself; that creature teleports to an unoccupied space of your choice within 5 feet of your destination space.',
            grants: [
              {
                id: 'g-fw-wanderer-ms',
                kind: 'spell',
                librarySpellId: 'misty-step',
                alwaysPrepared: true,
                uses: { formula: 'WIS', reset: 'long' },
                level: 15,
              },
            ],
          },
        ],
      },
      {
        id: 'ranger-gloom-stalker',
        name: 'Gloom Stalker',
        builtin: true,
        features: [
          {
            id: 'ranger-gs-dread-ambusher',
            name: 'Dread Ambusher',
            source: 'class',
            sourceLabel: 'Gloom Stalker',
            level: 3,
            usesFormula: 'WIS',
            reset: 'long',
            description:
              'You have mastered the art ofiven ambushes:\n• *Ambusher\'s Leap:* At the start of your first turn of each combat, your Speed increases by 10 feet during that turn.\n• *Dreadful Strike:* When you attack a creature and hit it with a weapon, you can deal an extra 2d6 Psychic damage (2d8 at level 11). You can use this benefit only once per turn, a number of times equal to your Wisdom modifier (minimum of once), regaining all expended uses on a Long Rest.\n• *Initiative Bonus:* When you roll Initiative, you can add your Wisdom modifier to the roll.',
          },
          {
            id: 'ranger-gs-spells',
            name: 'Gloom Stalker Spells',
            source: 'class',
            sourceLabel: 'Gloom Stalker',
            level: 3,
            reset: 'none',
            description:
              'When you reach a Ranger level specified below, you always have the listed spells prepared:\n• *Level 3:* Disguise Self\n• *Level 5:* Rope Trick\n• *Level 9:* Fear\n• *Level 13:* Greater Invisibility\n• *Level 17:* Seeming',
            grants: [
              { id: 'g-gs-ds', kind: 'spell', librarySpellId: 'disguise-self', alwaysPrepared: true, level: 3 },
              { id: 'g-gs-rt', kind: 'spell', librarySpellId: 'rope-trick', alwaysPrepared: true, level: 5 },
              { id: 'g-gs-fear', kind: 'spell', librarySpellId: 'fear', alwaysPrepared: true, level: 9 },
              { id: 'g-gs-gi', kind: 'spell', librarySpellId: 'greater-invisibility', alwaysPrepared: true, level: 13 },
              { id: 'g-gs-seem', kind: 'spell', librarySpellId: 'seeming', alwaysPrepared: true, level: 17 },
            ],
          },
          {
            id: 'ranger-gs-umbral-sight',
            name: 'Umbral Sight',
            source: 'class',
            sourceLabel: 'Gloom Stalker',
            level: 3,
            reset: 'none',
            description:
              'You gain Darkvision with a range of 60 feet (if you already have Darkvision when you gain this feature, its range increases by 60 feet). You are also adept at evading creatures that rely on Darkvision: while entirely in Darkness, you have the Invisible condition to any creature that relies on Darkvision to see you in that Darkness.',
          },
          {
            id: 'ranger-gs-iron-mind',
            name: 'Iron Mind',
            source: 'class',
            sourceLabel: 'Gloom Stalker',
            level: 7,
            reset: 'none',
            description:
              'You have honed your ability to resist the mind-altering powers of your prey. You gain proficiency in Wisdom saving throws. If you already have this proficiency, you instead gain proficiency in Intelligence or Charisma saving throws (your choice).',
          },
          {
            id: 'ranger-gs-stalkers-flurry',
            name: 'Stalker\'s Flurry',
            source: 'class',
            sourceLabel: 'Gloom Stalker',
            level: 11,
            reset: 'none',
            description:
              'The Psychic damage of your Dreadful Strike becomes 2d8. In addition, when you use the Dreadful Strike effect of your Dread Ambusher feature, you can cause one of the following additional effects:\n• *Sudden Strike:* You can make another attack with the same weapon against a different creature that is within 5 feet of the original target and that is within the weapon\'s range.\n• *Mass Fear:* The target and each creature within 10 feet of it must make a Wisdom saving throw against your spell save DC. On a failed save, a creature has the Frightened condition until the start of your next turn.',
          },
          {
            id: 'ranger-gs-shadowy-dodge',
            name: 'Shadowy Dodge',
            source: 'class',
            sourceLabel: 'Gloom Stalker',
            level: 15,
            reset: 'none',
            description:
              'When a creature makes an attack roll against you, you can take a Reaction to impose Disadvantage on that roll. Whether the attack hits or misses, you can then teleport up to 30 feet to an unoccupied space that you can see.',
            grants: [
              {
                id: 'g-gs-shadowy-dodge',
                kind: 'inline-action',
                action: {
                  name: 'Shadowy Dodge (Disadvantage + Teleport 30 ft)',
                  actionTime: 'reaction',
                  range: 'Self (30 ft teleport)',
                  description:
                    'When a creature makes an attack roll against you, impose Disadvantage on that roll and teleport up to 30 ft to a visible unoccupied space.',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'ranger-hunter',
        name: 'Hunter',
        builtin: true,
        features: [
          {
            id: 'ranger-hunter-lore',
            name: 'Hunter\'s Lore',
            source: 'class',
            sourceLabel: 'Hunter',
            level: 3,
            reset: 'none',
            description:
              'You can call on the forces of nature to reveal certain strengths and weaknesses of your prey. While a creature is marked by your *Hunter\'s Mark*, you know whether that creature has any Immunities, Resistances, or Vulnerabilities, and if the creature has any, you know what they are.',
          },
          {
            id: 'ranger-hunter-prey',
            name: 'Hunter\'s Prey',
            source: 'class',
            sourceLabel: 'Hunter',
            level: 3,
            reset: 'none',
            description:
              'You gain one of the following feature options of your choice (changeable on a Short or Long Rest):\n• *Colossus Slayer:* Your tenacity can wear down the most potent foes. When you hit a creature with a weapon, the weapon deals an extra 1d8 damage to the target if it\'s missing any of its Hit Points. You can deal this extra damage only once per turn.\n• *Horde Breaker:* Once on each of your turns when you make an attack with a weapon, you can make another attack with the same weapon against a different creature that is within 5 feet of the original target, that is within the weapon\'s range, and that you haven\'t attacked this turn.',
          },
          {
            id: 'ranger-hunter-defensive-tactics',
            name: 'Defensive Tactics',
            source: 'class',
            sourceLabel: 'Hunter',
            level: 7,
            reset: 'none',
            description:
              'You gain one of the following feature options of your choice (changeable on a Short or Long Rest):\n• *Escape the Horde:* Opportunity Attacks made against you have Disadvantage.\n• *Multiattack Defense:* When a creature hits you with an attack roll, that creature has Disadvantage on all other attack rolls against you this turn.',
          },
          {
            id: 'ranger-hunter-superior-prey',
            name: 'Superior Hunter\'s Prey',
            source: 'class',
            sourceLabel: 'Hunter',
            level: 11,
            reset: 'none',
            description:
              'Once per turn when you deal damage to a creature marked by your *Hunter\'s Mark*, you can also deal that spell\'s extra damage to a different creature that you can see within 30 feet of the first creature.',
          },
          {
            id: 'ranger-hunter-superior-defense',
            name: 'Superior Hunter\'s Defense',
            source: 'class',
            sourceLabel: 'Hunter',
            level: 15,
            reset: 'none',
            description:
              'When you take damage, you can take a Reaction to give yourself Resistance to that damage and any other damage of the same type until the end of the current turn.',
            grants: [
              {
                id: 'g-hunter-sup-defense',
                kind: 'inline-action',
                action: {
                  name: "Superior Hunter's Defense (Resistance)",
                  actionTime: 'reaction',
                  range: 'Self',
                  description:
                    'When you take damage, gain Resistance to that damage type until the end of the current turn.',
                },
              },
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 9. ROGUE
  // =========================================================================
  {
    id: 'rogue',
    name: 'Rogue',
    hitDie: 8,
    caster: 'none',
    primaryAbility: ['dex'],
    saves: ['dex', 'int'],
    builtin: true,
    features: [
      {
        id: 'rogue-expertise',
        name: 'Expertise',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 1,
        reset: 'none',
        description:
          'You gain Expertise in two of your skill proficiencies of your choice. Sleight of Hand and Stealth are recommended if you have proficiency in them. At Rogue level 6, you gain Expertise in two more of your skill proficiencies of your choice.',
        grants: [
          { id: 'g-rogue-exp-1', kind: 'skill-proficiency', tier: 'expert', level: 1 },
          { id: 'g-rogue-exp-2', kind: 'skill-proficiency', tier: 'expert', level: 1 },
        ],
      },
      {
        id: 'rogue-sneak-attack',
        name: 'Sneak Attack',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 1,
        reset: 'none',
        tiers: [
          { level: 1, value: '1d6' },
          { level: 3, value: '2d6' },
          { level: 5, value: '3d6' },
          { level: 7, value: '4d6' },
          { level: 9, value: '5d6' },
          { level: 11, value: '6d6' },
          { level: 13, value: '7d6' },
          { level: 15, value: '8d6' },
          { level: 17, value: '9d6' },
          { level: 19, value: '10d6' },
        ],
        description:
          'You know how to strike subtly and exploit a foe\'s distraction. Once per turn, you can deal an extra 1d6 damage (scales up to 10d6 at level 19) to one creature you hit with an attack roll if you have Advantage on the roll and the attack uses a Finesse or a Ranged weapon. You don\'t need Advantage on the attack roll if at least one of your allies is within 5 feet of the target, the ally doesn\'t have the Incapacitated condition, and you don\'t have Disadvantage on the attack roll.',
      },
      {
        id: 'rogue-thieves-cant',
        name: 'Thieves\' Cant',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 1,
        reset: 'none',
        description:
          'You picked up various languages in the communities where you plied your roguish talents. You know Thieves\' Cant and one other language of your choice.',
      },
      {
        id: 'rogue-weapon-mastery',
        name: 'Weapon Mastery',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 1,
        reset: 'none',
        description:
          'Your training with weapons allows you to use the mastery properties of two kinds of weapons of your choice with which you have proficiency, such as Daggers and Shortbows. Whenever you finish a Long Rest, you can change the kinds of weapons you chose.',
      },
      {
        id: 'rogue-cunning-action',
        name: 'Cunning Action',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 2,
        reset: 'none',
        description:
          'Your quick thinking and agility allow you to move and act quickly. On your turn, you can take one of the following actions as a Bonus Action: Dash, Disengage, or Hide.',
        grants: [
          {
            id: 'g-rogue-cunning-action',
            kind: 'inline-action',
            action: {
              name: 'Cunning Action (Dash / Disengage / Hide)',
              actionTime: 'bonus',
              range: 'Self',
              description:
                'Take the Dash, Disengage, or Hide action as a Bonus Action on your turn.',
            },
          },
        ],
      },
      {
        id: 'rogue-steady-aim',
        name: 'Steady Aim',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 3,
        reset: 'none',
        description:
          'As a Bonus Action, you give yourself Advantage on your next attack roll on the current turn. You can use this feature only if you haven\'t moved during this turn, and after you use it, your Speed is 0 until the end of the current turn.',
        grants: [
          {
            id: 'g-rogue-steady-aim',
            kind: 'inline-action',
            action: {
              name: 'Steady Aim (Advantage on Next Attack)',
              actionTime: 'bonus',
              range: 'Self',
              description:
                'Gain Advantage on your next attack roll this turn. Requires 0 movement this turn, and sets Speed to 0 for the rest of the turn (unless Assassin L9+ Roving Aim).',
            },
          },
        ],
      },
      {
        id: 'rogue-cunning-strike',
        name: 'Cunning Strike',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 5,
        reset: 'none',
        description:
          'You\'ve developed cunning ways to use your Sneak Attack. When you deal Sneak Attack damage, you can add one of the following Cunning Strike effects by forgoing the listed number of Sneak Attack damage dice (DC = 8 + DEX + PB):\n• *Poison (Cost: 1d6):* Requires a Poisoner\'s Kit. Target makes a CON save or has the Poisoned condition for 1 minute (repeats save at end of each turn).\n• *Trip (Cost: 1d6):* If the target is Large or smaller, it makes a DEX save or has the Prone condition.\n• *Withdraw (Cost: 1d6):* Immediately after the attack, you move up to half your Speed without provoking Opportunity Attacks.',
      },
      {
        id: 'rogue-uncanny-dodge',
        name: 'Uncanny Dodge',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 5,
        reset: 'none',
        description:
          'When an attacker that you can see hits you with an attack roll, you can take a Reaction to halve the attack\'s damage against you (round down).',
        grants: [
          {
            id: 'g-rogue-uncanny-dodge',
            kind: 'inline-action',
            action: {
              name: 'Uncanny Dodge (Halve Attack Damage)',
              actionTime: 'reaction',
              range: 'Self',
              description:
                'When a visible attacker hits you with an attack roll, halve the attack\'s damage against you (round down).',
            },
          },
        ],
      },
      {
        id: 'rogue-expertise-6',
        name: 'Expertise (Additional)',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 6,
        reset: 'none',
        description:
          'You gain Expertise in two more of your skill proficiencies of your choice.',
        grants: [
          { id: 'g-rogue-exp-3', kind: 'skill-proficiency', tier: 'expert', level: 6 },
          { id: 'g-rogue-exp-4', kind: 'skill-proficiency', tier: 'expert', level: 6 },
        ],
      },
      {
        id: 'rogue-evasion',
        name: 'Evasion',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 7,
        reset: 'none',
        description:
          'You can nimbly dodge out of the way of certain dangers. When you\'re subjected to an effect that allows you to make a Dexterity saving throw to take only half damage, you instead take no damage if you succeed on the saving throw and only half damage if you fail. You can\'t use this feature if you have the Incapacitated condition.',
      },
      {
        id: 'rogue-reliable-talent',
        name: 'Reliable Talent',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 7,
        reset: 'none',
        description:
          'Whenever you make an ability check that uses one of your skill or tool proficiencies, you can treat a d20 roll of 9 or lower as a 10.',
      },
      {
        id: 'rogue-improved-cunning-strike',
        name: 'Improved Cunning Strike',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 11,
        reset: 'none',
        description:
          'You can use up to two Cunning Strike effects when you deal Sneak Attack damage, paying the die cost for each effect.',
      },
      {
        id: 'rogue-devious-strikes',
        name: 'Devious Strikes',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 14,
        reset: 'none',
        description:
          'You\'ve practiced new ways to use your Sneak Attack, adding the following options to Cunning Strike:\n• *Daze (Cost: 2d6):* Target makes a CON save or on its next turn it can do only one of the following: move, take an action, or take a Bonus Action.\n• *Knock Out (Cost: 6d6):* Target makes a CON save or has the Unconscious condition for 1 minute or until it takes any damage (repeats save at end of each turn).\n• *Obscure (Cost: 3d6):* Target makes a DEX save or has the Blinded condition until the end of its next turn.',
      },
      {
        id: 'rogue-slippery-mind',
        name: 'Slippery Mind',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 15,
        reset: 'none',
        proficiencyGrants: {
          savingThrows: ['wis', 'cha'],
        },
        description:
          'Your cunning mind is exceptionally difficult to control. You gain proficiency in Wisdom and Charisma saving throws.',
      },
      {
        id: 'rogue-elusive',
        name: 'Elusive',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 18,
        reset: 'none',
        description:
          'You are so evasive that attackers rarely gain the upper hand against you. No attack roll can have Advantage against you unless you have the Incapacitated condition.',
      },
      {
        id: 'rogue-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify. *Boon of the Night Spirit* is recommended.',
      },
      {
        id: 'rogue-stroke-of-luck',
        name: 'Stroke of Luck',
        source: 'class',
        sourceLabel: 'Rogue',
        level: 20,
        usesFormula: '1',
        reset: 'short',
        description:
          'You have a marvelous knack for succeeding when you need to. If you fail a D20 Test, you can turn the roll into a 20. Once you use this feature, you can\'t use it again until you finish a Short or Long Rest.',
      },
    ],
    subclasses: [
      {
        id: 'rogue-arcane-trickster',
        name: 'Arcane Trickster',
        builtin: true,
        caster: 'third',
        features: [
          {
            id: 'rogue-at-spellcasting',
            name: 'Spellcasting (Wizard List)',
            source: 'class',
            sourceLabel: 'Arcane Trickster',
            level: 3,
            reset: 'none',
            description:
              'You have learned to cast spells from the Wizard spell list. Intelligence is your spellcasting ability for your Wizard spells. You know *Mage Hand* and two other Wizard cantrips of your choice (plus an additional cantrip at level 10).',
            grants: [
              { id: 'g-at-mh', kind: 'spell', librarySpellId: 'mage-hand', alwaysPrepared: true },
            ],
          },
          {
            id: 'rogue-at-legerdemain',
            name: 'Mage Hand Legerdemain',
            source: 'class',
            sourceLabel: 'Arcane Trickster',
            level: 3,
            reset: 'none',
            description:
              'When you cast *Mage Hand*, you can cast it as a Bonus Action, and you can make the spectral hand Invisible. You can control the hand as a Bonus Action, and through it you can make Dexterity (Sleight of Hand) checks.',
          },
          {
            id: 'rogue-at-magical-ambush',
            name: 'Magical Ambush',
            source: 'class',
            sourceLabel: 'Arcane Trickster',
            level: 9,
            reset: 'none',
            description:
              'If you have the Invisible condition when you cast a spell on a creature, it has Disadvantage on any saving throw it makes against the spell on the same turn.',
          },
          {
            id: 'rogue-at-versatile-trickster',
            name: 'Versatile Trickster',
            source: 'class',
            sourceLabel: 'Arcane Trickster',
            level: 13,
            reset: 'none',
            description:
              'You gain the ability to distract targets with your *Mage Hand*. When you use the Trip option of your Cunning Strike on a creature, you can also use that option on another creature within 5 feet of the spectral hand.',
          },
          {
            id: 'rogue-at-spell-thief',
            name: 'Spell Thief',
            source: 'class',
            sourceLabel: 'Arcane Trickster',
            level: 17,
            usesFormula: '1',
            reset: 'long',
            description:
              'You gain the ability to magically steal the knowledge of how to cast a spell from another spellcaster. Immediately after a creature casts a spell that targets you or includes you in its area of effect, you can take a Reaction to force the creature to make an Intelligence saving throw against your spell save DC. On a failed save, you negate the spell\'s effect against you, and you steal the knowledge of the spell if it is at least level 1 and of a level you can cast (it doesn\'t need to be a Wizard spell). For the next 8 hours, you have the spell prepared, and the creature can\'t cast it until the 8 hours have passed. Once you steal a spell with this feature, you can\'t use this feature again until you finish a Long Rest.',
            grants: [
              {
                id: 'g-at-spell-thief',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Spell Thief',
                  actionTime: 'reaction',
                  range: 'Self (vs. Caster)',
                  ability: 'int',
                  saveAbility: 'int',
                  description:
                    'Immediately after a creature casts a spell targeting you or including you in its area, force an INT save vs. your spell save DC to negate its effect on you and steal the spell for 8 hours (1/LR).',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'rogue-assassin',
        name: 'Assassin',
        builtin: true,
        features: [
          {
            id: 'rogue-asn-assassinate',
            name: 'Assassinate',
            source: 'class',
            sourceLabel: 'Assassin',
            level: 3,
            reset: 'none',
            description:
              'You\'re adept at ambushing a target, granting you the following benefits:\n• *Initiative:* You have Advantage on Initiative rolls.\n• *Surprising Strikes:* During the first round of each combat, you have Advantage on attack rolls against any creature that hasn\'t taken a turn. If your Sneak Attack hits any target during that round, the target takes extra damage of the weapon\'s type equal to your Rogue level.',
          },
          {
            id: 'rogue-asn-tools',
            name: 'Assassin\'s Tools',
            source: 'class',
            sourceLabel: 'Assassin',
            level: 3,
            reset: 'none',
            proficiencyGrants: { tools: ['Disguise Kit', "Poisoner's Kit"] },
            description:
              'You gain a Disguise Kit and a Poisoner\'s Kit, and you have proficiency with them.',
          },
          {
            id: 'rogue-asn-infiltration',
            name: 'Infiltration Expertise',
            source: 'class',
            sourceLabel: 'Assassin',
            level: 9,
            reset: 'none',
            description:
              'You are expert atthe following techniques that aid your infiltrations:\n• *Masterful Mimicry:* You can unerringly mimic speech, handwriting, or both if you have spent at least 1 hour studying them.\n• *Roving Aim:* Your Speed isn\'t reduced to 0 by using Steady Aim.',
          },
          {
            id: 'rogue-asn-envenom',
            name: 'Envenom Weapons',
            source: 'class',
            sourceLabel: 'Assassin',
            level: 13,
            reset: 'none',
            description:
              'When you use the Poison option of your Cunning Strike, the target also takes 2d6 Poison damage whenever it fails the saving throw. This damage ignores Resistance to Poison damage.',
          },
          {
            id: 'rogue-asn-death-strike',
            name: 'Death Strike',
            source: 'class',
            sourceLabel: 'Assassin',
            level: 17,
            reset: 'none',
            description:
              'When you hit with your Sneak Attack on the first round of a combat, the target must succeed on a Constitution saving throw (DC 8 + DEX + PB), or the attack\'s damage is doubled against the target.',
          },
        ],
      },
      {
        id: 'rogue-soulknife',
        name: 'Soulknife',
        builtin: true,
        features: [
          {
            id: 'rogue-sk-psionic-power',
            name: 'Psionic Power',
            source: 'class',
            sourceLabel: 'Soulknife',
            level: 3,
            usesFormula: 'PSIONIC_DICE',
            reset: 'long',
            rechargeFormula: '1',
            tiers: [
              { level: 3, value: '4d6 Energy Dice' },
              { level: 5, value: '6d8 Energy Dice' },
              { level: 9, value: '8d8 Energy Dice' },
              { level: 11, value: '8d10 Energy Dice' },
              { level: 13, value: '10d10 Energy Dice' },
              { level: 17, value: '12d12 Energy Dice' },
            ],
            description:
              'You harbor a wellspring of psionic energy represented by your Psionic Energy Dice (starting with four d6s at L3, scaling up to twelve d12s at L17). You regain 1 expended die on a Short Rest and all on a Long Rest:\n• *Psi-Bolstered Knack:* If you fail an ability check using a skill or tool with which you have proficiency, roll one Psionic Energy Die and add the number rolled to the check, potentially turning failure into success. The die is expended only if the roll succeeds.\n• *Psychic Whispers:* As a Magic action, choose up to PB creatures you can see and roll one Psionic Energy Die. For a number of hours equal to the number rolled, you and the chosen creatures can speak telepathically with each other while within 1 mile. First use each Long Rest is free; subsequent uses expend a die.',
            grants: [
              {
                id: 'g-sk-whispers',
                kind: 'inline-action',
                action: {
                  name: 'Psychic Whispers (Telepathy)',
                  actionTime: 'action',
                  range: 'Sight (1 mile link)',
                  description:
                    'Link up to PB visible creatures telepathically for 1 Psionic Die hours (1st use/Long Rest free; subsequent uses cost 1 die).',
                },
              },
            ],
          },
          {
            id: 'rogue-sk-psychic-blades',
            name: 'Psychic Blades',
            source: 'class',
            sourceLabel: 'Soulknife',
            level: 3,
            reset: 'none',
            description:
              'Whenever you take the Attack action or make an Opportunity Attack, you can manifest a Psychic Blade from your free hand and make the attack with that blade (Simple Melee weapon, Finesse, Thrown 60/120 ft, Vex mastery, 1d6 Psychic damage + ability modifier). Immediately after you use the blade as part of the Attack action, you can make one ranged or melee attack with a second Psychic Blade as a Bonus Action if your other hand is free (1d4 Psychic damage).',
            grants: [
              {
                id: 'g-sk-blade-action',
                kind: 'inline-action',
                action: {
                  name: 'Psychic Blade (Main Attack)',
                  actionTime: 'action',
                  range: '5 ft / Thrown 60/120 ft',
                  ability: 'dex',
                  proficient: true,
                  damageDice: '1d6',
                  damageType: 'psychic',
                  description:
                    'Simple Melee weapon, Finesse, Thrown (60/120 ft), Vex mastery. Deals 1d6 + DEX/STR Psychic damage.',
                },
              },
              {
                id: 'g-sk-blade-bonus',
                kind: 'inline-action',
                action: {
                  name: 'Psychic Blade (Bonus Attack)',
                  actionTime: 'bonus',
                  range: '5 ft / Thrown 60/120 ft',
                  ability: 'dex',
                  proficient: true,
                  damageDice: '1d4',
                  damageType: 'psychic',
                  description:
                    'After attacking with a Psychic Blade as part of the Attack action, make a second Psychic Blade attack if your other hand is free (1d4 + DEX/STR Psychic damage).',
                },
              },
            ],
          },
          {
            id: 'rogue-sk-soul-blades',
            name: 'Soul Blades',
            source: 'class',
            sourceLabel: 'Soulknife',
            level: 9,
            reset: 'none',
            description:
              'You can now use the following properties with your Psychic Blades:\n• *Homing Strikes:* If you make an attack roll with your Psychic Blade and miss the target, you can roll one Psionic Energy Die and add the number rolled to the attack roll. If this causes the attack to hit, the die is expended.\n• *Psychic Teleportation:* As a Bonus Action, manifest a Psychic Blade, expend one Psionic Energy Die and roll it, and throw the blade at an unoccupied space you can see up to a number of feet away equal to 10 times the number rolled. You then teleport to that space.',
            grants: [
              {
                id: 'g-sk-teleport',
                kind: 'inline-action',
                action: {
                  name: 'Psychic Teleportation (1 Psionic Die)',
                  actionTime: 'bonus',
                  range: '10 × Die Roll ft',
                  description:
                    'Expend and roll 1 Psionic Energy Die; teleport to a visible unoccupied space up to 10 × the number rolled feet away.',
                },
              },
            ],
          },
          {
            id: 'rogue-sk-psychic-veil',
            name: 'Psychic Veil',
            source: 'class',
            sourceLabel: 'Soulknife',
            level: 13,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Magic action, you can weave a veil of psychic static to mask yourself, giving yourself the Invisible condition for 1 hour or until you dismiss this effect (no action required). This Invisibility ends early immediately after you deal damage to a creature or force a creature to make a saving throw. Once you use this feature, you can\'t do so again until you finish a Long Rest, unless you expend a Psionic Energy Die (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-sk-veil',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Psychic Veil (Invisible 1 hr)',
                  actionTime: 'action',
                  range: 'Self',
                  description:
                    'Become Invisible for 1 hour (ends if you deal damage or force a save). 1/Long Rest or spend 1 Psionic Energy Die.',
                },
              },
            ],
          },
          {
            id: 'rogue-sk-rend-mind',
            name: 'Rend Mind',
            source: 'class',
            sourceLabel: 'Soulknife',
            level: 17,
            usesFormula: '1',
            reset: 'long',
            description:
              'You can sweep your Psychic Blade directly through a creature\'s mind. When you use your Psychic Blades to deal Sneak Attack damage to a creature, you can force that target to make a Wisdom saving throw (DC 8 + DEX + PB). On a failed save, the target has the Stunned condition for 1 minute (repeating the save at the end of each of its turns). Once you use this feature, you can\'t do so again until you finish a Long Rest, unless you expend three Psionic Energy Dice (no action required) to restore your use of it.',
          },
        ],
      },
      {
        id: 'rogue-thief',
        name: 'Thief',
        builtin: true,
        features: [
          {
            id: 'rogue-thief-fast-hands',
            name: 'Fast Hands',
            source: 'class',
            sourceLabel: 'Thief',
            level: 3,
            reset: 'none',
            description:
              'As a Bonus Action, you can do one of the following:\n• *Sleight of Hand:* Make a Dexterity (Sleight of Hand) check to pick a lock or disarm a trap with Thieves\' Tools or to pick a pocket.\n• *Use an Object:* Take the Utilize action, or take the Magic action to use a magic item that requires that action.',
            grants: [
              {
                id: 'g-thief-fast-hands',
                kind: 'inline-action',
                action: {
                  name: 'Fast Hands (Sleight of Hand / Utilize / Magic Item)',
                  actionTime: 'bonus',
                  range: 'Touch',
                  skill: 'sleight-of-hand',
                  description:
                    'Make a Sleight of Hand check (Thieves\' Tools / pick pocket), take the Utilize action, or take the Magic action to activate a magic item.',
                },
              },
            ],
          },
          {
            id: 'rogue-thief-second-story-work',
            name: 'Second-Story Work',
            source: 'class',
            sourceLabel: 'Thief',
            level: 3,
            reset: 'none',
            description:
              'You\'ve trained to get into especially hard-to-reach places, granting you these benefits:\n• *Climber:* You gain a Climb Speed equal to your Speed.\n• *Jumper:* You can determine your jump distance using your Dexterity rather than your Strength.',
          },
          {
            id: 'rogue-thief-supreme-sneak',
            name: 'Supreme Sneak',
            source: 'class',
            sourceLabel: 'Thief',
            level: 9,
            reset: 'none',
            description:
              'You gain the following Cunning Strike option:\n• *Stealth Attack (Cost: 1d6):* If you have the Hide action\'s Invisible condition, this attack doesn\'t end that condition on you if you end the turn behind Three-Quarters Cover or Total Cover.',
          },
          {
            id: 'rogue-thief-use-magic-device',
            name: 'Use Magic Device',
            source: 'class',
            sourceLabel: 'Thief',
            level: 13,
            reset: 'none',
            description:
              'You\'ve learned how to maximize use of magic items:\n• *Attunement:* You can attune to up to four magic items at once.\n• *Charges:* Whenever you use a magic item property that expends charges, roll 1d6. On a roll of 6, you use the property without expending the charges.\n• *Scrolls:* You can use any Spell Scroll, using Intelligence as your spellcasting ability for the spell.',
            grants: [
              { id: 'g-thief-attune', kind: 'bonus', target: { type: 'scalar', key: 'attunementSlots' }, value: 1 },
            ],
          },
          {
            id: 'rogue-thief-reflexes',
            name: 'Thief\'s Reflexes',
            source: 'class',
            sourceLabel: 'Thief',
            level: 17,
            reset: 'none',
            description:
              'You are adept at laying ambushes and quickly escaping danger. You can take two turns during the first round of any combat. You take your first turn at your normal Initiative and your second turn at your Initiative minus 10.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 10. SORCERER
  // =========================================================================
  {
    id: 'sorcerer',
    name: 'Sorcerer',
    hitDie: 6,
    caster: 'full',
    primaryAbility: ['cha'],
    saves: ['con', 'cha'],
    builtin: true,
    features: [
      {
        id: 'sorcerer-spellcasting',
        name: 'Spellcasting',
        source: 'class',
        sourceLabel: 'Sorcerer',
        level: 1,
        reset: 'none',
        description:
          'Drawing from a mystical origin, you can cast Sorcerer spells. Charisma is your spellcasting ability for your Sorcerer spells. You can use an Arcane Focus as a Spellcasting Focus.',
      },
      {
        id: 'sorcerer-innate',
        name: 'Innate Sorcery',
        source: 'class',
        sourceLabel: 'Sorcerer',
        level: 1,
        usesFormula: '2',
        reset: 'long',
        description:
          'An event in your past left an indelible mark on you, infusing you with simmering magic. As a Bonus Action, you can unleash that magic for 1 minute, during which you gain the following benefits:\n• The spell save DC of your Sorcerer spells increases by 1.\n• You have Advantage on the attack rolls of Sorcerer spells you cast.\nYou can use this feature twice, and you regain all expended uses when you finish a Long Rest.',
        grants: [
          {
            id: 'g-sorc-innate',
            kind: 'inline-action',
            action: {
              name: 'Innate Sorcery (+1 Spell DC & Spell Atk Adv)',
              actionTime: 'bonus',
              range: 'Self (1 min)',
              description:
                'For 1 minute, your Sorcerer spell save DC increases by 1 and you have Advantage on Sorcerer spell attack rolls (2/LR; at L7+, can spend 2 Sorcery Points to activate).',
            },
          },
        ],
      },
      {
        id: 'sorcerer-font-of-magic',
        name: 'Font of Magic',
        source: 'class',
        sourceLabel: 'Sorcerer',
        level: 2,
        usesFormula: 'LEVEL',
        reset: 'long',
        description:
          'You can tap into the wellspring of magic within yourself, represented by Sorcery Points equal to your Sorcerer level. You regain all expended Sorcery Points when you finish a Long Rest.\n• *Converting Spell Slots to Sorcery Points:* You can expend a spell slot to gain a number of Sorcery Points equal to the slot\'s level (no action required).\n• *Creating Spell Slots:* As a Bonus Action, transform unexpended Sorcery Points into one spell slot (L1: 2 pts, L2: 3 pts, L3: 5 pts, L4: 6 pts, L5: 7 pts), which vanishes when you finish a Long Rest.',
        grants: [
          {
            id: 'g-sorc-create-slot',
            kind: 'inline-action',
            action: {
              name: 'Font of Magic: Create Spell Slot (Sorcery Pts)',
              actionTime: 'bonus',
              range: 'Self',
              description:
                'Transform Sorcery Points into a spell slot (L1: 2 SP, L2: 3 SP, L3: 5 SP, L4: 6 SP, L5: 7 SP). Converting a spell slot into SP requires no action.',
            },
          },
        ],
      },
      {
        id: 'sorcerer-metamagic',
        name: 'Metamagic',
        source: 'class',
        sourceLabel: 'Sorcerer',
        level: 2,
        reset: 'none',
        tiers: [
          { level: 2, value: '2 Metamagic options' },
          { level: 10, value: '4 Metamagic options' },
          { level: 17, value: '6 Metamagic options' },
        ],
        description:
          'Because your magic flows from within, you can alter your spells to suit your needs. You gain two Metamagic options of your choice (plus two more at level 10 and two more at level 17): *Careful Spell*, *Distant Spell*, *Empowered Spell*, *Extended Spell*, *Heightened Spell*, *Quickened Spell*, *Seeking Spell*, *Subtle Spell*, *Transmuted Spell*, or *Twinned Spell*.',
      },
      {
        id: 'sorcerer-restoration',
        name: 'Sorcerous Restoration',
        source: 'class',
        sourceLabel: 'Sorcerer',
        level: 5,
        usesFormula: '1',
        reset: 'long',
        description:
          'When you finish a Short Rest, you can regain expended Sorcery Points, but no more than a number equal to half your Sorcerer level (round down). Once you use this feature, you can\'t do so again until you finish a Long Rest.',
      },
      {
        id: 'sorcerer-incarnate',
        name: 'Sorcery Incarnate',
        source: 'class',
        sourceLabel: 'Sorcerer',
        level: 7,
        reset: 'none',
        description:
          'If you have no uses of Innate Sorcery left, you can use it if you spend 2 Sorcery Points when you take the Bonus Action to activate it. In addition, while your Innate Sorcery feature is active, you can use up to two of your Metamagic options on each spell you cast.',
      },
      {
        id: 'sorcerer-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Sorcerer',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify. *Boon of Dimensional Travel* is recommended.',
      },
      {
        id: 'sorcerer-arcane-apotheosis',
        name: 'Arcane Apotheosis',
        source: 'class',
        sourceLabel: 'Sorcerer',
        level: 20,
        reset: 'none',
        description:
          'While your Innate Sorcery feature is active, you can use one Metamagic option on each of your turns without spending Sorcery Points on it.',
      },
    ],
    subclasses: [
      {
        id: 'sorcerer-aberrant',
        name: 'Aberrant Sorcery',
        builtin: true,
        features: [
          {
            id: 'sorcerer-ab-spells',
            name: 'Psionic Spells',
            source: 'class',
            sourceLabel: 'Aberrant Sorcery',
            level: 3,
            reset: 'none',
            description:
              'When you reach a Sorcerer level specified below, you always have the listed spells prepared:\n• *Level 3:* Arms of Hadar, Calm Emotions, Detect Thoughts, Dissonant Whispers, Mind Sliver\n• *Level 5:* Hunger of Hadar, Sending\n• *Level 7:* Evard\'s Black Tentacles, Summon Aberration\n• *Level 9:* Rary\'s Telepathic Bond, Telekinesis',
            grants: [
              { id: 'g-ab-aoh', kind: 'spell', librarySpellId: 'arms-of-hadar', alwaysPrepared: true, level: 3 },
              { id: 'g-ab-ce', kind: 'spell', librarySpellId: 'calm-emotions', alwaysPrepared: true, level: 3 },
              { id: 'g-ab-dt', kind: 'spell', librarySpellId: 'detect-thoughts', alwaysPrepared: true, level: 3 },
              { id: 'g-ab-dw', kind: 'spell', librarySpellId: 'dissonant-whispers', alwaysPrepared: true, level: 3 },
              { id: 'g-ab-ms', kind: 'spell', librarySpellId: 'mind-sliver', alwaysPrepared: true, level: 3 },
              { id: 'g-ab-hoh', kind: 'spell', librarySpellId: 'hunger-of-hadar', alwaysPrepared: true, level: 5 },
              { id: 'g-ab-snd', kind: 'spell', librarySpellId: 'sending', alwaysPrepared: true, level: 5 },
              { id: 'g-ab-ebt', kind: 'spell', librarySpellId: 'evards-black-tentacles', alwaysPrepared: true, level: 7 },
              { id: 'g-ab-sa', kind: 'spell', librarySpellId: 'summon-aberration', alwaysPrepared: true, level: 7 },
              { id: 'g-ab-rtb', kind: 'spell', librarySpellId: 'rarys-telepathic-bond', alwaysPrepared: true, level: 9 },
              { id: 'g-ab-tk', kind: 'spell', librarySpellId: 'telekinesis', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'sorcerer-ab-telepathic-speech',
            name: 'Telepathic Speech',
            source: 'class',
            sourceLabel: 'Aberrant Sorcery',
            level: 3,
            reset: 'none',
            description:
              'You can form a telepathic connection between your mind and the mind of another. As a Bonus Action, choose one creature you can see within 30 feet of yourself. You and the chosen creature can communicate telepathically with each other while the two of you are within a number of miles of each other equal to your Charisma modifier (minimum of 1 mile). The telepathic connection lasts for a number of minutes equal to your Sorcerer level.',
            grants: [
              {
                id: 'g-ab-telepathic-speech',
                kind: 'inline-action',
                action: {
                  name: 'Telepathic Speech',
                  actionTime: 'bonus',
                  range: '30 ft (CHA miles)',
                  description:
                    'Form a telepathic link with a visible creature within 30 ft for Sorcerer level minutes (within CHA mod miles, min 1).',
                },
              },
            ],
          },
          {
            id: 'sorcerer-ab-psionic-sorcery',
            name: 'Psionic Sorcery',
            source: 'class',
            sourceLabel: 'Aberrant Sorcery',
            level: 6,
            reset: 'none',
            description:
              'When you cast any level 1+ spell from your Psionic Spells feature, you can cast it by expending a spell slot as normal or by spending a number of Sorcery Points equal to the spell\'s level. If you cast the spell using Sorcery Points, it requires no Verbal or Somatic components, and it requires no Material components unless they are consumed by the spell or have a cost specified in it.',
          },
          {
            id: 'sorcerer-ab-psychic-defenses',
            name: 'Psychic Defenses',
            source: 'class',
            sourceLabel: 'Aberrant Sorcery',
            level: 6,
            reset: 'none',
            description:
              'You have Resistance to Psychic damage, and you have Advantage on saving throws to avoid or end the Charmed or Frightened condition.',
          },
          {
            id: 'sorcerer-ab-revelation-in-flesh',
            name: 'Revelation in Flesh',
            source: 'class',
            sourceLabel: 'Aberrant Sorcery',
            level: 14,
            reset: 'none',
            description:
              'As a Bonus Action, you can spend 1 or more Sorcery Points to magically alter your body for 10 minutes. For each Sorcery Point you spend, you gain one of the following benefits of your choice:\n• *See the Invisible:* You can see any Invisible creature within 60 feet of yourself that isn\'t behind Total Cover.\n• *Glistening Flight:* You gain a Fly Speed equal to your Speed, and you can hover.\n• *Gills and Webbing:* You gain a Swim Speed equal to twice your Speed, and you can breathe underwater.\n• *Wormlike Movement:* Your body, along with any equipment you are wearing or carrying, becomes slimy and pliable. You can move through any space as narrow as 1 inch, and you can spend 5 feet of movement to escape from nonmagical restraints or the Grappled condition.',
            grants: [
              {
                id: 'g-ab-revelation-flesh',
                kind: 'inline-action',
                action: {
                  name: 'Revelation in Flesh (1+ Sorcery Pts)',
                  actionTime: 'bonus',
                  range: 'Self (10 min)',
                  description:
                    'Spend 1+ Sorcery Points to gain 1 benefit per SP for 10 min: See Invisible (60 ft), Fly Speed (hover), 2× Swim Speed + breathe water, or squeeze through 1-inch spaces & escape Grapples with 5 ft.',
                },
              },
            ],
          },
          {
            id: 'sorcerer-ab-warping-implosion',
            name: 'Warping Implosion',
            source: 'class',
            sourceLabel: 'Aberrant Sorcery',
            level: 18,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Magic action, you can teleport to an unoccupied space you can see within 120 feet of yourself. Immediately after you disappear, each creature within 30 feet of the space you left must make a Strength saving throw against your spell save DC. On a failed save, a creature takes 3d10 Force damage and is pulled straight toward the space you left, ending in an unoccupied space as close to that former space as possible. On a successful save, the creature takes half as much damage only. Once you use this feature, you can\'t do so again until you finish a Long Rest unless you spend 5 Sorcery Points (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-ab-warping-implosion',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Warping Implosion (Teleport 120 ft)',
                  actionTime: 'action',
                  range: '120 ft (30-ft pull)',
                  ability: 'cha',
                  saveAbility: 'str',
                  damageDice: '3d10',
                  damageType: 'force',
                  description:
                    'Teleport up to 120 ft; creatures within 30 ft of departed space make a STR save or take 3d10 Force damage and are pulled in (half dmg on success). 1/LR or 5 SP.',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'sorcerer-clockwork',
        name: 'Clockwork Sorcery',
        builtin: true,
        features: [
          {
            id: 'sorcerer-cw-spells',
            name: 'Clockwork Spells',
            source: 'class',
            sourceLabel: 'Clockwork Sorcery',
            level: 3,
            reset: 'none',
            description:
              'When you reach a Sorcerer level specified below, you always have the listed spells prepared:\n• *Level 3:* Aid, Alarm, Lesser Restoration, Protection from Evil and Good\n• *Level 5:* Dispel Magic, Protection from Energy\n• *Level 7:* Freedom of Movement, Summon Construct\n• *Level 9:* Greater Restoration, Wall of Force',
            grants: [
              { id: 'g-cw-aid', kind: 'spell', librarySpellId: 'aid', alwaysPrepared: true, level: 3 },
              { id: 'g-cw-alm', kind: 'spell', librarySpellId: 'alarm', alwaysPrepared: true, level: 3 },
              { id: 'g-cw-lr', kind: 'spell', librarySpellId: 'lesser-restoration', alwaysPrepared: true, level: 3 },
              { id: 'g-cw-pfeg', kind: 'spell', librarySpellId: 'protection-from-evil-and-good', alwaysPrepared: true, level: 3 },
              { id: 'g-cw-dm', kind: 'spell', librarySpellId: 'dispel-magic', alwaysPrepared: true, level: 5 },
              { id: 'g-cw-pfe', kind: 'spell', librarySpellId: 'protection-from-energy', alwaysPrepared: true, level: 5 },
              { id: 'g-cw-fom', kind: 'spell', librarySpellId: 'freedom-of-movement', alwaysPrepared: true, level: 7 },
              { id: 'g-cw-sc', kind: 'spell', librarySpellId: 'summon-construct', alwaysPrepared: true, level: 7 },
              { id: 'g-cw-gr', kind: 'spell', librarySpellId: 'greater-restoration', alwaysPrepared: true, level: 9 },
              { id: 'g-cw-wof', kind: 'spell', librarySpellId: 'wall-of-force', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'sorcerer-cw-restore-balance',
            name: 'Restore Balance',
            source: 'class',
            sourceLabel: 'Clockwork Sorcery',
            level: 3,
            usesFormula: 'CHA',
            reset: 'long',
            description:
              'Your connection to the plane of absolute order allows you to equalize chaotic moments. When a creature you can see within 60 feet of yourself is about to roll a d20 with Advantage or Disadvantage, you can take a Reaction to prevent the roll from being affected by Advantage and Disadvantage. You can use this feature a number of times equal to your Charisma modifier (minimum of once), and you regain all expended uses when you finish a Long Rest.',
            grants: [
              {
                id: 'g-cw-restore-balance',
                kind: 'inline-action',
                action: {
                  name: 'Restore Balance (Cancel Adv/Disadv)',
                  actionTime: 'reaction',
                  range: '60 ft',
                  description:
                    'When a visible creature within 60 ft is about to roll a d20 with Advantage or Disadvantage, cancel both Advantage and Disadvantage on that roll (CHA uses / LR).',
                },
              },
            ],
          },
          {
            id: 'sorcerer-cw-bastion-of-law',
            name: 'Bastion of Law',
            source: 'class',
            sourceLabel: 'Clockwork Sorcery',
            level: 6,
            reset: 'none',
            description:
              'You can tap into the grand equation of existence to imbue a creature with a shimmering shield of order. As a Magic action, you can expend 1 to 5 Sorcery Points to create a magical ward around yourself or another creature you can see within 30 feet of yourself. The ward is represented by a number of d8s equal to the number of Sorcery Points spent to create it. When the warded creature takes damage, it can expend a number of those dice, roll them, and reduce the damage taken by the total rolled on those dice. The ward lasts until you finish a Long Rest or until you use this feature again.',
            grants: [
              {
                id: 'g-cw-bastion',
                kind: 'inline-action',
                action: {
                  name: 'Bastion of Law (1–5 Sorcery Pts)',
                  actionTime: 'action',
                  range: '30 ft',
                  damageDice: '1d8',
                  damageType: 'ward reduction',
                  description:
                    'Spend 1–5 Sorcery Points to ward yourself or a visible creature within 30 ft with that many d8s to reduce incoming damage until your next Long Rest.',
                },
              },
            ],
          },
          {
            id: 'sorcerer-cw-trance-of-order',
            name: 'Trance of Order',
            source: 'class',
            sourceLabel: 'Clockwork Sorcery',
            level: 14,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, you can enter a state of clockwork consciousness for 1 minute. For the duration, attack rolls against you can\'t benefit from Advantage, and whenever you make a D20 Test, you can treat a roll of 9 or lower on the d20 as a 10. Once you use this feature, you can\'t use it again until you finish a Long Rest unless you spend 5 Sorcery Points (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-cw-trance',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Trance of Order',
                  actionTime: 'bonus',
                  range: 'Self (1 min)',
                  description:
                    'For 1 min: attacks against you cannot have Advantage, and your D20 Test rolls of 9 or lower count as 10 (1/LR or 5 SP).',
                },
              },
            ],
          },
          {
            id: 'sorcerer-cw-cavalcade',
            name: 'Clockwork Cavalcade',
            source: 'class',
            sourceLabel: 'Clockwork Sorcery',
            level: 18,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Magic action, summon spirits of order in a 30-foot Cube originating from you:\n• *Heal:* The spirits restore up to 100 Hit Points, divided as you choose among any number of creatures of your choice in the Cube.\n• *Repair:* Any damaged objects entirely in the Cube are repaired instantly.\n• *Dispel:* Every spell of level 6 or lower ends on creatures and objects of your choice in the Cube.\nOnce you use this feature, you can\'t use it again until you finish a Long Rest unless you spend 7 Sorcery Points (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-cw-cavalcade',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Clockwork Cavalcade (30-ft Cube)',
                  actionTime: 'action',
                  range: 'Self (30-ft Cube)',
                  description:
                    'Restore up to 100 HP divided in Cube, repair all objects, and end all spells of level 6 or lower on chosen targets (1/LR or 7 SP).',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'sorcerer-draconic',
        name: 'Draconic Sorcery',
        builtin: true,
        features: [
          {
            id: 'sorcerer-dr-resilience',
            name: 'Draconic Resilience',
            source: 'class',
            sourceLabel: 'Draconic Sorcery',
            level: 3,
            reset: 'none',
            description:
              'The magic in your body manifests physical traits of your draconic gift. Your Hit Point maximum increases by 3, and it increases by 1 whenever you gain another Sorcerer level. In addition, parts of your skin are covered by dragon-like scales; while you aren\'t wearing armor, your base AC equals 10 plus your Dexterity and Charisma modifiers.',
          },
          {
            id: 'sorcerer-dr-spells',
            name: 'Draconic Spells',
            source: 'class',
            sourceLabel: 'Draconic Sorcery',
            level: 3,
            reset: 'none',
            description:
              'When you reach a Sorcerer level specified below, you always have the listed spells prepared:\n• *Level 3:* Alter Self, Chromatic Orb, Command, Dragon\'s Breath\n• *Level 5:* Fear, Fly\n• *Level 7:* Arcane Eye, Charm Monster\n• *Level 9:* Legend Lore, Summon Dragon',
            grants: [
              { id: 'g-dr-as', kind: 'spell', librarySpellId: 'alter-self', alwaysPrepared: true, level: 3 },
              { id: 'g-dr-co', kind: 'spell', librarySpellId: 'chromatic-orb', alwaysPrepared: true, level: 3 },
              { id: 'g-dr-cmd', kind: 'spell', librarySpellId: 'command', alwaysPrepared: true, level: 3 },
              { id: 'g-dr-db', kind: 'spell', librarySpellId: 'dragons-breath', alwaysPrepared: true, level: 3 },
              { id: 'g-dr-fear', kind: 'spell', librarySpellId: 'fear', alwaysPrepared: true, level: 5 },
              { id: 'g-dr-fly', kind: 'spell', librarySpellId: 'fly', alwaysPrepared: true, level: 5 },
              { id: 'g-dr-ae', kind: 'spell', librarySpellId: 'arcane-eye', alwaysPrepared: true, level: 7 },
              { id: 'g-dr-cm', kind: 'spell', librarySpellId: 'charm-monster', alwaysPrepared: true, level: 7 },
              { id: 'g-dr-ll', kind: 'spell', librarySpellId: 'legend-lore', alwaysPrepared: true, level: 9 },
              { id: 'g-dr-sd', kind: 'spell', librarySpellId: 'summon-dragon', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'sorcerer-dr-elemental-affinity',
            name: 'Elemental Affinity',
            source: 'class',
            sourceLabel: 'Draconic Sorcery',
            level: 6,
            reset: 'none',
            description:
              'Your draconic magic has an affinity with a damage type associated with dragons. Choose one of the following types: Acid, Cold, Fire, Lightning, or Poison. You have Resistance to that damage type, and when you cast a spell that deals damage of that type, you can add your Charisma modifier to one damage roll of that spell.',
          },
          {
            id: 'sorcerer-dr-wings',
            name: 'Dragon Wings',
            source: 'class',
            sourceLabel: 'Draconic Sorcery',
            level: 14,
            usesFormula: '1',
            reset: 'long',
            description:
              'As a Bonus Action, you can cause draconic wings to appear on your back. The wings last for 1 hour or until you dismiss them (no action required). For the duration, you have a Fly Speed of 60 feet. Once you use this feature, you can\'t use it again until you finish a Long Rest unless you spend 3 Sorcery Points (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-dr-wings',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Dragon Wings (Fly Speed 60 ft, 1 hr)',
                  actionTime: 'bonus',
                  range: 'Self',
                  description:
                    'Manifest draconic wings for 1 hour, gaining a Fly Speed of 60 ft (1/LR or 3 SP).',
                },
              },
            ],
          },
          {
            id: 'sorcerer-dr-companion',
            name: 'Dragon Companion',
            source: 'class',
            sourceLabel: 'Draconic Sorcery',
            level: 18,
            usesFormula: '1',
            reset: 'long',
            description:
              'You can cast *Summon Dragon* without a Material component. You can also cast it once without a spell slot, and you regain the ability to cast it in this way when you finish a Long Rest. Whenever you start casting the spell, you can modify it so that it doesn\'t require Concentration; if you do so, the spell\'s duration becomes 1 minute for that casting.',
            grants: [
              {
                id: 'g-dr-comp-sd',
                kind: 'spell',
                librarySpellId: 'summon-dragon',
                alwaysPrepared: true,
                uses: { formula: '1', reset: 'long' },
                level: 18,
              },
            ],
          },
        ],
      },
      {
        id: 'sorcerer-wild-magic',
        name: 'Wild Magic Sorcery',
        builtin: true,
        features: [
          {
            id: 'sorcerer-wm-surge',
            name: 'Wild Magic Surge',
            source: 'class',
            sourceLabel: 'Wild Magic Sorcery',
            level: 3,
            reset: 'none',
            description:
              'Your spellcasting can unleash surges of untamed magic. Once per turn, you can roll 1d20 immediately after you cast a Sorcerer spell with a spell slot. If you roll a 20, roll on the Wild Magic Surge table to create a magical effect.',
          },
          {
            id: 'sorcerer-wm-tides',
            name: 'Tides of Chaos',
            source: 'class',
            sourceLabel: 'Wild Magic Sorcery',
            level: 3,
            usesFormula: '1',
            reset: 'long',
            description:
              'You can manipulate chaos itself to give yourself Advantage on one D20 Test before you roll the d20. Once you do so, you must cast a Sorcerer spell with a spell slot or finish a Long Rest before you can use this feature again. If you do cast a Sorcerer spell with a spell slot before you finish a Long Rest, you automatically roll on the Wild Magic Surge table, and you regain the use of Tides of Chaos.',
          },
          {
            id: 'sorcerer-wm-bend-luck',
            name: 'Bend Luck',
            source: 'class',
            sourceLabel: 'Wild Magic Sorcery',
            level: 6,
            reset: 'none',
            description:
              'You have the ability to twist fate using your wild magic. Immediately after another creature you can see rolls the d20 for a D20 Test, you can take a Reaction and spend 1 Sorcery Point to roll 1d4 and apply the number rolled as a bonus or penalty (your choice) to the d20 roll.',
            grants: [
              {
                id: 'g-wm-bend-luck',
                kind: 'inline-action',
                action: {
                  name: 'Bend Luck (1 Sorcery Pt: ±1d4)',
                  actionTime: 'reaction',
                  range: 'Sight',
                  description:
                    'Immediately after a visible creature rolls a d20 for a D20 Test, spend 1 Sorcery Point to add or subtract 1d4 from the roll.',
                },
              },
            ],
          },
          {
            id: 'sorcerer-wm-controlled-chaos',
            name: 'Controlled Chaos',
            source: 'class',
            sourceLabel: 'Wild Magic Sorcery',
            level: 14,
            reset: 'none',
            description:
              'You gain a modicum of control over the surges of your wild magic. Whenever you roll on the Wild Magic Surge table, you can roll twice and use either number.',
          },
          {
            id: 'sorcerer-wm-tamed-surge',
            name: 'Tamed Surge',
            source: 'class',
            sourceLabel: 'Wild Magic Sorcery',
            level: 18,
            usesFormula: '1',
            reset: 'long',
            description:
              'Immediately after you cast a Sorcerer spell with a spell slot, you can create an effect of your choice from the Wild Magic Surge table instead of rolling on that table (you can choose any effect except the final row). Once you use this feature, you can\'t do so again until you finish a Long Rest.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 11. WARLOCK
  // =========================================================================
  {
    id: 'warlock',
    name: 'Warlock',
    hitDie: 8,
    caster: 'pact',
    primaryAbility: ['cha'],
    saves: ['wis', 'cha'],
    builtin: true,
    features: [
      {
        id: 'warlock-invocations',
        name: 'Eldritch Invocations',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 1,
        reset: 'none',
        tiers: [
          { level: 1, value: '1 Invocation' },
          { level: 2, value: '3 Invocations' },
          { level: 5, value: '5 Invocations' },
          { level: 7, value: '6 Invocations' },
          { level: 9, value: '7 Invocations' },
          { level: 12, value: '8 Invocations' },
          { level: 15, value: '9 Invocations' },
          { level: 18, value: '10 Invocations' },
        ],
        description:
          'You have unearthed Eldritch Invocations, pieces of forbidden knowledge that imbue you with an abiding magical ability or other lessons (such as *Agonizing Blast*, *Eldritch Mind*, *Pact of the Blade*, *Pact of the Chain*, *Pact of the Tome*, *Repelling Blast*, *Devil\'s Sight*, *Fiendish Vigor*, *Mask of Many Faces*, *Thirsting Blade*, *Devouring Blade*, or *Lifedrinker*).',
      },
      {
        id: 'warlock-pact-magic',
        name: 'Pact Magic',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 1,
        reset: 'none',
        description:
          'Through occult ceremony, you have formed a pact with a mysterious entity to gain magical powers. Charisma is your spellcasting ability for your Warlock spells. You regain all expended Pact Magic spell slots when you finish a Short or Long Rest.',
      },
      {
        id: 'warlock-magical-cunning',
        name: 'Magical Cunning',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 2,
        usesFormula: '1',
        reset: 'long',
        description:
          'You can perform an esoteric rite for 1 minute. At the end of it, you regain expended Pact Magic spell slots, but no more than a number equal to half your maximum Pact Magic spell slots (round up). Once you use this feature, you can\'t do so again until you finish a Long Rest.',
      },
      {
        id: 'warlock-contact-patron',
        name: 'Contact Patron',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 9,
        reset: 'none',
        description:
          'In the past, you usually contacted your patron through intermediaries. Now you can communicate directly; you always have the *Contact Other Plane* spell prepared. With this feature, you can cast the spell without expending a spell slot to contact your patron, and you automatically succeed on the spell\'s saving throw. Once you cast the spell with this feature, you can\'t do so in this way again until you finish a Long Rest.',
        grants: [
          {
            id: 'g-warlock-contact-other-plane',
            kind: 'spell',
            librarySpellId: 'contact-other-plane',
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'long' },
          },
        ],
      },
      {
        id: 'warlock-mystic-arcanum-6',
        name: 'Mystic Arcanum (Level 6)',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 11,
        reset: 'none',
        description:
          'Your patron bestows upon you a magical secret called an arcanum. Choose one level 6 Warlock spell as this arcanum. You can cast your arcanum spell once without expending a spell slot, and you must finish a Long Rest before you can cast it in this way again.',
        grants: [
          {
            id: 'g-warlock-ma-6',
            kind: 'spell-choice',
            constraints: { minLevel: 6, maxLevel: 6, classes: ['Warlock'] },
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'long' },
          },
        ],
      },
      {
        id: 'warlock-mystic-arcanum-7',
        name: 'Mystic Arcanum (Level 7)',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 13,
        reset: 'none',
        description:
          'Choose one level 7 Warlock spell as an arcanum. You can cast it once without expending a spell slot per Long Rest.',
        grants: [
          {
            id: 'g-warlock-ma-7',
            kind: 'spell-choice',
            constraints: { minLevel: 7, maxLevel: 7, classes: ['Warlock'] },
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'long' },
          },
        ],
      },
      {
        id: 'warlock-mystic-arcanum-8',
        name: 'Mystic Arcanum (Level 8)',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 15,
        reset: 'none',
        description:
          'Choose one level 8 Warlock spell as an arcanum. You can cast it once without expending a spell slot per Long Rest.',
        grants: [
          {
            id: 'g-warlock-ma-8',
            kind: 'spell-choice',
            constraints: { minLevel: 8, maxLevel: 8, classes: ['Warlock'] },
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'long' },
          },
        ],
      },
      {
        id: 'warlock-mystic-arcanum-9',
        name: 'Mystic Arcanum (Level 9)',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 17,
        reset: 'none',
        description:
          'Choose one level 9 Warlock spell as an arcanum. You can cast it once without expending a spell slot per Long Rest.',
        grants: [
          {
            id: 'g-warlock-ma-9',
            kind: 'spell-choice',
            constraints: { minLevel: 9, maxLevel: 9, classes: ['Warlock'] },
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'long' },
          },
        ],
      },
      {
        id: 'warlock-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify. *Boon of Fate* is recommended.',
      },
      {
        id: 'warlock-eldritch-master',
        name: 'Eldritch Master',
        source: 'class',
        sourceLabel: 'Warlock',
        level: 20,
        reset: 'none',
        description:
          'When you use your Magical Cunning feature, you regain all your expended Pact Magic spell slots.',
      },
    ],
    subclasses: [
      {
        id: 'warlock-archfey',
        name: 'Archfey Patron',
        builtin: true,
        features: [
          {
            id: 'warlock-af-spells',
            name: 'Archfey Spells',
            source: 'class',
            sourceLabel: 'Archfey Patron',
            level: 3,
            reset: 'none',
            description:
              'The magic of your patron ensures you always have certain spells ready:\n• *Level 3:* Calm Emotions, Faerie Fire, Misty Step, Phantasmal Force, Sleep\n• *Level 5:* Blink, Plant Growth\n• *Level 7:* Dominate Beast, Greater Invisibility\n• *Level 9:* Dominate Person, Seeming',
            grants: [
              { id: 'g-af-ce', kind: 'spell', librarySpellId: 'calm-emotions', alwaysPrepared: true, level: 3 },
              { id: 'g-af-ff', kind: 'spell', librarySpellId: 'faerie-fire', alwaysPrepared: true, level: 3 },
              { id: 'g-af-ms', kind: 'spell', librarySpellId: 'misty-step', alwaysPrepared: true, level: 3 },
              { id: 'g-af-pf', kind: 'spell', librarySpellId: 'phantasmal-force', alwaysPrepared: true, level: 3 },
              { id: 'g-af-slp', kind: 'spell', librarySpellId: 'sleep', alwaysPrepared: true, level: 3 },
              { id: 'g-af-blk', kind: 'spell', librarySpellId: 'blink', alwaysPrepared: true, level: 5 },
              { id: 'g-af-pg', kind: 'spell', librarySpellId: 'plant-growth', alwaysPrepared: true, level: 5 },
              { id: 'g-af-db', kind: 'spell', librarySpellId: 'dominate-beast', alwaysPrepared: true, level: 7 },
              { id: 'g-af-gi', kind: 'spell', librarySpellId: 'greater-invisibility', alwaysPrepared: true, level: 7 },
              { id: 'g-af-dp', kind: 'spell', librarySpellId: 'dominate-person', alwaysPrepared: true, level: 9 },
              { id: 'g-af-seem', kind: 'spell', librarySpellId: 'seeming', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'warlock-af-steps',
            name: 'Steps of the Fey',
            source: 'class',
            sourceLabel: 'Archfey Patron',
            level: 3,
            usesFormula: 'CHA',
            reset: 'long',
            description:
              'Your patron grants you the ability to move between the boundaries of the planes. You can cast *Misty Step* without expending a spell slot a number of times equal to your Charisma modifier (minimum of once), and you regain all expended uses when you finish a Long Rest.\nIn addition, whenever you cast *Misty Step*, you can choose one of the following additional effects:\n• *Refreshing Step:* Immediately after you teleport, you or one creature you can see within 10 feet of yourself gains 1d10 Temporary Hit Points.\n• *Taunting Step:* Creatures within 5 feet of the space you left must succeed on a Wisdom saving throw against your spell save DC or have Disadvantage on attack rolls against creatures other than you until the start of your next turn.',
            grants: [
              {
                id: 'g-af-steps-ms',
                kind: 'spell',
                librarySpellId: 'misty-step',
                alwaysPrepared: true,
                uses: { formula: 'CHA', reset: 'long' },
                level: 3,
              },
            ],
          },
          {
            id: 'warlock-af-misty-escape',
            name: 'Misty Escape',
            source: 'class',
            sourceLabel: 'Archfey Patron',
            level: 6,
            reset: 'none',
            description:
              'You can cast *Misty Step* as a Reaction in response to taking damage. In addition, the following effects are now among your Steps of the Fey options:\n• *Disappearing Step:* You have the Invisible condition until the start of your next turn or until immediately after you make an attack roll, deal damage, or cast a spell.\n• *Dreadful Step:* Creatures within 5 feet of the space you left or the space you appear in (your choice) must succeed on a Wisdom saving throw against your spell save DC or take 2d10 Psychic damage.',
            grants: [
              {
                id: 'g-af-misty-escape',
                kind: 'inline-action',
                action: {
                  name: 'Misty Escape (Reaction Misty Step)',
                  actionTime: 'reaction',
                  range: '30 ft',
                  description:
                    'When you take damage, cast Misty Step as a Reaction (can apply Steps of the Fey options: Refreshing, Taunting, Disappearing, or Dreadful Step).',
                },
              },
            ],
          },
          {
            id: 'warlock-af-beguiling-defenses',
            name: 'Beguiling Defenses',
            source: 'class',
            sourceLabel: 'Archfey Patron',
            level: 10,
            usesFormula: '1',
            reset: 'long',
            description:
              'You have Immunity to the Charmed condition. In addition, immediately after a creature you can see hits you with an attack roll, you can take a Reaction to reduce the damage you take by half (round down), and you can force the attacker to make a Wisdom saving throw against your spell save DC. On a failed save, the attacker takes Psychic damage equal to the damage you take. Once you use this Reaction, you can\'t use it again until you finish a Long Rest unless you expend a Pact Magic spell slot (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-af-beguiling-defenses',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'long' },
                action: {
                  name: 'Beguiling Defenses (Halve Dmg & Reflect Psychic)',
                  actionTime: 'reaction',
                  range: 'Sight',
                  ability: 'cha',
                  saveAbility: 'wis',
                  damageType: 'psychic',
                  description:
                    'When a visible creature hits you, halve the damage and force a WIS save or the attacker takes equal Psychic damage (1/LR or spend 1 Pact Slot).',
                },
              },
            ],
          },
          {
            id: 'warlock-af-bewitching-magic',
            name: 'Bewitching Magic',
            source: 'class',
            sourceLabel: 'Archfey Patron',
            level: 14,
            reset: 'none',
            description:
              'Your patron grants you the ability to weave your magic with teleportation. Immediately after you cast an Enchantment or Illusion spell using an action and a spell slot, you can cast *Misty Step* as part of the same action and without expending a spell slot.',
          },
        ],
      },
      {
        id: 'warlock-celestial',
        name: 'Celestial Patron',
        builtin: true,
        features: [
          {
            id: 'warlock-cel-spells',
            name: 'Celestial Spells',
            source: 'class',
            sourceLabel: 'Celestial Patron',
            level: 3,
            reset: 'none',
            description:
              'The magic of your patron ensures you always have certain spells ready:\n• *Level 3:* Aid, Cure Wounds, Guiding Bolt, Lesser Restoration, Light, Sacred Flame\n• *Level 5:* Daylight, Revivify\n• *Level 7:* Guardian of Faith, Wall of Fire\n• *Level 9:* Greater Restoration, Summon Celestial',
            grants: [
              { id: 'g-cel-aid', kind: 'spell', librarySpellId: 'aid', alwaysPrepared: true, level: 3 },
              { id: 'g-cel-cw', kind: 'spell', librarySpellId: 'cure-wounds', alwaysPrepared: true, level: 3 },
              { id: 'g-cel-gb', kind: 'spell', librarySpellId: 'guiding-bolt', alwaysPrepared: true, level: 3 },
              { id: 'g-cel-lr', kind: 'spell', librarySpellId: 'lesser-restoration', alwaysPrepared: true, level: 3 },
              { id: 'g-cel-lgt', kind: 'spell', librarySpellId: 'light', alwaysPrepared: true, level: 3 },
              { id: 'g-cel-sf', kind: 'spell', librarySpellId: 'sacred-flame', alwaysPrepared: true, level: 3 },
              { id: 'g-cel-dl', kind: 'spell', librarySpellId: 'daylight', alwaysPrepared: true, level: 5 },
              { id: 'g-cel-rev', kind: 'spell', librarySpellId: 'revivify', alwaysPrepared: true, level: 5 },
              { id: 'g-cel-gof', kind: 'spell', librarySpellId: 'guardian-of-faith', alwaysPrepared: true, level: 7 },
              { id: 'g-cel-wof', kind: 'spell', librarySpellId: 'wall-of-fire', alwaysPrepared: true, level: 7 },
              { id: 'g-cel-gr', kind: 'spell', librarySpellId: 'greater-restoration', alwaysPrepared: true, level: 9 },
              { id: 'g-cel-sc', kind: 'spell', librarySpellId: 'summon-celestial', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'warlock-cel-healing-light',
            name: 'Healing Light',
            source: 'class',
            sourceLabel: 'Celestial Patron',
            level: 3,
            usesFormula: '1 + LEVEL',
            reset: 'long',
            description:
              'You gain the ability to channel celestial energy to heal wounds. You have a pool of d6s equal to 1 + your Warlock level. As a Bonus Action, you can heal one creature you can see within 60 feet of yourself, spending dice from the pool (maximum dice spent at once equals your Charisma modifier, minimum 1). Roll the spent dice and restore a number of Hit Points equal to the roll\'s total. Your pool regains all expended dice when you finish a Long Rest.',
            grants: [
              {
                id: 'g-cel-healing-light',
                kind: 'inline-action',
                action: {
                  name: 'Healing Light (Spend d6s to Heal)',
                  actionTime: 'bonus',
                  range: '60 ft',
                  damageDice: '1d6',
                  damageType: 'healing',
                  resourceCost: { resourceId: 'warlock-cel-healing-light', resourceName: 'Healing Light Pool', amount: 1 },
                  description:
                    'Spend up to CHA mod (min 1) d6s from your Healing Light pool (1 + Warlock level d6s) to heal a visible creature within 60 ft.',
                },
              },
            ],
          },
          {
            id: 'warlock-cel-radiant-soul',
            name: 'Radiant Soul',
            source: 'class',
            sourceLabel: 'Celestial Patron',
            level: 6,
            reset: 'none',
            description:
              'Your link to your patron allows you to serve as a conduit for radiant energy. You have Resistance to Radiant damage. Once per turn, when a spell you cast deals Radiant or Fire damage, you can add your Charisma modifier to that spell\'s damage against one of the spell\'s targets.',
          },
          {
            id: 'warlock-cel-resilience',
            name: 'Celestial Resilience',
            source: 'class',
            sourceLabel: 'Celestial Patron',
            level: 10,
            reset: 'none',
            description:
              'You gain Temporary Hit Points whenever you use your Magical Cunning feature or finish a Short or Long Rest. These Temporary Hit Points equal your Warlock level plus your Charisma modifier. Additionally, choose up to five creatures you can see when you gain the points; each of those creatures gains Temporary Hit Points equal to half your Warlock level plus your Charisma modifier.',
          },
          {
            id: 'warlock-cel-searing-vengeance',
            name: 'Searing Vengeance',
            source: 'class',
            sourceLabel: 'Celestial Patron',
            level: 14,
            usesFormula: '1',
            reset: 'long',
            description:
              'When you or an ally within 60 feet of you is about to make a Death Saving Throw, you can unleash radiant energy to save the creature. The creature regains Hit Points equal to half its Hit Point maximum and can end the Prone condition on itself. Each creature of your choice that is within 30 feet of the creature must make a Constitution saving throw against your spell save DC. On a failed save, a creature takes 2d8 + your Charisma modifier Radiant damage and has the Blinded condition until the end of the current turn. On a successful save, it takes half as much damage only. Once you use this feature, you can\'t use it again until you finish a Long Rest.',
            grants: [
              {
                id: 'g-cel-searing-vengeance',
                kind: 'inline-action',
                action: {
                  name: 'Searing Vengeance (Save from Death Save)',
                  actionTime: 'free',
                  range: '60 ft (30-ft AoE)',
                  ability: 'cha',
                  saveAbility: 'con',
                  damageDice: '2d8',
                  damageType: 'Radiant (+CHA, Blinded on fail)',
                  description: 'When you or an ally within 60 ft is about to roll a Death Save: target regains half max HP & stands up; chosen enemies within 30 ft make a CON save or take 2d8 + CHA Radiant & Blinded until end of turn (half on save).',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'warlock-fiend',
        name: 'Fiend Patron',
        builtin: true,
        features: [
          {
            id: 'warlock-fnd-blessing',
            name: 'Dark One\'s Blessing',
            source: 'class',
            sourceLabel: 'Fiend Patron',
            level: 3,
            reset: 'none',
            description:
              'When you reduce an enemy to 0 Hit Points, you gain Temporary Hit Points equal to your Charisma modifier + your Warlock level (minimum of 1 Temporary Hit Point). You also gain this benefit if someone else reduces an enemy within 10 feet of you to 0 Hit Points.',
          },
          {
            id: 'warlock-fnd-spells',
            name: 'Fiend Spells',
            source: 'class',
            sourceLabel: 'Fiend Patron',
            level: 3,
            reset: 'none',
            description:
              'The magic of your patron ensures you always have certain spells ready:\n• *Level 3:* Burning Hands, Command, Scorching Ray, Suggestion\n• *Level 5:* Fireball, Stinking Cloud\n• *Level 7:* Fire Shield, Wall of Fire\n• *Level 9:* Geas, Insect Plague',
            grants: [
              { id: 'g-fnd-bh', kind: 'spell', librarySpellId: 'burning-hands', alwaysPrepared: true, level: 3 },
              { id: 'g-fnd-cmd', kind: 'spell', librarySpellId: 'command', alwaysPrepared: true, level: 3 },
              { id: 'g-fnd-sr', kind: 'spell', librarySpellId: 'scorching-ray', alwaysPrepared: true, level: 3 },
              { id: 'g-fnd-sug', kind: 'spell', librarySpellId: 'suggestion', alwaysPrepared: true, level: 3 },
              { id: 'g-fnd-fb', kind: 'spell', librarySpellId: 'fireball', alwaysPrepared: true, level: 5 },
              { id: 'g-fnd-sc', kind: 'spell', librarySpellId: 'stinking-cloud', alwaysPrepared: true, level: 5 },
              { id: 'g-fnd-fsh', kind: 'spell', librarySpellId: 'fire-shield', alwaysPrepared: true, level: 7 },
              { id: 'g-fnd-wof', kind: 'spell', librarySpellId: 'wall-of-fire', alwaysPrepared: true, level: 7 },
              { id: 'g-fnd-geas', kind: 'spell', librarySpellId: 'geas', alwaysPrepared: true, level: 9 },
              { id: 'g-fnd-ip', kind: 'spell', librarySpellId: 'insect-plague', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'warlock-fnd-luck',
            name: 'Dark One\'s Own Luck',
            source: 'class',
            sourceLabel: 'Fiend Patron',
            level: 6,
            usesFormula: 'CHA',
            reset: 'long',
            description:
              'You can call on your fiendish patron to alter fate in your favor. When you make an ability check or a saving throw, you can use this feature to add 1d10 to your roll. You can do so after seeing the roll but before any of the roll\'s effects occur. You can use this feature a number of times equal to your Charisma modifier (minimum of once), but you can use it no more than once per roll. You regain all expended uses when you finish a Long Rest.',
          },
          {
            id: 'warlock-fnd-resilience',
            name: 'Fiendish Resilience',
            source: 'class',
            sourceLabel: 'Fiend Patron',
            level: 10,
            reset: 'none',
            description:
              'You can choose one damage type, other than Force, whenever you finish a Short or Long Rest. You have Resistance to that damage type until you choose a different one with this feature.',
          },
          {
            id: 'warlock-fnd-hurl',
            name: 'Hurl Through Hell',
            source: 'class',
            sourceLabel: 'Fiend Patron',
            level: 14,
            usesFormula: '1',
            reset: 'long',
            description:
              'Once per turn when you hit a creature with an attack roll, you can try to instantly transport the target through the Lower Planes. The target must succeed on a Charisma saving throw against your spell save DC, or the target disappears and hurtles through a nightmare landscape. The target takes 8d10 Psychic damage if it isn\'t a Fiend, and it has the Incapacitated condition until the end of your next turn, when it returns to the space it previously occupied or the nearest unoccupied space. Once you use this feature, you can\'t use it again until you finish a Long Rest unless you expend a Pact Magic spell slot (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-fnd-hurl',
                kind: 'inline-action',
                action: {
                  name: 'Hurl Through Hell (On Hit)',
                  actionTime: 'free',
                  range: 'Hit target',
                  ability: 'cha',
                  saveAbility: 'cha',
                  damageDice: '8d10',
                  damageType: 'Psychic (Incapacitated until end of next turn)',
                  description: 'Once per turn on attack hit: CHA save or banish target through Lower Planes (8d10 Psychic to non-Fiends & Incapacitated until end of your next turn). 1/LR or recharge with a Pact Slot.',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'warlock-goo',
        name: 'Great Old One Patron',
        builtin: true,
        features: [
          {
            id: 'warlock-goo-awakened-mind',
            name: 'Awakened Mind',
            source: 'class',
            sourceLabel: 'Great Old One Patron',
            level: 3,
            reset: 'none',
            description:
              'You can form a telepathic connection between your mind and the mind of another. As a Bonus Action, choose one creature you can see within 30 feet of yourself. You and the chosen creature can communicate telepathically with each other while the two of you are within a number of miles of each other equal to your Charisma modifier (minimum of 1 mile). The telepathic connection lasts for a number of minutes equal to your Warlock level.',
            grants: [
              {
                id: 'g-goo-awakened-mind',
                kind: 'inline-action',
                action: {
                  name: 'Awakened Mind (Telepathy)',
                  actionTime: 'bonus',
                  range: '30 ft (CHA miles)',
                  description:
                    'Form a telepathic link with a visible creature within 30 ft for Warlock level minutes (at L6+, can trigger Clairvoyant Combatant WIS save).',
                },
              },
            ],
          },
          {
            id: 'warlock-goo-spells',
            name: 'Great Old One Spells',
            source: 'class',
            sourceLabel: 'Great Old One Patron',
            level: 3,
            reset: 'none',
            description:
              'The magic of your patron ensures you always have certain spells ready:\n• *Level 3:* Detect Thoughts, Dissonant Whispers, Phantasmal Force, Tasha\'s Hideous Laughter\n• *Level 5:* Clairvoyance, Hunger of Hadar\n• *Level 7:* Confusion, Summon Aberration\n• *Level 9:* Modify Memory, Telekinesis',
            grants: [
              { id: 'g-goo-dt', kind: 'spell', librarySpellId: 'detect-thoughts', alwaysPrepared: true, level: 3 },
              { id: 'g-goo-dw', kind: 'spell', librarySpellId: 'dissonant-whispers', alwaysPrepared: true, level: 3 },
              { id: 'g-goo-pf', kind: 'spell', librarySpellId: 'phantasmal-force', alwaysPrepared: true, level: 3 },
              { id: 'g-goo-thl', kind: 'spell', librarySpellId: 'tashas-hideous-laughter', alwaysPrepared: true, level: 3 },
              { id: 'g-goo-clr', kind: 'spell', librarySpellId: 'clairvoyance', alwaysPrepared: true, level: 5 },
              { id: 'g-goo-hoh', kind: 'spell', librarySpellId: 'hunger-of-hadar', alwaysPrepared: true, level: 5 },
              { id: 'g-goo-cnf', kind: 'spell', librarySpellId: 'confusion', alwaysPrepared: true, level: 7 },
              { id: 'g-goo-sa', kind: 'spell', librarySpellId: 'summon-aberration', alwaysPrepared: true, level: 7 },
              { id: 'g-goo-mm', kind: 'spell', librarySpellId: 'modify-memory', alwaysPrepared: true, level: 9 },
              { id: 'g-goo-tk', kind: 'spell', librarySpellId: 'telekinesis', alwaysPrepared: true, level: 9 },
            ],
          },
          {
            id: 'warlock-goo-psychic-spells',
            name: 'Psychic Spells',
            source: 'class',
            sourceLabel: 'Great Old One Patron',
            level: 3,
            reset: 'none',
            description:
              'When you cast a Warlock spell that deals damage, you can change its damage type to Psychic. In addition, when you cast a Warlock spell that is an Enchantment or Illusion, you can do so without Verbal or Somatic components.',
          },
          {
            id: 'warlock-goo-clairvoyant-combatant',
            name: 'Clairvoyant Combatant',
            source: 'class',
            sourceLabel: 'Great Old One Patron',
            level: 6,
            usesFormula: '1',
            reset: 'short',
            description:
              'When you form a telepathic bond with a creature using your Awakened Mind, you can force that creature to make a Wisdom saving throw against your spell save DC. On a failed save, the creature has Disadvantage on attack rolls against you, and you have Advantage on attack rolls against that creature for the duration of the bond. Once you use this feature, you can\'t use it again until you finish a Short or Long Rest unless you expend a Pact Magic spell slot (no action required) to restore your use of it.',
          },
          {
            id: 'warlock-goo-eldritch-hex',
            name: 'Eldritch Hex',
            source: 'class',
            sourceLabel: 'Great Old One Patron',
            level: 10,
            reset: 'none',
            description:
              'Your alien patron grants you a powerful curse. You always have the *Hex* spell prepared. When you cast *Hex* and choose an ability, the target also has Disadvantage on saving throws of the chosen ability for the duration of the spell.',
            grants: [
              { id: 'g-goo-hex', kind: 'spell', librarySpellId: 'hex', alwaysPrepared: true, level: 10 },
            ],
          },
          {
            id: 'warlock-goo-thought-shield',
            name: 'Thought Shield',
            source: 'class',
            sourceLabel: 'Great Old One Patron',
            level: 10,
            reset: 'none',
            description:
              'Your thoughts can\'t be read by telepathy or other means unless you allow it. You also have Resistance to Psychic damage, and whenever a creature deals Psychic damage to you, that creature takes the same amount of damage that you take.',
          },
          {
            id: 'warlock-goo-create-thrall',
            name: 'Create Thrall',
            source: 'class',
            sourceLabel: 'Great Old One Patron',
            level: 14,
            reset: 'none',
            description:
              'When you cast *Summon Aberration*, you can modify it so that it doesn\'t require Concentration. If you do so, the spell\'s duration becomes 1 minute for that casting, and when summoned, the Aberration has a number of Temporary Hit Points equal to your Warlock level plus your Charisma modifier. In addition, the first time on each of its turns the Aberration hits a creature under the effect of your *Hex*, the Aberration deals extra Psychic damage equal to the bonus damage of that spell.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 12. WIZARD
  // =========================================================================
  {
    id: 'wizard',
    name: 'Wizard',
    hitDie: 6,
    caster: 'full',
    primaryAbility: ['int'],
    saves: ['int', 'wis'],
    builtin: true,
    features: [
      {
        id: 'wizard-spellcasting',
        name: 'Spellcasting',
        source: 'class',
        sourceLabel: 'Wizard',
        level: 1,
        reset: 'none',
        description:
          'As a student of arcane magic, you have a spellbook containing spells that show the first glimmerings of your true power. Intelligence is your spellcasting ability for your Wizard spells. You can use an Arcane Focus or your spellbook as a Spellcasting Focus.',
      },
      {
        id: 'wizard-ritual-adept',
        name: 'Ritual Adept',
        source: 'class',
        sourceLabel: 'Wizard',
        level: 1,
        reset: 'none',
        description:
          'You can cast any spell as a Ritual if that spell has the Ritual tag and the spell is in your spellbook. You needn\'t have the spell prepared, but you must read from the book to cast a spell in this way.',
      },
      {
        id: 'wizard-arcane-recovery',
        name: 'Arcane Recovery',
        source: 'class',
        sourceLabel: 'Wizard',
        level: 1,
        usesFormula: '1',
        reset: 'long',
        description:
          'You can regain some of your magical energy by studying your spellbook. When you finish a Short Rest, you can choose expended spell slots to recover. The spell slots can have a combined level equal to no more than half your Wizard level (round up), and none of the slots can be level 6 or higher. Once you use this feature, you can\'t do so again until you finish a Long Rest.',
      },
      {
        id: 'wizard-scholar',
        name: 'Scholar',
        source: 'class',
        sourceLabel: 'Wizard',
        level: 2,
        reset: 'none',
        description:
          'While studying magic, you also specialized in another field of study. Choose one of the following skills in which you have proficiency: Arcana, History, Investigation, Medicine, Nature, or Religion. You have Expertise in the chosen skill.',
      },
      {
        id: 'wizard-memorize-spell',
        name: 'Memorize Spell',
        source: 'class',
        sourceLabel: 'Wizard',
        level: 5,
        reset: 'none',
        description:
          'Whenever you finish a Short Rest, you can study your spellbook and replace one of the level 1+ Wizard spells you have prepared for your Spellcasting feature with another level 1+ spell from the book.',
      },
      {
        id: 'wizard-spell-mastery',
        name: 'Spell Mastery',
        source: 'class',
        sourceLabel: 'Wizard',
        level: 18,
        reset: 'none',
        description:
          'You have achieved such mastery over certain spells that you can cast them at will. Choose a level 1 and a level 2 spell in your spellbook that have a casting time of an action. You always have those spells prepared, and you can cast them at their lowest level without expending a spell slot. Whenever you finish a Long Rest, you can study your spellbook and replace one of those spells with an eligible spell of the same level from the book.',
        grants: [
          {
            id: 'g-wizard-sm-1',
            kind: 'spell-choice',
            constraints: { minLevel: 1, maxLevel: 1, classes: ['Wizard'] },
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
          {
            id: 'g-wizard-sm-2',
            kind: 'spell-choice',
            constraints: { minLevel: 2, maxLevel: 2, classes: ['Wizard'] },
            alwaysPrepared: true,
            uses: { formula: 'at-will', reset: 'none' },
          },
        ],
      },
      {
        id: 'wizard-epic-boon',
        name: 'Epic Boon',
        source: 'class',
        sourceLabel: 'Wizard',
        level: 19,
        reset: 'none',
        description:
          'You gain an Epic Boon feat or another feat of your choice for which you qualify. *Boon of Spell Recall* is recommended.',
      },
      {
        id: 'wizard-signature-spells',
        name: 'Signature Spells',
        source: 'class',
        sourceLabel: 'Wizard',
        level: 20,
        reset: 'none',
        description:
          'Choose two level 3 spells in your spellbook as your signature spells. You always have these spells prepared, and you can cast each of them once at level 3 without expending a spell slot. When you do so, you can\'t cast them in this way again until you finish a Short or Long Rest.',
        grants: [
          {
            id: 'g-wizard-sig-1',
            kind: 'spell-choice',
            constraints: { minLevel: 3, maxLevel: 3, classes: ['Wizard'] },
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'short' },
          },
          {
            id: 'g-wizard-sig-2',
            kind: 'spell-choice',
            constraints: { minLevel: 3, maxLevel: 3, classes: ['Wizard'] },
            alwaysPrepared: true,
            uses: { formula: '1', reset: 'short' },
          },
        ],
      },
    ],
    subclasses: [
      {
        id: 'wizard-abjurer',
        name: 'Abjurer',
        builtin: true,
        features: [
          {
            id: 'wizard-abj-savant',
            name: 'Abjuration Savant',
            source: 'class',
            sourceLabel: 'Abjurer',
            level: 3,
            reset: 'none',
            description:
              'Choose two Wizard spells from the Abjuration school, each of which must be no higher than level 2, and add them to your spellbook for free. In addition, whenever you gain access to a new level of spell slots in this class, you can add one Wizard spell from the Abjuration school to your spellbook for free.',
            grants: [
              { id: 'g-abj-s1', kind: 'spell-choice', level: 3, constraints: { minLevel: 1, maxLevel: 2, classes: ['Wizard'], schools: ['Abjuration'] }, alwaysPrepared: true },
              { id: 'g-abj-s2', kind: 'spell-choice', level: 3, constraints: { minLevel: 1, maxLevel: 2, classes: ['Wizard'], schools: ['Abjuration'] }, alwaysPrepared: true },
              { id: 'g-abj-s5', kind: 'spell-choice', level: 5, constraints: { minLevel: 1, maxLevel: 3, classes: ['Wizard'], schools: ['Abjuration'] }, alwaysPrepared: true },
              { id: 'g-abj-s7', kind: 'spell-choice', level: 7, constraints: { minLevel: 1, maxLevel: 4, classes: ['Wizard'], schools: ['Abjuration'] }, alwaysPrepared: true },
              { id: 'g-abj-s9', kind: 'spell-choice', level: 9, constraints: { minLevel: 1, maxLevel: 5, classes: ['Wizard'], schools: ['Abjuration'] }, alwaysPrepared: true },
              { id: 'g-abj-s11', kind: 'spell-choice', level: 11, constraints: { minLevel: 1, maxLevel: 6, classes: ['Wizard'], schools: ['Abjuration'] }, alwaysPrepared: true },
              { id: 'g-abj-s13', kind: 'spell-choice', level: 13, constraints: { minLevel: 1, maxLevel: 7, classes: ['Wizard'], schools: ['Abjuration'] }, alwaysPrepared: true },
              { id: 'g-abj-s15', kind: 'spell-choice', level: 15, constraints: { minLevel: 1, maxLevel: 8, classes: ['Wizard'], schools: ['Abjuration'] }, alwaysPrepared: true },
              { id: 'g-abj-s17', kind: 'spell-choice', level: 17, constraints: { minLevel: 1, maxLevel: 9, classes: ['Wizard'], schools: ['Abjuration'] }, alwaysPrepared: true },
            ],
          },
          {
            id: 'wizard-abj-ward',
            name: 'Arcane Ward',
            source: 'class',
            sourceLabel: 'Abjurer',
            level: 3,
            usesFormula: '1',
            reset: 'long',
            description:
              'You can weave magic around yourself for protection. When you cast an Abjuration spell with a spell slot, you can simultaneously use a strand of the spell\'s magic to create a magical ward on yourself that lasts until you finish a Long Rest. The ward has a Hit Point maximum equal to twice your Wizard level plus your Intelligence modifier. Whenever you take damage, the ward takes the damage instead, and if you have any Resistances or Vulnerabilities, apply them before reducing the ward\'s Hit Points. Whenever you cast an Abjuration spell with a spell slot, the ward regains a number of Hit Points equal to twice the level of the spell slot. Alternatively, as a Bonus Action, you can expend a spell slot, and the ward regains a number of Hit Points equal to twice the level of the spell slot expended.',
          },
          {
            id: 'wizard-abj-projected-ward',
            name: 'Projected Ward',
            source: 'class',
            sourceLabel: 'Abjurer',
            level: 6,
            reset: 'none',
            description:
              'When a creature that you can see within 30 feet of yourself takes damage, you can take a Reaction to cause your Arcane Ward to absorb that damage. If this damage reduces the ward to 0 Hit Points, the warded creature takes any remaining damage.',
            grants: [
              {
                id: 'g-abj-projected-ward',
                kind: 'inline-action',
                action: {
                  name: 'Projected Ward (Absorb Ally Damage)',
                  actionTime: 'reaction',
                  range: '30 ft',
                  description:
                    'When a visible creature within 30 ft takes damage, cause your Arcane Ward to absorb that damage instead.',
                },
              },
            ],
          },
          {
            id: 'wizard-abj-spell-breaker',
            name: 'Spell Breaker',
            source: 'class',
            sourceLabel: 'Abjurer',
            level: 10,
            reset: 'none',
            description:
              'You always have the *Counterspell* and *Dispel Magic* spells prepared. In addition, you can cast *Dispel Magic* as a Bonus Action, and you can add your Proficiency Bonus to its ability check. When you cast either spell with a spell slot, that slot isn\'t expended if the spell fails to stop a spell.',
            grants: [
              { id: 'g-abj-cs', kind: 'spell', librarySpellId: 'counterspell', alwaysPrepared: true, level: 10 },
              { id: 'g-abj-dm', kind: 'spell', librarySpellId: 'dispel-magic', alwaysPrepared: true, level: 10 },
            ],
          },
          {
            id: 'wizard-abj-spell-resistance',
            name: 'Spell Resistance',
            source: 'class',
            sourceLabel: 'Abjurer',
            level: 14,
            reset: 'none',
            description:
              'You have Advantage on saving throws against spells, and you have Resistance to the damage of spells.',
          },
        ],
      },
      {
        id: 'wizard-diviner',
        name: 'Diviner',
        builtin: true,
        features: [
          {
            id: 'wizard-div-savant',
            name: 'Divination Savant',
            source: 'class',
            sourceLabel: 'Diviner',
            level: 3,
            reset: 'none',
            description:
              'Choose two Wizard spells from the Divination school, each of which must be no higher than level 2, and add them to your spellbook for free. In addition, whenever you gain access to a new level of spell slots in this class, you can add one Wizard spell from the Divination school to your spellbook for free.',
            grants: [
              { id: 'g-div-s1', kind: 'spell-choice', level: 3, constraints: { minLevel: 1, maxLevel: 2, classes: ['Wizard'], schools: ['Divination'] }, alwaysPrepared: true },
              { id: 'g-div-s2', kind: 'spell-choice', level: 3, constraints: { minLevel: 1, maxLevel: 2, classes: ['Wizard'], schools: ['Divination'] }, alwaysPrepared: true },
              { id: 'g-div-s5', kind: 'spell-choice', level: 5, constraints: { minLevel: 1, maxLevel: 3, classes: ['Wizard'], schools: ['Divination'] }, alwaysPrepared: true },
              { id: 'g-div-s7', kind: 'spell-choice', level: 7, constraints: { minLevel: 1, maxLevel: 4, classes: ['Wizard'], schools: ['Divination'] }, alwaysPrepared: true },
              { id: 'g-div-s9', kind: 'spell-choice', level: 9, constraints: { minLevel: 1, maxLevel: 5, classes: ['Wizard'], schools: ['Divination'] }, alwaysPrepared: true },
              { id: 'g-div-s11', kind: 'spell-choice', level: 11, constraints: { minLevel: 1, maxLevel: 6, classes: ['Wizard'], schools: ['Divination'] }, alwaysPrepared: true },
              { id: 'g-div-s13', kind: 'spell-choice', level: 13, constraints: { minLevel: 1, maxLevel: 7, classes: ['Wizard'], schools: ['Divination'] }, alwaysPrepared: true },
              { id: 'g-div-s15', kind: 'spell-choice', level: 15, constraints: { minLevel: 1, maxLevel: 8, classes: ['Wizard'], schools: ['Divination'] }, alwaysPrepared: true },
              { id: 'g-div-s17', kind: 'spell-choice', level: 17, constraints: { minLevel: 1, maxLevel: 9, classes: ['Wizard'], schools: ['Divination'] }, alwaysPrepared: true },
            ],
          },
          {
            id: 'wizard-div-portent',
            name: 'Portent',
            source: 'class',
            sourceLabel: 'Diviner',
            level: 3,
            usesFormula: 'PORTENT_DICE',
            reset: 'long',
            tiers: [
              { level: 3, value: '2 Portent dice' },
              { level: 14, value: '3 Portent dice' },
            ],
            description:
              'Glimpses of the future begin to press on your awareness. Whenever you finish a Long Rest, roll two d20s (three d20s at level 14) and record the numbers rolled. You can replace any D20 Test made by you or a creature that you can see with one of these foretelling rolls. You must choose to do so before the roll, and you can replace a roll in this way only once per turn. Each foretelling roll can be used only once, and you lose any unused rolls when you finish a Long Rest.',
          },
          {
            id: 'wizard-div-expert-divination',
            name: 'Expert Divination',
            source: 'class',
            sourceLabel: 'Diviner',
            level: 6,
            reset: 'none',
            description:
              'Casting Divination spells comes so easily to you that it expends only a fraction of your spellcasting efforts. When you cast a Divination spell using a level 2+ spell slot, you regain one expended spell slot. The slot you regain must be of a level lower than the spell you cast and can\'t be higher than level 5.',
          },
          {
            id: 'wizard-div-third-eye',
            name: 'The Third Eye',
            source: 'class',
            sourceLabel: 'Diviner',
            level: 10,
            usesFormula: '1',
            reset: 'short',
            description:
              'You can increase your powers of perception. As a Bonus Action, choose one of the following benefits, which lasts until you start a Short or Long Rest:\n• *Darkvision:* You gain Darkvision with a range of 120 feet.\n• *Greater Comprehension:* You can read any language.\n• *See Invisibility:* You can cast *See Invisibility* without expending a spell slot.\nOnce you use this feature, you can\'t use it again until you finish a Short or Long Rest.',
            grants: [
              {
                id: 'g-div-third-eye',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'short' },
                action: {
                  name: 'The Third Eye',
                  actionTime: 'bonus',
                  range: 'Self',
                  description:
                    'Gain Darkvision 120 ft, read any language, or cast See Invisibility without a slot until your next Short or Long Rest (1/SR).',
                },
              },
            ],
          },
          {
            id: 'wizard-div-greater-portent',
            name: 'Greater Portent',
            source: 'class',
            sourceLabel: 'Diviner',
            level: 14,
            reset: 'none',
            description:
              'The visions in your dreams intensify and paint a more accurate picture in your mind of what is to come. You roll three d20s for your Portent feature rather than two.',
          },
        ],
      },
      {
        id: 'wizard-evoker',
        name: 'Evoker',
        builtin: true,
        features: [
          {
            id: 'wizard-evo-savant',
            name: 'Evocation Savant',
            source: 'class',
            sourceLabel: 'Evoker',
            level: 3,
            reset: 'none',
            description:
              'Choose two Wizard spells from the Evocation school, each of which must be no higher than level 2, and add them to your spellbook for free. In addition, whenever you gain access to a new level of spell slots in this class, you can add one Wizard spell from the Evocation school to your spellbook for free.',
            grants: [
              { id: 'g-evo-s1', kind: 'spell-choice', level: 3, constraints: { minLevel: 1, maxLevel: 2, classes: ['Wizard'], schools: ['Evocation'] }, alwaysPrepared: true },
              { id: 'g-evo-s2', kind: 'spell-choice', level: 3, constraints: { minLevel: 1, maxLevel: 2, classes: ['Wizard'], schools: ['Evocation'] }, alwaysPrepared: true },
              { id: 'g-evo-s5', kind: 'spell-choice', level: 5, constraints: { minLevel: 1, maxLevel: 3, classes: ['Wizard'], schools: ['Evocation'] }, alwaysPrepared: true },
              { id: 'g-evo-s7', kind: 'spell-choice', level: 7, constraints: { minLevel: 1, maxLevel: 4, classes: ['Wizard'], schools: ['Evocation'] }, alwaysPrepared: true },
              { id: 'g-evo-s9', kind: 'spell-choice', level: 9, constraints: { minLevel: 1, maxLevel: 5, classes: ['Wizard'], schools: ['Evocation'] }, alwaysPrepared: true },
              { id: 'g-evo-s11', kind: 'spell-choice', level: 11, constraints: { minLevel: 1, maxLevel: 6, classes: ['Wizard'], schools: ['Evocation'] }, alwaysPrepared: true },
              { id: 'g-evo-s13', kind: 'spell-choice', level: 13, constraints: { minLevel: 1, maxLevel: 7, classes: ['Wizard'], schools: ['Evocation'] }, alwaysPrepared: true },
              { id: 'g-evo-s15', kind: 'spell-choice', level: 15, constraints: { minLevel: 1, maxLevel: 8, classes: ['Wizard'], schools: ['Evocation'] }, alwaysPrepared: true },
              { id: 'g-evo-s17', kind: 'spell-choice', level: 17, constraints: { minLevel: 1, maxLevel: 9, classes: ['Wizard'], schools: ['Evocation'] }, alwaysPrepared: true },
            ],
          },
          {
            id: 'wizard-evo-potent-cantrip',
            name: 'Potent Cantrip',
            source: 'class',
            sourceLabel: 'Evoker',
            level: 3,
            reset: 'none',
            description:
              'Your damaging cantrips affect even creatures that avoid the brunt of the effect. When you cast a cantrip at a creature and you miss with the attack roll or the target succeeds on a saving throw against the cantrip, the target takes half the cantrip\'s damage (if any) but suffers no additional effect from the cantrip.',
          },
          {
            id: 'wizard-evo-sculpt-spells',
            name: 'Sculpt Spells',
            source: 'class',
            sourceLabel: 'Evoker',
            level: 6,
            reset: 'none',
            description:
              'You can create pockets of relative safety within the effects of your evocations. When you cast an Evocation spell that affects other creatures that you can see, you can choose a number of them equal to 1 plus the spell\'s level. The chosen creatures automatically succeed on their saving throws against the spell, and they take no damage if they would normally take half damage on a successful save.',
          },
          {
            id: 'wizard-evo-empowered',
            name: 'Empowered Evocation',
            source: 'class',
            sourceLabel: 'Evoker',
            level: 10,
            reset: 'none',
            description:
              'Whenever you cast a Wizard spell from the Evocation school, you can add your Intelligence modifier to one damage roll of that spell.',
          },
          {
            id: 'wizard-evo-overchannel',
            name: 'Overchannel',
            source: 'class',
            sourceLabel: 'Evoker',
            level: 14,
            usesFormula: '1',
            reset: 'long',
            description:
              'You can increase the power of your simpler spells. When you cast a Wizard spell with a spell slot of levels 1–5 that deals damage, you can deal maximum damage with that spell on the turn you cast it. The first time you do so, you suffer no adverse effect. If you use this feature again before you finish a Long Rest, you take 2d12 Necrotic damage for each level of the spell slot immediately after you cast it (ignoring Resistance and Immunity), increasing by 1d12 per level for each subsequent use before a Long Rest.',
          },
        ],
      },
      {
        id: 'wizard-illusionist',
        name: 'Illusionist',
        builtin: true,
        features: [
          {
            id: 'wizard-ill-savant',
            name: 'Illusion Savant',
            source: 'class',
            sourceLabel: 'Illusionist',
            level: 3,
            reset: 'none',
            description:
              'Choose two Wizard spells from the Illusion school, each of which must be no higher than level 2, and add them to your spellbook for free. In addition, whenever you gain access to a new level of spell slots in this class, you can add one Wizard spell from the Illusion school to your spellbook for free.',
            grants: [
              { id: 'g-ill-s1', kind: 'spell-choice', level: 3, constraints: { minLevel: 1, maxLevel: 2, classes: ['Wizard'], schools: ['Illusion'] }, alwaysPrepared: true },
              { id: 'g-ill-s2', kind: 'spell-choice', level: 3, constraints: { minLevel: 1, maxLevel: 2, classes: ['Wizard'], schools: ['Illusion'] }, alwaysPrepared: true },
              { id: 'g-ill-s5', kind: 'spell-choice', level: 5, constraints: { minLevel: 1, maxLevel: 3, classes: ['Wizard'], schools: ['Illusion'] }, alwaysPrepared: true },
              { id: 'g-ill-s7', kind: 'spell-choice', level: 7, constraints: { minLevel: 1, maxLevel: 4, classes: ['Wizard'], schools: ['Illusion'] }, alwaysPrepared: true },
              { id: 'g-ill-s9', kind: 'spell-choice', level: 9, constraints: { minLevel: 1, maxLevel: 5, classes: ['Wizard'], schools: ['Illusion'] }, alwaysPrepared: true },
              { id: 'g-ill-s11', kind: 'spell-choice', level: 11, constraints: { minLevel: 1, maxLevel: 6, classes: ['Wizard'], schools: ['Illusion'] }, alwaysPrepared: true },
              { id: 'g-ill-s13', kind: 'spell-choice', level: 13, constraints: { minLevel: 1, maxLevel: 7, classes: ['Wizard'], schools: ['Illusion'] }, alwaysPrepared: true },
              { id: 'g-ill-s15', kind: 'spell-choice', level: 15, constraints: { minLevel: 1, maxLevel: 8, classes: ['Wizard'], schools: ['Illusion'] }, alwaysPrepared: true },
              { id: 'g-ill-s17', kind: 'spell-choice', level: 17, constraints: { minLevel: 1, maxLevel: 9, classes: ['Wizard'], schools: ['Illusion'] }, alwaysPrepared: true },
            ],
          },
          {
            id: 'wizard-ill-improved-illusions',
            name: 'Improved Illusions',
            source: 'class',
            sourceLabel: 'Illusionist',
            level: 3,
            reset: 'none',
            description:
              'You can cast Illusion spells without providing Verbal components, and if an Illusion spell you cast has a range of 10+ feet, the range increases by 60 feet. You also know the *Minor Illusion* cantrip (if you already know it, you learn a different Wizard cantrip), and you can cast *Minor Illusion* as a Bonus Action and create both a sound and an image with a single casting.',
            grants: [
              { id: 'g-ill-mi', kind: 'spell', librarySpellId: 'minor-illusion', alwaysPrepared: true },
            ],
          },
          {
            id: 'wizard-ill-phantasmal-creatures',
            name: 'Phantasmal Creatures',
            source: 'class',
            sourceLabel: 'Illusionist',
            level: 6,
            reset: 'none',
            description:
              'You always have the *Summon Beast* and *Summon Fey* spells prepared. Whenever you cast either spell, you can change its school to Illusion, which causes the summoned creature to appear spectral. You can cast the Illusion version of each spell once without expending a spell slot, and you regain the ability to cast it in this way when you finish a Long Rest; when cast without a spell slot, it has half its normal Hit Points.',
            grants: [
              { id: 'g-ill-sb', kind: 'spell', librarySpellId: 'summon-beast', alwaysPrepared: true, level: 6, uses: { formula: '1', reset: 'long' } },
              { id: 'g-ill-sf', kind: 'spell', librarySpellId: 'summon-fey', alwaysPrepared: true, level: 6, uses: { formula: '1', reset: 'long' } },
            ],
          },
          {
            id: 'wizard-ill-illusory-self',
            name: 'Illusory Self',
            source: 'class',
            sourceLabel: 'Illusionist',
            level: 10,
            usesFormula: '1',
            reset: 'short',
            description:
              'When a creature hits you with an attack roll, you can take a Reaction to interpose an illusory duplicate of yourself between the attacker and yourself. The attack automatically misses you, then the illusion dissipates. Once you use this feature, you can\'t use it again until you finish a Short or Long Rest unless you expend a level 2+ spell slot (no action required) to restore your use of it.',
            grants: [
              {
                id: 'g-ill-illusory-self',
                kind: 'inline-action',
                uses: { formula: '1', reset: 'short' },
                action: {
                  name: 'Illusory Self (Auto-Miss Attack)',
                  actionTime: 'reaction',
                  range: 'Self',
                  description:
                    'When a creature hits you with an attack roll, cause the attack to automatically miss (1/Short or Long Rest, or spend a L2+ slot).',
                },
              },
            ],
          },
          {
            id: 'wizard-ill-illusory-reality',
            name: 'Illusory Reality',
            source: 'class',
            sourceLabel: 'Illusionist',
            level: 14,
            reset: 'none',
            description:
              'You have learned the secret of weaving shadow magic into your illusions to give them a semi-reality. When you cast an Illusion spell with a spell slot, you can choose one inanimate, nonmagical object that is part of the illusion and make that object real. You can do this on your turn as a Bonus Action while the spell is ongoing. The object remains real for 1 minute, and it can\'t deal damage or directly harm anyone.',
            grants: [
              {
                id: 'g-ill-illusory-reality',
                kind: 'inline-action',
                action: {
                  name: 'Illusory Reality (Make Illusion Object Real)',
                  actionTime: 'bonus',
                  range: 'Ongoing Illusion',
                  description:
                    'Make one inanimate, nonmagical object from an ongoing slotted Illusion spell real for 1 minute (cannot deal damage or directly harm).',
                },
              },
            ],
          },
        ],
      },
    ],
  },
];
