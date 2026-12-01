/**
 * Unified VFX Anchor Topology, 5-Mode Placement System, Multi-Target Routing,
 * and Single-Entry Anchored Renderer.
 *
 * 1. Topologies:
 *    - 'single' : 单点锚点（仅使用 end 落点/主锚点，如治疗光柱、护盾、地面圈、旋风斩）
 *    - 'dual'   : 双点锚点（start → end，如弹道、砍击、突刺、冲锋残影、死契光束、锥形朝向）
 *    - 'multi'  : 多点特殊锚点（start → [middle...] → end，支持两种传导拓扑）：
 *                 - 'chain_nearest' : 起点按最近距离链式传导至 N 个节点（N 段首尾相连，如闪电链、治疗链）
 *                 - 'fan_direct'    : 起点直接并联至 N 个终点（N 条并发连线，如点名连线、水晶连线）
 *
 * 2. 5 Unified Anchor Placements:
 *    - 'coord'            : 1. 指定坐标（直接使用传入坐标，兜底支持项）
 *    - 'unit_coord'       : 2. 物件坐标（底部中点 bottomCenter）
 *    - 'geometric_center' : 3. 物件几何中心（bodyCenter）
 *    - 'region'           : 4. 物件指定区域（weapon / head / chest / feet）
 *    - 'random_range'     : 5. 物件中心范围随机区域（默认中心 30% 矩形区域内）
 */

import {
  renderPixelVfx,
  type PixelLinkVariant,
  type PixelVfxKind,
  type PixelVfxTheme,
} from './pixelPaperDoll/pixelVfx.js';

export type VfxAnchorTopology = 'single' | 'dual' | 'multi';

export type VfxAnchorObject = 'self' | 'target' | 'targets' | 'map_coord';

export type VfxAnchorPlacement =
  | 'coord'
  | 'unit_coord'
  | 'geometric_center'
  | 'region'
  | 'random_range';

export type VfxAnchorRegion = 'weapon' | 'head' | 'chest' | 'feet';

export type VfxMultiLinkMode = 'chain_nearest' | 'fan_direct';

export interface VfxAnchorSlotSpec {
  object: VfxAnchorObject;
  placement: VfxAnchorPlacement;
  /** placement === 'region' 时的部位，默认 'weapon' */
  region?: VfxAnchorRegion;
  /** placement === 'random_range' 时的中心范围占比 [0.05, 1]，默认 0.3 */
  rangeFraction?: number;
}

export interface VfxAnchorProfile {
  topology: VfxAnchorTopology;
  /** 双点/多点特效的起点锚点 */
  start?: VfxAnchorSlotSpec;
  /** 多点链式特效的中间传导节点锚点（chain_nearest 时生效） */
  middle?: VfxAnchorSlotSpec;
  /** 单点特效的主锚点，或双点/多点特效的终点锚点 */
  end: VfxAnchorSlotSpec;
  /** 多点特效的链接方式：chain_nearest(按距离链式链接) | fan_direct(起点到多终点直连) */
  multiLinkMode?: VfxMultiLinkMode;
  /** 多点链式传导每跳延迟 (ms) */
  hopDelayMs?: number;
}

export interface VfxPoint2D {
  x: number;
  y: number;
}

/** 单个单位/物件在屏幕或世界空间中的标准化锚点几何体 */
export interface VfxUnitAnchorGeometry {
  unitId?: string;
  /** 2. 物件坐标（底部中点） */
  unitCoord: VfxPoint2D;
  /** 3. 物件几何中心 */
  geometricCenter: VfxPoint2D;
  /** 4. 物件指定区域 */
  regions: Record<VfxAnchorRegion, VfxPoint2D>;
  /** 5. 物件包围盒宽高（用于 random_range 中心区域采样） */
  bodyWidthPx: number;
  bodyHeightPx: number;
}

export interface VfxAnchorResolveContext {
  self?: VfxUnitAnchorGeometry | null;
  target?: VfxUnitAnchorGeometry | null;
  /** 多目标节点列表（多点特效如闪电链/治疗链/点名连线） */
  targets?: VfxUnitAnchorGeometry[];
  /** 指定地图/兜底坐标（from 兜底） */
  fromCoord?: VfxPoint2D;
  /** 指定地图/兜底坐标（to / 单点兜底） */
  toCoord: VfxPoint2D;
  /** 是否来源为无单位地形（如水晶/机关），此时 start 自动退化为 fromCoord */
  fromIsTerrain?: boolean;
  /** 归一化抖动偏移 [-0.5, 0.5]，用于 random_range 确定性采样 */
  jitterX?: number;
  jitterY?: number;
}

export interface ResolvedVfxSegment {
  from: VfxPoint2D;
  to: VfxPoint2D;
  fromUnitId?: string;
  toUnitId?: string;
  hopIndex: number;
  delayMs: number;
  /** 起点是否为首跳（用于区分施法者武器出射 vs 中间传导节点） */
  isFirstHop: boolean;
  isLastHop: boolean;
}

export interface ResolvedVfxAnchorPlan {
  topology: VfxAnchorTopology;
  multiLinkMode?: VfxMultiLinkMode;
  /** 所有绘制段（single/dual 为 1 段；multi 为 N 段） */
  segments: ResolvedVfxSegment[];
  /** 标记点（供审批页与调试覆盖层可视化起点/中间点/终点） */
  markers: {
    start?: VfxPoint2D;
    middles: VfxPoint2D[];
    ends: VfxPoint2D[];
    /** 若任一槽位为 random_range，记录对应采样范围矩形 */
    randomBoxes: Array<{ cx: number; cy: number; w: number; h: number }>;
  };
}

export const VFX_ANCHOR_TOPOLOGY_LABELS: Record<VfxAnchorTopology, string> = {
  single: '单点锚点',
  dual: '双点锚点',
  multi: '多点特殊锚点',
};

export const VFX_ANCHOR_OBJECT_LABELS: Record<VfxAnchorObject, string> = {
  self: '自身/施法者',
  target: '目标角色',
  targets: '多目标集合',
  map_coord: '指定地图坐标',
};

export const VFX_ANCHOR_PLACEMENT_LABELS: Record<VfxAnchorPlacement, string> = {
  coord: '1. 指定坐标（兜底）',
  unit_coord: '2. 物件坐标（底部中点）',
  geometric_center: '3. 物件几何中心',
  region: '4. 物件指定区域',
  random_range: '5. 物件中心随机范围',
};

export const VFX_ANCHOR_REGION_LABELS: Record<VfxAnchorRegion, string> = {
  weapon: '武器位置',
  head: '头顶位置',
  chest: '胸口位置',
  feet: '脚部位置',
};

export const VFX_MULTI_LINK_MODE_LABELS: Record<VfxMultiLinkMode, string> = {
  chain_nearest: '按距离链式传导（N 段首尾相接）',
  fan_direct: '起点直连多终点（N 条并发直连）',
};

/** 全部 24 类像素战斗特效的内置默认锚点配置（单一权威源） */
export const DEFAULT_VFX_ANCHOR_PROFILES: Record<PixelVfxKind, VfxAnchorProfile> = {
  heal_single: {
    topology: 'single',
    end: { object: 'target', placement: 'unit_coord' },
  },
  heal_aoe: {
    topology: 'single',
    end: { object: 'target', placement: 'unit_coord' },
  },
  general_ring: {
    topology: 'single',
    end: { object: 'map_coord', placement: 'coord' },
  },
  melee_sword_single: {
    topology: 'dual',
    start: { object: 'self', placement: 'region', region: 'weapon' },
    end: { object: 'target', placement: 'geometric_center' },
  },
  melee_sword_aoe: {
    topology: 'single',
    end: { object: 'self', placement: 'unit_coord' },
  },
  melee_spear_single: {
    topology: 'dual',
    start: { object: 'self', placement: 'region', region: 'weapon' },
    end: { object: 'target', placement: 'geometric_center' },
  },
  melee_spear_aoe: {
    topology: 'dual',
    start: { object: 'self', placement: 'unit_coord' },
    end: { object: 'target', placement: 'unit_coord' },
  },
  ranged_single: {
    topology: 'dual',
    start: { object: 'self', placement: 'region', region: 'weapon' },
    end: { object: 'target', placement: 'random_range', rangeFraction: 0.4 },
  },
  ranged_aoe: {
    topology: 'single',
    end: { object: 'target', placement: 'unit_coord' },
  },
  boss_cone: {
    topology: 'dual',
    start: { object: 'self', placement: 'unit_coord' },
    end: { object: 'target', placement: 'unit_coord' },
  },
  boss_ground: {
    topology: 'single',
    end: { object: 'map_coord', placement: 'coord' },
  },
  cc_imprison: {
    topology: 'single',
    end: { object: 'target', placement: 'unit_coord' },
  },
  link_tether: {
    topology: 'multi',
    start: { object: 'self', placement: 'region', region: 'weapon' },
    middle: { object: 'targets', placement: 'geometric_center' },
    end: { object: 'targets', placement: 'geometric_center' },
    multiLinkMode: 'fan_direct',
    hopDelayMs: 0,
  },
  chain_bounce: {
    topology: 'multi',
    start: { object: 'self', placement: 'region', region: 'weapon' },
    middle: { object: 'targets', placement: 'geometric_center' },
    end: { object: 'targets', placement: 'geometric_center' },
    multiLinkMode: 'chain_nearest',
    hopDelayMs: 80,
  },
  ward_shield: {
    topology: 'single',
    end: { object: 'target', placement: 'geometric_center' },
  },
  sm_resurrection_pillar: {
    topology: 'single',
    end: { object: 'target', placement: 'unit_coord' },
  },
  boss_beam_resurrect: {
    topology: 'dual',
    start: { object: 'self', placement: 'region', region: 'weapon' },
    end: { object: 'target', placement: 'unit_coord' },
  },
  void_mists_veil: {
    topology: 'single',
    end: { object: 'map_coord', placement: 'coord' },
  },
  sh_death_pact_beam: {
    topology: 'dual',
    start: { object: 'self', placement: 'region', region: 'weapon' },
    end: { object: 'target', placement: 'geometric_center' },
  },
  full_screen_mist: {
    topology: 'single',
    end: { object: 'map_coord', placement: 'coord' },
  },
  ds_twilight_suppression: {
    topology: 'single',
    end: { object: 'map_coord', placement: 'coord' },
  },
  ds_cataclysm_suppression: {
    topology: 'single',
    end: { object: 'map_coord', placement: 'coord' },
  },
  charge_afterimage: {
    topology: 'dual',
    start: { object: 'self', placement: 'unit_coord' },
    end: { object: 'target', placement: 'unit_coord' },
  },
  meteor_elementium_warning: {
    topology: 'single',
    end: { object: 'map_coord', placement: 'coord' },
  },
};

export function cloneVfxAnchorProfile(profile: VfxAnchorProfile): VfxAnchorProfile {
  return {
    topology: profile.topology,
    ...(profile.start ? { start: { ...profile.start } } : {}),
    ...(profile.middle ? { middle: { ...profile.middle } } : {}),
    end: { ...profile.end },
    ...(profile.multiLinkMode ? { multiLinkMode: profile.multiLinkMode } : {}),
    ...(typeof profile.hopDelayMs === 'number' ? { hopDelayMs: profile.hopDelayMs } : {}),
  };
}

export function getBuiltinVfxAnchorProfile(kind: PixelVfxKind): VfxAnchorProfile {
  return cloneVfxAnchorProfile(
    DEFAULT_VFX_ANCHOR_PROFILES[kind] ?? {
      topology: 'single',
      end: { object: 'target', placement: 'unit_coord' },
    }
  );
}

/** 规范化来自 JSON 或编辑器的锚点配置，确保拓扑与必填槽位始终完整有效 */
export function normalizeVfxAnchorProfile(
  raw: Partial<VfxAnchorProfile> | null | undefined,
  fallbackKind?: PixelVfxKind
): VfxAnchorProfile {
  const base = fallbackKind
    ? getBuiltinVfxAnchorProfile(fallbackKind)
    : ({
        topology: 'single',
        end: { object: 'target', placement: 'unit_coord' },
      } as VfxAnchorProfile);
  if (!raw) return base;

  const topology: VfxAnchorTopology =
    raw.topology === 'single' || raw.topology === 'dual' || raw.topology === 'multi'
      ? raw.topology
      : base.topology;

  const normSlot = (
    s: Partial<VfxAnchorSlotSpec> | undefined,
    fb: VfxAnchorSlotSpec
  ): VfxAnchorSlotSpec => {
    const object: VfxAnchorObject =
      s?.object === 'self' ||
      s?.object === 'target' ||
      s?.object === 'targets' ||
      s?.object === 'map_coord'
        ? s.object
        : fb.object;
    const placement: VfxAnchorPlacement =
      s?.placement === 'coord' ||
      s?.placement === 'unit_coord' ||
      s?.placement === 'geometric_center' ||
      s?.placement === 'region' ||
      s?.placement === 'random_range'
        ? s.placement
        : fb.placement;
    const out: VfxAnchorSlotSpec = { object, placement };
    if (placement === 'region') {
      const r = s?.region ?? fb.region ?? 'weapon';
      out.region =
        r === 'weapon' || r === 'head' || r === 'chest' || r === 'feet' ? r : 'weapon';
    }
    if (placement === 'random_range') {
      const frac = Number(s?.rangeFraction ?? fb.rangeFraction ?? 0.4);
      out.rangeFraction = Number.isFinite(frac)
        ? Math.round(Math.max(0.05, Math.min(1, frac)) * 100) / 100
        : 0.4;
    }
    return out;
  };

  const defaultStart: VfxAnchorSlotSpec = base.start ?? {
    object: 'self',
    placement: 'region',
    region: 'weapon',
  };
  const defaultMiddle: VfxAnchorSlotSpec = base.middle ?? {
    object: 'targets',
    placement: 'geometric_center',
  };

  const out: VfxAnchorProfile = {
    topology,
    end: normSlot(raw.end, base.end),
  };

  if (topology === 'dual' || topology === 'multi') {
    out.start = normSlot(raw.start, defaultStart);
  }
  if (topology === 'multi') {
    out.multiLinkMode =
      raw.multiLinkMode === 'chain_nearest' || raw.multiLinkMode === 'fan_direct'
        ? raw.multiLinkMode
        : base.multiLinkMode ?? 'chain_nearest';
    out.middle = normSlot(raw.middle, defaultMiddle);
    const delay = Number(raw.hopDelayMs ?? base.hopDelayMs ?? (out.multiLinkMode === 'chain_nearest' ? 80 : 0));
    out.hopDelayMs = Number.isFinite(delay) ? Math.max(0, Math.min(500, Math.round(delay))) : 0;
  }

  return out;
}

/** 从屏幕脚底坐标 + 朝向 + 尺寸构造统一单位锚点几何体（可供战斗画布与审批演武台共用） */
export function buildUnitAnchorGeometry(opts: {
  unitId?: string;
  feetX: number;
  feetY: number;
  bodyWidthPx: number;
  bodyHeightPx: number;
  viewFacingRad?: number;
  weaponForwardPx?: number;
  weaponRightPx?: number;
  weaponLiftRatio?: number;
}): VfxUnitAnchorGeometry {
  const {
    unitId,
    feetX,
    feetY,
    bodyWidthPx,
    bodyHeightPx,
    viewFacingRad = 0,
    weaponForwardPx = bodyWidthPx * 0.36,
    weaponRightPx = bodyWidthPx * 0.11,
    weaponLiftRatio = 0.52,
  } = opts;
  const cosF = Math.cos(viewFacingRad);
  const sinF = Math.sin(viewFacingRad);
  const rightX = -sinF;
  const rightY = cosF;

  const unitCoord = { x: feetX, y: feetY };
  const geometricCenter = { x: feetX, y: feetY - bodyHeightPx * 0.5 };
  const weapon = {
    x: feetX + cosF * weaponForwardPx + rightX * weaponRightPx,
    y:
      feetY -
      bodyHeightPx * weaponLiftRatio +
      sinF * (weaponForwardPx * 0.45) +
      rightY * (weaponRightPx * 0.45),
  };
  const head = { x: feetX, y: feetY - bodyHeightPx * 0.88 };
  const chest = { x: feetX, y: feetY - bodyHeightPx * 0.56 };
  const feet = { x: feetX, y: feetY };

  return {
    unitId,
    unitCoord,
    geometricCenter,
    regions: { weapon, head, chest, feet },
    bodyWidthPx,
    bodyHeightPx,
  };
}

/**
 * 解析单个锚点槽位在当前上下文中的具体 2D 坐标（统一支持全部 5 种放置位置）。
 */
export function resolveAnchorSlotPoint(
  slot: VfxAnchorSlotSpec,
  geom: VfxUnitAnchorGeometry | null | undefined,
  fallbackCoord: VfxPoint2D,
  jitterX = 0,
  jitterY = 0
): { point: VfxPoint2D; randomBox?: { cx: number; cy: number; w: number; h: number } } {
  // 1. 指定坐标（直接使用坐标，同时作为无物件时的兜底）
  if (slot.object === 'map_coord' || slot.placement === 'coord' || !geom) {
    return { point: { x: fallbackCoord.x, y: fallbackCoord.y } };
  }

  // 2. 物件坐标（底部中点）
  if (slot.placement === 'unit_coord') {
    return { point: { x: geom.unitCoord.x, y: geom.unitCoord.y } };
  }

  // 3. 物件几何中心
  if (slot.placement === 'geometric_center') {
    return { point: { x: geom.geometricCenter.x, y: geom.geometricCenter.y } };
  }

  // 4. 物件指定区域（武器/头顶/胸口/脚底）
  if (slot.placement === 'region') {
    const reg = slot.region ?? 'weapon';
    const pt = geom.regions[reg] ?? geom.regions.weapon;
    return { point: { x: pt.x, y: pt.y } };
  }

  // 5. 物件中心范围随机区域（默认中心 40%）
  const frac = Math.max(0.05, Math.min(1, slot.rangeFraction ?? 0.4));
  const half = frac * 0.5;
  // jitterX / jitterY 规范到 [-0.5, 0.5] 后乘以 frac（兼容旧 [-0.15, 0.15] 传入）
  const jx = Math.max(-0.5, Math.min(0.5, jitterX));
  const jy = Math.max(-0.5, Math.min(0.5, jitterY));
  const offsetX = Math.max(-half, Math.min(half, jx * frac)) * geom.bodyWidthPx;
  const offsetY = Math.max(-half, Math.min(half, jy * frac)) * geom.bodyHeightPx;
  return {
    point: {
      x: geom.geometricCenter.x + offsetX,
      y: geom.geometricCenter.y + offsetY,
    },
    randomBox: {
      cx: geom.geometricCenter.x,
      cy: geom.geometricCenter.y,
      w: geom.bodyWidthPx * frac,
      h: geom.bodyHeightPx * frac,
    },
  };
}

function pickGeometryForSlot(
  slot: VfxAnchorSlotSpec,
  ctx: VfxAnchorResolveContext,
  preferSelfOnDefault: boolean
): { geom: VfxUnitAnchorGeometry | null | undefined; fallback: VfxPoint2D } {
  if (slot.object === 'map_coord') {
    return { geom: null, fallback: preferSelfOnDefault ? (ctx.fromCoord ?? ctx.toCoord) : ctx.toCoord };
  }
  if (slot.object === 'self') {
    if (ctx.fromIsTerrain) {
      return { geom: null, fallback: ctx.fromCoord ?? ctx.toCoord };
    }
    return { geom: ctx.self, fallback: ctx.fromCoord ?? ctx.toCoord };
  }
  if (slot.object === 'targets') {
    const first = ctx.targets?.[0] ?? ctx.target;
    return { geom: first, fallback: ctx.toCoord };
  }
  // 'target'
  return { geom: ctx.target ?? ctx.targets?.[0], fallback: ctx.toCoord };
}

/**
 * 按最近邻贪心重排多目标列表（从起点出发依次找距离当前节点最近的下一个目标）。
 * 可同时供 CombatCanvas 的世界坐标跳数规划与渲染锚点规划复用。
 */
export function orderNodesByNearestChain<T>(
  startPos: VfxPoint2D,
  nodes: T[],
  getPos: (node: T) => VfxPoint2D | null | undefined
): T[] {
  const remaining = [...nodes];
  const ordered: T[] = [];
  let cur = startPos;
  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const p = getPos(remaining[i]!);
      if (!p) continue;
      const d2 = (p.x - cur.x) ** 2 + (p.y - cur.y) ** 2;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    const picked = remaining.splice(bestIdx, 1)[0]!;
    ordered.push(picked);
    const nextP = getPos(picked);
    if (nextP) cur = nextP;
  }
  return ordered;
}

/**
 * 规划多点技能的逻辑跳段（供 CombatCanvas 生成延迟弹跳或并发直连队列复用）。
 */
export function planMultiTargetHops(opts: {
  profile: VfxAnchorProfile;
  actorId: string;
  actorPos: VfxPoint2D;
  targetIds: string[];
  getTargetPos: (id: string) => VfxPoint2D | null | undefined;
}): Array<{ fromId: string; toId: string; hopIndex: number; delayMs: number; isFirstHop: boolean; isLastHop: boolean }> {
  const { profile, actorId, actorPos, targetIds, getTargetPos } = opts;
  const uniqueIds = Array.from(new Set(targetIds.filter((id) => typeof id === 'string' && id.length > 0)));
  if (uniqueIds.length === 0) return [];

  const mode: VfxMultiLinkMode = profile.multiLinkMode ?? 'chain_nearest';
  const hopDelayStep =
    typeof profile.hopDelayMs === 'number'
      ? Math.max(0, profile.hopDelayMs)
      : mode === 'chain_nearest'
        ? 80
        : 0;

  if (mode === 'fan_direct') {
    const validTargets = uniqueIds.filter((id) => id !== actorId);
    return validTargets.map((tid, idx) => ({
      fromId: actorId,
      toId: tid,
      hopIndex: idx,
      delayMs: idx * hopDelayStep,
      isFirstHop: true,
      isLastHop: true,
    }));
  }

  // chain_nearest: 起点 -> 最近目标1 -> 离目标1最近的下一个目标 -> ...
  const orderedIds = orderNodesByNearestChain(actorPos, uniqueIds, getTargetPos);
  const rawHops: Array<{ fromId: string; toId: string }> = [];
  if (actorId && orderedIds[0] && actorId !== orderedIds[0]) {
    rawHops.push({ fromId: actorId, toId: orderedIds[0] });
  }
  for (let i = 0; i < orderedIds.length - 1; i++) {
    if (orderedIds[i] !== orderedIds[i + 1]) {
      rawHops.push({ fromId: orderedIds[i]!, toId: orderedIds[i + 1]! });
    }
  }
  return rawHops.map((h, idx) => ({
    ...h,
    hopIndex: idx,
    delayMs: idx * hopDelayStep,
    isFirstHop: idx === 0,
    isLastHop: idx === rawHops.length - 1,
  }));
}

/**
 * 统一解析任意特效的完整锚点计划（单点 / 双点 / 多点链式或直连）。
 */
export function resolveVfxAnchorPlan(
  profile: VfxAnchorProfile,
  ctx: VfxAnchorResolveContext
): ResolvedVfxAnchorPlan {
  const jx = ctx.jitterX ?? 0;
  const jy = ctx.jitterY ?? 0;
  const randomBoxes: Array<{ cx: number; cy: number; w: number; h: number }> = [];

  if (profile.topology === 'single') {
    const endPick = pickGeometryForSlot(profile.end, ctx, false);
    const endRes = resolveAnchorSlotPoint(profile.end, endPick.geom, endPick.fallback, jx, jy);
    if (endRes.randomBox) randomBoxes.push(endRes.randomBox);
    const pt = endRes.point;
    return {
      topology: 'single',
      segments: [
        {
          from: pt,
          to: pt,
          fromUnitId: endPick.geom?.unitId,
          toUnitId: endPick.geom?.unitId,
          hopIndex: 0,
          delayMs: 0,
          isFirstHop: true,
          isLastHop: true,
        },
      ],
      markers: {
        middles: [],
        ends: [pt],
        randomBoxes,
      },
    };
  }

  const startSlot = profile.start ?? { object: 'self', placement: 'region', region: 'weapon' };
  const startPick = pickGeometryForSlot(startSlot, ctx, true);
  const startRes = resolveAnchorSlotPoint(startSlot, startPick.geom, startPick.fallback, jx, jy);
  if (startRes.randomBox) randomBoxes.push(startRes.randomBox);

  if (profile.topology === 'dual') {
    const endPick = pickGeometryForSlot(profile.end, ctx, false);
    const endRes = resolveAnchorSlotPoint(profile.end, endPick.geom, endPick.fallback, jx, jy);
    if (endRes.randomBox) randomBoxes.push(endRes.randomBox);
    return {
      topology: 'dual',
      segments: [
        {
          from: startRes.point,
          to: endRes.point,
          fromUnitId: startPick.geom?.unitId,
          toUnitId: endPick.geom?.unitId,
          hopIndex: 0,
          delayMs: 0,
          isFirstHop: true,
          isLastHop: true,
        },
      ],
      markers: {
        start: startRes.point,
        middles: [],
        ends: [endRes.point],
        randomBoxes,
      },
    };
  }

  // topology === 'multi'
  const mode: VfxMultiLinkMode = profile.multiLinkMode ?? 'chain_nearest';
  const hopDelayStep =
    typeof profile.hopDelayMs === 'number'
      ? Math.max(0, profile.hopDelayMs)
      : mode === 'chain_nearest'
        ? 80
        : 0;
  const targetGeoms: VfxUnitAnchorGeometry[] =
    ctx.targets && ctx.targets.length > 0
      ? ctx.targets
      : ctx.target
        ? [ctx.target]
        : [];

  if (targetGeoms.length === 0) {
    // 无多目标几何体时退化为单段 start -> toCoord
    const endRes = resolveAnchorSlotPoint(profile.end, null, ctx.toCoord, jx, jy);
    return {
      topology: 'multi',
      multiLinkMode: mode,
      segments: [
        {
          from: startRes.point,
          to: endRes.point,
          fromUnitId: startPick.geom?.unitId,
          hopIndex: 0,
          delayMs: 0,
          isFirstHop: true,
          isLastHop: true,
        },
      ],
      markers: {
        start: startRes.point,
        middles: [],
        ends: [endRes.point],
        randomBoxes,
      },
    };
  }

  if (mode === 'fan_direct') {
    const segments: ResolvedVfxSegment[] = [];
    const ends: VfxPoint2D[] = [];
    targetGeoms.forEach((tg, idx) => {
      const endRes = resolveAnchorSlotPoint(profile.end, tg, tg.unitCoord, jx, jy);
      if (endRes.randomBox) randomBoxes.push(endRes.randomBox);
      ends.push(endRes.point);
      segments.push({
        from: startRes.point,
        to: endRes.point,
        fromUnitId: startPick.geom?.unitId,
        toUnitId: tg.unitId,
        hopIndex: idx,
        delayMs: idx * hopDelayStep,
        isFirstHop: true,
        isLastHop: true,
      });
    });
    return {
      topology: 'multi',
      multiLinkMode: mode,
      segments,
      markers: {
        start: startRes.point,
        middles: [],
        ends,
        randomBoxes,
      },
    };
  }

  // chain_nearest: 按最近距离链式传导
  const ordered = orderNodesByNearestChain(startRes.point, targetGeoms, (g) => g.geometricCenter);
  const middleSlot = profile.middle ?? profile.end;
  const nodePoints: Array<{ pt: VfxPoint2D; unitId?: string }> = [];
  const middles: VfxPoint2D[] = [];
  const ends: VfxPoint2D[] = [];

  ordered.forEach((tg, idx) => {
    const isLast = idx === ordered.length - 1;
    const slot = isLast ? profile.end : middleSlot;
    const res = resolveAnchorSlotPoint(slot, tg, tg.unitCoord, jx, jy);
    if (res.randomBox) randomBoxes.push(res.randomBox);
    nodePoints.push({ pt: res.point, unitId: tg.unitId });
    if (isLast) ends.push(res.point);
    else middles.push(res.point);
  });

  const segments: ResolvedVfxSegment[] = [];
  let prevPt = startRes.point;
  let prevUnitId = startPick.geom?.unitId;
  nodePoints.forEach((node, idx) => {
    segments.push({
      from: prevPt,
      to: node.pt,
      fromUnitId: prevUnitId,
      toUnitId: node.unitId,
      hopIndex: idx,
      delayMs: idx * hopDelayStep,
      isFirstHop: idx === 0,
      isLastHop: idx === nodePoints.length - 1,
    });
    prevPt = node.pt;
    prevUnitId = node.unitId;
  });

  return {
    topology: 'multi',
    multiLinkMode: mode,
    segments,
    markers: {
      start: startRes.point,
      middles,
      ends,
      randomBoxes,
    },
  };
}

/** 统一锚点绘制封装：按单点/双点/多点锚点计划直接完成所有段的渲染 */
export function renderPixelVfxAnchored(
  ctx: CanvasRenderingContext2D,
  opts: {
    kind: PixelVfxKind;
    theme?: PixelVfxTheme;
    profile: VfxAnchorProfile;
    anchorContext: VfxAnchorResolveContext;
    progress: number;
    timeMs: number;
    scale?: number;
    radiusPx?: number;
    linkVariant?: PixelLinkVariant;
    danger?: boolean;
    /** 环绕/横扫类特效的前后半圈拆分通道（back 在角色后，front 在角色前） */
    renderPass?: 'full' | 'back' | 'front';
    /** 多段链式特效中各段进度推进系数（默认 1.4，每跳偏移 0.2） */
    chainProgressSlope?: number;
    chainProgressStep?: number;
  }
): ResolvedVfxAnchorPlan {
  const plan = resolveVfxAnchorPlan(opts.profile, opts.anchorContext);
  const slope = opts.chainProgressSlope ?? 1.4;
  const step = opts.chainProgressStep ?? 0.2;
  const isSequentialChain =
    plan.topology === 'multi' && plan.multiLinkMode === 'chain_nearest' && plan.segments.length > 1;

  for (const seg of plan.segments) {
    const segProg = isSequentialChain
      ? Math.max(0, Math.min(1, opts.progress * slope - seg.hopIndex * step))
      : opts.progress;
    if (isSequentialChain && segProg <= 0) continue;
    renderPixelVfx(ctx, {
      kind: opts.kind,
      theme: opts.theme,
      fromX: seg.from.x,
      fromY: seg.from.y,
      toX: seg.to.x,
      toY: seg.to.y,
      progress: segProg,
      timeMs: opts.timeMs,
      scale: opts.scale,
      radiusPx: opts.radiusPx,
      linkVariant: opts.linkVariant,
      danger: opts.danger,
      renderPass: opts.renderPass,
    });
  }
  return plan;
}

/** 供审批页和日志展示的简短锚点摘要文本 */
export function formatVfxAnchorSummary(profile: VfxAnchorProfile): string {
  const slotShort = (s?: VfxAnchorSlotSpec): string => {
    if (!s) return '-';
    const obj =
      s.object === 'self'
        ? '自身'
        : s.object === 'target'
          ? '目标'
          : s.object === 'targets'
            ? '多目标'
            : '地图坐标';
    if (s.object === 'map_coord' || s.placement === 'coord') return '地图坐标';
    if (s.placement === 'unit_coord') return `${obj}坐标`;
    if (s.placement === 'geometric_center') return `${obj}中心`;
    if (s.placement === 'region') {
      const reg =
        s.region === 'head'
          ? '头顶'
          : s.region === 'chest'
            ? '胸口'
            : s.region === 'feet'
              ? '脚部'
              : '武器';
      return `${obj}${reg}`;
    }
    const pct = Math.round((s.rangeFraction ?? 0.4) * 100);
    return `${obj}中心${pct}%范围`;
  };

  if (profile.topology === 'single') {
    return `单点 · ${slotShort(profile.end)}`;
  }
  if (profile.topology === 'dual') {
    return `双点 · ${slotShort(profile.start)} → ${slotShort(profile.end)}`;
  }
  const modeTag = profile.multiLinkMode === 'fan_direct' ? '直连多终点' : '按距链式';
  if (profile.multiLinkMode === 'fan_direct') {
    return `多点(${modeTag}) · ${slotShort(profile.start)} ⇒ ${slotShort(profile.end)}`;
  }
  return `多点(${modeTag}) · ${slotShort(profile.start)} → ${slotShort(profile.middle)} → ${slotShort(profile.end)}`;
}
