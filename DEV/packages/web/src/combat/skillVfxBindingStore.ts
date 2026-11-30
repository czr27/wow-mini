import rawSkillVfxBindings from './skillVfxBindings.json';
import type { PixelVfxTheme } from '../canvas/pixelPaperDoll/pixelVfx.js';
import type { ResolvedCombatPixelVfxKind } from './vfxBindingResolver.js';

export interface SkillVfxBindingEntry {
  spellId: string;
  name: string;
  description: string;
  school: string;
  vfxKind: ResolvedCombatPixelVfxKind | 'none';
  theme: PixelVfxTheme;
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
  classes: ClassVfxBindings[];
  dungeons: DungeonVfxBindings[];
}

export const SKILL_VFX_BINDINGS_STORAGE_KEY = 'cata_skill_vfx_bindings_override_v1';

const bundledCatalog = rawSkillVfxBindings as SkillVfxBindingsCatalog;

function cloneCatalog(cat: SkillVfxBindingsCatalog): SkillVfxBindingsCatalog {
  return JSON.parse(JSON.stringify(cat)) as SkillVfxBindingsCatalog;
}

let activeCatalog: SkillVfxBindingsCatalog | null = null;
let overrideLookupMap: Map<string, { vfxKind: ResolvedCombatPixelVfxKind | 'none'; theme: PixelVfxTheme }> | null =
  null;

function rebuildLookup(cat: SkillVfxBindingsCatalog): void {
  const map = new Map<string, { vfxKind: ResolvedCombatPixelVfxKind | 'none'; theme: PixelVfxTheme }>();
  for (const cls of cat.classes || []) {
    for (const sp of cls.specs || []) {
      for (const sk of sp.skills || []) {
        const sid = (sk.spellId || '').toLowerCase();
        map.set(`class:${cls.classId}:${sp.specId}:${sid}`, { vfxKind: sk.vfxKind, theme: sk.theme });
        map.set(`class:${cls.classId}:${sid}`, { vfxKind: sk.vfxKind, theme: sk.theme });
      }
    }
  }
  for (const d of cat.dungeons || []) {
    for (const b of d.bosses || []) {
      for (const sk of b.skills || []) {
        const sid = (sk.spellId || '').toLowerCase();
        map.set(`boss:${b.bossId.toLowerCase()}:${sid}`, { vfxKind: sk.vfxKind, theme: sk.theme });
        if (!map.has(`boss_spell:${sid}`)) {
          map.set(`boss_spell:${sid}`, { vfxKind: sk.vfxKind, theme: sk.theme });
        }
      }
    }
    for (const a of d.adds || []) {
      for (const sk of a.skills || []) {
        const sid = (sk.spellId || '').toLowerCase();
        map.set(`add:${a.addName.toLowerCase()}:${sid}`, { vfxKind: sk.vfxKind, theme: sk.theme });
      }
    }
  }
  overrideLookupMap = map;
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
}): { vfxKind: ResolvedCombatPixelVfxKind | 'none'; theme: PixelVfxTheme } | null {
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
 * Sync vfxKind and/or theme to all specs within the same class that share the same skill name.
 * Returns the number of updated skill entries.
 */
export function syncClassSkillByName(
  catalog: SkillVfxBindingsCatalog,
  classId: string,
  skillName: string,
  patch: Partial<Pick<SkillVfxBindingEntry, 'vfxKind' | 'theme'>>
): number {
  const cls = catalog.classes.find((c) => c.classId === classId);
  if (!cls) return 0;
  let updated = 0;
  for (const sp of cls.specs) {
    for (const sk of sp.skills) {
      if (sk.name === skillName) {
        if (patch.vfxKind !== undefined) sk.vfxKind = patch.vfxKind;
        if (patch.theme !== undefined) sk.theme = patch.theme;
        updated++;
      }
    }
  }
  return updated;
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
