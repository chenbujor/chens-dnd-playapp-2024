// D&D 2024 (5.2) Core Domain Types

export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
export const ABILITY_KEYS: AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const ABILITY_NAMES: Record<AbilityKey, string> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
};

export type CasterType = 'full' | 'half' | 'third' | 'pact' | 'none';
export type ResetType = 'short' | 'long' | 'none' | 'dawn';
export type SourceType = 'class' | 'species' | 'feat' | 'item' | 'custom' | 'background';
export type SpellSchool =
  | 'Abjuration'
  | 'Conjuration'
  | 'Divination'
  | 'Enchantment'
  | 'Evocation'
  | 'Illusion'
  | 'Necromancy'
  | 'Transmutation';

export const SPELL_SCHOOLS: SpellSchool[] = [
  'Abjuration',
  'Conjuration',
  'Divination',
  'Enchantment',
  'Evocation',
  'Illusion',
  'Necromancy',
  'Transmutation',
];

export interface ClassResourceDef {
  id: string;
  name: string;
  /** Minimum class level required to unlock this resource (default 1) */
  minLevel?: number;
  /** 'formula' evaluates `formula` (e.g. 'LEVEL', 'PB + CHA', 'LEVEL * 2'); 'table' looks up `levelTiers` */
  scalingMode: 'formula' | 'table';
  formula?: string;
  /** Set points at specific level thresholds (e.g. [{ level: 1, value: 2 }, { level: 3, value: 3 }, ...]) */
  levelTiers?: { level: number; value: number }[];
  reset: ResetType;
  /** Optional custom reset cadence label when reset is 'none' (e.g. '1 week', '10 minutes', '3 days') */
  resetLabel?: string;
  /** Optional partial recharge on Short Rest (e.g. '1' for "regain 1 on Short Rest, all on Long Rest") */
  rechargeFormula?: string;
  /** Optional badge label (e.g. 'd8', 'HP Pool', 'Mana') */
  dieLabel?: string;
  description?: string;
}

export interface ResourceCost {
  /** Matches a ClassResourceDef.id OR a feature-backed Special Resource id (e.g. 'monk-focus', 'barb-rage', or feature.id) */
  resourceId: string;
  /** Cached display name (e.g. 'Aether Points', 'Focus Points') */
  resourceName?: string;
  /** Amount consumed per use (default 1) */
  amount: number;
}

export interface ClassDef {
  id: string;
  name: string;
  hitDie: number; // 6, 8, 10, 12
  hitDieByLevel?: { level: number; hitDie: number }[];
  caster: CasterType;
  primaryAbility: AbilityKey[];
  saves: AbilityKey[];
}

export interface Abilities {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export interface ScalingTier {
  level: number; // class/character level threshold
  value: string; // e.g. "2d6", or numeric
}

export interface FeatureOption {
  id: string;
  name: string;
  description: string;
  level?: number; // minimum character level required for this option (e.g. L5+ Eldritch Invocations)
  grants?: Grant[]; // automatic grants active when this option is selected
  skillProficiencies?: string[]; // optional skill proficiencies granted when selected
  skillExpertises?: string[]; // optional skill expertises granted when selected
  /** Grants Proficiency in these skills, or upgrades to Expertise if already Proficient (e.g. Keen Mind, Observant) */
  skillProfOrExpertise?: string[];
  /** Optional tool proficiencies granted when selected (e.g. Crafter, Musician, Skilled) */
  toolProficiencies?: string[];
  /** Optional armor proficiencies granted when selected (e.g. Cleric Protector, Druid Warden) */
  armorProficiencies?: string[];
  /** Optional weapon proficiencies granted when selected (e.g. Cleric Protector, Druid Warden) */
  weaponProficiencies?: string[];
  /** Optional saving throw proficiencies granted when selected (e.g. Gloom Stalker Iron Mind) */
  savingThrowProficiencies?: AbilityKey[];
  /** Optional damage resistances granted when selected (e.g. Boon of Energy Resistance) */
  resistances?: string[];
  /** Optional damage resistances ignored when selected (e.g. Elemental Adept) */
  ignoreResistances?: string[];
  /** Optional weapon mastery unlocked when selected (e.g. Weapon Master) */
  weaponMasteryId?: string;
  /** Optional spell link configuration for options that modify a specific spell (e.g. Agonizing Blast, Eldritch Spear, Repelling Blast) */
  spellLink?: {
    prompt?: string; // e.g. "Link to Warlock Cantrip"
    cantripOnly?: boolean; // default true for cantrip-modifying invocations
    effectSummary: string; // e.g. "+CHA to damage rolls", "+30 × Warlock Level ft range", "Push Large or smaller target 10 ft on hit"
    rangeBonusPerLevel?: number; // e.g. 30 for Eldritch Spear (+30 * level ft)
    damageBonusAbility?: AbilityKey; // e.g. 'cha' for Agonizing Blast
  };
}

export interface CharacterFeature {
  id: string;
  name: string;
  source: SourceType;
  sourceLabel?: string; // e.g. "Fighter", "Elf", "Magic Initiate"
  description: string;
  // Optional usage formula. Variables: PB, LEVEL, STR, DEX, CON, INT, WIS, CHA
  usesFormula?: string;
  reset?: ResetType;
  /** Optional custom reset label (e.g. '1 week', '10 minutes', '3 days') */
  resetLabel?: string;
  used?: number;
  // Amount restored when the matching rest event fires ("all", "1", "1d4", "PB")
  rechargeFormula?: string;
  tiers?: ScalingTier[];
  alwaysPrepared?: boolean;
  level?: number; // gain level (for class/subclass/species features)
  grants?: Grant[]; // automatic effects (actions/spells/bonuses) when this feature is on the character
  /** Selectable sub-options within this feature (e.g. Circle of the Land terrain, Wild Heart aspect, Hunter's Prey, Battle Master Maneuvers, etc.) */
  options?: FeatureOption[];
  /** Prompt label for the sub-option selector (e.g. "Choose Land Type", "Choose Animal Aspect") */
  optionPrompt?: string;
  /** Number of sub-options to choose (default 1) */
  optionChoicesCount?: number;
  /** Level-scaled number of sub-options to choose (e.g. Maneuvers, Metamagic, Invocations) */
  optionChoicesByLevel?: { level: number; count: number }[];
  /** Currently selected sub-option IDs on this character */
  chosenOptionIds?: string[];
  /** Map of optionId -> linked spell name/id on this character (e.g. `{ 'inv-eldritch-spear': 'Eldritch Blast' }`) */
  optionSpellLinks?: Record<string, string>;
  /** Automatic proficiencies granted when this feat/feature is added to the character */
  proficiencyGrants?: {
    armor?: string[];
    weapons?: string[];
    tools?: string[];
    savingThrows?: AbilityKey[];
    allSkills?: boolean;
  };
  /** Optional unique/special resource cost consumed when using this feature */
  resourceCost?: ResourceCost;
  /** True when this feature was auto-synced from the Codex Library based on class/species/background & level. */
  auto?: boolean;
  /** Stable origin key for auto features, e.g. `class:<classId>:<libraryFeatureId>`. */
  sourceRef?: string;
  /** True when the player manually edited this feature on their sheet ("Keep Local"), preventing auto-sync from overwriting their custom text/grants. */
  localOverride?: boolean;
  /** Source Pack tag (e.g. '2024 SRD', '2014 5e', 'Homebrew', 'House Rules') */
  sourcePack?: string;
}

export interface SpellLinkedSource {
  kind: 'feature' | 'item' | 'class';
  id: string; // feature.id, item.id, or classId
  name: string; // display name of the source when linked
  grantId?: string; // grant.id if materialized from a specific grant
  librarySpellId?: string; // library spell id if materialized from a grant
}

export interface SpellEntry {
  id: string;
  name: string;
  level: number; // 0 = cantrip
  school: SpellSchool;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration?: boolean;
  ritual?: boolean;
  description: string;
  higherLevels?: string;
  cantripScaling?: { 5: string; 11: string; 17: string };
  source?: SourceType;
  sourceLabel?: string;
  alwaysPrepared?: boolean;
  prepared?: boolean;
  spellLists?: string[]; // class names this spell appears on
  linkedSource?: SpellLinkedSource;
  /** Optional direct free-use pool on this spell (e.g. 1/Long Rest, PB/Long Rest, or At-Will without expending a spell slot) */
  freeUses?: GrantUses;
  /** Optional unique/special resource cost consumed when casting this spell */
  resourceCost?: ResourceCost;
  /** Source Pack tag (e.g. '2024 SRD', '2014 5e', 'Homebrew', 'House Rules') */
  sourcePack?: string;
}

export interface WeaponMastery {
  id: string;
  name: string;
  description: string;
}

export type WeaponAmmoMode = 'quiver' | 'loading' | 'magazine';
export type ReloadCost = 'free' | 'attack' | 'bonus' | 'action';

export interface WeaponAmmo {
  mode: WeaponAmmoMode;
  /** Display label for ammo (e.g. "Arrows", "Crossbow Bolts", "Bullets", "Energy Cells") */
  ammoType: string;
  /** Optional link to an InventoryItem on the character whose `qty` acts as the reserve pool */
  ammoItemId?: string;
  /** Built-in reserve count when not linked to a separate inventory item */
  reserve: number;
  /** Magazine / chamber capacity (1 for 'loading', N for 'magazine') */
  capacity?: number;
  /** Currently loaded rounds in chamber/magazine */
  loaded?: number;
  /** Action economy cost to reload (for 'loading' & 'magazine') */
  reloadCost?: ReloadCost;
  /** Shots fired since last post-combat recovery (for 2024 "Recover half" rule) */
  spentSinceRecover?: number;
  /** Whether expended ammo can be recovered after combat (true for arrows/bolts, false for bullets) */
  recoverable?: boolean;
}

export type WeaponAoeShape = 'cone' | 'cube' | 'cylinder' | 'emanation' | 'line' | 'sphere';

export const WEAPON_AOE_SHAPES: { value: WeaponAoeShape; label: string }[] = [
  { value: 'cone', label: 'Cone' },
  { value: 'line', label: 'Line' },
  { value: 'sphere', label: 'Sphere' },
  { value: 'cube', label: 'Cube' },
  { value: 'cylinder', label: 'Cylinder' },
  { value: 'emanation', label: 'Emanation' },
];

export interface WeaponAoe {
  shape: WeaponAoeShape;
  /** Length, radius, or side size in feet (e.g. 15 for a 15-foot Cone) */
  size: number;
  /** Optional width in feet (e.g. 5 for a 30×5 ft Line) */
  width?: number;
}

export interface WeaponStats {
  ability: AbilityKey; // attack ability (str or dex)
  damageDice: string; // "1d8"
  damageType: string;
  proficient?: boolean;
  /** When false, the weapon's ability modifier is NOT added to damage (defaults to true). */
  addAbilityToDamage?: boolean;
  masteryId?: string; // ref to WeaponMastery
  bonus?: number; // magic +1 etc.
  /** Normal weapon range in feet (e.g. 80 for Shortbow, 20 for thrown Dagger) */
  rangeNormal?: number;
  /** Long weapon range in feet (attacks beyond normal up to long have Disadvantage; e.g. 320 for Shortbow) */
  rangeLong?: number;
  /** How this weapon delivers its damage: standard Attack Roll (default) or Saving Throw */
  attackMode?: 'attack' | 'save';
  /** Target's saving throw ability when attackMode === 'save' (e.g. 'dex', 'con') */
  saveAbility?: AbilityKey;
  /** Optional fixed Save DC override (when blank/unset, auto-calculates 8 + PB (if proficient) + ability mod + bonus) */
  saveDc?: number;
  /** When attackMode === 'save', whether targets take half damage on a successful save */
  saveHalfOnSuccess?: boolean;
  /** Optional Area of Effect (Cone, Line, Sphere, Cube, Cylinder, Emanation) */
  aoe?: WeaponAoe;
  /** Optional unique/special resource cost consumed when using this weapon attack */
  resourceCost?: ResourceCost;
  /** Optional ammunition & reload tracker (quiver, single-shot loading, or magazine-fed) */
  ammo?: WeaponAmmo;
}

export interface InventoryItem {
  id: string;
  name: string;
  qty: number;
  weight?: number;
  description?: string; // full description (supports glossary keywords)
  notes?: string;
  attunable?: boolean;
  attuned?: boolean;
  equipped?: boolean;
  weapon?: WeaponStats; // when set, this item is also a weapon
  grants?: Grant[]; // automatic effects when equipped (and attuned if attunable)
  usesFormula?: string;
  reset?: ResetType;
  /** Optional custom reset label (e.g. '1 week', '10 minutes', '3 days') */
  resetLabel?: string;
  used?: number;
  rechargeFormula?: string;
  /** True when this item was added from the character's Background starting equipment (Option A). */
  fromBackground?: boolean;
  /** Source Pack tag (e.g. '2024 SRD', '2014 5e', 'Homebrew', 'House Rules') */
  sourcePack?: string;
}

// =====================================================================
// Grants — features and items can grant actions, spells, or bonuses
// =====================================================================

export type ScalarBonusKey =
  | 'hpMax'
  | 'ac'
  | 'initiative'
  | 'speed'
  | 'passivePerception'
  | 'spellSaveDc'
  | 'spellAttack'
  | 'maxConcentrations'
  | 'attunementSlots';

export type BonusTarget =
  | { type: 'ability'; key: AbilityKey }
  | { type: 'save'; key: AbilityKey }
  | { type: 'skill'; skillId: string }
  | { type: 'scalar'; key: ScalarBonusKey }
  | { type: 'custom-stat'; statName: string };

export type CustomTrackerKind = 'stat' | 'dice';
export type CustomDiceUpgradeMode = 'set' | 'add-count' | 'step-size';

export interface CustomTrackerDef {
  id: string;
  name: string; // e.g. "Divination Rating", "Manipulation Dice"
  kind: CustomTrackerKind;
  description?: string;
  minLevel?: number;
  /** For kind === 'stat': formula supporting LEVEL, HALF_LEVEL, HALF_LEVEL_UP, PB, STR..CHA, STR_SCORE..CHA_SCORE, SKILL:<id> */
  formula?: string;
  displayStyle?: 'mod' | 'plain' | 'dc';
  /** For kind === 'dice': base dice string (e.g. "1d6", "1d4") */
  baseDice?: string;
  /** Optional level-scaled dice tiers (e.g. [{ level: 1, dice: "1d6" }, { level: 5, dice: "1d8" }]) */
  diceByLevel?: { level: number; dice: string }[];
}

export interface GrantUses {
  formula?: string; // max charges; number or formula (PB, LEVEL, STR…)
  reset?: ResetType;
  /** Optional custom reset label (e.g. '1 week', '10 minutes', '3 days') */
  resetLabel?: string;
  rechargeFormula?: string; // amount restored on reset; blank/"all" = full
  used?: number; // current consumed charges
}

export interface SpellChoiceConstraints {
  classes?: string[]; // restrict to spells whose `spellLists` include one of these class names
  schools?: SpellSchool[]; // restrict to specific schools
  minLevel?: number; // 0..9
  maxLevel?: number; // 0..9
  ritualOnly?: boolean; // only spells with the ritual tag
}

export type ActionTime = 'action' | 'bonus' | 'reaction' | 'free' | 'special';

export interface LibraryAction {
  id: string;
  name: string;
  description?: string;
  actionTime?: ActionTime;
  /** Optional irregular/ritual cast time label (e.g. '1 minute', '10 minutes', '1 hour', 'Ritual') */
  castTimeLabel?: string;
  range?: string;
  ability?: AbilityKey;
  skill?: string;
  proficient?: boolean;
  damageDice?: string;
  damageType?: string;
  saveAbility?: AbilityKey;
  saveAbility2?: AbilityKey;
  notes?: string;
  /** Optional unique/special resource cost consumed when using this action */
  resourceCost?: ResourceCost;
}

export type CharacterAction = LibraryAction;

export type Grant =
  | { id: string; kind: 'inline-action'; action: Omit<LibraryAction, 'id'>; uses?: GrantUses; level?: number; maxLevel?: number }
  | { id: string; kind: 'spell'; librarySpellId: string; alwaysPrepared?: boolean; uses?: GrantUses; level?: number; maxLevel?: number }
  | {
      id: string;
      kind: 'spell-choice';
      constraints: SpellChoiceConstraints;
      chosenSpellId?: string;
      alwaysPrepared?: boolean;
      uses?: GrantUses;
      level?: number;
      maxLevel?: number;
    }
  | { id: string; kind: 'bonus'; target: BonusTarget; value: number; uses?: GrantUses; level?: number; maxLevel?: number }
  | {
      id: string;
      kind: 'ability-choice';
      options?: AbilityKey[]; // abilities specified by the feat/feature (e.g. ['int', 'wis', 'cha']); player can still pick any stat
      chosenAbility?: AbilityKey;
      value: number; // default +1
      alsoGrantSaveProficiency?: boolean; // e.g. Resilient feat
      uses?: GrantUses;
      level?: number;
      maxLevel?: number;
    }
  | {
      id: string;
      kind: 'ability-floor';
      ability: AbilityKey;
      /** Sets the ability score to at least `minValue` if not already higher (e.g. Gauntlets of Ogre Power 19, Sequence enhancements 16/18) */
      minValue: number;
      uses?: GrantUses;
      level?: number;
      maxLevel?: number;
    }
  | {
      id: string;
      kind: 'skill-proficiency';
      tier: 'prof' | 'expert' | 'prof-or-expert';
      /** Fixed skill id (e.g. 'perception'), or undefined when player chooses from `options` (or any skill if empty) */
      skillId?: string;
      /** Optional allowed skill ids when `skillId` is undefined (player choice) */
      options?: string[];
      /** Player's chosen skill id when `skillId` is undefined */
      chosenSkillId?: string;
      uses?: GrantUses;
      level?: number;
      maxLevel?: number;
    }
  | {
      id: string;
      kind: 'custom-dice-upgrade';
      /** Matches CustomTrackerDef.name (case-insensitive) */
      diceName: string;
      /** 'set' replaces dice (e.g. "1d8"), 'add-count' adds +N dice (1d4 → 2d4), 'step-size' steps die size up (d6 → d8) */
      mode: CustomDiceUpgradeMode;
      dice?: string;
      amount?: number;
      uses?: GrantUses;
      level?: number;
      maxLevel?: number;
    };

export interface NotePersonEntry {
  id: string;
  name: string;
  role?: string;
  location?: string;
  attitude?: 'ally' | 'neutral' | 'enemy' | 'unknown';
  notes?: string;
  imageId?: string;
}

export interface NoteOrgItemEntry {
  id: string;
  name: string;
  kind: 'organization' | 'place' | 'item' | 'quest' | 'other';
  details?: string;
  imageId?: string;
}

export interface NoteImageEntry {
  id: string;
  title?: string;
  description?: string;
  dataUrl: string;
  createdAt: number;
}

export type InvestigationEdgeColor = 'oxblood' | 'royal' | 'forest' | 'gold' | 'ink';

export interface InvestigationBoardNode {
  id: string;
  /** Synced source type, or 'custom' for board-only event/clue/group cards */
  kind: 'person' | 'org' | 'image' | 'custom';
  /** ID of the synced NotePersonEntry, NoteOrgItemEntry, or NoteImageEntry (omitted for 'custom') */
  refId?: string;
  /** For 'custom' board-only cards */
  title?: string;
  subtitle?: string;
  notes?: string;
  imageId?: string;
  /** World coordinates on the unbounded canvas */
  x: number;
  y: number;
  /** Whether this card acts as a stackable group/faction header holding member cards */
  isGroup?: boolean;
  /** Ordered list of member node IDs stacked under this group */
  memberIds?: string[];
  /** Collapse stacked members visually on the board */
  collapsed?: boolean;
  /** Temporarily hide this card/group (and its stacked members & strings) to reduce clutter */
  hidden?: boolean;
  /** Old / resolved card, group, or deck (hidden by default unless "Show Old" is enabled) */
  old?: boolean;
  /** Whether this node is a Card Deck bundling multiple cards into a single card's footprint */
  isDeck?: boolean;
  /** Ordered list of node IDs bundled inside this deck */
  deckCardIds?: string[];
  /** Index of the currently shown card in the deck (mouse wheel cycles through) */
  deckActiveIndex?: number;
  /** Saved relative (dx, dy) offsets from deck (x, y) so undecking restores the original pattern at the deck's new spot */
  deckOffsets?: Record<string, { dx: number; dy: number }>;
  /** Internal flag: true when a Deck was temporarily converted to a Group while nested inside an outer Deck */
  wasDeckBeforeNesting?: boolean;
  /** Compact corkboard pushpin / waypoint (no full card body, just pin + optional short label) */
  isPin?: boolean;
  /** Optional accent color */
  color?: InvestigationEdgeColor;
}

export interface InvestigationEdgeAttachment {
  kind: 'person' | 'org' | 'image' | 'node';
  refId: string;
}

export interface InvestigationBoardEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  label?: string;
  /** Position of the label along the connection line (0.1 to 0.9, default 0.5 midpoint) */
  labelPos?: number;
  color?: InvestigationEdgeColor;
  style?: 'solid' | 'dashed';
  arrow?: 'none' | 'to' | 'both';
  /** Old / resolved connections hidden by default unless "Show Old Connections" is enabled */
  old?: boolean;
  /** Temporarily hide this connection (shown when "Show Hidden" is enabled) */
  hidden?: boolean;
  /** Articles/items/people attached directly to this connection (e.g. an item sold between two people) */
  attachedRefs?: InvestigationEdgeAttachment[];
}

export interface InvestigationBoardZone {
  id: string;
  title: string;
  subtitle?: string;
  notes?: string;
  /** Optional link to a synced Place/Org entry in notesData.orgsAndStuff */
  refOrgId?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: InvestigationEdgeColor;
  hidden?: boolean;
  old?: boolean;
}

export interface InvestigationBoard {
  id: string;
  name: string;
  /** Optional background map image ID from notesData.images (blank parchment by default) */
  backgroundImageId?: string;
  backgroundOpacity?: number;
  backgroundScale?: number;
  nodes: InvestigationBoardNode[];
  edges: InvestigationBoardEdge[];
  /** Spatial backdrop zones/regions (e.g. Cities, Districts, Taverns) placed beneath cards & groups */
  zones?: InvestigationBoardZone[];
  viewport?: { x: number; y: number; zoom: number };
}

export interface CharacterNotesData {
  people?: NotePersonEntry[];
  orgsAndStuff?: NoteOrgItemEntry[];
  images?: NoteImageEntry[];
  sketchDataUrl?: string;
  sketchBackgroundImageId?: string;
  boards?: InvestigationBoard[];
  activeBoardId?: string;
  viewMode?: 'panels' | 'board';
  layout?: {
    order?: string[];
    hidden?: string[];
    collapsed?: string[];
    widths?: Record<string, 'full' | 'half'>;
  };
}

export interface RoundTimer {
  id: string;
  name: string;
  remaining: number;
}

export interface Character {
  id: string;
  name: string;
  classId: string;
  subclassId?: string;
  level: number;
  species: string;
  background: string;
  alignment?: string;

  abilities: Abilities;
  proficientSaves: AbilityKey[];
  skills: Record<string, 'none' | 'prof' | 'expert'>;

  // HP & combat
  hpCurrent: number;
  hpTemp: number;
  hpMaxOverride?: number;
  hitDieOverride?: 6 | 8 | 10 | 12;
  hitDiceUsed: number;
  ac?: number;
  speed: number;
  inspiration: boolean;
  exhaustion: number; // 0-6 (2024: -2 per level to d20)
  concentration: { active: boolean; spellName?: string };
  deathSaves: { successes: number; failures: number };

  // Spell slots & custom class resource tracking
  spellSlotsUsed: Record<number, number>;
  pactSlotsUsed?: number;
  spellSlotsMaxOverride?: Record<number, number>;
  pactSlotsOverride?: { count: number; level: number };
  /** Tracks expended amount for each ClassResourceDef.id defined on the character's class */
  classResourcesUsed?: Record<string, number>;

  // Sheet entries
  features: CharacterFeature[];
  spells: SpellEntry[];
  inventory: InventoryItem[];
  actions?: CharacterAction[];
  /** Character-local overrides for Basic Actions when edited with "Keep Local" */
  basicActionOverrides?: Record<
    string,
    { name?: string; meta?: string; description?: string }
  >;

  // Currency & Background starting choices
  currency?: {
    cp?: number;
    sp?: number;
    ep?: number;
    gp?: number;
    pp?: number;
  };
  backgroundEquipmentChoice?: 'A' | 'B';
  backgroundToolChoice?: string;

  // Proficiencies
  proficiencies?: {
    armor?: string[];
    weapons?: string[];
    tools?: string[];
    languages?: string[];
  };

  // Custom Defenses, Resistances & Senses
  defenses?: {
    resistances?: string[];
    immunities?: string[];
    vulnerabilities?: string[];
    senses?: string[];
  };

  // Flat numeric bonuses applied to derived stats
  bonuses?: {
    abilities?: Partial<Record<AbilityKey, number>>;
    skills?: Record<string, number>;
    saves?: Partial<Record<AbilityKey, number>>;
    hpMax?: number;
    spellSaveDc?: number;
    spellAttack?: number;
    ac?: number;
    initiative?: number;
    speed?: number;
    passivePerception?: number;
    maxConcentrations?: number;
    attunementSlots?: number;
  };

  notes?: string;
  notesData?: CharacterNotesData;
  roundTimers?: RoundTimer[];
  /** Attached Companions, Familiars, Steeds, Summons & Wild Shape forms */
  companions?: CharacterCompanion[];
  /** Custom homebrew stats (e.g. Divination Rating) and scalable custom dice (e.g. Manipulation Dice) */
  customTrackers?: CustomTrackerDef[];
  /** Ordered list of enabled Source Packs for this character (earlier = higher priority). Default: ['Homebrew', '2024 SRD'] */
  enabledSources?: string[];
  uiPrefs?: {
    featuresCollapsedGroups?: SourceType[];
    featuresCollapsedIds?: string[];
    featuresCollapsedOptionPickers?: string[];
    featuresCollapsedOptionDetails?: string[];
    featuresCollapsedAbilityChoosers?: string[];
    featuresCollapsedSkillChoosers?: string[];
    featuresCollapsedSpellGroups?: string[];
    featuresCollapsedSidePanels?: ('bonuses' | 'proficiencies' | 'subclass' | 'defenses')[];
    actionEconomyFilters?: Partial<
      Record<
        'action' | 'bonus' | 'reaction' | 'free' | 'special',
        ('basic' | 'weapon' | 'spell' | 'feature' | 'item' | 'custom')[]
      >
    >;
    actionEconomyCollapsedSlots?: ('action' | 'bonus' | 'reaction' | 'free' | 'special')[];
    actionEconomyCollapsedKeys?: string[];
    actionEconomySlotOrder?: ('action' | 'bonus' | 'reaction' | 'free' | 'special')[];
    actionEconomyOrder?: Partial<Record<'action' | 'bonus' | 'reaction' | 'free' | 'special', string[]>>;
    everythingLayout?: {
      order?: string[];
      hidden?: string[];
      collapsed?: string[];
      widths?: Record<string, 'full' | 'half'>;
    };
    equipmentCollapsedSections?: ('coins' | 'weapons' | 'inventory' | 'attuned')[];
    equipmentCollapsedIds?: string[];
    grimoireShowSlotManager?: boolean;
    grimoireShowAllocations?: boolean;
    grimoireExpandedSpellIds?: string[];
    hiddenPanels?: Record<string, string[]>;
    sectionOrders?: Record<string, string[]>;
  };
  createdAt: number;
  updatedAt: number;
}

// =====================================================================
// Codex Library — single source of truth for all templates & rules
// =====================================================================

export interface GlossaryTerm {
  id: string;
  name: string;
  description: string;
  aliases?: string[];
  sourcePack?: string;
}

export interface SubclassEntry {
  id: string;
  name: string;
  description?: string;
  builtin?: boolean;
  sourcePack?: string;
  features: CharacterFeature[];
  caster?: CasterType;
}

export interface ClassEntry {
  id: string;
  name: string;
  hitDie: number;
  /** Optional level-based Hit Die scaling (e.g. [{ level: 1, hitDie: 8 }, { level: 11, hitDie: 10 }]) */
  hitDieByLevel?: { level: number; hitDie: number }[];
  caster: CasterType;
  primaryAbility: AbilityKey[];
  saves: AbilityKey[];
  builtin?: boolean;
  sourcePack?: string;
  /** Unique class-specific resource pools (e.g. Aether Points, Grit, Blood Dice) with formula or level-table scaling */
  resources?: ClassResourceDef[];
  /** Class-specific custom stats & custom dice (e.g. Divination Rating, Manipulation Dice) */
  customTrackers?: CustomTrackerDef[];
  features: CharacterFeature[];
  subclasses: SubclassEntry[];
}

export interface SpeciesEntry {
  id: string;
  name: string;
  description?: string;
  creatureType?: string;
  size?: string;
  speed?: number;
  darkvision?: number;
  features: CharacterFeature[];
  builtin?: boolean;
  sourcePack?: string;
}

export interface BackgroundEquipmentItem {
  name: string;
  qty: number;
  weight?: number;
  notes?: string;
  description?: string;
  weapon?: WeaponStats;
  usesFormula?: string;
  reset?: ResetType;
  /** When true, substitutes the character's chosen tool/instrument/gaming set name into this item's name */
  useChosenTool?: boolean;
  /** Optional category when an equipment item itself is a tool/gaming set choice (e.g. Wayfarer's "Gaming Set (any)") */
  toolChoiceCategory?: 'artisan' | 'musical' | 'gaming';
}

export interface BackgroundEquipmentOption {
  label: string;
  items: BackgroundEquipmentItem[];
  gp: number;
}

export interface BackgroundEntry {
  id: string;
  name: string;
  description?: string;
  /** 3 ability scores associated with this background in 2024 PHB (+2/+1 or +1/+1/+1) */
  abilities?: AbilityKey[];
  /** Display name of the Origin Feat granted by this background */
  featName?: string;
  /** Skill proficiency IDs granted by this background (e.g. ['insight', 'religion']) */
  skills?: string[];
  /** Extra skill/tool proficiencies from Origin Feat (e.g. 3 for Skilled) */
  extraAnySkills?: number;
  /** Tool proficiency text from the 2024 PHB (e.g. "Calligrapher's Supplies" or "Choose one kind of Artisan's Tools") */
  toolProficiency?: string;
  /** Category when the tool proficiency lets the player choose a specific tool, musical instrument, or gaming set */
  toolChoiceCategory?: 'artisan' | 'musical' | 'gaming';
  /** Starting equipment Option A (specific gear package + GP) */
  equipmentOptionA?: BackgroundEquipmentOption;
  /** Starting equipment Option B (50 GP) */
  equipmentOptionB?: BackgroundEquipmentOption;
  features: CharacterFeature[];
  builtin?: boolean;
  sourcePack?: string;
}

export interface BasicActionEntry {
  id: string;
  name: string;
  slot: 'action' | 'bonus' | 'reaction' | 'free' | 'special';
  description: string;
  meta?: string;
  builtin?: boolean;
  sourcePack?: string;
}

export type CreatureSize = 'Tiny' | 'Small' | 'Medium' | 'Large' | 'Huge' | 'Gargantuan';

export interface CreatureSpeed {
  walk?: number;
  fly?: number;
  swim?: number;
  climb?: number;
  burrow?: number;
  hover?: boolean;
}

export interface CreatureTrait {
  id: string;
  name: string;
  description: string;
}

export interface CreatureAction {
  id: string;
  name: string;
  slot: 'action' | 'bonus' | 'reaction' | 'special';
  attackBonus?: number;
  attackFormula?: string;
  reachOrRange?: string;
  saveAbility?: AbilityKey;
  saveDc?: number;
  saveDcFormula?: string;
  damageDice?: string;
  damageBonus?: number;
  damageFormula?: string;
  damageType?: string;
  recharge?: string;
  description: string;
}

export interface CreatureEntry {
  id: string;
  name: string;
  size: CreatureSize;
  creatureType: string;
  alignment?: string;
  cr?: string;
  tags?: string[];
  ac: number;
  acFormula?: string;
  acNote?: string;
  hpMax: number;
  hpFormula?: string;
  hitDice?: string;
  speed: CreatureSpeed;
  initiativeBonus?: number;
  abilities: Abilities;
  proficientSaves?: AbilityKey[];
  savingThrows?: Partial<Record<AbilityKey, number>>;
  skills?: Record<string, number>;
  addMasterPbToChecks?: boolean;
  addMasterPbToSaves?: boolean;
  resistances?: string[];
  immunities?: string[];
  conditionImmunities?: string[];
  vulnerabilities?: string[];
  senses?: string[];
  passivePerception?: number;
  languages?: string[];
  traits?: CreatureTrait[];
  actions?: CreatureAction[];
  notes?: string;
  builtin?: boolean;
  sourcePack?: string;
}

export interface CharacterCompanion {
  id: string;
  libraryCreatureId?: string;
  customName?: string;
  mode: 'companion' | 'wildshape';
  active: boolean;
  statblock: CreatureEntry;
  hpCurrent: number;
  tempHp: number;
  conditions: string[];
  castSlotLevel?: number;
  notes?: string;
}

export interface Library {
  classes: ClassEntry[];
  species: SpeciesEntry[];
  backgrounds: BackgroundEntry[];
  features: CharacterFeature[];
  spells: SpellEntry[];
  items: InventoryItem[];
  basicActions: BasicActionEntry[];
  glossary: GlossaryTerm[];
  creatures: CreatureEntry[];
}

export type LibraryCategory = keyof Library;
