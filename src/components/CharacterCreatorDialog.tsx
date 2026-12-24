import { useState, useMemo, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ABILITY_KEYS,
  ABILITY_NAMES,
  type AbilityKey,
  type Abilities,
  type Character,
  type CharacterFeature,
} from '@/lib/types';
import {
  abilityMod,
  formatMod,
  hpMax,
  proficiencyBonus,
  SKILLS,
  skillBonus,
} from '@/lib/rules';
import {
  useAppStore,
  newCharacter,
  applyBackgroundEquipmentAndTools,
} from '@/lib/store';
import { getToolChoicesForCategory } from '@/lib/srd';
import {
  Dices,
  Sparkles,
  Wand2,
  RotateCcw,
  Check,
  Shield,
  Heart,
  Zap,
  Calculator,
  Sliders,
  Compass,
  Backpack,
  Coins,
  Hammer,
  BookOpen,
  Swords,
  Leaf,
  Plus,
} from 'lucide-react';
import { SubclassPickerDialog } from '@/components/SubclassPickerDialog';
import { BackgroundPickerDialog } from '@/components/BackgroundPickerDialog';
import { SpeciesPickerDialog } from '@/components/SpeciesPickerDialog';
import { ClassPickerDialog } from '@/components/ClassPickerDialog';
import { KeywordText } from '@/components/KeywordText';
import { cn } from '@/lib/utils';

const FANTASY_NAMES = [
  'Alden Thorne', 'Brynja Ironvein', 'Caelum Duskryn', 'Dorian Vance',
  'Elara Moonwhisper', 'Faelan Oakenshield', 'Garrick Stormborn', 'Helena Ravenscroft',
  'Ilyana Frostweaver', 'Jarek Ashvale', 'Kaelen Nightbreeze', 'Lyra Silvertongue',
  'Merek Stoneheart', 'Nyx Shadowstep', 'Orin Emberforge', 'Pyria Sunstrider',
  'Rowan Wilder', 'Seraphina Vale', 'Theron Blackwood', 'Vespera Mourne',
];

const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

const POINT_BUY_BUDGET = 27;
const POINT_BUY_MIN = 8;
const POINT_BUY_MAX = 15;
const POINT_BUY_COST: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

const ORIGIN_BONUS_BUDGET = 3; // 2024 Background/Origin +2/+1 or +1/+1/+1

function getScorePointCost(score: number): number {
  if (score <= 8) return 0;
  if (score <= 15) return POINT_BUY_COST[score] ?? 0;
  return 9 + (score - 15) * 3;
}

function getTotalPointBuySpent(abilities: Abilities): number {
  return ABILITY_KEYS.reduce((sum, k) => sum + getScorePointCost(abilities[k]), 0);
}

type StatMode = 'pointbuy' | 'standard' | 'manual';

// 2024 PHB Class Skill Choice Rules
const CLASS_SKILL_RULES: Record<
  string,
  { count: number; options: string[] | 'any'; expertiseAtLevel?: { level: number; count: number } }
> = {
  barbarian: {
    count: 2,
    options: ['animal-handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'],
  },
  bard: {
    count: 3,
    options: 'any',
    expertiseAtLevel: { level: 2, count: 2 },
  },
  cleric: {
    count: 2,
    options: ['history', 'insight', 'medicine', 'persuasion', 'religion'],
  },
  druid: {
    count: 2,
    options: ['arcana', 'animal-handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'],
  },
  fighter: {
    count: 2,
    options: ['acrobatics', 'animal-handling', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'persuasion', 'survival'],
  },
  monk: {
    count: 2,
    options: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'],
  },
  paladin: {
    count: 2,
    options: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'],
  },
  ranger: {
    count: 3,
    options: ['animal-handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'],
    expertiseAtLevel: { level: 2, count: 1 },
  },
  rogue: {
    count: 4,
    options: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'persuasion', 'sleight-of-hand', 'stealth'],
    expertiseAtLevel: { level: 1, count: 2 },
  },
  sorcerer: {
    count: 2,
    options: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'],
  },
  warlock: {
    count: 2,
    options: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'],
  },
  wizard: {
    count: 2,
    options: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'],
    expertiseAtLevel: { level: 2, count: 1 },
  },
};

// 2024 PHB Species Skill Choice Rules
const SPECIES_SKILL_RULES: Record<string, { count: number; options: string[] | 'any'; label: string }> = {
  human: {
    count: 1,
    options: 'any',
    label: 'Skillful (1 skill of your choice)',
  },
  elf: {
    count: 1,
    options: ['insight', 'perception', 'survival'],
    label: 'Keen Senses (Insight, Perception, or Survival)',
  },
};

// 2024 PHB Background Granted Skills & Allowed Ability Score Increases
const BACKGROUND_RULES: Record<
  string,
  { skills: string[]; abilities: AbilityKey[]; extraAnySkills?: number }
> = {
  acolyte:     { skills: ['insight', 'religion'],          abilities: ['int', 'wis', 'cha'] },
  artisan:     { skills: ['investigation', 'persuasion'],  abilities: ['str', 'dex', 'int'] },
  charlatan:   { skills: ['deception', 'sleight-of-hand'], abilities: ['dex', 'con', 'cha'], extraAnySkills: 3 },
  criminal:    { skills: ['sleight-of-hand', 'stealth'],   abilities: ['dex', 'con', 'int'] },
  entertainer: { skills: ['acrobatics', 'performance'],    abilities: ['str', 'dex', 'cha'] },
  farmer:      { skills: ['animal-handling', 'nature'],    abilities: ['str', 'con', 'wis'] },
  guard:       { skills: ['athletics', 'perception'],      abilities: ['str', 'int', 'wis'] },
  guide:       { skills: ['stealth', 'survival'],          abilities: ['dex', 'con', 'wis'] },
  hermit:      { skills: ['medicine', 'religion'],         abilities: ['con', 'wis', 'cha'] },
  merchant:    { skills: ['animal-handling', 'persuasion'],abilities: ['con', 'int', 'cha'] },
  noble:       { skills: ['history', 'persuasion'],        abilities: ['str', 'int', 'cha'], extraAnySkills: 3 },
  sage:        { skills: ['arcana', 'history'],            abilities: ['con', 'int', 'wis'] },
  sailor:      { skills: ['acrobatics', 'perception'],     abilities: ['str', 'dex', 'wis'] },
  scribe:      { skills: ['investigation', 'perception'],  abilities: ['dex', 'int', 'wis'], extraAnySkills: 3 },
  soldier:     { skills: ['athletics', 'intimidation'],    abilities: ['str', 'dex', 'con'] },
  wayfarer:    { skills: ['insight', 'stealth'],           abilities: ['dex', 'wis', 'cha'] },
};

function roll4d6DropLowest(): number {
  const rolls = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 6));
  rolls.sort((a, b) => a - b);
  return rolls[1] + rolls[2] + rolls[3];
}

function defaultAcForClass(classId: string, abilities: Abilities): number {
  const dex = abilityMod(abilities.dex);
  switch (classId) {
    case 'barbarian':
      return 10 + dex + abilityMod(abilities.con);
    case 'monk':
      return 10 + dex + abilityMod(abilities.wis);
    case 'fighter':
    case 'paladin':
      return 16; // Chain Mail
    case 'cleric':
    case 'ranger':
    case 'druid':
      return Math.max(14, 13 + Math.min(2, dex));
    case 'rogue':
    case 'bard':
    case 'warlock':
      return 12 + dex; // Studded Leather
    default:
      return 10 + dex;
  }
}

const CUSTOM_OPTION_VALUE = '__custom__';
const ALL_EIGHTS: Abilities = { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 };
const ZERO_BONUSES: Abilities = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };

interface CharacterCreatorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the newly created (or updated) character ID */
  onCreated?: (id: string) => void;
  /** Optional existing character to edit in-place */
  existingCharacter?: Character;
}

export const CharacterCreatorDialog = ({
  open,
  onOpenChange,
  onCreated,
  existingCharacter,
}: CharacterCreatorDialogProps) => {
  const isEdit = Boolean(existingCharacter);
  const library = useAppStore((s) => s.library);
  const addCharacter = useAppStore((s) => s.addCharacter);
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const addLibraryEntry = useAppStore((s) => s.addLibraryEntry);
  const addSubclass = useAppStore((s) => s.addSubclass);

  const availableClasses = useMemo(() => library.classes ?? [], [library.classes]);
  const speciesOptions = useMemo(() => (library.species ?? []).map((s) => s.name), [library.species]);
  const backgroundOptions = useMemo(
    () => (library.backgrounds ?? []).map((b) => b.name),
    [library.backgrounds],
  );

  const [name, setName] = useState('Alden Thorne');
  const [classId, setClassId] = useState('fighter');
  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const [classMenuMode, setClassMenuMode] = useState<'browse' | 'create'>('browse');
  const [subclassId, setSubclassId] = useState<string>('');
  const [customSubclassName, setCustomSubclassName] = useState<string>('');
  const [subclassMenuOpen, setSubclassMenuOpen] = useState(false);
  const [level, setLevel] = useState(1);

  // Species dropdown + custom support + lineage/option choices
  const [speciesSelect, setSpeciesSelect] = useState<string>('Human');
  const [customSpecies, setCustomSpecies] = useState<string>('');
  const [saveCustomSpeciesToLib, setSaveCustomSpeciesToLib] = useState<boolean>(true);
  const [speciesMenuOpen, setSpeciesMenuOpen] = useState<boolean>(false);
  const [speciesOptionChoices, setSpeciesOptionChoices] = useState<Record<string, string[]>>({});

  // Background dropdown + custom support + equipment/tool choices
  const [backgroundSelect, setBackgroundSelect] = useState<string>('Soldier');
  const [customBackground, setCustomBackground] = useState<string>('');
  const [saveCustomBackgroundToLib, setSaveCustomBackgroundToLib] = useState<boolean>(true);
  const [backgroundMenuOpen, setBackgroundMenuOpen] = useState<boolean>(false);
  const [bgEquipmentChoice, setBgEquipmentChoice] = useState<'A' | 'B' | 'keep'>('A');
  const [bgToolChoice, setBgToolChoice] = useState<string>('');

  // Ability score mode & values (unassigned by default: all 8s in Point Buy + 0 origin bonuses)
  const [statMode, setStatMode] = useState<StatMode>('pointbuy');
  const [baseAbilities, setBaseAbilities] = useState<Abilities>({ ...ALL_EIGHTS });
  const [originBonuses, setOriginBonuses] = useState<Abilities>({ ...ZERO_BONUSES });

  // Skills start completely unassigned ({}) so player chooses freely
  const [skills, setSkills] = useState<Record<string, 'none' | 'prof' | 'expert'>>({});
  const [acOverride, setAcOverride] = useState<string>('');
  const [speed, setSpeed] = useState(30);

  // Resolve effective species & background names
  const effectiveSpecies =
    speciesSelect === CUSTOM_OPTION_VALUE ? customSpecies.trim() : speciesSelect;
  const effectiveBackground =
    backgroundSelect === CUSTOM_OPTION_VALUE ? customBackground.trim() : backgroundSelect;

  // Reset form whenever dialog opens
  useEffect(() => {
    if (!open) return;
    if (existingCharacter) {
      setName(existingCharacter.name);
      setClassId(existingCharacter.classId);
      setSubclassId(existingCharacter.subclassId ?? '');
      setLevel(existingCharacter.level);

      const spInLib = speciesOptions.some(
        (s) => s.toLowerCase() === existingCharacter.species.trim().toLowerCase(),
      );
      if (spInLib) {
        const match =
          speciesOptions.find(
            (s) => s.toLowerCase() === existingCharacter.species.trim().toLowerCase(),
          ) ?? existingCharacter.species;
        setSpeciesSelect(match);
        setCustomSpecies('');
      } else {
        setSpeciesSelect(CUSTOM_OPTION_VALUE);
        setCustomSpecies(existingCharacter.species);
      }

      const bgInLib = backgroundOptions.some(
        (b) => b.toLowerCase() === existingCharacter.background.trim().toLowerCase(),
      );
      if (bgInLib) {
        const match =
          backgroundOptions.find(
            (b) => b.toLowerCase() === existingCharacter.background.trim().toLowerCase(),
          ) ?? existingCharacter.background;
        setBackgroundSelect(match);
        setCustomBackground('');
      } else {
        setBackgroundSelect(CUSTOM_OPTION_VALUE);
        setCustomBackground(existingCharacter.background);
      }

      setBaseAbilities({ ...existingCharacter.abilities });
      setOriginBonuses({ ...ZERO_BONUSES });
      const allWithinPointBuy = ABILITY_KEYS.every(
        (k) =>
          existingCharacter.abilities[k] >= POINT_BUY_MIN &&
          existingCharacter.abilities[k] <= POINT_BUY_MAX,
      );
      setStatMode(allWithinPointBuy ? 'pointbuy' : 'manual');
      setSkills({ ...existingCharacter.skills });
      setAcOverride(existingCharacter.ac !== undefined ? String(existingCharacter.ac) : '');
      setSpeed(existingCharacter.speed ?? 30);
      setBgEquipmentChoice('keep');
      setBgToolChoice(existingCharacter.backgroundToolChoice ?? '');
      const existingSpChoices: Record<string, string[]> = {};
      for (const f of existingCharacter.features ?? []) {
        if (f.source === 'species' && f.chosenOptionIds?.length && f.sourceRef) {
          const libFeatId = f.sourceRef.split(':').pop();
          if (libFeatId) existingSpChoices[libFeatId] = f.chosenOptionIds;
        }
      }
      setSpeciesOptionChoices(existingSpChoices);
    } else {
      const randomName = FANTASY_NAMES[Math.floor(Math.random() * FANTASY_NAMES.length)];
      const initialClass = availableClasses[0]?.id ?? 'fighter';
      const initialSpeciesName = speciesOptions[0] ?? 'Human';
      const initialSpeciesObj = library.species.find(
        (s) => s.name.toLowerCase() === initialSpeciesName.toLowerCase(),
      );
      setName(randomName);
      setClassId(initialClass);
      setSubclassId('');
      setLevel(1);
      setSpeciesSelect(initialSpeciesName);
      setCustomSpecies('');
      setSaveCustomSpeciesToLib(true);
      setSpeciesOptionChoices({});
      setBackgroundSelect(backgroundOptions[0] ?? 'Soldier');
      setCustomBackground('');
      setSaveCustomBackgroundToLib(true);
      setBgEquipmentChoice('A');
      setBgToolChoice('');
      // Do NOT auto-assign points or skills — start with clean pools so player sees what's left to choose!
      setStatMode('pointbuy');
      setBaseAbilities({ ...ALL_EIGHTS });
      setOriginBonuses({ ...ZERO_BONUSES });
      setSkills({});
      setAcOverride('');
      setSpeed(initialSpeciesObj?.speed ?? 30);
    }
  }, [open, existingCharacter, availableClasses, speciesOptions, backgroundOptions]);

  const selectedClass = useMemo(
    () => availableClasses.find((c) => c.id === classId) ?? availableClasses[0],
    [availableClasses, classId],
  );

  const selectedSpeciesEntry = useMemo(
    () =>
      library.species.find(
        (s) => s.name.toLowerCase() === effectiveSpecies.trim().toLowerCase(),
      ),
    [library.species, effectiveSpecies],
  );

  const selectedBackgroundEntry = useMemo(
    () =>
      library.backgrounds.find(
        (b) => b.name.toLowerCase() === effectiveBackground.trim().toLowerCase(),
      ),
    [library.backgrounds, effectiveBackground],
  );

  // Combined final abilities = baseAbilities + originBonuses
  const finalAbilities = useMemo<Abilities>(() => {
    const out = { ...baseAbilities };
    for (const k of ABILITY_KEYS) {
      out[k] = baseAbilities[k] + (originBonuses[k] ?? 0);
    }
    return out;
  }, [baseAbilities, originBonuses]);

  const pb = proficiencyBonus(level);
  const hasToughOriginFeat = useMemo(
    () =>
      Boolean(
        selectedBackgroundEntry?.features?.some(
          (f) =>
            f.id === 'bg-f-farmer' ||
            f.name.trim().toLowerCase() === 'origin feat: tough' ||
            f.name.trim().toLowerCase() === 'tough',
        ) || (speciesOptionChoices['hum-versatile'] ?? []).includes('hum-of-tough'),
      ),
    [selectedBackgroundEntry, speciesOptionChoices],
  );
  const hasDwarvenToughness = useMemo(
    () =>
      Boolean(
        selectedSpeciesEntry?.features?.some(
          (f) => f.id === 'dwf-toughness' || f.name.trim().toLowerCase() === 'dwarven toughness',
        ),
      ),
    [selectedSpeciesEntry],
  );
  const calculatedMaxHp =
    hpMax(selectedClass, level, finalAbilities) +
    (hasToughOriginFeat ? 2 * level : 0) +
    (hasDwarvenToughness ? 1 * level : 0);
  const suggestedAc = defaultAcForClass(classId, finalAbilities);
  const effectiveAc =
    acOverride.trim() !== '' ? Math.max(1, parseInt(acOverride, 10) || 10) : suggestedAc;

  // Point buy & Origin bonus pool calculations
  const pointsSpent = useMemo(() => getTotalPointBuySpent(baseAbilities), [baseAbilities]);
  const pointsRemaining = POINT_BUY_BUDGET - pointsSpent;
  const originBonusSpent = useMemo(
    () => ABILITY_KEYS.reduce((sum, k) => sum + (originBonuses[k] ?? 0), 0),
    [originBonuses],
  );
  const originBonusRemaining = ORIGIN_BONUS_BUDGET - originBonusSpent;

  // Background rules (abilities + skills) — reads from library BackgroundEntry first, then BACKGROUND_RULES fallback
  const bgRule = useMemo(() => {
    if (
      selectedBackgroundEntry &&
      (selectedBackgroundEntry.skills?.length || selectedBackgroundEntry.abilities?.length)
    ) {
      return {
        skills: selectedBackgroundEntry.skills ?? [],
        abilities: selectedBackgroundEntry.abilities ?? [],
        extraAnySkills: selectedBackgroundEntry.extraAnySkills,
      };
    }
    const key = effectiveBackground.trim().toLowerCase();
    if (BACKGROUND_RULES[key]) return BACKGROUND_RULES[key];
    // Try parsing "Skills: X, Y" from custom/library background description if present
    const desc = selectedBackgroundEntry?.description ?? '';
    const m = desc.match(/Skills:\s*([^.]+)/i);
    if (m) {
      const parsed = m[1]
        .split(',')
        .map((s) => s.trim().toLowerCase().replace(/\s+/g, '-'))
        .filter((id) => SKILLS.some((sk) => sk.id === id));
      return { skills: parsed, abilities: [] as AbilityKey[] };
    }
    return { skills: [] as string[], abilities: [] as AbilityKey[] };
  }, [effectiveBackground, selectedBackgroundEntry]);

  const effectiveBgToolCategory = useMemo<'artisan' | 'musical' | 'gaming' | undefined>(() => {
    if (!selectedBackgroundEntry) return undefined;
    if (selectedBackgroundEntry.toolChoiceCategory) return selectedBackgroundEntry.toolChoiceCategory;
    return selectedBackgroundEntry.equipmentOptionA?.items.find((i) => i.toolChoiceCategory)
      ?.toolChoiceCategory;
  }, [selectedBackgroundEntry]);

  const bgToolOptions = useMemo(
    () => getToolChoicesForCategory(effectiveBgToolCategory),
    [effectiveBgToolCategory],
  );

  const resolvedBgTool = useMemo(() => {
    if (bgToolOptions.length > 0) {
      return bgToolChoice && bgToolOptions.includes(bgToolChoice)
        ? bgToolChoice
        : bgToolOptions[0];
    }
    return selectedBackgroundEntry?.toolProficiency;
  }, [bgToolOptions, bgToolChoice, selectedBackgroundEntry]);

  const classSkillRule = useMemo(
    () => CLASS_SKILL_RULES[classId] ?? { count: 2, options: 'any' as const },
    [classId],
  );

  const speciesSkillRule = useMemo(
    () => SPECIES_SKILL_RULES[effectiveSpecies.trim().toLowerCase()],
    [effectiveSpecies],
  );

  // Calculate how many skills are chosen vs left to choose per source
  const skillAllocationSummary = useMemo(() => {
    const selectedIds = Object.keys(skills).filter(
      (k) => skills[k] === 'prof' || skills[k] === 'expert',
    );
    const remainingPool = new Set(selectedIds);

    // 1. Background fixed skills
    const bgSkills = bgRule.skills;
    const bgChosen: string[] = [];
    for (const skId of bgSkills) {
      if (remainingPool.has(skId)) {
        bgChosen.push(skId);
        remainingPool.delete(skId);
      }
    }
    const bgLeft = Math.max(0, bgSkills.length - bgChosen.length);

    // 2. Constrained Species skill choices (e.g. Elf: Insight, Perception, Survival)
    const spChosen: string[] = [];
    if (speciesSkillRule && Array.isArray(speciesSkillRule.options)) {
      for (const skId of remainingPool) {
        if (spChosen.length < speciesSkillRule.count && speciesSkillRule.options.includes(skId)) {
          spChosen.push(skId);
          remainingPool.delete(skId);
        }
      }
    }

    // 3. Class skill choices
    const clsChosen: string[] = [];
    if (Array.isArray(classSkillRule.options)) {
      for (const skId of remainingPool) {
        if (clsChosen.length < classSkillRule.count && classSkillRule.options.includes(skId)) {
          clsChosen.push(skId);
          remainingPool.delete(skId);
        }
      }
    } else {
      for (const skId of remainingPool) {
        if (clsChosen.length < classSkillRule.count) {
          clsChosen.push(skId);
          remainingPool.delete(skId);
        }
      }
    }
    const clsLeft = Math.max(0, classSkillRule.count - clsChosen.length);

    // 4. Unconstrained Species skill choices (e.g. Human: 1 of any skill)
    if (speciesSkillRule && speciesSkillRule.options === 'any') {
      for (const skId of remainingPool) {
        if (spChosen.length < speciesSkillRule.count) {
          spChosen.push(skId);
          remainingPool.delete(skId);
        }
      }
    }
    const spLeft = speciesSkillRule ? Math.max(0, speciesSkillRule.count - spChosen.length) : 0;

    // 5. Extra skills from Skilled Origin Feat (Charlatan, Noble, Scribe)
    const skilledQuota = bgRule.extraAnySkills ?? 0;
    const skilledChosen: string[] = [];
    if (skilledQuota > 0) {
      for (const skId of remainingPool) {
        if (skilledChosen.length < skilledQuota) {
          skilledChosen.push(skId);
          remainingPool.delete(skId);
        }
      }
    }
    const skilledLeft = Math.max(0, skilledQuota - skilledChosen.length);

    // Expertise tracking (if class grants Expertise at current level)
    const expRule =
      classSkillRule.expertiseAtLevel && level >= classSkillRule.expertiseAtLevel.level
        ? classSkillRule.expertiseAtLevel.count
        : 0;
    const expChosenCount = Object.values(skills).filter((v) => v === 'expert').length;
    const expLeft = Math.max(0, expRule - expChosenCount);

    const totalGranted =
      bgSkills.length +
      classSkillRule.count +
      (speciesSkillRule?.count ?? 0) +
      skilledQuota;
    const totalLeft = bgLeft + clsLeft + spLeft + skilledLeft;

    return {
      selectedCount: selectedIds.length,
      totalGranted,
      totalLeft,
      extraSelectedCount: remainingPool.size,
      bgSkills,
      bgChosen,
      bgLeft,
      clsChosen,
      clsLeft,
      spChosen,
      spLeft,
      skilledQuota,
      skilledChosen,
      skilledLeft,
      expRule,
      expChosenCount,
      expLeft,
    };
  }, [skills, bgRule, classSkillRule, speciesSkillRule, level]);

  // Changing class never overwrites ability scores or skills
  const handleSelectClass = (nextClassId: string) => {
    setClassId(nextClassId);
    setSubclassId('');
  };

  const handleRandomName = () => {
    const candidates = FANTASY_NAMES.filter((n) => n !== name);
    setName(candidates[Math.floor(Math.random() * candidates.length)] ?? 'New Adventurer');
  };

  const handlePointBuyReset8 = () => {
    setStatMode('pointbuy');
    setBaseAbilities({ ...ALL_EIGHTS });
  };

  const handleEnterStandardArray = () => {
    setStatMode('standard');
    // Place standard array in order without auto-optimizing unless already using standard array
    const vals = Object.values(baseAbilities);
    const isAlreadyStandard =
      STANDARD_ARRAY.every((v) => vals.includes(v)) && vals.length === 6;
    if (!isAlreadyStandard) {
      setBaseAbilities({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 });
    }
  };

  const handleRollAbilities = () => {
    setStatMode('manual');
    const rolled = Array.from({ length: 6 }, () => roll4d6DropLowest());
    setBaseAbilities({
      str: rolled[0],
      dex: rolled[1],
      con: rolled[2],
      int: rolled[3],
      wis: rolled[4],
      cha: rolled[5],
    });
  };

  const handleResetAbilities = () => {
    if (statMode === 'pointbuy') {
      handlePointBuyReset8();
    } else {
      setBaseAbilities({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
    }
    setOriginBonuses({ ...ZERO_BONUSES });
  };

  const stepPointBuyScore = (key: AbilityKey, delta: -1 | 1) => {
    const cur = baseAbilities[key];
    const target = cur + delta;
    if (target < POINT_BUY_MIN || target > POINT_BUY_MAX) return;
    setBaseAbilities((prev) => ({ ...prev, [key]: target }));
  };

  const stepOriginBonus = (key: AbilityKey, delta: -1 | 1) => {
    setOriginBonuses((prev) => {
      const cur = prev[key] ?? 0;
      const next = Math.max(0, Math.min(3, cur + delta));
      return { ...prev, [key]: next };
    });
  };

  const swapStandardArrayScore = (key: AbilityKey, targetVal: number) => {
    setBaseAbilities((prev) => {
      const currentVal = prev[key];
      const otherKey = ABILITY_KEYS.find((k) => k !== key && prev[k] === targetVal);
      if (otherKey) {
        return { ...prev, [key]: targetVal, [otherKey]: currentVal };
      }
      return { ...prev, [key]: targetVal };
    });
  };

  const setAbilityScore = (key: AbilityKey, val: number) => {
    const min = statMode === 'pointbuy' ? POINT_BUY_MIN : 1;
    const max = statMode === 'pointbuy' ? POINT_BUY_MAX : 30;
    const clamped = Math.max(min, Math.min(max, isNaN(val) ? 10 : val));
    setBaseAbilities((prev) => ({ ...prev, [key]: clamped }));
  };

  const cycleSkill = (skillId: string) => {
    setSkills((prev) => {
      const cur = prev[skillId] ?? 'none';
      const next: 'none' | 'prof' | 'expert' =
        cur === 'none' ? 'prof' : cur === 'prof' ? 'expert' : 'none';
      const copy: Record<string, 'none' | 'prof' | 'expert'> = { ...prev, [skillId]: next };
      if (next === 'none') delete copy[skillId];
      return copy;
    });
  };

  // Preview how many library features will auto-attach
  const matchingLibraryFeatures = useMemo(() => {
    const list: CharacterFeature[] = [];
    if (selectedClass?.features) {
      for (const f of selectedClass.features) {
        if ((f.level ?? 1) <= level) {
          const ref = `class:${selectedClass.id}:${f.id}`;
          list.push({
            ...f,
            id: `auto-${ref}`,
            source: 'class',
            sourceLabel: f.sourceLabel ?? selectedClass.name,
            used: 0,
            auto: true,
            sourceRef: ref,
          });
        }
      }
    }
    const sub = selectedClass?.subclasses?.find((s) => s.id === subclassId);
    if (sub?.features) {
      for (const f of sub.features) {
        if ((f.level ?? 1) <= level) {
          const ref = `subclass:${sub.id}:${f.id}`;
          list.push({
            ...f,
            id: `auto-${ref}`,
            source: 'class',
            sourceLabel: sub.name,
            used: 0,
            auto: true,
            sourceRef: ref,
          });
        }
      }
    }
    if (selectedSpeciesEntry?.features) {
      const speciesEffLevel = Math.max(1, level);
      for (const f of selectedSpeciesEntry.features) {
        if ((f.level ?? 1) <= speciesEffLevel) {
          const ref = `species:${selectedSpeciesEntry.id}:${f.id}`;
          const chosenIds = speciesOptionChoices[f.id] ?? f.chosenOptionIds;
          list.push({
            ...f,
            id: `auto-${ref}`,
            source: 'species',
            sourceLabel: f.sourceLabel ?? selectedSpeciesEntry.name,
            chosenOptionIds: chosenIds,
            used: 0,
            auto: true,
            sourceRef: ref,
          });
        }
      }
    }
    if (selectedBackgroundEntry?.features) {
      for (const f of selectedBackgroundEntry.features) {
        const ref = `background:${selectedBackgroundEntry.id}:${f.id}`;
        list.push({
          ...f,
          id: `auto-${ref}`,
          source: 'background',
          sourceLabel: f.sourceLabel ?? selectedBackgroundEntry.name,
          used: 0,
          auto: true,
          sourceRef: ref,
        });
      }
    }
    return list;
  }, [selectedClass, subclassId, level, selectedSpeciesEntry, selectedBackgroundEntry, speciesOptionChoices]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || 'New Adventurer';
    const finalSpecies = effectiveSpecies.trim() || 'Human';
    const finalBackground = effectiveBackground.trim() || 'Soldier';

    // Save custom species / background to Codex Library if requested and not already present
    if (
      speciesSelect === CUSTOM_OPTION_VALUE &&
      saveCustomSpeciesToLib &&
      finalSpecies &&
      !library.species.some((s) => s.name.toLowerCase() === finalSpecies.toLowerCase())
    ) {
      addLibraryEntry('species', {
        name: finalSpecies,
        description: 'Custom species created in Character Creator.',
        features: [],
      });
    }

    if (
      backgroundSelect === CUSTOM_OPTION_VALUE &&
      saveCustomBackgroundToLib &&
      finalBackground &&
      !library.backgrounds.some((b) => b.name.toLowerCase() === finalBackground.toLowerCase())
    ) {
      addLibraryEntry('backgrounds', {
        name: finalBackground,
        description: 'Custom background created in Character Creator.',
        features: [],
      });
    }

    let resolvedSubclassId = subclassId === CUSTOM_OPTION_VALUE ? '' : subclassId;
    if (subclassId === CUSTOM_OPTION_VALUE && customSubclassName.trim()) {
      const existingSub = selectedClass?.subclasses?.find(
        (s) => s.name.toLowerCase() === customSubclassName.trim().toLowerCase(),
      );
      resolvedSubclassId =
        existingSub?.id ?? addSubclass(classId, customSubclassName.trim());
    }

    if (existingCharacter) {
      const prevMax = hpMax(
        availableClasses.find((c) => c.id === existingCharacter.classId),
        existingCharacter.level,
        existingCharacter.abilities,
        existingCharacter.hpMaxOverride,
      );
      const hpAtFull = existingCharacter.hpCurrent >= prevMax;
      const eqPatch =
        bgEquipmentChoice === 'A' || bgEquipmentChoice === 'B'
          ? applyBackgroundEquipmentAndTools(
              {
                inventory: existingCharacter.inventory,
                currency: existingCharacter.currency,
                proficiencies: existingCharacter.proficiencies,
              },
              selectedBackgroundEntry,
              bgEquipmentChoice,
              resolvedBgTool,
            )
          : {};
      updateCharacter(existingCharacter.id, {
        name: finalName,
        classId,
        subclassId: resolvedSubclassId || undefined,
        level,
        species: finalSpecies,
        background: finalBackground,
        abilities: finalAbilities,
        proficientSaves: selectedClass?.saves ?? ['str', 'con'],
        skills,
        ac: effectiveAc,
        speed,
        hpCurrent: hpAtFull
          ? calculatedMaxHp
          : Math.min(existingCharacter.hpCurrent, calculatedMaxHp),
        ...eqPatch,
      });
      onOpenChange(false);
      onCreated?.(existingCharacter.id);
      return;
    }

    const base = newCharacter(finalName);
    const chosenEqOption: 'A' | 'B' = bgEquipmentChoice === 'B' ? 'B' : 'A';
    const eqResult = applyBackgroundEquipmentAndTools(
      {
        inventory: base.inventory,
        currency: base.currency,
        proficiencies: base.proficiencies,
      },
      selectedBackgroundEntry,
      chosenEqOption,
      resolvedBgTool,
    );
    const created: Character = {
      ...base,
      name: finalName,
      classId,
      subclassId: resolvedSubclassId || undefined,
      level,
      species: finalSpecies,
      background: finalBackground,
      abilities: finalAbilities,
      proficientSaves: selectedClass?.saves ?? ['str', 'con'],
      skills,
      hpCurrent: calculatedMaxHp,
      ac: effectiveAc,
      speed,
      features: matchingLibraryFeatures,
      ...eqResult,
    };
    const id = addCharacter(created);
    onOpenChange(false);
    onCreated?.(id);
  };

  const skillNameById = (id: string) => SKILLS.find((s) => s.id === id)?.name ?? id;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto border-2 border-ink/40 bg-parchment p-5 sm:p-6 text-ink shadow-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-ink flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-oxblood-deep" />
            {isEdit ? 'Edit Character Core' : 'Quick Character Creator'}
          </DialogTitle>
          <DialogDescription className="font-script text-base italic text-ink-faded">
            {isEdit
              ? 'Update your hero’s identity, ability scores, and proficiencies.'
              : 'Pick your class, species, and background — your available stat points and skill options are shown below without forcing any choices.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 1. Identity & Origins */}
          <section className="parchment-panel rounded-md p-3.5 space-y-3">
            <div className="relative z-10 space-y-3">
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
                    Character Name
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter hero name..."
                      className="font-display text-lg h-9 bg-parchment-light border-ink/40"
                      autoFocus
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRandomName}
                      title="Randomize name"
                      className="h-9 px-2.5 border-ink/40 bg-parchment-light hover:bg-secondary"
                    >
                      <Dices className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
                      Level
                    </label>
                    <button
                      type="button"
                      onClick={() => setLevel(level === 0 ? 1 : 0)}
                      className={cn(
                        'rounded-sm border px-1.5 py-0.2 text-[0.6rem] font-display transition-colors',
                        level === 0
                          ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                          : 'border-ink/30 bg-parchment-light text-ink-faded hover:text-ink',
                      )}
                      title="Level 0: same as Level 1 (HP, PB +2, Species & Background), but without Level 1 class features"
                    >
                      Lv 0 Start
                    </button>
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setLevel((l) => Math.max(0, l - 1))}
                      className="h-9 w-7 rounded-sm border border-ink/40 bg-parchment-light font-display hover:bg-secondary"
                    >
                      −
                    </button>
                    <Input
                      type="number"
                      min={0}
                      max={20}
                      value={level}
                      onChange={(e) => {
                        const raw = parseInt(e.target.value, 10);
                        setLevel(Number.isNaN(raw) ? 0 : Math.max(0, Math.min(20, raw)));
                      }}
                      className="h-9 text-center font-display text-base px-1 bg-parchment-light border-ink/40"
                    />
                    <button
                      type="button"
                      onClick={() => setLevel((l) => Math.min(20, l + 1))}
                      className="h-9 w-7 rounded-sm border border-ink/40 bg-parchment-light font-display hover:bg-secondary"
                    >
                      +
                    </button>
                  </div>
                  {level === 0 && (
                    <p className="mt-1 text-[0.62rem] italic text-oxblood-deep leading-tight">
                      Lv 0: Same as Lv 1 (HP, PB +2, Species &amp; Background), without Lv 1 class features.
                    </p>
                  )}
                </div>

                {/* Species Dropdown + Browse Menu + Custom Option */}
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
                      Species
                    </label>
                    <button
                      type="button"
                      onClick={() => setSpeciesMenuOpen(true)}
                      className="inline-flex items-center gap-0.5 text-[0.62rem] font-display text-oxblood-deep hover:underline"
                      title="Open full Species Menu to compare traits, speed, Darkvision & lineages"
                    >
                      <Leaf className="h-2.5 w-2.5" /> Browse
                    </button>
                  </div>
                  <div className="mt-1 flex gap-1">
                    <select
                      value={speciesSelect}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSpeciesSelect(val);
                        setSpeciesOptionChoices({});
                        if (val !== CUSTOM_OPTION_VALUE) {
                          setCustomSpecies('');
                          const spObj = library.species.find(
                            (s) => s.name.toLowerCase() === val.toLowerCase(),
                          );
                          if (spObj?.speed) setSpeed(spObj.speed);
                        }
                      }}
                      className="h-9 flex-1 min-w-0 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm text-ink font-display focus:outline-none focus:ring-1 focus:ring-oxblood"
                    >
                      {speciesOptions.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                      <option value={CUSTOM_OPTION_VALUE}>+ Custom Species...</option>
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setSpeciesMenuOpen(true)}
                      title="Open Species Menu"
                      className="h-9 px-2 bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display shrink-0"
                    >
                      <Leaf className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Background Dropdown + Browse Menu + Custom Option */}
                <div className="sm:col-span-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
                      Background
                    </label>
                    <button
                      type="button"
                      onClick={() => setBackgroundMenuOpen(true)}
                      className="inline-flex items-center gap-1 text-[0.65rem] font-display text-oxblood-deep hover:underline"
                      title="Open full Background Menu to compare stats, feats, skills, tools & equipment"
                    >
                      <Compass className="h-3 w-3" /> Browse All
                    </button>
                  </div>
                  <div className="mt-1 flex gap-1">
                    <select
                      value={backgroundSelect}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBackgroundSelect(val);
                        setBgToolChoice('');
                        if (val !== CUSTOM_OPTION_VALUE) {
                          setCustomBackground('');
                        }
                      }}
                      className="h-9 flex-1 min-w-0 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm text-ink font-display focus:outline-none focus:ring-1 focus:ring-oxblood"
                    >
                      {backgroundOptions.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                      <option value={CUSTOM_OPTION_VALUE}>+ Custom Background...</option>
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setBackgroundMenuOpen(true)}
                      title="Open Background Menu"
                      className="h-9 px-2 bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display shrink-0"
                    >
                      <Compass className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Custom Species / Background inputs when "+ Custom..." is chosen */}
              {(speciesSelect === CUSTOM_OPTION_VALUE ||
                backgroundSelect === CUSTOM_OPTION_VALUE) && (
                <div className="grid gap-3 sm:grid-cols-2 rounded-sm border border-oxblood/30 bg-parchment-light/70 p-2.5">
                  {speciesSelect === CUSTOM_OPTION_VALUE && (
                    <div className="space-y-1">
                      <label className="text-[0.65rem] uppercase tracking-wider text-oxblood-deep font-semibold">
                        Custom Species Name
                      </label>
                      <Input
                        value={customSpecies}
                        onChange={(e) => setCustomSpecies(e.target.value)}
                        placeholder="e.g. Half-Dragon, Warforged, Fairy..."
                        className="h-8 text-sm bg-parchment-light border-ink/40"
                      />
                      <label className="flex items-center gap-1.5 text-[0.7rem] text-ink-faded cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={saveCustomSpeciesToLib}
                          onChange={(e) => setSaveCustomSpeciesToLib(e.target.checked)}
                          className="accent-oxblood"
                        />
                        Also save to Codex Library
                      </label>
                    </div>
                  )}

                  {backgroundSelect === CUSTOM_OPTION_VALUE && (
                    <div className="space-y-1">
                      <label className="text-[0.65rem] uppercase tracking-wider text-oxblood-deep font-semibold">
                        Custom Background Name
                      </label>
                      <Input
                        value={customBackground}
                        onChange={(e) => setCustomBackground(e.target.value)}
                        placeholder="e.g. Bounty Hunter, Gladiator, Outcast..."
                        className="h-8 text-sm bg-parchment-light border-ink/40"
                      />
                      <label className="flex items-center gap-1.5 text-[0.7rem] text-ink-faded cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={saveCustomBackgroundToLib}
                          onChange={(e) => setSaveCustomBackgroundToLib(e.target.checked)}
                          className="accent-oxblood"
                        />
                        Also save to Codex Library
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Full Species Traits & Lineage Chooser Card */}
              {selectedSpeciesEntry && selectedSpeciesEntry.features.length > 0 && (
                <div className="rounded-sm border border-ink/30 bg-parchment-light/85 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Leaf className="h-4 w-4 text-oxblood-deep" />
                      <span className="font-display text-sm font-semibold text-oxblood-deep">
                        {selectedSpeciesEntry.name} Species Traits
                      </span>
                      <span className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.2 font-display text-[0.62rem] text-ink">
                        Size: {selectedSpeciesEntry.size ?? 'Medium'} · Speed:{' '}
                        {selectedSpeciesEntry.speed ?? 30} ft
                        {selectedSpeciesEntry.darkvision
                          ? ` · Darkvision ${selectedSpeciesEntry.darkvision} ft`
                          : ''}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSpeciesMenuOpen(true)}
                      className="h-7 px-2.5 text-xs border-oxblood/50 bg-parchment text-oxblood-deep hover:bg-oxblood/10 font-display"
                    >
                      <Leaf className="mr-1 h-3 w-3" />
                      Compare All 10 Species
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {selectedSpeciesEntry.features.map((f) => {
                      const unlocked = (f.level ?? 1) <= Math.max(1, level);
                      return (
                        <span
                          key={f.id}
                          title={f.description}
                          className={cn(
                            'rounded-sm border px-2 py-0.5 font-display text-[0.65rem]',
                            unlocked
                              ? 'border-oxblood/35 bg-parchment text-ink font-semibold'
                              : 'border-ink/20 bg-parchment text-ink-faded opacity-75',
                          )}
                        >
                          {(f.level ?? 1) > 1 ? `L${f.level}: ` : ''}
                          {f.name}
                        </span>
                      );
                    })}
                  </div>

                  {/* Inline dropdowns for any Species feature that has options (e.g. Elven Lineage, Draconic Ancestry, Giant Ancestry, Keen Senses, Human Skillful/Versatile, Fiendish Legacy) */}
                  {selectedSpeciesEntry.features.some((f) => (f.options?.length ?? 0) > 0) && (
                    <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-ink/15">
                      {selectedSpeciesEntry.features
                        .filter((f) => (f.options?.length ?? 0) > 0)
                        .map((f) => {
                          const currentId = speciesOptionChoices[f.id]?.[0] ?? '';
                          return (
                            <div key={f.id} className="space-y-1">
                              <label className="text-[0.62rem] font-display uppercase tracking-wider text-oxblood-deep font-semibold block">
                                {f.optionPrompt ?? f.name}
                              </label>
                              <select
                                value={currentId}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSpeciesOptionChoices((prev) => ({
                                    ...prev,
                                    [f.id]: val ? [val] : [],
                                  }));
                                  if (val) {
                                    const opt = f.options?.find((o) => o.id === val);
                                    if (opt?.skillProficiencies?.length) {
                                      setSkills((prev) => {
                                        const next = { ...prev };
                                        for (const skId of opt.skillProficiencies!) {
                                          if (!next[skId] || next[skId] === 'none') {
                                            next[skId] = 'prof';
                                          }
                                        }
                                        return next;
                                      });
                                    }
                                  }
                                }}
                                className="h-8 w-full rounded-sm border border-ink/40 bg-parchment px-2 text-xs font-display text-ink focus:outline-none focus:ring-1 focus:ring-oxblood"
                              >
                                <option value="">— Choose {f.name} option —</option>
                                {f.options!.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {/* Full Background Breakdown & Starting Equipment Choice Card */}
              {selectedBackgroundEntry && (
                <div className="rounded-sm border border-ink/30 bg-parchment-light/85 p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Compass className="h-4 w-4 text-oxblood-deep" />
                      <span className="font-display text-sm font-semibold text-oxblood-deep">
                        {selectedBackgroundEntry.name} Background Grants
                      </span>
                      {bgRule.abilities.length > 0 && (
                        <span className="rounded-sm border border-forest/40 bg-forest/15 px-1.5 py-0.2 font-display text-[0.62rem] font-semibold text-forest">
                          Stats: {bgRule.abilities.map((a) => a.toUpperCase()).join(' / ')}
                        </span>
                      )}
                      {selectedBackgroundEntry.featName && (
                        <span className="rounded-sm border border-oxblood/35 bg-oxblood/10 px-1.5 py-0.2 font-display text-[0.62rem] font-semibold text-oxblood-deep">
                          Feat: {selectedBackgroundEntry.featName}
                        </span>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setBackgroundMenuOpen(true)}
                      className="h-7 px-2.5 text-xs border-oxblood/50 bg-parchment text-oxblood-deep hover:bg-oxblood/10 font-display"
                    >
                      <Compass className="mr-1 h-3 w-3" />
                      Compare All 16 Backgrounds
                    </Button>
                  </div>

                  {selectedBackgroundEntry.description && (
                    <p className="text-xs italic text-ink-faded leading-relaxed">
                      {selectedBackgroundEntry.description}
                    </p>
                  )}

                  {/* 4-Pill / Grid Summary of Ability Scores, Skills, Tool Proficiency, and Origin Feat */}
                  <div className="grid gap-2 sm:grid-cols-3 text-xs pt-0.5">
                    {/* Ability Scores */}
                    <div className="rounded-sm border border-forest/30 bg-forest/5 p-2 space-y-1">
                      <div className="font-display text-[0.62rem] uppercase tracking-wider text-forest font-semibold flex items-center gap-1">
                        <Sparkles className="h-3 w-3" /> Ability Scores (+2/+1 or +1/+1/+1)
                      </div>
                      <div className="font-display text-ink font-semibold">
                        {bgRule.abilities.length > 0
                          ? bgRule.abilities.map((a) => ABILITY_NAMES[a]).join(', ')
                          : 'Any 3 Abilities'}
                      </div>
                    </div>

                    {/* Skill Proficiencies */}
                    <div className="rounded-sm border border-ink/25 bg-parchment p-2 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-[0.62rem] uppercase tracking-wider text-oxblood-deep font-semibold flex items-center gap-1">
                          <BookOpen className="h-3 w-3" /> Skill Proficiencies
                        </span>
                        {bgRule.skills.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSkills((prev) => {
                                const next = { ...prev };
                                for (const skId of bgRule.skills) {
                                  if (!next[skId] || next[skId] === 'none') {
                                    next[skId] = 'prof';
                                  }
                                }
                                return next;
                              });
                            }}
                            className="text-[0.6rem] font-display font-semibold text-forest hover:underline"
                            title="Mark these background skills as Proficient below"
                          >
                            + Apply Skills
                          </button>
                        )}
                      </div>
                      <div className="font-display text-ink font-semibold">
                        {bgRule.skills.length > 0
                          ? bgRule.skills.map(skillNameById).join(' and ')
                          : 'None fixed'}
                        {bgRule.extraAnySkills ? (
                          <span className="block text-[0.65rem] font-normal text-ink-faded">
                            + {bgRule.extraAnySkills} any skills/tools (Skilled)
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Tool Proficiency */}
                    <div className="rounded-sm border border-ink/25 bg-parchment p-2 space-y-1">
                      <div className="font-display text-[0.62rem] uppercase tracking-wider text-royal font-semibold flex items-center gap-1">
                        <Hammer className="h-3 w-3" /> Tool Proficiency
                      </div>
                      <div className="font-display text-ink font-semibold">
                        {selectedBackgroundEntry.toolProficiency ?? 'None'}
                      </div>
                      {bgToolOptions.length > 0 && (
                        <select
                          value={resolvedBgTool ?? bgToolOptions[0]}
                          onChange={(e) => setBgToolChoice(e.target.value)}
                          className="mt-1 h-7 w-full rounded-sm border border-ink/40 bg-parchment-light px-1.5 text-xs font-display text-ink focus:outline-none focus:ring-1 focus:ring-oxblood"
                        >
                          {bgToolOptions.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {/* Origin Feat Description */}
                  {selectedBackgroundEntry.features.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-sm border border-oxblood/25 bg-parchment p-2 text-xs space-y-1"
                    >
                      <div className="font-display font-semibold text-oxblood-deep flex items-center gap-1.5">
                        <Wand2 className="h-3 w-3" />
                        <span>{f.name}</span>
                      </div>
                      <div className="text-[0.72rem] text-ink-faded whitespace-pre-wrap leading-snug">
                        <KeywordText text={f.description} />
                      </div>
                    </div>
                  ))}

                  {/* Starting Equipment Choice: Option A (Equipment + GP) vs Option B (50 GP) */}
                  {(selectedBackgroundEntry.equipmentOptionA ||
                    selectedBackgroundEntry.equipmentOptionB) && (
                    <div className="space-y-1.5 pt-1 border-t border-ink/15">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-[0.68rem] uppercase tracking-wider text-oxblood-deep font-semibold flex items-center gap-1">
                          <Backpack className="h-3.5 w-3.5" />
                          Background Equipment: Choose Option A or Option B
                        </span>
                        {isEdit && (
                          <button
                            type="button"
                            onClick={() => setBgEquipmentChoice('keep')}
                            className={cn(
                              'rounded-sm border px-2 py-0.5 text-[0.62rem] font-display transition-colors',
                              bgEquipmentChoice === 'keep'
                                ? 'border-ink bg-ink text-parchment-light'
                                : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink',
                            )}
                          >
                            Keep Current Inventory Unchanged
                          </button>
                        )}
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {/* Option A */}
                        {selectedBackgroundEntry.equipmentOptionA && (
                          <button
                            type="button"
                            onClick={() => setBgEquipmentChoice('A')}
                            className={cn(
                              'rounded-sm border p-2.5 text-left transition-all space-y-1.5',
                              bgEquipmentChoice === 'A'
                                ? 'border-oxblood bg-oxblood/10 ring-1 ring-oxblood/40'
                                : 'border-ink/25 bg-parchment hover:bg-secondary/60',
                            )}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-display text-xs font-semibold text-ink flex items-center gap-1.5">
                                <span
                                  className={cn(
                                    'inline-flex h-4 w-4 items-center justify-center rounded-full text-[0.62rem] font-bold',
                                    bgEquipmentChoice === 'A'
                                      ? 'bg-oxblood text-primary-foreground'
                                      : 'border border-ink/40 text-ink-faded',
                                  )}
                                >
                                  A
                                </span>
                                Equipment Package + {selectedBackgroundEntry.equipmentOptionA.gp} GP
                              </span>
                              {bgEquipmentChoice === 'A' && (
                                <span className="rounded-sm bg-oxblood px-1.5 py-0.2 font-display text-[0.58rem] uppercase text-primary-foreground">
                                  Selected
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {selectedBackgroundEntry.equipmentOptionA.items.map((it, idx) => {
                                const itemName =
                                  it.useChosenTool && resolvedBgTool ? resolvedBgTool : it.name;
                                return (
                                  <span
                                    key={`${it.name}-${idx}`}
                                    className={cn(
                                      'inline-flex items-center gap-0.5 rounded-sm border px-1.5 py-0.2 text-[0.62rem] font-display',
                                      it.weapon
                                        ? 'border-oxblood/40 bg-parchment-light text-oxblood-deep font-semibold'
                                        : 'border-ink/25 bg-parchment-light text-ink',
                                    )}
                                  >
                                    {it.weapon && <Swords className="h-2.5 w-2.5" />}
                                    {it.qty > 1 ? `${it.qty}× ` : ''}
                                    {itemName}
                                  </span>
                                );
                              })}
                              <span className="inline-flex items-center gap-0.5 rounded-sm border border-amber-700/40 bg-gold/25 px-1.5 py-0.2 text-[0.62rem] font-display font-bold text-ink">
                                <Coins className="h-2.5 w-2.5 text-amber-800" />
                                {selectedBackgroundEntry.equipmentOptionA.gp} GP
                              </span>
                            </div>
                          </button>
                        )}

                        {/* Option B */}
                        <button
                          type="button"
                          onClick={() => setBgEquipmentChoice('B')}
                          className={cn(
                            'rounded-sm border p-2.5 text-left transition-all space-y-1.5 flex flex-col justify-between',
                            bgEquipmentChoice === 'B'
                              ? 'border-oxblood bg-oxblood/10 ring-1 ring-oxblood/40'
                              : 'border-ink/25 bg-parchment hover:bg-secondary/60',
                          )}
                        >
                          <div className="flex items-center justify-between gap-1.5 w-full">
                            <span className="font-display text-xs font-semibold text-ink flex items-center gap-1.5">
                              <span
                                className={cn(
                                  'inline-flex h-4 w-4 items-center justify-center rounded-full text-[0.62rem] font-bold',
                                  bgEquipmentChoice === 'B'
                                    ? 'bg-oxblood text-primary-foreground'
                                    : 'border border-ink/40 text-ink-faded',
                                )}
                              >
                                B
                              </span>
                              Starting Gold ({selectedBackgroundEntry.equipmentOptionB?.gp ?? 50} GP)
                            </span>
                            {bgEquipmentChoice === 'B' && (
                              <span className="rounded-sm bg-oxblood px-1.5 py-0.2 font-display text-[0.58rem] uppercase text-primary-foreground">
                                Selected
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-sm border border-amber-700/40 bg-gold/30 px-2 py-0.5 text-xs font-display font-bold text-ink">
                              <Coins className="h-3 w-3 text-amber-800" />
                              {selectedBackgroundEntry.equipmentOptionB?.gp ?? 50} GP
                            </span>
                            <span className="text-[0.65rem] italic text-ink-faded">
                              Take pure gold instead of starting background gear
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Class Grid */}
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                  <div className="flex items-center gap-2">
                    <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
                      Class
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setClassMenuMode('browse');
                        setClassMenuOpen(true);
                      }}
                      className="inline-flex items-center gap-1 text-[0.65rem] font-display text-oxblood-deep hover:underline"
                    >
                      <Swords className="h-3 w-3" /> Browse &amp; Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setClassMenuMode('create');
                        setClassMenuOpen(true);
                      }}
                      className="inline-flex items-center gap-0.5 rounded-sm border border-oxblood/45 bg-oxblood/10 px-1.5 py-0.2 text-[0.65rem] font-display text-oxblood-deep hover:bg-oxblood/20"
                    >
                      <Plus className="h-3 w-3" /> Create Custom Class
                    </button>
                  </div>
                  {selectedClass && (
                    <span className="text-xs italic text-ink-faded">
                      Hit Die: <strong className="text-ink font-display">d{selectedClass.hitDie}</strong> · Saves:{' '}
                      <strong className="text-ink uppercase font-display">
                        {selectedClass.saves.join(', ')}
                      </strong>
                      {selectedClass.caster !== 'none' && (
                        <>
                          {' '}
                          · <span className="capitalize text-oxblood-deep">{selectedClass.caster} caster</span>
                        </>
                      )}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
                  {availableClasses.map((cl) => {
                    const active = cl.id === classId;
                    return (
                      <button
                        key={cl.id}
                        type="button"
                        onClick={() => handleSelectClass(cl.id)}
                        className={cn(
                          'rounded-sm border px-2.5 py-1.5 text-left transition-all',
                          active
                            ? 'border-oxblood bg-oxblood text-primary-foreground shadow-sm'
                            : 'border-ink/30 bg-parchment-light text-ink hover:bg-secondary',
                        )}
                      >
                        <div className="font-display text-sm leading-tight truncate">{cl.name}</div>
                        <div
                          className={cn(
                            'text-[0.6rem] uppercase tracking-wider mt-0.5',
                            active ? 'text-primary-foreground/80' : 'text-ink-faded',
                          )}
                        >
                          d{cl.hitDie} · {(cl.primaryAbility ?? []).join('/').toUpperCase()}
                        </div>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setClassMenuMode('create');
                      setClassMenuOpen(true);
                    }}
                    className="rounded-sm border border-dashed border-oxblood/60 bg-oxblood/5 px-2.5 py-1.5 text-left transition-all hover:bg-oxblood/15 flex flex-col justify-center"
                  >
                    <div className="font-display text-sm leading-tight text-oxblood-deep flex items-center gap-1">
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Custom Class</span>
                    </div>
                    <div className="text-[0.6rem] uppercase tracking-wider mt-0.5 text-ink-faded">
                      Create Homebrew
                    </div>
                  </button>
                </div>
              </div>

              {/* Subclass picker (available at any level, highlighted at Level 3+) */}
              {selectedClass && (
                <div
                  className={cn(
                    'rounded-sm border p-2.5 transition-all space-y-2',
                    level >= 3 && !subclassId
                      ? 'border-oxblood/60 bg-oxblood/5'
                      : 'border-ink/25 bg-parchment-light/60',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-display uppercase tracking-wider text-oxblood-deep">
                        {selectedClass.name} Subclass
                      </label>
                      {level >= 3 && !subclassId && (
                        <span className="rounded-sm bg-oxblood px-1.5 py-0.5 font-display text-[0.6rem] uppercase tracking-wider text-primary-foreground">
                          Unlocked at Level 3 — Choose Subclass
                        </span>
                      )}
                      {level < 3 && (
                        <span className="text-[0.65rem] italic text-ink-faded">
                          (Unlocks at Level 3 in 2024 rules — you can pre-select or choose later)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <select
                        value={subclassId}
                        onChange={(e) => {
                          setSubclassId(e.target.value);
                          if (e.target.value !== CUSTOM_OPTION_VALUE) {
                            setCustomSubclassName('');
                          }
                        }}
                        className="h-8 min-w-[200px] rounded-sm border border-ink/40 bg-parchment-light px-2 text-xs font-display text-ink focus:outline-none focus:ring-1 focus:ring-oxblood"
                      >
                        <option value="">— None / Choose later —</option>
                        {(selectedClass.subclasses ?? []).map((sb) => (
                          <option key={sb.id} value={sb.id}>
                            {sb.name}
                          </option>
                        ))}
                        <option value={CUSTOM_OPTION_VALUE}>+ Custom Subclass...</option>
                      </select>
                      {(selectedClass.subclasses?.length ?? 0) > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setSubclassMenuOpen(true)}
                          className="h-8 px-2.5 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
                        >
                          <Shield className="mr-1 h-3 w-3" />
                          Open Subclass Menu
                        </Button>
                      )}
                    </div>
                  </div>

                  {subclassId === CUSTOM_OPTION_VALUE && (
                    <div className="flex items-center gap-2 pt-1">
                      <Input
                        value={customSubclassName}
                        onChange={(e) => setCustomSubclassName(e.target.value)}
                        placeholder={`Custom ${selectedClass.name} subclass name...`}
                        className="h-8 text-xs bg-parchment-light border-ink/40"
                      />
                      <span className="text-[0.65rem] italic text-ink-faded shrink-0">
                        Saved to {selectedClass.name} in Codex Library
                      </span>
                    </div>
                  )}

                  {subclassId &&
                    subclassId !== CUSTOM_OPTION_VALUE &&
                    (() => {
                      const sub = selectedClass.subclasses?.find((s) => s.id === subclassId);
                      if (!sub) return null;
                      return (
                        <div className="text-[0.7rem] text-ink-faded space-y-1 border-t border-ink/15 pt-1.5">
                          {sub.description && <p className="italic">{sub.description}</p>}
                          {sub.features.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {sub.features.map((f) => {
                                const unlocked = (f.level ?? 3) <= level;
                                return (
                                  <span
                                    key={f.id}
                                    className={cn(
                                      ' rounded-sm border px-1.5 py-0.5 font-display text-[0.6rem]',
                                      unlocked
                                        ? 'border-oxblood/40 bg-oxblood/10 text-oxblood-deep font-semibold'
                                        : 'border-ink/20 bg-parchment text-ink-faded opacity-70',
                                    )}
                                  >
                                    L{f.level ?? 3}: {f.name}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                </div>
              )}
            </div>
          </section>

          {/* 2. Ability Scores (Point Buy / Standard Array / Roll 4d6 & Origin Bonus Guidance) */}
          <section className="parchment-panel rounded-md p-3.5">
            <div className="relative z-10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm text-oxblood-deep">Ability Scores</h3>
                  <p className="text-[0.65rem] text-ink-faded">
                    ★ Class Primary ({(selectedClass?.primaryAbility ?? []).map((a) => a.toUpperCase()).join('/')})
                    {bgRule.abilities.length > 0 && (
                      <>
                        {' '}· <span className="text-forest font-semibold">BG</span> {effectiveBackground} Ability Options ({bgRule.abilities.map((a) => a.toUpperCase()).join(', ')})
                      </>
                    )}
                    {' '}· ● Proficient Save
                  </p>
                </div>

                {/* Mode Switcher */}
                <div className="flex flex-wrap items-center gap-1 rounded-sm border border-ink/30 bg-parchment-dark/30 p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setStatMode('pointbuy');
                      setBaseAbilities((prev) => {
                        const next = { ...prev };
                        for (const k of ABILITY_KEYS) {
                          next[k] = Math.max(POINT_BUY_MIN, Math.min(POINT_BUY_MAX, next[k]));
                        }
                        return next;
                      });
                    }}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-display transition-colors',
                      statMode === 'pointbuy'
                        ? 'bg-oxblood text-primary-foreground shadow-sm'
                        : 'text-ink-faded hover:text-ink',
                    )}
                  >
                    <Calculator className="h-3 w-3" /> Point Buy (27)
                  </button>
                  <button
                    type="button"
                    onClick={handleEnterStandardArray}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-display transition-colors',
                      statMode === 'standard'
                        ? 'bg-oxblood text-primary-foreground shadow-sm'
                        : 'text-ink-faded hover:text-ink',
                    )}
                  >
                    <Wand2 className="h-3 w-3" /> Standard Array
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatMode('manual')}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-display transition-colors',
                      statMode === 'manual'
                        ? 'bg-oxblood text-primary-foreground shadow-sm'
                        : 'text-ink-faded hover:text-ink',
                    )}
                  >
                    <Sliders className="h-3 w-3" /> Roll / Manual
                  </button>
                </div>
              </div>

              {/* Point Buy Pool + Background/Origin Bonus Pool Banner */}
              <div className="rounded-sm border border-ink/25 bg-parchment-light/80 px-3 py-2 space-y-1.5">
                {statMode === 'pointbuy' && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-display uppercase tracking-wider text-ink-faded">
                        Point Buy Pool:
                      </span>
                      <span
                        className={cn(
                          'rounded-sm px-2 py-0.5 font-display text-xs font-bold',
                          pointsRemaining === 0 && 'bg-forest/15 text-forest border border-forest/40',
                          pointsRemaining > 0 && 'bg-oxblood/15 text-oxblood-deep border border-oxblood/40',
                          pointsRemaining < 0 && 'bg-amber-500/20 text-amber-900 border border-amber-700/40',
                        )}
                      >
                        {pointsRemaining >= 0
                          ? `${pointsRemaining} / ${POINT_BUY_BUDGET} pts left to spend`
                          : `${Math.abs(pointsRemaining)} pts over budget (allowed)`}
                      </span>
                      <span className="text-[0.65rem] text-ink-faded">
                        (8–13: 1 pt/step · 14–15: 2 pts/step)
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handlePointBuyReset8}
                      className="h-6 px-2 text-[0.68rem] border-ink/30 bg-parchment-light hover:bg-secondary"
                      title="Reset base scores to 8"
                    >
                      <RotateCcw className="mr-1 h-2.5 w-2.5" /> Reset Base to 8s
                    </Button>
                  </div>
                )}

                {statMode === 'standard' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-ink-faded">
                      Standard Array (<strong className="text-ink font-display">15, 14, 13, 12, 10, 8</strong>) — choose which stat gets each score below.
                    </span>
                  </div>
                )}

                {statMode === 'manual' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-ink-faded">
                      Roll <strong className="text-ink font-display">4d6 drop lowest</strong> or type any custom score (1–30).
                    </span>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleRollAbilities}
                        className="h-6 px-2.5 text-[0.7rem] border-oxblood/50 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10"
                      >
                        <Dices className="mr-1 h-3 w-3" /> Roll 4d6 Drop Lowest
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleResetAbilities}
                        className="h-6 px-2 text-[0.7rem] border-ink/30 bg-parchment-light hover:bg-secondary"
                      >
                        <RotateCcw className="mr-1 h-2.5 w-2.5" /> Reset All to 10s
                      </Button>
                    </div>
                  </div>
                )}

                {/* Background / Origin Ability Score Bonus (+2/+1 or +1/+1/+1 = 3 pts) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-ink/15 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display uppercase tracking-wider text-ink-faded text-[0.7rem]">
                      Origin / Background Bonus (+2/+1 or +1/+1/+1):
                    </span>
                    <span
                      className={cn(
                        'rounded-sm px-2 py-0.5 font-display text-xs font-bold',
                        originBonusRemaining === 0 && 'bg-forest/15 text-forest border border-forest/40',
                        originBonusRemaining > 0 && 'bg-oxblood/15 text-oxblood-deep border border-oxblood/40',
                        originBonusRemaining < 0 && 'bg-amber-500/20 text-amber-900 border border-amber-700/40',
                      )}
                    >
                      {originBonusRemaining >= 0
                        ? `${originBonusRemaining} / ${ORIGIN_BONUS_BUDGET} bonus pts left`
                        : `${Math.abs(originBonusRemaining)} bonus pts over (allowed)`}
                    </span>
                    {bgRule.abilities.length > 0 ? (
                      <span className="text-[0.68rem] text-ink-faded">
                        {effectiveBackground} options:{' '}
                        <strong className="text-forest uppercase">
                          {bgRule.abilities.join(', ')}
                        </strong>{' '}
                        (or assign to any stat)
                      </span>
                    ) : (
                      <span className="text-[0.68rem] text-ink-faded">
                        Assign +2/+1 or +1/+1/+1 to any abilities
                      </span>
                    )}
                  </div>
                  {originBonusSpent > 0 && (
                    <button
                      type="button"
                      onClick={() => setOriginBonuses({ ...ZERO_BONUSES })}
                      className="text-[0.68rem] text-ink-faded hover:text-ink underline"
                    >
                      Clear bonuses
                    </button>
                  )}
                </div>
              </div>

              {/* 6 Ability Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                {ABILITY_KEYS.map((k) => {
                  const baseScore = baseAbilities[k];
                  const bonus = originBonuses[k] ?? 0;
                  const totalScore = finalAbilities[k];
                  const mod = abilityMod(totalScore);
                  const isPrimary = selectedClass?.primaryAbility?.includes(k);
                  const isBgOption = bgRule.abilities.includes(k);
                  const isSave = selectedClass?.saves?.includes(k);
                  const ptCost = getScorePointCost(baseScore);
                  const nextPtStepCost =
                    baseScore < POINT_BUY_MAX ? getScorePointCost(baseScore + 1) - ptCost : 0;

                  return (
                    <div
                      key={k}
                      className={cn(
                        'stat-block rounded-sm p-2 text-center transition-colors flex flex-col justify-between',
                        isPrimary && 'ring-1 ring-oxblood/60 bg-oxblood/5',
                        !isPrimary && isBgOption && 'ring-1 ring-forest/50 bg-forest/5',
                      )}
                    >
                      <div className="flex items-center justify-center gap-1 text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold flex-wrap">
                        {isSave && (
                          <span
                            className="inline-block h-1.5 w-1.5 rounded-full bg-oxblood"
                            title="Proficient Saving Throw"
                          />
                        )}
                        <span>{k}</span>
                        {isPrimary && (
                          <span className="text-oxblood-deep" title={`${selectedClass?.name} Primary Ability`}>
                            ★
                          </span>
                        )}
                        {isBgOption && (
                          <span
                            className="rounded-sm bg-forest/15 border border-forest/40 px-1 text-[0.52rem] font-bold text-forest"
                            title={`Granted option from ${effectiveBackground} background`}
                          >
                            BG
                          </span>
                        )}
                      </div>

                      <div className="my-0.5">
                        <div className="font-display text-2xl text-ink leading-tight">
                          {formatMod(mod)}
                        </div>
                        <div className="text-[0.65rem] font-display text-ink-faded">
                          Total: <strong className="text-ink">{totalScore}</strong>
                          {bonus > 0 && (
                            <span className="text-forest ml-0.5">
                              ({baseScore}+{bonus})
                            </span>
                          )}
                        </div>
                      </div>

                      {statMode === 'pointbuy' ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              disabled={baseScore <= POINT_BUY_MIN}
                              onClick={() => stepPointBuyScore(k, -1)}
                              className="h-6 w-6 rounded-sm border border-ink/30 bg-parchment-light text-xs font-display hover:bg-secondary disabled:opacity-35 disabled:pointer-events-none"
                              title="Decrease base score"
                            >
                              −
                            </button>
                            <span className="inline-flex h-6 w-8 items-center justify-center rounded-sm border border-ink/40 bg-parchment-light font-display text-xs text-ink">
                              {baseScore}
                            </span>
                            <button
                              type="button"
                              disabled={baseScore >= POINT_BUY_MAX}
                              onClick={() => stepPointBuyScore(k, 1)}
                              className="h-6 w-6 rounded-sm border border-ink/30 bg-parchment-light text-xs font-display hover:bg-secondary disabled:opacity-35 disabled:pointer-events-none"
                              title={
                                baseScore >= POINT_BUY_MAX
                                  ? 'Max Point Buy base score is 15'
                                  : `Costs ${nextPtStepCost} pt${nextPtStepCost === 1 ? '' : 's'}`
                              }
                            >
                              +
                            </button>
                          </div>
                          <div className="flex items-center justify-between px-0.5 text-[0.58rem] text-ink-faded">
                            <span className="truncate">{ABILITY_NAMES[k]}</span>
                            <span className="font-mono font-semibold text-oxblood-deep">
                              {ptCost}pt
                            </span>
                          </div>
                        </div>
                      ) : statMode === 'standard' ? (
                        <div>
                          <select
                            value={STANDARD_ARRAY.includes(baseScore) ? baseScore : 10}
                            onChange={(e) => swapStandardArrayScore(k, parseInt(e.target.value, 10))}
                            className="h-6 w-full rounded-sm border border-ink/40 bg-parchment-light px-1 text-center font-display text-xs text-ink"
                          >
                            {STANDARD_ARRAY.map((val) => (
                              <option key={val} value={val}>
                                {val}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => setAbilityScore(k, baseScore - 1)}
                              className="h-6 w-5 rounded-sm border border-ink/30 bg-parchment-light text-xs font-display hover:bg-secondary"
                            >
                              −
                            </button>
                            <Input
                              type="number"
                              min={1}
                              max={30}
                              value={baseScore}
                              onChange={(e) =>
                                setAbilityScore(k, parseInt(e.target.value || '10', 10))
                              }
                              className="h-6 w-10 px-1 text-center font-display text-xs bg-parchment-light border-ink/40"
                            />
                            <button
                              type="button"
                              onClick={() => setAbilityScore(k, baseScore + 1)}
                              className="h-6 w-5 rounded-sm border border-ink/30 bg-parchment-light text-xs font-display hover:bg-secondary"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Origin Bonus (+0 / +1 / +2) */}
                      <div className="mt-1.5 pt-1 border-t border-ink/15 flex items-center justify-between gap-1 text-[0.6rem]">
                        <span className={cn('text-ink-faded', isBgOption && 'text-forest font-semibold')}>
                          Bonus:
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={bonus <= 0}
                            onClick={() => stepOriginBonus(k, -1)}
                            className="h-4 w-4 rounded border border-ink/30 bg-parchment-light leading-none hover:bg-secondary disabled:opacity-30"
                          >
                            −
                          </button>
                          <span
                            className={cn(
                              'w-5 text-center font-display font-bold',
                              bonus > 0 ? 'text-forest' : 'text-ink-faded',
                            )}
                          >
                            +{bonus}
                          </span>
                          <button
                            type="button"
                            disabled={bonus >= 3}
                            onClick={() => stepOriginBonus(k, 1)}
                            className="h-4 w-4 rounded border border-ink/30 bg-parchment-light leading-none hover:bg-secondary disabled:opacity-30"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Skill Proficiencies & Origin/Class Options Breakdown */}
          <section className="parchment-panel rounded-md p-3.5">
            <div className="relative z-10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-sm text-oxblood-deep">
                    Skill Proficiencies
                  </h3>
                  {skillAllocationSummary.totalLeft > 0 ? (
                    <span className="rounded-sm bg-oxblood px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider text-primary-foreground">
                      {skillAllocationSummary.totalLeft} Left to Choose
                    </span>
                  ) : (
                    <span className="rounded-sm border border-forest/50 bg-forest/15 px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider text-forest">
                      {skillAllocationSummary.selectedCount} / {skillAllocationSummary.totalGranted} Chosen
                    </span>
                  )}
                  {skillAllocationSummary.expRule > 0 && (
                    <span
                      className={cn(
                        'rounded-sm border px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider',
                        skillAllocationSummary.expLeft > 0
                          ? 'border-gold bg-gold/25 text-ink'
                          : 'border-forest/50 bg-forest/15 text-forest',
                      )}
                    >
                      Expertise: {skillAllocationSummary.expLeft > 0 ? `${skillAllocationSummary.expLeft} left` : `${skillAllocationSummary.expChosenCount}/${skillAllocationSummary.expRule}`}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[0.65rem] italic text-ink-faded hidden sm:inline">
                    Click once for Proficient, twice for Expertise (you may pick any skills freely)
                  </span>
                  {skillAllocationSummary.selectedCount > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSkills({})}
                      className="h-6 px-2 text-[0.68rem] border-ink/30 bg-parchment-light hover:bg-secondary"
                    >
                      Clear Skills
                    </Button>
                  )}
                </div>
              </div>

              {/* Breakdown of Skill Options Granted by Background, Class, and Species */}
              <div className="rounded-sm border border-ink/25 bg-parchment-light/80 p-2.5 space-y-1.5 text-xs">
                {/* Background Skill Options */}
                {bgRule.skills.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="rounded-sm bg-forest/15 border border-forest/40 px-1.5 py-0.2 text-[0.62rem] font-bold uppercase text-forest mr-1.5">
                        BG · {effectiveBackground}
                      </span>
                      <span className="text-ink-faded">
                        Grants <strong className="text-ink">{bgRule.skills.length}</strong>:{' '}
                        <strong className="text-ink">
                          {bgRule.skills.map(skillNameById).join(', ')}
                        </strong>
                      </span>
                    </div>
                    <span
                      className={cn(
                        'text-[0.68rem] font-semibold',
                        skillAllocationSummary.bgLeft > 0 ? 'text-oxblood-deep' : 'text-forest',
                      )}
                    >
                      {skillAllocationSummary.bgLeft > 0
                        ? `${skillAllocationSummary.bgLeft} left to choose`
                        : `${skillAllocationSummary.bgChosen.length} / ${bgRule.skills.length} chosen`}
                    </span>
                  </div>
                )}

                {/* Class Skill Options */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-1.5 py-0.2 text-[0.62rem] font-bold uppercase text-oxblood-deep mr-1.5">
                      Class · {selectedClass?.name}
                    </span>
                    <span className="text-ink-faded">
                      Choose <strong className="text-ink">{classSkillRule.count}</strong> from:{' '}
                      <strong className="text-ink">
                        {classSkillRule.options === 'any'
                          ? 'Any skill'
                          : classSkillRule.options.map(skillNameById).join(', ')}
                      </strong>
                    </span>
                  </div>
                  <span
                    className={cn(
                      'text-[0.68rem] font-semibold flex-shrink-0',
                      skillAllocationSummary.clsLeft > 0 ? 'text-oxblood-deep' : 'text-forest',
                    )}
                  >
                    {skillAllocationSummary.clsLeft > 0
                      ? `${skillAllocationSummary.clsLeft} left to choose`
                      : `${skillAllocationSummary.clsChosen.length} / ${classSkillRule.count} chosen`}
                  </span>
                </div>

                {/* Species Skill Options (e.g. Human or Elf) */}
                {speciesSkillRule && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="rounded-sm bg-royal/15 border border-royal/40 px-1.5 py-0.2 text-[0.62rem] font-bold uppercase text-royal mr-1.5">
                        Species · {effectiveSpecies}
                      </span>
                      <span className="text-ink-faded">
                        {speciesSkillRule.label}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'text-[0.68rem] font-semibold flex-shrink-0',
                        skillAllocationSummary.spLeft > 0 ? 'text-oxblood-deep' : 'text-forest',
                      )}
                    >
                      {skillAllocationSummary.spLeft > 0
                        ? `${skillAllocationSummary.spLeft} left to choose`
                        : `${skillAllocationSummary.spChosen.length} / ${speciesSkillRule.count} chosen`}
                    </span>
                  </div>
                )}

                {/* Skilled Origin Feat Bonus Skills (Charlatan / Noble / Scribe) */}
                {skillAllocationSummary.skilledQuota > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="rounded-sm bg-gold/25 border border-ink/30 px-1.5 py-0.2 text-[0.62rem] font-bold uppercase text-ink mr-1.5">
                        Origin Feat · Skilled
                      </span>
                      <span className="text-ink-faded">
                        Choose up to <strong className="text-ink">{skillAllocationSummary.skilledQuota}</strong> additional skills or tools from <strong className="text-ink">Any skill</strong>
                      </span>
                    </div>
                    <span
                      className={cn(
                        'text-[0.68rem] font-semibold flex-shrink-0',
                        skillAllocationSummary.skilledLeft > 0 ? 'text-oxblood-deep' : 'text-forest',
                      )}
                    >
                      {skillAllocationSummary.skilledLeft > 0
                        ? `${skillAllocationSummary.skilledLeft} left to choose`
                        : `${skillAllocationSummary.skilledChosen.length} / ${skillAllocationSummary.skilledQuota} chosen`}
                    </span>
                  </div>
                )}
              </div>

              {/* 18 Skills Grid with Source Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
                {SKILLS.map((s) => {
                  const lvl = skills[s.id] ?? 'none';
                  const bonus = skillBonus(finalAbilities, lvl, s.ability, pb);
                  const isBgSkill = bgRule.skills.includes(s.id);
                  const isClassSkill =
                    classSkillRule.options === 'any' || classSkillRule.options.includes(s.id);
                  const isSpeciesSkill =
                    speciesSkillRule &&
                    (speciesSkillRule.options === 'any' || speciesSkillRule.options.includes(s.id));
                  const isHighlightedOption = isBgSkill || isClassSkill || Boolean(isSpeciesSkill);

                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => cycleSkill(s.id)}
                      className={cn(
                        'flex flex-col justify-between gap-0.5 rounded-sm border px-2 py-1 text-left text-xs transition-colors',
                        lvl === 'prof' && 'border-oxblood bg-oxblood/15 text-ink font-semibold',
                        lvl === 'expert' &&
                          'border-gold bg-gold/25 text-ink font-semibold ring-1 ring-oxblood/50',
                        lvl === 'none' &&
                          isHighlightedOption &&
                          'border-ink/40 bg-parchment-light text-ink hover:bg-secondary',
                        lvl === 'none' &&
                          !isHighlightedOption &&
                          'border-ink/20 bg-parchment-light/50 text-ink-faded hover:bg-secondary',
                      )}
                      title={`${s.name} (${s.ability.toUpperCase()}) — click to cycle None / Proficient / Expertise`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span className="truncate flex items-center gap-1">
                          <span
                            className={cn(
                              'inline-block h-2 w-2 shrink-0 rounded-full border border-ink/60',
                              lvl === 'prof' && 'bg-oxblood border-oxblood',
                              lvl === 'expert' && 'bg-gold border-oxblood',
                            )}
                          />
                          <span className="truncate">{s.name}</span>
                        </span>
                        <span className="font-display text-xs text-ink shrink-0">
                          {formatMod(bonus)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 flex-wrap min-h-[14px]">
                        <span className="text-[0.55rem] uppercase text-ink-faded">{s.ability}</span>
                        {isBgSkill && (
                          <span className="rounded-sm bg-forest/15 border border-forest/40 px-1 text-[0.5rem] font-bold uppercase text-forest">
                            BG
                          </span>
                        )}
                        {isClassSkill && (
                          <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-1 text-[0.5rem] font-bold uppercase text-oxblood-deep">
                            { classSkillRule.options === 'any' ? 'Class (Any)' : 'Class' }
                          </span>
                        )}
                        {isSpeciesSkill && (
                          <span className="rounded-sm bg-royal/15 border border-royal/40 px-1 text-[0.5rem] font-bold uppercase text-royal">
                            {speciesSkillRule?.options === 'any' ? 'Species (Any)' : 'Species'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4. Derived Combat Preview & Quick Overrides */}
          <section className="parchment-panel rounded-md p-3">
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <div className="flex items-center gap-1.5">
                  <Heart className="h-4 w-4 text-oxblood-deep" />
                  <span className="text-xs uppercase tracking-wider text-ink-faded">Max HP:</span>
                  <span className="font-display text-lg text-ink">{calculatedMaxHp}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Shield className="h-4 w-4 text-oxblood-deep" />
                  <span className="text-xs uppercase tracking-wider text-ink-faded">AC:</span>
                  <Input
                    type="number"
                    min={1}
                    max={30}
                    placeholder={String(suggestedAc)}
                    value={acOverride}
                    onChange={(e) => setAcOverride(e.target.value)}
                    className="h-7 w-14 text-center font-display text-sm bg-parchment-light border-ink/40"
                    title="Armor Class (leave blank for smart default)"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-oxblood-deep" />
                  <span className="text-xs uppercase tracking-wider text-ink-faded">Init:</span>
                  <span className="font-display text-lg text-ink">
                    {formatMod(abilityMod(finalAbilities.dex))}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs uppercase tracking-wider text-ink-faded">Speed:</span>
                  <Input
                    type="number"
                    min={0}
                    max={120}
                    step={5}
                    value={speed}
                    onChange={(e) => setSpeed(Math.max(0, parseInt(e.target.value || '30', 10)))}
                    className="h-7 w-14 text-center font-display text-sm bg-parchment-light border-ink/40"
                  />
                  <span className="text-xs text-ink-faded">ft</span>
                </div>

                <div className="flex items-center gap-1">
                  <span className="text-xs uppercase tracking-wider text-ink-faded">PB:</span>
                  <span className="font-display text-lg text-oxblood-deep">+{pb}</span>
                </div>
              </div>

              {!isEdit && matchingLibraryFeatures.length > 0 && (
                <div className="text-xs italic text-ink-faded">
                  +{matchingLibraryFeatures.length} library feature
                  {matchingLibraryFeatures.length === 1 ? '' : 's'} auto-included
                </div>
              )}
            </div>
          </section>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-ink/40 bg-parchment-light hover:bg-secondary"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display tracking-wide"
            >
              <Check className="mr-1.5 h-4 w-4" />
              {isEdit ? 'Save Character' : `Create ${name.trim() || 'Character'}`}
            </Button>
          </DialogFooter>
        </form>

        <SubclassPickerDialog
          open={subclassMenuOpen}
          onOpenChange={setSubclassMenuOpen}
          classEntry={selectedClass}
          currentSubclassId={subclassId === CUSTOM_OPTION_VALUE ? undefined : subclassId || undefined}
          characterLevel={level}
          onSelectSubclass={(id) => {
            setSubclassId(id ?? '');
            setCustomSubclassName('');
          }}
        />

        <ClassPickerDialog
          open={classMenuOpen}
          onOpenChange={setClassMenuOpen}
          currentClassId={classId}
          characterLevel={level}
          initialMode={classMenuMode}
          onSelectClass={({ classId: nextClassId }) => {
            handleSelectClass(nextClassId);
          }}
        />

        <SpeciesPickerDialog
          open={speciesMenuOpen}
          onOpenChange={setSpeciesMenuOpen}
          currentSpeciesName={effectiveSpecies}
          currentChosenOptionsByFeatureId={speciesOptionChoices}
          onSelectSpecies={({ speciesName, speed: spSpeed, chosenOptionsByFeatureId }) => {
            const inLib = speciesOptions.find(
              (s) => s.toLowerCase() === speciesName.trim().toLowerCase(),
            );
            if (inLib) {
              setSpeciesSelect(inLib);
              setCustomSpecies('');
            } else {
              setSpeciesSelect(CUSTOM_OPTION_VALUE);
              setCustomSpecies(speciesName);
            }
            if (spSpeed) setSpeed(spSpeed);
            if (chosenOptionsByFeatureId) {
              setSpeciesOptionChoices(chosenOptionsByFeatureId);
              // Auto-apply any skill proficiencies chosen in SpeciesPickerDialog
              const spEntry = library.species.find(
                (s) => s.name.toLowerCase() === speciesName.trim().toLowerCase(),
              );
              if (spEntry) {
                setSkills((prev) => {
                  const next = { ...prev };
                  for (const [fid, optIds] of Object.entries(chosenOptionsByFeatureId)) {
                    const feat = spEntry.features.find((f) => f.id === fid);
                    for (const oid of optIds) {
                      const opt = feat?.options?.find((o) => o.id === oid);
                      for (const skId of opt?.skillProficiencies ?? []) {
                        if (!next[skId] || next[skId] === 'none') {
                          next[skId] = 'prof';
                        }
                      }
                    }
                  }
                  return next;
                });
              }
            }
          }}
        />

        <BackgroundPickerDialog
          open={backgroundMenuOpen}
          onOpenChange={setBackgroundMenuOpen}
          currentBackgroundName={effectiveBackground}
          currentEquipmentChoice={bgEquipmentChoice === 'B' ? 'B' : 'A'}
          currentToolChoice={resolvedBgTool}
          onSelectBackground={({ backgroundName, equipmentChoice, toolChoice }) => {
            const inLib = backgroundOptions.find(
              (b) => b.toLowerCase() === backgroundName.trim().toLowerCase(),
            );
            if (inLib) {
              setBackgroundSelect(inLib);
              setCustomBackground('');
            } else {
              setBackgroundSelect(CUSTOM_OPTION_VALUE);
              setCustomBackground(backgroundName);
            }
            setBgEquipmentChoice(equipmentChoice);
            if (toolChoice) setBgToolChoice(toolChoice);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};
