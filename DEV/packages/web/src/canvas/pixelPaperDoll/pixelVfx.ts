import { applyPixelOutline, makePixBuf } from './pixelCore';
import type { WowClassId } from './classModels';

export type PixelVfxKind =
  | 'heal_single'
  | 'heal_aoe'
  | 'general_ring'
  | 'melee_sword_single'
  | 'melee_sword_aoe'
  | 'melee_spear_single'
  | 'melee_spear_aoe'
  | 'ranged_single'
  | 'ranged_aoe'
  | 'boss_cone'
  | 'boss_ground'
  | 'cc_imprison'
  | 'link_tether'
  | 'chain_bounce'
  | 'ward_shield'
  | 'sm_resurrection_pillar'
  | 'boss_beam_resurrect'
  | 'void_mists_veil'
  | 'sh_death_pact_beam'
  | 'full_screen_mist'
  | 'ds_twilight_suppression'
  | 'ds_cataclysm_suppression'
  | 'charge_afterimage'
  | 'meteor_elementium_warning';

export type PixelVfxTheme = 'nature' | 'holy' | 'frost' | 'fire' | 'shadow' | 'physical' | 'defense';
export type MeleeWeaponVfxStyle = 'sword' | 'spear';

/** 近战特效按职业绑定：剑系（砍击+旋风）vs 枪/长柄系（突刺+横扫） */
export const MELEE_VFX_CLASS_BINDING: Record<WowClassId, MeleeWeaponVfxStyle> = {
  WARRIOR: 'sword', // 巨斧/大剑：重砍 + 旋风斩
  PALADIN: 'sword', // 圣锤/圣剑：十字军砍击 + 神圣风暴旋风
  DK: 'sword',      // 符文大剑：灵界砍击 + 冰霜旋风
  ROGUE: 'sword',   // 双持匕首：交叉斩击 + 刀扇旋风
  SHAMAN: 'spear',  // 增强萨长柄/战矛风怒：突刺 + 雷霆横扫
  DRUID: 'spear',   // 野德/长柄法杖：裂伤突刺 + 痛击横扫
  HUNTER: 'spear',  // 猎人近战长矛：猛禽突刺 + 削凿横扫
  PRIEST: 'spear',
  MAGE: 'spear',
  WARLOCK: 'spear',
};

export interface PixelVfxMeta {
  id: PixelVfxKind;
  name: string;
  category: '治疗' | '近战·剑系' | '近战·枪系' | '远程' | '副本机制';
  defaultTheme: PixelVfxTheme;
  examples: string;
  desc: string;
}

export const PIXEL_VFX_CATALOG: PixelVfxMeta[] = [
  {
    id: 'heal_single',
    name: '单体治疗',
    category: '治疗',
    defaultTheme: 'nature',
    examples: '愈合 · 回春术 · 圣光闪现 · 治疗波',
    desc: '脚下像素符文亮起，伴随上升的像素十字/灵叶微粒与柔和暖光柱。',
  },
  {
    id: 'heal_aoe',
    name: '群体治疗 AOE',
    category: '治疗',
    defaultTheme: 'nature',
    examples: '宁静 · 治疗之雨 · 百花齐放 · 圣光屏障',
    desc: '飘落/升腾像素微粒动线，不含地面光圈。',
  },
  {
    id: 'general_ring',
    name: '一般光圈',
    category: '治疗',
    defaultTheme: 'nature',
    examples: '自然绿 · 神圣金 · 冰霜蓝 · 火焰红 · 暗影紫 · 物理灰棕 · 雪白防御',
    desc: '全色系无线框实体填充光圈，50% 不透明度，边缘从 90% 半径开始羽化。',
  },
  {
    id: 'melee_sword_single',
    name: '剑·砍击（单体）',
    category: '近战·剑系',
    defaultTheme: 'physical',
    examples: '战士 · 圣骑士 · 死亡骑士 · 盗贼',
    desc: '利落斜劈月牙剑气（亮白锋刃 + 渐变拖影）配斩痕爆裂火花，干净有力。',
  },
  {
    id: 'melee_sword_aoe',
    name: '剑·旋风（AOE）',
    category: '近战·剑系',
    defaultTheme: 'physical',
    examples: '旋风斩 · 神圣风暴 · 刀扇 · 冰霜旋风',
    desc: '360° 双刃高速像素旋风气旋 + 地面震荡环与飞溅火花。',
  },
  {
    id: 'melee_spear_single',
    name: '枪·突刺（单体）',
    category: '近战·枪系',
    defaultTheme: 'frost',
    examples: '长柄近战 · 增强萨 · 猎人猛禽 · 野德',
    desc: '高速直线穿刺枪芒（锐利枪尖 + 破空音爆双环 + 尾流风线），直透目标。',
  },
  {
    id: 'melee_spear_aoe',
    name: '枪·横扫（AOE）',
    category: '近战·枪系',
    defaultTheme: 'frost',
    examples: '长柄横扫 · 痛击 · 顺劈横扫',
    desc: '大半径 190° 宽幅长枪横扫气浪，锋刃前端高亮扫过前方扇区并扬起尘烟。',
  },
  {
    id: 'ranged_single',
    name: '远程单体弹道',
    category: '远程',
    defaultTheme: 'frost',
    examples: '寒冰箭 · 星火术 · 暗影箭 · 稳固射击',
    desc: '带 1px 描边的像素法球/箭矢拖尾飞行，命中目标触发像素星爆飞溅。',
  },
  {
    id: 'ranged_aoe',
    name: '远程群体 AOE',
    category: '远程',
    defaultTheme: 'frost',
    examples: '暴风雪 · 烈焰风暴 · 枯萎凋零 · 火焰之雨',
    desc: '地面像素法阵光圈 + 持续坠落的像素冰锥/陨火/暗影符文与落点飞溅。',
  },
  {
    id: 'boss_cone',
    name: 'Boss 锥形预警',
    category: '副本机制',
    defaultTheme: 'fire',
    examples: '背信之盾 · 双枪弹幕 · 死神收割 · 冲击波',
    desc: '像素锯齿边界扇形预警区 + 随读条从中心向外推进的像素填充波。',
  },
  {
    id: 'boss_ground',
    name: 'Boss 危险地面区域',
    category: '副本机制',
    defaultTheme: 'shadow',
    examples: '暗绿亵渎 · 毒液池 · 甲板燃烧 · 黑水',
    desc: '像素网格化毒液/熔岩/腐化地面，带冒泡像素气泡与高危红边警示。',
  },
  {
    id: 'cc_imprison',
    name: '禁锢 / 昏迷锁阵',
    category: '副本机制',
    defaultTheme: 'shadow',
    examples: '窒息术 · 冰霜之墓 · 锁足禁锢 · 昏迷',
    desc: '多道像素锁链自上而下缠绕包围目标全身与锁扣节点，直观表现无法移动或昏迷状态。',
  },
  {
    id: 'link_tether',
    name: '点名 / 连线锁链',
    category: '副本机制',
    defaultTheme: 'nature',
    examples: '毒性链接 · 共鸣水晶连线 · 胸弹点名 · 斩首锁定',
    desc: '施法者/源点与目标之间连接流动像素连线，清晰标示点名、牵引或扯断关系。',
  },
  {
    id: 'chain_bounce',
    name: '链式弹跳电弧 / 治愈链',
    category: '远程',
    defaultTheme: 'frost',
    examples: '闪电链 · 治疗链 · 闪电风暴传导链',
    desc: '在多跳节点之间折线跳跃的像素电弧/治愈光链，带节点脉冲光环与折线火花。',
  },
  {
    id: 'ward_shield',
    name: '护盾 / 吸收 / 减伤光环',
    category: '治疗',
    defaultTheme: 'holy',
    examples: '真言术：盾 · 圣盾术 · 寒冰屏障 · 白骨之盾 · 大地之盾',
    desc: '目标周身半透像素护罩与旋转符文光环，随脉冲呼吸闪烁并附带吸收光点。',
  },
  {
    id: 'sm_resurrection_pillar',
    name: '圣光复活光柱（血色修道院·怀特迈恩）',
    category: '副本机制',
    defaultTheme: 'holy',
    examples: '怀特迈恩 · 大教堂复活 · 圣光法阵升腾',
    desc: '地面六芒圣光法阵与垂直贯通的金色圣光复活光柱，随高度渐淡并伴有向上升腾的圣光微粒。',
  },
  {
    id: 'boss_beam_resurrect',
    name: '契约 / 接引垂直光束',
    category: '副本机制',
    defaultTheme: 'shadow',
    examples: '死亡契约吞噬光束 · 灵魂接引 · 法阵能量柱',
    desc: '地面脉冲法阵与贯通光束波动，伴随沿光束上升的符文星点，适配暗影/神圣/自然多色系。',
  },
  {
    id: 'void_mists_veil',
    name: '全屏迷雾 / 暮光压制',
    category: '副本机制',
    defaultTheme: 'shadow',
    examples: '迷雾降临 · 黑血全屏紫雾 · 暮光时刻 · 大灾变蓄力',
    desc: '翻涌的像素迷雾团块、边缘暗影压制光晕与脉冲光点，烘托团本/副本全屏压制氛围。',
  },
  {
    id: 'sh_death_pact_beam',
    name: '死亡契约光束（斯坦索姆·瑞文戴尔）',
    category: '副本机制',
    defaultTheme: 'shadow',
    examples: '瑞文戴尔男爵 · 吞噬骷髅 · 魂能灌注',
    desc: '从骷髅祭品向瑞文戴尔男爵牵引灌注的幽暗紫青契约光束，伴随流动魂丝脉冲与吞噬光环。',
  },
  {
    id: 'full_screen_mist',
    name: '全屏迷雾（死亡矿井·撕心船长 / 祖尔格拉布·哈卡之影）',
    category: '副本机制',
    defaultTheme: 'shadow',
    examples: '迷雾降临 · 撕心船长 · 哈卡之影灵界紫雾',
    desc: '低伏翻涌的像素迷雾团块、四周暗雾压制与飘浮灵火微粒，还原迷雾降临与灵界压迫感。',
  },
  {
    id: 'ds_twilight_suppression',
    name: '暮光压制（巨龙之魂·奥卓克希昂）',
    category: '副本机制',
    defaultTheme: 'shadow',
    examples: '暮光时刻 · 暮光领域 · 凋零之光 · 紫雷压制',
    desc: '暗紫暮光领域结界压制、天幕闪烁紫雷与翻涌暮光能量波，表现暮光时刻的空间压迫。',
  },
  {
    id: 'ds_cataclysm_suppression',
    name: '大灾变压制（巨龙之魂·死亡之翼）',
    category: '副本机制',
    defaultTheme: 'fire',
    examples: '大灾变全屏蓄力 · 熔岩冲击环 · 炽焰压制',
    desc: '扩张熔岩震荡波环、向心汇聚炽热火核与飞散余烬火星，还原大灾变全屏蓄力压制。',
  },
  {
    id: 'charge_afterimage',
    name: '冲锋残影（死亡矿井·撕心船长 / 突进冲锋）',
    category: '副本机制',
    defaultTheme: 'physical',
    examples: '撕喉冲锋 · 突进残影 · 破空风线 · 撞击波',
    desc: '沿突进路径留下的多帧递减残影轮廓、破空风线与终点落点冲击环，强化冲锋速度感。',
  },
  {
    id: 'meteor_elementium_warning',
    name: '陨石 / 源质箭落点预警（巨龙之魂·黑角 / 疯狂）',
    category: '副本机制',
    defaultTheme: 'fire',
    examples: '源质箭陨石坠落 · 落点收缩预警圈 · 砸地冲击波',
    desc: '地面落点预警圈收缩读条、高空拖尾源质陨石俯冲坠落与触地爆裂火环。',
  },
];

interface ThemeColors {
  core: string;
  mid: string;
  dark: string;
  outline: string;
  glowRgba: string;
}

const THEME_PALETTES: Record<PixelVfxTheme, ThemeColors> = {
  nature: {
    core: '#ecfccb',
    mid: '#4ade80',
    dark: '#15803d',
    outline: '#052e16',
    glowRgba: 'rgba(74, 222, 128, 0.22)',
  },
  holy: {
    core: '#fefce8',
    mid: '#facc15',
    dark: '#ca8a04',
    outline: '#422006',
    glowRgba: 'rgba(250, 204, 21, 0.24)',
  },
  frost: {
    core: '#f0f9ff',
    mid: '#38bdf8',
    dark: '#0369a1',
    outline: '#082f49',
    glowRgba: 'rgba(56, 189, 248, 0.24)',
  },
  fire: {
    core: '#fed7aa',
    mid: '#ef4444',
    dark: '#b91c1c',
    outline: '#450a0a',
    glowRgba: 'rgba(239, 68, 68, 0.28)',
  },
  shadow: {
    core: '#f3e8ff',
    mid: '#a855f7',
    dark: '#6b21a8',
    outline: '#1e0836',
    glowRgba: 'rgba(168, 85, 247, 0.26)',
  },
  physical: {
    core: '#f5efe6',
    mid: '#a89078',
    dark: '#6b5344',
    outline: '#231812',
    glowRgba: 'rgba(168, 144, 120, 0.24)',
  },
  defense: {
    core: '#ffffff',
    mid: '#e2e8f0',
    dark: '#94a3b8',
    outline: '#1e293b',
    glowRgba: 'rgba(248, 250, 252, 0.30)',
  },
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function blitPixelCanvas(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  cx: number,
  cy: number,
  scale: number,
  alpha = 1,
  anchor: 'center' | 'bottom-center' = 'center',
  anchorLocalY?: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = false;
  const dw = Math.round(src.width * scale);
  const dh = Math.round(src.height * scale);
  const ay =
    typeof anchorLocalY === 'number'
      ? Math.round(anchorLocalY * scale)
      : anchor === 'bottom-center'
        ? dh
        : Math.round(dh / 2);
  ctx.drawImage(src, 0, 0, src.width, src.height, Math.round(cx - dw / 2), Math.round(cy - ay), dw, dh);
  ctx.restore();
}

/**
 * Draw a directional pixel sprite rotated around a source anchor onto a target canvas position.
 * Ensures melee slashes, spear thrusts, cone telegraphs, and charge trails face the actual vector.
 */
function blitRotatedPixelCanvas(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  worldX: number,
  worldY: number,
  angleRad: number,
  scale: number,
  alpha = 1,
  srcAnchorX = src.width / 2,
  srcAnchorY = src.height / 2
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(worldX), Math.round(worldY));
  if (Math.abs(angleRad) > 0.001) {
    ctx.rotate(angleRad);
  }
  ctx.scale(scale, scale);
  ctx.drawImage(src, -srcAnchorX, -srcAnchorY);
  ctx.restore();
}

function drawPixelEllipseRing(
  b: ReturnType<typeof makePixBuf>,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  dashed = false,
  phase = 0
) {
  const steps = Math.max(24, Math.round((rx + ry) * 3.5));
  for (let i = 0; i < steps; i++) {
    if (dashed && Math.floor((i + phase) / 3) % 2 === 1) continue;
    const a = (i / steps) * Math.PI * 2;
    b.px(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, color);
  }
}

export type PixelLinkVariant =
  | 'toxic_link'
  | 'resonating_crystal'
  | 'conductive_crystal'
  | 'chain_heal'
  | 'chain_lightning'
  | 'default';

export interface PixelVfxDrawParams {
  kind: PixelVfxKind;
  theme?: PixelVfxTheme;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** 0..1 动画进度（可循环） */
  progress: number;
  timeMs: number;
  scale?: number;
  /** Real world effect radius in px (used by general_ring for large-radius early feathering) */
  radiusPx?: number;
  /** 连线/弹跳细分视觉变体（毒液波、水晶虚线、闪电折线、治疗水波链） */
  linkVariant?: PixelLinkVariant;
  /** 是否处于机制危险状态（驱动警示配色与脉冲） */
  danger?: boolean;
  /**
   * 环绕/横扫类特效的 2.5D 前后分层渲染通道：
   * - 'full'（默认）：整圈绘制
   * - 'back'：仅绘制锚点后半圈（位于角色背后，被角色像素自然遮挡）
   * - 'front'：仅绘制锚点前半圈（位于角色前方，遮挡角色下半身）
   */
  renderPass?: 'full' | 'back' | 'front';
}

/** 判定特效是否需要按锚点前后半圈拆分（后半圈在角色后被遮挡，前半圈在角色前） */
export function isWrapAroundSplitVfxKind(kind: PixelVfxKind): boolean {
  return kind === 'melee_sword_aoe' || kind === 'melee_spear_aoe';
}

function withDepthSplitClip(
  ctx: CanvasRenderingContext2D,
  renderPass: 'full' | 'back' | 'front' | undefined,
  splitY: number,
  draw: () => void
): void {
  if (!renderPass || renderPass === 'full') {
    draw();
    return;
  }
  ctx.save();
  ctx.beginPath();
  if (renderPass === 'back') {
    ctx.rect(-1e5, -1e5, 2e5, splitY + 1e5);
  } else {
    ctx.rect(-1e5, splitY, 2e5, 2e5);
  }
  ctx.clip();
  draw();
  ctx.restore();
}

/**
 * Compute feathering start fraction & base opacity multiplier for general_ring.
 * Small/medium ground rings stay crisp (featherStart=0.90), while huge rings such as
 * 40yd Healing Tide Totem (320px) feather much earlier so their outer ring is highly transparent.
 */
export function resolveGeneralRingFeatherSpec(radiusPx?: number): {
  featherStart: number;
  alphaMultiplier: number;
} {
  if (typeof radiusPx !== 'number' || !Number.isFinite(radiusPx) || radiusPx <= 90) {
    return { featherStart: 0.9, alphaMultiplier: 1.0 };
  }
  const t = Math.min(1, (radiusPx - 90) / (320 - 90));
  return {
    featherStart: Math.round((0.9 - t * 0.65) * 100) / 100,
    alphaMultiplier: Math.round((1 - t * 0.44) * 100) / 100,
  };
}

const generalRingCanvasCache = new Map<string, HTMLCanvasElement>();
const generalRingCacheStats = { hits: 0, misses: 0 };
const pixelVfxFrameCache = new Map<string, HTMLCanvasElement>();
const PIXEL_VFX_FRAME_CACHE_CAP = 512;
const PIXEL_VFX_META_BY_KIND = new Map<PixelVfxKind, PixelVfxMeta>(
  PIXEL_VFX_CATALOG.map((m) => [m.id, m])
);

function getOrBuildPixelVfxFrame(
  key: string,
  w: number,
  h: number,
  drawIntoBuffer: (b: ReturnType<typeof makePixBuf>) => void,
  outlineColor?: string
): HTMLCanvasElement {
  const cached = pixelVfxFrameCache.get(key);
  if (cached) {
    pixelVfxFrameCache.delete(key);
    pixelVfxFrameCache.set(key, cached);
    return cached;
  }
  const buf = makePixBuf(w, h);
  drawIntoBuffer(buf);
  const result = outlineColor ? applyPixelOutline(buf.canvas, outlineColor) : buf.canvas;
  if (pixelVfxFrameCache.size >= PIXEL_VFX_FRAME_CACHE_CAP) {
    const oldest = pixelVfxFrameCache.keys().next().value;
    if (oldest !== undefined) pixelVfxFrameCache.delete(oldest);
  }
  pixelVfxFrameCache.set(key, result);
  return result;
}

export function getGeneralRingCacheStats() {
  return {
    size: generalRingCanvasCache.size,
    maxEntries: 128,
    hits: generalRingCacheStats.hits,
    misses: generalRingCacheStats.misses,
  };
}

/** 渲染同风格细颗粒像素战斗特效 */
export function renderPixelVfx(ctx: CanvasRenderingContext2D, p: PixelVfxDrawParams) {
  const meta = PIXEL_VFX_META_BY_KIND.get(p.kind)!;
  const themeId = p.theme ?? meta.defaultTheme;
  const pal = THEME_PALETTES[themeId];
  const scale = p.scale ?? 2.0;
  const t = ((p.progress % 1) + 1) % 1;
  const vecDx = p.toX - p.fromX;
  const vecDy = p.toY - p.fromY;
  const vecDist = Math.hypot(vecDx, vecDy);
  const dirAngle = vecDist > 1 ? Math.atan2(vecDy, vecDx) : 0;

  switch (p.kind) {
    case 'heal_single': {
      // 单体治疗向上特效（无底部光圈）：合并为单张缓存帧，每帧仅 1 次 drawImage
      const W = 56;
      const H = 68;
      const midX = 28;
      const baseY = 52;
      const maxSpan = 40;
      const tBucket = Math.round(t * 10) % 10;
      const normT = tBucket / 10;

      const frame = getOrBuildPixelVfxFrame(`hs|${themeId}|t${tBucket}`, W, H, (sBuf) => {
        const upperAlpha = (upFrac: number): number => {
          if (upFrac <= 0.5) return 1;
          const fadeT = (upFrac - 0.5) / 0.5;
          return Math.max(0.05, 1 - fadeT * 0.95);
        };
        const colH = Math.round(28 + Math.sin(normT * Math.PI) * 14);
        for (let i = -1; i <= 1; i++) {
          const bx = midX + i * 5;
          const offset = Math.round(((normT * 24 + (i + 2) * 7) % 24));
          const topY = baseY - colH + offset * 0.4;
          const segLen = 12;
          for (let dy = 0; dy < segLen; dy++) {
            const py = topY + dy;
            const upFrac = Math.max(0, Math.min(1, (baseY - py) / maxSpan));
            const alpha = upperAlpha(upFrac);
            const col = hexToRgba(dy === 0 ? pal.core : pal.mid, alpha);
            sBuf.px(bx, py, col);
            sBuf.px(bx + 1, py, col);
          }
        }
        for (let i = 0; i < 4; i++) {
          const pt = (normT + i * 0.25) % 1;
          const angle = i * 1.7 + pt * 2.2;
          const px = Math.round(midX + Math.cos(angle) * 11);
          const py = Math.round(baseY - pt * maxSpan);
          const upFrac = Math.max(0, Math.min(1, (baseY - py) / maxSpan));
          const alpha = upperAlpha(upFrac);
          const midC = hexToRgba(pal.mid, alpha);
          const coreC = hexToRgba(pal.core, alpha);
          sBuf.hline(px - 2, px + 2, py, midC);
          sBuf.rect(px, py - 2, 1, 5, midC);
          sBuf.px(px, py, coreC);
        }
      });
      blitPixelCanvas(ctx, frame, p.toX, p.toY, scale, 1, 'center', baseY);
      break;
    }

    case 'heal_aoe': {
      // 群体治疗 AOE：合并为单张缓存帧，每帧仅 1 次 drawImage
      const W = 96;
      const H = 68;
      const midX = W / 2;
      const baseY = H / 2;
      const maxSpan = 34;
      const tBucket = Math.round(t * 8) % 8;
      const normT = tBucket / 8;

      const frame = getOrBuildPixelVfxFrame(`haoe|${themeId}|t${tBucket}`, W, H, (pBuf) => {
        const upperAlpha = (upFrac: number): number => {
          if (upFrac <= 0.5) return 1;
          const fadeT = (upFrac - 0.5) / 0.5;
          return Math.max(0.05, 1 - fadeT * 0.95);
        };
        for (let i = 0; i < 8; i++) {
          const pt = (normT + i * 0.125) % 1;
          const seedX = ((i * 23 + 11) % 64) - 32;
          const sway = Math.round(Math.sin(pt * Math.PI * 2 + i) * 3);
          const rx = midX + seedX + sway;
          const ry = Math.round(baseY - pt * maxSpan);
          const upFrac = Math.max(0, Math.min(1, (baseY - ry) / maxSpan));
          const alpha = upperAlpha(upFrac);
          pBuf.rect(rx, ry, 2, 3, hexToRgba(i % 2 === 0 ? pal.mid : pal.core, alpha));
          pBuf.px(rx, ry + 3, hexToRgba(pal.dark, alpha));
          if (pt > 0.84) {
            const c = hexToRgba(pal.core, alpha);
            pBuf.px(rx - 2, ry - 2, c);
            pBuf.px(rx + 3, ry - 2, c);
          }
        }
      });
      blitPixelCanvas(ctx, frame, p.toX, p.toY, scale, 1, 'center', baseY);
      break;
    }

    case 'general_ring': {
      // 一般光圈：正圆（半径严格 = 36px，不预压扁，由画布按 2.5D groundPitch 统一投影），
      // 小半径保持 0.90 锐利羽化；大半径（如 40 码治疗之潮图腾 320px）提前羽化并衰减外圈透明度，
      // 产生柔和且外圈高透明度的边缘圈，同时保持视觉边界与真实效果半径 1:1 对齐
      const W = 80;
      const H = 80;
      const midX = W / 2;
      const baseY = H / 2;
      const pulseBucket = Math.round(t * 16) % 16;
      const normT = pulseBucket / 16;
      const { featherStart, alphaMultiplier } = resolveGeneralRingFeatherSpec(p.radiusPx);
      const breatheAlpha = (0.5 + Math.sin(normT * Math.PI * 2) * 0.04) * alphaMultiplier;
      const fillColor = p.theme === 'fire' ? '#ef4444' : pal.mid;
      const r = 36;
      const featherBucket = Math.round(featherStart * 20);

      const ringCacheKey = `circle|${fillColor}|f${featherBucket}`;
      let off = generalRingCanvasCache.get(ringCacheKey);
      if (!off) {
        off = document.createElement('canvas');
        off.width = W;
        off.height = H;
        const octx = off.getContext('2d');
        if (octx) {
          octx.save();
          octx.translate(midX, baseY);
          const grad = octx.createRadialGradient(0, 0, 0, 0, 0, r);
          if (featherStart >= 0.85) {
            grad.addColorStop(0, fillColor);
            grad.addColorStop(featherStart, fillColor);
            grad.addColorStop(1, hexToRgba(fillColor, 0));
          } else {
            const span = Math.max(0.05, 1 - featherStart);
            grad.addColorStop(0, fillColor);
            grad.addColorStop(featherStart, hexToRgba(fillColor, 0.9));
            grad.addColorStop(Math.min(0.96, featherStart + span * 0.35), hexToRgba(fillColor, 0.32));
            grad.addColorStop(Math.min(0.99, featherStart + span * 0.72), hexToRgba(fillColor, 0.08));
            grad.addColorStop(1, hexToRgba(fillColor, 0));
          }
          octx.fillStyle = grad;
          octx.beginPath();
          octx.arc(0, 0, r, 0, Math.PI * 2);
          octx.fill();
          octx.restore();
        }
        if (generalRingCanvasCache.size >= 128) {
          const oldestKey = generalRingCanvasCache.keys().next().value;
          if (oldestKey !== undefined) generalRingCanvasCache.delete(oldestKey);
        }
        generalRingCanvasCache.set(ringCacheKey, off);
        generalRingCacheStats.misses++;
      } else {
        generalRingCacheStats.hits++;
      }

      if (off && off.getContext('2d')) {
        ctx.save();
        ctx.globalAlpha = breatheAlpha;
        ctx.imageSmoothingEnabled = true;
        const dw = Math.round(W * scale);
        const dh = Math.round(H * scale);
        ctx.drawImage(off, 0, 0, W, H, Math.round(p.toX - dw / 2), Math.round(p.toY - dh / 2), dw, dh);
        ctx.restore();
      } else {
        const b = makePixBuf(W, H);
        b.ellipse(midX, baseY, r * featherStart, r * featherStart, hexToRgba(fillColor, breatheAlpha));
        b.ellipse(midX, baseY, r, r, hexToRgba(fillColor, breatheAlpha * (featherStart < 0.85 ? 0.14 : 0.35)));
        blitPixelCanvas(ctx, b.canvas, p.toX, p.toY, scale, 1);
      }
      break;
    }

    case 'melee_sword_single': {
      // 剑·砍击（单体）：分桶缓存，消除每帧 getImageData
      const W = 72;
      const H = 68;
      const arcCx = 36;
      const arcCy = 34;
      const sizeMult = 0.8;
      const widthMult = 1.3;
      const travelMult = 0.45; // 0.3 * 1.5 (+50% 轨迹)

      const fastT = (t * 2) % 1;
      const stepIdx = Math.floor(fastT * 9);
      const stepT = stepIdx / 9;
      const activeEnd = 0.68;
      if (fastT > activeEnd) break;

      const u = Math.min(1, stepT / activeEnd);
      const fade = u > 0.72 ? Math.max(0, 1 - (u - 0.72) / 0.28) : 1;

      const out = getOrBuildPixelVfxFrame(
        `msw1|${themeId}|s${stepIdx}`,
        W,
        H,
        (b) => {
          const startA = -Math.PI * 0.72;
          const sweepSpan = Math.PI * 1.18 * travelMult;
          const headA = startA + Math.min(1, u * 1.42) * sweepSpan;
          const tailA = Math.max(startA, headA - sweepSpan * (0.58 * (1 - u * 0.45)));
          const rx = 25 * sizeMult;
          const ry = 21 * sizeMult;

          if (headA > tailA + 0.02) {
            const samples = 44;
            for (let i = 0; i <= samples; i++) {
              const f = i / samples;
              const a = tailA + (headA - tailA) * f;
              const bladeW = (Math.sin(f * Math.PI) * 3.2 + (f > 0.7 ? 0.6 : 0)) * sizeMult * widthMult;
              const layers = Math.max(1, Math.ceil(bladeW));
              for (let k = 0; k <= layers; k++) {
                const lf = k / layers;
                const rScale = 1 - (lf * bladeW) / Math.max(1, rx);
                const px = arcCx + Math.cos(a) * rx * rScale;
                const py = arcCy + Math.sin(a) * ry * rScale;
                const col = lf < 0.35 && f > 0.25 ? pal.core : lf < 0.72 ? pal.mid : pal.dark;
                b.px(px, py, col);
              }
            }
            const tipX = Math.round(arcCx + Math.cos(headA) * rx);
            const tipY = Math.round(arcCy + Math.sin(headA) * ry);
            b.rect(tipX - 1, tipY - 1, 2, 2, pal.core);
          }

          if (u >= 0.22 && u <= 0.78) {
            const gt = (u - 0.22) / 0.56;
            const hitAngle = startA + sweepSpan * 0.5;
            const hitX = Math.round(arcCx + Math.cos(hitAngle) * (rx * 0.92));
            const hitY = Math.round(arcCy + Math.sin(hitAngle) * (ry * 0.92));
            const pulse = Math.sin(gt * Math.PI);
            const armH = Math.max(2, Math.round((2 + pulse * 3) * sizeMult));
            const armV = Math.max(1, Math.round((1 + pulse * 2.5) * sizeMult));
            b.hline(hitX - armH, hitX + armH, hitY, pal.mid);
            b.hline(hitX - Math.max(1, armH - 2), hitX + Math.max(1, armH - 2), hitY, pal.core);
            b.line(hitX, hitY - armV, hitX, hitY + armV, pal.mid, 1);
            b.rect(hitX - 1, hitY - 1, 2, 2, pal.core);

            const sparks: Array<[number, number]> = [
              [-0.9, 0.8],
              [-0.4, 1.05],
              [0.75, -0.65],
            ];
            sparks.forEach(([dx, dy], idx) => {
              const dist = (3 + gt * (9 + (idx % 2) * 3)) * sizeMult;
              b.px(Math.round(hitX + dx * dist), Math.round(hitY + dy * dist), idx === 0 ? pal.core : pal.mid);
            });
          }
        },
        pal.outline
      );
      blitRotatedPixelCanvas(ctx, out, p.toX, p.toY, dirAngle, scale * sizeMult, fade, arcCx + 16, arcCy);
      break;
    }

    case 'melee_sword_aoe': {
      // 剑·旋风：分桶缓存
      const W = 94;
      const H = 64;
      const tBucket = Math.round(t * 10) % 10;
      const normT = tBucket / 10;
      const out = getOrBuildPixelVfxFrame(
        `mswa|${themeId}|t${tBucket}`,
        W,
        H,
        (b) => {
          const midX = 47;
          const midY = 34;
          const shockR = 14 + normT * 26;
          drawPixelEllipseRing(b, midX, midY + 9, shockR, shockR * 0.42, pal.dark, true, Math.floor(normT * 20));
          const spin = normT * Math.PI * 4.5;
          for (const arm of [0, Math.PI]) {
            for (let i = 0; i < 24; i++) {
              const f = i / 23;
              const a = spin + arm + f * 2.0;
              const thick = Math.sin(f * Math.PI) * 5.5 + 1;
              for (let k = 0; k < thick; k++) {
                const rx = 25 + f * 10 - k;
                const ry = 11 + f * 4.5 - k * 0.45;
                const x = Math.round(midX + Math.cos(a) * rx);
                const y = Math.round(midY + Math.sin(a) * ry);
                const col = k < 1.5 && f > 0.45 ? pal.core : k < 3.5 ? pal.mid : pal.dark;
                b.px(x, y, col);
              }
            }
          }
          for (let i = 0; i < 6; i++) {
            const a = spin * 0.5 + i * 1.05;
            const rx = 18 + ((normT * 28 + i * 5) % 24);
            b.rect(Math.round(midX + Math.cos(a) * rx), Math.round(midY + Math.sin(a) * rx * 0.45), 2, 2, pal.mid);
          }
        },
        pal.outline
      );
      const splitY = p.toY - 2 + (34 - H / 2) * scale;
      withDepthSplitClip(ctx, p.renderPass, splitY, () => {
        blitPixelCanvas(ctx, out, p.toX, p.toY - 2, scale, 0.96);
      });
      break;
    }

    case 'melee_spear_single': {
      // 枪·突刺：分桶缓存
      const W = 88;
      const H = 48;
      const midY = 24;
      const fastT = Math.min(1, t * 2.5);
      const tBucket = Math.min(8, Math.round(fastT * 8));
      const bFastT = tBucket / 8;
      const fade = fastT > 0.62 ? Math.max(0, 1 - (fastT - 0.62) / 0.38) : 1;
      const out = getOrBuildPixelVfxFrame(
        `msp1|${themeId}|t${tBucket}`,
        W,
        H,
        (b) => {
          const thrustT = Math.min(1, bFastT / 0.42);
          const tipX = Math.round(24 + thrustT * 54);
          const tailX = Math.max(8, tipX - 42);
          for (let x = tailX; x <= tipX; x++) {
            const f = (x - tailX) / Math.max(1, tipX - tailX);
            let halfH = 1;
            if (f < 0.72) halfH = 1 + f * 3.2;
            else halfH = (1 - (f - 0.72) / 0.28) * 5.2;
            const ih = Math.max(0, Math.round(halfH));
            for (let dy = -ih; dy <= ih; dy++) {
              const coreZone = Math.abs(dy) <= Math.max(0, ih - 2) && f > 0.28;
              const col = coreZone ? pal.core : Math.abs(dy) <= Math.max(1, ih - 1) ? pal.mid : pal.dark;
              b.px(x, midY + dy, col);
            }
          }
          if (bFastT > 0.14) {
            const ring1X = Math.round(28 + thrustT * 20);
            const ring1R = 4 + Math.min(1, (bFastT - 0.14) / 0.35) * 9;
            drawPixelEllipseRing(b, ring1X, midY, ring1R * 0.36, ring1R, pal.mid, false);
            if (bFastT > 0.26) {
              const ring2X = Math.round(42 + thrustT * 22);
              const ring2R = 3 + Math.min(1, (bFastT - 0.26) / 0.35) * 7;
              drawPixelEllipseRing(b, ring2X, midY, ring2R * 0.35, ring2R, pal.core, false);
            }
          }
          b.hline(Math.max(4, tailX - 6), Math.min(W - 4, tailX + 18), midY - 6, pal.mid);
          b.hline(Math.max(4, tailX - 2), Math.min(W - 4, tailX + 22), midY + 6, pal.dark);
          if (bFastT > 0.3 && bFastT < 0.78) {
            const st = (bFastT - 0.3) / 0.48;
            for (let i = 0; i < 5; i++) {
              const sy = midY + (i - 2) * (3 + st * 4);
              const sx = tipX - 2 + Math.round(st * 10);
              b.rect(sx, Math.round(sy), 2, 1, i % 2 === 0 ? pal.core : pal.mid);
            }
          }
        },
        pal.outline
      );
      const midPxX = (p.fromX + p.toX) * 0.5;
      const midPxY = (p.fromY + p.toY) * 0.5;
      blitRotatedPixelCanvas(ctx, out, midPxX, midPxY, dirAngle, scale, fade, W / 2, midY);
      break;
    }

    case 'melee_spear_aoe': {
      // 枪·横扫：分桶缓存
      const W = 104;
      const H = 68;
      const ox = 36;
      const oy = 38;
      const fastT = Math.min(1, t * 4);
      const tBucket = Math.min(10, Math.round(fastT * 10));
      const bFastT = tBucket / 10;
      const fade = fastT > 0.68 ? Math.max(0, 1 - (fastT - 0.68) / 0.32) : 1;
      const out = getOrBuildPixelVfxFrame(
        `mspa|${themeId}|t${tBucket}`,
        W,
        H,
        (b) => {
          const splitT = 0.45;
          const splitSweep = 0.24;
          const rawSweepT =
            bFastT <= splitT
              ? (bFastT / splitT) * splitSweep
              : splitSweep + (1 - splitSweep) * Math.min(1, Math.pow((bFastT - splitT) / (1 - splitT), 1.65));
          const steppedSweepT = Math.min(1, Math.round(rawSweepT * 18) / 18);
          const sweepT = bFastT <= splitT ? rawSweepT : steppedSweepT;
          const startA = -Math.PI * 0.48;
          const totalSpan = Math.PI * 0.96;
          const headA = startA + sweepT * totalSpan;
          const openerLag = Math.min(1, sweepT / 0.35);
          const trailSpan = (0.35 + 1.05 * openerLag) * (1 - Math.max(0, bFastT - 0.56) * 1.5);
          const tailA = Math.max(startA, headA - trailSpan);
          const samples = 52;
          for (let i = 0; i <= samples; i++) {
            const f = i / samples;
            const a = tailA + (headA - tailA) * f;
            const band = (Math.sin(f * Math.PI) * 10.5 + 1.5) * (0.45 + 0.55 * openerLag);
            const rOuter = 44 + 10 * openerLag;
            const rInner = Math.max(22, rOuter - band);
            const rSteps = Math.max(2, Math.ceil(band));
            for (let r = 0; r <= rSteps; r++) {
              const rf = r / rSteps;
              const rad = rInner + (rOuter - rInner) * rf;
              const x = ox + Math.cos(a) * rad;
              const y = oy + Math.sin(a) * rad * 0.48;
              let col = pal.dark;
              if (rf > 0.8 && f > 0.2) col = pal.core;
              else if (rf > 0.42) col = pal.mid;
              b.px(x, y, col);
            }
          }
          for (let i = 0; i < 7; i++) {
            const pa = tailA + (headA - tailA) * (i / 6);
            const rx = 46 + 10 * openerLag + Math.round(bFastT * 8);
            const px = Math.round(ox + Math.cos(pa) * rx);
            const py = Math.round(oy + Math.sin(pa) * rx * 0.48);
            b.rect(px, py, 2, 2, i % 2 === 0 ? pal.core : pal.mid);
          }
        },
        pal.outline
      );
      const pivotY = p.fromY - 4 * scale;
      withDepthSplitClip(ctx, p.renderPass, pivotY, () => {
        blitRotatedPixelCanvas(ctx, out, p.fromX, pivotY, dirAngle, scale, fade, ox, oy);
      });
      break;
    }

    case 'ranged_single': {
      // 远程单体弹道：16 角度桶 / 6 爆炸桶缓存，消除每帧 getImageData
      const fastT = Math.min(1, t * 2);
      const flyEnd = 0.72;
      if (fastT < flyEnd) {
        const rawFt = fastT / flyEnd;
        const arcPeak = 28;
        const centered = rawFt * 2 - 1;
        const gentleApexFactor = 1 - 0.14 * Math.exp(-Math.pow(centered * 2.2, 2));
        const descentBoost = rawFt > 0.5 ? 1 + 0.12 * Math.pow((rawFt - 0.5) * 2, 1.4) : 1;
        const ft = Math.min(1, Math.max(0, rawFt * gentleApexFactor * descentBoost));
        const dx = p.toX - p.fromX;
        const dy = p.toY - p.fromY;

        const evalPos = (u: number) => ({
          x: p.fromX + dx * u,
          y: p.fromY + dy * u - Math.sin(u * Math.PI) * arcPeak,
        });

        const pos = evalPos(ft);
        const eps = 0.025;
        const posPrev = evalPos(Math.max(0, ft - eps));
        const posNext = evalPos(Math.min(1, ft + eps));
        const moveAngle = Math.atan2(posNext.y - posPrev.y, posNext.x - posPrev.x);
        const angBucket = (((Math.round((moveAngle / (Math.PI * 2)) * 16) % 16) + 16) % 16);
        const qAngle = (angBucket / 16) * Math.PI * 2;

        const out = getOrBuildPixelVfxFrame(
          `rng1_fly|${themeId}|a${angBucket}`,
          48,
          48,
          (b) => {
            const cx = 24;
            const cy = 24;
            const dirX = Math.cos(qAngle);
            const dirY = Math.sin(qAngle);
            const perpX = -dirY;
            const perpY = dirX;
            for (let i = 1; i <= 7; i++) {
              const distBack = i * 2.4;
              const tx = Math.round(cx - dirX * distBack);
              const ty = Math.round(cy - dirY * distBack);
              const sz = Math.max(1, 4 - Math.floor(i / 2));
              b.rect(tx - Math.floor(sz / 2), ty - Math.floor(sz / 2), sz, sz, i <= 2 ? pal.mid : pal.dark);
              if (i >= 2 && i <= 5) {
                const wingSpread = (i - 1) * 1.15;
                const wingBack = distBack + 1.5;
                for (const side of [-1, 1]) {
                  const wx = Math.round(cx - dirX * wingBack + perpX * wingSpread * side);
                  const wy = Math.round(cy - dirY * wingBack + perpY * wingSpread * side);
                  b.px(wx, wy, i <= 3 ? pal.mid : pal.dark);
                }
              }
            }
            b.ellipse(cx, cy, 4.5, 4.5, pal.mid);
            b.ellipse(cx + dirX * 1.4, cy + dirY * 1.4, 2.5, 2.5, pal.core);
          },
          pal.outline
        );
        blitPixelCanvas(ctx, out, pos.x, pos.y, scale, 1);
      } else {
        const bt = (fastT - flyEnd) / (1 - flyEnd);
        const ringAlpha = Math.max(0, Math.pow(1 - bt, 2.2));
        if (ringAlpha > 0.03) {
          const bBucket = Math.min(5, Math.round(bt * 5));
          const qBt = bBucket / 5;
          const out = getOrBuildPixelVfxFrame(
            `rng1_hit|${themeId}|b${bBucket}`,
            52,
            52,
            (b) => {
              const cx = 26;
              const cy = 26;
              const r = 4 + qBt * 15;
              drawPixelEllipseRing(b, cx, cy, r, r, pal.mid, false);
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                const sparkOffset = 3 * (1 - qBt * 0.5);
                const sx = Math.round(cx + Math.cos(a) * (r + sparkOffset));
                const sy = Math.round(cy + Math.sin(a) * (r + sparkOffset));
                if (qBt < 0.72 || i % 2 === 0) {
                  b.rect(sx - 1, sy - 1, 2, 2, i % 2 === 0 ? pal.core : pal.mid);
                }
              }
            },
            pal.outline
          );
          blitPixelCanvas(ctx, out, p.toX, p.toY, scale, ringAlpha);
        }
      }
      break;
    }

    case 'ranged_aoe': {
      const W = 96;
      const H = 74;
      const midX = 48;
      const baseY = 50;
      const tBucket = Math.round(t * 8) % 8;
      const normT = tBucket / 8;
      const out = getOrBuildPixelVfxFrame(
        `rnga|${themeId}|t${tBucket}`,
        W,
        H,
        (b) => {
          const rainCount = 4;
          const rainSpeed = 1.6;
          for (let i = 0; i < rainCount; i++) {
            const pt = (normT * rainSpeed + i / rainCount) % 1;
            const lx = midX + (((i * 29 + 7) % 58) - 29);
            const ly = baseY + (((i * 17) % 18) - 9);
            if (pt < 0.78) {
              const f = pt / 0.78;
              const sx = Math.round(lx - (1 - f) * 14);
              const sy = Math.round(ly - (1 - f) * 38);
              b.line(sx - 3, sy - 7, sx, sy, pal.dark, 2);
              b.line(sx - 1, sy - 4, sx, sy, pal.mid, 2);
              b.px(sx, sy, pal.core);
            } else {
              const bt = (pt - 0.78) / 0.22;
              const rad = 2 + bt * 6;
              b.px(lx - rad, ly, pal.core);
              b.px(lx + rad, ly, pal.core);
              b.px(lx, ly - rad * 0.5, pal.mid);
              b.px(lx, ly + rad * 0.5, pal.mid);
            }
            const pt2 = (normT * rainSpeed + i / rainCount + 1 / 3) % 1;
            const lx2 = midX + ((((i * 37 + 19) % 58) - 29) * 0.85);
            const ly2 = baseY + ((((i * 23 + 7) % 18) - 9) * 0.85);
            if (pt2 < 0.78) {
              const f2 = pt2 / 0.78;
              const sx2 = Math.round(lx2 - (1 - f2) * 18);
              const sy2 = Math.round(ly2 - (1 - f2) * 34);
              b.line(sx2 - 3, sy2 - 6, sx2, sy2, pal.dark, 2);
              b.line(sx2 - 1, sy2 - 3, sx2, sy2, pal.mid, 2);
              b.px(sx2, sy2, pal.core);
            } else {
              const bt2 = (pt2 - 0.78) / 0.22;
              const rad2 = 2 + bt2 * 5.5;
              b.px(lx2 - rad2, ly2, pal.core);
              b.px(lx2 + rad2, ly2, pal.core);
              b.px(lx2, ly2 - rad2 * 0.5, pal.mid);
              b.px(lx2, ly2 + rad2 * 0.5, pal.mid);
            }
          }
        },
        pal.outline
      );
      const aoeBottomY = baseY + 9;
      blitPixelCanvas(ctx, out, p.toX, p.toY, scale, 0.96, 'bottom-center', aoeBottomY);
      if (typeof p.radiusPx === 'number' && p.radiusPx > 42) {
        const ringSpread = Math.min(90, p.radiusPx * 0.42);
        const offsets = [
          [-ringSpread, ringSpread * 0.22],
          [ringSpread, ringSpread * 0.22],
        ] as const;
        for (let oi = 0; oi < offsets.length; oi++) {
          const [ox, oy] = offsets[oi];
          const subBucket = (tBucket + (oi + 1) * 3) % 8;
          const subFrame = getOrBuildPixelVfxFrame(
            `rnga|${themeId}|t${subBucket}`,
            W,
            H,
            (sb) => {
              const subT = subBucket / 8;
              const rainCount = 4;
              const rainSpeed = 1.6;
              for (let i = 0; i < rainCount; i++) {
                const pt = (subT * rainSpeed + i / rainCount) % 1;
                const lx = midX + (((i * 29 + 7) % 58) - 29);
                const ly = baseY + (((i * 17) % 18) - 9);
                if (pt < 0.78) {
                  const f = pt / 0.78;
                  const sx = Math.round(lx - (1 - f) * 14);
                  const sy = Math.round(ly - (1 - f) * 38);
                  sb.line(sx - 3, sy - 7, sx, sy, pal.dark, 2);
                  sb.line(sx - 1, sy - 4, sx, sy, pal.mid, 2);
                  sb.px(sx, sy, pal.core);
                } else {
                  const bt = (pt - 0.78) / 0.22;
                  const rad = 2 + bt * 6;
                  sb.px(lx - rad, ly, pal.core);
                  sb.px(lx + rad, ly, pal.core);
                  sb.px(lx, ly - rad * 0.5, pal.mid);
                  sb.px(lx, ly + rad * 0.5, pal.mid);
                }
              }
            },
            pal.outline
          );
          blitPixelCanvas(ctx, subFrame, p.toX + ox, p.toY + oy, scale * 0.92, 0.86, 'bottom-center', aoeBottomY);
        }
      }
      break;
    }

    case 'boss_cone': {
      const W = 96;
      const H = 68;
      const ox = 20;
      const oy = 36;
      const maxR = 62;
      const tBucket = Math.min(8, Math.round(t * 8));
      const normT = tBucket / 8;
      const frame = getOrBuildPixelVfxFrame(`bcone|${themeId}|t${tBucket}`, W, H, (b) => {
        const halfSpan = 0.46;
        const fillR = maxR * normT;
        for (let y = 4; y < H - 4; y++) {
          for (let x = ox; x < W - 4; x++) {
            const dx = x - ox;
            const dy = (y - oy) * 1.45;
            const dist = Math.hypot(dx, dy);
            if (dist > maxR || dist < 4) continue;
            const ang = Math.atan2(dy, dx);
            if (Math.abs(ang) > halfSpan) continue;
            const onEdge = Math.abs(dist - maxR) < 1.6 || Math.abs(Math.abs(ang) - halfSpan) < 0.045;
            if (onEdge) {
              b.px(x, y, pal.core);
            } else if (dist <= fillR) {
              b.px(x, y, (x + y) % 3 === 0 ? pal.mid : pal.dark);
            } else if ((x + y) % 4 === 0) {
              b.px(x, y, 'rgba(239, 68, 68, 0.32)');
            }
          }
        }
      });
      // 自动将扇形顶点锚定在起点 (fromX, fromY)，并按起点到终点距离拉伸扇形半径至终点 (toX, toY)
      const coneScale = vecDist > 8 ? Math.max(0.25, vecDist / maxR) : scale;
      blitRotatedPixelCanvas(ctx, frame, p.fromX, p.fromY, dirAngle, coneScale, 0.9, ox, oy);
      break;
    }

    case 'boss_ground': {
      const W = 92;
      const H = 60;
      const tBucket = Math.round(t * 8) % 8;
      const normT = tBucket / 8;
      const frame = getOrBuildPixelVfxFrame(`bgnd|${themeId}|t${tBucket}`, W, H, (b) => {
        const midX = W / 2;
        const midY = H / 2;
        for (let i = 0; i < 14; i++) {
          const a = i * 1.37;
          const r = 6 + ((i * 11) % 24);
          const bx = Math.round(midX + Math.cos(a) * r);
          const by = Math.round(midY + Math.sin(a) * r * 0.42);
          b.ellipse(bx, by, 4, 2, i % 2 === 0 ? pal.dark : pal.mid);
        }
        for (let i = 0; i < 5; i++) {
          const bt = (normT + i * 0.2) % 1;
          const bx = midX + (((i * 23 + 9) % 46) - 23);
          const by = midY + (((i * 13) % 16) - 8) - Math.round(bt * 8);
          const br = bt < 0.7 ? 2.2 : 3.2;
          if (bt < 0.85) {
            b.ellipse(bx, by, br, br, pal.mid);
            b.px(bx - 1, by - 1, pal.core);
          } else {
            b.px(bx - 3, by, pal.core);
            b.px(bx + 3, by, pal.core);
          }
        }
      });
      blitPixelCanvas(ctx, frame, p.toX, p.toY, scale, 0.94);
      break;
    }

    case 'cc_imprison': {
      const W = 56;
      const H = 64;
      const tBucket = Math.round(t * 8) % 8;
      const normT = tBucket / 8;
      const out = getOrBuildPixelVfxFrame(
        `ccimp|${themeId}|t${tBucket}`,
        W,
        H,
        (b) => {
          const midX = 28;
          const centerY = 32;
          const sway = Math.round(Math.sin(normT * Math.PI * 2) * 0.8);
          const drawChainXArm = (
            x0: number,
            y0: number,
            x1: number,
            y1: number,
            phaseShift: number,
            crossSide: number
          ) => {
            const dx = x1 - x0;
            const dy = y1 - y0;
            const len = Math.max(1, Math.hypot(dx, dy));
            const perpX = (-dy / len) * crossSide;
            const perpY = (dx / len) * crossSide;
            const linkSteps = 5;
            for (let i = 0; i < linkSteps; i++) {
              const f0 = i / linkSteps;
              const f1 = (i + 1) / linkSteps;
              const wave0 = Math.sin(f0 * Math.PI * 2 + normT * Math.PI * 3 + phaseShift) * 1.4;
              const wave1 = Math.sin(f1 * Math.PI * 2 + normT * Math.PI * 3 + phaseShift) * 1.4;
              const ax = Math.round(x0 + dx * f0 + perpX * wave0);
              const ay = Math.round(y0 + dy * f0 + perpY * wave0);
              const bx = Math.round(x0 + dx * f1 + perpX * wave1);
              const by = Math.round(y0 + dy * f1 + perpY * wave1);
              b.line(ax, ay, bx, by, pal.dark, 1);
              const mx = Math.round((ax + bx) * 0.5);
              const my = Math.round((ay + by) * 0.5);
              const lit = ((i + phaseShift + Math.floor(normT * 8)) % 4) === 0;
              b.px(mx, my, lit ? pal.core : pal.mid);
            }
          };
          const x1 = midX - 8;
          const y1 = centerY - 8 + sway;
          const x2 = midX + 8;
          const y2 = centerY + 8 + sway;
          drawChainXArm(x1, y1, x2, y2, 0, 1);
          drawChainXArm(x2, y1, x1, y2, 1.1, -1);
          drawChainXArm(x1 + 1, y1 - 1, x2 - 1, y2 + 1, 2.2, -1);
          drawChainXArm(x2 - 1, y1 - 1, x1 + 1, y2 + 1, 3.3, 1);
          b.rect(midX - 1, centerY - 1 + sway, 3, 3, pal.dark);
          b.px(midX, centerY + sway, pal.core);
        },
        pal.outline
      );
      blitPixelCanvas(ctx, out, p.toX, p.toY, scale * 0.85, 0.58);
      break;
    }

    case 'link_tether':
    case 'chain_bounce': {
      const dx = p.toX - p.fromX;
      const dy = p.toY - p.fromY;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) break;

      const isChain = p.kind === 'chain_bounce';
      const variant: PixelLinkVariant =
        p.linkVariant ??
        (isChain
          ? p.theme === 'frost'
            ? 'chain_lightning'
            : 'chain_heal'
          : 'default');
      const isDanger = Boolean(p.danger);

      // 虚拟像素网格步长：按目标缩放保持精细像素线条（避免 12px 过粗水晶连线）
      const pxSize = Math.max(1, Math.min(2, Math.round(scale * 0.55)));
      const snap = (v: number) => Math.round(v / pxSize) * pxSize;
      const nx = -dy / dist;
      const ny = dx / dist;
      const frameStep = Math.floor(Math.max(0, p.timeMs) / 85);

      // 根据显式传入的主题色（多颜色支持）与危险状态确定像素调色板
      let outlineCol = pal.outline;
      let darkCol = pal.dark;
      let midCol = pal.mid;
      let coreCol = pal.core;
      let accentCol = pal.core;

      if (!p.theme) {
        if (variant === 'toxic_link') {
          outlineCol = isDanger ? '#3f120b' : '#052e16';
          darkCol = isDanger ? '#65a30d' : '#15803d';
          midCol = isDanger ? '#a3e635' : '#22c55e';
          coreCol = isDanger ? '#fef08a' : '#bbf7d0';
          accentCol = isDanger ? '#ef4444' : '#4ade80';
        } else if (variant === 'resonating_crystal') {
          outlineCol = isDanger ? '#450a0a' : '#082f49';
          darkCol = isDanger ? '#b91c1c' : '#0369a1';
          midCol = isDanger ? '#f87171' : '#38bdf8';
          coreCol = isDanger ? '#fecaca' : '#e0f2fe';
          accentCol = isDanger ? '#fb923c' : '#93c5fd';
        } else if (variant === 'conductive_crystal' || variant === 'chain_lightning') {
          outlineCol = '#082f49';
          darkCol = '#0284c7';
          midCol = '#38bdf8';
          coreCol = '#f0f9ff';
          accentCol = '#ffffff';
        } else if (variant === 'chain_heal') {
          outlineCol = '#064e3b';
          darkCol = '#0d9488';
          midCol = '#34d399';
          coreCol = '#ecfdf5';
          accentCol = '#5eead4';
        }
      } else if (isDanger) {
        accentCol = '#ef4444';
      }

      // 弹跳链：前段高速延伸，后段平滑淡出；持续连线：稳定呼吸透明度
      const headU = isChain
        ? Math.min(1, t * (variant === 'chain_lightning' ? 2.6 : 2.0))
        : 1;
      const tailU = isChain && t > 0.58 ? Math.min(headU, (t - 0.58) / 0.42) : 0;
      const fadeAlpha = isChain
        ? t > 0.68
          ? Math.max(0.08, 1 - (t - 0.68) / 0.32)
          : 0.96
        : isDanger
          ? 0.84 + 0.14 * Math.sin(frameStep * 0.9)
          : 0.9;

      const steps = Math.max(4, Math.min(180, Math.ceil(dist / pxSize)));
      const pts: Array<{ gx: number; gy: number; u: number; skip?: boolean }> = [];

      // 闪电/传导水晶使用离散折线顶点插值，形成锐利像素折角
      const jaggedSegs = 6;
      const jaggedOffsets: number[] = [];
      const linkAmpScale = Math.max(0.55, Math.min(1.15, scale * 0.45));
      if (variant === 'conductive_crystal' || variant === 'chain_lightning') {
        const amp = Math.min(11, Math.max(3, dist * 0.07)) * (variant === 'chain_lightning' ? 1.15 : 1) * linkAmpScale;
        for (let s = 0; s <= jaggedSegs; s++) {
          if (s === 0 || s === jaggedSegs) {
            jaggedOffsets.push(0);
          } else {
            const env = Math.sin((s / jaggedSegs) * Math.PI);
            const h = Math.sin(s * 12.73 + frameStep * 2.35 + (isChain ? 1.7 : 0));
            jaggedOffsets.push(h * amp * env);
          }
        }
      }

      const evalOffset = (u: number): number => {
        const env = Math.sin(u * Math.PI);
        if (variant === 'conductive_crystal' || variant === 'chain_lightning') {
          const sf = u * jaggedSegs;
          const i0 = Math.min(jaggedSegs - 1, Math.floor(sf));
          const frac = sf - i0;
          return jaggedOffsets[i0] + (jaggedOffsets[i0 + 1] - jaggedOffsets[i0]) * frac;
        }
        if (variant === 'toxic_link') {
          const amp = (isDanger ? 4.2 : 2.5) * linkAmpScale;
          return Math.sin(u * Math.PI * 3 - frameStep * 0.75) * amp * env;
        }
        if (variant === 'chain_heal') {
          return Math.sin(u * Math.PI * 2.5 - t * Math.PI * 4) * 3.0 * linkAmpScale * env;
        }
        if (variant === 'resonating_crystal') {
          return Math.sin(u * Math.PI * 2 - frameStep * 0.45) * (isDanger ? 1.8 : 0.8) * linkAmpScale * env;
        }
        return Math.sin(u * Math.PI * 2 - frameStep * 0.55) * 1.6 * linkAmpScale * env;
      };

      const startIdx = Math.floor(tailU * steps);
      const endIdx = Math.ceil(headU * steps);
      let prevGx = Number.NaN;
      let prevGy = Number.NaN;
      for (let i = startIdx; i <= endIdx; i++) {
        const u = i / steps;
        const skipDash =
          variant === 'resonating_crystal' && ((i - frameStep) % 6 + 6) % 6 >= 4;
        const off = evalOffset(u);
        const gx = snap(p.fromX + dx * u + nx * off);
        const gy = snap(p.fromY + dy * u + ny * off);
        if (gx === prevGx && gy === prevGy) continue;
        prevGx = gx;
        prevGy = gy;
        pts.push({ gx, gy, u, skip: skipDash });
      }

      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      ctx.imageSmoothingEnabled = false;

      // Pass 1: 细像素暗边描边（共鸣水晶连线采用更通透的单侧微描边，避免厚重色块）
      const outDx = Math.abs(nx) >= Math.abs(ny) ? Math.sign(nx || 1) * pxSize : 0;
      const outDy = Math.abs(ny) > Math.abs(nx) ? Math.sign(ny || 1) * pxSize : 0;
      ctx.fillStyle = outlineCol;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        if (pt.skip) continue;
        ctx.fillRect(pt.gx + outDx, pt.gy + outDy, pxSize, pxSize);
        if (variant !== 'resonating_crystal') {
          ctx.fillRect(pt.gx - outDx, pt.gy - outDy, pxSize, pxSize);
        }
      }

      // 治疗链第二股缠绕波纹（柔和青碧辅丝）
      if (variant === 'chain_heal') {
        ctx.fillStyle = darkCol;
        for (let i = 0; i < pts.length; i += 2) {
          const pt = pts[i];
          const env = Math.sin(pt.u * Math.PI);
          const off2 = -Math.sin(pt.u * Math.PI * 2.5 - t * Math.PI * 4) * 3.4 * env;
          const gx2 = snap(p.fromX + dx * pt.u + nx * off2);
          const gy2 = snap(p.fromY + dy * pt.u + ny * off2);
          ctx.fillRect(gx2, gy2, pxSize, pxSize);
        }
      }

      // Pass 2: 主体像素色带与高亮芯
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        if (pt.skip) continue;
        const isCoreTick =
          variant === 'conductive_crystal' || variant === 'chain_lightning'
            ? true
            : ((i - frameStep) % 3 + 3) % 3 === 0;
        ctx.fillStyle = isCoreTick ? coreCol : midCol;
        ctx.fillRect(pt.gx, pt.gy, pxSize, pxSize);
        if (
          variant === 'conductive_crystal' ||
          variant === 'chain_lightning' ||
          (variant === 'toxic_link' && isDanger)
        ) {
          ctx.fillStyle = midCol;
          ctx.fillRect(pt.gx + outDx, pt.gy + outDy, pxSize, pxSize);
        }
      }

      // Pass 3: 流动能量像素珠 / 治疗链飞驰水灵光球
      if (isChain) {
        // 飞驰头部像素光球
        if (headU > 0.05 && headU < 0.99) {
          const hOff = evalOffset(headU);
          const hx = snap(p.fromX + dx * headU + nx * hOff);
          const hy = snap(p.fromY + dy * headU + ny * hOff);
          ctx.fillStyle = outlineCol;
          ctx.fillRect(hx - pxSize, hy - pxSize, pxSize * 3, pxSize * 3);
          ctx.fillStyle = midCol;
          ctx.fillRect(hx - pxSize, hy, pxSize * 3, pxSize);
          ctx.fillRect(hx, hy - pxSize, pxSize, pxSize * 3);
          ctx.fillStyle = coreCol;
          ctx.fillRect(hx, hy, pxSize, pxSize);
        }
        // 到达目标时的像素菱形水花/电花
        if (headU >= 0.88) {
          const ex = snap(p.toX);
          const ey = snap(p.toY);
          const burstR = pxSize * (t > 0.72 ? 2 : 1);
          ctx.fillStyle = accentCol;
          ctx.fillRect(ex - burstR, ey, pxSize, pxSize);
          ctx.fillRect(ex + burstR, ey, pxSize, pxSize);
          ctx.fillRect(ex, ey - burstR, pxSize, pxSize);
          ctx.fillRect(ex, ey + burstR, pxSize, pxSize);
          ctx.fillStyle = coreCol;
          ctx.fillRect(ex, ey, pxSize, pxSize);
        }
      } else {
        // 持续连线：沿线流动的 2~3 颗像素能量节点 + 端点锚点星芒
        const beadCount = dist > 140 ? 3 : 2;
        for (let bIdx = 0; bIdx < beadCount; bIdx++) {
          const bu = ((frameStep * 0.075 + bIdx / beadCount) % 1 + 1) % 1;
          const bOff = evalOffset(bu);
          const bx = snap(p.fromX + dx * bu + nx * bOff);
          const by = snap(p.fromY + dy * bu + ny * bOff);
          ctx.fillStyle = outlineCol;
          ctx.fillRect(bx - pxSize, by - pxSize, pxSize * 3, pxSize * 3);
          ctx.fillStyle = accentCol;
          ctx.fillRect(bx - pxSize, by, pxSize * 3, pxSize);
          ctx.fillRect(bx, by - pxSize, pxSize, pxSize * 3);
          ctx.fillStyle = coreCol;
          ctx.fillRect(bx, by, pxSize, pxSize);
        }
        // 起止端点像素锚点
        for (const [ax, ay] of [
          [snap(p.fromX), snap(p.fromY)],
          [snap(p.toX), snap(p.toY)],
        ] as const) {
          ctx.fillStyle = outlineCol;
          ctx.fillRect(ax - pxSize, ay - pxSize, pxSize * 3, pxSize * 3);
          ctx.fillStyle = midCol;
          ctx.fillRect(ax - pxSize, ay, pxSize * 3, pxSize);
          ctx.fillRect(ax, ay - pxSize, pxSize, pxSize * 3);
          ctx.fillStyle = coreCol;
          ctx.fillRect(ax, ay, pxSize, pxSize);
        }
      }

      ctx.restore();
      break;
    }

    case 'ward_shield': {
      const W = 72;
      const H = 76;
      const tBucket = Math.round(t * 8) % 8;
      const normT = tBucket / 8;
      const out = getOrBuildPixelVfxFrame(
        `ward|${themeId}|t${tBucket}`,
        W,
        H,
        (b) => {
          const midX = 36;
          const midY = 38;
          const breath = 0.86 + Math.sin(normT * Math.PI * 2) * 0.14;
          const rx = 18 * breath;
          const ry = 22 * breath;
          b.ellipse(midX, midY, rx, ry, pal.glowRgba);
          drawPixelEllipseRing(b, midX, midY, rx, ry, pal.mid, false);
          drawPixelEllipseRing(b, midX, midY, rx * 0.78, ry * 0.78, pal.core, true, Math.floor(normT * 16));
          for (let k = 0; k < 6; k++) {
            const a = normT * Math.PI * 2 + (k / 6) * Math.PI * 2;
            const px = Math.round(midX + Math.cos(a) * (rx + 2));
            const py = Math.round(midY + Math.sin(a) * (ry * 0.72));
            b.rect(px - 1, py - 1, 2, 2, k % 2 === 0 ? pal.core : pal.mid);
          }
          b.hline(midX - 5, midX + 5, Math.round(midY - ry + 4), pal.core);
        },
        pal.outline
      );
      // 护盾壁垒：60% 透明（不透明度 0.40）、锚点对齐椭圆中心 (midX=36, midY=38)、整体缩小 10%
      blitPixelCanvas(ctx, out, p.toX, p.toY, scale * 0.9, 0.4);
      break;
    }

    case 'sm_resurrection_pillar': {
      // 血色修道院专属：圣光复活光柱（垂直圣光复活光柱，自底向上透明度增加）
      const W = 88;
      const H = 96;
      const midX = 44;
      const baseY = 78;
      const beamTop = 10;
      const beamH = baseY - beamTop;
      const pulse = 0.85 + Math.sin(t * Math.PI * 2) * 0.15;

      // 光柱图层（前层）：垂直圣光复活光柱，从底部到顶部透明度增加
      const beamBuf = makePixBuf(W, H);
      const beamHalfW = Math.max(8, Math.round((11 + Math.sin(t * Math.PI) * 3) * pulse));
      for (let py = beamTop; py < baseY; py++) {
        const hRatio = (baseY - py) / beamH;
        const fade = Math.max(0.02, Math.pow(1 - hRatio, 1.85));
        const outerA = (0.44 * fade).toFixed(3);
        const midA = (0.72 * fade).toFixed(3);
        const coreA = (0.96 * fade).toFixed(3);
        beamBuf.rect(midX - beamHalfW, py, beamHalfW * 2, 1, `rgba(250, 204, 21, ${outerA})`);
        const midW = Math.max(3, Math.round(beamHalfW * 0.58));
        beamBuf.rect(midX - midW, py, midW * 2, 1, `rgba(254, 240, 138, ${midA})`);
        beamBuf.rect(midX - 2, py, 4, 1, `rgba(255, 255, 255, ${coreA})`);
      }

      // 底座圣光核心与向上升腾的复活光点
      beamBuf.ellipse(midX, baseY, 12, 4.5, '#facc15');
      beamBuf.ellipse(midX, baseY, 6, 2.2, '#ffffff');
      for (let pIdx = 0; pIdx < 6; pIdx++) {
        const pt = (t + pIdx / 6) % 1;
        const sparkX = Math.round(midX + Math.sin(pt * Math.PI * 3 + pIdx * 1.4) * (4 + pIdx * 1.5));
        const sparkY = Math.round(baseY - 2 - pt * (beamH - 4));
        const sparkFade = Math.max(0.04, Math.pow(1 - pt, 1.75) * 0.95);
        beamBuf.rect(sparkX - 1, sparkY - 1, 2, 2, `rgba(255, 255, 255, ${sparkFade.toFixed(2)})`);
      }

      // 复活术光环：50% 透明
      blitPixelCanvas(ctx, beamBuf.canvas, p.toX, p.toY, scale, 0.5, 'center', baseY);
      break;
    }

    case 'boss_beam_resurrect': {
      // 契约 / 接引垂直光束：从底部 50% 透明度渐增至顶部 100% 透明度
      const W = 72;
      const H = 84;
      const midX = 36;
      const baseY = 68;
      const topY = 10;
      const beamH = baseY - topY;
      const pulse = 0.85 + Math.sin(t * Math.PI * 2) * 0.15;

      // 光柱图层：从底部（hRatio = 0）50% 透明度向顶部（hRatio = 1）100% 透明度递增
      const beamBuf = makePixBuf(W, H);
      for (let y = topY; y <= baseY; y++) {
        const hRatio = (baseY - y) / beamH;
        const transparency = 0.5 + hRatio * 0.5;
        const visibility = 1 - transparency;
        const halfW = Math.max(2, Math.round((10 - hRatio * 5.5) * pulse));
        const innerW = Math.max(1, Math.round(halfW * 0.52));
        const wave = Math.round(Math.sin(hRatio * Math.PI * 3 - t * Math.PI * 4) * 1.2);
        beamBuf.hline(
          midX - halfW + wave,
          midX + halfW + wave,
          y,
          hexToRgba(pal.dark, 0.78 * visibility)
        );
        beamBuf.hline(
          midX - Math.max(1, halfW - 1) + wave,
          midX + Math.max(1, halfW - 1) + wave,
          y,
          hexToRgba(pal.mid, 0.9 * visibility)
        );
        beamBuf.hline(
          midX - innerW + wave,
          midX + innerW + wave,
          y,
          hexToRgba(pal.core, visibility)
        );
      }

      for (let i = 0; i < 6; i++) {
        const pt = (t * 1.4 + i / 6) % 1;
        const side = i % 2 === 0 ? -1 : 1;
        const px = Math.round(midX + side * (5 + ((i * 3) % 7)) + Math.sin(pt * Math.PI * 2 + i) * 2);
        const py = Math.round(baseY - 4 - pt * (beamH - 6));
        const hRatio = Math.max(0, Math.min(1, (baseY - py) / beamH));
        const visibility = 1 - (0.5 + hRatio * 0.5);
        const sparkHex = i % 3 === 0 ? pal.core : pal.mid;
        beamBuf.rect(px - 1, py - 1, 2, 3, hexToRgba(sparkHex, visibility));
      }

      // 复活术光环：50% 透明
      blitPixelCanvas(ctx, beamBuf.canvas, p.toX, p.toY, scale, 0.5, 'center', baseY);
      break;
    }

    case 'void_mists_veil': {
      const W = 128;
      const H = 68;
      const b = makePixBuf(W, H);
      const midX = 64;
      const midY = 34;
      const pulse = 0.78 + Math.sin(t * Math.PI * 2) * 0.22;

      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + t * Math.PI * 2;
        const driftX = Math.sin(t * Math.PI * 2 + i * 1.1) * 7;
        const driftY = Math.cos(t * Math.PI * 2 + i * 0.9) * 3.5;
        const mx = Math.round(midX + Math.cos(ang) * 34 + driftX);
        const my = Math.round(midY + Math.sin(ang) * 14 + driftY);
        b.ellipse(mx, my, 12, 5.5, i % 2 === 0 ? pal.dark : pal.mid);
        b.ellipse(mx - 2, my - 1, 6, 2.5, i % 3 === 0 ? pal.core : pal.mid);
      }

      for (let k = 0; k < 8; k++) {
        const pt = (t * 1.25 + k / 8) % 1;
        const sx = Math.round(16 + ((k * 15 + pt * 18) % 96));
        const sy = Math.round(52 - pt * 36 + Math.sin(pt * Math.PI * 2 + k) * 2.5);
        b.rect(sx - 1, sy - 1, 2, 2, k % 2 === 0 ? pal.core : pal.mid);
      }

      const out = applyPixelOutline(b.canvas, pal.outline);
      blitPixelCanvas(ctx, out, (p.fromX + p.toX) * 0.5, (p.fromY + p.toY) * 0.5 - 6, scale, 0.6);
      break;
    }

    case 'sh_death_pact_beam': {
      // 斯坦索姆专属：死亡契约光束（支持起止双锚点 p.from -> p.to，从祭品向瑞文戴尔灌注幽暗魂能光束）
      const dx = p.toX - p.fromX;
      const dy = p.toY - p.fromY;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) break;

      const beamLen = Math.max(18, Math.round(dist / Math.max(0.25, scale)));
      const W = Math.min(260, beamLen + 24);
      const H = 32;
      const midY = Math.floor(H / 2);
      const sx = 12;
      const tx = sx + beamLen;
      const b = makePixBuf(W, H);
      const span = Math.max(1, tx - sx);

      // 主契约光束与双股交缠魂丝（沿 +X 局部坐标从 sx 到 tx，再整体旋转对齐 from -> to）
      const steps = Math.max(12, Math.floor(span / 2));
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const env = Math.sin(f * Math.PI);
        const waveA = Math.sin(f * Math.PI * 4 - t * Math.PI * 5) * (2.4 * env + 0.6);
        const waveB = -waveA;
        const cxPt = sx + span * f;
        b.line(
          Math.round(cxPt),
          Math.round(midY + waveA),
          Math.round(cxPt),
          Math.round(midY + waveB),
          pal.outline,
          3
        );
        b.px(Math.round(cxPt), Math.round(midY + waveA), pal.mid);
        b.px(Math.round(cxPt), Math.round(midY + waveB), pal.core);
        b.px(Math.round(cxPt), midY, f > 0.75 ? pal.core : pal.mid);
      }

      // 起止端点魂环
      b.ellipse(sx, midY, 4, 4, pal.dark);
      b.px(sx, midY, pal.mid);
      b.ellipse(tx, midY, 5, 5, pal.dark);
      b.px(tx, midY, pal.core);

      // 沿光束向目标方向奔涌的能量节点
      for (let k = 0; k < 5; k++) {
        const pf = (t * 1.8 + k / 5) % 1;
        const wobble = Math.sin(pf * Math.PI * 3 + k) * 2.4;
        const px = Math.round(sx + span * pf);
        const py = Math.round(midY + wobble);
        b.rect(px - 2, py - 2, 4, 4, pal.dark);
        b.rect(px - 1, py - 1, 2, 2, k % 2 === 0 ? pal.core : pal.mid);
      }

      const out = applyPixelOutline(b.canvas, '#12061f');
      blitRotatedPixelCanvas(ctx, out, p.fromX, p.fromY, dirAngle, scale, 0.96, sx, midY);
      break;
    }

    case 'full_screen_mist': {
      // 全屏迷雾：翻涌像素雾团 + 暗影压制层 + 游走灵火微粒
      const W = 136;
      const H = 68;
      const b = makePixBuf(W, H);
      const mistWave = 0.72 + Math.sin(t * Math.PI * 2) * 0.28;

      b.ellipse(W * 0.5, H * 0.56, 62, 24, `rgba(15, 23, 42, ${(0.34 * mistWave).toFixed(3)})`);
      for (let i = 0; i < 12; i++) {
        const driftX = ((i * 19 + t * 44) % (W + 24)) - 12;
        const bobY = Math.round(22 + (i % 4) * 9 + Math.sin(t * Math.PI * 2 + i * 1.1) * 3.2);
        const rx = 10 + (i % 3) * 4;
        const ry = 5 + (i % 2) * 2.5;
        b.ellipse(driftX, bobY, rx, ry, i % 2 === 0 ? 'rgba(51, 65, 85, 0.42)' : pal.glowRgba);
        b.ellipse(driftX - 2, bobY - 1, rx * 0.55, ry * 0.5, i % 3 === 0 ? pal.mid : '#94a3b8');
      }

      for (let k = 0; k < 7; k++) {
        const pt = (t * 1.3 + k / 7) % 1;
        const px = Math.round(14 + ((k * 23 + pt * 36) % (W - 28)));
        const py = Math.round(48 - pt * 30 + Math.cos(pt * Math.PI * 2 + k) * 2.5);
        b.rect(px - 1, py - 1, 2, 2, k % 2 === 0 ? pal.core : pal.mid);
      }

      blitPixelCanvas(ctx, b.canvas, p.toX, p.toY - 4, scale, 0.94);
      break;
    }

    case 'ds_twilight_suppression': {
      // 巨龙之魂专属：暮光压制（暗紫暮光罩 + 纵劈紫雷与凋零光点）
      const W = 132;
      const H = 76;
      const b = makePixBuf(W, H);
      const midX = 66;
      const baseY = 56;
      const pulse = 0.8 + Math.sin(t * Math.PI * 2) * 0.2;

      b.ellipse(midX, 34, 34 * pulse, 22 * pulse, 'rgba(59, 7, 100, 0.28)');

      // 暮光时刻纵劈紫雷折线
      for (const [bxOff, phaseShift] of [
        [-22, 0],
        [20, 0.5],
      ] as const) {
        const boltProg = ((t * 2.2 + phaseShift) % 1);
        if (boltProg < 0.75) {
          const lx = midX + bxOff;
          b.line(lx, 6, lx - 4, 18, '#c084fc', 2);
          b.line(lx - 4, 18, lx + 4, 30, '#e879f9', 2);
          b.line(lx + 4, 30, lx - 1, baseY - 2, '#f3e8ff', 2);
          b.px(lx - 1, baseY - 2, '#ffffff');
        }
      }

      // 暮光领域凋零光尘
      for (let i = 0; i < 8; i++) {
        const pt = (t * 1.5 + i / 8) % 1;
        const ang = (i / 8) * Math.PI * 2 + t * Math.PI;
        const px = Math.round(midX + Math.cos(ang) * (12 + pt * 26));
        const py = Math.round(baseY - 4 - pt * 30);
        b.rect(px - 1, py - 1, 2, 2, i % 2 === 0 ? '#f3e8ff' : '#c084fc');
      }

      blitPixelCanvas(ctx, b.canvas, p.toX, p.toY - 6, scale, 0.96);
      break;
    }

    case 'ds_cataclysm_suppression': {
      // 巨龙之魂专属：大灾变压制（中心炽热火核 + 飞散余烬火星）
      const W = 136;
      const H = 76;
      const b = makePixBuf(W, H);
      const midX = 68;
      const baseY = 52;

      // 中心大灾变蓄力火核
      const coreR = 5 + Math.sin(t * Math.PI) * 4;
      b.ellipse(midX, baseY - 4, coreR * 1.3, coreR * 0.85, '#dc2626');
      b.ellipse(midX, baseY - 4, coreR * 0.85, coreR * 0.55, '#fb923c');
      b.ellipse(midX, baseY - 4, Math.max(1.5, coreR * 0.45), Math.max(1, coreR * 0.3), '#fef08a');

      // 环绕升腾与飞散的炽热余烬
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + t * Math.PI * 2;
        const radDist = 8 + t * 28 + (i % 3) * 3;
        const sx = Math.round(midX + Math.cos(ang) * radDist);
        const sy = Math.round(baseY - 4 + Math.sin(ang) * radDist * 0.45 - t * 10);
        b.rect(sx - 1, sy - 1, 2, 2, i % 2 === 0 ? '#fef08a' : '#fb923c');
      }

      blitPixelCanvas(ctx, b.canvas, p.toX, p.toY - 4, scale, 0.96);
      break;
    }

    case 'charge_afterimage': {
      // 冲锋残影：支持起止双锚点 p.from -> p.to，沿突进路径留下多帧递减残影 + 破空风线 + 终点冲击环
      const dist = Math.hypot(p.toX - p.fromX, p.toY - p.fromY);
      if (dist < 1) break;
      const trailLen = Math.max(24, Math.min(240, Math.round(dist / Math.max(0.25, scale))));
      const W = trailLen + 36;
      const H = 56;
      const b = makePixBuf(W, H);
      const startX = 18;
      const endX = startX + trailLen;
      const midY = 28;
      const dashProg = Math.min(1, t * 1.35);
      const headX = Math.round(startX + (endX - startX) * dashProg);

      // 破空风线与地面冲锋轨迹
      b.hline(startX, headX, midY - 6, 'rgba(226, 232, 240, 0.35)');
      b.hline(startX + 4, headX, midY + 8, 'rgba(251, 146, 60, 0.45)');

      // 4 组递减残影（越靠后越淡、越小）
      for (let g = 3; g >= 0; g--) {
        const gf = Math.max(0, dashProg - (4 - g) * 0.14);
        const gx = Math.round(startX + (endX - startX) * gf);
        const gy = midY + Math.round(Math.sin(gf * Math.PI) * -2);
        const rScale = 0.65 + (g / 3) * 0.35;
        const col = g === 3 ? pal.core : g === 2 ? pal.mid : pal.dark;
        b.ellipse(gx, gy - 4, 6 * rScale, 8 * rScale, col);
        b.ellipse(gx, gy + 7, 5 * rScale, 4 * rScale, col);
      }

      // 终点撞击冲击环
      if (dashProg > 0.65) {
        const impT = (dashProg - 0.65) / 0.35;
        const impR = 5 + impT * 12;
        drawPixelEllipseRing(b, endX, midY, impR, impR * 0.42, pal.core, true, Math.floor(t * 24));
      }

      const out = applyPixelOutline(b.canvas, pal.outline);
      blitRotatedPixelCanvas(
        ctx,
        out,
        p.fromX,
        p.fromY,
        dirAngle,
        scale,
        0.95,
        startX,
        midY
      );
      break;
    }

    case 'meteor_elementium_warning': {
      // 陨石 / 源质箭落点预警：高空斜坠源质陨石箭 + 砸地爆裂
      const W = 104;
      const H = 84;
      const b = makePixBuf(W, H);
      const landX = 56;
      const landY = 62;

      if (t < 0.82) {
        // 高空向落点斜坠的源质箭/陨石与炽热尾焰
        const ft = t / 0.82;
        const startX = landX + 26;
        const startY = landY - 46;
        const curX = Math.round(startX + (landX - startX) * ft);
        const curY = Math.round(startY + (landY - startY) * (ft * ft));

        for (let s = 1; s <= 6; s++) {
          const tx = Math.round(curX + s * 2.4);
          const ty = Math.round(curY - s * 4.2);
          b.rect(tx - 1, ty - 1, 3, 3, s <= 2 ? '#fb923c' : '#991b1b');
        }
        b.ellipse(curX, curY, 4.5, 4.5, '#f97316');
        b.ellipse(curX - 1, curY + 1, 2.5, 2.5, '#fef08a');
        b.px(curX - 2, curY + 2, '#ffffff');
      } else {
        // 砸地瞬间扩散火环与飞溅余烬
        const impT = (t - 0.82) / 0.18;
        const blastR = 6 + impT * 18;
        drawPixelEllipseRing(b, landX, landY, blastR, blastR * 0.43, '#fb923c', false);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const sx = Math.round(landX + Math.cos(a) * (blastR + 2));
          const sy = Math.round(landY + Math.sin(a) * (blastR * 0.43) - impT * 6);
          b.rect(sx - 1, sy - 1, 2, 2, k % 2 === 0 ? '#fef08a' : '#ef4444');
        }
      }

      const out = applyPixelOutline(b.canvas, pal.outline);
      blitPixelCanvas(ctx, out, p.toX, p.toY, scale, 0.96, 'center', landY);
      break;
    }
  }
}
