import React, { useState, useEffect, useRef } from 'react';
import type { Unit, ClassId, CombatDisplayPrefs } from '@cata-raid-sim/engine';
import {
  isRaidWideBuffSpellId,
  isCasterRadiusRaidBuffSpellId,
  resolveCombatDisplayPrefs,
} from '@cata-raid-sim/engine';
import { getSpellIcon } from '../assets/pixelIcons.js';
import { clampHudPosToViewport } from '../utils/hudLayout.js';

/** 全团/小队长效维护 buff 不进团队框小图标（野性印记、奥术智慧、坚韧、王者、号角等） */
function isRaidFrameHiddenRaidBuff(spellId: string): boolean {
  return isRaidWideBuffSpellId(spellId) || isCasterRadiusRaidBuffSpellId(spellId);
}

export type DispelType = 'MAGIC' | 'CURSE' | 'POISON' | 'DISEASE';

/**
 * World of Warcraft Cataclysm 4.3 Official Class Colors:
 */
export const CLASS_COLORS_CATA: Record<string, string> = {
  DK: '#C41E3A',       // Death Knight Blood Red
  WARRIOR: '#C79C6E',  // Warrior Tan / Brown
  DRUID: '#FF7D0A',    // Druid Orange
  ROGUE: '#FFF569',    // Rogue Yellow
  PALADIN: '#F58CBA',  // Paladin Pink
  PRIEST: '#FFFFFF',   // Priest Crisp White
  MAGE: '#69CCF0',     // Mage Sky Blue
  SHAMAN: '#0070DE',   // Shaman Deep Blue
  WARLOCK: '#9482C9',  // Warlock Shadow Purple
  HUNTER: '#ABD473',   // Hunter Pistachio Green
};

/**
 * Cataclysm 4.3 Official Dispel Matrix by Class & Spec:
 * - Restoration Druid: Magic, Curse, Poison (Nature's Cure)
 * - Balance Druid: Curse, Poison (Remove Corruption)
 * - Restoration Shaman: Magic, Curse (Cleanse Spirit + Cleansing Waters talent)
 * - Elemental Shaman: Curse (Cleanse Spirit base)
 * - Mage: Curse (Remove Curse)
 * - DK / Rogue: None
 */
export function getPlayerDispelCapabilities(classId?: string, specId?: string): DispelType[] {
  if (!classId) return [];
  const sp = (specId || '').toUpperCase();
  const isResto = sp === 'RESTORATION' || sp === 'RESTO' || sp === 'RESTO_HEAL';
  if (classId === 'DRUID') {
    return isResto ? ['MAGIC', 'CURSE', 'POISON'] : ['CURSE', 'POISON'];
  }
  if (classId === 'SHAMAN') {
    return isResto ? ['MAGIC', 'CURSE'] : ['CURSE'];
  }
  if (classId === 'PALADIN') {
    return sp === 'HOLY' ? ['MAGIC', 'POISON', 'DISEASE'] : ['POISON', 'DISEASE'];
  }
  if (classId === 'PRIEST') {
    return ['MAGIC', 'DISEASE'];
  }
  if (classId === 'MAGE') {
    return ['CURSE'];
  }
  if (classId === 'WARLOCK') {
    return ['MAGIC'];
  }
  return [];
}

export interface DebuffMeta {
  dispelType?: DispelType;
  priority: number; // 1 to 100, higher = higher priority
  label: string;
  color: string;
  border: string;
}

export const DEBUFF_REGISTRY: Record<string, DebuffMeta> = {
  // Boss Lethal CC & Catalysts (Priority 90-100)
  asphyxiate: { dispelType: 'MAGIC', priority: 100, label: '窒', color: '#60A5FA', border: 'border-blue-500' },
  toxic_catalyst: { dispelType: 'POISON', priority: 95, label: '毒', color: '#22C55E', border: 'border-green-500' },
  potion_catalyst: { dispelType: 'POISON', priority: 95, label: '药', color: '#22C55E', border: 'border-green-500' },
  toxic_coagulant: { dispelType: 'POISON', priority: 95, label: '凝', color: '#16A34A', border: 'border-green-600' },
  cursed_veins: { dispelType: 'CURSE', priority: 90, label: '诅', color: '#A855F7', border: 'border-purple-500' },
  cursed_bullets: { dispelType: 'CURSE', priority: 90, label: '弹', color: '#A855F7', border: 'border-purple-500' },
  shadow_prison: { dispelType: 'MAGIC', priority: 90, label: '牢', color: '#818CF8', border: 'border-indigo-500' },
  desecration: { dispelType: 'MAGIC', priority: 85, label: '秽', color: '#38BDF8', border: 'border-cyan-500' },
  ice_chains: { dispelType: 'MAGIC', priority: 80, label: '链', color: '#38BDF8', border: 'border-cyan-400' },
  living_bomb: { dispelType: 'MAGIC', priority: 80, label: '炸', color: '#F97316', border: 'border-orange-500' },
  mortal_wound: { priority: 70, label: '伤', color: '#EF4444', border: 'border-red-600' },
  // 嗜血/英勇/时间扭曲后的共享疲惫（不可驱散）
  exhaustion: { priority: 40, label: '惫', color: '#F87171', border: 'border-red-400' },
  temporal_displacement: { priority: 40, label: '惫', color: '#C084FC', border: 'border-purple-400' },
};

const BUFF_ICONS_CONFIG: Record<string, { label: string; color: string; border: string }> = {
  rejuvenation: { label: '春', color: '#FF7D0A', border: 'border-orange-500' },
  lifebloom: { label: '绽', color: '#6FCF97', border: 'border-emerald-400' },
  regrowth: { label: '愈', color: '#A7F3D0', border: 'border-emerald-300' },
  wild_growth: { label: '野', color: '#10B981', border: 'border-green-600' },
  riptide: { label: '激', color: '#0070DE', border: 'border-blue-500' },
  bone_shield: { label: '骨', color: '#FACC15', border: 'border-yellow-500' },
  vampiric_blood: { label: '血', color: '#EF4444', border: 'border-red-500' },
  slice_and_dice: { label: '切', color: '#FFF569', border: 'border-yellow-400' },
  time_warp: { label: '嗜', color: '#E0A3FF', border: 'border-purple-400' },
  bloodlust: { label: '嗜', color: '#DC143C', border: 'border-red-500' },
  heroism: { label: '嗜', color: '#DC143C', border: 'border-red-500' },
  exhaustion: { label: '惫', color: '#F87171', border: 'border-red-400' },
  horn_of_winter: { label: '号', color: '#67E8F9', border: 'border-cyan-400' },
  mark_of_the_wild: { label: '爪', color: '#F59E0B', border: 'border-amber-400' },
  arcane_brilliance: { label: '智', color: '#93C5FD', border: 'border-blue-400' },
  tranquility: { label: '宁', color: '#90EE90', border: 'border-emerald-400' },
  druid_tranquility: { label: '宁', color: '#90EE90', border: 'border-emerald-400' },
  natures_swiftness: { label: '捷', color: '#10B981', border: 'border-emerald-400' },
  power_word_shield: { label: '盾', color: '#FDE047', border: 'border-yellow-300' },
  beacon_of_light: { label: '道', color: '#F58CBA', border: 'border-pink-400' },
  blessing_of_kings: { label: '王', color: '#FACC15', border: 'border-amber-400' },
  power_word_fortitude: { label: '韧', color: '#E2E8F0', border: 'border-slate-300' },
  battle_shout: { label: '吼', color: '#C79C6E', border: 'border-amber-600' },
  avenging_wrath: { label: '翅', color: '#FDE047', border: 'border-yellow-400' },
  shield_wall: { label: '墙', color: '#94A3B8', border: 'border-slate-400' },
  pain_suppression: { label: '压', color: '#F8FAFC', border: 'border-white' },
  guardian_spirit: { label: '灵', color: '#FEF08A', border: 'border-yellow-200' },
  divine_shield: { label: '无', color: '#FDE047', border: 'border-yellow-300' },
};

export const RAID_TARGET_MARKS = ['⭐', '🟡', '🔷', '🔺', '🌙', '🟩', '❌', '💀'];

export const ROLE_ICONS: Record<string, React.JSX.Element> = {
  TANK: (
    <svg viewBox="0 0 24 24" className="w-full h-full fill-current text-sky-400 drop-shadow">
      <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
      <path d="M12 4.4L18 6.6v4.49c0 3.79-2.56 7.32-6 8.18V4.4z" fill="rgba(255,255,255,0.3)" />
    </svg>
  ),
  HEALER: (
    <svg viewBox="0 0 24 24" className="w-full h-full fill-current text-emerald-400 drop-shadow">
      <path d="M19 10.5h-5.5V5c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v5.5H5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5h5.5V19c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-5.5H19c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5z" />
    </svg>
  ),
  DPS: (
    <svg viewBox="0 0 24 24" className="w-full h-full fill-current text-red-400 drop-shadow">
      <path d="M6.92 5L5 6.92l3.79 3.79-1.41 1.41L3.59 8.33 2.17 9.75l3.79 3.79-4.25 4.25c-.39.39-.39 1.02 0 1.41l.71.71c.39.39 1.02.39 1.41 0l4.25-4.25 3.79 3.79 1.41-1.41-3.79-3.79 1.41-1.41 3.79 3.79L19 17.08l-5.66-5.66 1.41-1.41 4.25 4.25c.39.39 1.02.39 1.41 0l.71-.71c.39-.39.39-1.02 0-1.41l-4.25-4.25 1.41-1.41 5.66 5.66L22 10.59 13.41 2 12 3.41l3.79 3.79-1.41 1.41-3.79-3.79-1.41 1.41 3.79 3.79L6.92 5z" />
    </svg>
  ),
};

export interface IncomingHealCast {
  casterId: string;
  casterName: string;
  spellName: string;
  amount: number;
  progress?: number;
  classId?: string;
}

export interface UnitExpectedHot {
  totalExpectedHeal: number;
  details: Array<{
    spellId: string;
    name: string;
    amount: number;
    ticksInWindow: number;
    timeToNextMs?: number;
  }>;
}

/**
 * 计算单位身上挂着的 HoT 在未来 1 秒内（1000ms）明确预期的治疗量
 */
export function calculateNextSecHotHeal(unit: Unit, windowMs = 1000): UnitExpectedHot {
  let total = 0;
  const details: UnitExpectedHot['details'] = [];

  if (!unit || (!unit.isAlive && !unit.alive) || unit.hp <= 0 || !unit.buffs) {
    return { totalExpectedHeal: 0, details };
  }

  for (const buff of unit.buffs) {
    if (buff.kind !== 'BUFF') continue;
    const isHot =
      buff.tags?.includes('HOT') ||
      ['rejuvenation', 'lifebloom', 'regrowth', 'wild_growth', 'riptide'].includes(buff.spellId);
    if (!isHot) continue;

    const interval = buff.tickIntervalMs || 1000;
    const elapsed = buff.tickElapsedMs || 0;
    const remaining = Math.max(0, buff.remainingMs);
    const stacks = buff.stacks || 1;

    let baseVal = buff.tickValue;
    if (!baseVal || baseVal <= 0) {
      if (buff.spellId === 'rejuvenation') baseVal = 4500;
      else if (buff.spellId === 'lifebloom') baseVal = 2400;
      else if (buff.spellId === 'regrowth') baseVal = 1600;
      else if (buff.spellId === 'wild_growth') baseVal = 1800;
      else if (buff.spellId === 'riptide') baseVal = 2500;
      else baseVal = 1000;
    }
    const tickVal = baseVal * stacks;

    // 距离下一次 tick 还需要等待的毫秒数
    let timeToNext = interval - (elapsed % interval);
    if (timeToNext <= 0) timeToNext = interval;

    let ticks = 0;
    if (timeToNext <= windowMs && timeToNext <= remaining) {
      const effectiveWindow = Math.min(windowMs, remaining);
      ticks = 1 + Math.floor((effectiveWindow - timeToNext) / interval);
    }

    let buffExpectedHeal = ticks * tickVal;

    // 生命绽放自然到期产生的 bloom 大绽放加血（多层共用同一倒计时条，层数增加爆发治疗量）
    if (buff.spellId === 'lifebloom' && remaining <= windowMs && remaining > 0) {
      buffExpectedHeal += (buff.tickValue ?? 2400) * 4 * stacks;
    }

    if (buffExpectedHeal > 0) {
      total += buffExpectedHeal;
      details.push({
        spellId: buff.spellId,
        name: buff.name,
        amount: buffExpectedHeal,
        ticksInWindow: ticks,
        timeToNextMs: Math.round(timeToNext),
      });
    }
  }

  return { totalExpectedHeal: total, details };
}

const STORAGE_KEY = 'cata_raid_frame_pos';
const FALLBACK_STORAGE_KEY = 'wow_raid_frame_pos';
const UI_STORAGE_KEY = 'cata_raid_frame_ui';
const DEFAULT_POS = { x: 24, y: 220 };

type RaidTierKey = '5man' | '20man';
type RaidFrameLayout = { x: number; y: number; width?: number; height?: number };
type RaidFrameTierStore = Partial<Record<RaidTierKey, RaidFrameLayout>>;

export function computeRaidGridLayout(tier: '5man' | '20man') {
  const memberWidth = 104;
  const memberHeight = 48;
  const columnGap = 8;
  const rowGap = 4;
  const headerHeight = 28;

  const columns = tier === '20man' ? 4 : 1;
  const rows = 5;
  const totalWidth = columns * memberWidth + (columns - 1) * columnGap + 16;
  const totalHeight = headerHeight + rows * memberHeight + (rows - 1) * rowGap + 16;
  return {
    columns,
    rows,
    totalWidth,
    totalHeight,
    hasVerticalScrollbar: false,
    hasHorizontalScrollbar: false,
  };
}

function getAccountUiKey(accountId?: string): string {
  return accountId ? `cata_raid_frame_ui_${accountId}` : UI_STORAGE_KEY;
}

function clampLayout(
  layout: Partial<RaidFrameLayout> | null | undefined,
  is20Man: boolean
): { pos: { x: number; y: number }; size: { width: number; height: number } | null } {
  let size: { width: number; height: number } | null = null;
  if (typeof layout?.width === 'number' && typeof layout?.height === 'number') {
    size = {
      width: Math.max(is20Man ? 260 : 100, Math.min(1000, layout.width)),
      height: Math.max(140, Math.min(900, layout.height)),
    };
  }
  const panelW = size?.width ?? (is20Man ? 340 : 120);
  const panelH = size?.height ?? 260;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1920;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 1080;
  const raw =
    typeof layout?.x === 'number' && typeof layout?.y === 'number'
      ? { x: layout.x, y: layout.y }
      : DEFAULT_POS;
  const pos = clampHudPosToViewport(raw, vw, vh, panelW, panelH);
  return { pos, size };
}

/** Read per-tier store; migrate legacy flat {x,y,width,height} into both tiers. */
function readTierStore(accountId?: string): RaidFrameTierStore {
  try {
    const key = getAccountUiKey(accountId);
    const raw =
      localStorage.getItem(key) ||
      localStorage.getItem(UI_STORAGE_KEY) ||
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && (parsed['5man'] || parsed['20man'])) {
      return {
        '5man': parsed['5man'],
        '20man': parsed['20man'],
      };
    }
    // Legacy flat layout → seed both tiers so existing placement is not lost.
    if (parsed && typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      const flat: RaidFrameLayout = {
        x: parsed.x,
        y: parsed.y,
        ...(typeof parsed.width === 'number' ? { width: parsed.width } : {}),
        ...(typeof parsed.height === 'number' ? { height: parsed.height } : {}),
      };
      return { '5man': { ...flat }, '20man': { ...flat } };
    }
  } catch {}
  return {};
}

function writeTierStore(accountId: string | undefined, tier: RaidTierKey, layout: RaidFrameLayout) {
  try {
    const key = getAccountUiKey(accountId);
    const store = readTierStore(accountId);
    store[tier] = layout;
    localStorage.setItem(key, JSON.stringify(store));
    // Keep legacy key as a coarse fallback (current tier only).
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ x: layout.x, y: layout.y }));
  } catch {}
}

function loadSavedUiPrefs(
  accountId?: string,
  is20Man?: boolean
): { pos: { x: number; y: number }; size: { width: number; height: number } | null } {
  const tier: RaidTierKey = is20Man ? '20man' : '5man';
  const store = readTierStore(accountId);
  return clampLayout(store[tier], !!is20Man);
}

interface RaidMemberCardHandlers {
  onSelectUnit: (unitId: string) => void;
  onHoverUnit?: (unitId: string | null) => void;
  onQuickDispel?: (unitId: string) => void;
  onSetFocus?: (unitId: string) => void;
}

interface RaidMemberCardProps {
  unit: Unit;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  energy: number;
  absorb: number;
  isAlive: boolean;
  isSelected: boolean;
  isBossTarget: boolean;
  isBeingRevived: boolean;
  reviveProgress: number;
  isOutOfRange: boolean;
  isResizing: boolean;
  incomingHealVal: number;
  unitIncomingCasts: IncomingHealCast[];
  incomingCastSig: string;
  auraSig: string;
  playerId?: string;
  playerDispelCapabilities: DispelType[];
  playerDispelKey: string;
  displayPrefs: ReturnType<typeof resolveCombatDisplayPrefs>;
  displayPrefsKey: string;
  handlersRef: React.MutableRefObject<RaidMemberCardHandlers>;
}

function computeUnitAuraSig(
  unit: Unit,
  playerId: string | undefined,
  showBuffs: boolean,
  showDebuffs: boolean,
  showStanding: boolean
): string {
  const buffs = unit.buffs;
  if (!buffs || buffs.length === 0) return '';
  let sig = '';
  for (let i = 0; i < buffs.length; i++) {
    const b = buffs[i];
    if (b.kind === 'DEBUFF') {
      if (!showDebuffs) continue;
    } else if (b.kind === 'BUFF') {
      const hidden = isRaidFrameHiddenRaidBuff(b.spellId || '');
      if (hidden && !showStanding) continue;
      if (!hidden && (!showBuffs || (playerId && b.sourceUnitId !== playerId))) {
        if (b.spellId !== 'bone_shield' && !b.tags?.includes('HOT')) continue;
      }
    }
    const remBucket = Math.ceil(Math.max(0, b.remainingMs || 0) / 400);
    sig += `${b.id}:${b.stacks || 1}:${remBucket}|`;
  }
  return sig;
}

function computeIncomingCastSig(casts: IncomingHealCast[], fallbackHeal: number): string {
  if (casts.length === 0) return fallbackHeal > 0 ? `f:${Math.round(fallbackHeal)}` : '';
  let sig = '';
  for (let i = 0; i < casts.length; i++) {
    sig += `${casts[i].casterId}:${Math.round(casts[i].amount)}|`;
  }
  return sig;
}

const RaidMemberCard = React.memo<RaidMemberCardProps>(
  ({
    unit,
    hp,
    maxHp,
    mp,
    maxMp,
    energy,
    absorb,
    isAlive,
    isSelected,
    isBossTarget,
    isBeingRevived,
    reviveProgress,
    isOutOfRange,
    isResizing,
    incomingHealVal,
    unitIncomingCasts,
    playerId,
    playerDispelCapabilities,
    displayPrefs,
    handlersRef,
  }) => {
    const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 0;
    const missingHp = Math.max(0, maxHp - hp);
    const classColor = CLASS_COLORS_CATA[unit.classId] || '#888888';
    const isTank = unit.role === 'TANK';
    const isOT = isBossTarget && !isTank;

    // Layer 2: Absorption Shield (骨盾/真言术:盾/屏障)
    let absorbAmount = 0;
    const boneShieldBuff = unit.buffs?.find(b => b.spellId === 'bone_shield');
    if (boneShieldBuff) {
      absorbAmount += (boneShieldBuff.stacks || 1) * 8000;
    }
    if (absorb) {
      absorbAmount = Math.max(absorbAmount, absorb);
    }
    const absorbPct = maxHp > 0 ? Math.min(100 - hpPct, (absorbAmount / maxHp) * 100) : 0;

    // 血线基准：当前生命值 + 吸收盾所在位置
    const basePct = Math.min(100, hpPct + absorbPct);
    const availablePct = Math.max(0, 100 - basePct);

    // Layer 3: 多人读条预治疗 (Incoming Cast Heals)
    const finalIncomingCasts: IncomingHealCast[] =
      unitIncomingCasts.length > 0
        ? unitIncomingCasts
        : incomingHealVal > 0
        ? [{ casterId: 'direct_heal', casterName: '治疗施法', spellName: '治疗术', amount: incomingHealVal }]
        : [];
    const totalCastHealVal = finalIncomingCasts.reduce((acc, c) => acc + c.amount, 0);

    // Layer 4: HoT治疗下1秒明确预期的加血量 (Next 1s HoT Prediction)
    const nextSecHot = calculateNextSecHotHeal(unit, 1000);
    const hotExpectedVal = nextSecHot.totalExpectedHeal;
    const hotPct =
      maxHp > 0 && availablePct > 0 ? Math.min(availablePct, (hotExpectedVal / maxHp) * 100) : 0;

    const totalExpectedIncoming = totalCastHealVal + hotExpectedVal;

    // Debuff / Dispel Queue
    const allAuras = unit.buffs || [];
    const unitDebuffs = allAuras.filter(b => b.kind === 'DEBUFF');

    let activeDispelType: DispelType | null = null;
    for (const d of unitDebuffs) {
      const meta = DEBUFF_REGISTRY[d.spellId];
      const dType = (meta?.dispelType || d.dispelType) as DispelType | undefined;
      if (dType && playerDispelCapabilities.includes(dType)) {
        activeDispelType = dType;
        break;
      }
    }

    if (unitDebuffs.length > 1) {
      unitDebuffs.sort((a, b) => {
        const metaA = DEBUFF_REGISTRY[a.spellId];
        const metaB = DEBUFF_REGISTRY[b.spellId];
        const typeA = (metaA?.dispelType || a.dispelType) as DispelType | undefined;
        const typeB = (metaB?.dispelType || b.dispelType) as DispelType | undefined;
        const dispellableA = (typeA && playerDispelCapabilities.includes(typeA)) ? 1 : 0;
        const dispellableB = (typeB && playerDispelCapabilities.includes(typeB)) ? 1 : 0;
        if (dispellableA !== dispellableB) {
          return dispellableB - dispellableA;
        }
        const prioA = metaA?.priority ?? 50;
        const prioB = metaB?.priority ?? 50;
        return prioB - prioA;
      });
    }

    const visibleDebuffs = displayPrefs.showRaidFrameDebuffs ? unitDebuffs : [];
    const regularBuffs = displayPrefs.showRaidFrameBuffs
      ? allAuras.filter(
          (b) =>
            b.kind === 'BUFF' &&
            (!playerId || b.sourceUnitId === playerId) &&
            !isRaidFrameHiddenRaidBuff(b.spellId || ''),
        )
      : [];
    const standingBuffs = displayPrefs.showRaidFrameStandingBuffs
      ? allAuras.filter(
          (b) => b.kind === 'BUFF' && isRaidFrameHiddenRaidBuff(b.spellId || ''),
        )
      : [];
    const beneficialBuffs = [...regularBuffs, ...standingBuffs];

    const dispelBorderColor = activeDispelType
      ? 'border-yellow-400 ring-2 ring-yellow-400/90 shadow-[0_0_12px_rgba(250,204,21,0.85)] animate-pulse'
      : '';

    return (
      <div
        onClick={(e) => {
          if (e.shiftKey) {
            e.preventDefault();
            handlersRef.current.onSetFocus?.(unit.id);
          } else {
            handlersRef.current.onSelectUnit(unit.id);
          }
        }}
        onMouseEnter={() => handlersRef.current.onHoverUnit?.(unit.id)}
        onMouseLeave={() => handlersRef.current.onHoverUnit?.(null)}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={`relative rounded flex-1 min-h-0 w-full border cursor-pointer ${
          isResizing ? 'transition-none' : 'transition-all'
        } overflow-hidden flex flex-col justify-between ${
          isOT
            ? 'border-red-600 ring-2 ring-red-500 shadow-[0_0_12px_rgba(239,68,68,0.85)]'
            : isSelected
            ? 'border-yellow-400 ring-2 ring-yellow-400/95 shadow-[0_0_12px_rgba(250,204,21,0.7)]'
            : activeDispelType
            ? dispelBorderColor
            : 'border-[#1e1e2d] hover:border-gray-400'
        } ${!isAlive ? 'opacity-50' : isOutOfRange ? 'opacity-40 grayscale-[30%]' : ''}`}
        style={{ backgroundColor: 'rgba(19, 19, 24, 0.45)' }}
      >
        {/* ── Layer 1: Base Health Bar (Class-Colored) ──────────────────────── */}
        {isAlive && (
          <div
            className="absolute inset-y-0 left-0 pointer-events-none transition-all duration-150 z-0"
            style={{
              width: `${hpPct}%`,
              backgroundColor: classColor,
              backgroundImage: 'linear-gradient(to bottom, rgba(255,255,255,0.22), rgba(0,0,0,0.28))',
            }}
          />
        )}

        {/* ── Layer 2: Absorption Shield (浅色半透明填充，叠加在血条前方) ────── */}
        {isAlive && absorbPct > 0 && (
          <div
            className="absolute inset-y-0 pointer-events-none transition-all duration-150 z-[1] border-l border-yellow-200/80"
            style={{
              left: `${hpPct}%`,
              width: `${absorbPct}%`,
              backgroundColor: 'rgba(254, 240, 138, 0.45)',
              backgroundImage:
                'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.2) 4px, rgba(255,255,255,0.2) 8px)',
            }}
          />
        )}

        {/* ── Layer 3: Multiple Teammates Incoming Cast Heals ── */}
        {isAlive && availablePct > 0 && finalIncomingCasts.map((cast, cIdx) => {
          const castPct = maxHp > 0 ? Math.min(availablePct, (cast.amount / maxHp) * 100) : 0;
          if (castPct <= 0) return null;
          return (
            <div
              key={`cast_${cast.casterId}_${cIdx}`}
              className="absolute inset-y-0 pointer-events-none transition-all duration-150 z-[2] border-r-2 border-emerald-300"
              style={{
                left: `${basePct}%`,
                width: `${castPct}%`,
                backgroundColor: 'rgba(52, 211, 153, 0.35)',
                backgroundImage: 'linear-gradient(to right, rgba(110, 231, 183, 0.30), rgba(16, 185, 129, 0.25))',
                boxShadow: '0 0 6px rgba(52, 211, 153, 0.4)',
              }}
            />
          );
        })}

        {/* ── Layer 4: Next 1-Second Definite HoT Heal Prediction ── */}
        {isAlive && availablePct > 0 && hotPct > 0 && (
          <div
            className="absolute inset-y-0 pointer-events-none transition-all duration-150 z-[3] border-r border-cyan-300"
            style={{
              left: `${basePct}%`,
              width: `${hotPct}%`,
              backgroundColor: 'rgba(56, 189, 248, 0.38)',
              backgroundImage:
                'repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(255, 255, 255, 0.16) 3px, rgba(255, 255, 255, 0.16) 6px)',
              boxShadow: '0 0 4px rgba(56, 189, 248, 0.5)',
            }}
          />
        )}

        {/* ── Top-Left: Role Icon ────────────────── */}
        <div className="absolute top-0.5 left-1 z-30 flex items-center space-x-0.5 pointer-events-none">
          <div className="w-[15px] h-[15px] flex items-center justify-center flex-shrink-0 drop-shadow select-none">
            {unit.role === 'TANK' ? (
              <svg viewBox="0 0 16 16" className="w-full h-full drop-shadow" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M8 1L2 3.5V7.5C2 11.5 4.5 14.5 8 15.5C11.5 14.5 14 11.5 14 7.5V3.5L8 1Z" fill="#1E3A5F" stroke="#60A5FA" strokeWidth="1.2"/>
                <path d="M8 3L4 4.8V7.5C4 10.3 5.7 12.5 8 13.5C10.3 12.5 12 10.3 12 7.5V4.8L8 3Z" fill="#3B82F6"/>
                <path d="M8 3.5V13C9.8 12.1 11.2 10.2 11.2 7.5V5.2L8 3.5Z" fill="#93C5FD"/>
              </svg>
            ) : unit.role === 'HEALER' ? (
              <svg viewBox="0 0 16 16" className="w-full h-full drop-shadow" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="16" height="16" rx="2" fill="#064E3B"/>
                <rect x="6" y="2" width="4" height="12" rx="0.5" fill="#22C55E"/>
                <rect x="2" y="6" width="12" height="4" rx="0.5" fill="#22C55E"/>
                <rect x="7" y="3" width="2" height="10" fill="#86EFAC"/>
                <rect x="3" y="7" width="10" height="2" fill="#86EFAC"/>
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" className="w-full h-full drop-shadow" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="16" height="16" rx="2" fill="#450A0A"/>
                <path d="M3 13L11 5M11 5L13 3M11 5L10 3M11 5L13 6M1 15L2.5 13.5" stroke="#F87171" strokeWidth="1.4" strokeLinecap="round"/>
                <path d="M3 12L5 14" stroke="#FCA5A5" strokeWidth="1.4" strokeLinecap="round"/>
                <path d="M13 13L5 5M5 5L3 3M5 5L6 3M5 5L3 6M15 15L13.5 13.5" stroke="#F87171" strokeWidth="1.4" strokeLinecap="round"/>
                <path d="M13 12L11 14" stroke="#FCA5A5" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
            )}
          </div>
          {activeDispelType && isAlive && (
            <span
              className="text-[7.5px] bg-yellow-400 text-black px-1 rounded font-black border border-yellow-300 animate-pulse shadow flex items-center space-x-0.5 cursor-pointer hover:bg-yellow-300 pointer-events-auto"
              onClick={(e) => {
                e.stopPropagation();
                handlersRef.current.onQuickDispel?.(unit.id);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handlersRef.current.onQuickDispel?.(unit.id);
              }}
            >
              <span>✨</span>
              <span>驱散</span>
            </span>
          )}
        </div>

        {/* ── Top-Right: Health Deficit / Percentage / Incoming Heals ─────────── */}
        <div className="absolute top-0.5 right-1 z-30 flex items-center space-x-0.5 font-mono text-[8px] pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
          {!isAlive ? (
            <span className="text-red-400 font-bold text-[7.5px] bg-black/80 px-0.5 rounded border border-red-500/50">
              💀 阵亡
            </span>
          ) : (
            <>
              {missingHp > 0 ? (
                <span className="text-red-200 font-black bg-black/70 px-0.5 rounded text-[7.5px]">
                  -{Math.round(missingHp / 1000)}k
                </span>
              ) : (
                <span className="text-white/80 font-black text-[7.5px]">
                  100%
                </span>
              )}
              {totalExpectedIncoming > 0 && (
                <span className="text-emerald-300 font-extrabold bg-black/85 px-0.5 rounded text-[7px] border border-emerald-500/40">
                  +{totalExpectedIncoming >= 1000 ? `${(totalExpectedIncoming / 1000).toFixed(totalExpectedIncoming >= 10000 ? 0 : 1)}k` : `${Math.round(totalExpectedIncoming)}`}
                </span>
              )}
            </>
          )}
        </div>

        {/* ── Center: Character Name ─── */}
        <div className="absolute inset-0 z-20 flex items-center justify-center px-1 pointer-events-none">
          <div className="flex items-center space-x-0.5 max-w-full">
            {displayPrefs.showRaidFrameNames ? (
              <>
                <span
                  className="truncate text-[10.5px] font-extrabold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)]"
                  style={{
                    textShadow:
                      '0 0 3px #000, 0 1px 2px #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                  }}
                >
                  {unit.name}
                </span>
                {unit.isPlayer && (
                  <span className="text-[6.5px] bg-amber-400 text-black px-0.5 rounded font-black shadow flex-shrink-0">
                    我
                  </span>
                )}
              </>
            ) : null}
          </div>
        </div>

        {/* ── Center Lower: Resurrect Progress ──── */}
        {isBeingRevived && (
          <div className="absolute inset-x-1 bottom-2.5 z-30 pointer-events-none flex justify-center">
            <div className="bg-black/90 px-1 py-0.2 rounded border border-amber-400 text-[7px] font-bold text-amber-300 animate-pulse shadow">
              ✨ 复活中 {Math.round(reviveProgress * 100)}%
            </div>
          </div>
        )}

        {/* ── [Bottom-Left] Harmful Debuffs ─── */}
        <div className="absolute bottom-0.5 left-1 z-30 flex items-center space-x-0.5 flex-wrap max-w-[85%]">
          {isAlive &&
            visibleDebuffs.map((b) => {
              const meta = DEBUFF_REGISTRY[b.spellId] || {
                label: b.name.substring(0, 1),
                color: '#EF4444',
                border: 'border-red-600',
                priority: 50,
              };
              const duration = b.durationMs || 10000;
              const remaining = Math.max(0, b.remainingMs);
              const elapsedRatio = Math.max(0, Math.min(1, (duration - remaining) / duration));
              const shadowDeg = Math.round(elapsedRatio * 360);

              const debuffDispelType = (meta.dispelType || b.dispelType) as DispelType | undefined;
              const canSelfDispel = Boolean(
                debuffDispelType && playerDispelCapabilities.includes(debuffDispelType)
              );

              const iconSvg = getSpellIcon(b.spellId);

              return (
                <div
                  key={b.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlersRef.current.onQuickDispel?.(unit.id);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handlersRef.current.onQuickDispel?.(unit.id);
                  }}
                  className={`w-[14px] h-[14px] rounded relative overflow-hidden flex items-center justify-center bg-black/90 flex-shrink-0 shadow cursor-pointer hover:scale-110 transition ${
                    canSelfDispel
                      ? 'ring-[1.5px] ring-white shadow-[0_0_6px_rgba(255,255,255,0.95)]'
                      : ''
                  }`}
                >
                  {iconSvg ? (
                    <div
                      className="w-full h-full pointer-events-none"
                      dangerouslySetInnerHTML={{ __html: iconSvg }}
                    />
                  ) : (
                    <span
                      className="text-[7.5px] font-black z-10 select-none drop-shadow pointer-events-none"
                      style={{ color: canSelfDispel ? '#FFFFFF' : meta.color }}
                    >
                      {meta.label}
                    </span>
                  )}
                  <div
                    className="absolute inset-0 pointer-events-none z-20 rounded"
                    style={{
                      background: `conic-gradient(rgba(0, 0, 0, 0.78) 0deg, rgba(0, 0, 0, 0.78) ${shadowDeg}deg, transparent ${shadowDeg}deg, transparent 360deg)`,
                    }}
                  />
                  {b.stacks > 1 && (
                    <span className="absolute bottom-0 right-0 bg-red-950/95 text-red-200 text-[9px] font-black font-mono px-0.5 rounded-tl leading-none z-30 pointer-events-none drop-shadow border-t border-l border-red-500/50 shadow-sm">
                      {b.stacks}
                    </span>
                  )}
                </div>
              );
            })}
        </div>

        {/* ── [Bottom-Right] Beneficial HoTs / Buffs ─── */}
        <div className="absolute bottom-0.5 right-1 z-30 flex items-center space-x-0.5 flex-wrap justify-end max-w-[85%]">
          {isAlive &&
            beneficialBuffs.map((b) => {
              const conf = BUFF_ICONS_CONFIG[b.spellId] || {
                label: b.name.substring(0, 1),
                color: '#38BDF8',
                border: 'border-cyan-500/80',
              };
              const duration = b.durationMs || 15000;
              const remaining = Math.max(0, b.remainingMs);
              const elapsedRatio = Math.max(0, Math.min(1, (duration - remaining) / duration));
              const shadowDeg = Math.round(elapsedRatio * 360);
              const isHotTickingSoon = nextSecHot.details.some(d => d.spellId === b.spellId);
              const iconSvg = getSpellIcon(b.spellId);

              return (
                <div
                  key={b.id}
                  className={`w-[14px] h-[14px] rounded relative overflow-hidden flex items-center justify-center bg-black/90 flex-shrink-0 shadow transition-all ${
                    isHotTickingSoon ? 'ring-1 ring-cyan-400 shadow-[0_0_8px_rgba(56,189,248,0.85)]' : ''
                  }`}
                >
                  {iconSvg ? (
                    <div
                      className="w-full h-full pointer-events-none"
                      dangerouslySetInnerHTML={{ __html: iconSvg }}
                    />
                  ) : (
                    <span
                      className="text-[7.5px] font-black z-10 select-none drop-shadow pointer-events-none"
                      style={{ color: conf.color }}
                    >
                      {conf.label}
                    </span>
                  )}
                  <div
                    className="absolute inset-0 pointer-events-none z-20 rounded"
                    style={{
                      background: `conic-gradient(rgba(0, 0, 0, 0.78) 0deg, rgba(0, 0, 0, 0.78) ${shadowDeg}deg, transparent ${shadowDeg}deg, transparent 360deg)`,
                    }}
                  />
                  {b.stacks > 1 && (
                    <span className="absolute bottom-0 right-0 bg-black/95 text-amber-300 text-[9px] font-black font-mono px-0.5 rounded-tl leading-none z-30 pointer-events-none drop-shadow border-t border-l border-amber-400/50 shadow-sm">
                      {b.stacks}
                    </span>
                  )}
                </div>
              );
            })}
        </div>

        {/* ── Mana & Energy Bar Strip ─────────── */}
        {maxMp > 0 && isAlive ? (
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#071324] overflow-hidden z-20 pointer-events-none">
            <div
              className="h-full bg-blue-500 transition-all duration-150"
              style={{
                width: `${Math.min(100, Math.max(0, (mp / maxMp) * 100))}%`,
              }}
            />
          </div>
        ) : unit.classId === 'ROGUE' && isAlive ? (
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#241c07] overflow-hidden z-20 pointer-events-none">
            <div
              className="h-full bg-[#FFF569] transition-all duration-150"
              style={{
                width: `${Math.min(100, Math.max(0, (energy / 100) * 100))}%`,
              }}
            />
          </div>
        ) : null}
      </div>
    );
  },
  (prev, next) => {
    if (prev.unit.id !== next.unit.id) return false;
    if (prev.unit.name !== next.unit.name) return false;
    if (prev.unit.role !== next.unit.role) return false;
    if (prev.unit.classId !== next.unit.classId) return false;
    if (prev.hp !== next.hp || prev.maxHp !== next.maxHp) return false;
    if (prev.mp !== next.mp || prev.maxMp !== next.maxMp) return false;
    if (prev.energy !== next.energy || prev.absorb !== next.absorb) return false;
    if (prev.isAlive !== next.isAlive) return false;
    if (prev.isSelected !== next.isSelected) return false;
    if (prev.isBossTarget !== next.isBossTarget) return false;
    if (prev.isBeingRevived !== next.isBeingRevived) return false;
    if (prev.isBeingRevived && Math.round(prev.reviveProgress * 100) !== Math.round(next.reviveProgress * 100)) {
      return false;
    }
    if (prev.isOutOfRange !== next.isOutOfRange) return false;
    if (prev.isResizing !== next.isResizing) return false;
    if (prev.incomingCastSig !== next.incomingCastSig) return false;
    if (prev.auraSig !== next.auraSig) return false;
    if (prev.displayPrefsKey !== next.displayPrefsKey) return false;
    if (prev.playerDispelKey !== next.playerDispelKey) return false;
    return true;
  }
);

interface Props {
  units: Unit[];
  selectedUnitId: string | null;
  onSelectUnit: (unitId: string) => void;
  onHoverUnit?: (unitId: string | null) => void;
  onQuickDispel?: (unitId: string) => void;
  onSetFocus?: (unitId: string) => void;
  bossTargetId?: string | null;
  /** Living enemy add target unit IDs (non-tank targeted by any living add also triggers OT red border) */
  enemyAddTargetIds?: ReadonlyArray<string>;
  revivingUnitId?: string | null;
  reviveProgress?: number;
  is20Man?: boolean;
  /** Pre-assigned squads (20-man random / 5-man single). When set, used instead of role-chunk. */
  squads?: Unit[][];
  /** Currently selected squad for Alt+1~5 (0-based). Default 0 = 小队1. */
  selectedSquadIndex?: number;
  onSelectSquad?: (squadIndex: number) => void;
  unitCasts?: Record<string, { spellName: string; progress: number }>;
  playerClassId?: ClassId;
  playerSpecId?: string;
  playerPos?: { x: number; y: number };
  incomingHeals?: Record<string, number>;
  incomingCasts?: Record<string, IncomingHealCast[]>;
  accountId?: string;
  initialPos?: { x: number; y: number; width?: number; height?: number } | null;
  onSavePos?: (pos: { x: number; y: number; width?: number; height?: number }) => void;
  /** 团队框名称 / buff / debuff / 常驻团 buff 显示偏好 */
  combatDisplayPrefs?: CombatDisplayPrefs | null;
}

export const RaidFrames: React.FC<Props> = ({
  units,
  selectedUnitId,
  onSelectUnit,
  onHoverUnit,
  onQuickDispel,
  onSetFocus,
  bossTargetId = null,
  enemyAddTargetIds = [],
  revivingUnitId = null,
  reviveProgress = 0,
  is20Man = false,
  squads: squadsProp,
  selectedSquadIndex = 0,
  onSelectSquad,
  unitCasts = {},
  playerClassId,
  playerSpecId,
  playerPos,
  incomingHeals = {},
  incomingCasts = {},
  accountId,
  combatDisplayPrefs = null,
  initialPos = null,
  onSavePos,
}) => {
  // Toggle: Only show dispellable debuffs for the player's current spec
  const [filterDispellableOnly, setFilterDispellableOnly] = useState(false);

  // Floating draggable & resizable state — 5man / 20man layouts stored separately
  const resolvePrefs = () => {
    if (initialPos && typeof initialPos.x === 'number' && typeof initialPos.y === 'number') {
      return clampLayout(initialPos, is20Man);
    }
    return loadSavedUiPrefs(accountId, is20Man);
  };
  const initialPrefs = resolvePrefs();
  const [pos, setPos] = useState<{ x: number; y: number }>(initialPrefs.pos);
  const [panelSize, setPanelSize] = useState<{ width: number; height: number } | null>(initialPrefs.size);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const tierKey: RaidTierKey = is20Man ? '20man' : '5man';

  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; latestX?: number; latestY?: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; origW: number; origH: number; latestW?: number; latestH?: number } | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Switch dungeon size → load that tier's saved position/size
  useEffect(() => {
    if (isDragging || isResizing) return;
    const prefs = resolvePrefs();
    setPos(prefs.pos);
    setPanelSize(prefs.size);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when tier / account / char layout changes
  }, [is20Man, accountId, initialPos?.x, initialPos?.y, initialPos?.width, initialPos?.height]);

  // 已出界（含标题区）自动拉回
  useEffect(() => {
    const pullIn = () => {
      const panelWidth = panelSize?.width || (is20Man ? 340 : 120);
      const panelHeight = panelSize?.height || 260;
      setPos((prev) =>
        clampHudPosToViewport(prev, window.innerWidth, window.innerHeight, panelWidth, panelHeight)
      );
    };
    pullIn();
    window.addEventListener('resize', pullIn);
    return () => window.removeEventListener('resize', pullIn);
  }, [panelSize, is20Man]);

  // Drag listeners with boundary clamping & account persistence
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragRef.current) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const panelWidth = panelSize?.width || (is20Man ? 340 : 120);
      const panelHeight = panelSize?.height || 260;
      const next = clampHudPosToViewport(
        { x: dragRef.current.origX + dx, y: dragRef.current.origY + dy },
        window.innerWidth,
        window.innerHeight,
        panelWidth,
        panelHeight
      );
      dragRef.current.latestX = next.x;
      dragRef.current.latestY = next.y;
      setPos(next);
    };

    const handleMouseUp = () => {
      const latestX = dragRef.current?.latestX ?? pos.x;
      const latestY = dragRef.current?.latestY ?? pos.y;
      setIsDragging(false);
      dragRef.current = null;
      const layout: RaidFrameLayout = { x: latestX, y: latestY, ...(panelSize || {}) };
      writeTierStore(accountId, tierKey, layout);
      if (onSavePos) onSavePos(layout);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, pos, panelSize, is20Man, accountId, tierKey, onSavePos]);

  // Resizing listeners with boundary clamping & account persistence
  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeRef.current) return;
      const dx = e.clientX - resizeRef.current.startX;
      const dy = e.clientY - resizeRef.current.startY;
      const minW = is20Man ? 260 : 100;
      const minH = 140;
      const maxW = Math.min(1000, window.innerWidth - pos.x - 10);
      const maxH = Math.min(900, window.innerHeight - pos.y - 10);
      const newW = Math.max(minW, Math.min(maxW, resizeRef.current.origW + dx));
      const newH = Math.max(minH, Math.min(maxH, resizeRef.current.origH + dy));
      resizeRef.current.latestW = newW;
      resizeRef.current.latestH = newH;
      setPanelSize({ width: newW, height: newH });
    };

    const handleMouseUp = () => {
      const latestW = resizeRef.current?.latestW;
      const latestH = resizeRef.current?.latestH;
      setIsResizing(false);
      resizeRef.current = null;
      const finalSize = latestW && latestH ? { width: latestW, height: latestH } : panelSize;
      const layout: RaidFrameLayout = { x: pos.x, y: pos.y, ...(finalSize || {}) };
      writeTierStore(accountId, tierKey, layout);
      if (onSavePos) onSavePos(layout);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, pos, panelSize, is20Man, accountId, tierKey, onSavePos]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isLocked) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    setIsDragging(true);
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    if (isLocked) return;
    e.preventDefault();
    e.stopPropagation();
    const curW = panelRef.current ? panelRef.current.offsetWidth : (is20Man ? 340 : 120);
    const curH = panelRef.current ? panelRef.current.offsetHeight : 260;
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: curW,
      origH: curH,
    };
    setIsResizing(true);
  };

  // Player's dispel capability matrix
  const playerDispelCapabilities = getPlayerDispelCapabilities(playerClassId, playerSpecId);
  const playerDispelKey = playerDispelCapabilities.join(',');
  const displayPrefs = resolveCombatDisplayPrefs(combatDisplayPrefs);
  const displayPrefsKey = `${displayPrefs.showRaidFrameNames ? 1 : 0}${displayPrefs.showRaidFrameBuffs ? 1 : 0}${displayPrefs.showRaidFrameDebuffs ? 1 : 0}${displayPrefs.showRaidFrameStandingBuffs ? 1 : 0}`;
  const handlersRef = useRef<RaidMemberCardHandlers>({
    onSelectUnit,
    onHoverUnit,
    onQuickDispel,
    onSetFocus,
  });
  handlersRef.current = {
    onSelectUnit,
    onHoverUnit,
    onQuickDispel,
    onSetFocus,
  };

  // Current player unit ID for filtering player's own beneficial buffs on raid frames
  const playerUnit = units.find(u => u.isPlayer);
  const playerId = playerUnit?.id;

  // Prefer parent-assigned squads (20-man random / 5-man single); fallback: role-sort chunk
  let squads: Unit[][];
  if (squadsProp && squadsProp.length > 0) {
    squads = squadsProp;
  } else {
    const rolePriority: Record<string, number> = { TANK: 0, HEALER: 1, DPS: 2 };
    const sortedUnits = [...units]
      .filter((u) => !u.isPet && u.role !== 'ENEMY')
      .sort((a, b) => (rolePriority[a.role] ?? 99) - (rolePriority[b.role] ?? 99));
    squads = [];
    for (let i = 0; i < sortedUnits.length; i += 5) {
      squads.push(sortedUnits.slice(i, i + 5));
    }
    if (squads.length === 0) squads.push([]);
  }

  const frameUnitCount = squads.reduce((n, s) => n + s.length, 0);
  const isMultiSquad = is20Man || squads.length > 1;
  const liveMembers = squads.flat();
  const liveTanks = liveMembers.filter((u) => u.role === 'TANK').length;
  const liveHealers = liveMembers.filter((u) => u.role === 'HEALER').length;
  const liveDps = liveMembers.filter((u) => u.role === 'DPS').length;

  return (
    <div
      ref={panelRef}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${panelSize ? panelSize.width : (isMultiSquad ? 340 : 120)}px`,
        height: isCollapsed ? 'auto' : `${panelSize ? panelSize.height : 260}px`,
      }}
      className={`fixed z-30 p-2 bg-[#08080f]/82 border-2 border-[#1c1c2e]/85 rounded-lg flex flex-col select-none shadow-2xl overflow-hidden ${
        isDragging ? 'cursor-grabbing shadow-[0_0_24px_rgba(245,158,11,0.4)]' : ''
      }`}
    >
      {/* Top Header & Drag Handle: Raid Summary + Dispel Filter + Lock + Collapse Toggle */}
      <div
        onMouseDown={handleMouseDown}
        className={`flex items-center justify-between px-1 text-xs flex-shrink-0 ${
          isCollapsed ? '' : 'pb-1 border-b border-[#1f1f33] mb-1.5'
        } ${
          isLocked ? 'cursor-default' : 'cursor-grab'
        }`}
      >
        <div className="flex items-center space-x-2 min-w-0">
          <span className="text-[#f3d178] font-bold tracking-wider font-serif drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] truncate">
            {isMultiSquad ? `团队框架 (${frameUnitCount}人)` : '队伍'}
          </span>
          <span className="text-gray-400 text-[10px] font-mono shrink-0">
            {liveTanks}T · {liveHealers}H · {liveDps}DPS
          </span>
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          {/* Lock / Unlock Toggle Button */}
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setIsLocked(!isLocked);
            }}
            className="text-[10px] text-gray-400 hover:text-amber-300 px-1 py-0.5 rounded hover:bg-white/10 transition"
            title={isLocked ? '已锁定 (点击解锁)' : '未锁定 (点击锁定)'}
          >
            {isLocked ? '🔒' : '🔓'}
          </button>
          {/* Collapse / Expand Toggle Button */}
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setIsCollapsed((v) => !v);
            }}
            className="text-xs text-gray-400 hover:text-white px-1 py-0.5 rounded hover:bg-white/10 transition leading-none"
            title={isCollapsed ? '展开团队框架' : '折叠团队框架'}
          >
            {isCollapsed ? '▲' : '▼'}
          </button>
        </div>
      </div>

      {/* Grid / Columns of Blizzard Compact Raid Frame Squads (Groups 1-4) - STRICTLY 0 SCROLLBARS */}
      {!isCollapsed && (
      <div className={`w-full flex-1 min-h-0 flex ${isMultiSquad ? 'flex-row space-x-1.5' : 'flex-col space-y-1'} overflow-hidden`}>
        {squads.map((squad, squadIdx) => (
          <div
            key={squadIdx}
            className={`flex flex-col space-y-1 overflow-hidden h-full flex-1 min-h-0 ${
              isMultiSquad ? 'min-w-0' : 'w-full'
            }`}
          >
            {/* Squad Header: only shown in multi-squad (20-man) mode */}
            {isMultiSquad && (
              <div className="flex items-center justify-center pb-0.5 border-b border-[#2d2d48]/40 flex-shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSquad?.(squadIdx);
                  }}
                  className={`text-[10px] tracking-wider font-serif drop-shadow-[0_1px_2px_rgba(0,0,0,1)] px-1 rounded transition ${
                    selectedSquadIndex === squadIdx
                      ? 'text-[#f3d178] font-bold bg-amber-500/15'
                      : 'text-gray-400 font-normal hover:text-[#f3d178]/80'
                  }`}
                >
                  小队 {squadIdx + 1}
                </button>
              </div>
            )}

            {/* Squad Members Container: Exactly fills the squad column height */}
            <div className="flex-1 min-h-0 flex flex-col space-y-1 overflow-hidden w-full">
              {squad.map((unit) => {
                const isAlive = Boolean((unit.isAlive ?? unit.alive) && unit.hp > 0);
                const isSelected = unit.id === selectedUnitId;
                const isBossTarget =
                  isAlive &&
                  (unit.id === bossTargetId || enemyAddTargetIds.includes(unit.id));
                const isBeingRevived = !isAlive && revivingUnitId === unit.id;
                let isOutOfRange = false;
                if (playerPos && unit.position) {
                  const dx = (unit.position.x || 0) - playerPos.x;
                  const dy = (unit.position.y || 0) - playerPos.y;
                  if (dx * dx + dy * dy > 340 * 340) {
                    isOutOfRange = true;
                  }
                }
                const unitIncomingCasts = incomingCasts[unit.id] || [];
                const incomingHealVal = incomingHeals[unit.id] || 0;
                const incomingCastSig = computeIncomingCastSig(unitIncomingCasts, incomingHealVal);
                const auraSig = isAlive
                  ? computeUnitAuraSig(
                      unit,
                      playerId,
                      displayPrefs.showRaidFrameBuffs,
                      displayPrefs.showRaidFrameDebuffs,
                      displayPrefs.showRaidFrameStandingBuffs
                    )
                  : '';

                return (
                  <RaidMemberCard
                    key={unit.id}
                    unit={unit}
                    hp={Math.round(unit.hp)}
                    maxHp={Math.round(unit.maxHp)}
                    mp={Math.round(unit.mp || 0)}
                    maxMp={Math.round(unit.maxMp || 0)}
                    energy={Math.round(unit.energy ?? 100)}
                    absorb={Math.round(unit.absorb || 0)}
                    isAlive={isAlive}
                    isSelected={isSelected}
                    isBossTarget={isBossTarget}
                    isBeingRevived={isBeingRevived}
                    reviveProgress={isBeingRevived ? reviveProgress : 0}
                    isOutOfRange={isOutOfRange}
                    isResizing={isResizing}
                    incomingHealVal={incomingHealVal}
                    unitIncomingCasts={unitIncomingCasts}
                    incomingCastSig={incomingCastSig}
                    auraSig={auraSig}
                    playerId={playerId}
                    playerDispelCapabilities={playerDispelCapabilities}
                    playerDispelKey={playerDispelKey}
                    displayPrefs={displayPrefs}
                    displayPrefsKey={displayPrefsKey}
                    handlersRef={handlersRef}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Bottom-Right Corner Resize Grip Handle (Resizable & Account-persisted) */}
      {!isCollapsed && (
      <div
        onMouseDown={handleResizeStart}
        className="absolute bottom-0 right-0 w-3.5 h-3.5 cursor-se-resize flex items-end justify-end p-0.5 z-40 group select-none"
      >
        <svg className="w-2.5 h-2.5 text-gray-500 group-hover:text-amber-400 transition" viewBox="0 0 6 6" fill="currentColor">
          <circle cx="5" cy="5" r="0.75" />
          <circle cx="3" cy="5" r="0.75" />
          <circle cx="5" cy="3" r="0.75" />
          <circle cx="1" cy="5" r="0.75" />
          <circle cx="3" cy="3" r="0.75" />
          <circle cx="5" cy="1" r="0.75" />
        </svg>
      </div>
      )}
    </div>
  );
};
