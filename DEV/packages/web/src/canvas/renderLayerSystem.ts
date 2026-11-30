/**
 * Unified Render Layer, Preemption Priority, and Normalized Anchor System.
 *
 * 1. Anchors:
 *    - Terrain / upright props: bottom-center (0.5, 1.0)
 *    - Weapons (by weapon archetype):
 *      - Short blade / dagger / sword / axe / mace: vertical, bottom 5% -> (0.5, 0.95)
 *      - Polearm / staff / spear: vertical, bottom 30% -> (0.5, 0.70)
 *      - Horizontal held (grip on left, vertically centered anchorY = 0.5):
 *        - book: (0.25, 0.50)
 *        - gun: (0.22, 0.50)
 *        - cannon: (0.30, 0.50)
 *        - bow: (0.18, 0.50)
 *        - crossbow: (0.22, 0.50)
 *
 * 2. Draw order (painter's order — later draws occlude earlier draws):
 *    a) layerPriority (ascending; higher layer occludes lower layer; ground rings are lowest)
 *    b) cameraDepth (ascending; computed from actualPos, closer to camera occludes farther)
 *    c) preemptionPriority (ascending; at equal depth, higher preemption wins; VFX light > units)
 *    d) spawnOrder (ascending; later-spawned item wins on full tie)
 */

export interface NormalizedAnchor {
  /** Normalized X in [0, 1] from left edge of sprite */
  readonly anchorX: number;
  /** Normalized Y in [0, 1] from top edge of sprite (1.0 = bottom) */
  readonly anchorY: number;
  readonly orientation: 'vertical' | 'horizontal' | 'ground';
}

export const TERRAIN_BOTTOM_CENTER_ANCHOR: NormalizedAnchor = {
  anchorX: 0.5,
  anchorY: 1.0,
  orientation: 'ground',
};

export function resolveTerrainAnchor(): NormalizedAnchor {
  return TERRAIN_BOTTOM_CENTER_ANCHOR;
}

export type WeaponAnchorKind =
  | 'short_blade'
  | 'dagger'
  | 'sword'
  | 'axe'
  | 'mace'
  | 'polearm'
  | 'staff'
  | 'spear'
  | 'book'
  | 'gun'
  | 'cannon'
  | 'bow'
  | 'crossbow';

export const WEAPON_ANCHORS: Record<
  'short_blade' | 'polearm' | 'book' | 'gun' | 'cannon' | 'bow' | 'crossbow',
  NormalizedAnchor
> = {
  /** 匕首 / 刀剑 / 短柄武器：竖向靠下方 5% */
  short_blade: { anchorX: 0.5, anchorY: 0.95, orientation: 'vertical' },
  /** 法杖 / 长矛 / 长柄类：竖向靠下方 30% */
  polearm: { anchorX: 0.5, anchorY: 0.7, orientation: 'vertical' },
  /** 书本：横向，手持书脊偏左 25%，上下居中 */
  book: { anchorX: 0.25, anchorY: 0.5, orientation: 'horizontal' },
  /** 枪支：横向，握把在枪托前方约 22%，上下居中 */
  gun: { anchorX: 0.22, anchorY: 0.5, orientation: 'horizontal' },
  /** 炮：横向，托举炮身中后部约 30%，上下居中 */
  cannon: { anchorX: 0.3, anchorY: 0.5, orientation: 'horizontal' },
  /** 弓：横向，手持端统一画左约 18%，上下居中 */
  bow: { anchorX: 0.18, anchorY: 0.5, orientation: 'horizontal' },
  /** 弩：横向，握把在左后部约 22%，上下居中 */
  crossbow: { anchorX: 0.22, anchorY: 0.5, orientation: 'horizontal' },
};

export function resolveWeaponAnchor(kind: WeaponAnchorKind): NormalizedAnchor {
  switch (kind) {
    case 'short_blade':
    case 'dagger':
    case 'sword':
    case 'axe':
    case 'mace':
      return WEAPON_ANCHORS.short_blade;
    case 'polearm':
    case 'staff':
    case 'spear':
      return WEAPON_ANCHORS.polearm;
    case 'book':
      return WEAPON_ANCHORS.book;
    case 'gun':
      return WEAPON_ANCHORS.gun;
    case 'cannon':
      return WEAPON_ANCHORS.cannon;
    case 'bow':
      return WEAPON_ANCHORS.bow;
    case 'crossbow':
      return WEAPON_ANCHORS.crossbow;
  }
}

/** Resolve default weapon anchor for a WoW class/spec archetype. */
export function resolveWeaponAnchorForClass(classId?: string | null): NormalizedAnchor {
  switch ((classId || '').toUpperCase()) {
    case 'MAGE':
    case 'WARLOCK':
    case 'PRIEST':
    case 'DRUID':
      return WEAPON_ANCHORS.polearm;
    case 'HUNTER':
      return WEAPON_ANCHORS.bow;
    case 'ROGUE':
    case 'WARRIOR':
    case 'PALADIN':
    case 'DK':
    case 'SHAMAN':
    default:
      return WEAPON_ANCHORS.short_blade;
  }
}

/** Compute top-left draw rect so the sprite's normalized anchor lands exactly at (x, y). */
export function computeAnchoredDrawRect(
  x: number,
  y: number,
  width: number,
  height: number,
  anchor: NormalizedAnchor
): { dx: number; dy: number; dw: number; dh: number } {
  return {
    dx: x - width * anchor.anchorX,
    dy: y - height * anchor.anchorY,
    dw: width,
    dh: height,
  };
}

/** Layer priorities — higher occludes lower. */
export const RENDER_LAYER_PRIORITY = {
  GROUND_RING: 10,
  WORLD_ENTITY: 50,
  OVERLAY_UI: 90,
} as const;

export type RenderLayerPriority = (typeof RENDER_LAYER_PRIORITY)[keyof typeof RENDER_LAYER_PRIORITY];

/** Preemption priorities at equal layer + equal camera depth — higher wins (drawn later). */
export const RENDER_PREEMPTION_PRIORITY = {
  GROUND_RING: 5,
  TERRAIN: 10,
  CHARACTER: 20,
  ADD: 22,
  BOSS: 24,
  PROJECTILE: 35,
  VFX_LIGHT: 45,
} as const;

export type RenderPreemptionPriority =
  (typeof RENDER_PREEMPTION_PRIORITY)[keyof typeof RENDER_PREEMPTION_PRIORITY];

export interface RenderDrawableItem {
  layerPriority: number;
  /** 实际世界坐标（用于计算摄像距离，可与绘制锚点不同） */
  actualPos: { x: number; y: number };
  /** 绘制锚点坐标（可选；缺省等同 actualPos） */
  drawPos?: { x: number; y: number };
  cameraDepth: number;
  preemptionPriority: number;
  spawnOrder: number;
  paint: () => void;
}

const DEPTH_TIE_EPSILON = 1e-4;

/**
 * Painter's-order comparator:
 * 1. layerPriority (higher occludes lower)
 * 2. cameraDepth from actualPos (closer to camera occludes farther)
 * 3. preemptionPriority (higher wins at same camera depth; VFX light > character)
 * 4. spawnOrder (later-spawned wins on complete tie)
 */
export function compareRenderDrawables(
  a: Pick<RenderDrawableItem, 'layerPriority' | 'cameraDepth' | 'preemptionPriority' | 'spawnOrder'>,
  b: Pick<RenderDrawableItem, 'layerPriority' | 'cameraDepth' | 'preemptionPriority' | 'spawnOrder'>
): number {
  if (a.layerPriority !== b.layerPriority) {
    return a.layerPriority - b.layerPriority;
  }
  const depthDiff = a.cameraDepth - b.cameraDepth;
  if (Math.abs(depthDiff) > DEPTH_TIE_EPSILON) {
    return depthDiff;
  }
  if (a.preemptionPriority !== b.preemptionPriority) {
    return a.preemptionPriority - b.preemptionPriority;
  }
  return a.spawnOrder - b.spawnOrder;
}

/** Reusable per-frame render queue supporting separated actualPos & drawPos. */
export class RenderLayerQueue {
  private readonly items: RenderDrawableItem[] = [];
  private nextSpawnOrder = 1;

  constructor(private readonly depthAt: (wx: number, wy: number) => number) {}

  add(opts: {
    layerPriority?: number;
    actualPos: { x: number; y: number };
    drawPos?: { x: number; y: number };
    cameraDepth?: number;
    preemptionPriority: number;
    spawnOrder?: number;
    paint: () => void;
  }): void {
    const cameraDepth =
      typeof opts.cameraDepth === 'number'
        ? opts.cameraDepth
        : this.depthAt(opts.actualPos.x, opts.actualPos.y);
    this.items.push({
      layerPriority: opts.layerPriority ?? RENDER_LAYER_PRIORITY.WORLD_ENTITY,
      actualPos: opts.actualPos,
      drawPos: opts.drawPos,
      cameraDepth,
      preemptionPriority: opts.preemptionPriority,
      spawnOrder: opts.spawnOrder ?? this.nextSpawnOrder++,
      paint: opts.paint,
    });
  }

  getSorted(): RenderDrawableItem[] {
    return [...this.items].sort(compareRenderDrawables);
  }

  flush(): void {
    this.items.sort(compareRenderDrawables);
    for (const item of this.items) {
      item.paint();
    }
  }
}
