import type {
  AbilityKey,
  ActionTime,
  BackgroundEntry,
  CasterType,
  Character,
  CharacterAction,
  CharacterFeature,
  ClassEntry,
  ClassResourceDef,
  CustomTrackerDef,
  FeatureOption,
  GlossaryTerm,
  Grant,
  InventoryItem,
  InvestigationBoard,
  InvestigationBoardEdge,
  InvestigationBoardNode,
  InvestigationEdgeColor,
  Library,
  NoteOrgItemEntry,
  NotePersonEntry,
  ReloadCost,
  ResetType,
  ResourceCost,
  SourceType,
  SpeciesEntry,
  SpellEntry,
  SpellSchool,
  SubclassEntry,
  WeaponAmmo,
  WeaponAmmoMode,
} from './types';
import { ABILITY_KEYS, SPELL_SCHOOLS } from './types';
import { useAppStore, uid } from './store';
import { deriveCharacter, SKILLS } from './rules';

export type CodexTarget = 'library' | 'character' | 'both' | 'class';

export interface CodexValidationIssue {
  severity: 'error' | 'warning' | 'unsupported';
  opIndex?: number;
  line?: number;
  column?: number;
  message: string;
  details?: string;
}

export interface CodexPlannedOp {
  index: number;
  op: string;
  summary: string;
  raw: Record<string, unknown>;
}

export interface CodexParseResult {
  ok: boolean;
  mode: 'json' | 'cli' | 'empty';
  ops: CodexPlannedOp[];
  issues: CodexValidationIssue[];
  helpText?: string;
}

export interface CodexUndoSnapshot {
  characters: Record<string, Character>;
  library: Library;
  timestamp: number;
  summary: string;
}

// =====================================================================
// Strict Allowed Key Sets (prevents LLMs from silently inventing fields)
// =====================================================================

const ALLOWED_OPS = new Set([
  'add_class',
  'patch_class',
  'add_subclass',
  'add_feature',
  'patch_feature',
  'add_weapon',
  'add_item',
  'add_spell',
  'add_action',
  'add_species',
  'add_background',
  'add_glossary',
  'add_note_person',
  'add_note_org',
  'append_notes',
  'add_board',
  'add_board_node',
  'add_board_edge',
  'add_custom_tracker',
  'patch_character',
  'unsupported',
]);

const KEYS_BOARD = new Set(['id', 'name', 'setActive']);
const KEYS_BOARD_NODE = new Set([
  'id', 'kind', 'name', 'title', 'subtitle', 'notes', 'x', 'y', 'isGroup', 'groupName', 'isDeck', 'deckName', 'color', 'hidden', 'old',
]);
const KEYS_BOARD_EDGE = new Set([
  'id', 'from', 'to', 'label', 'color', 'style', 'arrow', 'old', 'hidden', 'attachments',
]);

const KEYS_CUSTOM_TRACKER = new Set([
  'id', 'name', 'kind', 'description', 'minLevel',
  'formula', 'displayStyle', 'baseDice', 'diceByLevel',
]);

const KEYS_RESOURCE_DEF = new Set([
  'id', 'name', 'description', 'minLevel', 'scalingMode', 'formula',
  'levelTiers', 'reset', 'rechargeFormula', 'dieLabel',
]);
const KEYS_RESOURCE_COST = new Set(['resourceId', 'resourceName', 'amount']);
const KEYS_AMMO = new Set([
  'mode', 'ammoType', 'ammoItemId', 'reserve', 'capacity',
  'loaded', 'reloadCost', 'recoverable', 'spentSinceRecover',
]);
const KEYS_GRANT_USES = new Set(['formula', 'reset', 'used', 'rechargeFormula']);
const KEYS_INLINE_ACTION = new Set([
  'name', 'description', 'actionTime', 'range', 'ability', 'skill',
  'proficient', 'damageDice', 'damageType', 'saveAbility', 'saveAbility2',
  'notes', 'resourceCost',
]);
const KEYS_FEATURE_OPTION = new Set([
  'id', 'name', 'description', 'level', 'grants', 'spellLink',
]);
const KEYS_FEATURE = new Set([
  'id', 'name', 'source', 'sourceLabel', 'description', 'usesFormula',
  'reset', 'rechargeFormula', 'tiers', 'alwaysPrepared', 'level', 'grants',
  'options', 'optionPrompt', 'optionChoicesCount', 'optionChoicesByLevel',
  'proficiencyGrants', 'resourceCost',
]);
const KEYS_CLASS = new Set([
  'id', 'name', 'hitDie', 'caster', 'primaryAbility', 'saves',
  'resources', 'customTrackers', 'features', 'subclasses',
]);
const KEYS_SUBCLASS = new Set(['id', 'name', 'description', 'caster', 'features']);
const KEYS_WEAPON = new Set([
  'id', 'name', 'ability', 'damageDice', 'damageType', 'proficient',
  'addAbilityToDamage', 'masteryId', 'bonus', 'resourceCost', 'ammo',
  'notes', 'description', 'weight', 'equipped', 'attunable', 'attuned', 'grants',
]);
const KEYS_ITEM = new Set([
  'id', 'name', 'qty', 'weight', 'description', 'notes', 'attunable',
  'attuned', 'equipped', 'usesFormula', 'reset', 'rechargeFormula', 'grants',
]);
const KEYS_SPELL = new Set([
  'id', 'name', 'level', 'school', 'castingTime', 'range', 'components',
  'duration', 'concentration', 'ritual', 'description', 'higherLevels',
  'prepared', 'alwaysPrepared', 'source', 'sourceLabel', 'spellLists',
  'freeUses', 'resourceCost',
]);
const KEYS_SPECIES = new Set([
  'id', 'name', 'description', 'creatureType', 'size', 'speed', 'darkvision', 'features',
]);
const KEYS_BACKGROUND = new Set([
  'id', 'name', 'description', 'abilities', 'featName', 'skills',
  'extraAnySkills', 'toolProficiency', 'toolChoiceCategory',
  'equipmentOptionA', 'equipmentOptionB', 'features',
]);
const KEYS_GLOSSARY = new Set(['id', 'name', 'description', 'aliases']);
const KEYS_NOTE_PERSON = new Set(['id', 'name', 'role', 'location', 'attitude', 'notes', 'imageId']);
const KEYS_NOTE_ORG = new Set(['id', 'name', 'kind', 'details', 'imageId']);
const KEYS_CHAR_PATCH = new Set([
  'name', 'level', 'hpCurrent', 'hpTemp', 'hpMaxOverride', 'hitDieOverride',
  'hitDiceUsed', 'ac', 'speed', 'alignment', 'abilities', 'skills',
  'proficientSaves', 'savingThrows', 'proficiencies', 'currency',
  'defenses', 'bonuses', 'customTrackers', 'notes',
]);

const VALID_RESETS = new Set<ResetType>(['none', 'short', 'long', 'dawn']);
const VALID_ACTION_TIMES = new Set<ActionTime>(['action', 'bonus', 'reaction', 'free', 'special']);
const VALID_CASTERS = new Set<CasterType>(['none', 'full', 'half', 'third', 'pact']);
const VALID_AMMO_MODES = new Set<WeaponAmmoMode>(['quiver', 'loading', 'magazine']);
const VALID_RELOAD_COSTS = new Set<ReloadCost>(['free', 'attack', 'bonus', 'action']);
const VALID_ABILITY_SET = new Set<string>(ABILITY_KEYS);
const VALID_SCHOOL_SET = new Set<string>(SPELL_SCHOOLS);

function checkAllowedKeys(
  obj: Record<string, unknown>,
  allowed: Set<string>,
  path: string,
  opIndex: number,
  issues: CodexValidationIssue[],
) {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      issues.push({
        severity: 'error',
        opIndex,
        message: `Unknown / unsupported field "${key}" at ${path}`,
        details: `This field is not implemented in the app. Allowed fields here: ${Array.from(allowed).join(', ')}`,
      });
    }
  }
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

const SKILL_NORMALIZE_MAP = new Map<string, string>();
for (const sk of SKILLS) {
  SKILL_NORMALIZE_MAP.set(sk.id.toLowerCase(), sk.id);
  SKILL_NORMALIZE_MAP.set(sk.name.toLowerCase(), sk.id);
  SKILL_NORMALIZE_MAP.set(sk.id.replace(/[^a-z0-9]/gi, '').toLowerCase(), sk.id);
}

function normalizeSkillId(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const direct = SKILL_NORMALIZE_MAP.get(trimmed.toLowerCase());
  if (direct) return direct;
  const compact = trimmed.replace(/[^a-z0-9]/gi, '').toLowerCase();
  return SKILL_NORMALIZE_MAP.get(compact);
}

function normalizeReset(v: unknown): ResetType | undefined {
  if (typeof v !== 'string') return undefined;
  const low = v.trim().toLowerCase().replace(/\s*rest$/, '');
  if (VALID_RESETS.has(low as ResetType)) return low as ResetType;
  return undefined;
}

function normalizeActionTime(v: unknown): ActionTime | undefined {
  if (typeof v !== 'string') return undefined;
  const low = v.trim().toLowerCase();
  if (low === 'bonus action' || low === 'bonus') return 'bonus';
  if (low === 'reaction') return 'reaction';
  if (low === 'free action' || low === 'free' || low === 'no action') return 'free';
  if (low === 'special') return 'special';
  if (low === 'action') return 'action';
  return undefined;
}

function validateResourceCost(
  rc: unknown,
  path: string,
  opIndex: number,
  knownResourceNames: Set<string>,
  knownResourceIds: Set<string>,
  issues: CodexValidationIssue[],
) {
  if (rc === undefined) return;
  if (!isPlainObject(rc)) {
    issues.push({ severity: 'error', opIndex, message: `${path} must be an object { resourceName, amount }` });
    return;
  }
  checkAllowedKeys(rc, KEYS_RESOURCE_COST, path, opIndex, issues);
  const rName = typeof rc.resourceName === 'string' ? rc.resourceName.trim() : '';
  const rId = typeof rc.resourceId === 'string' ? rc.resourceId.trim() : '';
  if (!rName && !rId) {
    issues.push({ severity: 'error', opIndex, message: `${path} requires "resourceName" or "resourceId"` });
  } else {
    const foundById = rId && knownResourceIds.has(rId);
    const foundByName = rName && knownResourceNames.has(rName.toLowerCase());
    if (!foundById && !foundByName) {
      issues.push({
        severity: 'error',
        opIndex,
        message: `${path} references resource "${rName || rId}" which does not exist on this class/character (and was not created earlier in this script)`,
      });
    }
  }
  if (typeof rc.amount !== 'number' || rc.amount < 1) {
    issues.push({ severity: 'error', opIndex, message: `${path}.amount must be a positive number` });
  }
}

function validateGrants(
  grants: unknown,
  path: string,
  opIndex: number,
  knownResourceNames: Set<string>,
  knownResourceIds: Set<string>,
  issues: CodexValidationIssue[],
) {
  if (grants === undefined) return;
  if (!Array.isArray(grants)) {
    issues.push({ severity: 'error', opIndex, message: `${path} must be an array` });
    return;
  }
  grants.forEach((g, gi) => {
    const gPath = `${path}[${gi}]`;
    if (!isPlainObject(g)) {
      issues.push({ severity: 'error', opIndex, message: `${gPath} must be an object` });
      return;
    }
    const kind = g.kind;
    if (
      kind !== 'inline-action' &&
      kind !== 'spell' &&
      kind !== 'spell-choice' &&
      kind !== 'bonus' &&
      kind !== 'ability-choice' &&
      kind !== 'skill-proficiency' &&
      kind !== 'custom-dice-upgrade'
    ) {
      issues.push({
        severity: 'error',
        opIndex,
        message: `${gPath}.kind "${String(kind)}" is not supported`,
        details: 'Supported grant kinds: inline-action, spell, spell-choice, bonus, ability-choice, skill-proficiency, custom-dice-upgrade',
      });
      return;
    }
    if (g.uses !== undefined) {
      if (!isPlainObject(g.uses)) {
        issues.push({ severity: 'error', opIndex, message: `${gPath}.uses must be an object` });
      } else {
        checkAllowedKeys(g.uses, KEYS_GRANT_USES, `${gPath}.uses`, opIndex, issues);
      }
    }
    if (kind === 'inline-action') {
      checkAllowedKeys(g, new Set(['id', 'kind', 'action', 'uses', 'level']), gPath, opIndex, issues);
      if (!isPlainObject(g.action)) {
        issues.push({ severity: 'error', opIndex, message: `${gPath}.action must be an object` });
      } else {
        checkAllowedKeys(g.action, KEYS_INLINE_ACTION, `${gPath}.action`, opIndex, issues);
        if (typeof g.action.name !== 'string' || !g.action.name.trim()) {
          issues.push({ severity: 'error', opIndex, message: `${gPath}.action.name is required` });
        }
        if (g.action.actionTime !== undefined && !normalizeActionTime(g.action.actionTime)) {
          issues.push({ severity: 'error', opIndex, message: `${gPath}.action.actionTime "${String(g.action.actionTime)}" is invalid` });
        }
        validateResourceCost(
          g.action.resourceCost,
          `${gPath}.action.resourceCost`,
          opIndex,
          knownResourceNames,
          knownResourceIds,
          issues,
        );
      }
    } else if (kind === 'spell') {
      checkAllowedKeys(g, new Set(['id', 'kind', 'librarySpellId', 'alwaysPrepared', 'uses', 'level']), gPath, opIndex, issues);
      if (typeof g.librarySpellId !== 'string' || !g.librarySpellId.trim()) {
        issues.push({ severity: 'error', opIndex, message: `${gPath}.librarySpellId is required` });
      }
    } else if (kind === 'spell-choice') {
      checkAllowedKeys(g, new Set(['id', 'kind', 'constraints', 'chosenSpellId', 'alwaysPrepared', 'uses', 'level']), gPath, opIndex, issues);
    } else if (kind === 'bonus') {
      checkAllowedKeys(g, new Set(['id', 'kind', 'target', 'value', 'uses', 'level']), gPath, opIndex, issues);
      if (typeof g.value !== 'number') {
        issues.push({ severity: 'error', opIndex, message: `${gPath}.value must be a number` });
      }
      if (isPlainObject(g.target) && g.target.type === 'skill') {
        if (!normalizeSkillId(g.target.skillId)) {
          issues.push({
            severity: 'error',
            opIndex,
            message: `${gPath}.target.skillId "${String(g.target.skillId ?? '')}" is not a valid D&D skill`,
            details: `Valid skill IDs: ${SKILLS.map((s) => s.id).join(', ')}`,
          });
        }
      }
    } else if (kind === 'ability-choice') {
      checkAllowedKeys(g, new Set(['id', 'kind', 'options', 'chosenAbility', 'value', 'alsoGrantSaveProficiency', 'uses', 'level']), gPath, opIndex, issues);
    } else if (kind === 'skill-proficiency') {
      checkAllowedKeys(g, new Set(['id', 'kind', 'skillId', 'options', 'chosenSkillId', 'tier', 'level']), gPath, opIndex, issues);
      if (g.skillId !== undefined && !normalizeSkillId(g.skillId)) {
        issues.push({
          severity: 'error',
          opIndex,
          message: `${gPath}.skillId "${String(g.skillId)}" is not a valid D&D skill`,
          details: `Valid skill IDs (kebab-case): ${SKILLS.map((s) => s.id).join(', ')}`,
        });
      }
      if (Array.isArray(g.options)) {
        g.options.forEach((optSkill, oi) => {
          if (!normalizeSkillId(optSkill)) {
            issues.push({
              severity: 'error',
              opIndex,
              message: `${gPath}.options[${oi}] "${String(optSkill)}" is not a valid D&D skill`,
              details: `Valid skill IDs (kebab-case): ${SKILLS.map((s) => s.id).join(', ')}`,
            });
          }
        });
      }
    } else if (kind === 'custom-dice-upgrade') {
      checkAllowedKeys(g, new Set(['id', 'kind', 'diceName', 'mode', 'dice', 'amount', 'level']), gPath, opIndex, issues);
      if (typeof g.diceName !== 'string' || !g.diceName.trim()) {
        issues.push({ severity: 'error', opIndex, message: `${gPath}.diceName is required` });
      }
      if (g.mode !== 'set' && g.mode !== 'add-count' && g.mode !== 'step-size') {
        issues.push({
          severity: 'error',
          opIndex,
          message: `${gPath}.mode must be "set", "add-count", or "step-size"`,
        });
      }
      if (g.mode === 'set' && (typeof g.dice !== 'string' || !g.dice.trim())) {
        issues.push({ severity: 'error', opIndex, message: `${gPath}.dice (e.g. "1d8") is required when mode is "set"` });
      }
    }
  });
}

function validateFeatureObj(
  f: unknown,
  path: string,
  opIndex: number,
  knownResourceNames: Set<string>,
  knownResourceIds: Set<string>,
  issues: CodexValidationIssue[],
) {
  if (!isPlainObject(f)) {
    issues.push({ severity: 'error', opIndex, message: `${path} must be an object` });
    return;
  }
  checkAllowedKeys(f, KEYS_FEATURE, path, opIndex, issues);
  if (typeof f.name !== 'string' || !f.name.trim()) {
    issues.push({ severity: 'error', opIndex, message: `${path}.name is required` });
  }
  if (f.usesFormula && typeof f.name === 'string' && f.name.trim()) {
    knownResourceNames.add(f.name.trim().toLowerCase());
    if (typeof f.id === 'string' && f.id.trim()) knownResourceIds.add(f.id.trim());
  }
  if (f.reset !== undefined && !normalizeReset(f.reset)) {
    issues.push({ severity: 'error', opIndex, message: `${path}.reset "${String(f.reset)}" is invalid (use none, short, long, or dawn)` });
  }
  validateResourceCost(f.resourceCost, `${path}.resourceCost`, opIndex, knownResourceNames, knownResourceIds, issues);
  validateGrants(f.grants, `${path}.grants`, opIndex, knownResourceNames, knownResourceIds, issues);
  if (f.options !== undefined) {
    if (!Array.isArray(f.options)) {
      issues.push({ severity: 'error', opIndex, message: `${path}.options must be an array` });
    } else {
      f.options.forEach((opt, oi) => {
        const oPath = `${path}.options[${oi}]`;
        if (!isPlainObject(opt)) {
          issues.push({ severity: 'error', opIndex, message: `${oPath} must be an object` });
          return;
        }
        checkAllowedKeys(opt, KEYS_FEATURE_OPTION, oPath, opIndex, issues);
        if (typeof opt.name !== 'string' || !opt.name.trim()) {
          issues.push({ severity: 'error', opIndex, message: `${oPath}.name is required` });
        }
        validateGrants(opt.grants, `${oPath}.grants`, opIndex, knownResourceNames, knownResourceIds, issues);
      });
    }
  }
}

function validateAmmoObj(
  ammo: unknown,
  path: string,
  opIndex: number,
  issues: CodexValidationIssue[],
) {
  if (ammo === undefined) return;
  if (!isPlainObject(ammo)) {
    issues.push({ severity: 'error', opIndex, message: `${path} must be an object` });
    return;
  }
  checkAllowedKeys(ammo, KEYS_AMMO, path, opIndex, issues);
  if (!VALID_AMMO_MODES.has(ammo.mode as WeaponAmmoMode)) {
    issues.push({ severity: 'error', opIndex, message: `${path}.mode must be "quiver", "loading", or "magazine"` });
  }
  if (ammo.reloadCost !== undefined && !VALID_RELOAD_COSTS.has(ammo.reloadCost as ReloadCost)) {
    issues.push({ severity: 'error', opIndex, message: `${path}.reloadCost must be "free", "attack", "bonus", or "action"` });
  }
}

function stripMarkdownFencesWithOffset(raw: string): { cleaned: string; lineOffset: number } {
  const leadingWs = raw.match(/^\s*/)?.[0] ?? '';
  const leadingLines = leadingWs.split('\n').length - 1;
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json|codex)?\s*\n([\s\S]*?)\n```$/i);
  if (!fenceMatch) {
    return { cleaned: trimmed, lineOffset: leadingLines };
  }
  const inner = fenceMatch[1];
  const innerLeadingWs = inner.match(/^\s*/)?.[0] ?? '';
  const innerLeadingLines = innerLeadingWs.split('\n').length - 1;
  return {
    cleaned: inner.trim(),
    lineOffset: leadingLines + 1 + innerLeadingLines,
  };
}

function offsetToLineCol(text: string, offset: number, lineOffset: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(offset, text.length));
  const slice = text.slice(0, clamped);
  const parts = slice.split('\n');
  return {
    line: lineOffset + parts.length,
    column: parts[parts.length - 1].length + 1,
  };
}

function extractJsonSyntaxLocation(
  errMsg: string,
  cleaned: string,
  lineOffset: number,
): { line?: number; column?: number } {
  const lineColMatch = errMsg.match(/line\s+(\d+)(?:\s+column\s+(\d+))?/i);
  if (lineColMatch) {
    const line = parseInt(lineColMatch[1], 10) + lineOffset;
    const column = lineColMatch[2] ? parseInt(lineColMatch[2], 10) : undefined;
    return { line, column };
  }
  const posMatch = errMsg.match(/position\s+(\d+)/i);
  if (posMatch) {
    return offsetToLineCol(cleaned, parseInt(posMatch[1], 10), lineOffset);
  }
  // Fallback for "Unexpected end of JSON input" → point to last non-empty line
  const cleanedLines = cleaned.split('\n');
  return { line: lineOffset + Math.max(1, cleanedLines.length) };
}

/**
 * Lightweight JSON scanner that maps JSON paths (normalized to `op[i]...`) to 1-based line numbers
 * in the original raw editor text so validation errors can highlight the exact line.
 */
function buildJsonPathLineMap(
  cleaned: string,
  lineOffset: number,
  rootKind: 'array' | 'ops-wrapper' | 'single',
): Map<string, number> {
  const map = new Map<string, number>();
  let pos = 0;
  let line = lineOffset + 1;
  const len = cleaned.length;

  const skipWs = () => {
    while (pos < len) {
      const ch = cleaned[pos];
      if (ch === '\n') {
        line++;
        pos++;
      } else if (ch === ' ' || ch === '\t' || ch === '\r') {
        pos++;
      } else {
        break;
      }
    }
  };

  const readString = (): { value: string; startLine: number } => {
    const startLine = line;
    let out = '';
    pos++; // skip opening "
    while (pos < len) {
      const ch = cleaned[pos++];
      if (ch === '\n') line++;
      if (ch === '\\' && pos < len) {
        const next = cleaned[pos++];
        if (next === '\n') line++;
        out += next;
        continue;
      }
      if (ch === '"') break;
      out += ch;
    }
    return { value: out, startLine };
  };

  const readPrimitive = () => {
    while (pos < len) {
      const ch = cleaned[pos];
      if (ch === ',' || ch === '}' || ch === ']' || ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
        break;
      }
      pos++;
    }
  };

  const normalizePath = (rawPath: string): string => {
    if (rootKind === 'array') {
      return rawPath.replace(/^\[(\d+)\]/, 'op[$1]');
    }
    if (rootKind === 'ops-wrapper') {
      return rawPath.replace(/^\.ops\[(\d+)\]/, 'op[$1]');
    }
    return rawPath ? `op[0]${rawPath}` : 'op[0]';
  };

  const record = (rawPath: string, ln: number) => {
    const norm = normalizePath(rawPath);
    if (norm && !map.has(norm)) map.set(norm, ln);
  };

  const parseValue = (path: string) => {
    skipWs();
    if (pos >= len) return;
    const ch = cleaned[pos];
    const startLine = line;
    record(path, startLine);

    if (ch === '{') {
      pos++;
      skipWs();
      if (cleaned[pos] === '}') {
        pos++;
        return;
      }
      while (pos < len) {
        skipWs();
        if (cleaned[pos] !== '"') break;
        const { value: key, startLine: keyLine } = readString();
        const childPath = `${path}.${key}`;
        record(childPath, keyLine);
        skipWs();
        if (cleaned[pos] === ':') pos++;
        parseValue(childPath);
        skipWs();
        if (cleaned[pos] === ',') {
          pos++;
        } else if (cleaned[pos] === '}') {
          pos++;
          break;
        } else {
          break;
        }
      }
      return;
    }

    if (ch === '[') {
      pos++;
      skipWs();
      if (cleaned[pos] === ']') {
        pos++;
        return;
      }
      let idx = 0;
      while (pos < len) {
        skipWs();
        parseValue(`${path}[${idx}]`);
        idx++;
        skipWs();
        if (cleaned[pos] === ',') {
          pos++;
        } else if (cleaned[pos] === ']') {
          pos++;
          break;
        } else {
          break;
        }
      }
      return;
    }

    if (ch === '"') {
      readString();
      return;
    }

    readPrimitive();
  };

  parseValue('');
  return map;
}

function resolveIssueLineFromMap(
  issue: CodexValidationIssue,
  pathMap: Map<string, number>,
): number | undefined {
  if (issue.line !== undefined) return issue.line;
  // 1. Unknown field: `Unknown / unsupported field "foo" at op[1].data`
  const unknownMatch = issue.message.match(/field "([^"]+)" at (op\[\d+\][^\s]*)/);
  if (unknownMatch) {
    const fullPath = `${unknownMatch[2]}.${unknownMatch[1]}`;
    if (pathMap.has(fullPath)) return pathMap.get(fullPath);
    if (pathMap.has(unknownMatch[2])) return pathMap.get(unknownMatch[2]);
  }
  // 2. Any explicit path in message: `op[1].data.grants[0].resourceCost`
  const pathMatch = issue.message.match(/(op\[\d+\](?:\.[A-Za-z0-9_]+|\[\d+\])*)/);
  if (pathMatch) {
    const p = pathMatch[1];
    if (pathMap.has(p)) return pathMap.get(p);
    // Try stripping last segment (e.g., `.amount` when missing)
    const parent = p.replace(/\.[^.[]+$/, '');
    if (parent && pathMap.has(parent)) return pathMap.get(parent);
  }
  // 3. Fallback to opIndex
  if (issue.opIndex !== undefined) {
    const opKey = `op[${issue.opIndex}]`;
    if (pathMap.has(opKey)) return pathMap.get(opKey);
  }
  return undefined;
}

export const CLI_HELP_TEXT = `Quick CLI Commands (active character):
  hp -12 | hp +15 | hp set 40 | heal 15 | dmg 12
  temp 10
  hitdie d10 | hitdie reset
  hitdice -1 | hitdice +1 | hitdice reset
  gold +50 | gp -10 | sp +25 | cp +100
  level 5 | level +1
  rest short | rest long
  give spell <Name>
  give weapon <Name>
  give item <Name> [qty]
  give feature <Name>
  help

Or paste a JSON batch (single object or array of operations) generated by an LLM.`;

function parseCliLines(
  input: string,
  lineOffset: number,
  activeChar: Character | undefined,
  library: Library,
): CodexParseResult {
  const entries = input
    .split('\n')
    .map((raw, i) => ({ line: raw.trim(), lineNum: lineOffset + i + 1 }))
    .filter((e) => e.line && !e.line.startsWith('//') && !e.line.startsWith('#'));

  if (entries.length === 0) return { ok: true, mode: 'empty', ops: [], issues: [] };
  if (entries.length === 1 && entries[0].line.toLowerCase() === 'help') {
    return { ok: true, mode: 'cli', ops: [], issues: [], helpText: CLI_HELP_TEXT };
  }

  const ops: CodexPlannedOp[] = [];
  const issues: CodexValidationIssue[] = [];

  entries.forEach(({ line, lineNum }, idx) => {
    const pushIssue = (iss: CodexValidationIssue) => {
      issues.push({ ...iss, line: iss.line ?? lineNum });
    };
    if (!activeChar) {
      pushIssue({
        severity: 'error',
        opIndex: idx,
        message: `Line ${lineNum} ("${line}") requires an open character sheet`,
      });
      return;
    }

    const hpDelta = line.match(/^(?:hp\s*([+-]\d+)|heal\s+(\d+)|dmg\s+(\d+)|damage\s+(\d+))$/i);
    if (hpDelta) {
      const delta = hpDelta[1]
        ? parseInt(hpDelta[1], 10)
        : hpDelta[2]
        ? parseInt(hpDelta[2], 10)
        : -parseInt(hpDelta[3] || hpDelta[4], 10);
      ops.push({
        index: idx,
        op: 'cli_hp_delta',
        summary: `${delta >= 0 ? 'Heal' : 'Damage'} ${activeChar.name} by ${Math.abs(delta)} HP`,
        raw: { op: 'cli_hp_delta', delta },
      });
      return;
    }

    const hpSet = line.match(/^hp\s+(?:set\s+)?(\d+)$/i);
    if (hpSet) {
      const val = parseInt(hpSet[1], 10);
      ops.push({
        index: idx,
        op: 'patch_character',
        summary: `Set ${activeChar.name} Current HP → ${val}`,
        raw: { op: 'patch_character', data: { hpCurrent: val } },
      });
      return;
    }

    const tempMatch = line.match(/^temp\s+(\d+)$/i);
    if (tempMatch) {
      const val = parseInt(tempMatch[1], 10);
      ops.push({
        index: idx,
        op: 'patch_character',
        summary: `Set ${activeChar.name} Temp HP → ${val}`,
        raw: { op: 'patch_character', data: { hpTemp: val } },
      });
      return;
    }

    const hitDieMatch = line.match(/^hitdie\s+(?:d?(6|8|10|12)|reset)$/i);
    if (hitDieMatch) {
      if (!hitDieMatch[1]) {
        ops.push({
          index: idx,
          op: 'patch_character',
          summary: `Reset ${activeChar.name} Hit Die to class default`,
          raw: { op: 'patch_character', data: { hitDieOverride: null } },
        });
      } else {
        const dieVal = parseInt(hitDieMatch[1], 10) as 6 | 8 | 10 | 12;
        ops.push({
          index: idx,
          op: 'patch_character',
          summary: `Set ${activeChar.name} Hit Die → d${dieVal}`,
          raw: { op: 'patch_character', data: { hitDieOverride: dieVal } },
        });
      }
      return;
    }

    const hitDiceMatch = line.match(/^hitdice\s+(reset|[+-]\d+)$/i);
    if (hitDiceMatch) {
      const arg = hitDiceMatch[1].toLowerCase();
      if (arg === 'reset') {
        ops.push({
          index: idx,
          op: 'patch_character',
          summary: `Restore all Hit Dice on ${activeChar.name}`,
          raw: { op: 'patch_character', data: { hitDiceUsed: 0 } },
        });
      } else {
        const delta = parseInt(arg, 10);
        const total = Math.max(1, activeChar.level);
        const nextUsed = Math.max(0, Math.min(total, (activeChar.hitDiceUsed ?? 0) - delta));
        ops.push({
          index: idx,
          op: 'patch_character',
          summary: `${delta < 0 ? 'Spend' : 'Restore'} ${Math.abs(delta)} Hit Di${Math.abs(delta) === 1 ? 'e' : 'ce'} on ${activeChar.name} (${total - nextUsed}/${total} left)`,
          raw: { op: 'patch_character', data: { hitDiceUsed: nextUsed } },
        });
      }
      return;
    }

    const coinMatch = line.match(/^(gold|gp|sp|cp|ep|pp)\s*([+-]?\d+)$/i);
    if (coinMatch) {
      const key = (coinMatch[1].toLowerCase() === 'gold' ? 'gp' : coinMatch[1].toLowerCase()) as
        | 'cp' | 'sp' | 'ep' | 'gp' | 'pp';
      const delta = parseInt(coinMatch[2], 10);
      const curAmt = activeChar.currency?.[key] ?? 0;
      const nextAmt = Math.max(0, curAmt + delta);
      ops.push({
        index: idx,
        op: 'patch_character',
        summary: `Adjust ${key.toUpperCase()} by ${delta >= 0 ? `+${delta}` : delta} (${curAmt} → ${nextAmt})`,
        raw: { op: 'patch_character', data: { currency: { ...(activeChar.currency ?? {}), [key]: nextAmt } } },
      });
      return;
    }

    const lvlMatch = line.match(/^level\s*([+-]?\d+)$/i);
    if (lvlMatch) {
      const rawStr = lvlMatch[1];
      const nextLvl =
        rawStr.startsWith('+') || rawStr.startsWith('-')
          ? Math.max(0, Math.min(20, activeChar.level + parseInt(rawStr, 10)))
          : Math.max(0, Math.min(20, parseInt(rawStr, 10)));
      ops.push({
        index: idx,
        op: 'patch_character',
        summary: `Set ${activeChar.name} Level → ${nextLvl}`,
        raw: { op: 'patch_character', data: { level: nextLvl } },
      });
      return;
    }

    const restMatch = line.match(/^rest\s+(short|long)$/i);
    if (restMatch) {
      const kind = restMatch[1].toLowerCase();
      ops.push({
        index: idx,
        op: `cli_rest_${kind}`,
        summary: `Take ${kind === 'short' ? 'Short Rest' : 'Long Rest'} on ${activeChar.name}`,
        raw: { op: `cli_rest_${kind}` },
      });
      return;
    }

    const giveMatch = line.match(/^give\s+(spell|item|weapon|feature)\s+(.+)$/i);
    if (giveMatch) {
      const cat = giveMatch[1].toLowerCase() as 'spell' | 'item' | 'weapon' | 'feature';
      let nameArg = giveMatch[2].trim().replace(/^["']|["']$/g, '');
      let qty = 1;
      if (cat === 'item') {
        const qtyM = nameArg.match(/^(.+?)\s+(\d+)$/);
        if (qtyM) {
          nameArg = qtyM[1].trim().replace(/^["']|["']$/g, '');
          qty = Math.max(1, parseInt(qtyM[2], 10));
        }
      }
      const pool =
        cat === 'spell'
          ? library.spells
          : cat === 'feature'
          ? library.features
          : library.items;
      const found = pool.find((e) => e.name.toLowerCase() === nameArg.toLowerCase());
      if (!found) {
        issues.push({
          severity: 'error',
          opIndex: idx,
          message: `Library ${cat} "${nameArg}" not found`,
        });
        return;
      }
      ops.push({
        index: idx,
        op: 'cli_give',
        summary: `Copy ${cat} "${found.name}"${qty > 1 ? ` ×${qty}` : ''} from Library → ${activeChar.name}`,
        raw: {
          op: 'cli_give',
          category: cat === 'spell' ? 'spells' : cat === 'feature' ? 'features' : cat === 'weapon' ? 'weapons' : 'items',
          libraryEntryId: found.id,
          qty,
        },
      });
      return;
    }

    pushIssue({
      severity: 'error',
      opIndex: idx,
      message: `Unrecognized command on line ${lineNum}: "${line}"`,
      details: 'Type "help" for CLI commands, or paste a JSON Codex Script.',
    });
  });

  // Ensure any issue pushed directly inside parseCliLines gets its line number
  issues.forEach((iss) => {
    if (iss.line === undefined && iss.opIndex !== undefined && entries[iss.opIndex]) {
      iss.line = entries[iss.opIndex].lineNum;
    }
  });

  return {
    ok: issues.every((i) => i.severity === 'warning'),
    mode: 'cli',
    ops,
    issues,
  };
}

export function parseAndValidateCodexInput(
  rawInput: string,
  activeChar: Character | undefined,
  library: Library,
): CodexParseResult {
  const { cleaned, lineOffset } = stripMarkdownFencesWithOffset(rawInput);
  if (!cleaned) return { ok: true, mode: 'empty', ops: [], issues: [] };

  // Detect JSON vs CLI
  if (!cleaned.startsWith('{') && !cleaned.startsWith('[')) {
    return parseCliLines(cleaned, lineOffset, activeChar, library);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    const errMsg = (e as Error).message;
    const loc = extractJsonSyntaxLocation(errMsg, cleaned, lineOffset);
    return {
      ok: false,
      mode: 'json',
      ops: [],
      issues: [
        {
          severity: 'error',
          line: loc.line,
          column: loc.column,
          message: `Invalid JSON syntax: ${errMsg}`,
        },
      ],
    };
  }

  const rootKind: 'array' | 'ops-wrapper' | 'single' = Array.isArray(parsed)
    ? 'array'
    : isPlainObject(parsed) && Array.isArray(parsed.ops)
    ? 'ops-wrapper'
    : 'single';
  const pathLineMap = buildJsonPathLineMap(cleaned, lineOffset, rootKind);

  const rawList: unknown[] = Array.isArray(parsed)
    ? parsed
    : isPlainObject(parsed) && Array.isArray(parsed.ops)
    ? parsed.ops
    : [parsed];

  const ops: CodexPlannedOp[] = [];
  const issues: CodexValidationIssue[] = [];

  // Track known resources & classes across the batch so earlier ops can be referenced by later ops!
  const knownResourceNames = new Set<string>();
  const knownResourceIds = new Set<string>();
  const knownClassNames = new Set<string>(library.classes.map((cl) => cl.name.trim().toLowerCase()));
  const knownClassIds = new Set<string>(library.classes.map((cl) => cl.id));

  for (const cl of library.classes) {
    for (const r of cl.resources ?? []) {
      knownResourceNames.add(r.name.trim().toLowerCase());
      knownResourceIds.add(r.id);
    }
  }
  if (activeChar) {
    const activeCls = library.classes.find((cl) => cl.id === activeChar.classId);
    const derived = deriveCharacter(activeChar, activeCls, library);
    for (const sr of derived.specialResources) {
      knownResourceNames.add(sr.name.trim().toLowerCase());
      knownResourceIds.add(sr.id);
    }
    for (const f of activeChar.features ?? []) {
      if (f.usesFormula) {
        knownResourceNames.add(f.name.trim().toLowerCase());
        knownResourceIds.add(f.id);
      }
    }
  }

  rawList.forEach((item, idx) => {
    if (!isPlainObject(item)) {
      issues.push({ severity: 'error', opIndex: idx, message: `Operation #${idx + 1} must be a JSON object` });
      return;
    }
    const op = item.op;
    if (typeof op !== 'string' || !ALLOWED_OPS.has(op)) {
      issues.push({
        severity: 'error',
        opIndex: idx,
        message: `Operation #${idx + 1}: Unknown or disallowed op "${String(op)}"`,
        details: `Allowed ops (add/patch only): ${Array.from(ALLOWED_OPS).join(', ')}`,
      });
      return;
    }

    if (op === 'unsupported') {
      issues.push({
        severity: 'unsupported',
        opIndex: idx,
        message: `Unsupported mechanic reported for "${String(item.feature ?? 'Homebrew')}" — Missing: ${String(item.missingSystem ?? 'unspecified system')}`,
        details: typeof item.details === 'string' ? item.details : undefined,
      });
      return;
    }

    const target = (item.target as CodexTarget | undefined) ?? 'both';
    const needsChar =
      target === 'character' ||
      target === 'both' ||
      op === 'patch_character' ||
      (op === 'patch_feature' && target !== 'class' && target !== 'library') ||
      op === 'add_note_person' ||
      op === 'add_note_org' ||
      op === 'append_notes' ||
      Boolean(item.assignToCurrent);

    if (needsChar && !activeChar) {
      issues.push({
        severity: 'error',
        opIndex: idx,
        message: `Op #${idx + 1} (${op}) targets the active character, but no character sheet is currently open`,
        details: 'Open a character sheet first, or change "target" to "library".',
      });
      return;
    }

    const data = item.data;

    if (op === 'add_class') {
      checkAllowedKeys(item, new Set(['op', 'assignToCurrent', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_class) requires "data" object` });
        return;
      }
      checkAllowedKeys(data, KEYS_CLASS, `op[${idx}].data`, idx, issues);
      if (typeof data.name !== 'string' || !data.name.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_class): data.name is required` });
        return;
      }
      knownClassNames.add(data.name.trim().toLowerCase());
      if (typeof data.id === 'string') knownClassIds.add(data.id);
      if (data.caster !== undefined && !VALID_CASTERS.has(data.caster as CasterType)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1}: invalid caster "${String(data.caster)}"` });
      }
      if (Array.isArray(data.resources)) {
        data.resources.forEach((r, ri) => {
          if (!isPlainObject(r)) {
            issues.push({ severity: 'error', opIndex: idx, message: `op[${idx}].data.resources[${ri}] must be an object` });
            return;
          }
          checkAllowedKeys(r, KEYS_RESOURCE_DEF, `op[${idx}].data.resources[${ri}]`, idx, issues);
          if (typeof r.name === 'string' && r.name.trim()) {
            knownResourceNames.add(r.name.trim().toLowerCase());
            if (typeof r.id === 'string') knownResourceIds.add(r.id);
          } else {
            issues.push({ severity: 'error', opIndex: idx, message: `op[${idx}].data.resources[${ri}].name is required` });
          }
        });
      }
      if (Array.isArray(data.features)) {
        data.features.forEach((f, fi) =>
          validateFeatureObj(f, `op[${idx}].data.features[${fi}]`, idx, knownResourceNames, knownResourceIds, issues),
        );
      }
      ops.push({
        index: idx,
        op,
        summary: `Add Class "${data.name}" (${Array.isArray(data.resources) ? data.resources.length : 0} resources, ${Array.isArray(data.features) ? data.features.length : 0} features)${item.assignToCurrent ? ' & assign to character' : ''}`,
        raw: item,
      });
      return;
    }

    if (op === 'patch_class') {
      checkAllowedKeys(item, new Set(['op', 'classId', 'className', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (patch_class) requires "data" object` });
        return;
      }
      checkAllowedKeys(
        data,
        new Set(['name', 'hitDie', 'caster', 'primaryAbility', 'saves', 'addResources', 'addCustomTrackers', 'addFeatures']),
        `op[${idx}].data`,
        idx,
        issues,
      );
      const clsRef = String(item.classId ?? item.className ?? 'current');
      if (clsRef !== 'current') {
        if (!knownClassIds.has(clsRef) && !knownClassNames.has(clsRef.toLowerCase())) {
          issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (patch_class): class "${clsRef}" not found` });
        }
      } else if (!activeChar) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (patch_class): "current" requires an open character sheet` });
      }
      if (Array.isArray(data.addResources)) {
        data.addResources.forEach((r, ri) => {
          if (!isPlainObject(r)) return;
          checkAllowedKeys(r, KEYS_RESOURCE_DEF, `op[${idx}].data.addResources[${ri}]`, idx, issues);
          if (typeof r.name === 'string' && r.name.trim()) {
            knownResourceNames.add(r.name.trim().toLowerCase());
            if (typeof r.id === 'string') knownResourceIds.add(r.id);
          }
        });
      }
      if (Array.isArray(data.addFeatures)) {
        data.addFeatures.forEach((f, fi) =>
          validateFeatureObj(f, `op[${idx}].data.addFeatures[${fi}]`, idx, knownResourceNames, knownResourceIds, issues),
        );
      }
      ops.push({
        index: idx,
        op,
        summary: `Patch Class "${clsRef}" (+${Array.isArray(data.addResources) ? data.addResources.length : 0} resources, +${Array.isArray(data.addFeatures) ? data.addFeatures.length : 0} features)`,
        raw: item,
      });
      return;
    }

    if (op === 'add_subclass') {
      checkAllowedKeys(item, new Set(['op', 'classId', 'className', 'assignToCurrent', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_subclass) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_SUBCLASS, `op[${idx}].data`, idx, issues);
      if (typeof data.name !== 'string' || !data.name.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_subclass): data.name is required` });
      }
      if (Array.isArray(data.features)) {
        data.features.forEach((f, fi) =>
          validateFeatureObj(f, `op[${idx}].data.features[${fi}]`, idx, knownResourceNames, knownResourceIds, issues),
        );
      }
      ops.push({
        index: idx,
        op,
        summary: `Add Subclass "${String(data.name ?? '')}" to class "${String(item.className ?? item.classId ?? 'current')}"`,
        raw: item,
      });
      return;
    }

    if (op === 'add_feature') {
      checkAllowedKeys(item, new Set(['op', 'target', 'classId', 'className', 'subclassName', 'data']), `op[${idx}]`, idx, issues);
      validateFeatureObj(data, `op[${idx}].data`, idx, knownResourceNames, knownResourceIds, issues);
      const nameStr = isPlainObject(data) ? String(data.name ?? '') : '';
      const destLabel =
        target === 'class'
          ? `Class "${String(item.className ?? item.classId ?? 'current')}"`
          : target;
      ops.push({
        index: idx,
        op,
        summary: `Add Feature "${nameStr}" → ${destLabel}`,
        raw: item,
      });
      return;
    }

    if (op === 'patch_feature') {
      checkAllowedKeys(
        item,
        new Set(['op', 'target', 'classId', 'className', 'subclassName', 'featureId', 'featureName', 'data']),
        `op[${idx}]`,
        idx,
        issues,
      );
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (patch_feature) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_FEATURE, `op[${idx}].data`, idx, issues);
      validateResourceCost(data.resourceCost, `op[${idx}].data.resourceCost`, idx, knownResourceNames, knownResourceIds, issues);
      validateGrants(data.grants, `op[${idx}].data.grants`, idx, knownResourceNames, knownResourceIds, issues);
      const patchDest =
        target === 'class'
          ? `Class "${String(item.className ?? item.classId ?? 'current')}"`
          : target === 'library'
          ? 'Library'
          : activeChar?.name ?? 'character';
      ops.push({
        index: idx,
        op,
        summary: `Patch Feature "${String(item.featureName ?? item.featureId ?? '')}" on ${patchDest}`,
        raw: item,
      });
      return;
    }

    if (op === 'add_weapon') {
      checkAllowedKeys(item, new Set(['op', 'target', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_weapon) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_WEAPON, `op[${idx}].data`, idx, issues);
      if (typeof data.name !== 'string' || !data.name.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_weapon): data.name is required` });
      }
      if (data.ability !== undefined && !VALID_ABILITY_SET.has(String(data.ability).toLowerCase())) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1}: invalid ability "${String(data.ability)}"` });
      }
      validateAmmoObj(data.ammo, `op[${idx}].data.ammo`, idx, issues);
      validateResourceCost(data.resourceCost, `op[${idx}].data.resourceCost`, idx, knownResourceNames, knownResourceIds, issues);
      validateGrants(data.grants, `op[${idx}].data.grants`, idx, knownResourceNames, knownResourceIds, issues);
      ops.push({
        index: idx,
        op,
        summary: `Add Weapon "${String(data.name ?? '')}" (${String(data.damageDice ?? '1d6')} ${String(data.damageType ?? 'slashing')}) → ${target}`,
        raw: item,
      });
      return;
    }

    if (op === 'add_item') {
      checkAllowedKeys(item, new Set(['op', 'target', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_item) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_ITEM, `op[${idx}].data`, idx, issues);
      if (typeof data.name !== 'string' || !data.name.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_item): data.name is required` });
      }
      validateGrants(data.grants, `op[${idx}].data.grants`, idx, knownResourceNames, knownResourceIds, issues);
      ops.push({
        index: idx,
        op,
        summary: `Add Item "${String(data.name ?? '')}" ×${Number(data.qty ?? 1)} → ${target}`,
        raw: item,
      });
      return;
    }

    if (op === 'add_spell') {
      checkAllowedKeys(item, new Set(['op', 'target', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_spell) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_SPELL, `op[${idx}].data`, idx, issues);
      if (typeof data.name !== 'string' || !data.name.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_spell): data.name is required` });
      }
      if (data.school !== undefined && !VALID_SCHOOL_SET.has(String(data.school))) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1}: invalid spell school "${String(data.school)}"` });
      }
      validateResourceCost(data.resourceCost, `op[${idx}].data.resourceCost`, idx, knownResourceNames, knownResourceIds, issues);
      ops.push({
        index: idx,
        op,
        summary: `Add Spell "${String(data.name ?? '')}" (Lv ${Number(data.level ?? 0)}) → ${target}`,
        raw: item,
      });
      return;
    }

    if (op === 'add_action') {
      checkAllowedKeys(item, new Set(['op', 'target', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_action) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_INLINE_ACTION, `op[${idx}].data`, idx, issues);
      if (typeof data.name !== 'string' || !data.name.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_action): data.name is required` });
      }
      if (data.actionTime !== undefined && !normalizeActionTime(data.actionTime)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1}: invalid actionTime "${String(data.actionTime)}"` });
      }
      validateResourceCost(data.resourceCost, `op[${idx}].data.resourceCost`, idx, knownResourceNames, knownResourceIds, issues);
      ops.push({
        index: idx,
        op,
        summary: `Add Action "${String(data.name ?? '')}" (${String(data.actionTime ?? 'action')}) → ${target}`,
        raw: item,
      });
      return;
    }

    if (op === 'add_species') {
      checkAllowedKeys(item, new Set(['op', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) return;
      checkAllowedKeys(data, KEYS_SPECIES, `op[${idx}].data`, idx, issues);
      ops.push({ index: idx, op, summary: `Add Species "${String(data.name ?? '')}" → Library`, raw: item });
      return;
    }

    if (op === 'add_background') {
      checkAllowedKeys(item, new Set(['op', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) return;
      checkAllowedKeys(data, KEYS_BACKGROUND, `op[${idx}].data`, idx, issues);
      ops.push({ index: idx, op, summary: `Add Background "${String(data.name ?? '')}" → Library`, raw: item });
      return;
    }

    if (op === 'add_glossary') {
      checkAllowedKeys(item, new Set(['op', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) return;
      checkAllowedKeys(data, KEYS_GLOSSARY, `op[${idx}].data`, idx, issues);
      ops.push({ index: idx, op, summary: `Add Glossary Term "${String(data.name ?? '')}" → Library`, raw: item });
      return;
    }

    if (op === 'add_note_person') {
      checkAllowedKeys(item, new Set(['op', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) return;
      checkAllowedKeys(data, KEYS_NOTE_PERSON, `op[${idx}].data`, idx, issues);
      ops.push({ index: idx, op, summary: `Add Person "${String(data.name ?? '')}" → Notes`, raw: item });
      return;
    }

    if (op === 'add_note_org') {
      checkAllowedKeys(item, new Set(['op', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) return;
      checkAllowedKeys(data, KEYS_NOTE_ORG, `op[${idx}].data`, idx, issues);
      ops.push({ index: idx, op, summary: `Add Org/Stuff "${String(data.name ?? '')}" → Notes`, raw: item });
      return;
    }

    if (op === 'append_notes') {
      checkAllowedKeys(item, new Set(['op', 'text']), `op[${idx}]`, idx, issues);
      if (typeof item.text !== 'string' || !item.text.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (append_notes) requires "text"` });
        return;
      }
      ops.push({ index: idx, op, summary: `Append note text to ${activeChar?.name ?? 'character'}`, raw: item });
      return;
    }

    if (op === 'add_board') {
      checkAllowedKeys(item, new Set(['op', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_board) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_BOARD, `op[${idx}].data`, idx, issues);
      if (typeof data.name !== 'string' || !data.name.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `op[${idx}].data.name is required` });
      }
      ops.push({
        index: idx,
        op,
        summary: `Create Investigation Board "${String(data.name ?? '')}"`,
        raw: item,
      });
      return;
    }

    if (op === 'add_board_node') {
      checkAllowedKeys(item, new Set(['op', 'boardName', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_board_node) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_BOARD_NODE, `op[${idx}].data`, idx, issues);
      const nodeName = String(data.name ?? data.title ?? '').trim();
      if (!nodeName) {
        issues.push({ severity: 'error', opIndex: idx, message: `op[${idx}].data.name (or title) is required` });
      }
      if (data.kind !== undefined && data.kind !== 'person' && data.kind !== 'org' && data.kind !== 'custom') {
        issues.push({ severity: 'error', opIndex: idx, message: `op[${idx}].data.kind must be "person", "org", or "custom"` });
      }
      const grpSuffix = typeof data.groupName === 'string' && data.groupName.trim() ? ` (stacked in "${data.groupName.trim()}")` : '';
      ops.push({
        index: idx,
        op,
        summary: `Pin "${nodeName}" on Board${item.boardName ? ` "${String(item.boardName)}"` : ''}${grpSuffix}`,
        raw: item,
      });
      return;
    }

    if (op === 'add_board_edge') {
      checkAllowedKeys(item, new Set(['op', 'boardName', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_board_edge) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_BOARD_EDGE, `op[${idx}].data`, idx, issues);
      if (typeof data.from !== 'string' || !data.from.trim() || typeof data.to !== 'string' || !data.to.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `op[${idx}].data.from and "to" are required` });
      }
      ops.push({
        index: idx,
        op,
        summary: `Connect "${String(data.from ?? '')}" —${data.label ? ` [${String(data.label)}] ` : ''}— "${String(data.to ?? '')}"`,
        raw: item,
      });
      return;
    }

    if (op === 'add_custom_tracker') {
      checkAllowedKeys(item, new Set(['op', 'target', 'classId', 'className', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (add_custom_tracker) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_CUSTOM_TRACKER, `op[${idx}].data`, idx, issues);
      if (typeof data.name !== 'string' || !data.name.trim()) {
        issues.push({ severity: 'error', opIndex: idx, message: `op[${idx}].data.name is required` });
      }
      if (data.kind !== 'stat' && data.kind !== 'dice') {
        issues.push({ severity: 'error', opIndex: idx, message: `op[${idx}].data.kind must be "stat" or "dice"` });
      }
      const destLabel =
        target === 'class'
          ? `Class "${String(item.className ?? item.classId ?? 'current')}"`
          : activeChar?.name ?? 'character';
      ops.push({
        index: idx,
        op,
        summary: `Add Custom ${data.kind === 'dice' ? 'Dice' : 'Stat'} "${String(data.name ?? '')}" → ${destLabel}`,
        raw: item,
      });
      return;
    }

    if (op === 'patch_character') {
      checkAllowedKeys(item, new Set(['op', 'data']), `op[${idx}]`, idx, issues);
      if (!isPlainObject(data)) {
        issues.push({ severity: 'error', opIndex: idx, message: `Op #${idx + 1} (patch_character) requires "data"` });
        return;
      }
      checkAllowedKeys(data, KEYS_CHAR_PATCH, `op[${idx}].data`, idx, issues);
      ops.push({
        index: idx,
        op,
        summary: `Patch ${activeChar?.name ?? 'character'} (${Object.keys(data).join(', ')})`,
        raw: item,
      });
    }
  });

  // Resolve exact 1-based line numbers for every JSON validation issue
  issues.forEach((iss) => {
    if (iss.line === undefined) {
      iss.line = resolveIssueLineFromMap(iss, pathLineMap);
    }
  });

  const hasBlocking = issues.some((i) => i.severity === 'error' || i.severity === 'unsupported');
  return {
    ok: !hasBlocking && ops.length > 0,
    mode: 'json',
    ops,
    issues,
  };
}

// =====================================================================
// Executor (with automatic ID generation & resourceCost ID resolution)
// =====================================================================

function resolveResourceCostRef(
  rc: ResourceCost | undefined,
  charId: string | undefined,
  extraResMap: Map<string, { id: string; name: string }>,
): ResourceCost | undefined {
  if (!rc) return undefined;
  const state = useAppStore.getState();
  const key = (rc.resourceName ?? '').trim().toLowerCase();
  if (key && extraResMap.has(key)) {
    const hit = extraResMap.get(key)!;
    return { resourceId: hit.id, resourceName: hit.name, amount: Math.max(1, rc.amount || 1) };
  }
  if (charId) {
    const ch = state.characters[charId];
    const cls = state.library.classes.find((c) => c.id === ch?.classId);
    for (const r of cls?.resources ?? []) {
      if (r.id === rc.resourceId || r.name.trim().toLowerCase() === key) {
        return { resourceId: r.id, resourceName: r.name, amount: Math.max(1, rc.amount || 1) };
      }
    }
    for (const f of ch?.features ?? []) {
      if (f.id === rc.resourceId || f.name.trim().toLowerCase() === key) {
        return { resourceId: f.id, resourceName: f.name, amount: Math.max(1, rc.amount || 1) };
      }
    }
  }
  for (const cl of state.library.classes) {
    for (const r of cl.resources ?? []) {
      if (r.id === rc.resourceId || r.name.trim().toLowerCase() === key) {
        return { resourceId: r.id, resourceName: r.name, amount: Math.max(1, rc.amount || 1) };
      }
    }
  }
  return {
    resourceId: rc.resourceId || `res-${key || uid()}`,
    resourceName: rc.resourceName || rc.resourceId,
    amount: Math.max(1, rc.amount || 1),
  };
}

function hydrateGrants(
  grants: Grant[] | undefined,
  charId: string | undefined,
  extraResMap: Map<string, { id: string; name: string }>,
): Grant[] | undefined {
  if (!grants?.length) return undefined;
  return grants.map((raw) => {
    const g = { ...raw, id: raw.id || `g-${uid()}` } as Grant;
    if (g.kind === 'inline-action') {
      return {
        ...g,
        action: {
          ...g.action,
          actionTime: normalizeActionTime(g.action.actionTime) ?? 'action',
          resourceCost: resolveResourceCostRef(g.action.resourceCost, charId, extraResMap),
        },
      };
    }
    if (g.kind === 'skill-proficiency') {
      return {
        ...g,
        skillId: g.skillId ? normalizeSkillId(g.skillId) ?? g.skillId : undefined,
        chosenSkillId: g.chosenSkillId ? normalizeSkillId(g.chosenSkillId) ?? g.chosenSkillId : undefined,
        options: Array.isArray(g.options)
          ? g.options.map((s) => normalizeSkillId(s) ?? s)
          : undefined,
      };
    }
    if (g.kind === 'bonus' && g.target.type === 'skill') {
      return {
        ...g,
        target: {
          ...g.target,
          skillId: normalizeSkillId(g.target.skillId) ?? g.target.skillId,
        },
      };
    }
    return g;
  });
}

function hydrateFeature(
  raw: Record<string, unknown>,
  charId: string | undefined,
  extraResMap: Map<string, { id: string; name: string }>,
  defaultSource: SourceType = 'custom',
): CharacterFeature {
  const options = Array.isArray(raw.options)
    ? (raw.options as FeatureOption[]).map((opt) => ({
        ...opt,
        id: opt.id || `opt-${uid()}`,
        grants: hydrateGrants(opt.grants, charId, extraResMap),
      }))
    : undefined;
  return {
    ...(raw as unknown as CharacterFeature),
    id: (raw.id as string) || `feat-${uid()}`,
    name: String(raw.name ?? 'Unnamed Feature').trim(),
    source: (raw.source as SourceType) ?? defaultSource,
    description: String(raw.description ?? ''),
    reset: normalizeReset(raw.reset) ?? 'none',
    resourceCost: resolveResourceCostRef(raw.resourceCost as ResourceCost | undefined, charId, extraResMap),
    grants: hydrateGrants(raw.grants as Grant[] | undefined, charId, extraResMap),
    options,
  };
}

function findClassInStore(
  classRef: { classId?: unknown; className?: unknown },
  activeCharId?: string,
): ClassEntry | undefined {
  const s = useAppStore.getState();
  const idStr = typeof classRef.classId === 'string' ? classRef.classId : undefined;
  const nameStr = typeof classRef.className === 'string' ? classRef.className : undefined;
  if ((!idStr || idStr === 'current') && (!nameStr || nameStr === 'current') && activeCharId) {
    const ch = s.characters[activeCharId];
    return s.library.classes.find((c) => c.id === ch?.classId);
  }
  if (idStr) {
    const byId = s.library.classes.find((c) => c.id === idStr);
    if (byId) return byId;
  }
  if (nameStr) {
    return s.library.classes.find((c) => c.name.trim().toLowerCase() === nameStr.trim().toLowerCase());
  }
  return undefined;
}

export function executeCodexPlan(
  plan: CodexParseResult,
  activeCharId?: string,
): { executed: string[]; snapshot: CodexUndoSnapshot } {
  const before = useAppStore.getState();
  const snapshot: CodexUndoSnapshot = {
    characters: JSON.parse(JSON.stringify(before.characters)),
    library: JSON.parse(JSON.stringify(before.library)),
    timestamp: Date.now(),
    summary: `${plan.ops.length} operation${plan.ops.length === 1 ? '' : 's'}`,
  };

  const executed: string[] = [];
  const extraResMap = new Map<string, { id: string; name: string }>();

  for (const planned of plan.ops) {
    const store = useAppStore.getState();
    const item = planned.raw;
    const op = planned.op;

    if (op === 'cli_hp_delta' && activeCharId) {
      const ch = store.characters[activeCharId];
      if (!ch) continue;
      const cls = store.library.classes.find((c) => c.id === ch.classId);
      const derived = deriveCharacter(ch, cls, store.library);
      const delta = Number(item.delta ?? 0);
      let curHp = ch.hpCurrent;
      let temp = ch.hpTemp;
      if (delta < 0) {
        let dmg = -delta;
        const absorbed = Math.min(temp, dmg);
        temp -= absorbed;
        dmg -= absorbed;
        curHp = Math.max(0, curHp - dmg);
      } else {
        curHp = Math.min(derived.hpMax, curHp + delta);
      }
      store.setHp(activeCharId, curHp, temp);
      executed.push(planned.summary);
      continue;
    }

    if (op === 'cli_rest_short' && activeCharId) {
      store.shortRest(activeCharId, { rolled: 0, count: 0 });
      executed.push(planned.summary);
      continue;
    }
    if (op === 'cli_rest_long' && activeCharId) {
      store.longRest(activeCharId);
      executed.push(planned.summary);
      continue;
    }
    if (op === 'cli_give' && activeCharId) {
      const cat = item.category as 'spells' | 'features' | 'weapons' | 'items';
      const entryId = String(item.libraryEntryId);
      const qty = Number(item.qty ?? 1);
      store.copyFromLibrary(activeCharId, cat, entryId, qty > 1 ? { qty } : undefined);
      executed.push(planned.summary);
      continue;
    }

    const data = (item.data ?? {}) as Record<string, unknown>;
    const target = (item.target as CodexTarget | undefined) ?? 'both';

    if (op === 'add_class') {
      const resources: ClassResourceDef[] = Array.isArray(data.resources)
        ? (data.resources as ClassResourceDef[]).map((r) => {
            const rid = r.id || `res-${uid()}`;
            extraResMap.set(r.name.trim().toLowerCase(), { id: rid, name: r.name.trim() });
            return {
              ...r,
              id: rid,
              name: r.name.trim(),
              minLevel: r.minLevel ?? 1,
              reset: normalizeReset(r.reset) ?? 'short',
            };
          })
        : [];
      const features = Array.isArray(data.features)
        ? (data.features as Record<string, unknown>[]).map((f) =>
            hydrateFeature(f, activeCharId, extraResMap, 'class'),
          )
        : [];
      const subclasses: SubclassEntry[] = Array.isArray(data.subclasses)
        ? (data.subclasses as SubclassEntry[]).map((sb) => ({
            ...sb,
            id: sb.id || `sub-${uid()}`,
            features: (sb.features ?? []).map((f) =>
              hydrateFeature(f as unknown as Record<string, unknown>, activeCharId, extraResMap, 'class'),
            ),
          }))
        : [];
      const newId = store.addClass({
        id: data.id as string | undefined,
        name: String(data.name).trim(),
        hitDie: Number(data.hitDie ?? 8),
        caster: (data.caster as CasterType) ?? 'none',
        primaryAbility: (data.primaryAbility as AbilityKey[]) ?? ['str'],
        saves: (data.saves as AbilityKey[]) ?? ['str', 'con'],
        resources: resources.length > 0 ? resources : undefined,
        features,
        subclasses,
      });
      if (item.assignToCurrent && activeCharId) {
        store.updateCharacter(activeCharId, { classId: newId, subclassId: undefined });
      }
      executed.push(planned.summary);
      continue;
    }

    if (op === 'patch_class') {
      const cls = findClassInStore(item, activeCharId);
      if (!cls) continue;
      const addedRes: ClassResourceDef[] = Array.isArray(data.addResources)
        ? (data.addResources as ClassResourceDef[]).map((r) => {
            const rid = r.id || `res-${uid()}`;
            extraResMap.set(r.name.trim().toLowerCase(), { id: rid, name: r.name.trim() });
            return {
              ...r,
              id: rid,
              name: r.name.trim(),
              minLevel: r.minLevel ?? 1,
              reset: normalizeReset(r.reset) ?? 'short',
            };
          })
        : [];
      const addedFeats = Array.isArray(data.addFeatures)
        ? (data.addFeatures as Record<string, unknown>[]).map((f) =>
            hydrateFeature(f, activeCharId, extraResMap, 'class'),
          )
        : [];
      const addedTrackers: CustomTrackerDef[] = Array.isArray(data.addCustomTrackers)
        ? (data.addCustomTrackers as CustomTrackerDef[]).map((t) => ({
            ...t,
            id: t.id || `ct-${uid()}`,
            name: String(t.name ?? 'Custom').trim(),
          }))
        : [];
      store.updateClass(cls.id, {
        ...(data.name ? { name: String(data.name) } : {}),
        ...(data.hitDie ? { hitDie: Number(data.hitDie) } : {}),
        ...(data.caster ? { caster: data.caster as CasterType } : {}),
        ...(data.primaryAbility ? { primaryAbility: data.primaryAbility as AbilityKey[] } : {}),
        ...(data.saves ? { saves: data.saves as AbilityKey[] } : {}),
        ...(addedRes.length > 0 ? { resources: [...(cls.resources ?? []), ...addedRes] } : {}),
        ...(addedTrackers.length > 0 ? { customTrackers: [...(cls.customTrackers ?? []), ...addedTrackers] } : {}),
        ...(addedFeats.length > 0 ? { features: [...(cls.features ?? []), ...addedFeats] } : {}),
      });
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_subclass') {
      const cls = findClassInStore(item, activeCharId);
      if (!cls) continue;
      const subId = store.addSubclass(cls.id, String(data.name).trim());
      const features = Array.isArray(data.features)
        ? (data.features as Record<string, unknown>[]).map((f) =>
            hydrateFeature(f, activeCharId, extraResMap, 'class'),
          )
        : [];
      store.updateSubclass(cls.id, subId, {
        description: data.description as string | undefined,
        caster: data.caster as CasterType | undefined,
        features,
      });
      if (item.assignToCurrent && activeCharId) {
        store.updateCharacter(activeCharId, { classId: cls.id, subclassId: subId });
      }
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_feature') {
      if (target === 'class') {
        const cls = findClassInStore(item, activeCharId);
        if (!cls) continue;
        const feat = hydrateFeature(data, activeCharId, extraResMap, 'class');
        if (typeof item.subclassName === 'string' && item.subclassName.trim()) {
          const sb = cls.subclasses.find(
            (s) => s.name.trim().toLowerCase() === String(item.subclassName).trim().toLowerCase(),
          );
          if (sb) {
            store.updateSubclass(cls.id, sb.id, { features: [...(sb.features ?? []), feat] });
          }
        } else {
          store.updateClass(cls.id, { features: [...(cls.features ?? []), feat] });
        }
        executed.push(planned.summary);
        continue;
      }
      const feat = hydrateFeature(data, activeCharId, extraResMap, (data.source as SourceType) ?? 'custom');
      const { id: _fid, ...featPayload } = feat;
      if (target === 'library' || target === 'both') {
        store.addLibraryEntry('features', featPayload);
      }
      if ((target === 'character' || target === 'both') && activeCharId) {
        store.addFeature(activeCharId, featPayload);
      }
      executed.push(planned.summary);
      continue;
    }

    if (op === 'patch_feature') {
      const matchesFeature = (f: CharacterFeature) =>
        (item.featureId && f.id === item.featureId) ||
        (item.featureName && f.name.trim().toLowerCase() === String(item.featureName).trim().toLowerCase());

      if (target === 'class') {
        const cls = findClassInStore(item, activeCharId);
        if (cls) {
          if (typeof item.subclassName === 'string' && item.subclassName.trim()) {
            const sb = cls.subclasses.find(
              (s) => s.name.trim().toLowerCase() === String(item.subclassName).trim().toLowerCase(),
            );
            const match = sb?.features?.find(matchesFeature);
            if (sb && match) {
              const hydrated = hydrateFeature({ ...match, ...data }, activeCharId, extraResMap, 'class');
              store.updateClassFeature(cls.id, sb.id, match.id, hydrated);
            }
          } else {
            const match = (cls.features ?? []).find(matchesFeature);
            if (match) {
              const hydrated = hydrateFeature({ ...match, ...data }, activeCharId, extraResMap, 'class');
              store.updateClassFeature(cls.id, null, match.id, hydrated);
            }
          }
        }
        executed.push(planned.summary);
        continue;
      }

      if (target === 'library') {
        const match = store.library.features.find(matchesFeature);
        if (match) {
          const hydrated = hydrateFeature({ ...match, ...data }, activeCharId, extraResMap, match.source);
          store.updateLibraryEntry('features', match.id, hydrated);
        }
        executed.push(planned.summary);
        continue;
      }

      if (activeCharId) {
        const ch = store.characters[activeCharId];
        if (!ch) continue;
        const match = ch.features.find(matchesFeature);
        if (match) {
          const hydrated = hydrateFeature({ ...match, ...data }, activeCharId, extraResMap, match.source);
          store.updateFeature(activeCharId, match.id, hydrated);
        }
        executed.push(planned.summary);
      }
      continue;
    }

    if (op === 'add_weapon') {
      const rc = resolveResourceCostRef(data.resourceCost as ResourceCost | undefined, activeCharId, extraResMap);
      const grants = hydrateGrants(data.grants as Grant[] | undefined, activeCharId, extraResMap);
      const ammo = data.ammo as WeaponAmmo | undefined;
      if ((target === 'character' || target === 'both') && activeCharId) {
        store.addWeapon(activeCharId, {
          name: String(data.name).trim(),
          ability: (data.ability as AbilityKey) ?? 'str',
          damageDice: String(data.damageDice ?? '1d6'),
          damageType: String(data.damageType ?? 'slashing'),
          proficient: data.proficient !== false,
          addAbilityToDamage: data.addAbilityToDamage === false ? false : undefined,
          masteryId: data.masteryId as string | undefined,
          bonus: data.bonus !== undefined ? Number(data.bonus) : undefined,
          resourceCost: rc,
          ammo,
          notes: data.notes as string | undefined,
          description: data.description as string | undefined,
          weight: data.weight !== undefined ? Number(data.weight) : undefined,
          attunable: Boolean(data.attunable) || undefined,
          grants,
        });
      }
      if (target === 'library' || target === 'both') {
        store.addLibraryEntry('items', {
          name: String(data.name).trim(),
          qty: 1,
          weight: data.weight !== undefined ? Number(data.weight) : undefined,
          equipped: false,
          attunable: Boolean(data.attunable) || undefined,
          notes: data.notes as string | undefined,
          description: data.description as string | undefined,
          grants,
          weapon: {
            ability: (data.ability as AbilityKey) ?? 'str',
            damageDice: String(data.damageDice ?? '1d6'),
            damageType: String(data.damageType ?? 'slashing'),
            proficient: data.proficient !== false,
            addAbilityToDamage: data.addAbilityToDamage === false ? false : undefined,
            masteryId: data.masteryId as string | undefined,
            bonus: data.bonus !== undefined ? Number(data.bonus) : undefined,
            resourceCost: rc,
            ammo: ammo ? { ...ammo, ammoItemId: undefined } : undefined,
          },
        });
      }
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_item') {
      const grants = hydrateGrants(data.grants as Grant[] | undefined, activeCharId, extraResMap);
      const payload: Omit<InventoryItem, 'id'> = {
        name: String(data.name).trim(),
        qty: Math.max(0, Number(data.qty ?? 1)),
        weight: data.weight !== undefined ? Number(data.weight) : undefined,
        description: data.description as string | undefined,
        notes: data.notes as string | undefined,
        attunable: Boolean(data.attunable) || undefined,
        attuned: Boolean(data.attuned) || undefined,
        equipped: data.equipped !== undefined ? Boolean(data.equipped) : true,
        usesFormula: data.usesFormula as string | undefined,
        reset: normalizeReset(data.reset),
        rechargeFormula: data.rechargeFormula as string | undefined,
        grants,
      };
      if (target === 'library' || target === 'both') store.addLibraryEntry('items', payload);
      if ((target === 'character' || target === 'both') && activeCharId) store.addInventory(activeCharId, payload);
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_spell') {
      const rc = resolveResourceCostRef(data.resourceCost as ResourceCost | undefined, activeCharId, extraResMap);
      const payload: Omit<SpellEntry, 'id'> = {
        name: String(data.name).trim(),
        level: Math.max(0, Math.min(9, Number(data.level ?? 0))),
        school: (data.school as SpellSchool) ?? 'Evocation',
        castingTime: String(data.castingTime ?? 'Action'),
        range: String(data.range ?? '60 ft'),
        components: String(data.components ?? 'V, S'),
        duration: String(data.duration ?? 'Instantaneous'),
        concentration: Boolean(data.concentration) || undefined,
        ritual: Boolean(data.ritual) || undefined,
        description: String(data.description ?? ''),
        higherLevels: data.higherLevels as string | undefined,
        prepared: data.prepared !== false,
        alwaysPrepared: Boolean(data.alwaysPrepared) || undefined,
        source: (data.source as SourceType) ?? 'custom',
        sourceLabel: data.sourceLabel as string | undefined,
        spellLists: Array.isArray(data.spellLists) ? (data.spellLists as string[]) : undefined,
        freeUses: data.freeUses as SpellEntry['freeUses'],
        resourceCost: rc,
      };
      if (target === 'library' || target === 'both') store.addLibraryEntry('spells', payload);
      if ((target === 'character' || target === 'both') && activeCharId) store.addSpell(activeCharId, payload);
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_action') {
      const rc = resolveResourceCostRef(data.resourceCost as ResourceCost | undefined, activeCharId, extraResMap);
      const slot = normalizeActionTime(data.actionTime) ?? 'action';
      const actionPayload: Omit<CharacterAction, 'id'> = {
        name: String(data.name).trim(),
        actionTime: slot,
        description: data.description as string | undefined,
        range: data.range as string | undefined,
        ability: data.ability as AbilityKey | undefined,
        skill: data.skill as string | undefined,
        proficient: data.proficient !== false,
        damageDice: data.damageDice as string | undefined,
        damageType: data.damageType as string | undefined,
        saveAbility: data.saveAbility as AbilityKey | undefined,
        saveAbility2: data.saveAbility2 as AbilityKey | undefined,
        notes: data.notes as string | undefined,
        resourceCost: rc,
      };
      if ((target === 'character' || target === 'both') && activeCharId) {
        store.addAction(activeCharId, actionPayload);
      }
      if (target === 'library' || target === 'both') {
        store.addLibraryEntry('basicActions', {
          name: actionPayload.name,
          slot: slot === 'bonus' || slot === 'reaction' || slot === 'free' ? slot : 'action',
          meta: actionPayload.range,
          description: actionPayload.description || actionPayload.name,
        });
      }
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_species') {
      const sp = data as unknown as Omit<SpeciesEntry, 'id'>;
      store.addLibraryEntry('species', {
        ...sp,
        features: (sp.features ?? []).map((f) =>
          hydrateFeature(f as unknown as Record<string, unknown>, activeCharId, extraResMap, 'species'),
        ),
      });
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_background') {
      const bg = data as unknown as Omit<BackgroundEntry, 'id'>;
      store.addLibraryEntry('backgrounds', {
        ...bg,
        features: (bg.features ?? []).map((f) =>
          hydrateFeature(f as unknown as Record<string, unknown>, activeCharId, extraResMap, 'background'),
        ),
      });
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_glossary') {
      store.addLibraryEntry('glossary', data as unknown as Omit<GlossaryTerm, 'id'>);
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_note_person' && activeCharId) {
      const ch = store.characters[activeCharId];
      if (!ch) continue;
      const entry: NotePersonEntry = {
        id: uid(),
        name: String(data.name ?? 'Unnamed').trim(),
        role: data.role as string | undefined,
        location: data.location as string | undefined,
        attitude: (data.attitude as NotePersonEntry['attitude']) ?? 'neutral',
        notes: data.notes as string | undefined,
      };
      store.updateCharacter(activeCharId, {
        notesData: { ...(ch.notesData ?? {}), people: [entry, ...(ch.notesData?.people ?? [])] },
      });
      executed.push(planned.summary);
      continue;
    }

    if (op === 'add_note_org' && activeCharId) {
      const ch = store.characters[activeCharId];
      if (!ch) continue;
      const entry: NoteOrgItemEntry = {
        id: uid(),
        name: String(data.name ?? 'Unnamed').trim(),
        kind: (data.kind as NoteOrgItemEntry['kind']) ?? 'organization',
        details: data.details as string | undefined,
      };
      store.updateCharacter(activeCharId, {
        notesData: {
          ...(ch.notesData ?? {}),
          orgsAndStuff: [entry, ...(ch.notesData?.orgsAndStuff ?? [])],
        },
      });
      executed.push(planned.summary);
      continue;
    }

    if (op === 'append_notes' && activeCharId) {
      const ch = store.characters[activeCharId];
      if (!ch) continue;
      const text = String(item.text ?? '');
      store.updateCharacter(activeCharId, {
        notes: ch.notes ? `${ch.notes}\n\n${text}` : text,
      });
      executed.push(planned.summary);
      continue;
    }

    if ((op === 'add_board' || op === 'add_board_node' || op === 'add_board_edge') && activeCharId) {
      const ch = useAppStore.getState().characters[activeCharId];
      if (!ch) continue;
      const nd = ch.notesData ?? {};
      const peopleList = [...(nd.people ?? [])];
      const orgList = [...(nd.orgsAndStuff ?? [])];
      const boardsList: InvestigationBoard[] =
        (nd.boards ?? []).length > 0
          ? nd.boards!.map((b) => ({ ...b, nodes: [...b.nodes], edges: [...b.edges] }))
          : [
              {
                id: 'board-default',
                name: 'Campaign Board 1',
                nodes: [],
                edges: [],
                viewport: { x: 80, y: 80, zoom: 1 },
              },
            ];

      const getOrCreateBoard = (bName?: string): InvestigationBoard => {
        const trimmed = bName?.trim();
        if (trimmed) {
          const found = boardsList.find((b) => b.name.toLowerCase() === trimmed.toLowerCase());
          if (found) return found;
          const created: InvestigationBoard = {
            id: `board-${uid()}`,
            name: trimmed,
            nodes: [],
            edges: [],
            viewport: { x: 80, y: 80, zoom: 1 },
          };
          boardsList.push(created);
          return created;
        }
        return boardsList.find((b) => b.id === nd.activeBoardId) ?? boardsList[0];
      };

      const resolveNodeTitle = (n: InvestigationBoardNode): string => {
        if (n.kind === 'person') {
          return peopleList.find((p) => p.id === n.refId)?.name ?? n.title ?? '';
        }
        if (n.kind === 'org') {
          return orgList.find((o) => o.id === n.refId)?.name ?? n.title ?? '';
        }
        return n.title ?? '';
      };

      if (op === 'add_board') {
        const b = getOrCreateBoard(String(data.name ?? 'Board'));
        store.updateCharacter(activeCharId, {
          notesData: {
            ...nd,
            boards: boardsList,
            activeBoardId: data.setActive === false ? nd.activeBoardId ?? b.id : b.id,
          },
        });
        executed.push(planned.summary);
        continue;
      }

      if (op === 'add_board_node') {
        const board = getOrCreateBoard(typeof item.boardName === 'string' ? item.boardName : undefined);
        const nodeKind =
          data.kind === 'person' || data.kind === 'org' || data.kind === 'custom'
            ? data.kind
            : 'custom';
        const nodeName = String(data.name ?? data.title ?? 'Card').trim();
        let refId: string | undefined;

        if (nodeKind === 'person') {
          let p = peopleList.find((x) => x.name.toLowerCase() === nodeName.toLowerCase());
          if (!p) {
            p = {
              id: uid(),
              name: nodeName,
              role: typeof data.subtitle === 'string' ? data.subtitle : undefined,
              attitude: 'neutral',
              notes: typeof data.notes === 'string' ? data.notes : undefined,
            };
            peopleList.push(p);
          }
          refId = p.id;
        } else if (nodeKind === 'org') {
          let o = orgList.find((x) => x.name.toLowerCase() === nodeName.toLowerCase());
          if (!o) {
            o = {
              id: uid(),
              name: nodeName,
              kind: 'organization',
              details: typeof data.notes === 'string' ? data.notes : undefined,
            };
            orgList.push(o);
          }
          refId = o.id;
        }

        const idxCount = board.nodes.length;
        const autoX = 80 + (idxCount % 4) * 260;
        const autoY = 80 + Math.floor(idxCount / 4) * 180;
        const newNode: InvestigationBoardNode = {
          id: (typeof data.id === 'string' && data.id) || `node-${uid()}`,
          kind: nodeKind,
          refId,
          title: nodeKind === 'custom' ? nodeName : undefined,
          subtitle: typeof data.subtitle === 'string' ? data.subtitle : undefined,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          x: typeof data.x === 'number' ? data.x : autoX,
          y: typeof data.y === 'number' ? data.y : autoY,
          isGroup: Boolean(data.isGroup),
          memberIds: data.isGroup ? [] : undefined,
          isDeck: Boolean(data.isDeck) || undefined,
          deckCardIds: data.isDeck ? [] : undefined,
          deckActiveIndex: data.isDeck ? 0 : undefined,
          deckOffsets: data.isDeck ? {} : undefined,
          hidden: Boolean(data.hidden) || undefined,
          old: Boolean(data.old) || undefined,
          color: typeof data.color === 'string' ? (data.color as InvestigationEdgeColor) : undefined,
        };
        board.nodes.push(newNode);

        if (typeof data.groupName === 'string' && data.groupName.trim()) {
          const gName = data.groupName.trim().toLowerCase();
          const groupNode = board.nodes.find(
            (n) => n.id !== newNode.id && resolveNodeTitle(n).toLowerCase() === gName,
          );
          if (groupNode) {
            groupNode.isGroup = true;
            groupNode.memberIds = [...(groupNode.memberIds ?? []), newNode.id];
          }
        }

        if (typeof data.deckName === 'string' && data.deckName.trim()) {
          const dName = data.deckName.trim().toLowerCase();
          const deckNode = board.nodes.find(
            (n) => n.id !== newNode.id && resolveNodeTitle(n).toLowerCase() === dName,
          );
          if (deckNode) {
            deckNode.isDeck = true;
            deckNode.deckCardIds = [...(deckNode.deckCardIds ?? []), newNode.id];
            deckNode.deckOffsets = {
              ...(deckNode.deckOffsets ?? {}),
              [newNode.id]: {
                dx: Math.round(newNode.x - deckNode.x),
                dy: Math.round(newNode.y - deckNode.y),
              },
            };
          }
        }

        store.updateCharacter(activeCharId, {
          notesData: {
            ...nd,
            people: peopleList,
            orgsAndStuff: orgList,
            boards: boardsList,
            activeBoardId: board.id,
          },
        });
        executed.push(planned.summary);
        continue;
      }

      if (op === 'add_board_edge') {
        const board = getOrCreateBoard(typeof item.boardName === 'string' ? item.boardName : undefined);
        const fromQ = String(data.from ?? '').trim().toLowerCase();
        const toQ = String(data.to ?? '').trim().toLowerCase();
        const fromNode = board.nodes.find((n) => resolveNodeTitle(n).toLowerCase() === fromQ);
        const toNode = board.nodes.find((n) => resolveNodeTitle(n).toLowerCase() === toQ);
        if (fromNode && toNode && fromNode.id !== toNode.id) {
          const edge: InvestigationBoardEdge = {
            id: (typeof data.id === 'string' && data.id) || `edge-${uid()}`,
            fromNodeId: fromNode.id,
            toNodeId: toNode.id,
            label: typeof data.label === 'string' ? data.label : undefined,
            color:
              data.color === 'oxblood' ||
              data.color === 'royal' ||
              data.color === 'forest' ||
              data.color === 'gold' ||
              data.color === 'ink'
                ? data.color
                : 'oxblood',
            style: data.style === 'dashed' ? 'dashed' : 'solid',
            arrow:
              data.arrow === 'to' || data.arrow === 'both' || data.arrow === 'none'
                ? data.arrow
                : 'none',
            old: Boolean(data.old),
            hidden: Boolean(data.hidden) || undefined,
            attachedRefs: Array.isArray(data.attachments)
              ? (data.attachments as { kind?: string; name?: string }[])
                  .map((att) => {
                    const aName = String(att?.name ?? '').trim().toLowerCase();
                    if (!aName) return null;
                    if (att.kind === 'person') {
                      const p = peopleList.find((x) => x.name.toLowerCase() === aName);
                      return p ? { kind: 'person' as const, refId: p.id } : null;
                    }
                    if (att.kind === 'org') {
                      const o = orgList.find((x) => x.name.toLowerCase() === aName);
                      return o ? { kind: 'org' as const, refId: o.id } : null;
                    }
                    const bn = board.nodes.find((x) => resolveNodeTitle(x).toLowerCase() === aName);
                    return bn ? { kind: 'node' as const, refId: bn.id } : null;
                  })
                  .filter((x): x is NonNullable<typeof x> => Boolean(x))
              : undefined,
          };
          board.edges.push(edge);
          store.updateCharacter(activeCharId, {
            notesData: {
              ...nd,
              boards: boardsList,
              activeBoardId: board.id,
            },
          });
        }
        executed.push(planned.summary);
        continue;
      }
    }

    if (op === 'add_custom_tracker') {
      const tracker: CustomTrackerDef = {
        ...(data as unknown as CustomTrackerDef),
        id: (data.id as string) || `ct-${uid()}`,
        name: String(data.name ?? 'Custom').trim(),
      };
      if (target === 'class') {
        const cls = findClassInStore(item, activeCharId);
        if (cls) {
          store.updateClass(cls.id, {
            customTrackers: [...(cls.customTrackers ?? []), tracker],
          });
        }
      } else if (activeCharId) {
        const ch = store.characters[activeCharId];
        if (ch) {
          store.updateCharacter(activeCharId, {
            customTrackers: [...(ch.customTrackers ?? []), tracker],
          });
        }
      }
      executed.push(planned.summary);
      continue;
    }

    if (op === 'patch_character' && activeCharId) {
      const ch = store.characters[activeCharId];
      if (!ch) continue;
      const patch: Partial<Character> = { ...(data as Partial<Character>) };
      if (data.hitDieOverride === null) {
        patch.hitDieOverride = undefined;
      } else if (
        data.hitDieOverride === 6 ||
        data.hitDieOverride === 8 ||
        data.hitDieOverride === 10 ||
        data.hitDieOverride === 12
      ) {
        patch.hitDieOverride = data.hitDieOverride;
      }
      if (typeof data.hitDiceUsed === 'number') {
        patch.hitDiceUsed = Math.max(0, Math.floor(data.hitDiceUsed));
      }
      if (data.abilities && isPlainObject(data.abilities)) {
        patch.abilities = { ...ch.abilities, ...(data.abilities as Partial<Character['abilities']>) };
      }
      if (data.skills && isPlainObject(data.skills)) {
        const normalizedSkills: Character['skills'] = { ...ch.skills };
        for (const [k, v] of Object.entries(data.skills as Record<string, unknown>)) {
          const normKey = normalizeSkillId(k) ?? k;
          if (v === 'none' || v === 'prof' || v === 'expert') {
            normalizedSkills[normKey] = v;
          }
        }
        patch.skills = normalizedSkills;
      }
      const incomingSaves = Array.isArray(data.proficientSaves)
        ? (data.proficientSaves as AbilityKey[])
        : Array.isArray(data.savingThrows)
        ? (data.savingThrows as AbilityKey[])
        : undefined;
      if (incomingSaves) {
        patch.proficientSaves = Array.from(
          new Set([...(ch.proficientSaves ?? []), ...incomingSaves]),
        );
        delete (patch as Record<string, unknown>).savingThrows;
      }
      if (data.proficiencies && isPlainObject(data.proficiencies)) {
        const incoming = data.proficiencies as Partial<Character['proficiencies']>;
        patch.proficiencies = {
          armor: Array.from(new Set([...(ch.proficiencies?.armor ?? []), ...(incoming.armor ?? [])])),
          weapons: Array.from(new Set([...(ch.proficiencies?.weapons ?? []), ...(incoming.weapons ?? [])])),
          tools: Array.from(new Set([...(ch.proficiencies?.tools ?? []), ...(incoming.tools ?? [])])),
          languages: Array.from(new Set([...(ch.proficiencies?.languages ?? []), ...(incoming.languages ?? [])])),
        };
      }
      if (data.currency && isPlainObject(data.currency)) {
        patch.currency = { ...(ch.currency ?? {}), ...(data.currency as Partial<NonNullable<Character['currency']>>) };
      }
      if (data.bonuses && isPlainObject(data.bonuses)) {
        patch.bonuses = { ...(ch.bonuses ?? {}), ...(data.bonuses as Partial<NonNullable<Character['bonuses']>>) };
      }
      if (data.defenses && isPlainObject(data.defenses)) {
        patch.defenses = { ...(ch.defenses ?? {}), ...(data.defenses as Partial<NonNullable<Character['defenses']>>) };
      }
      store.updateCharacter(activeCharId, patch);
      executed.push(planned.summary);
    }
  }

  return { executed, snapshot };
}

export function restoreCodexUndoSnapshot(snapshot: CodexUndoSnapshot) {
  useAppStore.setState({
    characters: snapshot.characters,
    library: snapshot.library,
  });
}

// =====================================================================
// LLM System Prompt Generator (always in sync with supported ops!)
// =====================================================================

export function buildCodexLlmPrompt(
  activeChar: Character | undefined,
  library: Library,
  includeCharContext: boolean,
): string {
  const lines: string[] = [
    'You are generating a JSON Codex Script for "The Adventurer\'s Codex" (D&D 2024 character sheet app).',
    '',
    'CRITICAL RULES:',
    '1. Output ONLY a valid JSON array of operation objects (no prose outside JSON).',
    '2. NEVER invent fields or operations not listed below — the app runs a STRICT validator and rejects unknown keys.',
    '3. If the user\'s homebrew requires a mechanical system that does NOT exist in the schema below (e.g. automated conditional triggers, custom secondary meters beyond resources, dynamic spell-slot transformation rules, etc.), DO NOT fake it or silently drop it. Instead, include:',
    '   { "op": "unsupported", "feature": "<name>", "missingSystem": "<short name>", "details": "<why it cannot be modeled>" }',
    '4. Only ADD and PATCH operations exist (no deletions). Missing "id" fields are auto-generated.',
    '5. Text descriptions support keyword markup: \\\\word\\\\ (do not link), \\s\\Spell Name\\\\ (link spell), \\w\\Weapon Property\\\\, \\c\\Condition\\\\.',
    '',
    'SUPPORTED OPERATIONS:',
    '- { "op": "add_class", "assignToCurrent"?: boolean, "data": { name, hitDie: 6|8|10|12, caster: "none"|"full"|"half"|"third"|"pact", primaryAbility: AbilityKey[], saves: AbilityKey[], resources?: ClassResourceDef[], customTrackers?: CustomTrackerDef[], features?: Feature[], subclasses?: Subclass[] } }',
    '- { "op": "patch_class", "classId"?: string, "className"?: string|"current", "data": { name?, hitDie?, caster?, primaryAbility?, saves?, addResources?: ClassResourceDef[], addCustomTrackers?: CustomTrackerDef[], addFeatures?: Feature[] } }',
    '- { "op": "add_subclass", "classId"?: string, "className"?: string|"current", "assignToCurrent"?: boolean, "data": { name, description?, caster?, features?: Feature[] } }',
    '- { "op": "add_feature", "target": "library"|"character"|"both"|"class", "className"?: string|"current", "subclassName"?: string, "data": Feature }',
    '- { "op": "patch_feature", "target"?: "character"|"class"|"library", "className"?: string|"current", "subclassName"?: string, "featureName"?: string, "featureId"?: string, "data": Partial<Feature> }',
    '- { "op": "add_weapon", "target": "library"|"character"|"both", "data": { name, ability: "str"|"dex"|..., damageDice, damageType, proficient?, addAbilityToDamage?: boolean (default true; set false to omit ability mod from damage), masteryId?: "cleave"|"graze"|"nick"|"push"|"sap"|"slow"|"topple"|"vex", bonus?, weight?, equipped?, attunable?, attuned?, notes?, description?, ammo?: WeaponAmmo, resourceCost?: ResourceCost, grants?: Grant[] } }',
    '- { "op": "add_item", "target": "library"|"character"|"both", "data": { name, qty?, weight?, description?, notes?, attunable?, attuned?, equipped?, usesFormula?, reset?, rechargeFormula?, grants?: Grant[] } }',
    '- { "op": "add_spell", "target": "library"|"character"|"both", "data": { name, level: 0..9, school, castingTime, range, components, duration, concentration?, ritual?, description, higherLevels?, alwaysPrepared?, spellLists?: string[], freeUses?: GrantUses, resourceCost?: ResourceCost } }',
    '- { "op": "add_action", "target": "library"|"character"|"both", "data": InlineAction }',
    '- { "op": "add_species", "data": { name, description?, creatureType?, size?, speed?, darkvision?, features?: Feature[] } }',
    '- { "op": "add_background", "data": { name, description?, abilities?: AbilityKey[], featName?, skills?: string[], toolProficiency?, features?: Feature[] } }',
    '- { "op": "add_glossary", "data": { name, description, aliases?: string[] } }',
    '- { "op": "add_note_person", "data": { name, role?, location?, attitude?: "ally"|"neutral"|"enemy"|"unknown", notes? } }',
    '- { "op": "add_note_org", "data": { name, kind: "organization"|"place"|"item"|"quest"|"other", details? } }',
    '- { "op": "append_notes", "text": string }',
    '- { "op": "add_board", "data": { name: string, setActive?: boolean } } (creates or reuses an Investigation Board in Notes)',
    '- { "op": "add_board_node", "boardName"?: string, "data": { kind: "person"|"org"|"custom", name: string, subtitle?: string, notes?: string, x?: number, y?: number, isGroup?: boolean, groupName?: string, isDeck?: boolean, deckName?: string, hidden?: boolean, old?: boolean } } (pins a synced person/org or board-only clue card; pass groupName to stack inside a group, or isDeck/deckName to bundle into a scrollable Card Deck)',
    '- { "op": "add_board_edge", "boardName"?: string, "data": { from: string, to: string, label?: string, color?: "oxblood"|"royal"|"forest"|"gold"|"ink", style?: "solid"|"dashed", arrow?: "none"|"to"|"both", old?: boolean, hidden?: boolean, attachments?: [{ kind: "person"|"org"|"node", name: string }] } } (connects two board cards or stacked members by name, optionally attaching items/articles directly to the string)',
    '- { "op": "add_custom_tracker", "target": "character"|"class", "className"?: string|"current", "data": CustomTrackerDef }',
    '- { "op": "patch_character", "data": { name?, level?: 0..20, hpCurrent?, hpTemp?, hpMaxOverride?, hitDieOverride?: 6|8|10|12|null, hitDiceUsed?: number, ac?, speed?, alignment?, abilities?, skills?: Record<skillId, "none"|"prof"|"expert">, proficientSaves?: AbilityKey[], proficiencies?: { armor?, weapons?, tools?, languages? }, currency?: { cp?, sp?, ep?, gp?, pp? }, defenses?: { resistances?, immunities?, vulnerabilities?, senses? }, bonuses?, customTrackers?: CustomTrackerDef[], notes? } }',
    '',
    'KEY SUB-STRUCTURES:',
    '- ClassResourceDef: { name, description?, minLevel?: 1..20, scalingMode: "formula"|"table", formula?: string (vars: LEVEL, HALF_LEVEL, HALF_LEVEL_UP, PB, STR, DEX, CON, INT, WIS, CHA), levelTiers?: [{ level, value }], reset: "none"|"short"|"long"|"dawn", rechargeFormula?, dieLabel? }',
    '- CustomTrackerDef: { name, kind: "stat"|"dice", description?, minLevel?: 1..20, formula?: string (for kind:"stat"; vars: LEVEL, HALF_LEVEL, HALF_LEVEL_UP, PB, STR..CHA, STR_SCORE..CHA_SCORE, SKILL:<skillId>), displayStyle?: "mod"|"plain"|"dc", baseDice?: string (for kind:"dice", e.g. "1d6"), diceByLevel?: [{ level, dice }] }',
    '- ResourceCost: { resourceName: string, amount: number } (must match an existing resource or one created earlier in this batch)',
    '- GrantUses: { formula: string, reset: "none"|"short"|"long"|"dawn", rechargeFormula?: string }',
    '- Feature: { name, source?: "class"|"species"|"background"|"feat"|"custom", sourceLabel?, level?: 1..20, description, usesFormula?, reset?: "none"|"short"|"long"|"dawn", rechargeFormula?, resourceCost?: ResourceCost, grants?: Grant[], options?: FeatureOption[], optionPrompt?, optionChoicesCount?, optionChoicesByLevel?: [{ level, count }], proficiencyGrants?: { armor?, weapons?, tools?, savingThrows?, allSkills? } }',
    '- FeatureOption: { name, description, level?, grants?: Grant[] } (great for selectable/prepared sub-abilities where each option grants an inline-action!)',
    '- InlineAction: { name, actionTime: "action"|"bonus"|"reaction"|"free", range?, ability?, skill?, proficient?, damageDice?, damageType?, saveAbility?, saveAbility2?, description?, notes?, resourceCost?: ResourceCost }',
    '- Grant (union):',
    '  * { kind: "inline-action", action: InlineAction, uses?: GrantUses, level? }',
    '  * { kind: "spell", librarySpellId: string, alwaysPrepared?, uses?: GrantUses, level? }',
    '  * { kind: "spell-choice", constraints: { maxLevel?: number, exactLevel?: number, classes?: string[], schools?: string[] }, alwaysPrepared?, uses?: GrantUses, level? }',
    '  * { kind: "bonus", target: { type: "scalar", key: "ac"|"hpMax"|"speed"|"initiative"|"passivePerception"|"spellSaveDc"|"spellAttack"|"attunementSlots"|"maxConcentrations" } | { type: "ability"|"save", key: AbilityKey } | { type: "skill", skillId: string } | { type: "custom-stat", statName: string }, value: number, level? }',
    '  * { kind: "custom-dice-upgrade", diceName: string, mode: "set"|"add-count"|"step-size", dice?: string (for "set", e.g. "1d8"), amount?: number (for "add-count" or "step-size"), level? }',
    '  * { kind: "ability-choice", options?: AbilityKey[], value: number, alsoGrantSaveProficiency?: boolean, level? }',
    '  * { kind: "skill-proficiency", skillId?: string, options?: string[], tier: "prof"|"expert"|"prof-or-expert", level? }',
    `  * Valid skillId values (kebab-case): ${SKILLS.map((s) => s.id).join(', ')}`,
    '- WeaponAmmo: { mode: "quiver"|"loading"|"magazine", ammoType: string, ammoItemId?: string, reserve: number, capacity?: number, loaded?: number, reloadCost?: "free"|"attack"|"bonus"|"action", recoverable?: boolean } (auto-links to matching inventory ammo item or creates one)',
  ];

  if (includeCharContext && activeChar) {
    const cls = library.classes.find((c) => c.id === activeChar.classId);
    const sub = activeChar.subclassId
      ? cls?.subclasses?.find((s) => s.id === activeChar.subclassId)
      : undefined;
    const derived = deriveCharacter(activeChar, cls, library);
    const resByName = new Map<string, string>();
    for (const r of cls?.resources ?? []) {
      resByName.set(r.name.trim().toLowerCase(), `"${r.name}" (unlock Lv ${r.minLevel ?? 1}, reset ${r.reset})`);
    }
    for (const r of derived.specialResources) {
      resByName.set(r.name.trim().toLowerCase(), `"${r.name}" (max ${r.max}, reset ${r.reset})`);
    }
    const allRes = Array.from(resByName.values());
    const ammoItems = activeChar.inventory
      .filter((i) => !i.weapon)
      .map((i) => `"${i.name}" (qty ${i.qty})`);
    const featNames = Array.from(
      new Set([
        ...(cls?.features ?? []).map((f) => f.name),
        ...(activeChar.features ?? []).map((f) => f.name),
      ]),
    ).filter(Boolean);

    const trackerSummaries = derived.customTrackers.map((t) => `"${t.name}" (${t.kind}: ${t.displayValue})`);
    const boardSummaries = (activeChar.notesData?.boards ?? []).map(
      (b) => `"${b.name}" (${b.nodes.length} cards, ${b.edges.length} links)`,
    );

    lines.push(
      '',
      'ACTIVE CHARACTER CONTEXT:',
      `- Name: "${activeChar.name}" (Level ${activeChar.level})`,
      `- Class: "${cls?.name ?? activeChar.classId}"${sub ? ` · Subclass: "${sub.name}"` : ''}`,
      `- Existing Resources: ${allRes.length > 0 ? allRes.join(', ') : 'none'}`,
      `- Existing Custom Stats & Dice: ${trackerSummaries.length > 0 ? trackerSummaries.join(', ') : 'none'}`,
      `- Existing Investigation Boards: ${boardSummaries.length > 0 ? boardSummaries.join(', ') : 'none'}`,
      `- Existing Features: ${featNames.length > 0 ? featNames.slice(0, 20).join(', ') : 'none'}`,
      `- Existing Non-Weapon Inventory Items: ${ammoItems.length > 0 ? ammoItems.slice(0, 15).join(', ') : 'none'}`,
    );
  }

  return lines.join('\n');
}
