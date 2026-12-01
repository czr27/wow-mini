import {
  applyPixelOutline,
  computeAnimBucket,
  computeYawBucket,
  DEFAULT_PIXEL_LAYERS,
  displayBucketedSprite,
  drawFacingRing2D,
  getContinuousPose,
  makePixBuf,
  type PixelAction,
  type PixelLayerFlags,
} from './pixelCore';
import {
  computeVerticalWeaponFromHand,
  computeWeaponSegmentFromHand,
} from '../renderLayerSystem';
import {
  createCreatureRig3D,
  flushDepthSorted,
  type DepthDrawItem,
} from './creatureRig3D';

export type ShBossId = 'willey' | 'balnazzar' | 'ramstein' | 'rivendare';

export type ShAddId =
  | 'SCOURGE_ABOM'
  | 'GARGOYLE_SENTRY'
  | 'rifleman'
  | 'ACOLYTE_ZIGGURAT'
  | 'undead_add'
  | 'skeleton';

export type ShPropId =
  | 'sh_burning_alley'
  | 'sh_necrotic_rune'
  | 'sh_slaughter_gate'
  | 'sh_ruined_pillar'
  | 'sh_resonance_crystal';

export interface ShBossMeta {
  id: ShBossId;
  name: string;
  title: string;
  accent: string;
  signature: string;
}

export const SH_BOSSES_META: ShBossMeta[] = [
  {
    id: 'willey',
    name: '炮手威利',
    title: '一号 · 血色重炮教官',
    accent: '#fb923c',
    signature: '防烟护目镜与硝烟络腮胡 · 血色弹药带与防火大衣 · 粗管黄铜重炮与冒烟黑火药弹',
  },
  {
    id: 'balnazzar',
    name: '巴纳扎尔',
    title: '二号 · 恐惧魔王领主',
    accent: '#c084fc',
    signature: '弯曲黑曜魔角与邪能绿眼 · 破损暗紫蝙蝠巨翼 · 纳斯雷兹姆重甲与心灵控制紫红魔球',
  },
  {
    id: 'ramstein',
    name: '屠宰房助手拉姆斯登',
    title: '三号 · 暴食巨型憎恶',
    accent: '#4ade80',
    signature: '缝合独眼腐绿巨颅 · 裂腹外露肋骨与血污屠夫围裙 · 缺口砍骨巨刀与带血铁肉钩',
  },
  {
    id: 'rivendare',
    name: '瑞文戴尔男爵',
    title: '四号 · 天灾死骑领主',
    accent: '#38bdf8',
    signature: '幽蓝鬼火死灵眼与寒铁棘冠 · 白骨尖刺黑铁符文重甲 · 瑞文戴尔符文巨剑与死亡契约魂丝',
  },
];

export interface ShAddMeta {
  id: ShAddId;
  name: string;
  role: string;
  accent: string;
  signature: string;
}

export const SH_ADDS_META: ShAddMeta[] = [
  {
    id: 'SCOURGE_ABOM',
    name: '天灾憎恶',
    role: '街区小怪',
    accent: '#84cc16',
    signature: '臃肿腐绿拼尸怪 · 粗黑缝线、露骨裂腹与锈砍刀',
  },
  {
    id: 'GARGOYLE_SENTRY',
    name: '石像鬼哨兵',
    role: '街区小怪',
    accent: '#94a3b8',
    signature:
      '青灰粗凿石灰岩蹲踞哨兵 · 暗绿苔藓与薄尘水痕 · 狰狞阔口石牙与橙黄荧光眼窝 · 脊柱三角石棘与收拢残翼 · 厚重石爪扣石台与带棘长尾',
  },
  {
    id: 'rifleman',
    name: '血色火枪手',
    role: '威利召唤',
    accent: '#f97316',
    signature: '红白血色皮帽火枪兵 · 长管燧发枪与枪口火花',
  },
  {
    id: 'ACOLYTE_ZIGGURAT',
    name: '通灵塔侍僧',
    role: '街区小怪',
    accent: '#2dd4bf',
    signature:
      '瘦高灰黑亡灵侍僧 · 压低帽檐破烂腐朽兜帽袍与沾腐苔拖摆 · 苍白灰败面皮/深黑凹陷眼窝/淡青幽光与颧骨尸斑 · 硬化皮带挂骨册/骷髅饰/献祭骨刃 · 薄腐皮护片与指尖暗影粒子/灰黑轻烟',
  },
  {
    id: 'undead_add',
    name: '屠宰场亡灵',
    role: '拉姆斯登召唤',
    accent: '#a3e635',
    signature: '佝偻腐烂行尸 · 灰绿烂肉、露骨臂与血爪',
  },
  {
    id: 'skeleton',
    name: '骷髅战士',
    role: '瑞文戴尔召唤',
    accent: '#e2e8f0',
    signature: '幽蓝眼火白骨战士 · 缺口铁剑与锈蚀圆盾',
  },
];

export interface ShPropMeta {
  id: ShPropId;
  name: string;
  category: string;
  accent: string;
  signature: string;
}

export const SH_PROPS_META: ShPropMeta[] = [
  {
    id: 'sh_burning_alley',
    name: '焚烧街巷火堆',
    category: '焚城街区地标',
    accent: '#fb923c',
    signature: '焦黑路障木骸 · 跃动橙黄烈焰与升腾余烬黑烟',
  },
  {
    id: 'sh_necrotic_rune',
    name: '亡灵通灵阵地砖',
    category: '通灵塔机制区',
    accent: '#a855f7',
    signature: '渗光紫绿通灵石砖阵 · 四角白骨柱与上升魂丝',
  },
  {
    id: 'sh_slaughter_gate',
    name: '屠宰房铁栅机关',
    category: '屠宰场机关',
    accent: '#94a3b8',
    signature:
      '暗铁灰方管外框与等距粗圆栅条 · 锤击划痕/氧化锈迹/暗红血痂与干枯兽筋碎肉 · 两侧粗铁轴/油泥锁扣/限位挡片与积厚血油泥滑槽 · 熏黑崩损焊渣',
  },
];

export interface ShBossDrawOpts {
  bossId: ShBossId;
  rad: number;
  action: PixelAction;
  timeMs: number;
  layers?: Partial<PixelLayerFlags>;
  scale?: number;
}

/** 渲染斯坦索姆 4 位首领（88×104 高精度多阶像素纸娃娃，与影牙城堡颗粒度一致） */
export function renderShBossPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: ShBossDrawOpts
) {
  const meta = SH_BOSSES_META.find((m) => m.id === opts.bossId)!;
  const layers: PixelLayerFlags = { ...DEFAULT_PIXEL_LAYERS, ...opts.layers };
  const { pose, cos, sin, isBack, cloakFront } = getContinuousPose(opts.rad);

  const moving = opts.action === 'move';
  const casting = opts.action === 'cast';
  const hitting = opts.action === 'hit';
  const stepPhase = moving ? Math.sin(opts.timeMs * 0.0115) : 0;
  const bob = moving
    ? -Math.abs(Math.round(stepPhase * 2))
    : casting
      ? -Math.round(Math.abs(Math.sin(opts.timeMs * 0.014)) * 2.2)
      : Math.round(Math.sin(opts.timeMs * 0.004) * 1.1);
  const scale = opts.scale ?? 1.45;

  if (layers.ring) {
    drawFacingRing2D(
      ctx,
      cx,
      cy + 41 * scale,
      34 * scale,
      14 * scale,
      opts.rad,
      meta.accent,
      true,
      casting,
      opts.timeMs
    );
  }

  const W = 88;
  const H = 104;
  const midX = 44;
  const yawBucket = computeYawBucket(opts.rad);
  const animBucket = computeAnimBucket(opts.timeMs, 100, 12);
  const bucketTimeMs = animBucket * 100;
  const layerMask = `${layers.shadow ? 1 : 0}${layers.cloak ? 1 : 0}${layers.body ? 1 : 0}${layers.head ? 1 : 0}${layers.weapon ? 1 : 0}`;
  const variantKey = `a:${opts.action}|l:${layerMask}|h:${hitting ? 1 : 0}`;

  displayBucketedSprite({
    ctx,
    cx,
    cy,
    width: W,
    height: H,
    scale,
    offsetY: -4,
    namespace: 'sh_boss',
    modelId: opts.bossId,
    modelVersion: 'sh-boss-v2',
    variantKey,
    yawBucket,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const spriteCanvas = document.createElement('canvas');
      spriteCanvas.width = W;
      spriteCanvas.height = H;
      const octx = spriteCanvas.getContext('2d')!;
      octx.imageSmoothingEnabled = false;
      const stepPhaseB = moving ? Math.sin(bTimeMs * 0.0115) : 0;
      const bobB = moving
        ? -Math.abs(Math.round(stepPhaseB * 2))
        : casting
          ? -Math.round(Math.abs(Math.sin(bTimeMs * 0.014)) * 2.2)
          : Math.round(Math.sin(bTimeMs * 0.004) * 1.1);

      if (layers.shadow) {
        const sb = makePixBuf(W, H);
        sb.ellipse(midX, 95, opts.bossId === 'ramstein' ? 26 : 22, 6.8, 'rgba(0,0,0,0.4)');
        octx.drawImage(sb.canvas, 0, 0);
      }

      const b = makePixBuf(W, H);
      const ex = pose.eyeBiasX * 1.12;
      const stepPhase = stepPhaseB;
      const bob = bobB;
      const drawBodyAtTime = (drawFn: () => void) => {
        drawFn();
      };
      void drawBodyAtTime;
      const timeForSprite = bTimeMs;
      void timeForSprite;

  const mainX = Math.round(midX + cos * 9 - sin * 23);
  const mainFront = sin * 9 + cos * 23 >= -3;
  const offX = Math.round(midX + cos * 8 + sin * 23);
  const offFront = sin * 8 - cos * 23 >= -3;
  const frontCastX = Math.round(midX + cos * 13);
  const frontCastFront = sin >= -0.25;

  const drawCloakOrWings = () => {
    if (!layers.cloak) return;

    if (opts.bossId === 'balnazzar') {
      // 巴纳扎尔：标志性破损暗紫蝙蝠恶魔巨翼（随动作与施法扇动）
      const flap = Math.round(Math.sin(opts.timeMs * (casting ? 0.015 : 0.008)) * (casting ? 5 : 3));
      const wingSpread = Math.round((1 - pose.sideFactor * 0.25) * 33);
      for (const side of [-1, 1] as const) {
        const rootX = midX + side * 7;
        const tipX = midX + side * wingSpread;
        const topY = 20 + bob + flap;
        const midY = 39 + bob + Math.round(flap * 0.6);
        const botY = 58 + bob;
        // 翼膜填充（深紫暗红渐变感）
        for (let y = topY + 6; y <= botY; y += 2) {
          const t = (y - topY) / (botY - topY);
          const xEnd = Math.round(rootX + side * (wingSpread - 7) * (1 - t * 0.35));
          // 下缘破损锯齿缺口
          if (y > botY - 8 && (y + side) % 4 === 0) continue;
          b.hline(Math.min(rootX, xEnd), Math.max(rootX, xEnd), y, '#2e1065');
          b.px(xEnd - side * 2, y, '#4c1d95');
        }
        // 粗壮暗黑蝙蝠翼骨 + 翼尖骨爪
        b.line(rootX, 42 + bob, tipX, topY, '#18181b', 3);
        b.line(rootX, 42 + bob, tipX - side * 2, topY + 1, '#581c87', 1);
        b.line(tipX, topY, tipX - side * 4, midY, '#18181b', 2);
        b.line(rootX + side * 2, 46 + bob, tipX - side * 7, botY - 2, '#3b0764', 2);
        b.px(tipX, topY - 1, '#e2e8f0'); // 翼尖骨刺
      }
      return;
    }

    if (opts.bossId === 'rivendare') {
      // 瑞文戴尔男爵：残破黑紫金边死骑领主斗篷（背面绣天灾冰蓝符文）
      const flutter = stepPhase * 2.3;
      const topHalf = 11 * pose.shoulderScale * (1 - pose.sideFactor * 0.22);
      const botHalf = 18 * pose.shoulderScale * (1 - pose.sideFactor * 0.14);
      for (let y = 43; y <= 88; y++) {
        const t = (y - 43) / 45;
        const half = Math.max(5, Math.round(topHalf + (botHalf - topHalf) * t));
        const rx = Math.round(midX - cos * 6.2 * t + flutter * t);
        if (y > 83) {
          for (let x = rx - half; x <= rx + half; x++) {
            if ((x + y) % 3 !== 0) b.px(x, y + bob, y === 88 ? '#38bdf8' : '#1e1b4b');
          }
        } else {
          b.hline(rx - half, rx + half, y + bob, '#1e1b4b');
          b.rect(rx - half + 1, y + bob, 2, 1, '#0f172a');
          b.rect(rx + half - 2, y + bob, 2, 1, '#0f172a');
          b.rect(rx - 1, y + bob, 3, 1, '#312e81');
        }
      }
      if (isBack) {
        const emX = Math.round(midX - cos * 2.8 + flutter * 0.45);
        b.rect(emX - 1, 53 + bob, 3, 14, '#38bdf8');
        b.hline(emX - 5, emX + 5, 58 + bob, '#38bdf8');
        b.px(emX, 58 + bob, '#e0f2fe');
      }
      return;
    }

    if (opts.bossId === 'willey') {
      // 炮手威利：防火黑棕帆布大衣后摆 + 血色十字军红边
      const flutter = stepPhase * 1.6;
      const topHalf = 10.5 * pose.shoulderScale * (1 - pose.sideFactor * 0.22);
      const botHalf = 15.5 * pose.shoulderScale * (1 - pose.sideFactor * 0.14);
      for (let y = 45; y <= 82; y++) {
        const t = (y - 45) / 37;
        const half = Math.max(5, Math.round(topHalf + (botHalf - topHalf) * t));
        const rx = Math.round(midX - cos * 5.2 * t + flutter * t);
        b.hline(rx - half, rx + half, y + bob, '#292524');
        b.rect(rx - half, y + bob, 2, 1, '#7f1d1d');
        b.rect(rx + half - 2, y + bob, 2, 1, '#7f1d1d');
      }
    }
  };

  const drawBodyAndHead = () => {
    const isBalnazzar = opts.bossId === 'balnazzar';
    const isRivendare = opts.bossId === 'rivendare';
    const stride = moving
      ? Math.round(stepPhase * (isBalnazzar ? 5.5 : isRivendare ? 5 : 4))
      : 0;
    const legSpread = Math.round(7.6 * (1 - pose.sideFactor * 0.6));
    const lx = midX - legSpread - 3 + Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const rx = midX + legSpread - 3 - Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const lyLift = moving
      ? isBalnazzar || isRivendare
        ? Math.round(Math.min(0, Math.cos(bTimeMs * 0.0115) * (isBalnazzar ? 4.5 : 4)))
        : stride > 0
          ? -1
          : 0
      : 0;
    const ryLift = moving
      ? isBalnazzar || isRivendare
        ? Math.round(Math.min(0, -Math.cos(bTimeMs * 0.0115) * (isBalnazzar ? 4.5 : 4)))
        : stride < 0
          ? -1
          : 0
      : 0;

    if (opts.bossId === 'willey') {
      // ==================== 1. 炮手威利（血色重炮教官） ====================
      if (layers.body) {
        // 腿脚交替迈步走动（即便在待机/施法时也保留轻微炮手踏步与重心起伏，移动时步伐更明显）
        const willeyPhase = bTimeMs * 0.0115;
        const willeyStride = Math.round(Math.sin(willeyPhase) * (moving ? 5.2 : 1.6));
        const willeyLX = midX - legSpread - 3 + Math.round(willeyStride * (0.45 + pose.sideFactor * 0.55));
        const willeyRX = midX + legSpread - 3 - Math.round(willeyStride * (0.45 + pose.sideFactor * 0.55));
        const willeyLYLift = Math.round(Math.min(0, Math.cos(willeyPhase) * (moving ? 4.2 : 1.4)));
        const willeyRYLift = Math.round(Math.min(0, -Math.cos(willeyPhase) * (moving ? 4.2 : 1.4)));

        // 焦黑铁头工靴与耐磨帆布长裤
        for (const [bx, lift] of [
          [willeyLX, willeyLYLift],
          [willeyRX, willeyRYLift],
        ] as const) {
          b.rect(bx, 76 + lift, 8, 16, '#3f3f46');
          b.rect(bx + 1, 77 + lift, 3, 10, '#52525b');
          b.rect(bx - 1, 86 + lift, 10, 6, '#1c1917');
          b.hline(bx - 1, bx + 8, 86 + lift, '#b45309');
          b.px(bx + 1, 90 + lift, '#94a3b8'); // 铁头靴尖反光
        }
        // 厚重防火帆布大衣 + 血色十字军红灰军服内衬 + 斜挎弹药带
        const bw = Math.round(27 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft, 59 + bob, bw, 18, '#7f1d1d');
        b.rect(bLeft + 2, 59 + bob, bw - 4, 17, '#44403c');
        b.rect(bLeft, 40 + bob, bw, 20, '#292524');
        b.rect(bLeft, 40 + bob, 4, 20, '#57534e');
        b.rect(bLeft + bw - 4, 40 + bob, 4, 20, '#18181b');
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          // 血色十字内衬 + 黄铜纽扣
          b.rect(fx - 5, 42 + bob, 10, 16, '#991b1b');
          b.px(fx, 45 + bob, '#fbbf24');
          b.px(fx, 51 + bob, '#fbbf24');
          // 斜挎霰弹/火药筒弹药带
          b.line(bLeft + 2, 42 + bob, bLeft + bw - 3, 57 + bob, '#451a03', 3);
          for (const [dxOff, dyOff] of [
            [-6, 44],
            [-2, 47],
            [2, 50],
            [6, 53],
          ] as const) {
            b.rect(fx + dxOff, dyOff + bob, 2, 4, '#eab308');
            b.px(fx + dxOff, dyOff + bob, '#fef08a');
          }
          // 宽皮带与黄铜大方扣
          b.rect(bLeft - 1, 57 + bob, bw + 2, 5, '#451a03');
          b.rect(fx - 3, 57 + bob, 6, 5, '#d97706');
          b.px(fx, 59 + bob, '#fef08a');
        }
        // 双臂、手腕与露指/厚皮手套（清晰向外伸展的手臂与手掌手指，避免被肩甲或武器遮挡）
        const armSwing = Math.round(Math.sin(willeyPhase) * (moving ? 2.5 : 0.8));
        const lArmX = bLeft - 9;
        const rArmX = bLeft + bw + 2;
        const lArmY = 45 + bob + (casting ? -5 : armSwing);
        const rArmY = 45 + bob + (casting ? -4 : -armSwing);
        // 左手臂、左护腕与左手掌五指
        b.rect(lArmX, lArmY, 7, 10, '#57534e');
        b.rect(lArmX + 1, lArmY + 1, 2, 8, '#a8a29e'); // 左臂衣袖高光
        b.rect(lArmX, lArmY + 9, 7, 2.5, '#78350f'); // 左腕皮箍
        b.rect(lArmX - 1, lArmY + 11, 7, 5, '#c88c62'); // 左手掌肤色
        b.rect(lArmX - 1, lArmY + 11, 5, 2, '#dfa57c'); // 左手背高光
        b.rect(lArmX - 2, lArmY + 14, 2, 3, '#b45309'); // 左拇指/指节
        b.rect(lArmX + 1, lArmY + 15, 2, 2.5, '#991b1b'); // 左手指尖护皮
        b.rect(lArmX + 4, lArmY + 15, 2, 2.5, '#991b1b');
        // 右手臂、右护腕与右手掌五指
        b.rect(rArmX, rArmY, 7, 10, '#3f3f46');
        b.rect(rArmX + 1, rArmY + 1, 2, 8, '#71717a'); // 右臂衣袖高光
        b.rect(rArmX, rArmY + 9, 7, 2.5, '#78350f'); // 右腕皮箍
        b.rect(rArmX, rArmY + 11, 7, 5, '#c88c62'); // 右手掌肤色
        b.rect(rArmX + 2, rArmY + 11, 5, 2, '#dfa57c'); // 右手背高光
        b.rect(rArmX + 6, rArmY + 14, 2, 3, '#b45309'); // 右拇指/指节
        b.rect(rArmX + 1, rArmY + 15, 2, 2.5, '#991b1b'); // 右手指尖护皮
        b.rect(rArmX + 4, rArmY + 15, 2, 2.5, '#991b1b');
        // 非对称炮手护肩：右肩铆钉铁护肩抵枪托，左肩软皮护肩
        b.ellipse(bLeft - 4, 42 + bob, 8.2, 5.6, '#52525b');
        b.ellipse(bLeft - 5, 41 + bob, 5.5, 3.6, '#94a3b8');
        b.px(bLeft - 7, 42 + bob, '#f8fafc');
        b.ellipse(bLeft + bw + 4, 42 + bob, 7.2, 4.8, '#78350f');
        b.hline(bLeft + bw + 1, bLeft + bw + 7, 41 + bob, '#b45309');
      }
      if (layers.head) {
        // 硝烟熏黑古铜硬汉脸 + 黄铜防烟护目镜 + 斜扣血色炮手帽 + 浓密八字胡 + 叼冒火星火绳/雪茄
        b.ellipse(midX, 27 + bob, 10.6, 10.2, '#c88c62');
        b.ellipse(midX - 2, 24 + bob, 6.2, 5.2, '#dfa57c');
        // 斜扣血色炮手军帽（宽檐+金色徽章）
        b.ellipse(midX, 17 + bob, 13, 4.2, '#7f1d1d');
        b.rect(midX - 9, 10 + bob, 18, 7, '#991b1b');
        b.hline(midX - 9, midX + 8, 16 + bob, '#eab308');
        b.px(midX, 13 + bob, '#fef08a');
        if (pose.faceAlpha > 0.1) {
          // 标志性黄铜双框防烟护目镜（琥珀反光镜片）
          b.hline(midX - 10 + ex, midX + 10 + ex, 24 + bob, '#292524');
          b.rect(midX - 8 + ex, 22 + bob, 6, 5, '#b45309');
          b.rect(midX + 2 + ex, 22 + bob, 6, 5, '#b45309');
          b.rect(midX - 7 + ex, 23 + bob, 4, 3, '#f59e0b');
          b.rect(midX + 3 + ex, 23 + bob, 4, 3, '#f59e0b');
          b.px(midX - 6 + ex, 23 + bob, '#fef9c3');
          b.px(midX + 4 + ex, 23 + bob, '#fef9c3');
          // 眼角硝烟灰渍
          b.px(midX - 8 + ex, 28 + bob, '#44403c');
          // 浓密深棕八字胡与短络腮胡
          b.ellipse(midX + ex * 0.7, 33 + bob, 8.8, 4.2, '#451a03');
          b.hline(midX - 6 + ex, midX + 6 + ex, 31 + bob, '#78350f');
          // 嘴角叼着冒火星并持续升腾冒烟的香烟/火绳
          const smokeStep = Math.floor(opts.timeMs / 115) % 6;
          const sparkPhase = Math.floor(opts.timeMs / 90) % 3;
          const cigX0 = Math.round(midX + 3 + ex);
          const cigY0 = 32 + bob;
          const tipX = cigX0 + 6;
          const tipY = cigY0 + 2;
          b.line(cigX0, cigY0, tipX, tipY, '#f5f5f4', 1.6);
          b.px(cigX0 + 1, cigY0, '#d6d3d1');
          b.px(tipX, tipY, sparkPhase === 0 ? '#fef08a' : sparkPhase === 1 ? '#f97316' : '#ef4444');
          b.px(tipX + 1, tipY - 1 - (sparkPhase % 2), sparkPhase === 2 ? '#fde047' : '#fb923c');
          // 烟头升腾的连续冒烟轨迹（灰白/烟灰像素随时间上飘扩散）
          for (let s = 0; s < 4; s++) {
            const age = (smokeStep + s * 2) % 7;
            const driftX = Math.round(tipX + 1 + age * 0.8 + Math.sin(opts.timeMs * 0.008 + s) * 1.4);
            const driftY = Math.round(tipY - 2 - age * 1.9);
            const smokeCol = age < 2 ? '#e2e8f0' : age < 4 ? '#cbd5e1' : '#94a3b8';
            b.px(driftX, driftY, smokeCol);
            if (age >= 2 && age < 5 && s % 2 === 0) {
              b.px(driftX + 1, driftY - 1, '#cbd5e1');
            }
          }
        } else {
          b.ellipse(midX, 27 + bob, 10.6, 9.6, '#451a03');
        }
      }
    } else if (opts.bossId === 'balnazzar') {
      // ==================== 2. 巴纳扎尔（纳斯雷兹姆恐惧魔王） ====================
      if (layers.body) {
        // 反曲恶魔蹄足与紫黑金边胫甲：仅在 moving 时大幅迈步抬蹄，待机呼吸只做极轻呼吸微调
        const balIdleBreathY = moving ? 0 : Math.round(Math.sin(bTimeMs * 0.004) * 0.6);
        const hoofStrideL = moving ? Math.round(Math.sin(bTimeMs * 0.0115) * 3.5) : 0;
        const hoofStrideR = -hoofStrideL;
        for (const [bx, lift, hoofStride] of [
          [lx, lyLift + balIdleBreathY, hoofStrideL],
          [rx, ryLift + balIdleBreathY, hoofStrideR],
        ] as const) {
          const legH = Math.max(10, 13 + lift);
          b.rect(bx, 76 + lift, 8, legH, '#2e1065');
          b.rect(bx + 1, 77 + lift, 3, Math.max(8, legH - 2), '#581c87');
          b.hline(bx - 1, bx + 8, 76 + lift, '#f59e0b');
          // 分叉恶魔蹄随步态起伏与前后跨步（待机时稳站微息）
          const hoofX = bx + hoofStride;
          const hoofY = 88 + lift;
          b.rect(hoofX - 1, hoofY, 4, 5, '#18181b');
          b.rect(hoofX + 4, hoofY, 4, 5, '#18181b');
          b.px(hoofX, hoofY + 3, '#64748b');
          if (moving && lift < -1) {
            b.px(hoofX + (hoofStride >= 0 ? 7 : -1), hoofY + 2, '#f59e0b');
          }
        }
        // 暗红金边恐惧魔王战裙 + 纳斯雷兹姆尖锐重甲胸膛
        for (let y = 58; y <= 84; y++) {
          const t = (y - 58) / 26;
          const half = Math.round((11.5 + t * 5.5) * pose.shoulderScale);
          b.hline(midX - half, midX + half, y + bob, '#3b0764');
          b.rect(midX - half, y + bob, 3, 1, '#7e22ce');
          b.rect(midX + half - 3, y + bob, 3, 1, '#170733');
          if (!isBack && y % 5 === 0) {
            const fx = Math.round(midX + cos * 4);
            b.hline(fx - 3, fx + 3, y + bob, '#b91c1c');
          }
        }
        const bw = Math.round(27 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft, 40 + bob, bw, 19, '#1e1035');
        b.rect(bLeft, 40 + bob, 5, 19, '#4c1d95');
        b.rect(bLeft + bw - 5, 40 + bob, 5, 19, '#0f0720');
        b.hline(bLeft + 1, bLeft + bw - 2, 40 + bob, '#eab308');
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          // 胸口血红魔晶与恶魔骨纹
          b.ellipse(fx, 49 + bob, 4.2, 5, '#991b1b');
          b.ellipse(fx, 49 + bob, 2.2, 2.8, '#f87171');
          b.px(fx, 48 + bob, '#fef08a');
          b.rect(bLeft - 1, 56 + bob, bw + 2, 4, '#7f1d1d');
          b.hline(bLeft, bLeft + bw - 1, 56 + bob, '#facc15');
        }
        // 苍紫恶魔双臂 + 利爪护臂（施法时双手胸前合拢）
        const armIn = casting ? 5 : 0;
        const lArmY = 44 + bob + (casting ? -4 : Math.round(stepPhase * 2));
        const rArmY = 44 + bob + (casting ? -4 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 6 + armIn, lArmY, 6, 15, '#7c6f8a');
        b.rect(bLeft - 6 + armIn, lArmY + 8, 6, 6, '#2e1065');
        b.px(bLeft - 6 + armIn, lArmY + 15, '#e2e8f0');
        b.rect(bLeft + bw - armIn, rArmY, 6, 15, '#5b5068');
        b.rect(bLeft + bw - armIn, rArmY + 8, 6, 6, '#1e1035');
        b.px(bLeft + bw + 5 - armIn, rArmY + 15, '#e2e8f0');
        // 蝙蝠翼骨尖刺重肩甲 + 血红魔晶
        for (const [sx, side] of [
          [bLeft - 4, -1],
          [bLeft + bw + 4, 1],
        ] as const) {
          b.ellipse(sx, 42 + bob, 9.5, 6, '#1e1035');
          b.ellipse(sx, 41 + bob, 6.5, 4, '#581c87');
          b.line(sx, 38 + bob, sx + side * 8, 28 + bob, '#eab308', 2);
          b.px(sx + side * 2, 41 + bob, '#ef4444');
        }
      }
      if (layers.head) {
        // 苍紫阴鸷恐惧魔王面容 + 弯曲黑曜巨角 + 尖长恶魔耳 + 邪能绿眼 + 尖削黑紫魔须
        b.ellipse(midX, 27 + bob, 10.2, 10.4, '#8b7e9c');
        b.ellipse(midX - 2, 24 + bob, 6, 5.5, '#a89bb8');
        // 尖长后展恶魔耳
        b.line(midX - 9, 26 + bob, midX - 16, 21 + bob, '#6e627e', 2);
        b.line(midX + 9, 26 + bob, midX + 16, 21 + bob, '#5b5068', 2);
        // 粗壮向后弯曲黑曜恶魔巨角
        b.line(midX - 6, 19 + bob, midX - 15, 6 + bob, '#18181b', 4);
        b.line(midX - 6, 19 + bob, midX - 14, 7 + bob, '#581c87', 1);
        b.px(midX - 15, 5 + bob, '#e2e8f0');
        b.line(midX + 6, 19 + bob, midX + 15, 6 + bob, '#18181b', 4);
        b.line(midX + 6, 19 + bob, midX + 14, 7 + bob, '#581c87', 1);
        b.px(midX + 15, 5 + bob, '#e2e8f0');
        if (pose.faceAlpha > 0.1) {
          // 额心紫红符文
          b.px(midX + ex, 20 + bob, '#e879f9');
          // 阴鸷怒眉 + 炽热邪能亮绿魔眼
          b.line(midX - 7 + ex, 22 + bob, midX - 2 + ex, 24 + bob, '#18181b', 1);
          b.line(midX + 7 + ex, 22 + bob, midX + 2 + ex, 24 + bob, '#18181b', 1);
          b.rect(midX - 6 + ex, 24 + bob, 4, 3, '#09090b');
          b.rect(midX + 2 + ex, 24 + bob, 4, 3, '#09090b');
          b.rect(midX - 5 + ex, 25 + bob, 2, 2, '#4ade80');
          b.rect(midX + 3 + ex, 25 + bob, 2, 2, '#4ade80');
          b.px(midX - 5 + ex, 25 + bob, '#dcfce7');
          b.px(midX + 3 + ex, 25 + bob, '#dcfce7');
          // 张开的血口大嘴 + 两颗锐利獠牙 + 尖削黑紫魔须
          b.rect(midX - 5 + ex, 30 + bob, 10, 4, '#7f1d1d');
          b.hline(midX - 4 + ex, midX + 3 + ex, 30 + bob, '#450a0a');
          b.hline(midX - 4 + ex, midX + 3 + ex, 33 + bob, '#991b1b');
          b.rect(midX - 4 + ex, 30 + bob, 2, 3, '#ffffff');
          b.rect(midX + 2 + ex, 30 + bob, 2, 3, '#ffffff');
          b.px(midX - 3 + ex, 33 + bob, '#f8fafc');
          b.px(midX + 2 + ex, 33 + bob, '#f8fafc');
          b.rect(midX - 2 + ex, 34 + bob, 4, 6, '#1e1035');
          b.px(midX + ex, 40 + bob, '#581c87');
        }
      }
    } else if (opts.bossId === 'ramstein') {
      // ==================== 3. 屠宰房助手拉姆斯登（暴食巨型天灾缝合憎恶） ====================
      if (layers.body) {
        // 极其粗短厚重的腐绿拼尸巨腿 + 铁镣（非移动状态保持沉稳站立与轻微呼吸起伏，不乱走；移动时迈步走动）
        const ramBreathLift = Math.round(Math.sin(opts.timeMs * 0.004) * 0.6);
        const ramWalkPhase = moving ? stepPhase : 0;
        const ramWalkStride = moving ? Math.round(ramWalkPhase * 5.2) : 0;
        const ramLiftL = moving ? Math.min(0, -Math.round(Math.max(0, ramWalkPhase) * 5.5)) : ramBreathLift;
        const ramLiftR = moving ? Math.min(0, -Math.round(Math.max(0, -ramWalkPhase) * 5.5)) : ramBreathLift;
        const ramLegConfigs = [
          {
            bx: lx - 2 + ramWalkStride,
            lift: ramLiftL,
            strideShiftX: moving ? Math.round(ramWalkPhase * 2) : 0,
          },
          {
            bx: rx + 1 - ramWalkStride,
            lift: ramLiftR,
            strideShiftX: moving ? -Math.round(ramWalkPhase * 2) : 0,
          },
        ] as const;
        for (const { bx, lift, strideShiftX } of ramLegConfigs) {
          const legH = moving && lift < 0 ? 15 : 18;
          const legY = 74 + lift;
          b.rect(bx, legY, 11, legH, '#4d7c0f');
          b.rect(bx, legY, 4, legH, '#65a30d');
          b.rect(bx + 7, legY, 4, legH, '#365314');
          b.hline(bx - 1, bx + 11, legY + 9, '#52525b'); // 锈铁脚镣
          b.rect(bx - 1 + strideShiftX, legY + 14, 12, 4, '#292524');
          if (moving && lift < 0) {
            b.px(bx + 5, legY + legH, '#a3e635');
          }
        }
        // 极其宽厚臃肿的巨型缝合躯干（38px 宽！）
        const bw = Math.round(36 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.ellipse(midX, 57 + bob, bw * 0.54, 21, '#4d7c0f');
        b.ellipse(midX - 4, 53 + bob, bw * 0.36, 15, '#65a30d');
        b.ellipse(midX + 6, 60 + bob, bw * 0.34, 14, '#365314');
        // 粗黑缝合线与锈铁钉
        b.line(midX - 11, 41 + bob, midX - 6, 73 + bob, '#18181b', 1);
        for (let sy = 44; sy <= 70; sy += 5) {
          b.hline(midX - 12, midX - 7, sy + bob, '#18181b');
        }
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          // 裂开的巨腹：泛白肋骨 + 墨绿腐毒肠腔
          b.ellipse(fx, 57 + bob, 9.5, 8.5, '#14532d');
          b.ellipse(fx, 58 + bob, 6.5, 5.5, '#84cc16');
          b.hline(fx - 7, fx + 7, 52 + bob, '#e2e8f0');
          b.hline(fx - 6, fx + 6, 56 + bob, '#cbd5e1');
          b.hline(fx - 5, fx + 5, 60 + bob, '#e2e8f0');
          // 沾满暗红干涸血渍的破烂黑皮屠夫围裙
          b.rect(fx - 12, 65 + bob, 24, 15, '#292524');
          b.rect(fx - 9, 67 + bob, 5, 6, '#7f1d1d');
          b.rect(fx + 3, 70 + bob, 6, 5, '#991b1b');
          // 斜绕肩背的粗重锈铁链
          b.line(bLeft + 3, 40 + bob, bLeft + bw - 4, 66 + bob, '#52525b', 3);
          b.px(fx - 3, 49 + bob, '#cbd5e1');
          b.px(fx + 4, 56 + bob, '#94a3b8');
        }
        // 极其粗壮的缝合巨臂 + 肩头生锈挂肉铁钩
        const armLift = casting ? -9 : Math.round(stepPhase * 2.5);
        b.rect(bLeft - 9, 43 + bob + armLift, 10, 21, '#65a30d');
        b.rect(bLeft - 9, 43 + bob + armLift, 4, 21, '#84cc16');
        b.hline(bLeft - 9, bLeft, 53 + bob + armLift, '#18181b');
        b.rect(bLeft + bw - 1, 43 + bob - armLift, 10, 21, '#3f6212');
        b.hline(bLeft + bw - 1, bLeft + bw + 8, 53 + bob - armLift, '#18181b');
        // 肩头锈铁挂肉钩与骨刺
        b.line(bLeft - 4, 41 + bob, bLeft - 11, 29 + bob, '#71717a', 2);
        b.px(bLeft - 11, 28 + bob, '#ef4444');
        b.line(bLeft + bw + 4, 41 + bob, bLeft + bw + 11, 30 + bob, '#cbd5e1', 2);
      }
      if (layers.head) {
        // 歪斜嵌在厚实肉肩上的畸形小巨颅：一绿眼一缝死眼 + 歪嘴獠牙滴绿涎
        const hy = bob + 5;
        b.ellipse(midX + 1, 27 + hy, 10.2, 9.2, '#65a30d');
        b.ellipse(midX - 2, 24 + hy, 6.2, 5, '#84cc16');
        // 颅顶缝合疤痕与锈铁钉
        b.line(midX - 3, 18 + hy, midX + 3, 25 + hy, '#18181b', 1);
        b.px(midX + 2, 19 + hy, '#94a3b8');
        if (pose.faceAlpha > 0.1) {
          // 左眼浑浊幽绿，右眼粗黑麻线叉字缝死！
          b.rect(midX - 6 + ex, 24 + hy, 4, 4, '#09090b');
          b.rect(midX - 5 + ex, 25 + hy, 2, 2, '#bef264');
          b.line(midX + 2 + ex, 24 + hy, midX + 6 + ex, 28 + hy, '#18181b', 1);
          b.line(midX + 6 + ex, 24 + hy, midX + 2 + ex, 28 + hy, '#18181b', 1);
          // 裂开歪嘴、焦黄参差獠牙与滴落墨绿腐液
          b.rect(midX - 6 + ex, 31 + hy, 12, 4, '#14532d');
          b.px(midX - 4 + ex, 31 + hy, '#fef08a');
          b.px(midX, 32 + hy, '#fef08a');
          b.px(midX + 4 + ex, 31 + hy, '#fef08a');
          const drip = Math.floor((opts.timeMs / 130) % 5);
          b.line(midX + 2 + ex, 35 + hy, midX + 2 + ex, 37 + hy + drip, '#a3e635', 1);
        }
      }
    } else {
      // ==================== 4. 瑞文戴尔男爵（斯坦索姆死亡骑士领主） ====================
      if (layers.body) {
        // 黑铁幽蓝符文重板战靴（仅在移动时迈步抬靴与前后摆动，代步呼吸/待机时双脚稳立不乱走）
        const bootStrideL = moving ? Math.round(Math.sin(bTimeMs * 0.0115) * 3.2) : 0;
        const bootStrideR = -bootStrideL;
        for (const [bx, lift, bootStride] of [
          [lx, lyLift, bootStrideL],
          [rx, ryLift, bootStrideR],
        ] as const) {
          const bootX = bx + bootStride;
          const bootY = 76 + lift;
          const bootH = Math.max(12, 16 + lift);
          b.rect(bootX, bootY, 8, bootH, '#1e293b');
          b.rect(bootX + 1, bootY + 1, 3, Math.max(10, bootH - 2), '#475569');
          b.rect(bootX + 6, bootY + 1, 2, Math.max(10, bootH - 2), '#090d16');
          b.hline(bootX - 1, bootX + 8, bootY, '#38bdf8');
          b.px(bootX + 3, bootY + Math.min(7, bootH - 2), '#7dd3fc');
          if (lift < -1) {
            b.px(bootX + (bootStride >= 0 ? 8 : -1), bootY + bootH - 2, '#38bdf8');
          }
        }
        // 黑铁幽蓝死灵符文重板甲 + 紫黑战裙
        const bw = Math.round(28 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft, 60 + bob, bw, 17, '#1e1b4b');
        b.rect(bLeft, 40 + bob, bw, 21, '#1e293b');
        b.rect(bLeft, 40 + bob, 5, 21, '#475569');
        b.rect(bLeft + bw - 5, 40 + bob, 5, 21, '#090d16');
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          // 胸甲幽蓝死灵符文核心 + 天灾骸骨战袍前片
          b.rect(fx - 6, 43 + bob, 12, 33, '#0f172a');
          b.rect(fx - 6, 43 + bob, 1, 33, '#38bdf8');
          b.rect(fx + 5, 43 + bob, 1, 33, '#38bdf8');
          b.ellipse(fx, 49 + bob, 3.8, 4.5, '#0284c7');
          b.ellipse(fx, 49 + bob, 2, 2.5, '#7dd3fc');
          b.px(fx, 49 + bob, '#ffffff');
          // 骷髅头腰带扣
          b.rect(bLeft - 1, 57 + bob, bw + 2, 5, '#0f172a');
          b.hline(bLeft, bLeft + bw - 1, 57 + bob, '#64748b');
          b.ellipse(fx, 59 + bob, 3.5, 3, '#e2e8f0');
          b.px(fx - 1, 59 + bob, '#38bdf8');
          b.px(fx + 1, 59 + bob, '#38bdf8');
        }
        // 黑铁符文双臂（施法高举符文巨剑）
        const lArmY = 44 + bob + (casting ? -5 : Math.round(stepPhase * 2));
        const rArmY = 44 + bob + (casting ? -9 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 7, lArmY, 7, 14, '#334155');
        b.hline(bLeft - 7, bLeft - 1, lArmY + 9, '#38bdf8');
        b.rect(bLeft + bw, rArmY, 7, 14, '#1e293b');
        b.hline(bLeft + bw, bLeft + bw + 6, rArmY + 9, '#38bdf8');
        // 双层尖刺白骨/骷髅重肩甲
        const ls = 1 - cos * 0.16;
        const rs = 1 + cos * 0.16;
        for (const [sx, sc, side] of [
          [bLeft - 4, ls, -1],
          [bLeft + bw + 4, rs, 1],
        ] as const) {
          b.ellipse(sx, 42 + bob, 9.5 * sc, 6.6, '#0f172a');
          b.ellipse(sx, 41 + bob, 7.2 * sc, 4.8, '#334155');
          b.ellipse(sx, 41 + bob, 3.6 * sc, 3, '#e2e8f0'); // 肩甲骷髅浮雕
          b.px(sx, 41 + bob, '#38bdf8');
          // 寒铁尖刺
          b.line(sx, 37 + bob, sx + side * 7, 27 + bob, '#cbd5e1', 2);
          b.px(sx + side * 7, 26 + bob, '#7dd3fc');
        }
      }
      if (layers.head) {
        // 青灰惨白高傲亡灵脸 + 银白垂肩长发 + 寒铁尖刺死骑王冠 + 冰蓝幽火双眸
        b.ellipse(midX, 27 + bob, 10.4, 10.2, '#94a3b8');
        b.ellipse(midX - 2, 24 + bob, 6.2, 5.2, '#cbd5e1');
        // 银白凌乱长发垂落双侧
        b.rect(midX - 11, 21 + bob, 3, 19, '#e2e8f0');
        b.rect(midX + 8, 21 + bob, 3, 19, '#cbd5e1');
        // 寒铁尖刺死骑王冠
        b.rect(midX - 10, 15 + bob, 20, 5, '#1e293b');
        b.hline(midX - 10, midX + 9, 19 + bob, '#38bdf8');
        b.line(midX - 7, 15 + bob, midX - 9, 8 + bob, '#94a3b8', 2);
        b.line(midX, 15 + bob, midX, 6 + bob, '#cbd5e1', 2);
        b.line(midX + 7, 15 + bob, midX + 9, 8 + bob, '#94a3b8', 2);
        b.px(midX, 6 + bob, '#7dd3fc');
        if (pose.faceAlpha > 0.1) {
          // 深陷眼窝 + 燃烧冰冷幽蓝亡灵鬼火双瞳
          b.rect(midX - 7 + ex, 24 + bob, 5, 4, '#09090b');
          b.rect(midX + 2 + ex, 24 + bob, 5, 4, '#09090b');
          b.rect(midX - 6 + ex, 25 + bob, 3, 2, '#38bdf8');
          b.rect(midX + 3 + ex, 25 + bob, 3, 2, '#38bdf8');
          b.px(midX - 5 + ex, 25 + bob, '#ffffff');
          b.px(midX + 4 + ex, 25 + bob, '#ffffff');
          // 冷酷紧抿嘴线
          b.hline(midX - 3 + ex, midX + 3 + ex, 33 + bob, '#334155');
        } else {
          // 背面银白及肩长发
          b.ellipse(midX, 27 + bob, 11, 10, '#cbd5e1');
          b.rect(midX - 8, 33 + bob, 16, 12, '#e2e8f0');
        }
      }
    }
  };

  const drawMainWpn = () => {
    if (!layers.weapon) return;
    const wy = bob + (casting ? -5 : 0);
    const tilt = Math.round(cos * 5 - sin * 2);

    if (opts.bossId === 'willey') {
      // 中型前膛便携榴弹炮（横向炮锚点：握持点在左侧 30%，绕持握手部旋转）
      const gx = casting ? frontCastX : mainX;
      const gy = 50 + wy;
      const dirX = casting ? cos : cos * 0.75;
      const dirY = casting ? -0.22 : -0.78;
      const cannonAngle = Math.atan2(dirY, Math.abs(dirX) < 0.08 ? (cos >= 0 ? 0.08 : -0.08) : dirX);
      const totalLen = casting ? 28 : 24;
      const seg = computeWeaponSegmentFromHand(gx, gy, totalLen, cannonAngle, 'cannon');
      const muzzleX = Math.round(seg.tipX);
      const muzzleY = Math.round(seg.tipY);
      const buttX = Math.round(seg.baseX);
      const buttY = Math.round(seg.baseY + 2);

      const ironMatte = '#3f4652';     // 暗铁灰锻铁主色
      const ironDark = '#1f242d';      // 氧化暗沉与管壁浅坑/碳垢
      const ironHi = '#64748b';        // 哑光金属棱线
      const rustSpot = '#7c2d12';      // 细碎锈斑与铁箍锈蚀
      const woodStock = '#4a2c18';     // 厚实硬木炮托
      const woodScratch = '#784828';   // 木托表层划痕
      const leatherOld = '#3b2314';    // 深棕旧皮握把/肩托/老旧绑带
      const leatherFray = '#78716c';   // 皮面干裂起毛
      const canvasPouch = '#575046';   // 帆布弹药小包（沾火药灰）
      const crimsonMark = '#7f1d1d';   // 零星暗红漆痕与褪色血色徽记

      // 后侧简易肩托与老旧发硬皮革绑带
      b.line(buttX, buttY, buttX - 3, buttY + 5, leatherOld, 2);
      b.line(buttX - 1, buttY + 2, buttX + 3, buttY + 3, '#291a10', 1); // 老旧发硬绑带
      b.px(buttX - 3, buttY + 6, leatherFray); // 干裂起毛皮丝

      // 厚实硬木炮托（表层划痕密布、零星暗红漆痕）+ 多层兽皮缠绕握把（干裂起毛）
      b.line(buttX, buttY, gx, gy + 2, woodStock, 5);
      b.px(buttX + 1, buttY - 1, woodScratch); // 木托表层划痕
      b.px(buttX + 3, buttY + 1, woodScratch);
      b.px(buttX + 2, buttY, crimsonMark); // 零星暗红漆痕
      // 握把多层兽皮缠绕与干裂起毛
      b.rect(gx - 3, gy + 1, 5, 6, leatherOld);
      b.hline(gx - 3, gx + 1, gy + 2, '#5c3822');
      b.hline(gx - 3, gx + 1, gy + 4, '#24140b');
      b.px(gx - 3, gy + 5, leatherFray);
      b.px(gx + 2, gy + 3, leatherFray);

      // 厚重锻铁炮管（暗铁灰、管壁浅坑、细碎锈斑、火门槽积黑火药碳垢、侧面褪色暗红血色徽记）
      b.line(gx, gy + 1, muzzleX, muzzleY, ironMatte, 6);
      b.line(gx + 1, gy, muzzleX, muzzleY - 1, ironHi, 2);
      // 管壁浅坑与细碎锈斑
      const midPipeX = Math.round((gx + muzzleX) * 0.5);
      const midPipeY = Math.round((gy + muzzleY) * 0.5);
      b.px(midPipeX - 2, midPipeY + 1, ironDark); // 管壁浅坑
      b.px(midPipeX + 2, midPipeY - 1, rustSpot); // 细碎锈斑
      b.px(gx + 3, gy - 2, rustSpot);
      // 火门槽积黑火药碳垢 + 炮身侧面残存褪色暗红血色徽记
      b.rect(gx + 2, gy - 1, 3, 2, '#111318'); // 火门槽碳垢
      b.px(midPipeX, midPipeY + 2, crimsonMark); // 褪色暗红血色徽记
      b.px(midPipeX + 1, midPipeY + 2, '#991b1b');

      // 炮管上方小型引火击发机构（金属件氧化暗沉）
      b.rect(gx + 3, gy - 4, 4, 3, ironDark);
      b.px(gx + 4, gy - 5, ironHi);
      b.px(gx + 6, gy - 4, rustSpot);

      // 三道铁箍锁紧炮身（氧化暗沉 + 锈蚀）
      for (const [hr, rCol] of [
        [0.25, rustSpot],
        [0.55, ironDark],
        [0.82, rustSpot],
      ] as const) {
        const hx = Math.round(gx + (muzzleX - gx) * hr);
        const hy = Math.round(gy + 1 + (muzzleY - (gy + 1)) * hr);
        b.rect(hx - 2, hy - 2, 4, 4, ironDark);
        b.px(hx - 1, hy - 2, rCol);
        b.px(hx + 1, hy + 1, ironHi);
      }

      // 炮口微微扩开（喇叭口微扩）
      b.rect(muzzleX - 3, muzzleY - 3, 6, 5, ironMatte);
      b.hline(muzzleX - 3, muzzleX + 2, muzzleY - 3, ironHi);
      b.px(muzzleX + 2, muzzleY - 1, '#090d16');

      // 炮身附带帆布弹药小包（包面沾火药灰）
      const pouchX = midPipeX - 2;
      const pouchY = midPipeY + 3;
      b.rect(pouchX, pouchY, 6, 5, canvasPouch);
      b.hline(pouchX, pouchX + 5, pouchY, '#3f3f46'); // 火药灰
      b.px(pouchX + 2, pouchY + 2, '#27272a'); // 沾火药灰斑点
      b.px(pouchX + 4, pouchY + 3, leatherOld);

      if (casting) {
        const fl = Math.floor(opts.timeMs / 85) % 2;
        b.ellipse(muzzleX + Math.round(dirX * 4), muzzleY, 6 + fl * 2, 5 + fl, '#ea580c');
        b.ellipse(muzzleX + Math.round(dirX * 3), muzzleY, 3.5, 3, '#fef08a');
        b.px(muzzleX + Math.round(dirX * 9), muzzleY - 3, '#cbd5e1');
      }
    } else if (opts.bossId === 'balnazzar') {
      if (casting) {
        // 巴纳扎尔施法：恐惧波纹与暗影能量涌动（不再绘制胸前紫球，改由左手持紫色十字架）
        const fx = frontCastX;
        const fy = 46 + bob;
        for (let i = 0; i < 8; i++) {
          const a = opts.timeMs * 0.008 + (i / 8) * Math.PI * 2;
          b.px(Math.round(fx + Math.cos(a) * 14), Math.round(fy + Math.sin(a) * 11), i % 2 === 0 ? '#a855f7' : '#e879f9');
        }
      } else {
        // 缠绕紫红邪能的恶魔利爪
        b.line(mainX - 2, 54 + wy, mainX - 5, 64 + wy, '#cbd5e1', 1);
        b.line(mainX, 54 + wy, mainX, 65 + wy, '#f8fafc', 1);
        b.line(mainX + 2, 54 + wy, mainX + 5, 64 + wy, '#e879f9', 1);
      }
    } else if (opts.bossId === 'ramstein') {
      // 拉姆斯登右手：沾血缺口巨型砍骨屠刀（短柄斧锚点：握持点在底端 5%，绕手旋转）
      const lift = casting ? -12 : 0;
      const seg = computeVerticalWeaponFromHand(mainX, 58 + wy + lift, 30, tilt * 0.6, 'axe');
      const bladeBase = seg.at(0.24);
      const cx = Math.round((bladeBase.x + seg.tipX) * 0.5);
      const bladeH = Math.max(16, bladeBase.y - seg.tipY);
      b.line(seg.baseX, seg.baseY, bladeBase.x, bladeBase.y, '#451a03', 4); // 粗木柄
      b.rect(cx - 6, seg.tipY, 12, bladeH, '#64748b'); // 宽厚砍骨巨刀身
      b.rect(cx - 6, seg.tipY, 3, bladeH, '#cbd5e1'); // 雪亮刀刃
      b.px(cx - 6, seg.tipY + 8, '#09090b'); // 砍骨缺口
      b.rect(cx - 4, seg.tipY + 3, 5, 6, '#991b1b'); // 干涸血渍
      b.px(cx + 2, seg.tipY + 2, '#18181b'); // 刀孔
    } else {
      // 瑞文戴尔男爵右手：“瑞文戴尔之剑”（短柄剑锚点：握持点在底端 5%，绕手旋转）
      if (casting) {
        const shake = Math.round(Math.sin(opts.timeMs * 0.045));
        const hx = mainX - Math.round(cos * 3) + shake;
        const hy = 46 + bob;
        const seg = computeVerticalWeaponFromHand(hx, hy, 45, -Math.round(sin * 14 + cos * 8), 'sword', 32);
        const guard = seg.at(0.12);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#0284c7', 5);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#e0f2fe', 2);
        b.line(seg.baseX, seg.baseY - 1, seg.tipX, seg.tipY, '#38bdf8', 1);
        b.rect(guard.x - 7, guard.y, 14, 3, '#475569');
        b.px(guard.x, guard.y, '#7dd3fc');
        // 死亡契约吞噬魂丝
        const drift = Math.round(Math.sin(opts.timeMs * 0.01) * 3);
        b.line(midX - 24, 62 + bob + drift, midX - 10, 50 + bob, '#4ade80', 1);
        b.line(midX + 24, 60 + bob - drift, midX + 10, 50 + bob, '#a855f7', 1);
      } else {
        const seg = computeVerticalWeaponFromHand(mainX, 60 + wy, 48, tilt, 'sword');
        const guard = seg.at(0.12);
        const mid = seg.at(0.18);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#334155', 4);
        b.line(guard.x, guard.y, seg.tipX, seg.tipY, '#38bdf8', 2);
        b.line(mid.x, mid.y, seg.tipX, seg.tipY, '#e0f2fe', 1);
        b.rect(guard.x - 6, guard.y - 1, 13, 3, '#64748b');
        b.px(guard.x, guard.y, '#38bdf8');
        b.rect(seg.baseX - 1, seg.baseY, 3, 6, '#1e1b4b');
        b.rect(seg.baseX - 2, seg.baseY + 5, 5, 3, '#38bdf8');
      }
    }
  };

  const drawOffWpn = () => {
    if (!layers.weapon) return;
    const wy = bob + (casting ? -4 : 0);
    if (opts.bossId === 'willey' && !casting) {
      // 左手拎着冒火星黑烟的圆球黑火药炸弹
      const spark = Math.floor(opts.timeMs / 100) % 2;
      b.ellipse(offX, 55 + wy, 5.5, 5.5, '#18181b');
      b.px(offX - 2, 53 + wy, '#52525b');
      b.line(offX, 49 + wy, offX + 2, 44 + wy, '#a8a29e', 1);
      b.px(offX + 2, 43 + wy, spark ? '#f97316' : '#fef08a');
    } else if (opts.bossId === 'balnazzar') {
      // 左手持紫色十字架（竖杆 + 横臂 + 紫光棱边与交汇核心）
      const cx0 = offX;
      const cy0 = 49 + wy + (casting ? -3 : 0);
      b.rect(cx0 - 1, cy0 - 11, 3, 21, '#7e22ce'); // 竖杆底座
      b.rect(cx0, cy0 - 10, 1, 19, '#d8b4fe'); // 竖杆亮棱
      b.rect(cx0 - 6, cy0 - 6, 13, 3, '#7e22ce'); // 横臂底座
      b.hline(cx0 - 5, cx0 + 5, cy0 - 5, '#e879f9'); // 横臂亮脊
      b.rect(cx0 - 1, cy0 - 6, 3, 3, '#a855f7'); // 十字交汇处
      b.px(cx0, cy0 - 5, '#fdf4ff'); // 中心紫白高光
      b.px(cx0, cy0 - 11, '#c084fc'); // 顶尖
      b.px(cx0 - 6, cy0 - 5, '#c084fc'); // 左端
      b.px(cx0 + 6, cy0 - 5, '#c084fc'); // 右端
    } else if (opts.bossId === 'ramstein') {
      // 左手带血沉重铁链肉钩
      const swing = Math.round(Math.sin(opts.timeMs * 0.012) * 2);
      b.line(offX, 50 + wy, offX + swing, 67 + wy, '#52525b', 2);
      b.line(offX + swing, 67 + wy, offX + swing + 5, 63 + wy, '#cbd5e1', 2);
      b.px(offX + swing + 5, 62 + wy, '#ef4444');
    } else if (opts.bossId === 'rivendare' && !casting) {
      // 左手凝聚暗紫幽蓝死亡契约魂火
      const pulse = Math.round(Math.sin(opts.timeMs * 0.014) * 1.5);
      b.ellipse(offX, 54 + wy, 4 + pulse * 0.4, 4 + pulse * 0.4, '#4c1d95');
      b.ellipse(offX, 54 + wy, 2.2, 2.2, '#38bdf8');
    }
  };

  const isFrontCastBoss = casting && (opts.bossId === 'balnazzar' || opts.bossId === 'willey');
  const isMainFront = isFrontCastBoss ? frontCastFront : mainFront;

  if (!isMainFront) drawMainWpn();
  if (!offFront) drawOffWpn();
  if (!cloakFront) drawCloakOrWings();
  drawBodyAndHead();
  if (cloakFront) drawCloakOrWings();
  if (offFront) drawOffWpn();
  if (isMainFront) drawMainWpn();

  const outlined = applyPixelOutline(b.canvas, '#0b0e14');
  octx.drawImage(outlined, 0, 0);

  if (hitting) {
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = 'rgba(255, 105, 105, 0.45)';
    octx.fillRect(0, 0, W, H);
    octx.globalCompositeOperation = 'source-over';
  }

      return spriteCanvas;
    },
  });
}

/** 渲染斯坦索姆 6 种小怪与召唤物（64×76 精雕像素） */
export function renderShAddPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: { addId: ShAddId; rad: number; timeMs: number; scale?: number }
) {
  const { pose, cos, sin } = getContinuousPose(opts.rad);
  const bob = Math.round(Math.sin(opts.timeMs * 0.009) * 1.5);
  const scale = opts.scale ?? 1.55;
  const W = 64;
  const H = 76;
  const midX = 32;
  const yawBucket = computeYawBucket(opts.rad);
  const animBucket = computeAnimBucket(opts.timeMs, 100, 12);
  const bucketTimeMs = animBucket * 100;

  displayBucketedSprite({
    ctx,
    cx,
    cy,
    width: W,
    height: H,
    scale,
    namespace: 'sh_add',
    modelId: opts.addId,
    modelVersion: 'sh-add-v2',
    variantKey: `y:${yawBucket}`,
    yawBucket,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const spriteCanvas = document.createElement('canvas');
      spriteCanvas.width = W;
      spriteCanvas.height = H;
      const octx = spriteCanvas.getContext('2d')!;
      octx.imageSmoothingEnabled = false;

      const sb = makePixBuf(W, H);
      sb.ellipse(midX, 67, 15, 4.5, 'rgba(0,0,0,0.36)');
      octx.drawImage(sb.canvas, 0, 0);

      const b = makePixBuf(W, H);
      const ex = pose.eyeBiasX * 0.85;
      const bob = Math.round(Math.sin(bTimeMs * 0.009) * 1.5);
      void bob;
      void bTimeMs;

  if (opts.addId === 'SCOURGE_ABOM') {
    // 天灾憎恶：巨型缝合亡灵构造体 · 庞大臃肿 · 灰褐腐肉色主色 + 暗黑铁链、锈铁灰
    // 多具残破尸块无序拼接缝合 · 粗麻线与生锈铁钉贯穿固定 · 皮肉深浅不一 · 溃烂肿胀与鼓胀脓泡渗浑浊黄褐脓水
    // 腐烂皮肉间嵌老旧铁板、碎骨 · 缝隙缠厚重发黑粗铁链（浓重锈迹）捆缚松散躯体
    // 头部畸形扭曲、五官错位、一只眼球脱出悬吊、另一只空洞眼窝幽暗漆黑、嘴部豁开参差碎牙外露
    // 粗壮缝合肌肉纤维扭曲隆起 · 一臂改造为沉重铁钩、另一臂为钝厚血肉巨拳 · 下肢短粗皮肉松弛下坠、脚底沾泥污与残碎血肉
    // 背部插数根腐朽木杆，悬挂腐烂布袋、脏器囊与零碎骸骨 · 周身弥漫腐坏污渍 · 体表不断滴落粘稠体液 · 缝合创口冒淡淡灰绿色亡灵雾气
    // 躯体笨重迟缓，缝合处随时有撕裂溃散迹象
    const t = opts.timeMs;
    const hulkBob = Math.round(Math.sin(t * 0.0055) * 1.4);
    const tearPulse = 0.5 + 0.5 * Math.sin(t * 0.0085);
    const swayX = Math.round(Math.sin(t * 0.0042) * 1.1);

    const fleshBase = '#7a7265';
    const fleshDark = '#564f45';
    const fleshPale = '#968c7b';
    const fleshRot = '#4a4a34';
    const pusYellow = '#b59445';
    const pusDark = '#785e24';
    const chainDark = '#18181b';
    const chainRust = '#7c2d12';
    const ironRust = '#57534e';
    const ironEdge = '#78716c';
    const boneCol = '#d6d3d1';
    const bloodGore = '#7f1d1d';
    const mudCol = '#3b2f24';
    const mistGreen = 'rgba(134, 239, 172, 0.22)';

    const bx = midX + swayX;
    const by = 45 + hulkBob;

    if (Math.abs(cos) > 0.65) {
      // 纯侧身专绘（保留原正/背面不变）：庞大前凸缝合肚腩、背插腐朽木杆与骸骨袋、侧面畸形头颅、前探沉重铁钩
      const sd = cos >= 0 ? 1 : -1;
      b.ellipse(bx, 64, 14, 3.6, 'rgba(38, 33, 24, 0.68)');
      // 背部木杆与腐烂布袋（-sd 侧）
      b.line(bx - sd * 6, by - 4, bx - sd * 13, by - 17, '#451a03', 2);
      b.ellipse(bx - sd * 12, by - 6, 4.0, 4.8, '#574a3a');
      b.line(bx - sd * 4, by - 6, bx - sd * 8, by - 18, '#5c2d12', 2);
      // 侧身粗短双腿
      const step = Math.round(Math.sin(t * 0.0055) * 2.0);
      b.rect(bx - sd * 3 - 3 - step, 53 + hulkBob, 6, 10, fleshDark);
      b.rect(bx + sd * 3 - 3 + step, 53 + hulkBob, 6, 10, fleshBase);
      b.rect(bx - 7, 62 + hulkBob, 14, 2, mudCol);
      // 侧身臃肿缝合躯体 + 前凸溃烂肚腩 + 铁链捆缚
      b.ellipse(bx + sd * 2, by, 12.5, 13.5, fleshBase);
      b.ellipse(bx + sd * 5, by + 2, 7.5, 8.5, fleshPale);
      b.line(bx - 7, by - 3, bx + 9, by + 4, chainDark, 3);
      b.px(bx, by, chainRust);
      b.px(bx + sd * 6, by + 1, pusYellow);
      b.px(bx + sd * 4, by + 4, bloodGore);
      // 侧身畸形头颅 + 悬吊眼球 + 豁口碎牙
      const hx = bx + sd * 5;
      const hy = 27 + hulkBob;
      b.ellipse(hx, hy, 7.2, 6.8, fleshBase);
      b.rect(hx + sd * 3, hy - 1, 2, 2, '#050507');
      b.line(hx + sd * 4, hy, hx + sd * 5, hy + 4, '#991b1b', 1);
      b.px(hx + sd * 5, hy + 5, '#f8fafc');
      b.rect(hx + sd * 2, hy + 3, 5, 3, '#240b0b');
      b.px(hx + sd * 4, hy + 3, boneCol);
      // 侧身沉重铁钩前臂（朝 sd 方向前挥）
      const hookX = bx + sd * 14;
      const hookY = by + 2 + Math.round(tearPulse * 2);
      b.line(bx + sd * 2, by - 5, hookX, hookY, fleshDark, 5);
      b.line(hookX, hookY, hookX + sd * 5, hookY - 4, ironRust, 3);
      b.px(hookX + sd * 5, hookY - 4, ironEdge);
      b.px(hookX + sd * 4, hookY - 2, bloodGore);
    } else {
    // 地面腐坏污渍与粘稠滴液
    b.ellipse(bx, 64, 15, 3.8, 'rgba(38, 33, 24, 0.68)');
    b.px(bx - 10, 64, mudCol);
    b.px(bx + 9, 64, bloodGore);

    // 背部插数根腐朽木杆，悬挂腐烂布袋、脏器囊与零碎骸骨（无硬质棱角）
    b.line(bx - 6, by - 4, bx - 11, by - 17, '#451a03', 2);
    b.line(bx + 2, by - 6, bx + 4, by - 19, '#5c2d12', 2);
    b.line(bx + 9, by - 3, bx + 13, by - 15, '#451a03', 2);
    // 腐烂布袋
    b.ellipse(bx - 11, by - 6, 4.2, 5.0, '#574a3a');
    b.px(bx - 11, by - 2, pusDark);
    // 脏器囊
    b.ellipse(bx - 3, by - 4, 3.5, 4.2, '#6b2136');
    b.px(bx - 3, by - 1, bloodGore);
    // 零碎骸骨
    b.line(bx + 10, by - 6, bx + 14, by - 1, boneCol, 2);
    b.px(bx + 14, by, boneCol);

    // 下肢短粗，皮肉松弛下坠，脚底沾泥污与残碎血肉
    const lLegStep = Math.round(Math.sin(t * 0.0055) * 1.3);
    const rLegStep = -lLegStep;
    for (const [lxOff, stepY, isLeft] of [
      [-8, lLegStep, true],
      [3, rLegStep, false],
    ] as const) {
      const ly = 53 + hulkBob + stepY;
      b.rect(bx + lxOff, ly, 7, 10, fleshBase);
      b.rect(bx + lxOff, ly, 2, 10, fleshPale);
      // 皮肉松弛下坠折叠
      b.ellipse(bx + lxOff + 3, ly + 8, 4.5, 2.4, fleshDark);
      // 脚底沾泥污与残碎血肉
      b.rect(bx + lxOff - 1, ly + 9, 9, 2, mudCol);
      b.px(bx + lxOff + (isLeft ? -1 : 7), ly + 10, bloodGore);
      b.px(bx + lxOff + 3, ly + 10, fleshRot);
    }

    // 庞大臃肿躯干：多具残破尸块无序拼接缝合，深浅不一，溃烂肿胀
    b.ellipse(bx, by, 15.5, 13.5, fleshDark);
    b.ellipse(bx - 3, by - 2, 11.5, 9.8, fleshBase);
    b.ellipse(bx + 5, by + 2, 9.2, 8.5, fleshRot);
    b.ellipse(bx - 6, by + 4, 6.8, 6.2, fleshPale);

    // 脓泡鼓胀，渗出浑浊黄褐脓水与腐坏污渍
    b.ellipse(bx - 7, by - 4, 2.8, 2.4, pusYellow);
    b.px(bx - 7, by - 4, '#fef08a');
    b.ellipse(bx + 7, by + 3, 3.1, 2.5, pusYellow);
    b.line(bx + 7, by + 5, bx + 7, by + 9, pusDark, 1);
    b.px(bx - 2, by + 7, pusYellow);

    // 大块腐烂皮肉之间嵌着老旧铁板、碎骨
    b.rect(bx - 11, by - 1, 5, 6, ironRust);
    b.hline(bx - 11, bx - 7, by - 1, ironEdge);
    b.px(bx - 9, by + 2, chainRust);
    b.line(bx + 2, by + 1, bx + 7, by + 5, boneCol, 2);
    b.px(bx + 4, by + 6, bloodGore);

    // 粗大麻线、生锈铁钉贯穿皮肉固定 + 缝合创口撕裂溃散迹象
    b.line(bx - 5, by - 9, bx + 4, by - 2, '#d6c7a1', 1);
    b.line(bx - 3, by + 4, bx + 6, by + 10, '#a89974', 1);
    b.line(bx - 12, by + 3, bx - 4, by + 8, chainRust, 1);
    b.px(bx - 12, by + 3, chainDark);
    b.px(bx + 6, by - 6, chainRust);
    // 撕裂创口随呼吸/脉动开合
    const gapH = tearPulse > 0.6 ? 3 : 2;
    b.rect(bx - 3, by - 1, 5, gapH, '#291515');
    b.px(bx - 1, by, bloodGore);

    // 缝隙缠绕厚重发黑的粗铁链（锈迹浓重，紧紧捆缚松散躯体）
    b.line(bx - 14, by - 6, bx + 14, by + 2, chainDark, 2);
    b.line(bx - 13, by + 5, bx + 14, by - 3, chainDark, 2);
    b.px(bx - 8, by - 4, chainRust);
    b.px(bx + 4, by, chainRust);
    b.px(bx + 9, by - 2, chainRust);
    b.px(bx - 4, by + 3, chainRust);

    // 粗壮缝合肌肉纤维扭曲隆起 + 一臂沉重铁钩、一臂钝厚血肉巨拳
    const hookSwing = Math.round(Math.sin(t * 0.0065) * 1.8);
    const fistSwing = -hookSwing;
    // 左臂（钝厚血肉巨拳 + 扭曲肌肉纤维）
    b.line(bx - 11, by - 4, bx - 16, by + 4 + fistSwing, fleshBase, 5);
    b.line(bx - 12, by - 3, bx - 15, by + 3 + fistSwing, fleshPale, 2);
    b.line(bx - 14, by - 1, bx - 16, by + 5 + fistSwing, chainDark, 1);
    b.ellipse(bx - 17, by + 8 + fistSwing, 4.5, 4.2, fleshDark);
    b.ellipse(bx - 18, by + 7 + fistSwing, 3.0, 2.8, fleshBase);
    b.px(bx - 19, by + 10 + fistSwing, bloodGore);

    // 右臂（改造为沉重铁钩）
    b.line(bx + 11, by - 4, bx + 16, by + 3 + hookSwing, fleshDark, 5);
    b.line(bx + 12, by - 2, bx + 16, by + 3 + hookSwing, chainRust, 1);
    const hookY = by + 7 + hookSwing;
    b.rect(bx + 14, hookY, 4, 4, ironRust);
    b.line(bx + 16, hookY + 3, bx + 18, hookY + 9, ironEdge, 2);
    b.line(bx + 18, hookY + 9, bx + 15, hookY + 11, ironRust, 2);
    b.px(bx + 15, hookY + 11, bloodGore);

    // 头部畸形扭曲、五官错位、一只眼球脱出悬吊、另一只空洞眼窝幽暗漆黑、嘴部豁开碎牙外露
    const hx = bx + 2;
    const hy = 27 + hulkBob + Math.round(Math.cos(t * 0.006) * 1.0);
    b.ellipse(hx, hy, 8.2, 7.2, fleshBase);
    b.ellipse(hx + 2, hy + 1, 5.5, 5.2, fleshRot);
    b.line(hx - 6, hy - 3, hx + 5, hy + 4, '#d6c7a1', 1); // 头皮缝合线
    if (pose.faceAlpha > 0.08) {
      // 错位左眼：空洞眼窝幽暗漆黑
      b.rect(hx - 5 + ex, hy - 3, 3, 3, '#050507');
      // 错位右眼：眼球脱出悬吊
      b.rect(hx + 2 + ex, hy - 1, 3, 3, '#050507');
      b.line(hx + 3 + ex, hy, hx + 4 + ex, hy + 4, '#991b1b', 1);
      b.px(hx + 4 + ex, hy + 5, '#f8fafc');
      b.px(hx + 4 + ex, hy + 5, '#dc2626');
      // 嘴部豁开，参差不齐碎牙外露
      b.rect(hx - 4 + ex, hy + 3, 8, 4, '#240b0b');
      b.px(hx - 3 + ex, hy + 3, boneCol);
      b.px(hx - 1 + ex, hy + 6, '#cbd5e1');
      b.px(hx + 2 + ex, hy + 3, boneCol);
      b.px(hx + 4 + ex, hy + 5, '#a8a29e');
    }

    // 缝合创口持续冒淡淡灰绿色亡灵雾气 + 体表滴落粘稠体液
    const mistShift = Math.floor((t / 150) % 7);
    b.ellipse(bx - 4, by - 8 - mistShift, 3.8, 2.2, mistGreen);
    b.ellipse(bx + 5, by - 6 - ((mistShift + 2) % 7), 3.4, 2.0, mistGreen);
    const dripY = 54 + ((Math.floor(t / 120) % 10) * 1.1);
    b.px(bx - 6, dripY, 'rgba(203, 213, 225, 0.55)');
    b.px(bx + 7, ((dripY + 3) % 64), pusYellow);
    }
  } else if (opts.addId === 'GARGOYLE_SENTRY') {
    // 中型石像鬼哨兵（真 8 向 3D 蹲踞骨架）：青灰粗凿石灰岩 + 暗绿苔藓 + 淡黄苏醒石纹 + 3D 收拢石翼 + 3D 分段棘尾 + 橙黄荧光眼窝
    const awakeWave = 0.5 + 0.5 * Math.sin(opts.timeMs * 0.0045);
    const isAwake = awakeWave > 0.42;
    const wakeGlow = isAwake ? (awakeWave - 0.42) / 0.58 : 0;
    const crouchBob = isAwake ? Math.round(Math.sin(opts.timeMs * 0.011) * 1.1) : 0;
    const tailTwitch = isAwake ? Math.sin(opts.timeMs * 0.013) * 1.4 : 0;

    const stoneHi = '#8b99ab';
    const stoneMain = '#64748b';
    const stoneMid = '#475569';
    const stoneDark = '#2d3748';
    const mossDark = '#2f4818';
    const mossLight = '#4d7c0f';
    const dustCol = '#cbd5e1';
    const seamGlow = wakeGlow > 0.55 ? '#fde047' : '#eab308';

    // 塔楼檐角石台基座
    b.rect(midX - 18, 60, 36, 6, '#334155');
    b.hline(midX - 19, midX + 18, 60, '#64748b');
    b.hline(midX - 18, midX + 17, 65, '#1e293b');
    b.rect(midX - 14, 62, 5, 2, mossDark);
    b.px(midX + 10, 63, mossLight);
    b.px(midX - 4, 61, dustCol);

    const rig = createCreatureRig3D({ midX, baseY: 60 + crouchBob, cos, sin, pitchY: 0.34 });
    const items: DepthDrawItem[] = [];

    // 1. 3D 分段棘刺石尾（f=-7..-19）
    const t0 = rig.project(-7, 0, 5);
    const t1 = rig.project(-14, tailTwitch, 2);
    const t2 = rig.project(-19, tailTwitch * 1.3, -1);
    items.push({
      z: (t0.z + t2.z) * 0.5,
      draw: () => {
        b.line(t0.x, t0.y, t1.x, t1.y, stoneMain, 3);
        b.line(t1.x, t1.y, t2.x, t2.y, stoneMid, 2);
        b.px(t1.x, t1.y - 2, stoneHi);
        b.px(t2.x, t2.y - 2, isAwake ? '#fde047' : stoneHi);
      },
    });

    // 2. 左右 3D 收拢石质膜翼（锚定背肩 f=-3, s=±6, u=22，按 z 排序）
    for (const side of [-1, 1] as const) {
      const w0 = rig.project(-3, side * 6, 22);
      const w1 = rig.project(-8, side * 14, 27);
      const w2 = rig.project(-9, side * 15, 8);
      items.push({
        z: (w0.z + w2.z) * 0.5,
        draw: () => {
          b.line(w0.x, w0.y, w1.x, w1.y, stoneHi, 3);
          b.line(w1.x, w1.y, w2.x, w2.y, side < 0 ? stoneMain : stoneMid, 4);
          b.line(w1.x, w1.y + 4, w2.x, w2.y - 4, wakeGlow > 0.2 ? seamGlow : stoneDark, 1);
          b.px(w2.x, w2.y + 1, mossDark);
        },
      });
    }

    // 3. 短粗石爪四肢（扣抓石台）
    for (const [fLeg, sLeg, col] of [
      [4, -7, stoneMain],
      [4, 7, stoneMid],
      [-5, -6, stoneMid],
      [-5, 6, stoneDark],
    ] as const) {
      const hip = rig.project(fLeg, sLeg, 11);
      const paw = rig.project(fLeg + 1.5, sLeg, 1);
      items.push({
        z: hip.z,
        draw: () => {
          b.line(hip.x, hip.y, paw.x, paw.y, col, 5);
          b.rect(paw.x - 3, paw.y - 1, 6, 4, stoneDark);
          b.hline(paw.x - 3, paw.x + 2, paw.y - 1, stoneHi);
          b.px(paw.x, paw.y + 2, dustCol);
        },
      });
    }

    // 4. 粗凿石灰岩躯体 + 石缝微光 + 背脊三角石棘
    const torso = rig.project(0, 0, 14);
    items.push({
      z: torso.z,
      draw: () => {
        const trx = Math.round(rig.foreshortenX(7.5, 9.0));
        b.rect(torso.x - trx, torso.y - 7, trx * 2, 15, stoneMain);
        b.rect(torso.x - trx, torso.y - 7, 3, 15, stoneHi);
        b.rect(torso.x + trx - 3, torso.y - 7, 3, 15, stoneDark);
        b.hline(torso.x - trx, torso.x + trx - 1, torso.y - 2, stoneDark);
        b.hline(torso.x - trx + 1, torso.x + trx - 2, torso.y + 3, stoneDark);
        b.rect(torso.x - trx + 1, torso.y, 3, 2, mossDark);
        b.px(torso.x - trx + 2, torso.y, mossLight);
        if (wakeGlow > 0.15) {
          b.px(torso.x, torso.y - 2, seamGlow);
          b.px(torso.x - 3, torso.y + 3, seamGlow);
          b.px(torso.x + 3, torso.y + 3, seamGlow);
        }
        // 背脊石棘（背视/侧视清晰可见）
        if (rig.isBack || rig.absCos > 0.35) {
          for (let i = 0; i < 3; i++) {
            const sp = rig.project(-4, 0, 21 - i * 5);
            b.line(sp.x, sp.y + 1, sp.x - Math.round(cos * 3), sp.y - 2, stoneHi, 2);
          }
        }
      },
    });

    // 5. 狰狞兽面石首 + 3D 短尖双角 + 橙黄荧光眼窝 + 石质尖牙
    const head = rig.project(3.5, 0, 31);
    const snout = rig.project(8.5, 0, 28);
    const hornL = rig.project(1, -8, 41);
    const hornR = rig.project(1, 8, 41);
    const eyeL = rig.project(6.5, -3.2, 32);
    const eyeR = rig.project(6.5, 3.2, 32);
    items.push({
      z: head.z + 1.2,
      draw: () => {
        b.line(head.x - 2, head.y - 4, hornL.x, hornL.y, stoneHi, 2);
        b.px(hornL.x, hornL.y, dustCol);
        b.line(head.x + 2, head.y - 4, hornR.x, hornR.y, stoneMid, 2);
        b.px(hornR.x, hornR.y, stoneHi);
        b.ellipse(head.x, head.y, rig.foreshortenX(7.8, 8.0), 7.0, stoneMain);
        b.ellipse(head.x - 1, head.y - 2, rig.foreshortenX(4.4, 4.6), 3.6, stoneHi);
        if (!rig.isBack) {
          const eyeCol = isAwake ? '#fbbf24' : '#d97706';
          for (const [es, ep] of [
            [-3.2, eyeL],
            [3.2, eyeR],
          ] as const) {
            if (!rig.isFaceFeatureVisible(6.5, es, 3.5)) continue;
            b.rect(ep.x - 1, ep.y - 1, 3, 2, stoneDark);
            b.hline(ep.x - 1, ep.x + 1, ep.y, eyeCol);
            if (wakeGlow > 0.4) b.px(ep.x, ep.y, '#fef08a');
          }
          // 阔口与石质尖牙
          const mw = Math.round(rig.foreshortenX(7, 9));
          b.rect(snout.x - Math.round(mw * 0.5), snout.y, mw, 4, '#1e293b');
          b.px(snout.x - 2, snout.y, '#cbd5e1');
          b.px(snout.x + 1, snout.y, '#cbd5e1');
          b.px(snout.x, snout.y + 3, '#94a3b8');
        }
      },
    });

    flushDepthSorted(items);
  } else if (opts.addId === 'rifleman') {
    // 血色火枪手：红白血色皮帽火枪兵 + 长管燧发火枪与枪口火星
    const step = Math.round(Math.sin(opts.timeMs * 0.012) * 1.2);
    if (Math.abs(cos) > 0.65) {
      // 纯侧身专绘（保留原正/背面不变）：侧身错步、收窄红白制服、侧视红皮帽与单眼、朝 sd 平端长管火绳枪
      const sd = cos >= 0 ? 1 : -1;
      b.rect(midX - sd * 2 - 2 - step, 52 + bob, 4, 13, '#292524');
      b.rect(midX + sd * 2 - 2 + step, 52 + bob, 5, 13, '#44403c');
      b.rect(midX - 5, 35 + bob, 10, 17, '#991b1b');
      b.rect(sd > 0 ? midX + 1 : midX - 5, 38 + bob, 4, 9, '#f8fafc');
      b.hline(midX - 5, midX + 4, 49 + bob, '#451a03');
      b.ellipse(midX, 24 + bob, 6.8, 7.4, '#ebb48c');
      b.rect(midX + sd * 5, 24 + bob, 2, 3, '#ebb48c');
      b.ellipse(midX, 18 + bob, 8.0, 3.6, '#7f1d1d');
      b.hline(midX - 6, midX + 6, 19 + bob, '#eab308');
      b.rect(midX + sd * 3, 24 + bob, 2, 2, '#1e293b');
      // 侧身平端长管火绳枪（朝向 sd）
      const buttX = midX - sd * 3;
      const muzzleX = midX + sd * 20;
      const gunY = 41 + bob;
      b.line(buttX, gunY + 3, midX + sd * 5, gunY, '#5c3317', 4);
      b.line(midX + sd * 5, gunY, muzzleX, gunY - 2, '#4b5563', 3);
      b.px(midX + sd * 11, gunY - 1, '#9a3412');
      b.rect(muzzleX - 1, gunY - 4, 3, 4, '#64748b');
      if (Math.floor(opts.timeMs / 240) % 3 === 0) {
        b.px(muzzleX + sd * 2, gunY - 2, '#f97316');
        b.px(muzzleX + sd * 3, gunY - 3, '#fef08a');
      }
    } else {
    b.rect(midX - 6, 52 + bob + step, 5, 13, '#44403c');
    b.rect(midX + 1, 52 + bob - step, 5, 13, '#292524');
    b.rect(midX - 8, 35 + bob, 16, 17, '#991b1b');
    b.rect(midX - 7, 35 + bob, 3, 17, '#dc2626');
    b.rect(midX - 2, 38 + bob, 4, 9, '#f8fafc');
    b.hline(midX - 8, midX + 7, 49 + bob, '#451a03');
    b.ellipse(midX, 24 + bob, 7.5, 7.5, '#ebb48c');
    b.ellipse(midX, 18 + bob, 8.5, 3.8, '#7f1d1d');
    b.hline(midX - 7, midX + 7, 19 + bob, '#eab308');
    if (pose.faceAlpha > 0.1) {
      b.rect(midX - 4 + ex, 24 + bob, 2, 2, '#1e293b');
      b.rect(midX + 2 + ex, 24 + bob, 2, 2, '#1e293b');
    }
    // 长管前膛火绳火枪（长器械尺寸：深棕老木 + 暗铁灰 + 零星暗红漆迹）
    const gunX = Math.round(midX + cos * 6 - sin * 14);
    const gunButtX = gunX - 3;
    const gunButtY = 54 + bob;
    const gunMuzzleX = gunX + 7;
    const gunMuzzleY = 17 + bob;

    const woodDark = '#3b2010';     // 深棕老木底色
    const woodMid = '#5c3317';      // 老木纹路
    const woodGloss = '#854d27';    // 握柄长期摩挲包浆发亮
    const woodScratch = '#a16207';  // 木质浅划痕
    const ironMatte = '#4b5563';    // 锻打熟铁哑光暗铁灰
    const ironDark = '#27272a';     // 积碳与暗铁缝
    const rustLight = '#9a3412';    // 细碎锈点与深浅锈迹
    const rustDeep = '#7c2d12';
    const redPaint = '#7f1d1d';     // 零星褪色暗红漆迹
    const sootAsh = '#18181b';      // 黑火药残渣与细灰
    const strapLeather = '#3f2a1d'; // 干裂起毛皮质挂带

    // 枪托尾部干裂起毛皮质挂带
    b.line(gunButtX - 1, gunButtY + 2, gunButtX - 5, gunButtY + 8, strapLeather, 2);
    b.px(gunButtX - 6, gunButtY + 9, '#78716c'); // 干裂起毛皮丝
    b.px(gunButtX - 4, gunButtY + 10, '#57534e');

    // 深色硬木枪托 + 握柄长期摩挲包浆发亮 + 木质浅划痕 + 侧面褪色暗红漆迹
    b.line(gunButtX, gunButtY, gunX + 2, 43 + bob, woodDark, 4);
    b.line(gunButtX + 1, gunButtY - 1, gunX + 2, 44 + bob, woodGloss, 2); // 握柄包浆发亮
    b.px(gunButtX, gunButtY - 2, woodScratch); // 木质浅划痕
    b.px(gunX + 1, 46 + bob, woodScratch);
    b.px(gunButtX + 2, gunButtY - 1, redPaint); // 零星褪色暗红漆迹
    b.px(gunX, 45 + bob, '#991b1b'); // 磨损斑驳暗红漆

    // 枪身下侧预装通条（木杆同枪身木料 + 暗沉铁头 + 缝隙黑火药细灰）
    b.line(gunX + 1, 43 + bob, gunMuzzleX - 1, gunMuzzleY + 4, woodMid, 1);
    b.px(gunMuzzleX, gunMuzzleY + 2, ironMatte); // 通条暗沉铁头
    b.px(gunX + 3, 36 + bob, sootAsh); // 缝隙黑火药细灰

    // 长管锻打熟铁枪管（管壁厚薄不均、表层细碎锈点、金属哑光）
    b.line(gunX + 2, 43 + bob, gunMuzzleX, gunMuzzleY, ironMatte, 3);
    b.line(gunX + 3, 42 + bob, gunMuzzleX + 1, gunMuzzleY + 1, ironDark, 1); // 管壁厚薄不均/积碳
    b.px(gunX + 4, 34 + bob, rustLight); // 表层细碎锈点
    b.px(gunX + 5, 25 + bob, rustDeep);
    b.px(gunMuzzleX - 1, gunMuzzleY + 5, rustLight);

    // 箍管铁环三道（锈迹深浅不一 + 金属接缝积碳）
    for (const [hr, rCol] of [
      [0.24, rustLight],
      [0.54, rustDeep],
      [0.84, rustLight],
    ] as const) {
      const hx = Math.round((gunX + 2) + (gunMuzzleX - (gunX + 2)) * hr);
      const hy = Math.round((43 + bob) + (gunMuzzleY - (43 + bob)) * hr);
      b.rect(hx - 2, hy - 1, 4, 3, ironDark);
      b.px(hx - 2, hy, rCol);
      b.px(hx + 1, hy - 1, rCol);
    }

    // 枪口喇叭状微微外扩
    b.rect(gunMuzzleX - 2, gunMuzzleY - 2, 5, 3, ironMatte);
    b.px(gunMuzzleX - 2, gunMuzzleY - 2, '#64748b');
    b.px(gunMuzzleX + 2, gunMuzzleY - 2, rustDeep);

    // 火绳机构在枪身右侧：锈蚀火绳夹、焦黑火绳残段、燧槽黑火药残渣
    const lockX = gunX + 4;
    const lockY = 41 + bob;
    b.rect(lockX, lockY, 3, 3, sootAsh); // 燧槽积黑火药残渣
    b.px(lockX + 1, lockY - 1, rustDeep); // 锈蚀火绳夹
    b.line(lockX + 2, lockY - 1, lockX + 5, lockY - 4, '#27272a', 1); // 焦黑火绳残段
    b.px(lockX + 5, lockY - 4, '#52525b');

    if (Math.floor(opts.timeMs / 240) % 3 === 0) {
      b.px(gunMuzzleX + 2, gunMuzzleY - 3, '#f97316');
      b.px(gunMuzzleX + 3, gunMuzzleY - 4, '#fef08a');
    }
    }
  } else if (opts.addId === 'ACOLYTE_ZIGGURAT') {
    // 通灵塔侍僧：人形中等偏瘦高亡灵侍僧 · 主色灰黑 + 暗青/幽绿/淡紫暗影微光 · 佝偻拘谨站姿与僵硬躯体 · 紧绷灰黑破烂兜帽长袍（压低帽檐遮大半面孔、腐朽发脆、孔洞撕裂、腐泥/尸尘/暗渍、僵硬衣褶、拖摆沾腐苔） · 苍白灰败面皮、凹陷深黑眼窝浮动淡青幽光、干瘪内收嘴唇、突出颧骨、尸斑与淡紫暗影纹路 · 硬化发黑皮质腰带、锈蚀铁扣、悬挂骨质死灵祷文册/骷髅雕饰/小型献祭骨刃 · 前臂薄腐皮护片、枯瘦指尖与灰黑修长指甲 · 指尖细碎流动暗影粒子与周身淡淡灰黑暗影轻烟
    const hunchX = Math.round(Math.sin(opts.timeMs * 0.007) * 0.9);
    const stiffBob = bob + 2;
    const bx = midX + hunchX;

    const robeBase = '#27272a';     // 灰黑主色长袍
    const robeDark = '#18181b';     // 僵硬暗褶与腐朽深色
    const robeFragile = '#3f3f46';  // 腐朽发脆哑光灰黑
    const mudSilt = '#3b2f24';      // 腐泥与尸尘暗渍
    const rotMoss = '#3f6212';      // 下摆沾染腐苔
    const skinPale = '#9ca3af';     // 苍白灰败面皮
    const skinShade = '#6b7280';    // 颧骨与暗影面肌
    const eyeHollow = '#09090b';    // 凹陷深黑眼窝
    const cyanGlow = '#5eead4';     // 淡青幽光
    const greenGlow = '#4ade80';    // 暗影幽绿微光
    const purpleVein = '#a855f7';   // 淡紫暗影纹路
    const beltLeather = '#1c1917';  // 硬化发黑皮质腰带
    const boneCol = '#e2e8f0';      // 骨质祷文册/骷髅/献祭骨刃

    // 周身持续飘散淡淡的灰黑色暗影轻烟
    const wispStep = Math.floor((opts.timeMs / 130) % 10);
    for (const [wxOff, wyBase, col] of [
      [-12, 44, 'rgba(148, 163, 184, 0.28)'],
      [12, 48, 'rgba(94, 234, 212, 0.22)'],
      [0, 34, 'rgba(113, 113, 122, 0.25)'],
    ] as const) {
      const wy = wyBase - wispStep * 2;
      const wx = bx + wxOff + Math.round(Math.sin(opts.timeMs * 0.008 + wyBase) * 2);
      b.ellipse(wx, wy, 3.5, 2, col);
    }

    if (Math.abs(cos) > 0.65) {
      // 纯侧身专绘（保留原正/背面不变）：佝偻前倾侧身兜帽长袍、腰挂骨质祷文册、前探枯瘦暗影长指
      const sd = cos >= 0 ? 1 : -1;
      for (let y = 34; y <= 63; y++) {
        const t = (y - 34) / 29;
        const half = Math.round(4.2 + t * 3.8);
        b.hline(bx - half, bx + half, y + stiffBob, y > 58 ? mudSilt : robeBase);
        b.px(bx - sd * half, y + stiffBob, robeDark);
        if (y >= 61 && y % 2 === 0) b.px(bx + sd * (half - 1), y + stiffBob, rotMoss);
      }
      b.hline(bx - 5, bx + 5, 46 + stiffBob, beltLeather);
      b.rect(bx - sd * 3 - 1, 47 + stiffBob, 3, 4, boneCol); // 腰侧骨质祷文册
      // 侧身压低兜帽 + 苍白侧脸与单只淡青幽光眼窝
      const hy = 23 + stiffBob;
      b.ellipse(bx + sd * 2, hy + 2, 6.2, 6.4, skinPale);
      b.rect(bx + sd * 5, hy + 1, 2, 3, eyeHollow);
      b.px(bx + sd * 5, hy + 2, cyanGlow);
      b.ellipse(bx, hy - 2, 8.2, 7.2, robeFragile);
      b.rect(bx - 7, hy - 1, 14, 3, robeDark);
      // 侧身前探枯瘦手臂与暗影粒子
      const handX = bx + sd * 10;
      const handY = 44 + stiffBob;
      b.line(bx, 37 + stiffBob, handX, handY, robeBase, 3);
      b.rect(handX - 1, handY - 1, 3, 2, skinPale);
      b.line(handX + sd, handY + 1, handX + sd * 3, handY + 3, '#27272a', 1);
      b.px(handX + sd * 3, handY - 2, cyanGlow);
      b.px(handX + sd * 2, handY + 2, purpleVein);
    } else {

    // 瘦高下肢与拖过腐软泥土、沾染腐苔的僵硬长袍下摆
    const stepLeg = Math.round(Math.sin(opts.timeMs * 0.01) * 1.1);
    b.rect(bx - 5, 55 + stiffBob + stepLeg, 4, 11, robeDark);
    b.rect(bx + 1, 55 + stiffBob - stepLeg, 4, 11, robeDark);
    b.hline(bx - 5, bx - 2, 65 + stiffBob + stepLeg, rotMoss);
    b.hline(bx + 1, bx + 4, 65 + stiffBob - stepLeg, rotMoss);

    // 紧绷灰黑破烂兜帽长袍（瘦高身形、僵硬垂落衣褶、孔洞撕裂、腐泥/尸尘/暗渍与拖摆腐苔）
    for (let y = 34; y <= 65; y++) {
      const t = (y - 34) / 31;
      const half = Math.round(7.2 + t * 5.8);
      const rowY = y + stiffBob;
      b.hline(bx - half, bx + half, rowY, robeBase);
      b.rect(bx - half, rowY, 2, 1, robeFragile);
      b.rect(bx + half - 1, rowY, 2, 1, robeDark);
      // 僵硬垂落衣褶
      b.px(bx - Math.round(half * 0.45), rowY, robeDark);
      b.px(bx + Math.round(half * 0.45), rowY, robeDark);
      // 衣面腐泥、尸尘与暗渍
      if (y === 41 || y === 51) {
        b.rect(bx - half + 2, rowY, 3, 2, mudSilt);
      }
      if (y === 46 || y === 55) {
        b.px(bx + half - 3, rowY, '#52525b'); // 尸尘
        b.px(bx + 2, rowY, '#1c1917'); // 暗渍
      }
      // 多处孔洞撕裂
      if (y === 49 || y === 58) {
        b.rect(bx - 3, rowY, 2, 2, '#09090b');
        b.px(bx - 4, rowY, '#71717a'); // 撕裂毛边
      }
      if (y === 53) {
        b.rect(bx + 4, rowY, 2, 2, '#09090b');
      }
      // 长袍下摆拖过腐软泥土，布底沾腐苔
      if (y >= 62) {
        b.hline(bx - half - 1, bx + half + 1, rowY, y >= 64 ? rotMoss : mudSilt);
        b.px(bx - half + 1, rowY, rotMoss);
        b.px(bx + half - 1, rowY, rotMoss);
      }
    }

    // 硬化发黑皮质腰带 + 锈蚀铁扣 + 悬挂骨质死灵祷文册、骷髅雕饰、小型献祭骨刃
    const beltY = 48 + stiffBob;
    b.rect(bx - 9, beltY, 18, 3, beltLeather);
    b.hline(bx - 9, bx + 8, beltY, '#52525b');
    b.rect(bx - 2, beltY, 4, 3, '#9a3412'); // 锈蚀铁扣
    b.px(bx - 1, beltY + 1, '#d97706');
    // 骨质死灵祷文册（左侧垂挂）
    b.rect(bx - 11, beltY + 3, 5, 6, boneCol);
    b.hline(bx - 11, bx - 7, beltY + 3, '#94a3b8');
    b.px(bx - 9, beltY + 5, purpleVein);
    // 骷髅雕饰（中侧垂挂）
    b.ellipse(bx - 4, beltY + 5, 2.5, 2.5, boneCol);
    b.px(bx - 5, beltY + 5, eyeHollow);
    b.px(bx - 3, beltY + 5, eyeHollow);
    // 小型献祭骨刃（右侧垂挂）
    b.line(bx + 7, beltY + 3, bx + 10, beltY + 9, boneCol, 2);
    b.px(bx + 10, beltY + 9, '#ef4444');

    // 佝偻拘谨双臂：前臂薄腐皮护片、枯瘦指尖、灰黑修长指甲与细碎流动暗影粒子
    const armTwitch = Math.round(Math.sin(opts.timeMs * 0.011) * 1.3);
    const lArmX = bx - 10;
    const rArmX = bx + 6;
    const armTopY = 36 + stiffBob + armTwitch;
    b.rect(lArmX, armTopY, 4, 14, robeFragile);
    b.rect(lArmX, armTopY + 7, 4, 5, '#4b5563'); // 前臂薄腐皮护片
    b.px(lArmX + 1, armTopY + 8, '#3f6212');
    b.rect(rArmX, armTopY - armTwitch, 4, 14, robeDark);
    b.rect(rArmX, armTopY + 7 - armTwitch, 4, 5, '#3f3f46'); // 前臂薄腐皮护片

    // 枯瘦指尖、灰黑修长指甲与指尖细碎流动暗影粒子
    for (const [hx, hy, dirSign] of [
      [lArmX + 1, armTopY + 14, -1],
      [rArmX + 2, armTopY + 14 - armTwitch, 1],
    ] as const) {
      b.rect(hx, hy, 2, 2, skinPale);
      b.line(hx + (dirSign < 0 ? 0 : 1), hy + 2, hx + dirSign * 2, hy + 4, '#27272a', 1); // 灰黑修长指甲
      const pShift = Math.floor((opts.timeMs / 110) % 5);
      b.px(hx + dirSign * (2 + (pShift % 3)), hy - 1 - (pShift % 2), pShift % 2 === 0 ? cyanGlow : greenGlow);
      b.px(hx - dirSign, hy + 2 - (pShift % 3), purpleVein);
    }

    // 头部：苍白灰败面皮、凹陷深黑眼窝浮动淡青幽光、干瘪内收嘴唇、突出颧骨、尸斑与淡紫暗影纹路 + 压低帽檐破烂兜帽
    const headY = 23 + stiffBob;
    b.ellipse(bx + 1, headY + 2, 7.8, 7.6, skinShade);
    b.ellipse(bx + 1, headY + 2, 6.6, 6.4, skinPale);
    // 颧骨突出与面部尸斑、淡紫暗影纹路
    b.px(bx - 3, headY + 3, skinShade);
    b.px(bx + 5, headY + 3, skinShade);
    b.px(bx - 1, headY + 1, '#52525b'); // 尸斑
    b.px(bx + 4, headY + 5, '#4c1d95'); // 尸斑/淡紫暗影纹路
    b.line(bx - 3, headY + 4, bx - 1, headY + 6, purpleVein, 1);

    if (pose.faceAlpha > 0.08) {
      // 凹陷深黑眼窝，浮动淡青幽光
      const floatOff = Math.round(Math.sin(opts.timeMs * 0.014) * 0.7);
      b.rect(bx - 4 + ex * 0.6, headY + 1, 3, 3, eyeHollow);
      b.rect(bx + 2 + ex * 0.6, headY + 1, 3, 3, eyeHollow);
      b.px(bx - 3 + ex * 0.6, headY + 2 + floatOff, cyanGlow);
      b.px(bx + 3 + ex * 0.6, headY + 2 - floatOff, greenGlow);
      // 干瘪内收嘴唇
      b.hline(bx - 2 + ex * 0.6, bx + 3 + ex * 0.6, headY + 6, '#4b5563');
    }

    // 紧绷灰黑破烂兜帽，帽檐压低遮挡大半面孔
    b.ellipse(bx, headY - 2, 9.6, 7.8, robeFragile);
    b.ellipse(bx - 1, headY - 4, 7.2, 5.2, robeBase);
    b.rect(bx - 9, headY - 1, 18, 3, robeDark); // 压低帽檐遮挡上半脸/大半面孔
    b.px(bx - 7, headY, '#09090b'); // 帽檐破口
    b.px(bx + 6, headY, mudSilt); // 帽檐腐泥
    }
  } else if (opts.addId === 'undead_add') {
    // 屠宰场亡灵：单一尸体转化 · 瘦削僵直 · 屠夫站姿
    // 皮肉局部溃烂，表皮发灰发僵，少量腐脓，创口整齐，并非杂乱缝合
    // 面部轮廓尚能看出生前人形，五官不会错位崩坏，眼窝暗灰幽光，嘴唇腐烂残缺
    // 身着破烂褪色粗布工装围裙，布面遍布暗红旧血渍，边缘撕裂，围裙沾油脂、肉屑
    // 短肢，手掌正常人手形态，指尖沾干涸血垢，手持锈蚀屠宰切肉刀，刀身油垢厚重
    // 背部无铁链、骨囊，雾气稀薄，腐臭弱于憎恶，保留生前屠宰工人轮廓，动作僵硬迟钝
    const t = opts.timeMs;
    const stiffStep = Math.round(Math.sin(t * 0.005) * 1.1);
    const stiffTilt = Math.round(Math.cos(t * 0.0035) * 0.6);

    const deadSkin = '#6d706b';
    const deadPale = '#82857f';
    const deadRot = '#4d5247';
    const apronCloth = '#7d7463';
    const apronFaded = '#968c7a';
    const oldBlood = '#6b1d1d';
    const greaseCol = '#8a7952';
    const bladeRust = '#5c4b42';
    const bladeGrime = '#3a332d';

    const ux = midX + stiffTilt;
    const uy = 45 + Math.round(bob * 0.45);

    if (Math.abs(cos) > 0.65) {
      // 纯侧身专绘（保留原正/背面不变）：瘦削僵直侧身、血污粗布围裙、朝 sd 前持厚重油垢切肉刀
      const sd = cos >= 0 ? 1 : -1;
      b.rect(ux - sd * 2 - 1 - stiffStep, 53, 3, 12, deadSkin);
      b.rect(ux + sd * 2 - 1 + stiffStep, 53, 3, 12, deadPale);
      b.rect(ux - 4, uy - 9, 8, 18, deadSkin);
      b.rect(sd > 0 ? ux : ux - 4, uy - 8, 4, 16, apronCloth);
      b.rect(ux + sd * 1, uy - 2, 3, 5, oldBlood);
      b.px(ux + sd * 2, uy + 4, greaseCol);
      const hy = 27 + Math.round(bob * 0.45);
      b.ellipse(ux, hy, 5.6, 6.4, deadPale);
      b.rect(ux + sd * 3, hy - 1, 2, 2, '#1e2024');
      b.px(ux + sd * 3, hy - 1, '#9ca3af');
      b.hline(ux + sd * 2, ux + sd * 4, hy + 3, '#4c2828');
      // 侧身前持锈蚀厚重油垢切肉刀
      const hx = ux + sd * 8;
      const ky = uy + 1 - stiffStep;
      b.line(ux, uy - 6, hx, ky, deadSkin, 2);
      b.rect(hx - 1, ky, 3, 3, deadPale);
      b.rect(hx + sd * 3 - (sd > 0 ? 0 : 4), ky - 2, 5, 5, bladeRust);
      b.rect(hx + sd * 3 - (sd > 0 ? 0 : 4), ky + 1, 5, 2, bladeGrime);
      b.px(hx + sd * 5, ky, oldBlood);
    } else {
    // 瘦削僵直双腿（屠夫站姿，动作僵硬迟钝）
    b.rect(ux - 5, 53 + stiffStep, 3, 12, deadSkin);
    b.rect(ux + 2, 53 - stiffStep, 3, 12, deadPale);
    b.rect(ux - 6, 64 + stiffStep, 4, 2, '#3f3d39');
    b.rect(ux + 2, 64 - stiffStep, 4, 2, '#3f3d39');

    // 瘦削躯干与破烂褪色粗布工装围裙（边缘撕裂、暗红旧血渍、油脂与肉屑）
    b.rect(ux - 6, uy - 9, 12, 18, deadSkin);
    b.rect(ux - 5, uy - 8, 10, 16, apronCloth);
    b.rect(ux - 5, uy - 8, 3, 16, apronFaded);
    // 局部整齐创口与少量腐脓（无杂乱拼尸缝合线，背部无铁链/骨囊）
    b.hline(ux - 4, ux - 1, uy - 5, '#5c1818');
    b.px(ux - 2, uy - 5, '#a89246');
    // 围裙暗红旧血渍、边缘撕裂、油脂与肉屑
    b.rect(ux - 3, uy - 2, 4, 5, oldBlood);
    b.px(ux + 2, uy + 2, oldBlood);
    b.px(ux - 1, uy + 5, greaseCol);
    b.px(ux + 3, uy - 1, '#991b1b');
    b.px(ux - 5, uy + 8, deadSkin);
    b.px(ux + 4, uy + 8, deadSkin);

    // 短肢 + 正常人手形态 + 指尖干涸血垢 + 手持锈蚀厚重油垢屠宰切肉刀
    // 左短臂与人手
    b.line(ux - 6, uy - 7, ux - 10, uy + 2 + stiffStep, deadSkin, 2);
    b.rect(ux - 11, uy + 2 + stiffStep, 3, 3, deadPale);
    b.px(ux - 11, uy + 4 + stiffStep, '#451212');
    // 右短臂、人手与锈蚀屠宰切肉刀
    const knifeY = uy + 1 - stiffStep;
    b.line(ux + 6, uy - 7, ux + 10, knifeY, deadSkin, 2);
    b.rect(ux + 9, knifeY, 3, 3, deadPale);
    b.px(ux + 11, knifeY + 2, '#451212');
    // 刀柄与厚重油垢锈蚀切肉刀身
    b.rect(ux + 11, knifeY + 1, 3, 2, '#451a03');
    b.rect(ux + 14, knifeY - 1, 5, 5, bladeRust);
    b.rect(ux + 14, knifeY + 2, 5, 2, bladeGrime);
    b.px(ux + 16, knifeY + 1, oldBlood);

    // 头部：保留生前屠宰工人轮廓与人形五官，眼窝暗灰幽光，嘴唇腐烂残缺
    const hy = 27 + Math.round(bob * 0.45);
    b.ellipse(ux, hy, 6.2, 6.6, deadPale);
    b.ellipse(ux, hy - 2, 5.4, 3.8, deadSkin);
    if (pose.faceAlpha > 0.08) {
      // 眼窝暗灰幽光（无错位崩坏）
      b.rect(ux - 3 + ex, hy - 1, 2, 2, '#1e2024');
      b.rect(ux + 1 + ex, hy - 1, 2, 2, '#1e2024');
      b.px(ux - 2 + ex, hy - 1, '#9ca3af');
      b.px(ux + 2 + ex, hy - 1, '#9ca3af');
      // 嘴唇腐烂残缺
      b.hline(ux - 2 + ex, ux + 2 + ex, hy + 3, '#4c2828');
      b.px(ux + 1 + ex, hy + 3, '#27272a');
    }

    // 稀薄亡灵雾气（弱于憎恶）
    const wispY = hy - 9 - ((Math.floor(t / 200) % 5) * 1.2);
    b.px(ux + 1, wispY, 'rgba(156, 163, 175, 0.24)');
    }
  } else {
    // 中型人形骷髅战士：标准人体骨架尺寸 · 枯骨米白主色 + 暗褐锈铁、尘土灰
    // 完整铰接人类骨骸 · 骨面泛黄 · 水渍锈斑散布 · 多处骨节细碎崩裂 · 骨缝积厚尘
    // 颅骨轮廓端正 · 空洞眼窝浮动微弱惨白幽火 · 颌骨老化皮筋绑定衔接 · 参差牙骨外露
    // 肩头搭锈蚀简易铁肩片 · 胸肋环绕干裂旧皮带 · 皮带束短铁剑、残缺木圆盾（盾木胎腐朽、包铁边缘蚀穿生锈）
    // 修长指骨扣紧剑柄 · 下肢骨骸笔直 · 踝关节缠绕起毛粗绳加固 · 足底骨节长期摩擦磨亮
    // 骨面哑光干涩 · 金属配件密布麻点锈痕 · 骨架接缝松散 · 活动时骨骼碰撞轻响 · 无皮肉组织 · 亡灵魔力托举骨架 · 站姿僵直挺拔
    const t = opts.timeMs;
    const rattleCycle = Math.sin(t * 0.0075);
    const isClatter = Math.abs(rattleCycle) > 0.84;
    const clatterX = isClatter ? Math.round(rattleCycle * 1.1) : 0;
    const magicLiftY = Math.round(Math.sin(t * 0.0032) * 0.9);
    const ghostFlick = 0.5 + 0.5 * Math.sin(t * 0.011);

    const boneCream = '#dfd3b8';
    const boneYellow = '#c7b386';
    const boneDim = '#9e8d6b';
    const boneBright = '#ede4ce';
    const rustDark = '#5c2d1c';
    const rustMid = '#7c3f26';
    const ironPitted = '#4a4540';
    const dustAsh = '#78756e';
    const waterStain = '#5e5647';
    const leatherCracked = '#573c28';
    const ropeFray = '#9c8662';
    const rotWood = '#4a3525';

    const sx = midX + clatterX;
    const sy = 44 + magicLiftY;

    // 亡灵魔力托举骨架（底部淡淡幽暗/惨白魔力托举微光与骨骼碰撞轻响波动）
    b.ellipse(sx, 65, 11, 2.5, 'rgba(203, 213, 225, 0.22)');
    if (isClatter) {
      b.px(sx - 9, sy + 2, 'rgba(241, 245, 249, 0.55)');
      b.px(sx + 9, sy - 2, 'rgba(241, 245, 249, 0.55)');
    }

    // 笔直下肢骨骸（股骨、胫骨、骨缝积尘、细碎崩裂）+ 踝关节起毛粗绳加固 + 足底骨节磨亮
    const legShift = isClatter ? Math.round(rattleCycle * 0.8) : 0;
    for (const [lxOff, isLeft] of [
      [-4, true],
      [2, false],
    ] as const) {
      const lx = sx + lxOff + (isLeft ? legShift : -legShift);
      // 股骨与胫骨笔直结构，哑光干涩骨面带泛黄与水渍锈斑
      b.rect(lx, sy + 7, 2, 11, boneCream);
      b.px(lx, sy + 9, boneYellow);
      b.px(lx + 1, sy + 11, dustAsh); // 骨缝积尘
      b.px(lx, sy + 13, waterStain); // 水渍锈斑
      b.px(lx + 1, sy + 15, boneDim); // 细碎崩裂
      // 踝关节缠绕起毛粗绳加固
      b.hline(lx - 1, lx + 2, sy + 17, ropeFray);
      b.px(lx - 1, sy + 16, dustAsh); // 起毛粗绳毛刺
      b.px(lx + 2, sy + 18, ropeFray);
      // 足底骨节长期摩擦磨亮
      b.rect(lx - 1, sy + 19, 4, 2, boneBright);
      b.px(lx, sy + 19, '#f8fafc');
    }

    // 骨盆与脊柱/胸肋骨骸（站姿僵直挺拔，骨节分明，骨缝积厚尘）
    b.rect(sx - 4, sy + 5, 8, 2, boneYellow);
    b.px(sx, sy + 5, dustAsh);
    b.line(sx, sy - 9, sx, sy + 5, boneCream, 2);
    // 胸肋条纹 + 骨缝积尘与细碎崩裂
    for (const ry of [sy - 7, sy - 4, sy - 1, sy + 2]) {
      b.hline(sx - 5, sx + 5, ry, boneCream);
      b.px(sx - 5, ry, boneDim);
      b.px(sx + 5, ry, boneDim);
    }
    b.px(sx - 2, sy - 4, dustAsh);
    b.px(sx + 3, sy - 1, rustDark);
    b.px(sx - 1, sy + 2, boneYellow);

    // 胸肋环绕干裂旧皮带
    b.hline(sx - 5, sx + 5, sy + 3, leatherCracked);
    b.px(sx - 3, sy + 3, '#291a10'); // 干裂缝隙
    b.px(sx + 2, sy + 3, rustMid);

    // 肩头搭锈蚀简易铁肩片（密布麻点锈痕）
    for (const [shX, side] of [
      [sx - 7, -1],
      [sx + 7, 1],
    ] as const) {
      const shY = sy - 9 + (side < 0 ? clatterX : -clatterX);
      b.rect(shX - 3, shY, 6, 4, ironPitted);
      b.hline(shX - 3, shX + 2, shY, rustMid);
      b.px(shX - 2, shY + 1, rustDark);
      b.px(shX + 1, shY + 2, rustDark);
      b.px(shX, shY + 3, dustAsh);
    }

    // 臂骨与修长指骨扣紧短铁剑柄 + 残缺木圆盾
    const armY = sy - 5 + clatterX;
    // 左臂骨与残缺木圆盾（盾木胎腐朽、包铁边缘蚀穿生锈）
    b.line(sx - 7, armY, sx - 10, armY + 7, boneCream, 2);
    b.px(sx - 9, armY + 4, waterStain);
    b.ellipse(sx - 11, armY + 8, 5.2, 6.2, rotWood);
    b.ellipse(sx - 11, armY + 8, 3.4, 4.2, dustAsh);
    // 残缺缺口与蚀穿生锈包铁边缘
    b.px(sx - 15, armY + 6, '#09090b');
    b.px(sx - 14, armY + 12, '#09090b');
    b.line(sx - 15, armY + 4, sx - 12, armY + 2, rustMid, 1);
    b.px(sx - 13, armY + 3, rustDark);

    // 右臂骨、修长指骨与短铁剑
    b.line(sx + 7, armY, sx + 10, armY + 6, boneCream, 2);
    b.px(sx + 9, armY + 3, boneYellow);
    // 修长指骨扣紧剑柄
    b.rect(sx + 10, armY + 6, 3, 2, boneBright);
    b.px(sx + 10, armY + 8, boneCream);
    // 护手与短铁剑身（密布麻点锈痕）
    b.hline(sx + 10, sx + 14, armY + 5, rustMid);
    b.rect(sx + 12, armY - 6, 2, 11, ironPitted);
    b.px(sx + 12, armY - 4, rustDark);
    b.px(sx + 13, armY - 1, rustMid);
    b.px(sx + 12, armY + 2, dustAsh);

    // 颅骨：轮廓端正 · 空洞眼窝浮动微弱惨白幽火 · 颌骨老化皮筋绑定衔接 · 参差牙骨外露
    const hy = 25 + magicLiftY + clatterX;
    b.ellipse(sx, hy, 6.4, 6.6, boneCream);
    b.ellipse(sx - 1, hy - 2, 4.4, 3.6, boneBright);
    b.px(sx + 3, hy - 2, waterStain);
    b.px(sx - 4, hy + 1, dustAsh);
    b.px(sx + 2, hy + 2, boneYellow);

    if (pose.faceAlpha > 0.08) {
      // 空洞眼窝 + 浮动微弱惨白幽火
      b.rect(sx - 4 + ex, hy - 1, 2, 2, '#09090b');
      b.rect(sx + 2 + ex, hy - 1, 2, 2, '#09090b');
      const sparkOff = ghostFlick > 0.5 ? 0 : -1;
      b.px(sx - 3 + ex, hy - 1 + sparkOff, '#f8fafc');
      b.px(sx + 2 + ex, hy - 1 - sparkOff, '#e2e8f0');
      // 鼻腔暗孔
      b.px(sx + ex, hy + 1, '#1c1917');
      // 颌骨老化皮筋绑定衔接 + 参差牙骨外露
      b.hline(sx - 3 + ex, sx + 3 + ex, hy + 3, '#6b4f3b'); // 老化皮筋
      b.px(sx - 3 + ex, hy + 4, boneBright);
      b.px(sx - 1 + ex, hy + 5, boneCream);
      b.px(sx + 1 + ex, hy + 4, boneBright);
      b.px(sx + 3 + ex, hy + 5, boneDim);
    }
  }

  const outlined = applyPixelOutline(b.canvas, '#0b0e14');
  octx.drawImage(outlined, 0, 0);

      return spriteCanvas;
    },
  });
}

/** 渲染斯坦索姆 3 种特色地形与机制机关（100ms 离散分桶缓存 + 严格 modelHash 校验） */
export function renderShPropPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  propId: ShPropId,
  timeMs: number,
  scale = 2.2,
  anchor: 'center' | 'bottom-center' = 'bottom-center'
) {
  const W = 80;
  const H = 64;
  const baseRowY =
    propId === 'sh_burning_alley' || propId === 'sh_resonance_crystal'
      ? 58
      : propId === 'sh_necrotic_rune'
        ? 54
        : 56;
  const offsetY = anchor === 'bottom-center' ? Math.round((H - baseRowY) * scale) : 0;
  const animBucket = computeAnimBucket(timeMs, 100, 12);
  const bucketTimeMs = animBucket * 100;

  displayBucketedSprite({
    ctx,
    cx,
    cy,
    width: W,
    height: H,
    scale,
    anchor,
    offsetY,
    namespace: 'sh_prop',
    modelId: propId,
    modelVersion: 'sh-prop-v2',
    variantKey: 'default',
    yawBucket: 0,
    animBucket,
    bucketTimeMs,
    buildSprite: (tBucket) => {
      const b = makePixBuf(W, H);
      const midX = 40;
      const midY = 36;
      const flick = Math.floor(tBucket / 95) % 2;
      void midY;
      void flick;

  if (propId === 'sh_burning_alley') {
    // 焚烧街巷火堆：中小型街巷环境道具 · 暗黑奇幻亡灵城镇色系（炭黑、枯木棕、亮橙、烟青灰）
    // 焦黑断木交错堆叠，夹杂碳化布条、干草碎屑和腐朽木板，木面布满烧蚀裂纹，表层覆灰白炭灰
    // 亮橙火焰从缝隙间起伏跳动，火星向上飘散，局部木段赤红炭化，青灰烟雾盘旋上升
    // 火堆外围散落焦土碎渣，地面烤成褐黄硬壳，附近墙面投下晃动暗影，整体阴冷压抑
    const t = timeMs;
    const flameWave = Math.sin(t * 0.011);
    const flameLift = Math.round(flameWave * 1.8);
    const shadowSway = Math.round(Math.sin(t * 0.0068) * 3.5);
    const emberStep = Math.floor((t / 95) % 14);
    const smokeStep = Math.floor((t / 130) % 12);

    const charBlack = '#141316';
    const charDeep = '#232024';
    const deadWood = '#5c3d28';
    const rotPlank = '#473326';
    const ashWhite = '#a8a29e';
    const emberRed = '#dc2626';
    const flameOrange = '#f97316';
    const flameBright = '#fb923c';
    const flameCore = '#fde047';
    const smokeSlate = '#4b5563';
    const smokeMist = 'rgba(100, 116, 139, 0.28)';
    const scorchCrust = '#6e4f28';
    const scorchDebris = '#29221d';

    // 附近墙面投下晃动暗影（仅暗影与摇曳火影，不铺整块方形底板）
    b.ellipse(midX + shadowSway, 29, 22, 12, 'rgba(9, 10, 14, 0.42)');
    b.ellipse(midX - 11 - Math.round(shadowSway * 0.6), 31, 11, 8, 'rgba(9, 10, 14, 0.34)');
    b.ellipse(midX + 12 + Math.round(shadowSway * 0.7), 30, 12, 8, 'rgba(9, 10, 14, 0.34)');

    // 地面烤成褐黄硬壳 + 火堆外围散落焦土碎渣
    b.ellipse(midX, 52, 27, 8.5, scorchCrust);
    b.ellipse(midX, 52, 20, 5.8, '#4a351c');
    const debrisCoords: Array<[number, number, string]> = [
      [14, 51, scorchDebris],
      [18, 56, charBlack],
      [23, 58, scorchDebris],
      [56, 51, charBlack],
      [61, 55, scorchDebris],
      [65, 52, charBlack],
      [29, 59, scorchDebris],
      [50, 59, scorchDebris],
    ];
    for (const [dx, dy, dCol] of debrisCoords) {
      b.rect(dx, dy, 2, 2, dCol);
    }

    // 焦黑断木交错堆叠 + 腐朽木板 + 碳化布条 + 干草碎屑 + 烧蚀裂纹与灰白炭灰
    // 腐朽木板与底层焦黑断木
    b.line(21, 51, 58, 45, rotPlank, 4);
    b.line(23, 45, 56, 52, charBlack, 5);
    b.line(26, 42, 48, 53, deadWood, 3);
    b.line(31, 53, 55, 42, charDeep, 4);

    // 木面烧蚀裂纹、灰白炭灰与局部赤红炭化
    b.line(26, 46, 33, 48, '#09090b', 1);
    b.line(44, 46, 52, 49, '#09090b', 1);
    b.hline(27, 34, 44, ashWhite);
    b.hline(45, 53, 47, ashWhite);
    b.px(30, 48, emberRed);
    b.px(48, 46, emberRed);
    b.px(39, 50, flameOrange);

    // 夹杂碳化布条与干草碎屑
    b.line(25, 49, 29, 53, '#1c1917', 2); // 碳化布条
    b.px(29, 53, '#3f3f46');
    b.line(48, 44, 53, 42, '#a1884f', 1); // 干草碎屑
    b.px(36, 52, '#8c733d');

    // 亮橙火焰从缝隙间起伏跳动（多簇跳动火舌 + 灼热内核）
    b.ellipse(midX - 8, 39 - flameLift, 5.5, 9.5, flameOrange);
    b.ellipse(midX + 7, 40 + flameLift, 5.2, 8.5, flameOrange);
    b.ellipse(midX, 36 - flameLift, 6.8, 11.5, flameBright);
    b.ellipse(midX - 2, 38 - flameLift, 4.2, 7.2, flameCore);
    b.ellipse(midX + 4, 40 + flameLift, 3.2, 5.5, flameCore);
    b.px(midX - 1, 37 - flameLift, '#ffffff');

    // 火星向上飘散
    for (let s = 0; s < 5; s++) {
      const spPhase = (emberStep + s * 3) % 14;
      const sx = midX - 10 + s * 5 + Math.round(Math.sin(t * 0.01 + s * 1.7) * 2.2);
      const sy = 31 - spPhase;
      b.px(sx, sy, s % 2 === 0 ? flameCore : flameBright);
    }

    // 青灰烟雾盘旋上升
    for (let k = 0; k < 5; k++) {
      const smPhase = (smokeStep + k * 2) % 12;
      const swirlX = Math.round(Math.cos(t * 0.0045 + k * 1.4) * (4 + smPhase * 0.35));
      const smX = midX + swirlX;
      const smY = 26 - smPhase * 1.6;
      b.ellipse(smX, smY, 4.5 + smPhase * 0.25, 2.4, k % 2 === 0 ? smokeMist : 'rgba(75, 85, 99, 0.22)');
      if (k === 1 || k === 3) {
        b.px(smX + 1, smY, smokeSlate);
      }
    }
  } else if (propId === 'sh_necrotic_rune') {
    // 亡灵通灵阵地砖：方形厚重阵地地砖 · 大块铺装石材 · 青灰主色 + 暗绿幽斑
    // 石面遍布蛛网裂纹 · 表层附着湿滑腐苔 · 砖面刻印扭曲死灵符文 · 符文内嵌淡暗绿光
    // 石材缝隙淤积黑湿泥垢、细碎残骨碎屑 · 边角崩缺 · 局部浸染暗褐血痕 · 石底持续渗出稀薄灰雾
    // 微光沿着符文缓慢游走 · 石质哑光粗糙 · 潮气附着表面 · 踩上去黏腻阴冷 · 符文轮廓凹陷 · 长期死灵法术浸润 · 石材肌理发暗发沉
    const t = timeMs;
    const runeTravel = (t * 0.0014) % (Math.PI * 2);
    const mistDrift = Math.floor((t / 140) % 8);
    const dampGleam = 0.5 + 0.5 * Math.sin(t * 0.004);

    const slateDim = '#38414a';
    const slateMain = '#4b5563';
    const slateDark = '#272e36';
    const mossSlimy = '#3d5a2b';
    const mossDark = '#26381c';
    const runeGroove = '#131b18';
    const runeDim = '#3b6e4c';
    const runeGlow = '#6ee79a';
    const mudWet = '#1c1917';
    const boneShard = '#c7bfa9';
    const bloodDark = '#4a1c1c';
    const mistGray = 'rgba(148, 163, 184, 0.22)';

    const left = midX - 24;
    const top = 16;
    const w = 48;
    const h = 38;

    // 石底持续渗出稀薄灰雾与阴冷潮气晕染
    for (let i = 0; i < 6; i++) {
      const mOff = (mistDrift + i) % 8;
      const mx = left + 4 + i * 7 + Math.round(Math.sin(t * 0.003 + i) * 1.5);
      const my = top + h + 2 - Math.round(mOff * 0.45);
      b.ellipse(mx, my, 5.5, 2.2, mistGray);
    }

    // 方形厚重阵地地砖（大块铺装石材，肌理发暗发沉、哑光粗糙）
    b.rect(left, top, w, h, slateDim);
    b.rect(left + 2, top + 2, w - 4, h - 4, slateMain);
    // 深沉侧边与底缘厚度（体现厚重阵地地砖）
    b.rect(left, top + h - 4, w, 4, slateDark);
    b.rect(left + w - 4, top, 4, h, slateDark);

    // 边角崩缺与局部浸染暗褐血痕
    b.rect(left, top, 4, 3, '#0b0e14');
    b.rect(left + w - 4, top + 1, 4, 3, '#0b0e14');
    b.rect(left + 1, top + h - 4, 4, 3, '#0b0e14');
    b.rect(left + w - 5, top + h - 3, 5, 3, '#0b0e14');
    b.rect(left + 7, top + 25, 6, 4, bloodDark);
    b.px(left + 10, top + 29, bloodDark);
    b.px(left + 35, top + 11, bloodDark);

    // 石材肌理与暗绿幽斑、潮气反光点
    b.rect(left + 12, top + 5, 5, 3, mossDark);
    b.rect(left + 30, top + 24, 6, 4, mossDark);
    b.px(left + 18, top + 14, mossDark);
    if (dampGleam > 0.45) {
      b.px(left + 14, top + 8, 'rgba(203, 213, 225, 0.28)');
      b.px(left + 33, top + 18, 'rgba(203, 213, 225, 0.25)');
    }

    // 石面遍布蛛网裂纹
    b.line(left + 8, top + 8, midX - 4, midY - 2, slateDark, 1);
    b.line(midX - 4, midY - 2, left + 12, top + 22, slateDark, 1);
    b.line(midX - 4, midY - 2, left + 22, top + 7, slateDark, 1);
    b.line(left + 38, top + 12, midX + 6, midY + 1, slateDark, 1);
    b.line(midX + 6, midY + 1, left + 36, top + 28, slateDark, 1);

    // 砖面刻印凹陷扭曲死灵符文 + 内嵌淡暗绿光 + 微光缓慢游走
    const cxRune = midX;
    const cyRune = top + Math.floor(h * 0.5);
    const runePts: Array<[number, number]> = [];
    for (let s = 0; s < 24; s++) {
      const a = (s / 24) * Math.PI * 2;
      const warp = Math.sin(a * 3) * 2.2;
      const rx = Math.round(cxRune + Math.cos(a) * (13 + warp));
      const ry = Math.round(cyRune + Math.sin(a) * (10 + warp * 0.7));
      runePts.push([rx, ry]);
      // 凹陷轮廓与淡暗绿光
      b.px(rx - 1, ry, runeGroove);
      b.px(rx, ry, runeDim);
    }
    // 扭曲内环与交叉死灵符文折线
    b.line(cxRune - 8, cyRune - 6, cxRune + 7, cyRune + 6, runeGroove, 2);
    b.line(cxRune - 8, cyRune - 6, cxRune + 7, cyRune + 6, runeDim, 1);
    b.line(cxRune + 8, cyRune - 6, cxRune - 7, cyRune + 6, runeGroove, 2);
    b.line(cxRune + 8, cyRune - 6, cxRune - 7, cyRune + 6, runeDim, 1);
    // 沿着符文缓慢游走的微光节点
    for (let g = 0; g < 3; g++) {
      const idx = Math.floor((((runeTravel + (g * Math.PI * 2) / 3) % (Math.PI * 2)) / (Math.PI * 2)) * runePts.length);
      const [gx, gy] = runePts[idx];
      b.px(gx, gy, runeGlow);
      b.px(gx + 1, gy, runeDim);
    }

    // 表层附着湿滑腐苔
    b.rect(left + 4, top + 14, 5, 3, mossSlimy);
    b.px(left + 6, top + 14, '#5a8238');
    b.rect(left + 36, top + 20, 6, 3, mossSlimy);
    b.px(left + 38, top + 21, '#5a8238');
    b.rect(left + 19, top + h - 7, 6, 2, mossSlimy);

    // 石材缝隙淤积黑湿泥垢、细碎残骨碎屑
    b.hline(left, left + w - 1, top + h - 1, mudWet);
    b.px(left + 9, top + h - 1, boneShard);
    b.px(left + 21, top + h - 1, boneShard);
    b.px(left + 34, top + h - 1, mudWet);
    b.px(left + 39, top + h - 1, boneShard);
  } else {
    // 大型固定式屠宰房铁栅机关：厚重框架结构 · 主色暗铁灰 + 暗红锈迹 + 干褐血垢 · 方整粗铁方管焊接外框 · 竖向粗实圆铁栅条等距排布（锤击划痕、大面积氧化生锈、凹槽暗红血痂、缝隙干枯兽筋与碎肉纤维） · 两侧粗大铁轴、油泥混锈、卡扣锁扣、限位挡片 · 底部滑槽积厚油污血泥，拉动时栅条沿槽滑动 · 金属哑光、边角磕碰崩损、局部熏烤发黑、锁具锈死斑驳、铁件接缝残留焊渣
    const ironMatte = '#3f4652';     // 暗铁灰主色
    const ironDark = '#23272f';      // 暗铁深部与局部熏烤发黑
    const ironChar = '#121316';      // 长期熏烤发黑与边角崩损缺口
    const ironHi = '#64748b';        // 哑光金属边棱与锤击划痕反光
    const rustRed = '#7f1d1d';       // 暗红锈迹与血痂
    const rustBright = '#9a3412';    // 氧化铁锈斑驳
    const bloodCrust = '#4a2518';    // 干褐血垢与血痂
    const sinewDry = '#a8a29e';      // 干枯兽筋与碎肉纤维
    const meatFiber = '#6b2727';     // 暗褐碎肉纤维
    const greaseSludge = '#1c1714';   // 底部滑槽积厚油污血泥
    const slagSpark = '#94a3b8';     // 铁件接缝残留焊渣

    const slideOffset = Math.round(Math.sin(timeMs * 0.0028) * 3);

    // 底部滑槽（积厚油污、血泥，拉动时栅条沿槽滑动）
    b.rect(midX - 31, 49, 62, 7, greaseSludge);
    b.hline(midX - 31, midX + 30, 49, ironDark);
    b.hline(midX - 30, midX + 29, 55, ironChar);
    // 滑槽内积厚油污与暗红血泥斑块
    b.rect(midX - 24, 51, 14, 3, '#291d18');
    b.rect(midX + 6, 51, 16, 3, '#3b1714');
    b.px(midX - 8, 52, rustRed);
    b.px(midX + 14, 52, bloodCrust);

    // 方整粗铁方管焊接外框（左右立柱 + 顶横梁 + 边角磕碰崩损 + 局部熏烤发黑 + 接缝焊渣）
    const frameL = midX - 27;
    const frameR = midX + 23;
    const frameTop = 11;
    const frameH = 39;
    // 左立柱
    b.rect(frameL, frameTop, 4, frameH, ironMatte);
    b.rect(frameL, frameTop, 1, frameH, ironHi);
    b.rect(frameL + 3, frameTop, 1, frameH, ironDark);
    // 右立柱
    b.rect(frameR, frameTop, 4, frameH, ironDark);
    b.rect(frameR, frameTop, 1, frameH, ironMatte);
    // 顶横梁
    b.rect(frameL, frameTop, 32, 4, ironMatte);
    b.hline(frameL, frameR + 3, frameTop, ironHi);
    // 局部长期熏烤发黑与边角磕碰崩损
    b.rect(frameL, frameTop + 14, 4, 7, ironChar);
    b.rect(frameR, frameTop + 8, 4, 6, ironChar);
    b.px(frameL, frameTop, ironChar); // 左上角崩损
    b.px(frameR + 3, frameTop, ironChar); // 右上角崩损
    b.px(frameL + 3, frameTop + 3, slagSpark); // 左上焊接接缝焊渣
    b.px(frameR, frameTop + 3, slagSpark); // 右上焊接接缝焊渣

    // 两侧粗大铁轴（油泥混锈）+ 限位挡片 + 锈死斑驳卡扣锁扣
    for (const [ax, side] of [
      [frameL - 3, -1],
      [frameR + 5, 1],
    ] as const) {
      // 粗大铁轴
      b.rect(ax, 25, 4, 12, '#4b5563');
      b.rect(ax, 27, 4, 4, rustBright); // 油泥混锈
      b.px(ax + 1, 32, bloodCrust);
      // 边缘焊限位挡片 + 焊渣
      const stopX = side < 0 ? frameL - 4 : frameR + 7;
      b.rect(stopX, 22, 2, 18, ironDark);
      b.px(stopX, 22, slagSpark);
      b.px(stopX, 39, slagSpark);
    }
    // 配套卡扣锁扣（锈死斑驳，附干褐血垢）
    b.rect(midX - 5, frameTop + 1, 10, 4, '#37302e');
    b.hline(midX - 5, midX + 4, frameTop + 1, rustBright);
    b.px(midX - 3, frameTop + 3, rustRed);
    b.px(midX + 2, frameTop + 2, bloodCrust);
    b.px(midX, frameTop + 4, slagSpark);

    // 竖向粗实圆铁栅条等距排布（沿滑槽滑动 + 锤击划痕 + 大面积氧化锈迹 + 凹槽暗红血痂 + 缝隙干枯兽筋与碎肉纤维）
    const barPositions = [-16, -10, -4, 2, 8, 14];
    for (let i = 0; i < barPositions.length; i++) {
      const gx = midX + barPositions[i]! + slideOffset;
      const gyTop = frameTop + 4;
      const gyBot = 49;
      const barH = gyBot - gyTop;

      // 粗实圆铁栅条主体与暗铁灰/氧化锈斑驳
      b.rect(gx, gyTop, 3, barH, ironMatte);
      b.px(gx, gyTop + 2, ironHi); // 哑光圆条高光
      b.rect(gx + 2, gyTop, 1, barH, ironDark);
      // 大面积氧化生锈（暗红锈迹 + 铁锈）
      b.rect(gx, gyTop + 5 + (i % 3) * 4, 3, 6, rustRed);
      b.px(gx + 1, gyTop + 15 - (i % 2) * 3, rustBright);
      // 表面密布锤击划痕
      b.px(gx + 1, gyTop + 3 + ((i * 3) % 10), ironHi);
      b.px(gx, gyTop + 19 + ((i * 2) % 9), '#94a3b8');
      // 栅条凹槽固结暗红血痂与干褐血垢
      b.rect(gx, gyTop + 11 + (i % 2) * 5, 2, 3, bloodCrust);
      b.px(gx + 1, gyTop + 12 + (i % 2) * 5, rustRed);

      // 栅条缝隙缠绕干枯兽筋与碎肉纤维
      if (i < barPositions.length - 1) {
        const gapX = gx + 3;
        const gapY = gyTop + 10 + ((i * 5) % 16);
        b.line(gapX, gapY, gapX + 2, gapY + 4, sinewDry, 1); // 干枯兽筋
        b.px(gapX + 1, gapY + 5, meatFiber); // 碎肉纤维
        if (i % 2 === 0) {
          b.line(gapX + 1, gapY + 8, gapX + 3, gapY + 11, bloodCrust, 1);
        }
      }
    }

    // 干褐血垢与横向加固铁撑
    b.hline(frameL + 4, frameR - 1, 24 + Math.round(slideOffset * 0.4), ironDark);
    b.hline(frameL + 4, frameR - 1, 38 + Math.round(slideOffset * 0.4), '#2c2625');
    b.px(midX - 7, 38, bloodCrust);
    b.px(midX + 6, 24, rustRed);
  }

      return applyPixelOutline(b.canvas, '#0b0e14');
    },
  });
}
