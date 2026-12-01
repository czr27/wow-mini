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
  computeHorizontalWeaponFromHand,
  computeVerticalWeaponFromHand,
} from '../renderLayerSystem';
import {
  createCreatureRig3D,
  drawSpineCapsule,
  flushDepthSorted,
  type DepthDrawItem,
} from './creatureRig3D';

export type SfkBossId = 'ashbury' | 'silverlaine' | 'springvale' | 'walden' | 'godfrey';
export type SfkAddId =
  | 'summon_worgen'
  | 'wailing_guardsman'
  | 'tormented_officer'
  | 'bloodthirsty_ghoul'
  | 'WORGEN_PATROL'
  | 'DARK_WOLF';
export type SfkPropId = 'sfk_desecration' | 'sfk_ice_shards' | 'sfk_torch_pillar';

export interface SfkBossMeta {
  id: SfkBossId;
  name: string;
  title: string;
  accent: string;
  signature: string;
}

export const SFK_BOSSES_META: SfkBossMeta[] = [
  {
    id: 'ashbury',
    name: '亚什布里男爵',
    title: '一号 · 暗影贵族',
    accent: '#c084fc',
    signature: '金纹血红高领礼服 · 银丝背头 · 左手暗紫符文魔典 · 右手窒息影爪',
  },
  {
    id: 'silverlaine',
    name: '席瓦莱恩男爵',
    title: '二号 · 幽灵领主',
    accent: '#67e8f9',
    signature: '残破飘絮幽灵披风 · 冰晶魂冠 · 刻纹魂甲 · 环绕灵火权杖',
  },
  {
    id: 'springvale',
    name: '指挥官斯普林瓦尔',
    title: '三号 · 堕落圣骑',
    accent: '#4ade80',
    signature: '尖刺颅骨重板甲 · 绿焰面甲重盔 · 符文长剑 · 铆钉背信巨盾',
  },
  {
    id: 'walden',
    name: '沃登勋爵',
    title: '四号 · 疯狂炼金师',
    accent: '#34d399',
    signature: '金边三角帽翠羽 · 铜框绿光护目镜 · 三色魔药斜带 · 沸腾玻璃烧瓶',
  },
  {
    id: 'godfrey',
    name: '高弗雷勋爵',
    title: '尾王 · 双枪神射手',
    accent: '#f87171',
    signature: '吉尔尼斯暗金礼服披肩 · 丝绸高礼帽 · 金边眼镜 · 双持铜管燧发枪',
  },
];

export interface SfkAddMeta {
  id: SfkAddId;
  name: string;
  role: string;
  accent: string;
  personality: string;
  story: string;
  signature: string;
}

export const SFK_ADDS_META: SfkAddMeta[] = [
  {
    id: 'summon_worgen',
    name: '狼人之灵',
    role: '席瓦莱恩召唤',
    accent: '#67e8f9',
    personality: '暴躁易怒、嗜血不羁，受幽灵领主驱使时毫无人性理智。',
    story: '曾是吉尔尼斯城墙下誓死守卫王室的狼人猎手，陨落后灵魂被席瓦莱恩男爵禁锢于暗堡回廊，化作半虚幻的冰蓝狂兽扑向活人。',
    signature: '半透幽蓝灵体狼人 · 蓬松狼鬃 · 飘散魂焰与利爪',
  },
  {
    id: 'wailing_guardsman',
    name: '哀嚎卫兵',
    role: '斯普林瓦尔增援',
    accent: '#a3e635',
    personality: '麻木执拗、严守阵线，即便躯壳锈蚀仍机械地举盾格挡。',
    story: '影牙城堡沦陷时战死在庭院拱门下的老兵，在堕落圣骑士的号令下重新披挂残甲，嘴里不断重复着早已失效的巡逻口令。',
    signature: '锈蚀铁盔与护肩 · 残破战袍 · 缺口长剑与铆钉盾',
  },
  {
    id: 'tormented_officer',
    name: '痛苦军官',
    role: '斯普林瓦尔增援',
    accent: '#c084fc',
    personality: '高傲刻薄、残忍冷酷，喜欢用符文长戟挑衅闯入者。',
    story: '生前负责督战的暗堡军官，死后因背负残酷罪孽而备受暗影折磨，披着紫黑残袍在军械厅游荡，靠榨取他人痛苦维持威严。',
    signature: '羽饰军官盔 · 暗紫残破披风 · 幽绿符文长戟',
  },
  {
    id: 'bloodthirsty_ghoul',
    name: '嗜血食尸鬼',
    role: '高弗雷召唤',
    accent: '#f87171',
    personality: '贪婪癫狂、嗅觉敏锐，对新鲜血肉有着近乎本能的饥渴。',
    story: '被高弗雷勋爵用黑魔法催生出的肮脏打手，佝偻着露出肋骨的躯干，专挑防线松动处扑咬撕扯，是暗堡深处最难缠的疯犬。',
    signature: '佝偻露骨亡灵躯干 · 獠牙血口 · 滴血猩红利爪',
  },
  {
    id: 'WORGEN_PATROL',
    name: '影牙巡逻狼人',
    role: '迷宫巡逻小怪',
    accent: '#fb923c',
    personality: '警惕多疑、行动迅捷，习惯成群结队在石阶与走廊间伏击。',
    story: '听从城堡暗影意志盘踞在回廊的狼人哨兵，身披深灰皮甲与锯齿弯刀，任何脚步声或火把光亮都会引来他们凶狠的围剿。',
    signature: '深灰狼鬃皮甲 · 狼吻尖耳猩红眼 · 锯齿弯刀',
  },
  {
    id: 'DARK_WOLF',
    name: '狂暴黑狼守卫',
    role: '迷宫守卫野兽',
    accent: '#facc15',
    personality: '凶猛残暴、领地意识极强，压低喉咙发出威胁低吼后便猛扑。',
    story: '在阴冷堡垒中野化蜕变的巨型黑狼，竖起的脊背毛刺沾满潮湿尘灰，琥珀色兽瞳死死盯住每一个试图靠近主厅的陌生人。',
    signature: '四足精雕黑狼 · 竖毛脊背 · 琥珀利眼与白獠牙',
  },
];

export interface SfkPropMeta {
  id: SfkPropId;
  name: string;
  category: string;
  signature: string;
}

export const SFK_PROPS_META: SfkPropMeta[] = [
  {
    id: 'sfk_desecration',
    name: '暗绿亵渎毒池',
    category: '斯普林瓦尔地形',
    signature: '冒泡腐化绿池 · 亡灵符文与骷髅浮渣 · 红边警示',
  },
  {
    id: 'sfk_ice_shards',
    name: '寒冰碎片冰刺区',
    category: '沃登勋爵地形',
    signature: '尖锐像素冰晶簇 · 寒气薄雾与霜裂地砖',
  },
  {
    id: 'sfk_torch_pillar',
    name: '青石暗堡石柱火把',
    category: '暗堡建筑元素',
    signature: '2.5D 砌石柱体 · 铁架壁炉火把与跳动暖黄像素火苗',
  },
];

interface BossPalette {
  outline: string;
  skin: string;
  skinMid: string;
  skinDark: string;
  coatHi: string;
  coatMain: string;
  coatMid: string;
  coatDark: string;
  trimHi: string;
  trim: string;
  trimDark: string;
  accentHi: string;
  accent: string;
  cloakHi: string;
  cloakMain: string;
  cloakDark: string;
  cloakTrim: string;
  eye: string;
  spectralAlpha?: number;
}

const BOSS_PALETTES: Record<SfkBossId, BossPalette> = {
  ashbury: {
    outline: '#120818',
    skin: '#e6dff0',
    skinMid: '#c4b8d4',
    skinDark: '#8c7da3',
    coatHi: '#592952',
    coatMain: '#381934',
    coatMid: '#240f21',
    coatDark: '#140812',
    trimHi: '#fef08a',
    trim: '#d97706',
    trimDark: '#854d0e',
    accentHi: '#dc2626',
    accent: '#881337',
    cloakHi: '#8a2b56',
    cloakMain: '#5c1a38',
    cloakDark: '#330b1d',
    cloakTrim: '#d8b4fe',
    eye: '#d8b4fe',
  },
  silverlaine: {
    outline: '#090d14',
    skin: '#d4d8de',
    skinMid: '#9aa3b0',
    skinDark: '#647082',
    coatHi: '#4a4158',
    coatMain: '#2f283b',
    coatMid: '#1f1a29',
    coatDark: '#120f1a',
    trimHi: '#f8fafc',
    trim: '#94a3b8',
    trimDark: '#334155',
    accentHi: '#f8fafc',
    accent: '#cbd5e1',
    cloakHi: '#64748b',
    cloakMain: '#334155',
    cloakDark: '#1e293b',
    cloakTrim: '#94a3b8',
    eye: '#e2e8f0',
    spectralAlpha: 0.82,
  },
  springvale: {
    outline: '#0a140e',
    skin: '#aeb6bf',
    skinMid: '#7c8590',
    skinDark: '#4b5563',
    coatHi: '#6b7280',
    coatMain: '#434a54',
    coatMid: '#272e38',
    coatDark: '#141920',
    trimHi: '#d9f99d',
    trim: '#84cc16',
    trimDark: '#3f6212',
    accentHi: '#86efac',
    accent: '#22c55e',
    cloakHi: '#346948',
    cloakMain: '#1e402b',
    cloakDark: '#0e2115',
    cloakTrim: '#84cc16',
    eye: '#86efac',
  },
  walden: {
    outline: '#0d0914',
    skin: '#dfe6ee',
    skinMid: '#b5c2d1',
    skinDark: '#7b8a9c',
    coatHi: '#5e5e69',
    coatMain: '#3f3f46',
    coatMid: '#27272a',
    coatDark: '#151518',
    trimHi: '#fde047',
    trim: '#ca8a04',
    trimDark: '#713f12',
    accentHi: '#b91c1c',
    accent: '#7f1d1d',
    cloakHi: '#6d315c',
    cloakMain: '#441d39',
    cloakDark: '#260d1f',
    cloakTrim: '#4ade80',
    eye: '#4ade80',
  },
  godfrey: {
    outline: '#120b0e',
    skin: '#dce3ec',
    skinMid: '#b0bccb',
    skinDark: '#798799',
    coatHi: '#4a4a54',
    coatMain: '#2b2b33',
    coatMid: '#1a1a20',
    coatDark: '#0d0d11',
    trimHi: '#fef08a',
    trim: '#eab308',
    trimDark: '#854d0e',
    accentHi: '#dc2626',
    accent: '#881337',
    cloakHi: '#7f1d28',
    cloakMain: '#4c141c',
    cloakDark: '#29090e',
    cloakTrim: '#eab308',
    eye: '#f87171',
  },
};

export interface SfkBossDrawOpts {
  bossId: SfkBossId;
  rad: number;
  action: PixelAction;
  timeMs: number;
  layers?: Partial<PixelLayerFlags>;
  scale?: number;
}

/** 渲染影牙城堡 5 位首领（88×104 高精度多阶像素纸娃娃，含 360° 朝向与右手主武器锚点） */
export function renderSfkBossPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: SfkBossDrawOpts
) {
  const pal = BOSS_PALETTES[opts.bossId];
  const meta = SFK_BOSSES_META.find((m) => m.id === opts.bossId)!;
  const layers: PixelLayerFlags = { ...DEFAULT_PIXEL_LAYERS, ...opts.layers };
  const { pose, cos, sin, isBack, cloakFront } = getContinuousPose(opts.rad);

  const moving = opts.action === 'move';
  const casting = opts.action === 'cast';
  const hitting = opts.action === 'hit';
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
  const layerMask = `${layers.shadow ? 1 : 0}${layers.ring ? 1 : 0}${layers.cloak ? 1 : 0}${layers.body ? 1 : 0}${layers.head ? 1 : 0}${layers.weapon ? 1 : 0}`;
  const variantKey = `a:${opts.action}|l:${layerMask}|h:${hitting ? 1 : 0}`;

  displayBucketedSprite({
    ctx,
    cx,
    cy,
    width: W,
    height: H,
    scale,
    offsetY: -4,
    namespace: 'sfk_boss',
    modelId: opts.bossId,
    modelVersion: 'sfk-boss-v1',
    variantKey,
    yawBucket,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const stepPhase = moving ? Math.sin(bTimeMs * 0.012) : 0;
      const bob = moving ? -Math.abs(Math.round(stepPhase * 2)) : Math.round(Math.sin(bTimeMs * 0.004) * 1);

      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const octx = out.getContext('2d')!;
      octx.imageSmoothingEnabled = false;

      if (layers.shadow) {
        const sb = makePixBuf(W, H);
        sb.ellipse(midX, 94, 23, 6.8, 'rgba(0,0,0,0.34)');
        sb.ellipse(midX, 94, 16, 4.4, 'rgba(0,0,0,0.28)');
        octx.drawImage(sb.canvas, 0, 0);
      }

      const b = makePixBuf(W, H);

  // 1. 披风层（贴合双肩不越肩，按五位首领区分布料纹路、褶皱与尾摆装饰）
  const drawCloak = () => {
    if (!layers.cloak) return;
    const flutter = stepPhase * 2;
    const sideNarrow = 1 - pose.sideFactor * 0.22;
    const topHalf = 10.2 * pose.shoulderScale * sideNarrow;
    const botHalf = 17.5 * pose.shoulderScale * (1 - pose.sideFactor * 0.14);
    for (let y = 44; y <= 89; y++) {
      const t = (y - 44) / 45;
      const half = Math.max(6, Math.round(topHalf + (botHalf - topHalf) * t));
      const trailX = -cos * 6.2 * t;
      const rx = Math.round(midX + trailX + flutter * t);
      // 席瓦莱恩：残破飘絮贵族幽灵礼服披风 + 萦绕暗影雾气与破损絮边
      if (opts.bossId === 'silverlaine') {
        const mistDrift = Math.round(Math.sin(opts.timeMs * 0.008 + y * 0.25) * 2);
        if (y > 80) {
          for (let x = rx - half - 2; x <= rx + half + 2; x++) {
            if ((x * 7 + y * 3) % 4 === 0) continue;
            const onEdge = x < rx - half || x > rx + half || y > 85;
            b.px(x, y + bob, onEdge ? '#3b0764' : y > 84 ? '#64748b' : pal.cloakMain);
          }
          continue;
        }
        b.hline(rx - half, rx + half, y + bob, pal.cloakMain);
        b.rect(rx - half, y + bob, 2, 1, pal.cloakHi);
        b.rect(rx + half - 1, y + bob, 2, 1, pal.cloakDark);
        // 残破破洞与暗影雾气丝缕
        if (y % 5 === 0) {
          b.px(rx - Math.round(half * 0.5), y + bob, '#1e1b4b');
          b.px(rx + Math.round(half * 0.45) + mistDrift, y + bob, '#581c87');
        }
        if (y % 4 === 2) {
          b.px(rx + mistDrift, y + bob, '#7e22ce');
        }
        continue;
      }

      b.hline(rx - half, rx + half, y + bob, pal.cloakMain);
      b.rect(rx - half + 1, y + bob, 3, 1, pal.cloakDark);
      b.rect(rx + half - 3, y + bob, 3, 1, pal.cloakDark);

      if (opts.bossId === 'ashbury') {
        // 亚什布里男爵：暗影贵族丝绒披风 + 竖向金丝暗纹与菱形纹饰
        b.rect(rx - Math.round(half * 0.42), y + bob, 2, 1, pal.cloakHi);
        b.rect(rx + Math.round(half * 0.32), y + bob, 2, 1, pal.cloakDark);
        if (y % 6 === 2) {
          b.px(rx - Math.round(half * 0.55), y + bob, pal.trim);
          b.px(rx + Math.round(half * 0.55), y + bob, pal.trim);
          if (y > 54 && y < 82) b.px(rx, y + bob, pal.cloakTrim);
        }
        if (y < 85) b.rect(rx - 1, y + bob, 2, 1, pal.cloakHi);
      } else if (opts.bossId === 'springvale') {
        // 指挥官斯普林瓦尔：堕落圣骑厚重毛呢披风 + 横向战损缝线与毒绿符文纵带
        b.rect(rx - Math.round(half * 0.35), y + bob, 2, 1, pal.cloakHi);
        b.rect(rx + Math.round(half * 0.25), y + bob, 2, 1, pal.cloakDark);
        if (y === 58 || y === 72) {
          b.hline(rx - half + 2, rx + half - 2, y + bob, pal.cloakDark);
        }
        if (y > 48 && y < 85 && y % 5 === 0) {
          b.px(rx - 3, y + bob, pal.cloakTrim);
          b.px(rx + 3, y + bob, pal.cloakTrim);
        }
      } else if (opts.bossId === 'walden') {
        // 沃登勋爵：炼金师斜格纹披风 + 药渍深斑与翠绿/琥珀点缀
        b.rect(rx - Math.round(half * 0.3), y + bob, 2, 1, pal.cloakHi);
        b.rect(rx + Math.round(half * 0.3), y + bob, 2, 1, pal.cloakDark);
        const diag = ((y + Math.round(trailX)) % 6 + 6) % 6;
        if (diag < 2) {
          b.px(rx - Math.round(half * 0.45) + diag, y + bob, pal.trimDark);
          b.px(rx + Math.round(half * 0.25) + diag, y + bob, pal.cloakHi);
        }
        if (y > 52 && y < 83 && y % 7 === 0) {
          b.px(rx - 2, y + bob, pal.cloakTrim);
        }
      } else {
        // 高弗雷勋爵：吉尔尼斯暗金礼服披风 + 精致双金边条纹与方格暗花
        b.rect(rx - Math.round(half * 0.38), y + bob, 2, 1, pal.cloakHi);
        b.rect(rx + Math.round(half * 0.35), y + bob, 2, 1, pal.cloakDark);
        if (y > 47 && y < 86) {
          b.px(rx - Math.max(4, half - 4), y + bob, pal.trim);
          b.px(rx + Math.max(4, half - 4), y + bob, pal.trim);
        }
        if (y % 4 === 0 && y < 84) {
          b.hline(rx - 2, rx + 2, y + bob, pal.cloakHi);
        }
      }
    }
    if (opts.bossId !== 'silverlaine') {
      const botX = Math.round(midX - cos * 6.2 + flutter);
      const trimHalf = Math.max(6, Math.round(botHalf) - 1);
      b.hline(botX - trimHalf, botX + trimHalf, 87 + bob, pal.cloakTrim);
      if (opts.bossId === 'ashbury' || opts.bossId === 'godfrey') {
        for (let tx = botX - trimHalf + 1; tx <= botX + trimHalf - 1; tx += 3) {
          b.px(tx, 86 + bob, pal.trimHi);
        }
      }
      b.hline(botX - Math.max(5, trimHalf - 1), botX + Math.max(5, trimHalf - 1), 88 + bob, pal.trimDark);
    }
  };

  // 2. 躯干、战靴、衣摆、手臂与精雕肩甲
  const drawBody = () => {
    if (!layers.body) return;
    const stride = Math.round(stepPhase * 4);
    const legSpread = Math.round(7.2 * (1 - pose.sideFactor * 0.6));
    const lx = midX - legSpread - 3 + Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const rx = midX + legSpread - 3 - Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const ly = 79 + (stride > 0 ? -1 : 0);
    const ry = 79 + (stride < 0 ? -1 : 0);

    // 裤装/腿部衬里纹理 + 精雕战靴（按五位首领区分腿甲与长裤纹路）
    for (const [bx, by, isLeft] of [
      [lx, ly, true],
      [rx, ry, false],
    ] as const) {
      const pantTop = 64 + bob;
      const pantBot = Math.min(91, by + 2);
      if (pantBot > pantTop) {
        b.rect(bx + 1, pantTop, 5, pantBot - pantTop, pal.coatDark);
        b.rect(bx + 2, pantTop, 2, pantBot - pantTop, pal.coatMid);
        for (let py = pantTop; py < pantBot; py++) {
          if (opts.bossId === 'ashbury') {
            // 亚什布里：丝绒长裤侧边金线纵纹
            if (py % 2 === 0) b.px(bx + 1, py, pal.trim);
          } else if (opts.bossId === 'silverlaine') {
            // 席瓦莱恩：墨绿色马裤与陈旧皮靴磨损细节
            b.rect(bx, pantTop, 7, pantBot - pantTop, '#1b4332');
            b.rect(bx + 1, pantTop + 1, 3, pantBot - pantTop - 2, '#2d6a4f');
            b.rect(bx + 5, pantTop + 1, 2, pantBot - pantTop - 2, '#081c15');
            if ((py + (isLeft ? 0 : 1)) % 3 === 0) {
              b.px(bx + 3, py, '#40916c');
            }
          } else if (opts.bossId === 'springvale') {
            // 斯普林瓦尔：重甲护腿横向板甲接缝与铆钉
            if (py === pantTop + 4 || py === pantTop + 9) {
              b.hline(bx + 1, bx + 5, py, '#09090b');
              b.px(bx + 3, py - 1, pal.trim);
            }
          } else if (opts.bossId === 'walden') {
            // 沃登：炼金师斜格纹长裤 + 药渍反光
            const d = ((py + (isLeft ? 1 : 0)) % 4 + 4) % 4;
            if (d < 2) b.px(bx + 1 + d, py, pal.coatHi);
            if (py % 5 === 2) b.px(bx + 4, py, pal.cloakTrim);
          } else {
            // 高弗雷：吉尔尼斯修身长裤双侧细金条纹
            b.px(bx + 1, py, pal.trimDark);
            if (py % 3 === 0) b.px(bx + 4, py, pal.trim);
          }
        }
      }

      if (opts.bossId === 'silverlaine') {
        // 陈旧磨损的贵族皮靴与灰白灵体靴面
        b.rect(bx, by, 7, 13, '#291d14');
        b.rect(bx + 1, by + 1, 3, 9, '#4a3525');
        b.px(bx + 2, by + 3, '#785a43');
        b.hline(bx - 1, bx + 7, by + 12, '#140e09');
      } else {
        b.rect(bx, by, 7, 13, pal.coatDark);
        b.rect(bx + 1, by + 1, 3, 10, pal.coatMid);
        b.rect(bx + 1, by + 3, 2, 3, pal.coatHi);
        b.hline(bx - 1, bx + 7, by, pal.trim);
        b.hline(bx, bx + 6, by + 1, pal.trimHi);
        b.hline(bx - 1, bx + 7, by + 12, '#09090b');
      }
    }

    // 层次长风衣 / 战甲裙摆（按首领区分布料纹路与裙摆纹饰）
    for (let y = 58; y <= 84; y++) {
      const t = (y - 58) / 26;
      const half = Math.round((12.5 + t * 6.2) * pose.shoulderScale);
      b.hline(midX - half, midX + half, y + bob, pal.coatMain);
      b.rect(midX - half, y + bob, 3, 1, pal.coatMid);
      b.rect(midX - half + 3, y + bob, 2, 1, pal.coatHi);
      b.rect(midX + half - 3, y + bob, 4, 1, pal.coatDark);
      if (opts.bossId === 'ashbury' && y % 4 === 0) {
        b.hline(midX - half + 4, midX + half - 4, y + bob, pal.coatMid);
      } else if (opts.bossId === 'springvale' && (y === 65 || y === 75)) {
        b.hline(midX - half + 2, midX + half - 2, y + bob, pal.coatDark);
      } else if (opts.bossId === 'walden' && y % 5 === 1) {
        b.px(midX - Math.round(half * 0.5), y + bob, pal.trimDark);
        b.px(midX + Math.round(half * 0.5), y + bob, pal.coatHi);
      } else if (opts.bossId === 'godfrey' && y > 60 && y < 82) {
        b.px(midX - half + 5, y + bob, pal.trim);
        b.px(midX + half - 5, y + bob, pal.trim);
      }
      if (!isBack) {
        const fx = Math.round(midX + cos * 5);
        // 中央开襟内衬 + 金线镶边
        b.rect(fx - 4, y + bob, 8, 1, pal.accent);
        b.rect(fx - 1, y + bob, 2, 1, pal.accentHi);
        b.px(fx - 4, y + bob, pal.trim);
        b.px(fx + 4, y + bob, pal.trim);
      }
    }
    const skirtHalf = Math.round(18 * pose.shoulderScale);
    b.hline(midX - skirtHalf, midX + skirtHalf, 83 + bob, pal.trim);
    b.hline(midX - skirtHalf + 1, midX + skirtHalf - 1, 84 + bob, pal.trimDark);

    // 宽厚胸甲 / 礼服上身（四阶明暗过渡）
    const bw = Math.round((opts.bossId === 'springvale' ? 28 : 25) * pose.shoulderScale);
    const bLeft = Math.round(midX - bw / 2);
    b.rect(bLeft, 41 + bob, bw, 19, pal.coatMain);
    b.rect(bLeft, 41 + bob, 4, 19, pal.coatHi);
    b.rect(bLeft + 4, 41 + bob, 3, 19, pal.coatMain);
    b.rect(bLeft + bw - 5, 41 + bob, 5, 19, pal.coatDark);
    b.rect(bLeft + bw - 8, 41 + bob, 3, 19, pal.coatMid);

    // 立体腰带 + 金属带扣
    b.rect(bLeft - 1, 56 + bob, bw + 2, 5, pal.coatDark);
    b.hline(bLeft, bLeft + bw - 1, 56 + bob, pal.trim);
    b.hline(bLeft, bLeft + bw - 1, 60 + bob, pal.trimDark);
    if (!isBack) {
      const fx = Math.round(midX + cos * 5);
      b.rect(fx - 3, 56 + bob, 6, 5, pal.trim);
      b.rect(fx - 2, 57 + bob, 4, 3, pal.trimHi);
      b.rect(fx - 1, 58 + bob, 2, 1, pal.accent);
    }

    // 5 位首领专属胸甲精雕细节
    if (!isBack) {
      const fx = Math.round(midX + cos * 5);
      if (opts.bossId === 'walden') {
        // 斜挂炼金皮带 + 三色发光魔药瓶（冰蓝/剧毒绿/猩红）
        b.line(bLeft + 2, 42 + bob, bLeft + bw - 3, 57 + bob, '#5c2d0c', 3);
        b.line(bLeft + 2, 42 + bob, bLeft + bw - 3, 56 + bob, '#92400e', 1);
        const vials: Array<[number, number, string, string]> = [
          [fx - 8, 50, '#38bdf8', '#e0f2fe'],
          [fx - 1, 52, '#4ade80', '#ecfccb'],
          [fx + 6, 49, '#ef4444', '#fecaca'],
        ];
        for (const [vx, vy, vCol, vHi] of vials) {
          b.rect(vx - 1, vy - 2, 3, 2, '#d6d3d1'); // 瓶塞
          b.rect(vx - 2, vy, 5, 6, vCol);
          b.px(vx - 1, vy + 1, vHi);
          b.hline(vx - 2, vx + 2, vy + 5, '#0f172a');
        }
      } else if (opts.bossId === 'godfrey') {
        // 吉尔尼斯贵族血红领巾 + 银白翻领 + 双排亮金扣
        b.rect(fx - 5, 41 + bob, 10, 6, pal.accent);
        b.rect(fx - 2, 42 + bob, 4, 5, pal.accentHi);
        b.line(fx - 6, 42 + bob, fx - 2, 54 + bob, '#cbd5e1', 2);
        b.line(fx + 6, 42 + bob, fx + 2, 54 + bob, '#94a3b8', 2);
        for (const ky of [48, 52, 55]) {
          b.rect(fx - 5, ky + bob, 2, 2, pal.trimHi);
          b.rect(fx + 4, ky + bob, 2, 2, pal.trim);
        }
      } else if (opts.bossId === 'springvale') {
        // 堕落十字军肋甲纹 + 发光毒绿圣印
        for (const ryLine of [45, 49, 53]) {
          b.hline(bLeft + 3, bLeft + bw - 4, ryLine + bob, pal.coatDark);
          b.hline(bLeft + 3, bLeft + bw - 4, ryLine - 1 + bob, pal.coatHi);
        }
        b.rect(fx - 1, 44 + bob, 3, 11, pal.accent);
        b.hline(fx - 4, fx + 4, 48 + bob, pal.accent);
        b.px(fx, 48 + bob, pal.accentHi);
      } else if (opts.bossId === 'ashbury') {
        // 暗影贵族马甲金纹 + 胸口血红宝石扣
        b.rect(fx - 5, 42 + bob, 10, 14, pal.accent);
        b.hline(fx - 4, fx + 4, 46 + bob, pal.trim);
        b.hline(fx - 4, fx + 4, 50 + bob, pal.trim);
        b.rect(fx - 2, 43 + bob, 4, 3, pal.cloakTrim);
        b.px(fx - 1, 43 + bob, '#ffffff');
      } else {
        // 席瓦莱恩：复古贵族马甲、白衬衫与残破礼服暗影雾气
        b.rect(fx - 5, 42 + bob, 10, 14, pal.coatMid);
        b.rect(fx - 2, 42 + bob, 4, 13, '#e2e8f0'); // 白衬衫胸襟
        b.px(fx - 1, 44 + bob, '#94a3b8'); // 衬衫褶皱/纽扣
        b.px(fx - 1, 48 + bob, '#94a3b8');
        b.line(fx - 5, 42 + bob, fx - 2, 54 + bob, pal.coatHi, 1); // 复古马甲前襟
        b.line(fx + 5, 42 + bob, fx + 2, 54 + bob, pal.coatHi, 1);
        b.px(fx - 4, 52 + bob, '#3b0764'); // 礼服残破暗影雾气
        b.px(fx + 4, 50 + bob, '#581c87');
      }
    }

    // 双臂与袖口/臂铠（施法时按法系双手托举 / 物理蓄力动态调整姿势）
    const isTwoHandChant = casting && (opts.bossId === 'walden' || opts.bossId === 'ashbury');
    const isSwordCharge = casting && opts.bossId === 'springvale';
    const castLift = casting ? (isSwordCharge ? -9 : -5) : 0;
    const lArmY = 46 + bob + Math.round(stepPhase * 2) + (isTwoHandChant ? -4 : castLift);
    const rArmY = 46 + bob - Math.round(stepPhase * 2) + (isTwoHandChant ? -4 : isSwordCharge ? -2 : castLift);
    const armInward = isTwoHandChant ? 5 : 0;

    b.rect(bLeft - 7 + armInward, lArmY, 7, 13, pal.coatMid);
    b.rect(bLeft - 6 + armInward, lArmY, 2, 12, pal.coatHi);
    b.hline(bLeft - 7 + armInward, bLeft - 1 + armInward, lArmY + 11, pal.trim);
    b.rect(bLeft - 6 + armInward, lArmY + 13, 5, 4, pal.skinMid);

    b.rect(bLeft + bw - armInward, rArmY, 7, 13, pal.coatDark);
    b.rect(bLeft + bw + 1 - armInward, rArmY, 2, 12, pal.coatMid);
    b.hline(bLeft + bw - armInward, bLeft + bw + 6 - armInward, rArmY + 11, pal.trim);
    b.rect(bLeft + bw + 1 - armInward, rArmY + 13, 5, 4, pal.skinDark);

    // 精雕重型肩甲（多层弧面、金属反光、铆钉与尖刺）
    const ls = 1 - cos * 0.16;
    const rs = 1 + cos * 0.16;
    for (const [sx, sc, side] of [
      [bLeft - 4, ls, -1],
      [bLeft + bw + 4, rs, 1],
    ] as const) {
      b.ellipse(sx, 45 + bob, 8.8 * sc, 6.5, pal.coatDark);
      b.ellipse(sx, 44 + bob, 7.2 * sc, 5.2, pal.coatMain);
      b.ellipse(sx - side * 1, 42 + bob, 4.6 * sc, 3.0, pal.coatHi);
      b.hline(sx - Math.round(6 * sc), sx + Math.round(6 * sc), 48 + bob, pal.trim);
      b.px(sx - Math.round(4 * sc), 46 + bob, pal.trimHi);
      b.px(sx + Math.round(4 * sc), 46 + bob, pal.trimHi);

      if (opts.bossId === 'springvale') {
        // 堕落圣骑颅骨双尖刺
        b.line(sx, 40 + bob, sx + side * 6, 31 + bob, '#cbd5e1', 2);
        b.px(sx + side * 6, 31 + bob, '#ffffff');
        b.rect(sx - 2, 42 + bob, 4, 3, pal.accent);
      } else if (opts.bossId === 'godfrey') {
        // 贵族金流苏肩章
        b.rect(sx - 4, 47 + bob, 8, 2, pal.trimHi);
        for (let k = -3; k <= 3; k += 2) b.rect(sx + k, 49 + bob, 1, 3, pal.trim);
      } else if (opts.bossId === 'walden') {
        // 铜铆钉炼金护肩
        b.ellipse(sx, 43 + bob, 3.2 * sc, 2.2, '#b45309');
        b.px(sx - 1, 42 + bob, '#fde047');
      } else if (opts.bossId === 'silverlaine') {
        // 席瓦莱恩衰老贵族肩部与白衬衫袖口/暗影雾气
        b.ellipse(sx, 42 + bob, 4.0 * sc, 2.5, pal.coatHi);
        b.px(sx, 41 + bob, '#6b21a8');
      } else {
        // 亚什布里高耸金边血红肩饰
        b.ellipse(sx, 42 + bob, 4.5 * sc, 2.8, pal.accent);
        b.px(sx, 41 + bob, pal.trimHi);
      }
    }
  };

  // 3. 头部、面庞明暗、发丝高光与精雕头饰
  const drawHead = () => {
    if (!layers.head) return;
    const hy = bob;
    const ex = pose.eyeBiasX * 1.15;

    // 高耸贵族竖领（带金边与暗红里衬）
    if (opts.bossId !== 'springvale') {
      b.rect(midX - 13, 34 + hy, 26, 10, pal.coatDark);
      b.rect(midX - 11, 35 + hy, 22, 8, pal.accent);
      b.hline(midX - 13, midX + 13, 34 + hy, pal.trim);
      b.hline(midX - 12, midX + 12, 35 + hy, pal.trimHi);
    }

    const isHelm = opts.bossId === 'springvale';
    // 头部立体椭圆 + 脸颊与下颌三阶明暗
    b.ellipse(midX, 27 + hy, 11.8, 10.8, isHelm ? pal.coatMain : pal.skin);
    b.ellipse(midX - 2, 24 + hy, 7.5, 6.5, isHelm ? pal.coatHi : pal.skin);
    b.hline(midX - 7, midX + 7, 35 + hy, isHelm ? pal.coatMid : pal.skinMid);
    b.hline(midX - 5, midX + 5, 36 + hy, isHelm ? pal.coatDark : pal.skinDark);
    b.rect(midX + 8, 23 + hy, 3, 8, isHelm ? pal.coatDark : pal.skinDark);

    if (pose.faceAlpha > 0.08) {
      if (opts.bossId === 'walden') {
        // 铜框发光炼金护目镜（带双层镜片高光与皮带）
        b.hline(midX - 11, midX + 11, 25 + hy, '#5c2d0c');
        b.rect(midX - 9 + ex, 22 + hy, 7, 6, '#92400e');
        b.rect(midX + 2 + ex, 22 + hy, 7, 6, '#92400e');
        b.hline(midX - 8 + ex, midX - 3 + ex, 22 + hy, '#fde047');
        b.hline(midX + 3 + ex, midX + 8 + ex, 22 + hy, '#fde047');
        b.rect(midX - 8 + ex, 23 + hy, 5, 4, '#16a34a');
        b.rect(midX + 3 + ex, 23 + hy, 5, 4, '#16a34a');
        b.rect(midX - 7 + ex, 24 + hy, 3, 2, '#4ade80');
        b.rect(midX + 4 + ex, 24 + hy, 3, 2, '#4ade80');
        b.px(midX - 7 + ex, 23 + hy, '#ffffff');
        b.px(midX + 4 + ex, 23 + hy, '#ffffff');
        // 精雕八字胡与山羊胡
        b.hline(midX - 6 + ex, midX + 6 + ex, 31 + hy, '#334155');
        b.rect(midX - 3 + ex, 32 + hy, 6, 4, '#1e293b');
        b.hline(midX - 2 + ex, midX + 2 + ex, 32 + hy, '#64748b');
      } else if (opts.bossId === 'godfrey') {
        // 高弗雷标志性金边圆眼镜 + 猩红目光 + 冷峻短须
        b.rect(midX - 9 + ex, 22 + hy, 7, 6, '#ca8a04');
        b.rect(midX + 2 + ex, 22 + hy, 7, 6, '#ca8a04');
        b.hline(midX - 8 + ex, midX - 3 + ex, 22 + hy, '#fef08a');
        b.hline(midX + 3 + ex, midX + 8 + ex, 22 + hy, '#fef08a');
        b.rect(midX - 8 + ex, 23 + hy, 5, 4, '#18181b');
        b.rect(midX + 3 + ex, 23 + hy, 5, 4, '#18181b');
        b.rect(midX - 6 + ex, 24 + hy, 2, 2, '#ef4444');
        b.rect(midX + 4 + ex, 24 + hy, 2, 2, '#ef4444');
        b.px(midX - 7 + ex, 23 + hy, '#ffffff');
        b.px(midX + 3 + ex, 23 + hy, '#ffffff');
        b.hline(midX - 2 + ex, midX + 2 + ex, 25 + hy, '#eab308');
        b.hline(midX - 4 + ex, midX + 4 + ex, 32 + hy, '#475569');
      } else if (opts.bossId === 'springvale') {
        // 堕落重盔 T 型面甲缝 + 幽绿眼火
        b.rect(midX - 9 + ex, 23 + hy, 18, 4, '#09090b');
        b.rect(midX - 2 + ex, 24 + hy, 4, 11, '#09090b');
        b.rect(midX - 7 + ex, 24 + hy, 4, 2, '#4ade80');
        b.rect(midX + 3 + ex, 24 + hy, 4, 2, '#4ade80');
        b.px(midX - 6 + ex, 24 + hy, '#ecfccb');
        b.px(midX + 4 + ex, 24 + hy, '#ecfccb');
        // 面甲呼吸栅格
        for (const gx of [-6, -4, 4, 6]) {
          b.rect(midX + gx + ex, 30 + hy, 1, 4, '#1f2937');
        }
      } else {
        // 席瓦莱恩 / 亚什布里（憔悴阴郁神态 + 单片眼镜与幽魂微光）
        b.line(midX - 8 + ex, 21 + hy, midX - 3 + ex, 22 + hy, pal.skinDark, 1);
        b.line(midX + 8 + ex, 21 + hy, midX + 3 + ex, 22 + hy, pal.skinDark, 1);
        b.rect(midX - 7 + ex, 23 + hy, 5, 4, '#1e1b2e');
        b.rect(midX + 2 + ex, 23 + hy, 5, 4, '#1e1b2e');
        b.rect(midX - 6 + ex, 24 + hy, 3, 2, pal.eye);
        b.rect(midX + 3 + ex, 24 + hy, 3, 2, pal.eye);
        b.px(midX - 6 + ex, 24 + hy, '#ffffff');
        b.px(midX + 3 + ex, 24 + hy, '#ffffff');
        // 憔悴眼袋/下颌阴郁阴影与唇线
        b.hline(midX - 6 + ex, midX - 3 + ex, 26 + hy, pal.skinDark);
        b.hline(midX + 3 + ex, midX + 6 + ex, 26 + hy, pal.skinDark);
        if (opts.bossId === 'ashbury') {
          // 亚什布里男爵会时不时嘴歪冷笑一下（间歇触发嘴角斜向偏歪、单侧上扬与暗影微光）
          const smirkCycle = (opts.timeMs % 3800) / 3800;
          const smirkStrength =
            smirkCycle >= 0.52 && smirkCycle <= 0.82
              ? Math.sin(((smirkCycle - 0.52) / 0.3) * Math.PI)
              : 0;
          if (smirkStrength > 0.15) {
            const smirkSide = Math.sin(Math.floor(opts.timeMs / 3800) * 2.1) >= 0 ? 1 : -1;
            const skewX = smirkSide * (smirkStrength > 0.55 ? 2 : 1);
            const mx = Math.round(midX + ex) + skewX;
            const my = 31 + hy;
            b.hline(mx - 2, mx + 2, my, pal.skinDark);
            b.px(mx + smirkSide * 2, my - 1, '#e2e8f0');
            if (smirkStrength > 0.55) {
              b.px(mx + smirkSide * 3, my - 1, '#c084fc');
              b.px(mx + smirkSide * 1, my, '#f8fafc');
              b.px(mx - smirkSide * 2, my + 1, pal.skinDark);
            }
          } else {
            b.hline(midX - 3 + ex, midX + 3 + ex, 31 + hy, pal.skinDark);
          }
        } else if (opts.bossId === 'silverlaine') {
          // 席瓦莱恩男爵永远张着嘴（幽魂叹息/低语张口形态）
          const mx = Math.round(midX + ex);
          const my = 31 + hy;
          b.rect(mx - 2, my - 1, 5, 3, '#1e1b2e');
          b.hline(mx - 2, mx + 2, my - 1, pal.skinDark);
          b.px(mx, my, '#94a3b8');
          b.hline(mx - 1, mx + 1, my + 1, '#cbd5e1');
        } else {
          b.hline(midX - 3 + ex, midX + 3 + ex, 31 + hy, pal.skinDark);
        }
        if (opts.bossId === 'silverlaine') {
          // 席瓦莱恩单片眼镜（右眼圆框 + 镜片反光 + 细链）与苍老幽魂胡须
          b.rect(midX + 2 + ex, 22 + hy, 6, 6, '#cbd5e1');
          b.rect(midX + 3 + ex, 23 + hy, 4, 4, '#0f172a');
          b.px(midX + 3 + ex, 23 + hy, '#f8fafc');
          b.px(midX + 5 + ex, 25 + hy, '#94a3b8');
          b.line(midX + 8 + ex, 25 + hy, midX + 10 + ex, 34 + hy, '#94a3b8', 1);
          b.rect(midX - 5 + ex, 33 + hy, 10, 5, '#9aa3b0');
          b.rect(midX - 3 + ex, 34 + hy, 6, 5, '#d4d8de');
        }
      }
    } else {
      b.ellipse(midX, 27 + hy, 12, 11, pal.coatDark);
      b.hline(midX - 7, midX + 7, 22 + hy, pal.coatMid);
    }

    // 头盔 / 礼帽 / 王冠（多阶立体雕刻）
    if (opts.bossId === 'walden') {
      const brimW = Math.round(19 * (1 - pose.sideFactor * 0.14));
      b.ellipse(midX, 17 + hy, brimW, 4.8, '#1e1b2e');
      b.hline(midX - brimW + 2, midX + brimW - 2, 18 + hy, '#ca8a04');
      b.hline(midX - brimW + 4, midX + brimW - 4, 17 + hy, '#fde047');
      b.rect(midX - 10, 6 + hy, 20, 11, '#2e1065');
      b.rect(midX - 10, 6 + hy, 5, 11, '#4c1d95');
      b.rect(midX + 6, 6 + hy, 4, 11, '#1e0b42');
      b.hline(midX - 10, midX + 10, 14 + hy, '#eab308');
      b.rect(midX - 2, 13 + hy, 4, 3, '#fef08a');
      // 飘逸翠绿羽毛（带羽轴与高光）
      const fx = Math.round(midX - cos * 7 + 8);
      b.line(fx, 13 + hy, fx + 7, 2 + hy, '#15803d', 3);
      b.line(fx + 1, 12 + hy, fx + 7, 3 + hy, '#4ade80', 2);
      b.px(fx + 7, 2 + hy, '#ecfccb');
    } else if (opts.bossId === 'godfrey') {
      // 吉尔尼斯高礼帽（丝绸高光 + 血红丝带 + 金扣）
      const brimW = Math.round(17 * (1 - pose.sideFactor * 0.14));
      b.ellipse(midX, 17 + hy, brimW, 4.2, '#18181b');
      b.hline(midX - brimW + 3, midX + brimW - 3, 17 + hy, '#3f3f46');
      b.rect(midX - 9, 4 + hy, 18, 13, '#27272a');
      b.rect(midX - 9, 4 + hy, 4, 13, '#3f3f46');
      b.rect(midX - 6, 5 + hy, 2, 10, '#52525b');
      b.rect(midX + 6, 4 + hy, 3, 13, '#09090b');
      b.rect(midX - 9, 13 + hy, 18, 3, '#991b1b');
      b.rect(midX - 2 + Math.round(cos * 3), 13 + hy, 4, 3, '#eab308');
      b.px(midX - 1 + Math.round(cos * 3), 14 + hy, '#fef08a');
    } else if (opts.bossId === 'springvale') {
      // 堕落圣骑重盔顶脊 + 弯曲牛角
      b.rect(midX - 10, 10 + hy, 20, 8, pal.coatMid);
      b.rect(midX - 3, 7 + hy, 6, 11, pal.coatHi);
      b.hline(midX - 11, midX + 11, 17 + hy, pal.trim);
      b.rect(midX - 2, 14 + hy, 4, 3, pal.accent);
      const hs = Math.max(6, Math.round(12 * (1 - pose.sideFactor * 0.4)));
      b.line(midX - hs, 14 + hy, midX - hs - 7, 4 + hy, '#6b7280', 3);
      b.line(midX - hs, 13 + hy, midX - hs - 6, 4 + hy, '#e5e7eb', 1);
      b.line(midX + hs, 14 + hy, midX + hs + 7, 4 + hy, '#6b7280', 3);
      b.line(midX + hs, 13 + hy, midX + hs + 6, 4 + hy, '#e5e7eb', 1);
    } else if (opts.bossId === 'ashbury') {
      // 银白贵族背头（多层发丝明暗）+ 暗紫荆棘小冠
      b.ellipse(midX, 16 + hy, 12.5, 5.8, '#cbd5e1');
      b.hline(midX - 9, midX + 9, 13 + hy, '#f8fafc');
      b.hline(midX - 7, midX + 7, 15 + hy, '#94a3b8');
      b.rect(midX - 7, 10 + hy, 14, 4, '#4c1d95');
      b.rect(midX - 6, 7 + hy, 2, 4, '#d97706');
      b.rect(midX - 1, 5 + hy, 3, 6, '#fde047');
      b.rect(midX + 4, 7 + hy, 2, 4, '#d97706');
      b.rect(midX - 1, 10 + hy, 3, 3, '#c084fc');
    } else {
      // 席瓦莱恩衰老贵族银发与暗影雾气环绕
      b.ellipse(midX, 16 + hy, 12.2, 5.0, '#94a3b8');
      b.hline(midX - 9, midX + 9, 14 + hy, '#e2e8f0');
      b.hline(midX - 7, midX + 7, 16 + hy, '#64748b');
      const mistX = Math.round(Math.sin(opts.timeMs * 0.007) * 2);
      b.px(midX - 13 + mistX, 14 + hy, '#581c87');
      b.px(midX + 13 - mistX, 15 + hy, '#3b0764');
    }
  };

  // 真 3D 圆柱投影：右手主武器 + 左手副手
  const mainX = Math.round(midX + cos * 9 - sin * 22);
  const mainFront = sin * 9 + cos * 22 >= -3;
  const offX = Math.round(midX + cos * 8 + sin * 22);
  const offFront = sin * 8 - cos * 22 >= -3;

  // 法术 Boss 施法时双手托于胸前吟唱的坐标与深度
  const frontCastX = Math.round(midX + cos * 13);
  const frontCastFront = sin >= -0.25;

  const drawMainWpn = () => {
    if (!layers.weapon) return;
    const wy = bob + (casting ? -6 : 0);
    const tilt = Math.round(cos * 5 - sin * 2);

    if (opts.bossId === 'walden') {
      if (casting) {
        // 沃登施法：双手托起毒药瓶在胸前吟唱，瓶内魔药颜色随机变化 + 蒸汽冒泡
        const chantY = bob + Math.round(Math.sin(opts.timeMs * 0.012) * 1.5);
        const bucket = Math.floor(opts.timeMs / 440);
        const colorIdx = Math.abs((bucket * 7 + 3) ^ (bucket >> 1)) % 4;
        const potionColors: Array<[string, string, string]> = [
          ['#4ade80', '#15803d', '#ecfccb'], // 剧毒绿
          ['#38bdf8', '#0284c7', '#e0f2fe'], // 寒冰蓝
          ['#f97316', '#b91c1c', '#fef08a'], // 烈焰红橙
          ['#c084fc', '#6b21a8', '#f3e8ff'], // 暗影紫
        ];
        const [liquid, liquidDark, vaporHi] = potionColors[colorIdx]!;
        const fx = frontCastX;
        const fy = 45 + chantY;

        // 双手左右托住烧瓶底部
        b.rect(fx - 11, fy + 3, 5, 6, pal.skinMid);
        b.rect(fx + 6, fy + 3, 5, 6, pal.skinDark);
        b.hline(fx - 11, fx - 7, fy + 3, pal.trim);
        b.hline(fx + 6, fx + 10, fy + 3, pal.trim);

        // 吟唱放大玻璃烧瓶
        b.ellipse(fx, fy, 8.8, 8.2, '#e2e8f0');
        b.ellipse(fx, fy + 1, 7.0, 6.4, liquidDark);
        b.ellipse(fx, fy, 6.2, 4.6, liquid);
        b.hline(fx - 5, fx + 5, fy - 2, '#ffffff');
        b.rect(fx - 3, fy - 11, 6, 6, '#e2e8f0');
        b.rect(fx - 4, fy - 13, 8, 3, '#b45309');
        b.rect(fx - 5, fy - 1, 2, 3, '#ffffff');

        // 随机色魔药蒸汽气泡与吟唱光点
        const rise = Math.floor((opts.timeMs / 75) % 14);
        b.rect(fx - 3, fy - 15 - rise, 2, 2, liquid);
        b.rect(fx + 2, fy - 13 - ((rise + 6) % 14), 2, 2, vaporHi);
        const orbA = opts.timeMs * 0.009;
        b.px(Math.round(fx + Math.cos(orbA) * 11), Math.round(fy + Math.sin(orbA) * 9), vaporHi);
        b.px(Math.round(fx - Math.cos(orbA) * 11), Math.round(fy - Math.sin(orbA) * 9), liquid);
      } else {
        // 常态右手单持玻璃炼金烧瓶
        const liquid = '#4ade80';
        const liquidDark = '#15803d';
        b.rect(mainX - 4, 49 + wy, 8, 8, '#27272a');
        b.ellipse(mainX, 40 + wy, 7.8, 7.5, '#cbd5e1');
        b.ellipse(mainX, 41 + wy, 6.2, 6.0, liquidDark);
        b.ellipse(mainX, 40 + wy, 5.5, 4.2, liquid);
        b.hline(mainX - 4, mainX + 4, 38 + wy, '#ffffff');
        b.rect(mainX - 2, 29 + wy, 5, 6, '#e2e8f0');
        b.rect(mainX - 3, 27 + wy, 7, 3, '#b45309');
        b.rect(mainX - 4, 39 + wy, 2, 3, '#ffffff');
        const rise = Math.floor((opts.timeMs / 85) % 11);
        b.rect(mainX - 2, 24 - rise + wy, 2, 2, liquid);
        b.px(mainX + 2, 21 - ((rise + 5) % 11) + wy, '#ecfccb');
      }
    } else if (opts.bossId === 'godfrey') {
      // 右手精雕燧发火枪（横向枪锚点：握持点在左侧 22%，绕持握手部旋转）
      const dir: 1 | -1 = cos >= -0.1 ? 1 : -1;
      const handY = (casting ? 45 : 49) + wy;
      const seg = computeHorizontalWeaponFromHand(mainX, handY, 18, dir, casting ? -2 : 0, 'gun');
      b.rect(seg.pivotX - 3, seg.pivotY - 1, 6, 8, '#78350f');
      b.rect(seg.pivotX - 2, seg.pivotY, 2, 5, '#b45309');
      b.line(seg.baseX, seg.baseY - 2, seg.tipX, seg.tipY - 2, '#475569', 5);
      b.line(seg.baseX, seg.baseY - 4, seg.tipX, seg.tipY - 4, '#e2e8f0', 1);
      b.rect(seg.tipX - (dir > 0 ? 2 : 0), seg.tipY - 4, 3, 5, '#eab308');
      b.rect(seg.pivotX + dir * 2, seg.pivotY - 6, 2, 2, '#ca8a04');
      if (casting && Math.floor(opts.timeMs / 110) % 2 === 0) {
        const mx = seg.tipX + dir * 3;
        b.ellipse(mx, seg.tipY - 2, 5.5, 4.5, '#f97316');
        b.ellipse(mx, seg.tipY - 2, 3.2, 2.6, '#fef08a');
        b.px(mx, seg.tipY - 2, '#ffffff');
      }
    } else if (opts.bossId === 'springvale') {
      if (casting) {
        // 物理持剑 Boss 施法：绕手部锚点高举符文大剑斜后蓄力（短柄剑锚点：底端 5%）
        const shake = Math.round(Math.sin(opts.timeMs * 0.045));
        const hiltX = mainX - Math.round(cos * 3) + shake;
        const hiltY = 46 + bob;
        const seg = computeVerticalWeaponFromHand(hiltX, hiltY, 44, -Math.round(sin * 14 + cos * 8), 'sword', 32);
        const guard = seg.at(0.14);
        const mid = seg.at(0.55);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#4ade80', 5);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#e2e8f0', 2);
        b.line(seg.baseX, seg.baseY - 1, seg.tipX, seg.tipY, '#ffffff', 1);
        b.rect(guard.x - 6, guard.y - 1, 13, 3, '#84cc16');
        b.rect(seg.baseX - 1, seg.baseY, 3, 6, '#1f2937');
        const ct = (opts.timeMs % 420) / 420;
        const rIn = Math.round((1 - ct) * 14);
        b.rect(mid.x + rIn, mid.y - Math.round(rIn * 0.5), 2, 2, '#86efac');
        b.rect(mid.x - rIn, mid.y + Math.round(rIn * 0.5), 2, 2, '#4ade80');
        b.px(seg.tipX, seg.tipY - 2, '#ecfccb');
      } else {
        // 常态右手符文大剑（短柄剑锚点：握持点在底端 5%，绕手旋转）
        const seg = computeVerticalWeaponFromHand(mainX, 62 + wy, 48, tilt, 'sword');
        const guard = seg.at(0.12);
        const runeBot = seg.at(0.18);
        const runeTop = seg.at(0.92);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#64748b', 4);
        b.line(runeBot.x, runeBot.y, seg.tipX, seg.tipY, '#cbd5e1', 2);
        b.line(runeBot.x + 1, runeBot.y, runeTop.x + 1, runeTop.y, '#4ade80', 1);
        b.rect(guard.x - 6, guard.y - 1, 13, 3, '#84cc16');
        b.hline(guard.x - 5, guard.x + 5, guard.y - 1, '#ecfccb');
        b.rect(seg.baseX - 1, seg.baseY, 3, 6, '#1f2937');
        b.rect(seg.baseX - 2, seg.baseY + 5, 5, 3, '#84cc16');
      }
    } else if (opts.bossId === 'ashbury') {
      if (casting) {
        // 亚什布里施法：双手在胸前合拢凝聚暗影窒息球
        const fx = frontCastX;
        const fy = 46 + bob;
        const pulse = Math.round(Math.sin(opts.timeMs * 0.015) * 1.5);
        b.rect(fx - 10, fy + 1, 4, 5, pal.skinMid);
        b.rect(fx + 6, fy + 1, 4, 5, pal.skinDark);
        b.ellipse(fx, fy, 7 + pulse, 7 + pulse, '#581c87');
        b.ellipse(fx, fy, 4.5, 4.5, '#c084fc');
        b.rect(fx - 1, fy - 1, 3, 3, '#ffffff');
      } else {
        b.ellipse(mainX, 46 + wy, 6.5, 6.5, '#4c1d95');
        b.ellipse(mainX, 46 + wy, 4, 4, '#c084fc');
        b.px(mainX - 1, 45 + wy, '#ffffff');
        const a = opts.timeMs * 0.008;
        b.rect(Math.round(mainX + Math.cos(a) * 8), Math.round(46 + wy + Math.sin(a) * 7), 2, 2, '#d8b4fe');
      }
    } else {
      // 席瓦莱恩幽灵领主法杖（长柄法杖锚点：握持点在底端 30%，绕手部旋转）
      const handY = (casting ? 52 : 58) + wy;
      const seg = computeVerticalWeaponFromHand(mainX, handY, 54, tilt, 'staff');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#334155', 3);
      b.line(seg.baseX, seg.baseY - 1, seg.tipX, seg.tipY + 1, '#94a3b8', 1);
      const tx = seg.tipX;
      const ty = seg.tipY - 2;
      b.ellipse(tx, ty, casting ? 7.5 : 6, casting ? 7.5 : 6, '#3b0764');
      b.ellipse(tx, ty, 4.5, 4.5, '#cbd5e1');
      b.ellipse(tx - 1, ty - 1, 2.2, 2.2, '#ffffff');
      const a = opts.timeMs * (casting ? 0.014 : 0.006);
      b.rect(Math.round(tx + Math.cos(a) * 9), Math.round(ty + Math.sin(a) * 9), 2, 2, '#c084fc');
      if (casting) {
        b.rect(Math.round(tx - Math.cos(a) * 9), Math.round(ty - Math.sin(a) * 9), 2, 2, '#e2e8f0');
      }
    }
  };

  const drawOffWpn = () => {
    if (!layers.weapon) return;
    const wy = bob + (casting ? -5 : 0);
    if (opts.bossId === 'springvale') {
      // 左手精雕背信巨盾（厚金属包边 + 铆钉 + 发光毒绿十字）
      b.rect(offX - 8, 40 + wy, 16, 24, '#1f2937');
      b.rect(offX - 7, 41 + wy, 14, 22, '#374151');
      b.hline(offX - 8, offX + 7, 40 + wy, '#84cc16');
      b.hline(offX - 8, offX + 7, 63 + wy, '#84cc16');
      b.rect(offX - 2, 45 + wy, 4, 14, '#22c55e');
      b.hline(offX - 5, offX + 5, 50 + wy, '#22c55e');
      b.rect(offX - 1, 46 + wy, 2, 12, '#86efac');
      for (const [rx, ry] of [
        [-6, 42],
        [5, 42],
        [-6, 61],
        [5, 61],
      ]) {
        b.px(offX + rx, ry + wy, '#fef08a');
      }
    } else if (opts.bossId === 'godfrey') {
      // 左手副燧发火枪（横向枪锚点：握持点在左侧 22%，绕持握手部旋转）
      const dir: 1 | -1 = cos >= -0.1 ? 1 : -1;
      const seg = computeHorizontalWeaponFromHand(offX, 50 + wy, 18, dir, casting ? -2 : 0, 'gun');
      b.rect(seg.pivotX - 3, seg.pivotY - 1, 6, 8, '#78350f');
      b.line(seg.baseX, seg.baseY - 2, seg.tipX, seg.tipY - 2, '#475569', 5);
      b.line(seg.baseX, seg.baseY - 4, seg.tipX, seg.tipY - 4, '#cbd5e1', 1);
      b.rect(seg.tipX - (dir > 0 ? 2 : 0), seg.tipY - 4, 3, 5, '#eab308');
      if (casting && Math.floor(opts.timeMs / 120) % 2 === 1) {
        const mx = seg.tipX + dir * 3;
        b.ellipse(mx, seg.tipY - 2, 5, 4, '#fb923c');
        b.px(mx, seg.tipY - 2, '#ffffff');
      }
    } else if (opts.bossId === 'ashbury') {
      // 左手悬浮暗紫符文魔典（横向书本锚点：握持点在左侧 25%）
      const floatY = Math.round(Math.sin(opts.timeMs * 0.006) * 2);
      const dir: 1 | -1 = cos >= -0.1 ? 1 : -1;
      const seg = computeHorizontalWeaponFromHand(offX, 51 + wy + floatY, 12, dir, 0, 'book');
      const bx0 = Math.min(seg.baseX, seg.tipX);
      const by0 = seg.pivotY - 7;
      b.rect(bx0, by0, 12, 15, '#3b0764');
      b.rect(bx0 + 1, by0 + 1, 10, 13, '#581c87');
      b.hline(bx0, bx0 + 11, by0, '#eab308');
      b.hline(bx0, bx0 + 11, by0 + 14, '#eab308');
      b.rect(bx0 + 3, by0 + 4, 6, 7, '#d8b4fe');
      b.px(bx0 + 6, by0 + 7, '#ffffff');
    }
  };

  const isMainFront =
    casting && (opts.bossId === 'walden' || opts.bossId === 'ashbury') ? frontCastFront : mainFront;

  if (!isMainFront) drawMainWpn();
  if (!offFront) drawOffWpn();
  if (!cloakFront) drawCloak();
  drawBody();
  if (cloakFront) drawCloak();
  drawHead();
  if (offFront) drawOffWpn();
  if (isMainFront) drawMainWpn();

  const outlined = applyPixelOutline(b.canvas, pal.outline);
  octx.save();
  if (pal.spectralAlpha) octx.globalAlpha = pal.spectralAlpha;
  octx.drawImage(outlined, 0, 0);
  octx.restore();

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

/** 渲染影牙城堡 6 种召唤 Add 与迷宫怪（升级至 64×76 细颗粒像素，多阶明暗与骨骼/毛发/甲胄雕刻） */
export function renderSfkAddPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: { addId: SfkAddId; rad: number; timeMs: number; scale?: number }
) {
  const { pose, cos, sin, isBack } = getContinuousPose(opts.rad);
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
    namespace: 'sfk_add',
    modelId: opts.addId,
    modelVersion: 'sfk-add-v1',
    variantKey: `y:${yawBucket}`,
    yawBucket,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const bob = Math.round(Math.sin(bTimeMs * 0.008) * 1.5);
      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const octx = out.getContext('2d')!;
      octx.imageSmoothingEnabled = false;

      const sb = makePixBuf(W, H);
      sb.ellipse(midX, 67, 15, 4.5, 'rgba(0,0,0,0.34)');
      octx.drawImage(sb.canvas, 0, 0);

      const b = makePixBuf(W, H);
      const ex = pose.eyeBiasX * 0.85;

  if (opts.addId === 'DARK_WOLF') {
    // 精雕狂暴黑狼守卫（真 8 向 3D 水平脊柱投影）：伏地蓄力 -> 后肢蹬地/前肢扬起扑击、蓬松颈鬃、利爪与獠牙
    const t = opts.timeMs * 0.0045;
    const rawWave = (Math.sin(t * Math.PI * 2 - Math.PI / 2) + 1) * 0.5;
    const rise = rawWave * rawWave * (3 - 2 * rawWave);
    const prowl = Math.sin(opts.timeMs * 0.016);
    const frontLiftU = rise * 7.5;
    const frontReachF = rise * 3.8;
    const chestLiftU = rise * 4.5;
    const rig = createCreatureRig3D({ midX, baseY: 64 + bob, cos, sin, pitchY: 0.34 });
    const items: DepthDrawItem[] = [];

    // 四肢：后肢蹬地、前肢随 rise 抬起前扑，按 z 深度排序
    const wolfLegs: Array<{ fHip: number; s: number; fFoot: number; uHip: number; uFoot: number; col: string; lifted: boolean }> = [
      { fHip: -9, s: -5.5, fFoot: -9.5, uHip: 13, uFoot: 0, col: '#09090b', lifted: false },
      { fHip: -9, s: 5.5, fFoot: -8.5 + prowl * 0.6, uHip: 13, uFoot: 0, col: '#1f2937', lifted: false },
      { fHip: 8, s: -5.5, fFoot: 9 + frontReachF * 0.7, uHip: 14 + chestLiftU * 0.7, uFoot: frontLiftU * 0.75, col: '#1f2937', lifted: rise > 0.35 },
      { fHip: 8, s: 5.5, fFoot: 10 + frontReachF, uHip: 14 + chestLiftU, uFoot: frontLiftU, col: '#09090b', lifted: rise > 0.35 },
    ];
    for (const leg of wolfLegs) {
      const hip = rig.project(leg.fHip, leg.s, leg.uHip);
      const foot = rig.project(leg.fFoot, leg.s, leg.uFoot);
      items.push({
        z: hip.z,
        draw: () => {
          b.line(hip.x, hip.y, foot.x, foot.y, leg.col, 4);
          b.hline(foot.x - 2, foot.x + 2, foot.y, '#9ca3af');
          b.px(foot.x + (leg.lifted ? rig.sideSign * 2 : 0), foot.y - (leg.lifted ? 1 : 0), '#f8fafc');
          if (leg.lifted && rise > 0.4) {
            b.px(foot.x, foot.y + 1, '#f87171');
          }
        },
      });
    }

    // 蓬松狼尾（正视藏身后，背视在前景）
    const t0 = rig.project(-12, 0, 16);
    const t1 = rig.project(-21, prowl * 1.8, 22 + rise * 3);
    items.push({
      z: (t0.z + t1.z) * 0.5,
      draw: () => {
        b.line(t0.x, t0.y, t1.x, t1.y, '#18181b', 4);
        b.line(t0.x, t0.y - 1, t1.x, t1.y - 1, '#3f3f46', 2);
      },
    });

    // 健壮狼躯（前高后低呈现扑击姿态）+ 竖起脊刺
    const torso = rig.project(0, 0, 16 + chestLiftU * 0.4);
    items.push({
      z: torso.z,
      draw: () => {
        drawSpineCapsule(b, rig, {
          fFront: 9,
          fRear: -11,
          uFront: 17 + chestLiftU,
          uRear: 15,
          radiusX: rig.foreshortenX(7.8, 8.2),
          radiusY: 7.4,
          color: '#18181b',
          hiColor: '#27272a',
          segments: 5,
        });
        const spine = rig.project(-1, 0, 23 + chestLiftU * 0.5);
        b.px(spine.x - 2, spine.y, '#52525b');
        b.px(spine.x + 2, spine.y, '#52525b');
      },
    });

    // 蓬松颈鬃
    const mane = rig.project(10, 0, 20 + chestLiftU);
    items.push({
      z: mane.z + 0.5,
      draw: () => {
        b.ellipse(mane.x, mane.y, rig.foreshortenX(6.8, 7.2), 6.8, '#27272a');
        b.ellipse(mane.x, mane.y - 2, rig.foreshortenX(4.8, 5.2), 4.5, '#3f3f46');
      },
    });

    // 狼头 + 尖耳 + 突出狼吻獠牙 + 狂暴利眼
    const head = rig.project(14, 0, 24 + chestLiftU);
    const snout = rig.project(19, 0, 22.5 + chestLiftU);
    const nose = rig.project(21.5, 0, 23 + chestLiftU);
    const earL = rig.project(12.5, -3.5, 31 + chestLiftU);
    const earR = rig.project(12.5, 3.5, 31 + chestLiftU);
    const eyeL = rig.project(16.2, -2.5, 25.5 + chestLiftU);
    const eyeR = rig.project(16.2, 2.5, 25.5 + chestLiftU);
    const eyeCol = rise > 0.5 ? '#ef4444' : '#facc15';
    const eyeHi = rise > 0.5 ? '#fca5a5' : '#fef08a';
    items.push({
      z: head.z + 1.2,
      draw: () => {
        for (const ep of [earL, earR]) {
          b.rect(ep.x - 1, ep.y - 3, 3, 6, '#111827');
          if (!rig.isBack) b.px(ep.x, ep.y - 1, '#4b5563');
        }
        b.ellipse(head.x, head.y, rig.foreshortenX(7.5, 7.0), 6.2, '#1f2937');
        if (!rig.isBack) {
          b.ellipse(snout.x, snout.y, rig.foreshortenX(4.5, 3.6), 3.0, '#27272a');
          b.px(nose.x, nose.y, '#09090b');
          // 獠牙
          b.px(snout.x - 1, snout.y + 2, '#ffffff');
          b.px(snout.x + 1, snout.y + 2, '#ffffff');
          if (rig.isFaceFeatureVisible(16.2, -2.5, 14)) {
            b.rect(eyeL.x - 1, eyeL.y, 2, 2, eyeCol);
            b.px(eyeL.x, eyeL.y, eyeHi);
          }
          if (rig.isFaceFeatureVisible(16.2, 2.5, 14)) {
            b.rect(eyeR.x - 1, eyeR.y, 2, 2, eyeCol);
            b.px(eyeR.x, eyeR.y, eyeHi);
          }
        }
      },
    });

    flushDepthSorted(items);
  } else if (opts.addId === 'summon_worgen' || opts.addId === 'WORGEN_PATROL') {
    const isSpirit = opts.addId === 'summon_worgen';
    // 狼人之灵：半凝暗墨色灵躯 + 流动暗影皮毛与细碎灰雾边缘 + 锐利狼首与后抿尖耳 + 幽冷灰蓝鬼火眼窝 + 朦胧旧皮甲/肩带虚影 + 凝实利爪与地面暗影残影
    const furHi = isSpirit ? '#64748b' : '#64748b';
    const fur = isSpirit ? '#1e293b' : '#374151';
    const furDark = isSpirit ? '#0f172a' : '#1f2937';
    const armor = isSpirit ? '#475569' : '#5c2d0c';
    const eye = isSpirit ? '#93c5fd' : '#ef4444';
    const spiritPhase = isSpirit ? Math.round(Math.sin(opts.timeMs * 0.015) * 1.4) : 0;
    const wispFlicker = isSpirit ? Math.round(Math.cos(opts.timeMs * 0.024)) : 0;
    const lungeDash = isSpirit ? Math.round(Math.sin(opts.timeMs * 0.013) * 2.2) : 0;
    const patrolDir = cos >= 0 ? 1 : -1;
    const patrolCycle = (opts.timeMs * 0.0068) % (Math.PI * 2);
    const lWalkSin = Math.sin(patrolCycle);
    const rWalkSin = Math.sin(patrolCycle + Math.PI);
    const leftLegLift = Math.max(0, lWalkSin);
    const rightLegLift = Math.max(0, rWalkSin);
    const leftLegClimbY = isSpirit
      ? Math.round(leftLegLift * 5)
      : Math.round(leftLegLift * 3.5);
    const rightLegClimbY = isSpirit
      ? Math.round(rightLegLift * 5)
      : Math.round(rightLegLift * 3.5);
    const leftLegClimbX = isSpirit
      ? Math.round(leftLegLift * 2 * patrolDir)
      : Math.round(lWalkSin * 3.2 * patrolDir);
    const rightLegClimbX = isSpirit
      ? Math.round(rightLegLift * 2 * patrolDir)
      : Math.round(rWalkSin * 3.2 * patrolDir);

    if (Math.abs(cos) > 0.65) {
      // 纯侧身专绘：保留原正/背面不变，为纯侧面补齐立体前倾狼首、突出狼吻、后抿尖耳、错步利爪与侧身弯刀
      const sd = cos >= 0 ? 1 : -1;
      const rearLegX = midX - sd * 3 - Math.round(lWalkSin * 2.5 * sd);
      const frontLegX = midX + sd * 3 + Math.round(rWalkSin * 2.5 * sd);

      if (isSpirit) {
        const afterimageX = midX - sd * (10 + Math.abs(lungeDash));
        b.ellipse(afterimageX, 65 + bob, 9, 2.6, '#0f172a');
      }

      // 侧身前后错步狼腿与足爪
      b.rect(rearLegX - 2, 52 + bob - leftLegClimbY, 5, 13, furDark);
      b.hline(rearLegX - 2, rearLegX + 3, 64 + bob - leftLegClimbY, furHi);
      b.rect(frontLegX - 2, 52 + bob - rightLegClimbY, 5, 13, fur);
      b.hline(frontLegX - 2, frontLegX + 3, 64 + bob - rightLegClimbY, isSpirit ? '#cbd5e1' : '#e5e7eb');

      // 侧身收窄前倾狼躯 + 斜跨肩带
      b.ellipse(midX, 42 + bob, 7.2, 11.2, fur);
      b.ellipse(midX - sd * 2, 39 + bob, 4.5, 6.8, furHi);
      b.rect(midX - 6, 48 + bob, 12, 3, furDark);
      b.line(midX - sd * 4, 35 + bob, midX + sd * 5, 48 + bob, armor, 2);

      // 侧身锐利狼首 + 突出狼吻 + 后抿尖耳 + 单侧凶眼与獠牙
      const hx = midX + sd * 3;
      b.ellipse(hx, 24 + bob, 7.6, 7.6, fur);
      b.ellipse(hx + sd * 6, 26 + bob, 5.2, 3.2, furDark); // 突出侧狼吻
      b.px(hx + sd * 10, 25 + bob, '#09090b'); // 鼻尖
      b.px(hx + sd * 7, 29 + bob, isSpirit ? '#e0f2fe' : '#ffffff'); // 獠牙
      b.px(hx + sd * 5, 29 + bob, '#ffffff');
      // 后抿尖耳
      b.line(hx - sd * 2, 18 + bob, hx - sd * 9, 12 + bob + spiritPhase, furDark, 3);
      b.line(hx - sd * 2, 18 + bob, hx - sd * 8, 13 + bob + spiritPhase, isSpirit ? '#93c5fd' : furHi, 1);
      // 单侧凶眼
      b.rect(hx + sd * 2, 22 + bob + wispFlicker, 3, 2, eye);
      b.px(hx + sd * 3, 21 + bob + wispFlicker, isSpirit ? '#e0f2fe' : '#ffffff');

      // 近侧手臂：幽冷利爪 / 锯齿弯刀
      const handX = midX + sd * 9;
      const handY = 44 + bob + spiritPhase;
      b.line(midX, 38 + bob, handX, handY, furDark, 4);
      if (isSpirit) {
        b.line(handX, handY, handX + sd * 5, handY + 7, '#93c5fd', 1);
        b.line(handX + sd, handY, handX + sd * 6, handY + 5, '#e2e8f0', 1);
        b.line(handX - sd, handY + 2, handX + sd * 4, handY + 9, '#64748b', 1);
      } else {
        const patrolSwing = Math.round(Math.sin(opts.timeMs * 0.013) * 2);
        const tipX = handX + sd * 7;
        const tipY = 25 + bob + patrolSwing;
        b.line(handX, handY + 2, tipX, tipY, '#94a3b8', 3);
        b.line(handX + sd, handY, tipX + sd, tipY + 1, '#f8fafc', 1);
        b.px(tipX, tipY, '#ffffff');
        b.rect(handX - 2, handY + 1, 5, 2, '#b45309');
      }
    } else {
    if (isSpirit) {
      // 地面掠过淡淡暗影残影（脚步寂静，无涣散轻烟或红光）
      const afterimageX = midX - Math.round(cos * (8 + Math.abs(lungeDash) * 1.5));
      b.ellipse(afterimageX, 65 + bob, 9.5, 2.8, '#0f172a');
      b.ellipse(afterimageX - Math.round(cos * 4), 66 + bob, 6, 1.8, '#1e293b');
      // 皮毛边缘细碎灰雾
      const ashDrift = Math.round(Math.sin(opts.timeMs * 0.012) * 1.5);
      b.px(midX - 12 + ashDrift, 41 + bob, '#64748b');
      b.px(midX + 12 - ashDrift, 43 + bob, '#475569');
      b.px(midX - 10, 56 + bob + ashDrift, '#64748b');
      b.px(midX + 10, 58 + bob - ashDrift, '#475569');
    }

    // 狼人下肢与凝实利爪（狼人之灵：脚交替蹬踏爬起、膝踝屈伸与利爪抓地/扬起）
    const lLegX = midX - 8 + leftLegClimbX;
    const lLegY = 52 + bob - leftLegClimbY;
    const lLegH = Math.max(10, 14 - Math.round(leftLegLift * 2));
    const rLegX = midX + 2 + rightLegClimbX;
    const rLegY = 52 + bob - rightLegClimbY;
    const rLegH = Math.max(10, 14 - Math.round(rightLegLift * 2));

    b.rect(lLegX, lLegY, 6, lLegH, furDark);
    b.rect(rLegX, rLegY, 6, rLegH, furDark);
    b.rect(lLegX + 1, lLegY + 1, 2, Math.max(8, lLegH - 3), fur);
    b.rect(rLegX + 1, rLegY + 1, 2, Math.max(8, rLegH - 3), fur);
    b.px(lLegX + 4, lLegY + Math.min(lLegH - 2, 6), furHi);
    b.px(rLegX + 4, rLegY + Math.min(rLegH - 2, 8), furHi);
    if (isSpirit) {
      // 凝实幽冷足爪交替抬脚爬起 + 旧护胫朦胧虚影
      const lFootY = lLegY + lLegH - 1;
      const rFootY = rLegY + rLegH - 1;
      b.hline(lLegX - 1, lLegX + 6, lFootY, '#64748b');
      b.hline(rLegX - 1, rLegX + 6, rFootY, '#64748b');
      b.px(lLegX - 1, lFootY + (leftLegLift > 0.35 ? -1 : 1), '#cbd5e1');
      b.px(rLegX + 6, rFootY + (rightLegLift > 0.35 ? -1 : 1), '#cbd5e1');
      if (leftLegLift > 0.25) b.px(lLegX + 2, lFootY + 1, '#93c5fd');
      if (rightLegLift > 0.25) b.px(rLegX + 3, rFootY + 1, '#93c5fd');
      b.hline(lLegX, lLegX + 5, lLegY + 4, '#475569');
      b.hline(rLegX, rLegX + 5, rLegY + 4, '#475569');
    } else {
      const lFootY = lLegY + lLegH - 1;
      const rFootY = rLegY + rLegH - 1;
      b.hline(lLegX - 1, lLegX + 6, lFootY, furHi);
      b.hline(rLegX - 1, rLegX + 6, rFootY, furHi);
      b.px(lLegX + (leftLegLift > 0.3 ? 6 : -1), lFootY + (leftLegLift > 0.35 ? -1 : 0), '#e5e7eb');
      b.px(rLegX + (rightLegLift > 0.3 ? 6 : -1), rFootY + (rightLegLift > 0.35 ? -1 : 0), '#e5e7eb');
      b.hline(lLegX, lLegX + 5, lLegY + 5, armor);
      b.hline(rLegX, rLegX + 5, rLegY + 5, armor);
    }

    // 保留直立狼人体态的躯干 + 流动暗影凝成皮毛 + 朦胧旧皮甲与肩带虚影
    const bw = Math.round(22 * pose.shoulderScale);
    b.ellipse(midX, 42 + bob, bw / 2, 11.5, fur);
    b.ellipse(midX - 2, 39 + bob, bw * 0.34, 7, furHi);
    if (isSpirit) {
      const mistWave = Math.round(Math.sin(opts.timeMs * 0.014) * 1.5);
      b.px(midX - Math.round(bw * 0.45), 39 + bob + mistWave, '#475569');
      b.px(midX + Math.round(bw * 0.42), 43 + bob - mistWave, '#334155');
      b.px(midX - 3 + mistWave, 45 + bob, '#64748b');
      b.px(midX + 4 - mistWave, 38 + bob, '#94a3b8');
    }
    // 朦胧旧皮甲腰带与斜跨肩带虚影
    b.rect(midX - Math.round(bw * 0.42), 48 + bob, Math.round(bw * 0.84), 4, furDark);
    b.hline(midX - Math.round(bw * 0.4), midX + Math.round(bw * 0.4), 48 + bob, isSpirit ? '#64748b' : '#b45309');
    if (isSpirit) {
      b.rect(midX - Math.round(bw * 0.34), 40 + bob, Math.round(bw * 0.68), 7, '#334155');
      b.hline(midX - Math.round(bw * 0.3), midX + Math.round(bw * 0.3), 43 + bob, '#475569');
    }
    b.line(midX - 8, 35 + bob, midX + 7, 49 + bob, armor, 2);
    if (isSpirit) {
      b.line(midX - 7, 35 + bob, midX + 6, 48 + bob, '#94a3b8', 1);
    }
    // 流动暗影构成的肩部狼鬃与肩带虚影
    b.ellipse(midX - bw / 2, 37 + bob, 5, 4.5, furDark);
    b.ellipse(midX + bw / 2, 37 + bob, 5, 4.5, furDark);
    b.px(midX - bw / 2 - 3, 34 + bob, isSpirit ? '#94a3b8' : furHi);
    b.px(midX + bw / 2 + 3, 34 + bob, isSpirit ? '#94a3b8' : furHi);

    // 狼首（轮廓锐利 + 尖耳紧绷向后 + 幽冷灰蓝色眼窝鬼火 + 无红光）
    b.ellipse(midX, 24 + bob, 9.5, 8.5, fur);
    b.ellipse(midX - 2, 21 + bob, 6, 4.5, furHi);
    if (isSpirit) {
      // 尖耳紧绷向后
      b.line(midX - 6, 19 + bob, midX - 13, 13 + bob + spiritPhase, furDark, 3);
      b.line(midX + 6, 19 + bob, midX + 13, 13 + bob + spiritPhase, furDark, 3);
      b.line(midX - 6, 18 + bob, midX - 12, 14 + bob + spiritPhase, '#93c5fd', 1);
      b.line(midX + 6, 18 + bob, midX + 12, 14 + bob + spiritPhase, '#93c5fd', 1);
    } else {
      b.rect(midX - 9, 11 + bob, 4, 8, furDark);
      b.rect(midX + 5, 11 + bob, 4, 8, furDark);
      b.rect(midX - 8, 13 + bob, 2, 4, furHi);
      b.rect(midX + 6, 13 + bob, 2, 4, furHi);
    }
    if (pose.faceAlpha > 0.1) {
      b.ellipse(midX + Math.round(ex * 0.9), 28 + bob, 5.5, 3.5, furDark); // 锐利狼吻
      b.px(midX + Math.round(ex * 0.9), 26 + bob, '#09090b'); // 鼻尖
      b.hline(midX - 6 + ex, midX - 2 + ex, 20 + bob, isSpirit ? '#475569' : furDark);
      b.hline(midX + 2 + ex, midX + 6 + ex, 20 + bob, isSpirit ? '#475569' : furDark);
      // 眼窝跳动幽冷灰蓝色光
      b.rect(midX - 5 + ex, 22 + bob + wispFlicker, 3, 2, eye);
      b.rect(midX + 2 + ex, 22 + bob - wispFlicker, 3, 2, eye);
      b.px(midX - 4 + ex, 21 + bob + wispFlicker, isSpirit ? '#e0f2fe' : '#ffffff');
      b.px(midX + 3 + ex, 21 + bob - wispFlicker, isSpirit ? '#e0f2fe' : '#ffffff');
      // 獠牙泛幽冷微光
      b.px(midX - 2 + ex, 30 + bob, isSpirit ? '#e0f2fe' : '#ffffff');
      b.px(midX + 2 + ex, 30 + bob, isSpirit ? '#bae6fd' : '#ffffff');
    }

    // 右手锯齿弯刀 / 凝实突袭利爪
    const wx = Math.round(midX + cos * 6 - sin * 14);
    const ox = Math.round(midX + cos * 5 + sin * 14);
    if (isSpirit) {
      const sparkLift = Math.floor((opts.timeMs / 100) % 8);
      for (const cxHand of [wx, ox]) {
        b.line(cxHand - 2, 45 + bob + spiritPhase, cxHand - 5, 54 + bob + spiritPhase, '#93c5fd', 1);
        b.line(cxHand, 45 + bob + spiritPhase, cxHand, 55 + bob + spiritPhase, '#e2e8f0', 1);
        b.line(cxHand + 2, 45 + bob + spiritPhase, cxHand + 5, 54 + bob + spiritPhase, '#64748b', 1);
        b.px(cxHand + spiritPhase, 55 + bob, '#1e293b');
      }
      b.px(wx + 2, 42 - sparkLift + bob, '#93c5fd');
      b.px(ox - 2, 40 - ((sparkLift + 4) % 8) + bob, '#cbd5e1');
    } else {
      const patrolSwing = Math.round(Math.sin(opts.timeMs * 0.013) * 2);
      const tipX = wx + Math.round(cos * 7 - sin * 4);
      const tipY = 26 + bob + patrolSwing;
      b.line(wx, 48 + bob, tipX, tipY, '#94a3b8', 3);
      b.line(wx + 1, 46 + bob, tipX + 1, tipY + 1, '#f8fafc', 1);
      b.px(tipX, tipY, '#ffffff');
      b.px(wx + 2, 34 + bob + patrolSwing, '#cbd5e1');
      b.px(wx + 3, 39 + bob + patrolSwing, '#cbd5e1');
      b.rect(wx - 2, 48 + bob, 5, 2, '#b45309');
      b.px(wx, 48 + bob, '#fbbf24');
    }
    }
  } else if (opts.addId === 'bloodthirsty_ghoul') {
    // 嗜血食尸鬼：佝偻干瘪亡灵躯体、斑驳腐肉/泛黄肌腱/碎骨与暗红血渍、撕裂外翻颌骨/尖牙/滴落涎液、浑浊腥红眼窝与扭曲利爪
    const lunge = Math.round(Math.sin(opts.timeMs * 0.017) * 2.5);
    const shambling = Math.round(Math.cos(opts.timeMs * 0.022) * 1.5);
    const droolDrop = Math.floor((opts.timeMs / 160) % 4);
    const clawFlick = Math.round(Math.sin(opts.timeMs * 0.028));

    // 急促蹒跚扭曲双腿与干瘪枯瘦下肢（泛黄肌腱与暗红血渍）
    b.rect(midX - 7 + shambling, 52 + bob, 4, 13, '#3f4d2b');
    b.rect(midX + 3 - shambling, 52 + bob, 4, 13, '#2d371e');
    b.line(midX - 6 + shambling, 53 + bob, midX - 5 + shambling, 63 + bob, '#eab308', 1); // 泛黄肌腱
    b.line(midX + 4 - shambling, 53 + bob, midX + 5 - shambling, 63 + bob, '#ca8a04', 1);
    b.px(midX - 5 + shambling, 58 + bob, '#7f1d1d'); // 腿部血渍
    b.px(midX + 4 - shambling, 61 + bob, '#991b1b');
    b.rect(midX - 8 + shambling, 49 + bob, 16, 5, '#3b2314'); // 破烂腰布
    b.px(midX - 5 + shambling, 50 + bob, '#7f1d1d');
    b.px(midX + 5 + shambling, 51 + bob, '#450a0a');

    // 佝偻干瘪躯干：斑驳脱落腐肉、外露泛黄肌腱/肋骨碎骨与暗红血渍
    const hunchX = midX + Math.round(cos * 2) + shambling;
    b.ellipse(hunchX, 42 + bob, 10.5 * pose.shoulderScale, 9.5, '#4b5b34'); // 干瘪腐肉底色
    b.rect(hunchX - 7, 36 + bob, 4, 4, '#27272a'); // 腐肉斑驳脱落缺口
    b.rect(hunchX + 4, 43 + bob, 4, 4, '#27272a');
    b.px(hunchX - 2, 37 + bob, '#7f1d1d'); // 躯干暗红血渍
    b.px(hunchX + 3, 39 + bob, '#991b1b');
    if (!isBack) {
      for (const ry of [38, 41, 44]) {
        b.hline(hunchX - 5, hunchX + 5, ry + bob, '#fde68a'); // 泛黄碎骨/肋骨
        b.px(hunchX - 1, ry + bob, '#d97706'); // 肌腱/骨裂暗色
        b.px(hunchX + 2, ry + 1 + bob, '#7f1d1d'); // 血渍点染
      }
    }

    // 佝偻前探头颅：浑浊腥红眼窝、撕裂外翻颌骨、突出尖牙与滴落涎液
    const hx = midX + Math.round(cos * 4) + shambling;
    const hy = 28 + bob + Math.round(lunge * 0.5);
    b.ellipse(hx, hy, 8.5, 7.8, '#5c6b3c');
    b.ellipse(hx - 2, hy - 3, 5, 3.8, '#7c8b52');
    b.px(hx + 4, hy - 4, '#27272a'); // 头颅腐肉脱落
    b.px(hx - 5, hy - 1, '#7f1d1d'); // 血渍
    if (pose.faceAlpha > 0.1) {
      // 浑浊眼窝泛着腥红微光
      b.rect(hx - 6 + ex, hy - 4, 4, 2, '#27272a');
      b.rect(hx + 2 + ex, hy - 4, 4, 2, '#27272a');
      b.rect(hx - 5 + ex, hy - 2, 3, 2, '#991b1b');
      b.rect(hx + 2 + ex, hy - 2, 3, 2, '#991b1b');
      b.px(hx - 4 + ex, hy - 2, '#fca5a5'); // 腥红微光与浑浊高光
      b.px(hx + 3 + ex, hy - 2, '#f87171');
      // 撕裂外翻颌骨、突出尖牙与不断滴落的涎液
      b.rect(hx - 5 + ex, hy + 2, 10, 4, '#450a0a');
      b.hline(hx - 5 + ex, hx + 4 + ex, hy + 5, '#e2e8f0'); // 外翻颌骨/齿龈边
      b.rect(hx - 4 + ex, hy + 2, 2, 3, '#f8fafc'); // 突出尖牙
      b.rect(hx + 2 + ex, hy + 2, 2, 3, '#f8fafc');
      b.px(hx, hy + 4, '#ffffff');
      // 涎液丝线与滴落水珠
      b.line(hx - 2 + ex, hy + 5, hx - 2 + ex, hy + 6 + droolDrop, '#cbd5e1', 1);
      b.px(hx - 2 + ex, hy + 7 + droolDrop, '#f8fafc');
      b.px(hx + 3 + ex, hy + 6 + ((droolDrop + 2) % 4), '#e2e8f0');
    }

    // 扭曲双臂与指尖化为撕裂血肉的利爪（扑向撕咬动态）
    const wx = Math.round(midX + cos * 6 - sin * 14) + shambling;
    const ox = Math.round(midX + cos * 5 + sin * 14) - shambling;
    for (const [idx, hxHand] of [wx, ox].entries()) {
      const armY = 40 + bob + (idx === 0 ? lunge : -lunge);
      b.line(hunchX + (idx === 0 ? -7 : 7), 41 + bob, hxHand, armY + 7, '#4b5b34', 3); // 扭曲手臂
      b.px(hxHand, armY + 2, '#7f1d1d'); // 手臂血渍与泛黄肌腱
      b.px(hxHand - 1, armY + 5, '#eab308');
      // 撕裂血肉利爪
      b.rect(hxHand - 3, armY + 8, 6, 4, '#991b1b');
      b.line(hxHand - 3, armY + 12, hxHand - 4 + clawFlick, armY + 16, '#f8fafc', 1);
      b.line(hxHand, armY + 12, hxHand - clawFlick, armY + 17, '#fca5a5', 1);
      b.line(hxHand + 3, armY + 12, hxHand + 4 + clawFlick, armY + 16, '#ef4444', 1);
      b.px(hxHand - 2, armY + 16, '#dc2626');
    }
  } else {
    // 哀嚎卫兵 / 痛苦军官（精雕亡灵骑士：铁盔、肩甲、战袍、剑盾/长戟）
    const isOfficer = opts.addId === 'tormented_officer';
    const armorHi = isOfficer ? '#6b7280' : '#64748b'; // 褪色吉尔尼斯制式板甲高光
    const armor = isOfficer ? '#374151' : '#475569'; // 褪色暗灰板甲主色
    const armorDark = isOfficer ? '#1f2937' : '#1e293b'; // 甲缝暗影板甲底色
    const trim = isOfficer ? '#9ca3af' : '#a3e635'; // 锈蚀/褪色镶边
    const curseMist = Math.round(Math.sin(opts.timeMs * 0.013) * 1.5);

    // 军官残破褪色披风（带缺口与暗影雾气缕缕渗出）
    if (isOfficer) {
      for (let y = 35; y <= 60; y++) {
        const half = Math.round(7.5 + ((y - 35) / 25) * 4.5);
        const fray = y > 52 && y % 2 === 0 ? 1 : 0;
        b.hline(midX - half + fray, midX + half - fray, y + bob, '#374151');
        b.px(midX - half + 1, y + bob, '#111827');
        b.px(midX + half - 1, y + bob, '#111827');
        if (y % 4 === 0) {
          b.px(midX - half - 1, y + bob + curseMist, '#4b5563');
          b.px(midX + half + 1, y + bob - curseMist, '#6b21a8');
        }
      }
    }

    // 护胫战靴（哀嚎卫兵与痛苦军官均交替迈步走动、抬脚与前后摆动）
    const march = Math.round(Math.sin(opts.timeMs * 0.011));
    const walkPhase = (opts.timeMs * (isOfficer ? 0.0092 : 0.008)) % (Math.PI * 2);
    const lStepLift = Math.max(0, Math.sin(walkPhase));
    const rStepLift = Math.max(0, Math.sin(walkPhase + Math.PI));
    const lStepStride = Math.round(Math.cos(walkPhase) * (isOfficer ? 2.6 : 2.2));
    const rStepStride = Math.round(Math.cos(walkPhase + Math.PI) * (isOfficer ? 2.6 : 2.2));
    const lBootX = midX - 7 + lStepStride;
    const lBootY = 52 + bob - Math.round(lStepLift * (isOfficer ? 4.5 : 4));
    const lBootH = Math.max(10, 13 - Math.round(lStepLift * 1.5));
    const rBootX = midX + 2 + rStepStride;
    const rBootY = 52 + bob - Math.round(rStepLift * (isOfficer ? 4.5 : 4));
    const rBootH = Math.max(10, 13 - Math.round(rStepLift * 1.5));

    b.rect(lBootX, lBootY, 5, lBootH, '#111827');
    b.rect(rBootX, rBootY, 5, rBootH, '#111827');
    b.hline(lBootX, lBootX + 4, lBootY + 1, trim);
    b.hline(rBootX, rBootX + 4, rBootY + 1, trim);
    b.px(lBootX + 1, lBootY + lBootH - 1, '#6b7280');
    b.px(rBootX + 1, rBootY + rBootH - 1, '#6b7280');
    if (lStepLift > 0.25) {
      b.px(lBootX + (lStepStride >= 0 ? 5 : -1), lBootY + lBootH - 2, isOfficer ? '#9333ea' : trim);
    }
    if (rStepLift > 0.25) {
      b.px(rBootX + (rStepStride >= 0 ? 5 : -1), rBootY + rBootH - 2, isOfficer ? '#9333ea' : trim);
    }
    if (isOfficer) {
      b.px(lBootX - 1, lBootY + 4, '#6b21a8');
      b.px(rBootX + 5, rBootY + 6, '#374151');
    }

    // 残破吉尔尼斯制式胸甲、甲缝暗影与随从战袍
    const bw = Math.round(18 * pose.shoulderScale);
    b.rect(midX - bw / 2, 34 + bob, bw, 17, armor);
    b.rect(midX - bw / 2, 34 + bob, 4, 17, armorHi);
    b.rect(midX + bw / 2 - 4, 34 + bob, 4, 17, armorDark);
    if (isOfficer) {
      // 甲缝渗出灰黑暗影与微弱不洁紫气
      b.hline(midX - bw / 2 + 2, midX + bw / 2 - 3, 40 + bob, '#111827');
      b.px(midX - 3, 40 + bob, '#7e22ce');
      b.px(midX + 4, 44 + bob, '#4b5563');
    }
    b.hline(midX - bw / 2, midX + bw / 2 - 1, 47 + bob, trim);
    if (!isBack) {
      b.rect(midX - 3 + Math.round(cos * 3), 48 + bob, 6, 10, isOfficer ? '#374151' : armorDark);
      b.rect(midX - 1 + Math.round(cos * 3), 49 + bob, 2, 7, isOfficer ? '#7e22ce' : trim);
    }
    // 褪色制式护肩（带裂纹与暗影缕气）
    b.ellipse(midX - bw / 2 - 2, 36 + bob, 5, 4, armorDark);
    b.ellipse(midX - bw / 2 - 2, 35 + bob, 3.5, 2.5, armorHi);
    b.ellipse(midX + bw / 2 + 2, 36 + bob, 5, 4, armorDark);
    b.ellipse(midX + bw / 2 + 2, 35 + bob, 3.5, 2.5, armorHi);
    if (isOfficer) {
      b.px(midX - bw / 2 - 4, 32 + bob + curseMist, '#6b21a8');
      b.px(midX + bw / 2 + 4, 32 + bob - curseMist, '#4b5563');
    }

    // 头盔 / 腐烂苍白折磨面容与幽暗鬼火眼窝
    if (isOfficer) {
      // 残损褪色军官头盔 + 腐烂苍白扭曲折磨面容
      b.ellipse(midX, 21 + bob, 8.5, 5.2, armor);
      b.ellipse(midX - 2, 19 + bob, 5, 2.8, armorHi);
      b.hline(midX - 9, midX + 9, 23 + bob, '#111827');
      b.ellipse(midX, 27 + bob, 7.6, 6.2, '#cbd5e1'); // 腐烂苍白面容
      b.ellipse(midX - 1, 26 + bob, 5, 4, '#e2e8f0');
      b.px(midX - 5, 28 + bob, '#64748b'); // 腐烂凹陷斑
      b.px(midX + 4, 29 + bob, '#475569');
      if (pose.faceAlpha > 0.1) {
        // 凹陷眼窝 + 浮动幽暗鬼火 + 被折磨扭曲的痛苦张口神情
        b.rect(midX - 5 + ex, 24 + bob, 4, 3, '#09090b');
        b.rect(midX + 1 + ex, 24 + bob, 4, 3, '#09090b');
        b.px(midX - 3 + ex, 25 + bob - (curseMist > 0 ? 1 : 0), '#a855f7');
        b.px(midX + 3 + ex, 25 + bob + (curseMist > 0 ? 1 : 0), '#7e22ce');
        b.px(midX - 4 + ex, 25 + bob, '#e9d5ff');
        b.px(midX + 2 + ex, 25 + bob, '#c084fc');
        // 扭曲折磨表情：斜挑痛眉与扭曲张开的暗口/齿痕
        b.px(midX - 5 + ex, 23 + bob, '#475569');
        b.px(midX + 4 + ex, 23 + bob, '#475569');
        b.rect(midX - 3 + ex, 30 + bob, 6, 2, '#1e1b4b');
        b.px(midX - 2 + ex, 30 + bob, '#f8fafc');
        b.px(midX + 2 + ex, 31 + bob, '#cbd5e1');
      }
    } else {
      b.ellipse(midX, 24 + bob, 8.8, 8.2, armor);
      b.ellipse(midX - 2, 21 + bob, 5, 4, armorHi);
      b.hline(midX - 9, midX + 9, 20 + bob, trim);
      if (pose.faceAlpha > 0.1) {
        b.rect(midX - 6 + ex, 23 + bob, 12, 3, '#09090b');
        b.rect(midX - 4 + ex, 24 + bob, 2, 2, trim);
        b.rect(midX + 2 + ex, 24 + bob, 2, 2, trim);
        b.px(midX - 3 + ex, 24 + bob, '#ecfccb');
        b.px(midX + 3 + ex, 24 + bob, '#ecfccb');
      }
    }

    // 右手缺口短剑 + 左手锈蚀圆盾
    const wx = Math.round(midX + cos * 5 - sin * 14);
    const ox = Math.round(midX + cos * 4 + sin * 14);
    if (isOfficer) {
      // 右手握缺口短剑（带锈斑、刃口缺口与暗影微光）
      const slashShift = Math.round(Math.sin(opts.timeMs * 0.012));
      b.line(wx, 52 + bob, wx, 29 + bob + slashShift, '#9ca3af', 2);
      b.px(wx + 1, 36 + bob + slashShift, '#111827'); // 明显剑刃缺口
      b.px(wx, 42 + bob + slashShift, '#9a3412'); // 锈蚀斑
      b.px(wx, 30 + bob + slashShift, '#e9d5ff'); // 诅咒暗影剑尖
      b.hline(wx - 3, wx + 3, 50 + bob + slashShift, '#78350f');
      // 左手持锈蚀圆盾（圆盾轮廓 + 锈迹与中心暗影纹）
      b.ellipse(ox, 43 + bob, 6.2, 7.2, '#78350f');
      b.ellipse(ox - 1, 42 + bob, 4.4, 5.2, '#9a3412');
      b.px(ox + 2, 45 + bob, '#451a03');
      b.px(ox - 1, 43 + bob, '#a855f7');
    } else {
      // 锈蚀缺口铁剑 + 铆钉木铁盾
      b.line(wx, 50 + bob, wx, 24 + bob + march, '#94a3b8', 2);
      b.px(wx + 1, 34 + bob + march, '#1e293b'); // 剑刃缺口
      b.px(wx, 25 + bob + march, '#f8fafc');
      b.hline(wx - 4, wx + 4, 49 + bob + march, trim);
      b.rect(ox - 5, 36 + bob, 10, 14, '#3f3f46');
      b.hline(ox - 5, ox + 4, 36 + bob, trim);
      b.hline(ox - 5, ox + 4, 49 + bob, trim);
      b.rect(ox - 2, 41 + bob, 4, 4, '#64748b');
      b.px(ox - 1, 42 + bob, '#cbd5e1');
    }
  }

  const outlined = applyPixelOutline(b.canvas, '#0b0e14');
  octx.save();
  if (opts.addId === 'summon_worgen') octx.globalAlpha = 0.84;
  octx.drawImage(outlined, 0, 0);
  octx.restore();

      return out;
    },
  });
}

/** 渲染影牙城堡 3 种特色地形与建筑像素元素 */
export function renderSfkPropPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  propId: SfkPropId,
  timeMs: number,
  scale = 2.2,
  anchor?: 'center' | 'bottom-center'
) {
  const W = 80;
  const H = 64;
  const resolvedAnchor = anchor ?? (propId === 'sfk_desecration' ? 'center' : 'bottom-center');
  const offsetY =
    resolvedAnchor === 'bottom-center'
      ? Math.round((H - (propId === 'sfk_torch_pillar' ? 56 : 54)) * scale)
      : propId === 'sfk_desecration'
        ? Math.round((H / 2 - 40) * scale)
        : 0;
  const animBucket = computeAnimBucket(timeMs, 100, 12);
  const bucketTimeMs = animBucket * 100;

  displayBucketedSprite({
    ctx,
    cx,
    cy,
    width: W,
    height: H,
    scale,
    anchor: resolvedAnchor,
    offsetY,
    namespace: 'sfk_prop',
    modelId: propId,
    modelVersion: 'sfk-prop-v1',
    variantKey: 'prop',
    yawBucket: 0,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const b = makePixBuf(W, H);
      const midX = 40;
      const midY = 36;
      const t = (bTimeMs % 1400) / 1400;

  if (propId === 'sfk_desecration') {
    const wave1 = Math.round(Math.sin(t * Math.PI * 2) * 2.2);
    const wave2 = Math.round(Math.cos(t * Math.PI * 2 + 1.1) * 1.8);
    const ripplePhase = (t * 2) % 1;

    // 底层深墨毒池与起伏绿色池水波纹
    b.ellipse(midX, midY + 4, 32, 14, '#052e16');
    b.ellipse(midX + wave1 * 0.5, midY + 4, 30, 12.5, '#14532d');
    b.ellipse(midX - wave2 * 0.4, midY + 3 + wave2 * 0.3, 25, 10, '#15803d');
    b.ellipse(midX - 5 + wave1, midY + 1 + wave2 * 0.4, 13, 4.8, '#22c55e');
    b.ellipse(midX + 8 - wave1 * 0.8, midY + 6 - wave2 * 0.3, 10, 3.8, '#4ade80');

    // 池水流动光带与扩散波纹圈
    b.hline(midX - 18 + wave1, midX - 2 + wave1, midY + 2, '#86efac');
    b.hline(midX + 2 - wave2, midX + 16 - wave2, midY + 7, '#4ade80');
    const ripRx = Math.max(4, Math.round(6 + ripplePhase * 15));
    const ripRy = Math.max(2, Math.round(2.5 + ripplePhase * 6));
    const ripSteps = 28;
    for (let s = 0; s < ripSteps; s++) {
      if (s % 3 === Math.floor(ripplePhase * 16) % 3) continue;
      const ang = (s / ripSteps) * Math.PI * 2;
      b.px(
        Math.round(midX - 2 + Math.cos(ang) * ripRx),
        Math.round(midY + 4 + Math.sin(ang) * ripRy),
        '#86efac'
      );
    }

    // 池底暗纹与腐化苔斑颗粒（随池水微动）
    b.px(midX - 18 + wave1, midY + 5, '#052e16');
    b.px(midX - 11 - wave2, midY + 8, '#86efac');
    b.px(midX + 4 + wave2, midY - 2, '#bbf7d0');
    b.px(midX + 16 - wave1, midY + 3, '#052e16');
    b.rect(midX - 4 + wave1, midY + 4, 2, 2, '#ecfccb');

    // 立体感冒泡毒泡：暗底球体 + 绿中层 + 右下弧反光 + 左上高光 + 破泡飞溅
    const bubbleSpecs = [
      { ox: -15, baseY: 5, maxR: 3.4, phase: 0.0 },
      { ox: -5, baseY: 7, maxR: 4.0, phase: 0.28 },
      { ox: 6, baseY: 4, maxR: 3.6, phase: 0.54 },
      { ox: 15, baseY: 6, maxR: 3.0, phase: 0.78 },
    ];
    for (const sp of bubbleSpecs) {
      const bt = (t + sp.phase) % 1;
      const bx = midX + sp.ox + Math.round(Math.sin((bt + sp.phase) * Math.PI * 2) * 1.2);
      if (bt < 0.82) {
        const grow = Math.sin((bt / 0.82) * Math.PI * 0.78);
        const r = Math.max(1.4, sp.maxR * (0.45 + grow * 0.65));
        const by = midY + sp.baseY - Math.round(grow * 8.5);
        // 池面落影与气泡立体球体层次
        b.ellipse(bx, midY + sp.baseY + 1, Math.max(1.5, r * 0.9), 1.1, '#052e16');
        b.ellipse(bx, by, r, r * 0.92, '#15803d');
        b.ellipse(bx - r * 0.22, by - r * 0.22, Math.max(1.0, r * 0.74), Math.max(1.0, r * 0.68), '#4ade80');
        b.ellipse(bx - r * 0.35, by - r * 0.35, Math.max(0.8, r * 0.42), Math.max(0.8, r * 0.38), '#bbf7d0');
        // 左上角锐利高光点 + 右下透光边缘
        b.px(Math.round(bx - r * 0.45), Math.round(by - r * 0.45), '#ffffff');
        b.px(Math.round(bx + r * 0.35), Math.round(by + r * 0.35), '#86efac');
      } else {
        // 气泡破裂溅射小液珠
        const popT = (bt - 0.82) / 0.18;
        const popY = midY + sp.baseY - 7 - Math.round(popT * 4);
        const spread = Math.round(1 + popT * 3);
        b.px(bx - spread, popY, '#bbf7d0');
        b.px(bx + spread, popY - 1, '#86efac');
        b.px(bx, popY - 2, '#ffffff');
      }
    }

    // 危险红边点缀
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      b.px(midX + Math.cos(a) * 33, midY + 4 + Math.sin(a) * 14.5, i % 3 === 0 ? '#fca5a5' : '#ef4444');
    }
  } else if (propId === 'sfk_ice_shards') {
    // 寒冰碎片冰刺区：底部冻硬冻土与冰面裂纹/冷调漫反射、尖锐巨型冰刺错落丛生、冰棱通透、内部冰封细碎冰晶、表层寒霜、冷色硬反光、漂浮细碎冰雾与零星落雪
    const driftPhase = Math.sin(t * Math.PI * 2);
    const mistShift = Math.round(driftPhase * 3);

    // 幽暗环境光与底部冻硬冻土基底
    b.ellipse(midX, midY + 13, 30, 11, '#121821');
    b.ellipse(midX, midY + 13, 25, 8.5, '#1e2733');
    b.ellipse(midX, midY + 13, 19, 6, '#283444');
    // 冻土表层寒霜与冰面裂纹、冷调漫反射
    b.ellipse(midX, midY + 12, 15, 4.5, 'rgba(125, 211, 252, 0.24)');
    b.line(midX - 18, midY + 12, midX - 7, midY + 14, '#090e16', 1);
    b.line(midX - 7, midY + 14, midX + 3, midY + 12, '#090e16', 1);
    b.line(midX + 3, midY + 12, midX + 16, midY + 15, '#090e16', 1);
    b.line(midX - 2, midY + 11, midX - 10, midY + 16, '#7dd3fc', 1);
    b.line(midX + 4, midY + 13, midX + 12, midY + 11, '#bae6fd', 1);
    // 冻硬土块与碎冰渣
    b.rect(midX - 22, midY + 13, 3, 2, '#3b2e25');
    b.rect(midX + 19, midY + 14, 3, 2, '#2c221b');
    b.px(midX - 15, midY + 16, '#bae6fd');
    b.px(midX + 14, midY + 16, '#e0f2fe');

    // 尖锐巨型冰刺与棱角锋利冰棱（支持倾斜角与锋利棱线、内部冰封细碎冰晶、表层寒霜、冷色硬反光）
    const drawIceSpike = (
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      lean: number,
      frostRatio: number
    ) => {
      for (let y = 0; y < sh; y++) {
        const ratio = y / sh;
        const w = Math.max(1, Math.round(sw * (1 - ratio * 0.92)));
        const cx = Math.round(sx + ratio * lean);
        const leftX = cx - w;
        const rightX = cx + w;
        const rowY = sy - y;

        // 通透冰棱主体与深寒棱暗面
        b.hline(leftX, rightX, rowY, '#0369a1');
        if (w >= 2) {
          b.hline(leftX + 1, cx, rowY, '#0284c7');
          b.hline(leftX + 1, Math.max(leftX + 1, cx - 1), rowY, '#38bdf8');
        }
        // 锋利棱角切线与冷色硬反光高光边
        b.px(leftX, rowY, '#e0f2fe');
        if (w >= 2) b.px(leftX + 1, rowY, '#bae6fd');
        b.px(rightX, rowY, '#082f49');

        // 表层寒霜（上部与边缘霜化颗粒）
        if (ratio > 1 - frostRatio || y % 5 === 0) {
          b.px(leftX, rowY, '#f0f9ff');
          if (w >= 3 && (y + Math.abs(sx)) % 3 === 0) {
            b.px(rightX - 1, rowY, '#bae6fd');
          }
        }

        // 冰面细裂纹
        if (w >= 3 && (y === Math.round(sh * 0.28) || y === Math.round(sh * 0.56))) {
          b.px(cx - 1, rowY, '#0c4a6e');
          b.px(cx + 1, rowY + 1, '#7dd3fc');
        }

        // 内部冰封细碎冰晶（晶核折射亮斑）
        if (w >= 2 && (y === Math.round(sh * 0.2) || y === Math.round(sh * 0.45) || y === Math.round(sh * 0.72))) {
          b.px(cx, rowY, '#ffffff');
          if (w >= 4) b.px(cx + (y % 2 === 0 ? -2 : 2), rowY, '#e0f2fe');
        }
      }
      // 尖锐冰刺顶端硬反光锋芒
      const tipX = Math.round(sx + lean);
      const tipY = sy - sh;
      b.px(tipX, tipY, '#ffffff');
      b.px(tipX - 1, tipY + 1, '#e0f2fe');
    };

    // 错落丛生的巨型冰刺群（后排高刺 + 中央主巨刺 + 左右侧翼斜刺与碎冰棱）
    drawIceSpike(midX - 16, midY + 12, 5, 23, -3, 0.45);
    drawIceSpike(midX + 15, midY + 12, 5, 21, 3, 0.4);
    drawIceSpike(midX - 7, midY + 13, 7, 30, -2, 0.55);
    drawIceSpike(midX + 8, midY + 13, 6, 26, 2, 0.5);
    drawIceSpike(midX, midY + 14, 9, 36, 0, 0.6);

    // 漂浮细碎冰雾（冷调漫反射雾团）
    b.ellipse(midX - 12 + mistShift, midY - 6, 7, 2.5, 'rgba(186, 230, 253, 0.22)');
    b.ellipse(midX + 11 - mistShift, midY - 4, 8, 2.5, 'rgba(125, 211, 252, 0.20)');
    b.ellipse(midX + Math.round(mistShift * 0.5), midY - 14, 9, 3, 'rgba(224, 242, 254, 0.16)');
    b.rect(midX - 15 + mistShift, midY - 9 + mistShift, 2, 2, '#e0f2fe');
    b.rect(midX + 14 - mistShift, midY - 7 - mistShift, 2, 2, '#bae6fd');

    // 零星落雪（随时间缓慢飘落）
    const snowStep = (timeMs * 0.018) % 28;
    const snowPoints = [
      { x: midX - 20, baseY: midY - 22, phase: 0, bright: '#ffffff' },
      { x: midX - 9, baseY: midY - 26, phase: 7, bright: '#e0f2fe' },
      { x: midX + 3, baseY: midY - 24, phase: 14, bright: '#ffffff' },
      { x: midX + 13, baseY: midY - 27, phase: 21, bright: '#bae6fd' },
      { x: midX + 21, baseY: midY - 20, phase: 11, bright: '#f0f9ff' },
    ];
    for (const flake of snowPoints) {
      const fy = flake.baseY + ((snowStep + flake.phase) % 36);
      const fx = flake.x + Math.round(Math.sin((bTimeMs * 0.003 + flake.phase)) * 2);
      if (fy <= midY + 15) {
        b.px(fx, fy, flake.bright);
      }
    }
  } else {
    // 粗重方正的青石巨柱：撑起暗堡拱顶，冷青石底、烟熏炭黑积垢、水痕/裂纹/刀剑划痕/蛛网、斜插粗火把与扭曲火影、碎石泥地磕损柱基
    const sway = Math.round(Math.sin(bTimeMs * 0.015) * 1.5);
    const crackle = Math.floor(bTimeMs / 95) % 3;
    const stretch = Math.round(Math.cos(bTimeMs * 0.011) * 2.5);

    // 远端浓黑暗堡阴影基底
    b.ellipse(midX, 56, 20, 6.5, 'rgba(3,5,10,0.62)');

    // 暗堡拱顶衔接头（顶部撑起拱顶的方正石座）
    b.rect(midX - 16, 4, 32, 7, '#1e293b');
    b.hline(midX - 16, midX + 15, 4, '#475569');
    b.hline(midX - 16, midX + 15, 10, '#090d16');
    b.rect(midX - 14, 11, 28, 4, '#334155');

    // 粗重方正青石柱身（冷青石底色 #334155 / #475569 / #1e293b）
    b.rect(midX - 12, 15, 24, 38, '#334155');
    b.rect(midX - 12, 15, 5, 38, '#475569'); // 左侧冷青受光面
    b.rect(midX + 6, 15, 6, 38, '#1e293b'); // 右侧暗面

    // 靠近火焰的中上部被熏成深褐炭黑色 + 长年烟熏积垢
    b.rect(midX - 8, 17, 17, 17, '#291d15');
    b.rect(midX - 6, 19, 13, 12, '#1c140e');
    b.px(midX - 11, 18, '#27201a');
    b.px(midX + 10, 20, '#18130e');
    b.px(midX - 10, 32, '#27201a');
    b.px(midX + 9, 34, '#18130e');

    // 火光在粗糙石面上投下不断扭曲拉长的阴影（向右下/下侧拉长晃动）
    const shX = midX + 3 + stretch;
    b.line(shX, 26, shX + 5, 38 + Math.abs(stretch), 'rgba(9, 13, 22, 0.52)', 2);
    b.line(shX + 2, 34, shX + 6 - stretch, 47, 'rgba(9, 13, 22, 0.42)', 2);

    // 石面风化斑驳、水痕、裂纹与陈旧刀剑划痕
    // 水痕（竖向垂流渍线）
    b.line(midX - 9, 16, midX - 9, 31, '#1e293b', 1);
    b.line(midX + 8, 22, midX + 8, 46, '#0f172a', 1);
    b.px(midX - 9, 32, '#475569');
    // 裂纹（折线）
    b.line(midX - 5, 16, midX - 2, 23, '#090d16', 1);
    b.line(midX - 2, 23, midX - 6, 29, '#090d16', 1);
    b.line(midX + 4, 35, midX + 1, 44, '#090d16', 1);
    // 陈旧刀剑划痕（斜向金属刻痕）
    b.line(midX - 10, 37, midX - 4, 41, '#94a3b8', 1);
    b.line(midX - 9, 43, midX - 3, 47, '#64748b', 1);
    b.line(midX + 2, 38, midX + 7, 42, '#64748b', 1);

    // 缝隙积着灰黑尘土与蛛网
    for (const sy of [23, 33, 43]) {
      b.hline(midX - 12, midX + 11, sy, '#090d16');
      b.px(midX - 7, sy + 1, '#3f3f46');
      b.px(midX + 5, sy + 1, '#27272a');
    }
    // 角隅蛛网丝
    b.line(midX - 12, 15, midX - 6, 21, 'rgba(226, 232, 240, 0.45)', 1);
    b.line(midX - 12, 18, midX - 8, 22, 'rgba(203, 213, 225, 0.35)', 1);
    b.line(midX + 11, 43, midX + 6, 48, 'rgba(203, 213, 225, 0.38)', 1);

    // 柱身中上部焊着锈蚀铁制火炬支架 + 直插粗火把（把柄缩短约三成）
    b.rect(midX - 2, 29, 6, 3, '#7c2d12'); // 焊点与锈蚀托座
    b.rect(midX + 1, 31, 3, 4, '#9a3412'); // 锈蚀铁臂
    b.px(midX + 3, 32, '#d97706');
    // 直插粗火把（垂直向上插在支架中，柄长缩短三成：34 -> 23）
    b.line(midX + 2, 34, midX + 2, 23, '#78350f', 4);
    b.line(midX + 1, 34, midX + 1, 23, '#92400e', 2);
    b.hline(midX, midX + 4, 23, '#451a03'); // 粗火把燃口铁箍

    // 橙黄火苗不停晃动、噼啪跳动（仅照亮石柱一小片区域）
    const fx = midX + 2 + sway;
    const fy = 19 - crackle;
    b.ellipse(fx, fy, 4.5, 6.2, '#ea580c');
    b.ellipse(fx + Math.round(sway * 0.5), fy + 1, 3.2, 4.4, '#facc15');
    b.px(fx, fy + 1, '#ffffff');
    // 噼啪跳动火星
    b.px(fx - 4 - crackle, fy - 3, '#fb923c');
    b.px(fx + 4 + crackle, fy - 2, '#fde047');
    b.px(fx + sway, fy - 6, '#fef08a');
    // 石柱局部暖光晕染小片区域
    b.px(midX - 2, 23, '#c2410c');
    b.px(midX - 1, 25, '#9a3412');
    b.px(midX - 3, 27, '#7c2d12');

    // 柱基埋在碎石泥地，边角磕损崩缺，古老厚重
    b.rect(midX - 14, 50, 28, 6, '#1e293b');
    b.rect(midX - 14, 50, 5, 6, '#475569');
    b.rect(midX + 9, 50, 5, 6, '#0f172a');
    // 边角磕损崩缺
    b.rect(midX - 14, 50, 3, 2, '#090d16');
    b.rect(midX + 11, 51, 3, 2, '#090d16');
    b.px(midX - 12, 55, '#090d16');
    b.px(midX + 12, 55, '#090d16');
    // 碎石泥地环绕柱基
    b.ellipse(midX, 56, 18, 4.2, '#292018');
    b.rect(midX - 17, 54, 4, 3, '#475569');
    b.rect(midX - 11, 56, 3, 2, '#334155');
    b.rect(midX + 12, 54, 4, 3, '#334155');
    b.rect(midX + 7, 56, 3, 2, '#1e293b');
    b.px(midX - 6, 57, '#451a03');
    b.px(midX + 5, 57, '#292018');
  }

      return applyPixelOutline(b.canvas, '#0b0e14');
    },
  });
}
