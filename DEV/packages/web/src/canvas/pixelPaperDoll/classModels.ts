import {
  applyPixelOutline,
  computeAnimBucket,
  computeYawBucket,
  DEFAULT_PIXEL_LAYERS,
  DEFAULT_YAW_BUCKETS,
  displayBucketedSprite,
  drawFacingRing2D,
  getContinuousPose,
  makePixBuf,
  type PixelAction,
  type PixelBuffer,
  type PixelLayerFlags,
} from './pixelCore';
import { resolveGraphicsQualitySpec } from '../../config/graphicsQualityConfig.js';
import {
  computeHorizontalWeaponFromHand,
  computeVerticalWeaponFromHand,
} from '../renderLayerSystem';

export type WowClassId =
  | 'WARRIOR'
  | 'PALADIN'
  | 'DK'
  | 'HUNTER'
  | 'ROGUE'
  | 'SHAMAN'
  | 'DRUID'
  | 'PRIEST'
  | 'MAGE'
  | 'WARLOCK';

export interface WowClassMeta {
  id: WowClassId;
  name: string;
  title: string;
  armorType: string;
  classColor: string;
  signature: string;
}

export const WOW_CLASSES_META: WowClassMeta[] = [
  {
    id: 'WARRIOR',
    name: '战士',
    title: '怒焰狂战 / 防战',
    armorType: '板甲',
    classColor: '#c69b6d',
    signature: '牛角战盔 · 尖刺黑铁大肩甲 · 巨型战斧与塔盾',
  },
  {
    id: 'PALADIN',
    name: '圣骑士',
    title: '白银之手皇子 / 圣光',
    armorType: '板甲',
    classColor: '#f48cba',
    signature: '金色皇子长发与王冠 · 自然暖肤 · 皇家蓝金战袍披风 · 圣光战锤与徽记盾',
  },
  {
    id: 'DK',
    name: '死亡骑士',
    title: '冰冠符文领主',
    armorType: '板甲',
    classColor: '#c41e3a',
    signature: '双角霜铁盔 · 冰蓝发光眼 · 符文冰霜大剑',
  },
  {
    id: 'HUNTER',
    name: '猎人',
    title: '游侠神射手',
    armorType: '锁甲',
    classColor: '#aad372',
    signature: '游侠兜帽护目镜 · 兽骨肩甲 · 精灵长弓与箭袋',
  },
  {
    id: 'ROGUE',
    name: '盗贼',
    title: '暗影刺客',
    armorType: '皮甲',
    classColor: '#fff468',
    signature: '暗影蒙面巾 · 血红围巾 · 双持淬毒匕首',
  },
  {
    id: 'SHAMAN',
    name: '萨满祭司',
    title: '元素图腾先知',
    armorType: '锁甲',
    classColor: '#0070dd',
    signature: '霜狼头盔 · 雷电狼首肩甲 · 闪电战锤与图腾盾',
  },
  {
    id: 'DRUID',
    name: '德鲁伊',
    title: '恢复 / 翡翠先知',
    armorType: '皮甲',
    classColor: '#ff7d0a',
    signature: '鹿角自然头冠 · 灵木翡翠肩甲 · 翡翠弯月法杖',
  },
  {
    id: 'PRIEST',
    name: '牧师',
    title: '神圣 / 戒律圣徒',
    armorType: '布甲',
    classColor: '#f8fafc',
    signature: '金色圣光光环 · 天使羽翼肩饰 · 神圣祷言法杖',
  },
  {
    id: 'MAGE',
    name: '法师',
    title: '奥术 / 寒冰大法师',
    armorType: '布甲',
    classColor: '#3fc7eb',
    signature: '星穹尖顶巫师帽 · 紫晶符文肩甲 · 奥术水晶法杖',
  },
  {
    id: 'WARLOCK',
    name: '术士',
    title: '邪能恶魔大师',
    armorType: '布甲',
    classColor: '#8788ee',
    signature: '恶魔双角兜帽 · 邪能绿眼 · 燃火骷髅法杖',
  },
];

interface ClassPalette {
  outline: string;
  skin: string;
  skinShadow: string;
  hair: string;
  hairHi: string;
  armorMain: string;
  armorMid: string;
  armorDark: string;
  trim: string;
  accent: string;
  cloakMain: string;
  cloakDark: string;
  cloakHi: string;
  cloakTrim: string;
  boot: string;
  bootHi: string;
  eye: string;
  robeStyle: boolean;
  heavyPlate: boolean;
}

const PALETTES: Record<WowClassId, ClassPalette> = {
  WARRIOR: {
    outline: '#161314',
    skin: '#d9a48c',
    skinShadow: '#a87360',
    hair: '#18181b',
    hairHi: '#3f3f46',
    armorMain: '#3f4248',
    armorMid: '#2b2e33',
    armorDark: '#1b1d21',
    trim: '#8a8f98',
    accent: '#9c3d35',
    cloakMain: '#8c3732',
    cloakDark: '#5c2220',
    cloakHi: '#b4534c',
    cloakTrim: '#9ca3af',
    boot: '#232529',
    bootHi: '#52565e',
    eye: '#e5e7eb',
    robeStyle: false,
    heavyPlate: true,
  },
  PALADIN: {
    outline: '#1a140c',
    skin: '#ebb48c',
    skinShadow: '#c4835a',
    hair: '#d9960a',
    hairHi: '#fde047',
    armorMain: '#d6dce6',
    armorMid: '#94a3b8',
    armorDark: '#475569',
    trim: '#f59e0b',
    accent: '#1d4ed8',
    cloakMain: '#1d4ed8',
    cloakDark: '#172554',
    cloakHi: '#3b82f6',
    cloakTrim: '#facc15',
    boot: '#64748b',
    bootHi: '#e2e8f0',
    eye: '#38bdf8',
    robeStyle: false,
    heavyPlate: true,
  },
  DK: {
    outline: '#0c101a',
    skin: '#b8c4d4',
    skinShadow: '#7b8da6',
    hair: '#1e293b',
    hairHi: '#475569',
    armorMain: '#2e364a',
    armorMid: '#1e2433',
    armorDark: '#0f131c',
    trim: '#38bdf8',
    accent: '#991b1b',
    cloakMain: '#3b1c4a',
    cloakDark: '#220e2c',
    cloakHi: '#58296e',
    cloakTrim: '#38bdf8',
    boot: '#141824',
    bootHi: '#334155',
    eye: '#38bdf8',
    robeStyle: false,
    heavyPlate: true,
  },
  HUNTER: {
    outline: '#131a10',
    skin: '#f6cca9',
    skinShadow: '#cf9b74',
    hair: '#5c3a1e',
    hairHi: '#8a5a32',
    armorMain: '#3f6234',
    armorMid: '#2c4724',
    armorDark: '#1c2e16',
    trim: '#d6c29f',
    accent: '#b45309',
    cloakMain: '#4d3b22',
    cloakDark: '#302413',
    cloakHi: '#735935',
    cloakTrim: '#aad372',
    boot: '#452b17',
    bootHi: '#754b2a',
    eye: '#bef264',
    robeStyle: false,
    heavyPlate: false,
  },
  ROGUE: {
    outline: '#0d0d12',
    skin: '#f2c8a6',
    skinShadow: '#c79773',
    hair: '#18181b',
    hairHi: '#3f3f46',
    armorMain: '#27272a',
    armorMid: '#18181b',
    armorDark: '#09090b',
    trim: '#a1a1aa',
    accent: '#dc2626',
    cloakMain: '#3f1d24',
    cloakDark: '#240f13',
    cloakHi: '#6b2c38',
    cloakTrim: '#ef4444',
    boot: '#18181b',
    bootHi: '#3f3f46',
    eye: '#fde047',
    robeStyle: false,
    heavyPlate: false,
  },
  SHAMAN: {
    outline: '#0d1522',
    skin: '#e0b892',
    skinShadow: '#b3865f',
    hair: '#1e293b',
    hairHi: '#475569',
    armorMain: '#1e4e8c',
    armorMid: '#153766',
    armorDark: '#0d2240',
    trim: '#38bdf8',
    accent: '#d97706',
    cloakMain: '#1e3a5f',
    cloakDark: '#10233d',
    cloakHi: '#2b5891',
    cloakTrim: '#7dd3fc',
    boot: '#3b2616',
    bootHi: '#634127',
    eye: '#7dd3fc',
    robeStyle: true,
    heavyPlate: false,
  },
  DRUID: {
    outline: '#111a14',
    skin: '#fbd5b5',
    skinShadow: '#dfa983',
    hair: '#1d3b2f',
    hairHi: '#34d399',
    armorMain: '#3b6e47',
    armorMid: '#2e5939',
    armorDark: '#1b3622',
    trim: '#f59e0b',
    accent: '#4ade80',
    cloakMain: '#1d5c3e',
    cloakDark: '#123d29',
    cloakHi: '#2f855a',
    cloakTrim: '#eab308',
    boot: '#452815',
    bootHi: '#784824',
    eye: '#fde047',
    robeStyle: true,
    heavyPlate: false,
  },
  PRIEST: {
    outline: '#1c1926',
    skin: '#fde2cc',
    skinShadow: '#d9ae8c',
    hair: '#f1f5f9',
    hairHi: '#ffffff',
    armorMain: '#f1f5f9',
    armorMid: '#cbd5e1',
    armorDark: '#94a3b8',
    trim: '#f59e0b',
    accent: '#38bdf8',
    cloakMain: '#e2e8f0',
    cloakDark: '#94a3b8',
    cloakHi: '#ffffff',
    cloakTrim: '#fbbf24',
    boot: '#64748b',
    bootHi: '#cbd5e1',
    eye: '#fef08a',
    robeStyle: true,
    heavyPlate: false,
  },
  MAGE: {
    outline: '#0e1326',
    skin: '#fbd8bc',
    skinShadow: '#d4a37d',
    hair: '#cbd5e1',
    hairHi: '#f8fafc',
    armorMain: '#1d4ed8',
    armorMid: '#1e40af',
    armorDark: '#172554',
    trim: '#38bdf8',
    accent: '#c084fc',
    cloakMain: '#312e81',
    cloakDark: '#1e1b4b',
    cloakHi: '#4f46e5',
    cloakTrim: '#7dd3fc',
    boot: '#1e293b',
    bootHi: '#475569',
    eye: '#7dd3fc',
    robeStyle: true,
    heavyPlate: false,
  },
  WARLOCK: {
    outline: '#140c1f',
    skin: '#d9c6d6',
    skinShadow: '#a68fa3',
    hair: '#1f1229',
    hairHi: '#4c1d95',
    armorMain: '#4c1d95',
    armorMid: '#3b0764',
    armorDark: '#1e0836',
    trim: '#a855f7',
    accent: '#4ade80',
    cloakMain: '#581c3a',
    cloakDark: '#360d22',
    cloakHi: '#832956',
    cloakTrim: '#4ade80',
    boot: '#1c1324',
    bootHi: '#3f2a52',
    eye: '#4ade80',
    robeStyle: true,
    heavyPlate: false,
  },
};

export interface ClassPixelDrawOpts {
  classId: WowClassId;
  rad: number;
  action: PixelAction;
  timeMs: number;
  layers?: Partial<PixelLayerFlags>;
  scale?: number;
}

/** 渲染 64×80 方案一细颗粒像素纸娃娃（全 10 职业 + 连续 360° 朝向过渡） */
export interface HandAnchor {
  shoulderX: number;
  shoulderY: number;
  handX: number;
  handY: number;
  depth: number;
  isFront: boolean;
  tiltX: number;
}

export interface ClassHandRig {
  main: HandAnchor;
  off: HandAnchor;
}

/**
 * 统一计算 3D 圆柱投影下的主手/副手肩部与握持手锚点、前后深度及武器倾角。
 * 手臂、手掌与武器/副手严格复用同一套锚点，保证旋转与动作完全同步。
 */
export function computeClassHandRig(params: {
  midX: number;
  bw: number;
  bob: number;
  cos: number;
  sin: number;
  stepPhase: number;
  casting: boolean;
}): ClassHandRig {
  const { midX, bw, bob, cos, sin, stepPhase, casting } = params;
  const castLift = casting ? -5 : 0;
  const shoulderOffset = Math.max(6, bw * 0.5 + 1);
  const swingY = Math.round(stepPhase * 2);

  const mainDepth = sin * 6 + cos * 15;
  const offDepth = sin * 5 - cos * 15;

  return {
    main: {
      shoulderX: Math.round(midX + cos * 3 - sin * shoulderOffset),
      shoulderY: 39 + bob + Math.round(stepPhase * 1.2) + castLift,
      handX: Math.round(midX + cos * 6 - sin * 15),
      handY: 48 + bob + swingY + castLift,
      depth: mainDepth,
      isFront: mainDepth >= -2,
      tiltX: Math.round(cos * 4 - sin * 2),
    },
    off: {
      shoulderX: Math.round(midX + cos * 2 + sin * shoulderOffset),
      shoulderY: 39 + bob - Math.round(stepPhase * 1.2) + castLift,
      handX: Math.round(midX + cos * 5 + sin * 15),
      handY: 48 + bob - swingY + castLift,
      depth: offDepth,
      isFront: offDepth >= -2,
      tiltX: Math.round(cos * 4 + sin * 2),
    },
  };
}

function drawArmAndHand(
  b: PixelBuffer,
  anchor: HandAnchor,
  pal: ClassPalette,
  isMain: boolean
) {
  const sleeveColor = isMain ? pal.armorMid : pal.armorDark;
  const handColor = pal.heavyPlate
    ? isMain
      ? pal.armorMain
      : pal.armorMid
    : isMain
      ? pal.skin
      : pal.skinShadow;
  b.line(anchor.shoulderX, anchor.shoulderY, anchor.handX, anchor.handY - 1, sleeveColor, 4);
  b.rect(anchor.handX - 2, anchor.handY - 2, 4, 4, handColor);
}

/** 64×80 英雄纸娃娃脚部中点相对绘制中心 cy 的每倍缩放偏移（脚底阴影 y=71，精灵中心 y=40，offsetY=-4/1.5*scale） */
export const WOW_CLASS_FEET_Y_OFFSET_PER_SCALE = 71 - 40 - 4 / 1.5;

export function renderWowClassPixel64(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: ClassPixelDrawOpts
) {
  const pal = PALETTES[opts.classId];
  const meta = WOW_CLASSES_META.find((m) => m.id === opts.classId)!;
  const layers: PixelLayerFlags = { ...DEFAULT_PIXEL_LAYERS, ...opts.layers };

  const moving = opts.action === 'move';
  const casting = opts.action === 'cast';
  const hitting = opts.action === 'hit';
  const scale = opts.scale ?? 1.5;

  if (layers.ring) {
    drawFacingRing2D(
      ctx,
      cx,
      cy + 31 * scale,
      23 * scale,
      9.5 * scale,
      opts.rad,
      meta.classColor,
      false,
      casting,
      opts.timeMs
    );
  }

  const W = 64;
  const H = 80;
  const midX = 32;
  const qSpec = resolveGraphicsQualitySpec();
  const yawBuckets = qSpec.characterYawBuckets;
  const yawBucket = computeYawBucket(opts.rad, yawBuckets);
  // 使用桶中心角计算统一姿态，防止同一朝向桶因不同边界角度首次命中缓存而出现正/反两张脸闪烁
  const bucketRad = (yawBucket / yawBuckets) * Math.PI * 2 - Math.PI;
  const { pose, cos, sin, isBack, cloakFront } = getContinuousPose(bucketRad);
  const animStepMs = qSpec.characterAnimStepMs;
  const animBucketCount = animStepMs <= 50 ? 24 : 12;
  const animBucket = computeAnimBucket(opts.timeMs, animStepMs, animBucketCount);
  const bucketTimeMs = animBucket * animStepMs;
  const layerMask = `${layers.shadow ? 1 : 0}${layers.ring ? 1 : 0}${layers.cloak ? 1 : 0}${layers.body ? 1 : 0}${layers.head ? 1 : 0}${layers.weapon ? 1 : 0}`;
  const variantKey = `a:${opts.action}|l:${layerMask}|y${qSpec.characterYawBuckets}`;

  displayBucketedSprite({
    ctx,
    cx,
    cy,
    width: W,
    height: H,
    scale,
    offsetY: -4 * (scale / 1.5),
    namespace: 'wow_class',
    modelId: opts.classId,
    modelVersion: 'class-v2',
    variantKey,
    yawBucket,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const stepPhase = moving ? Math.sin(bTimeMs * 0.013) : 0;
      const bob = moving ? -Math.abs(Math.round(stepPhase * 2)) : Math.round(Math.sin(bTimeMs * 0.004) * 1);
      const castPulse = casting ? Math.sin(bTimeMs * 0.014) : 0;

      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const octx = out.getContext('2d')!;
      octx.imageSmoothingEnabled = false;

      if (layers.shadow) {
        const sb = makePixBuf(W, H);
        sb.ellipse(midX, 71, 14, 4.2, 'rgba(0,0,0,0.34)');
        octx.drawImage(sb.canvas, 0, 0);
      }

      const b = makePixBuf(W, H);

  const drawCloak = () => {
    if (!layers.cloak) return;
    const flutter = stepPhase * 1.6;
    const sideNarrow = 1 - pose.sideFactor * 0.22;
    const topHalf = (pal.heavyPlate ? 7.2 : 6.6) * pose.shoulderScale * sideNarrow;
    const botHalf = 11.4 * pose.shoulderScale * (1 - pose.sideFactor * 0.14);
    for (let y = 36; y <= 65; y++) {
      const t = (y - 36) / 29;
      const half = Math.max(4, Math.round(topHalf + (botHalf - topHalf) * t));
      // 顶部紧贴双肩居中，随下摆自然向背侧飘移，避免斜向(NW/NE/SE/SW)单侧超出肩膀
      const trailX = -cos * 4.2 * t;
      const rx = Math.round(midX + trailX + flutter * t);
      b.hline(rx - half, rx + half, y + bob, pal.cloakMain);
      b.rect(rx - half + 1, y + bob, 2, 1, pal.cloakDark);
      b.rect(rx + half - 2, y + bob, 2, 1, pal.cloakDark);
      if (y < 62) b.rect(rx - 1, y + bob, 3, 1, pal.cloakHi);
    }
    const botX = Math.round(midX - cos * 4.2 + flutter);
    const trimHalf = Math.max(4, Math.round(botHalf) - 1);
    b.hline(botX - trimHalf, botX + trimHalf, 64 + bob, pal.cloakTrim);
    b.hline(botX - Math.max(3, trimHalf - 1), botX + Math.max(3, trimHalf - 1), 65 + bob, pal.cloakDark);

    // 圣骑士皇家蓝金披风：金边肩扣、背徽与双层金饰下摆
    if (opts.classId === 'PALADIN') {
      b.hline(botX - trimHalf, botX + trimHalf, 62 + bob, '#f59e0b');
      b.hline(botX - trimHalf, botX + trimHalf, 63 + bob, '#fde047');
      if (isBack) {
        const cxCloak = Math.round(midX - cos * 2.2 + flutter * 0.45);
        b.rect(cxCloak - 1, 43 + bob, 3, 12, '#facc15');
        b.hline(cxCloak - 4, cxCloak + 4, 46 + bob, '#fde047');
        b.px(cxCloak, 46 + bob, '#38bdf8');
      }
    }

    // 猎人背箭袋细节
    if (opts.classId === 'HUNTER' && isBack) {
      b.line(midX - 6, 36 + bob, midX + 5, 55 + bob, '#78350f', 3);
      b.px(midX - 7, 34 + bob, '#f8fafc');
      b.px(midX - 5, 33 + bob, '#ef4444');
      b.px(midX - 3, 34 + bob, '#f8fafc');
    }
  };

  const drawShoulders = (bw: number) => {
    const leftScale = 1 - cos * 0.17;
    const rightScale = 1 + cos * 0.17;
    const lX = midX - bw / 2 - 2;
    const rX = midX + bw / 2 + 2;
    const rxBase = pal.heavyPlate ? 6.2 : 5.2;
    const ryBase = pal.heavyPlate ? 4.8 : 4.1;

    for (const [sx, sc, side] of [
      [lX, leftScale, -1],
      [rX, rightScale, 1],
    ] as const) {
      b.ellipse(sx, 37 + bob, rxBase * sc, ryBase, pal.armorDark);
      b.ellipse(sx, 36 + bob, (rxBase - 1.2) * sc, ryBase - 1, pal.armorMain);
      b.ellipse(sx, 35 + bob, Math.max(2, (rxBase - 2.6) * sc), 2, pal.trim);

      if (opts.classId === 'WARRIOR') {
        // 宽大凸起哑光暗银/炭灰板甲肩甲、战损划痕、甲缝积灰、皮质绑带与硬侧光阴影
        const wRx = (rxBase + 2.4) * sc;
        const wRy = ryBase + 1.5;
        b.ellipse(sx, 36.5 + bob, wRx, wRy, '#191b1f');
        b.ellipse(sx, 35.5 + bob, Math.max(2, wRx - 1.2), Math.max(1.5, wRy - 0.8), '#3b3f46');
        b.ellipse(sx - 1.5, 34.5 + bob, Math.max(1.5, wRx - 2.6), Math.max(1.2, wRy - 1.8), '#7a808a');
        b.hline(sx - Math.round(wRx - 1), sx + Math.round(wRx - 1), 38 + bob, '#57534e'); // 甲缝积灰
        b.hline(sx - Math.round(wRx - 1), sx + Math.round(wRx - 1), 40 + bob, '#5c3a28'); // 皮质绑带
        b.line(sx - 3, 34 + bob, sx + 1, 36 + bob, '#9ca3af', 1); // 战损划痕
        b.line(sx + 2, 35 + bob, sx + 5, 37 + bob, '#141619', 1); // 侧光硬阴影/划痕
        b.px(sx + side * 2, 39 + bob, '#9c3d35'); // 铁锈红点缀
      } else if (opts.classId === 'PALADIN') {
        // 圣骑士黄金翼饰
        b.line(sx, 35 + bob, sx + side * 5, 29 + bob, '#fde047', 2);
      } else if (opts.classId === 'DK') {
        // 死骑冰蓝符文尖角
        b.line(sx, 34 + bob, sx + side * 4, 29 + bob, '#38bdf8', 2);
      } else if (opts.classId === 'PRIEST') {
        // 牧师小羽翼
        b.line(sx, 35 + bob, sx + side * 5, 31 + bob, '#ffffff', 2);
        b.line(sx, 37 + bob, sx + side * 5, 34 + bob, '#fde047', 1);
      } else if (opts.classId === 'WARLOCK') {
        // 术士恶魔尖刺 + 邪能绿点
        b.line(sx, 34 + bob, sx + side * 4, 29 + bob, '#a855f7', 2);
        b.rect(sx - 1, 35 + bob, 2, 2, '#4ade80');
      } else if (opts.classId === 'SHAMAN') {
        // 萨满雷电蓝辉
        b.rect(sx - 1, 35 + bob, 2, 2, '#7dd3fc');
      } else if (opts.classId === 'DRUID') {
        // 德鲁伊森林嫩叶
        b.rect(sx - 1, 35 + bob, 3, 2, '#4ade80');
      }
    }
  };

  const drawBody = () => {
    if (!layers.body) return;
    const stride = Math.round(stepPhase * 3.5);
    const legSpread = Math.round(4.5 * (1 - pose.sideFactor * 0.65));
    const lx = midX - legSpread - 2 + Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const rx = midX + legSpread - 2 - Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const ly = 62 + (stride > 0 ? -1 : 0);
    const ry = 62 + (stride < 0 ? -1 : 0);

    // 战靴
    b.rect(lx, ly + 2, 5, 7, pal.boot);
    b.rect(rx, ry + 2, 5, 7, pal.boot);
    b.rect(lx + 1, ly + 3, 2, 2, pal.bootHi);
    b.rect(rx + 1, ry + 3, 2, 2, pal.bootHi);
    b.hline(lx, lx + 4, ly + 2, pal.trim);
    b.hline(rx, rx + 4, ry + 2, pal.trim);

    // 下摆（法袍 vs 战裙/护腿）
    if (pal.robeStyle) {
      for (let y = 48; y <= 64; y++) {
        const t = (y - 48) / 16;
        const half = Math.round((8.5 + t * 4.2) * pose.shoulderScale);
        b.hline(midX - half, midX + half, y + bob, pal.armorMid);
        b.rect(midX - half, y + bob, 2, 1, pal.armorDark);
        b.rect(midX + half - 2, y + bob, 3, 1, pal.armorDark);
      }
      b.hline(midX - 11, midX + 11, 63 + bob, pal.trim);
      b.hline(midX - 10, midX + 10, 64 + bob, pal.accent);
    } else {
      // 护腿 + 战裙
      b.rect(lx, 54 + bob, 5, 9, pal.armorDark);
      b.rect(rx, 54 + bob, 5, 9, pal.armorDark);
      if (opts.classId === 'WARRIOR') {
        // 战士厚重腿甲、棕粉色衣料下摆、皮质绑带与甲缝积灰
        b.rect(lx, 54 + bob, 5, 9, '#2b2e33');
        b.rect(rx, 54 + bob, 5, 9, '#1b1d21');
        b.rect(lx - 1, 50 + bob, 5, 4, '#b88b82');
        b.rect(rx, 50 + bob, 5, 4, '#966b64');
        b.hline(lx, lx + 4, 57 + bob, '#5c3a28');
        b.hline(rx, rx + 4, 58 + bob, '#5c3a28');
        b.px(lx + 1, 55 + bob, '#8c8f96');
        b.px(rx + 2, 56 + bob, '#57534e');
        b.px(lx + 2, 60 + bob, '#8c3732');
      }
      if (opts.classId === 'SHAMAN') {
        // 萨满深蓝鞣制兽皮护腿、粗麻编绳与粗糙皮靴绑带
        b.rect(lx, 54 + bob, 5, 9, '#122e54');
        b.rect(rx, 54 + bob, 5, 9, '#0b1c36');
        b.hline(lx, lx + 4, 57 + bob, '#9c7853'); // 粗麻编绳
        b.hline(rx, rx + 4, 58 + bob, '#9c7853');
        b.hline(lx, lx + 4, 62 + bob, '#8a5d3b'); // 粗糙皮靴绑带
        b.hline(rx, rx + 4, 62 + bob, '#8a5d3b');
        b.px(lx + 1, 55 + bob, '#7dd3fc');
      }
      const tabHalf = Math.round(7.5 * pose.shoulderScale);
      b.rect(midX - tabHalf, 49 + bob, tabHalf * 2, 9, opts.classId === 'WARRIOR' ? '#8c3732' : pal.armorMid);
      if (!isBack) {
        const fx = Math.round(midX + cos * 3);
        if (opts.classId === 'PALADIN') {
          // 皇家蓝金战袍前摆（深蓝主布 + 金边 + 圣光竖纹）
          b.rect(fx - 4, 49 + bob, 8, 12, '#1d4ed8');
          b.rect(fx - 4, 49 + bob, 1, 12, '#facc15');
          b.rect(fx + 3, 49 + bob, 1, 12, '#facc15');
          b.rect(fx - 1, 51 + bob, 2, 8, '#fde047');
          b.hline(fx - 4, fx + 3, 60 + bob, '#f59e0b');
        } else if (opts.classId === 'WARRIOR') {
          // 棕粉色战裙前摆 + 皮质绑带与铁锈红饰边
          b.rect(fx - 2, 50 + bob, 4, 11, '#b88b82');
          b.hline(fx - 2, fx + 1, 54 + bob, '#5c3a28');
          b.hline(fx - 2, fx + 1, 60 + bob, '#8c3732');
        } else {
          b.rect(fx - 2, 50 + bob, 4, 11, pal.accent);
          b.hline(fx - 2, fx + 1, 60 + bob, pal.trim);
        }
      }
    }

    // 胸甲（战士身躯宽厚紧实、棕粉色内衬与多层哑光板甲片）
    const wBw = opts.classId === 'WARRIOR' ? Math.round(21 * pose.shoulderScale) : 0;
    const bw = opts.classId === 'WARRIOR' ? wBw : Math.round((pal.heavyPlate ? 18 : 16) * pose.shoulderScale);
    b.rect(midX - bw / 2, 36 + bob, bw, 13, pal.armorMain);
    b.rect(midX - bw / 2, 36 + bob, 3, 13, pal.armorMid);
    b.rect(midX + bw / 2 - 3, 36 + bob, 3, 13, pal.armorDark);
    if (opts.classId === 'WARRIOR') {
      // 棕粉色衣领/内衬 + 炭灰/暗银厚重板甲分层 + 甲缝积灰与战损划痕
      b.hline(midX - 4, midX + 4, 36 + bob, '#b88b82');
      b.hline(midX - bw / 2 + 1, midX + bw / 2 - 1, 39 + bob, '#57534e'); // 甲缝积灰
      b.hline(midX - bw / 2 + 1, midX + bw / 2 - 1, 43 + bob, '#181a1f');
      b.hline(midX - bw / 2 + 1, midX + bw / 2 - 1, 46 + bob, '#8c3732'); // 铁锈红甲缘
    }

    // 胸甲纹饰（随 cos 偏置）
    if (!isBack) {
      const fx = Math.round(midX + cos * 3.5);
      if (opts.classId === 'PALADIN') {
        // 圣骑士皇家蓝金胸甲战袍 + 黄金圣徽
        b.rect(fx - 4, 37 + bob, 8, 10, '#1d4ed8');
        b.rect(fx - 4, 37 + bob, 1, 10, '#f59e0b');
        b.rect(fx + 3, 37 + bob, 1, 10, '#f59e0b');
        b.rect(fx - 1, 39 + bob, 2, 6, '#fde047');
        b.hline(fx - 3, fx + 2, 41 + bob, '#fde047');
        b.px(fx, 41 + bob, '#38bdf8');
      } else {
        b.rect(fx - 2, 38 + bob, 4, 8, pal.armorDark);
        b.rect(fx - 1, 40 + bob, 2, 3, pal.accent);
        b.rect(fx - 1, 44 + bob, 2, 2, pal.trim);
        if (opts.classId === 'WARRIOR') {
          // 战士胸甲咬合甲缝积灰、战损划痕、暗银反光与铁锈红点缀
          b.hline(fx - 6, fx + 5, 41 + bob, '#57534e');
          b.line(fx - 6, 38 + bob, fx - 2, 40 + bob, '#8c929c', 1); // 战损划痕
          b.line(fx + 2, 39 + bob, fx + 5, 41 + bob, '#141619', 1); // 暗沟划痕
          b.px(fx - 4, 43 + bob, '#8c3732'); // 铁锈红
          b.px(fx + 3, 44 + bob, '#5c3a28'); // 皮质扣点
        }
      }
    }

    // 盗贼标志性血红围巾
    if (opts.classId === 'ROGUE') {
      b.rect(midX - bw / 2, 34 + bob, bw, 4, '#dc2626');
      b.rect(midX + Math.round(-cos * 5), 36 + bob, 4, 8, '#991b1b');
    }

    // 腰带与腰间挂件（磨刀石、匕首、水囊与绷带小包）
    b.rect(midX - bw / 2 - 1, 47 + bob, bw + 2, 4, pal.armorDark);
    b.hline(midX - bw / 2, midX + bw / 2, 47 + bob, pal.trim);
    b.rect(midX - 2 + Math.round(cos * 3), 47 + bob, 4, 4, pal.accent);
    if (opts.classId === 'WARRIOR') {
      const gearX = Math.round(midX - sin * (bw / 2 + 1));
      const gearY = 50 + bob + (moving ? Math.round(stepPhase * 1.5) : 0);
      b.rect(gearX - 1, gearY, 2, 4, '#5c3a28'); // 皮质绑带垂坠
      b.px(gearX + 2, gearY + 1, '#8c3732'); // 铁锈红挂饰
      b.px(gearX + 2, gearY + 3, '#b88b82'); // 棕粉色布袋
      // 颈间兽牙挂饰（胸前/领口下方）
      if (!isBack) {
        const fangX = Math.round(midX + cos * 3);
        const fangY = 36 + bob;
        b.line(fangX - 3, fangY - 2, fangX, fangY + 2, '#5c3a28', 1);
        b.line(fangX + 3, fangY - 2, fangX, fangY + 2, '#5c3a28', 1);
        b.rect(fangX - 1, fangY + 1, 3, 4, '#d6cfc2');
        b.px(fangX, fangY + 5, '#a89f91');
      }
    }

    // 职业大肩甲
    drawShoulders(bw);
  };

  const drawHead = () => {
    if (!layers.head) return;
    const hy = bob;
    const ex = pose.eyeBiasX * 0.85;
    b.rect(midX - 3, 32 + hy, 6, 4, pal.skinShadow);

    // 头部基底（战士半露下颌与短寸黑发/浅疤；萨满露面部图腾油彩、獠牙微露与蓬松灰黑粗发；圣骑士露暖肤俊容与金色皇子长发）
    const isFullHelm =
      opts.classId === 'DK';

    b.ellipse(midX, 23 + hy, 10.5, 10, isFullHelm ? pal.armorDark : pal.skin);
    if (opts.classId === 'WARRIOR') {
      // 半露下颌轮廓 + 短寸黑发 + 哑光暗银额甲与浅疤
      b.hline(midX - 6, midX + 6, 32 + hy, pal.skinShadow);
      b.ellipse(midX, 15.5 + hy, 10.8, 5.2, pal.hair);
      b.hline(midX - 7, midX + 7, 13 + hy, pal.hairHi);
      b.hline(midX - 9, midX + 9, 17 + hy, '#6e737d'); // 哑光暗银额箍
      if (!isBack && pose.faceAlpha > 0.25) {
        // 面部浅疤（仅在脸部区域内绘制，不越界到边缘之外）
        const sx = Math.max(-5, Math.min(4, Math.round(ex)));
        b.line(midX - 4 + sx, 25 + hy, midX - 2 + sx, 27 + hy, '#b57b65', 1);
        b.px(midX - 3 + sx, 26 + hy, '#f0cbb8');
      }
    } else if (opts.classId === 'SHAMAN') {
      // 萨满面部图腾油彩、肃穆眉眼与獠牙微露
      b.hline(midX - 6, midX + 6, 32 + hy, pal.skinShadow);
      if (!isBack && pose.faceAlpha > 0.25) {
        const sx = Math.max(-5, Math.min(4, Math.round(ex)));
        // 面部图腾油彩（深蓝与淡蓝元素纹路）
        b.px(midX - 6 + sx, 24 + hy, '#1d4ed8');
        b.px(midX - 5 + sx, 25 + hy, '#7dd3fc');
        b.px(midX + 5 + sx, 24 + hy, '#1d4ed8');
        b.px(midX + 4 + sx, 25 + hy, '#7dd3fc');
        b.hline(midX - 2 + sx, midX + 1 + sx, 27 + hy, '#6e472b');
        // 獠牙微露
        b.px(midX - 3 + sx, 28 + hy, '#f5f2eb');
        b.px(midX + 2 + sx, 28 + hy, '#f5f2eb');
      }
    } else if (!isFullHelm) {
      b.hline(midX - 6, midX + 6, 32 + hy, pal.skinShadow);
      if (opts.classId === 'PALADIN' && pose.faceAlpha > 0.25) {
        // 暖色下颌立体阴影与淡腮红，消除苍白感
        b.hline(midX - 5, midX + 5, 31 + hy, pal.skinShadow);
        b.px(midX - 7 + ex, 25 + hy, '#dfa07a');
        b.px(midX + 6 + ex, 25 + hy, '#dfa07a');
      }
    }

    // 背面/侧面发丝或头盔后甲
    b.rect(midX - 11, 17 + hy, 3, 14, isFullHelm ? pal.armorDark : pal.hair);
    b.rect(midX + 8, 17 + hy, 3, 14, isFullHelm ? pal.armorDark : pal.hair);
    if (opts.classId === 'PALADIN') {
      // 皇子及肩金色长发垂鬓与高光
      b.rect(midX - 12, 18 + hy, 3, 17, pal.hair);
      b.rect(midX + 9, 18 + hy, 3, 17, pal.hair);
      b.rect(midX - 11, 20 + hy, 1, 11, pal.hairHi);
      b.rect(midX + 10, 20 + hy, 1, 11, pal.hairHi);
    }

    if (pose.faceAlpha > 0.08) {
      // 盗贼面罩
      if (opts.classId === 'ROGUE') {
        b.rect(midX - 9, 24 + hy, 18, 9, '#18181b');
      }
      // 眼睛
      b.rect(midX - 6 + ex, 21 + hy, 4, 3, '#111827');
      b.rect(midX + 2 + ex, 21 + hy, 4, 3, '#111827');
      b.rect(midX - 5 + ex, 22 + hy, 2, 2, pal.eye);
      b.rect(midX + 3 + ex, 22 + hy, 2, 2, pal.eye);
      if (pose.faceAlpha > 0.5) {
        b.px(midX - 5 + ex, 21 + hy, '#ffffff');
        b.px(midX + 3 + ex, 21 + hy, '#ffffff');
        if (!isFullHelm && opts.classId !== 'ROGUE') {
          b.hline(midX - 2 + ex, midX + 1 + ex, 28 + hy, '#b87660');
        }
      }
      if (!isFullHelm) {
        b.ellipse(midX, 14 + hy, 11.2, 5.2, pal.hair);
        b.hline(midX - 6, midX + 6, 11 + hy, pal.hairHi);
      }
    } else {
      b.ellipse(midX, 21 + hy, 11.2, 10.8, isFullHelm ? pal.armorDark : pal.hair);
      b.hline(midX - 6, midX + 6, 12 + hy, isFullHelm ? pal.trim : pal.hairHi);
    }

    // 职业专属头盔 / 头冠 / 兜帽
    drawClassHeadgear(b, opts.classId, midX, hy, ex, cos, pose.sideFactor, isBack, pal);
  };

  // 真 3D 圆柱投影手部与武器统一锚点（手臂、手掌与武器共用同一套计算）
  const torsoBw =
    opts.classId === 'WARRIOR'
      ? Math.round(21 * pose.shoulderScale)
      : Math.round((pal.heavyPlate ? 18 : 16) * pose.shoulderScale);
  const handRig = computeClassHandRig({
    midX,
    bw: torsoBw,
    bob,
    cos,
    sin,
    stepPhase,
    casting,
  });

  const drawMainWpn = () => {
    if (layers.body) {
      drawArmAndHand(b, handRig.main, pal, true);
    }
    if (!layers.weapon) return;
    drawClassMainWeapon(b, opts.classId, handRig.main, cos, casting, castPulse, bTimeMs);
  };

  const drawOffWpn = () => {
    if (layers.body) {
      drawArmAndHand(b, handRig.off, pal, false);
    }
    if (!layers.weapon) return;
    drawClassOffhand(b, opts.classId, handRig.off, cos, pal);
  };

  // 按真实前后深度分层合成
  if (!handRig.main.isFront) drawMainWpn();
  if (!handRig.off.isFront) drawOffWpn();
  if (!cloakFront) drawCloak();
  drawBody();
  if (cloakFront) drawCloak();
  drawHead();
  if (handRig.off.isFront) drawOffWpn();
  if (handRig.main.isFront) drawMainWpn();

  const outlined = applyPixelOutline(b.canvas, pal.outline);
  octx.drawImage(outlined, 0, 0);

  if (hitting) {
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = 'rgba(255, 105, 105, 0.45)';
    octx.fillRect(0, 0, W, H);
    octx.globalCompositeOperation = 'source-over';
  }

      return out;
    },
  });
}

function drawClassHeadgear(
  b: PixelBuffer,
  classId: WowClassId,
  midX: number,
  hy: number,
  ex: number,
  cos: number,
  sideFactor: number,
  isBack: boolean,
  pal: ClassPalette
) {
  const span = Math.max(5, Math.round(10 * (1 - sideFactor * 0.4)));
  const shift = Math.round(cos * 2);

  switch (classId) {
    case 'WARRIOR':
      // 战士短寸黑发与半露下颌：仅保留顶部/侧后哑光金属额带与暗铁饰件，不遮挡下颌与眼神
      b.hline(midX - 8, midX + 8, 16 + hy, pal.hair);
      b.rect(midX - 2, 14 + hy, 4, 3, '#8c3732'); // 铁锈红额饰
      break;

    case 'PALADIN':
      // 皇子金色蓬松刘海 + 皇家黄金王冠 + 蓝宝石额徽
      if (!isBack) {
        // 金色斜分刘海，增强贵气与立体感
        b.hline(midX - 9, midX + 9, 16 + hy, pal.hair);
        b.rect(midX - 8 + Math.round(ex * 0.4), 16 + hy, 5, 3, pal.hairHi);
        b.rect(midX + 2 + Math.round(ex * 0.4), 16 + hy, 5, 2, pal.hair);
        // 剑眉
        b.hline(midX - 6 + ex, midX - 3 + ex, 19 + hy, '#92400e');
        b.hline(midX + 2 + ex, midX + 5 + ex, 19 + hy, '#92400e');
      } else {
        // 背面金色披肩长发层次
        b.rect(midX - 10, 25 + hy, 20, 10, pal.hair);
        b.hline(midX - 8, midX + 8, 28 + hy, pal.hairHi);
        b.hline(midX - 9, midX + 9, 34 + hy, '#b45309');
      }
      // 精致皇家金冠（环箍 + 三峰尖冠 + 蓝宝石）
      b.hline(midX - 10, midX + 10, 13 + hy, '#d97706');
      b.hline(midX - 9, midX + 9, 12 + hy, '#fde047');
      b.rect(midX - 8, 9 + hy, 3, 4, '#facc15');
      b.rect(midX - 2, 7 + hy, 4, 6, '#fde047');
      b.rect(midX + 5, 9 + hy, 3, 4, '#facc15');
      b.px(midX, 7 + hy, '#ffffff');
      if (!isBack) {
        b.rect(midX - 1 + Math.round(ex * 0.6), 11 + hy, 3, 3, '#1d4ed8');
        b.px(midX + Math.round(ex * 0.6), 12 + hy, '#60a5fa');
      }
      break;

    case 'DK':
      // 巫妖王风格冰冠双角
      b.hline(midX - 10, midX + 10, 14 + hy, '#38bdf8');
      b.line(midX - span + shift, 14 + hy, midX - span - 5 + shift, 3 + hy, '#475569', 2);
      b.line(midX + span + shift, 14 + hy, midX + span + 5 + shift, 3 + hy, '#475569', 2);
      b.rect(midX - 2, 8 + hy, 4, 5, '#38bdf8');
      break;

    case 'HUNTER':
      // 游侠尖顶兜帽 + 额头护目镜
      b.ellipse(midX, 13 + hy, 12, 5.5, '#2c4724');
      b.rect(midX - 6, 8 + hy, 12, 4, '#3f6234');
      if (!isBack) {
        b.rect(midX - 7 + Math.round(ex * 0.7), 14 + hy, 5, 4, '#b45309');
        b.rect(midX + 2 + Math.round(ex * 0.7), 14 + hy, 5, 4, '#b45309');
        b.rect(midX - 6 + Math.round(ex * 0.7), 15 + hy, 3, 2, '#bef264');
        b.rect(midX + 3 + Math.round(ex * 0.7), 15 + hy, 3, 2, '#bef264');
      }
      break;

    case 'ROGUE':
      // 暗影刺客兜帽
      b.ellipse(midX, 13 + hy, 12, 6, '#18181b');
      b.hline(midX - 9, midX + 9, 16 + hy, '#dc2626');
      break;

    case 'SHAMAN':
      // 蓬松灰黑粗发 + 风化木纹饰与淡蓝元素微光
      b.ellipse(midX, 13.5 + hy, 12.2, 5.8, pal.hair);
      b.rect(midX - 12, 14 + hy, 4, 8, pal.hair);
      b.rect(midX + 8, 14 + hy, 4, 8, pal.hair);
      b.hline(midX - 9, midX + 9, 11 + hy, pal.hairHi);
      b.hline(midX - 8, midX + 8, 15 + hy, '#8c6a46'); // 风化木纹饰额带
      if (!isBack) {
        b.hline(midX - 6 + Math.round(ex), midX - 3 + Math.round(ex), 19 + hy, pal.hair); // 肃穆眉线
        b.hline(midX + 2 + Math.round(ex), midX + 5 + Math.round(ex), 19 + hy, pal.hair);
        b.px(midX - 10, 10 + hy, '#bae6fd'); // 悬浮淡蓝色元素微光
        b.px(midX + 10, 11 + hy, '#bae6fd');
      }
      break;

    case 'DRUID':
      // 精灵尖耳 + 鹿角头冠
      if (cos > -0.85) b.rect(midX - 13, 21 + hy, 3, 2, pal.skin);
      if (cos < 0.85) b.rect(midX + 10, 21 + hy, 3, 2, pal.skin);
      b.line(midX - span + shift, 13 + hy, midX - span - 5 + shift, 4 + hy, '#92400e', 2);
      b.line(midX - span - 2 + shift, 8 + hy, midX - span + 2 + shift, 3 + hy, '#d97706', 2);
      b.line(midX + span + shift, 13 + hy, midX + span + 5 + shift, 4 + hy, '#92400e', 2);
      b.line(midX + span + 2 + shift, 8 + hy, midX + span - 2 + shift, 3 + hy, '#d97706', 2);
      if (!isBack) {
        b.rect(midX - 2 + Math.round(ex * 0.6), 13 + hy, 4, 3, '#fbbf24');
        b.rect(midX - 1 + Math.round(ex * 0.6), 14 + hy, 2, 2, '#4ade80');
      }
      break;

    case 'PRIEST':
      // 悬浮金色圣光光环
      b.hline(midX - 9, midX + 9, 6 + hy, '#fde047');
      b.hline(midX - 11, midX - 8, 7 + hy, '#f59e0b');
      b.hline(midX + 8, midX + 11, 7 + hy, '#f59e0b');
      b.hline(midX - 8, midX + 8, 8 + hy, '#fef08a');
      if (!isBack) b.rect(midX - 2 + Math.round(ex * 0.6), 13 + hy, 4, 3, '#fbbf24');
      break;

    case 'MAGE':
      // 星穹尖顶大法师帽
      b.ellipse(midX, 15 + hy, 15 * (1 - sideFactor * 0.14), 3.5, '#1e3a8a');
      b.hline(midX - 12, midX + 12, 16 + hy, '#38bdf8');
      b.rect(midX - 8, 9 + hy, 16, 6, '#1d4ed8');
      b.rect(midX - 5, 5 + hy, 10, 4, '#312e81');
      b.rect(midX - 2, 2 + hy, 5, 3, '#4f46e5');
      b.px(midX, 11 + hy, '#fde047');
      break;

    case 'WARLOCK':
      // 恶魔兜帽 + 弯曲恶魔双角
      b.ellipse(midX, 13 + hy, 12, 5.5, '#3b0764');
      b.line(midX - span + shift, 13 + hy, midX - span - 6 + shift, 4 + hy, '#7c3aed', 2);
      b.line(midX + span + shift, 13 + hy, midX + span + 6 + shift, 4 + hy, '#7c3aed', 2);
      b.px(midX - span - 6 + shift, 4 + hy, '#4ade80');
      b.px(midX + span + 6 + shift, 4 + hy, '#4ade80');
      break;
  }
}

function drawClassMainWeapon(
  b: PixelBuffer,
  classId: WowClassId,
  anchor: HandAnchor,
  cos: number,
  casting: boolean,
  castPulse: number,
  timeMs: number
) {
  const hx = anchor.handX;
  const hy = anchor.handY;
  // 武器倾角与持握手部锚点严格绑定，按武器类型锚点绕手旋转
  const tilt = anchor.tiltX;

  switch (classId) {
    case 'WARRIOR': {
      // 单手握持双刃斧（短柄锚点：握持点在底端 5%）
      const seg = computeVerticalWeaponFromHand(hx, hy, 36, tilt, 'axe');
      const gripTop = seg.at(0.75);
      const gripBot = seg.at(0.15);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#5c3a28', 2);
      b.line(gripBot.x + 1, gripBot.y, gripTop.x + 1, gripTop.y, '#3b2416', 1); // 握柄皮质绑带
      const head = seg.at(0.84);
      const ax = head.x;
      const ay = head.y;
      // 左侧与右侧双刃斧片（低饱和暗银 + 炭灰内刃）
      b.ellipse(ax - 4, ay, 4.5, 7.5, '#7c828c');
      b.ellipse(ax - 3, ay, 2.5, 5.5, '#35383e');
      b.ellipse(ax + 4, ay, 4.5, 7.5, '#686d76');
      b.ellipse(ax + 3, ay, 2.5, 5.5, '#2b2e33');
      b.rect(ax - 1, ay - 7, 2, 14, '#8c3732'); // 铁锈红斧头中轴
      // 斧刃钝痕 / 缺口
      b.px(ax - 8, ay - 2, '#1b1d21');
      b.px(ax - 8, ay + 3, '#1b1d21');
      b.px(ax + 8, ay - 1, '#1b1d21');
      b.px(ax + 8, ay + 4, '#1b1d21');
      b.px(ax - 7, ay - 4, '#9ca3af'); // 侧光暗银边缘
      break;
    }

    case 'PALADIN': {
      // 右手圣光黄金战锤（短柄锤锚点：握持点在底端 5%）
      const seg = computeVerticalWeaponFromHand(hx, hy, 34, tilt * 0.7, 'mace');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#92400e', 2);
      const head = seg.at(0.92);
      b.rect(head.x - 6, head.y - 4, 12, 8, '#f59e0b');
      b.rect(head.x - 4, head.y - 2, 8, 4, '#fef08a');
      break;
    }

    case 'DK': {
      // 右手双手冰霜符文大剑（短柄剑锚点：握持点在底端 5%）
      const seg = computeVerticalWeaponFromHand(hx, hy, 40, tilt * 1.05, 'sword');
      const guard = seg.at(0.12);
      const runeBot = seg.at(0.18);
      const runeTop = seg.at(0.94);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#94a3b8', 3);
      b.line(runeBot.x + 1, runeBot.y, runeTop.x + 1, runeTop.y, '#38bdf8', 1);
      b.hline(guard.x - 5, guard.x + 5, guard.y, '#1e293b');
      b.rect(seg.baseX - 1, seg.baseY - 1, 2, 4, '#475569');
      b.rect(seg.baseX - 1, seg.baseY + 2, 2, 2, '#38bdf8');
      break;
    }

    case 'HUNTER': {
      // 右手精灵反曲长弓（横向弓锚点：握持点在左侧 18%，绕手部旋转）
      const dir: 1 | -1 = cos >= -0.1 ? 1 : -1;
      const seg = computeHorizontalWeaponFromHand(hx, hy - 2, 14, dir, 0, 'bow');
      const limbTopY = hy - 16;
      const limbBotY = hy + 14;
      b.line(seg.baseX, limbTopY, seg.tipX - dir * 4, hy - 1, '#92400e', 2);
      b.line(seg.tipX - dir * 4, hy - 1, seg.baseX, limbBotY, '#92400e', 2);
      b.line(seg.baseX, limbTopY, seg.baseX, limbBotY, '#e2e8f0', 1);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#fef08a', 1);
      b.px(seg.tipX + dir, seg.tipY, '#bef264');
      break;
    }

    case 'ROGUE': {
      // 右手淬毒匕首（短柄匕首锚点：握持点在底端 5%）
      const seg = computeVerticalWeaponFromHand(hx, hy, 18, tilt * 1.2, 'dagger');
      const guard = seg.at(0.15);
      const mid = seg.at(0.85);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#cbd5e1', 2);
      b.px(seg.tipX, seg.tipY, '#4ade80');
      b.px(mid.x, mid.y, '#86efac');
      b.rect(guard.x - 2, guard.y - 1, 4, 2, '#dc2626');
      break;
    }

    case 'SHAMAN': {
      // 手持刻纹图腾杖（长柄法杖锚点：握持点在底端 30%）
      const seg = computeVerticalWeaponFromHand(hx, hy, 44, tilt * 0.75, 'staff');
      const mark1 = seg.at(0.76);
      const mark2 = seg.at(0.52);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#7c5c3e', 2); // 风化木杖身
      b.hline(mark1.x - 2, mark1.x + 2, mark1.y, '#9c7853'); // 刻纹与粗麻/木纹饰
      b.hline(mark2.x - 2, mark2.x + 2, mark2.y, '#9c7853');
      // 杖头缠绕风干兽筋与图腾饰件
      const topX = seg.tipX;
      const topY = seg.tipY;
      b.rect(topX - 4, topY - 1, 8, 5, '#8c6a46');
      b.line(topX - 4, topY - 2, topX + 4, topY + 2, '#e2d7c3', 1); // 风干兽筋缠绕
      b.line(topX - 4, topY + 2, topX + 4, topY - 2, '#e2d7c3', 1);
      b.rect(topX - 1, topY - 5, 3, 4, '#e7e2d8'); // 骨质图腾顶端
      // 悬浮淡蓝色元素微光
      const glowShift = casting || Math.floor(timeMs / 250) % 2 === 0 ? 1 : 0;
      b.px(topX - 6, topY - 3 - glowShift, '#bae6fd');
      b.px(topX + 6, topY - 4 + glowShift, '#7dd3fc');
      b.px(topX, topY - 8 - glowShift, '#bae6fd');
      if (casting) {
        b.px(topX - 8, topY + 1, '#e0f2fe');
        b.px(topX + 8, topY + 1, '#e0f2fe');
      }
      break;
    }

    case 'DRUID': {
      // 右手翡翠弯月自然法杖（长柄法杖锚点：握持点在底端 30%）
      const seg = computeVerticalWeaponFromHand(hx, hy, 48, tilt, 'staff');
      const hiBot = seg.at(0.06);
      const hiTop = seg.at(0.94);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#78350f', 2);
      b.line(hiBot.x + 1, hiBot.y, hiTop.x + 1, hiTop.y, '#b45309', 1);
      const topX = seg.tipX;
      const topY = seg.tipY - 1;
      b.ellipse(topX, topY, 4.5, 4.5, '#d97706');
      b.ellipse(topX, topY, 3, 3, casting ? '#bbf7d0' : '#4ade80');
      b.px(topX - 1, topY - 1, '#ffffff');
      if (casting) {
        const r = 6 + Math.round(castPulse * 1.5);
        b.px(topX + r, topY, '#86efac');
        b.px(topX - r, topY, '#86efac');
        b.px(topX, topY - r, '#fde047');
        b.px(topX, topY + r, '#86efac');
      }
      break;
    }

    case 'PRIEST': {
      // 右手神圣祷言黄金法杖（长柄法杖锚点：握持点在底端 30%）
      const seg = computeVerticalWeaponFromHand(hx, hy, 48, tilt, 'staff');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#d97706', 2);
      const topX = seg.tipX;
      const topY = seg.tipY - 1;
      b.ellipse(topX, topY, 5, 5, '#fbbf24');
      b.ellipse(topX, topY, 3, 3, '#ffffff');
      if (casting) {
        b.hline(topX - 7, topX + 7, topY, '#fef08a');
        b.line(topX, topY - 7, topX, topY + 7, '#fef08a', 1);
      }
      break;
    }

    case 'MAGE': {
      // 右手奥术/寒冰水晶法杖（长柄法杖锚点：握持点在底端 30%）
      const seg = computeVerticalWeaponFromHand(hx, hy, 47, tilt, 'staff');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#312e81', 2);
      const topX = seg.tipX;
      const topY = seg.tipY - 2;
      b.ellipse(topX, topY, 4.5, 5.5, '#38bdf8');
      b.ellipse(topX, topY, 2.5, 3, casting ? '#ffffff' : '#c084fc');
      if (casting) {
        const a = timeMs * 0.008;
        b.rect(topX + Math.round(Math.cos(a) * 7), topY + Math.round(Math.sin(a) * 7), 2, 2, '#7dd3fc');
        b.rect(topX - Math.round(Math.cos(a) * 7), topY - Math.round(Math.sin(a) * 7), 2, 2, '#c084fc');
      }
      break;
    }

    case 'WARLOCK': {
      // 右手邪能骷髅法杖（长柄法杖锚点：握持点在底端 30%）
      const seg = computeVerticalWeaponFromHand(hx, hy, 47, tilt, 'staff');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#3b0764', 2);
      const topX = seg.tipX;
      const topY = seg.tipY - 2;
      b.ellipse(topX, topY, 4.5, 4.5, '#e2e8f0');
      b.px(topX - 2, topY, '#4ade80');
      b.px(topX + 2, topY, '#4ade80');
      const flameH = casting ? 6 : 3;
      b.ellipse(topX, topY - 5, 3, flameH, '#4ade80');
      b.px(topX, topY - 6, '#ecfccb');
      break;
    }
  }
}

function drawClassOffhand(
  b: PixelBuffer,
  classId: WowClassId,
  anchor: HandAnchor,
  cos: number,
  pal: ClassPalette
) {
  const ox = anchor.handX;
  const oy = anchor.handY;
  const bob = oy - 48;
  switch (classId) {
    case 'WARRIOR':
      // 战士单手握持双刃斧，左手保持沉稳空闲并带皮质护腕绑带（不再额外持塔盾）
      b.rect(ox - 3, 44 + bob, 6, 5, '#5c3a28');
      b.hline(ox - 3, ox + 2, 46 + bob, '#3b2416');
      b.rect(ox - 2, 49 + bob, 4, 3, pal.skinShadow);
      break;

    case 'PALADIN':
      // 左手圣光白金盾（以持握点 (ox, oy) 为中心）
      b.rect(ox - 5, oy - 8, 10, 15, '#e2e8f0');
      b.hline(ox - 5, ox + 4, oy - 8, '#f59e0b');
      b.rect(ox - 1, oy - 5, 2, 9, '#38bdf8');
      b.hline(ox - 3, ox + 2, oy - 2, '#38bdf8');
      break;

    case 'ROGUE': {
      // 左手副手淬毒匕首（短柄匕首锚点：握持点在底端 5%）
      const seg = computeVerticalWeaponFromHand(ox, oy, 16, cos * 5 + 2, 'dagger');
      const guard = seg.at(0.15);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#cbd5e1', 2);
      b.px(seg.tipX, seg.tipY, '#4ade80');
      b.rect(guard.x - 2, guard.y - 1, 4, 2, '#dc2626');
      break;
    }

    case 'SHAMAN':
      // 左手石珠手串与风化木/深蓝兽皮护腕饰件
      b.rect(ox - 3, 43 + bob, 6, 4, '#143766');
      b.hline(ox - 3, ox + 2, 45 + bob, '#9c7853'); // 石珠手串
      b.px(ox - 2, 45 + bob, '#bae6fd');
      b.px(ox + 1, 45 + bob, '#e7e2d8');
      b.rect(ox - 2, 47 + bob, 4, 3, pal.skinShadow);
      break;

    default:
      break;
  }
}

export function warmUpClassPixelSprites(opts?: {
  classIds?: WowClassId[];
  actions?: PixelAction[];
  yawBuckets?: number[];
  animBuckets?: number[];
  layers?: Partial<PixelLayerFlags>;
  maxPerFrame?: number;
}): { total: number; warmUpStep: (budget?: number) => number } {
  if (typeof document === 'undefined') {
    return { total: 0, warmUpStep: () => 0 };
  }
  const classIds =
    opts?.classIds ?? (Object.keys(PALETTES) as WowClassId[]);
  const actions: PixelAction[] = opts?.actions ?? ['idle'];
  // 常用朝向：东(0)、东南(4)、南(8)、西南(12)、西(16)、西北(20)、北(24)、东北(28)
  const yawBuckets = opts?.yawBuckets ?? [0, 4, 8, 12, 16, 20, 24, 28];
  const animBuckets = opts?.animBuckets ?? [0, 1, 2, 3];
  const layers: PixelLayerFlags = {
    shadow: false,
    ring: false,
    cloak: true,
    body: true,
    head: true,
    weapon: true,
    ...opts?.layers,
  };

  const dummyCanvas = document.createElement('canvas');
  dummyCanvas.width = 1;
  dummyCanvas.height = 1;
  const dummyCtx = dummyCanvas.getContext('2d');
  if (!dummyCtx) {
    return { total: 0, warmUpStep: () => 0 };
  }

  const tasks: Array<() => void> = [];
  for (const classId of classIds) {
    if (!PALETTES[classId]) continue;
    for (const action of actions) {
      for (const yb of yawBuckets) {
        const rad = -Math.PI + (yb / DEFAULT_YAW_BUCKETS) * Math.PI * 2;
        for (const ab of animBuckets) {
          tasks.push(() => {
            renderWowClassPixel64(dummyCtx, -100, -100, {
              classId,
              rad,
              action,
              timeMs: ab * 100,
              layers,
              scale: 1,
            });
          });
        }
      }
    }
  }

  let cursor = 0;
  const defaultBudget = opts?.maxPerFrame ?? 16;
  const warmUpStep = (budget = defaultBudget, maxDurationMs = 3.5): number => {
    const startPerf = performance.now();
    let built = 0;
    while (cursor < tasks.length && built < budget) {
      if (built > 0 && performance.now() - startPerf >= maxDurationMs) {
        break;
      }
      tasks[cursor++]();
      built++;
    }
    return built;
  };

  return { total: tasks.length, warmUpStep };
}
