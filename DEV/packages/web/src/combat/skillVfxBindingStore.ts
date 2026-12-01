import rawSkillVfxBindings from './skillVfxBindings.json';
import type { PixelVfxKind, PixelVfxTheme } from '../canvas/pixelPaperDoll/pixelVfx.js';
import type { ResolvedCombatPixelVfxKind } from './vfxBindingResolver.js';
import {
  cloneVfxAnchorProfile,
  getBuiltinVfxAnchorProfile,
  normalizeVfxAnchorProfile,
  type VfxAnchorProfile,
} from '../canvas/vfxAnchorSystem.js';

export interface SkillVfxBindingEntry {
  spellId: string;
  name: string;
  description: string;
  school: string;
  vfxKind: ResolvedCombatPixelVfxKind | 'none';
  theme: PixelVfxTheme;
  /** 可选：该技能单独覆盖的锚点配置（缺省则自动继承对应 vfxKind 的默认锚点配置） */
  anchorOverride?: VfxAnchorProfile;
  /** 人为在审批页修改过的标记（重新开始记录时为 false/undefined，修改后自动置为 true） */
  manuallyEdited?: boolean;
}

export interface ClassSpecVfxBindings {
  specId: string;
  specName: string;
  role: string;
  skills: SkillVfxBindingEntry[];
}

export interface ClassVfxBindings {
  classId: string;
  className: string;
  specs: ClassSpecVfxBindings[];
}

export interface BossVfxBindings {
  bossId: string;
  bossName: string;
  skills: SkillVfxBindingEntry[];
}

export interface AddVfxBindings {
  addId: string;
  addName: string;
  skills: SkillVfxBindingEntry[];
}

export interface DungeonVfxBindings {
  dungeonId: string;
  dungeonName: string;
  bosses: BossVfxBindings[];
  adds: AddVfxBindings[];
}

export interface SkillVfxBindingsCatalog {
  version: number;
  updatedAt: string;
  /** 每个特效类型的默认锚点配置（可在审批页编辑并持久化，未配置项回退到内置默认） */
  vfxDefaultAnchors?: Partial<Record<PixelVfxKind, VfxAnchorProfile>>;
  classes: ClassVfxBindings[];
  dungeons: DungeonVfxBindings[];
}

export const SKILL_VFX_BINDINGS_STORAGE_KEY = 'cata_skill_vfx_bindings_override_v1';

const bundledCatalog = rawSkillVfxBindings as SkillVfxBindingsCatalog;

function cloneCatalog(cat: SkillVfxBindingsCatalog): SkillVfxBindingsCatalog {
  return JSON.parse(JSON.stringify(cat)) as SkillVfxBindingsCatalog;
}

export interface SkillVfxLookupHit {
  vfxKind: ResolvedCombatPixelVfxKind | 'none';
  theme: PixelVfxTheme;
  anchorOverride?: VfxAnchorProfile;
}

let activeCatalog: SkillVfxBindingsCatalog | null = null;
let overrideLookupMap: Map<string, SkillVfxLookupHit> | null = null;

function rebuildLookup(cat: SkillVfxBindingsCatalog): void {
  const map = new Map<string, SkillVfxLookupHit>();
  const makeHit = (sk: SkillVfxBindingEntry): SkillVfxLookupHit => ({
    vfxKind: sk.vfxKind,
    theme: sk.theme,
    ...(sk.anchorOverride ? { anchorOverride: cloneVfxAnchorProfile(sk.anchorOverride) } : {}),
  });
  for (const cls of cat.classes || []) {
    for (const sp of cls.specs || []) {
      for (const sk of sp.skills || []) {
        const sid = (sk.spellId || '').toLowerCase();
        const hit = makeHit(sk);
        map.set(`class:${cls.classId}:${sp.specId}:${sid}`, hit);
        map.set(`class:${cls.classId}:${sid}`, hit);
      }
    }
  }
  for (const d of cat.dungeons || []) {
    for (const b of d.bosses || []) {
      for (const sk of b.skills || []) {
        const sid = (sk.spellId || '').toLowerCase();
        const hit = makeHit(sk);
        map.set(`boss:${b.bossId.toLowerCase()}:${sid}`, hit);
        if (!map.has(`boss_spell:${sid}`)) {
          map.set(`boss_spell:${sid}`, hit);
        }
      }
    }
    for (const a of d.adds || []) {
      for (const sk of a.skills || []) {
        const sid = (sk.spellId || '').toLowerCase();
        map.set(`add:${a.addName.toLowerCase()}:${sid}`, makeHit(sk));
      }
    }
  }
  overrideLookupMap = map;
}

/** 获取某个特效类型当前生效的默认锚点配置（优先读 JSON 中的 vfxDefaultAnchors，否则回退内置默认） */
export function getEffectiveVfxDefaultAnchor(
  kind: PixelVfxKind,
  catalog?: SkillVfxBindingsCatalog
): VfxAnchorProfile {
  const cat = catalog ?? getActiveSkillVfxCatalog();
  const custom = cat.vfxDefaultAnchors?.[kind];
  if (custom) {
    return normalizeVfxAnchorProfile(custom, kind);
  }
  return getBuiltinVfxAnchorProfile(kind);
}

/** 修改（或清空恢复内置默认）某个特效类型的默认锚点配置 */
export function setVfxDefaultAnchor(
  catalog: SkillVfxBindingsCatalog,
  kind: PixelVfxKind,
  profile: VfxAnchorProfile | null
): void {
  if (!profile) {
    if (catalog.vfxDefaultAnchors) {
      delete catalog.vfxDefaultAnchors[kind];
      if (Object.keys(catalog.vfxDefaultAnchors).length === 0) {
        delete catalog.vfxDefaultAnchors;
      }
    }
    return;
  }
  if (!catalog.vfxDefaultAnchors) {
    catalog.vfxDefaultAnchors = {};
  }
  catalog.vfxDefaultAnchors[kind] = normalizeVfxAnchorProfile(profile, kind);
}

/** 解析单个技能条目当前生效的锚点配置（若存在 anchorOverride 则覆盖，否则继承其 vfxKind 的默认锚点配置） */
export function resolveSkillEffectiveAnchorProfile(
  entry: Pick<SkillVfxBindingEntry, 'vfxKind' | 'anchorOverride'>,
  catalog?: SkillVfxBindingsCatalog
): VfxAnchorProfile | null {
  if (entry.vfxKind === 'none') return null;
  if (entry.anchorOverride) {
    return normalizeVfxAnchorProfile(entry.anchorOverride, entry.vfxKind);
  }
  return getEffectiveVfxDefaultAnchor(entry.vfxKind, catalog);
}

export function getBundledSkillVfxCatalog(): SkillVfxBindingsCatalog {
  return cloneCatalog(bundledCatalog);
}

export function getActiveSkillVfxCatalog(): SkillVfxBindingsCatalog {
  if (!activeCatalog) {
    let loaded: SkillVfxBindingsCatalog | null = null;
    try {
      const raw =
        typeof localStorage !== 'undefined'
          ? localStorage.getItem(SKILL_VFX_BINDINGS_STORAGE_KEY)
          : null;
      if (raw) {
        const parsed = JSON.parse(raw) as SkillVfxBindingsCatalog;
        if (parsed && Array.isArray(parsed.classes) && Array.isArray(parsed.dungeons)) {
          loaded = parsed;
        }
      }
    } catch {
      loaded = null;
    }
    activeCatalog = loaded ?? cloneCatalog(bundledCatalog);
    rebuildLookup(activeCatalog);
  }
  return activeCatalog;
}

export function saveActiveSkillVfxCatalog(cat: SkillVfxBindingsCatalog): void {
  const next = cloneCatalog({ ...cat, updatedAt: new Date().toISOString() });
  activeCatalog = next;
  rebuildLookup(next);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SKILL_VFX_BINDINGS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function resetActiveSkillVfxCatalog(): SkillVfxBindingsCatalog {
  activeCatalog = cloneCatalog(bundledCatalog);
  rebuildLookup(activeCatalog);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(SKILL_VFX_BINDINGS_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
  return activeCatalog;
}

/** Look up explicit JSON binding for a class/boss/add spell (returns null if not found). */
export function lookupSkillVfxBinding(opts: {
  classId?: string | null;
  specId?: string | null;
  bossId?: string | null;
  addName?: string | null;
  spellId?: string | null;
  isEnemy?: boolean;
}): SkillVfxLookupHit | null {
  if (!overrideLookupMap) {
    getActiveSkillVfxCatalog();
  }
  const map = overrideLookupMap;
  const sid = (opts.spellId || '').toLowerCase();
  if (!map || !sid) return null;
  if (opts.bossId) {
    const hit = map.get(`boss:${opts.bossId.toLowerCase()}:${sid}`);
    if (hit) return hit;
  }
  if (opts.addName) {
    const hit = map.get(`add:${opts.addName.toLowerCase()}:${sid}`);
    if (hit) return hit;
  }
  if (opts.isEnemy) {
    const hit = map.get(`boss_spell:${sid}`);
    if (hit) return hit;
  }
  if (opts.classId) {
    const cid = opts.classId.toUpperCase();
    if (opts.specId) {
      const hit = map.get(`class:${cid}:${opts.specId}:${sid}`);
      if (hit) return hit;
    }
    const hit = map.get(`class:${cid}:${sid}`);
    if (hit) return hit;
  }
  return null;
}

/**
 * Sync vfxKind, theme, and/or anchorOverride (null = clear override back to VFX default)
 * to all specs within the same class that share the same skill name.
 * Returns the number of updated skill entries.
 */
export function syncClassSkillByName(
  catalog: SkillVfxBindingsCatalog,
  classId: string,
  skillName: string,
  patch: {
    vfxKind?: ResolvedCombatPixelVfxKind | 'none';
    theme?: PixelVfxTheme;
    anchorOverride?: VfxAnchorProfile | null;
    manuallyEdited?: boolean;
  }
): number {
  const cls = catalog.classes.find((c) => c.classId === classId);
  if (!cls) return 0;
  let updated = 0;
  for (const sp of cls.specs) {
    for (const sk of sp.skills) {
      if (sk.name === skillName) {
        if (patch.vfxKind !== undefined) sk.vfxKind = patch.vfxKind;
        if (patch.theme !== undefined) sk.theme = patch.theme;
        if (patch.anchorOverride !== undefined) {
          if (patch.anchorOverride === null) {
            delete sk.anchorOverride;
          } else {
            sk.anchorOverride = cloneVfxAnchorProfile(patch.anchorOverride);
          }
        }
        if (patch.manuallyEdited !== undefined) {
          if (patch.manuallyEdited) sk.manuallyEdited = true;
          else delete sk.manuallyEdited;
        }
        updated++;
      }
    }
  }
  return updated;
}

/** 清空全表人为修改勾标记，便于重新开始新一轮人工核对记录 */
export function resetAllManualEditMarks(catalog: SkillVfxBindingsCatalog): number {
  let cleared = 0;
  const clearList = (skills: SkillVfxBindingEntry[]) => {
    for (const sk of skills) {
      if (sk.manuallyEdited) {
        delete sk.manuallyEdited;
        cleared++;
      }
    }
  };
  for (const cls of catalog.classes) {
    for (const sp of cls.specs) clearList(sp.skills);
  }
  for (const d of catalog.dungeons) {
    for (const b of d.bosses) clearList(b.skills);
    for (const a of d.adds) clearList(a.skills);
  }
  return cleared;
}

export type BatchUnitTarget =
  | { scope: 'classes'; classId: string | '__ALL__' }
  | { scope: 'bosses'; dungeonId?: string; bossId: string | '__ALL__' }
  | { scope: 'adds'; dungeonId?: string; addId: string | '__ALL__' };

/**
 * Override the color theme for all skills belonging to a class, boss, add, or filtered group.
 * Returns the number of updated skill entries.
 */
export function applyBatchThemeToUnit(
  catalog: SkillVfxBindingsCatalog,
  target: BatchUnitTarget,
  theme: PixelVfxTheme
): number {
  let updated = 0;
  if (target.scope === 'classes') {
    for (const cls of catalog.classes) {
      if (target.classId !== '__ALL__' && cls.classId !== target.classId) continue;
      for (const sp of cls.specs) {
        for (const sk of sp.skills) {
          sk.theme = theme;
          sk.manuallyEdited = true;
          updated++;
        }
      }
    }
    return updated;
  }
  if (target.scope === 'bosses') {
    for (const d of catalog.dungeons) {
      if (target.dungeonId && target.dungeonId !== '__ALL__' && d.dungeonId !== target.dungeonId) continue;
      for (const b of d.bosses) {
        if (target.bossId !== '__ALL__' && b.bossId !== target.bossId) continue;
        for (const sk of b.skills) {
          sk.theme = theme;
          sk.manuallyEdited = true;
          updated++;
        }
      }
    }
    return updated;
  }
  for (const d of catalog.dungeons) {
    if (target.dungeonId && target.dungeonId !== '__ALL__' && d.dungeonId !== target.dungeonId) continue;
    for (const a of d.adds) {
      if (target.addId !== '__ALL__' && a.addId !== target.addId) continue;
      for (const sk of a.skills) {
        sk.theme = theme;
        sk.manuallyEdited = true;
        updated++;
      }
    }
  }
  return updated;
}

export type UnitVfxLookupRef =
  | { scope: 'classes'; classId: string }
  | { scope: 'bosses'; dungeonId: string; bossId: string }
  | { scope: 'adds'; dungeonId: string; addId: string };

/**
 * Collect the set of VFX kinds currently selected across all skills of a class, boss, or add.
 */
export function collectUsedVfxKindsForUnit(
  catalog: SkillVfxBindingsCatalog,
  ref: UnitVfxLookupRef
): Set<ResolvedCombatPixelVfxKind | 'none'> {
  const used = new Set<ResolvedCombatPixelVfxKind | 'none'>();
  if (ref.scope === 'classes') {
    const cls = catalog.classes.find((c) => c.classId === ref.classId);
    if (cls) {
      for (const sp of cls.specs) {
        for (const sk of sp.skills) used.add(sk.vfxKind);
      }
    }
    return used;
  }
  const d = catalog.dungeons.find((dg) => dg.dungeonId === ref.dungeonId);
  if (!d) return used;
  if (ref.scope === 'bosses') {
    const b = d.bosses.find((bo) => bo.bossId === ref.bossId);
    if (b) {
      for (const sk of b.skills) used.add(sk.vfxKind);
    }
    return used;
  }
  const a = d.adds.find((ad) => ad.addId === ref.addId);
  if (a) {
    for (const sk of a.skills) used.add(sk.vfxKind);
  }
  return used;
}

/**
 * Partition VFX options into pinned (used by this unit, preserving original order)
 * and remaining options (preserving original order).
 */
export function orderVfxOptionsWithPinned<T extends { value: ResolvedCombatPixelVfxKind | 'none' }>(
  allOptions: readonly T[],
  usedSet: ReadonlySet<ResolvedCombatPixelVfxKind | 'none'>
): { pinned: T[]; rest: T[] } {
  const pinned: T[] = [];
  const rest: T[] = [];
  for (const opt of allOptions) {
    if (usedSet.has(opt.value)) {
      pinned.push(opt);
    } else {
      rest.push(opt);
    }
  }
  return { pinned, rest };
}

export const SINGLE_TARGET_ATTACK_VFX_SET: ReadonlySet<ResolvedCombatPixelVfxKind | 'none'> =
  new Set(['melee_sword_single', 'melee_spear_single', 'ranged_single']);

export const AOE_ATTACK_VFX_SET: ReadonlySet<ResolvedCombatPixelVfxKind | 'none'> = new Set([
  'melee_sword_aoe',
  'melee_spear_aoe',
  'ranged_aoe',
  'boss_cone',
  'boss_ground',
]);

/**
 * Batch-override VFX kind for all skills in `target` whose current VFX is already a
 * single-target attack VFX (mode='single') or an AoE attack VFX (mode='aoe').
 */
export function applyBatchVfxKindOverride(
  catalog: SkillVfxBindingsCatalog,
  target: BatchUnitTarget,
  mode: 'single' | 'aoe',
  nextKind: ResolvedCombatPixelVfxKind
): number {
  const matchSet = mode === 'single' ? SINGLE_TARGET_ATTACK_VFX_SET : AOE_ATTACK_VFX_SET;
  let updated = 0;
  const applyToSkills = (skills: SkillVfxBindingEntry[]) => {
    for (const sk of skills) {
      if (matchSet.has(sk.vfxKind)) {
        sk.vfxKind = nextKind;
        sk.manuallyEdited = true;
        updated++;
      }
    }
  };
  if (target.scope === 'classes') {
    for (const cls of catalog.classes) {
      if (target.classId !== '__ALL__' && cls.classId !== target.classId) continue;
      for (const sp of cls.specs) applyToSkills(sp.skills);
    }
    return updated;
  }
  if (target.scope === 'bosses') {
    for (const d of catalog.dungeons) {
      if (target.dungeonId && target.dungeonId !== '__ALL__' && d.dungeonId !== target.dungeonId) continue;
      for (const b of d.bosses) {
        if (target.bossId !== '__ALL__' && b.bossId !== target.bossId) continue;
        applyToSkills(b.skills);
      }
    }
    return updated;
  }
  for (const d of catalog.dungeons) {
    if (target.dungeonId && target.dungeonId !== '__ALL__' && d.dungeonId !== target.dungeonId) continue;
    for (const a of d.adds) {
      if (target.addId !== '__ALL__' && a.addId !== target.addId) continue;
      applyToSkills(a.skills);
    }
  }
  return updated;
}
