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
  type PixelLayerFlags,
} from './pixelCore';
import {
  createCreatureRig3D,
  drawSpineCapsule,
  flushDepthSorted,
  type DepthDrawItem,
} from './creatureRig3D';

export type CommonPropId =
  | 'tombstone_ally'
  | 'tombstone_mob'
  | 'lightwell'
  | 'totem_spirit_link'
  | 'totem_mana_tide'
  | 'totem_healing_tide'
  | 'totem_windfury'
  | 'maze_exit_portal'
  | 'maze_void_torch'
  | 'maze_entrance_marker'
  | 'maze_wall_candle_amber'
  | 'maze_wall_candle_miner'
  | 'maze_wall_candle_crimson'
  | 'maze_wall_candle_ember'
  | 'maze_wall_candle_venom'
  | 'maze_wall_candle_twilight'
  | 'maze_mine_barrel';

export type CommonPetId =
  | 'pet_water_elemental'
  | 'pet_ghoul'
  | 'pet_spirit_wolf'
  | 'pet_felguard'
  | 'pet_gargoyle';

export interface CommonPropMeta {
  id: CommonPropId;
  name: string;
  category: string;
  accent: string;
  signature: string;
}

export const COMMON_PROPS_META: CommonPropMeta[] = [
  {
    id: 'tombstone_ally',
    name: '英雄阵亡墓碑',
    category: '通用战斗 · 阵亡标记',
    accent: '#93c5fd',
    signature: '冷灰花岗岩圆顶石碑 · 金边十字圣印浮雕 · 碑前插立迷你铁剑与飘升幽蓝魂火',
  },
  {
    id: 'tombstone_mob',
    name: '魔物残骸墓冢',
    category: '通用迷宫 · 击杀标记',
    accent: '#86efac',
    signature: '风化裂纹灰岩残碑 · 骷髅浮雕与断刃插土 · 青苔碎石堆与微弱亡灵鬼火',
  },
  {
    id: 'lightwell',
    name: '圣光之泉（圣光井）',
    category: '牧师 · 治疗机制物',
    accent: '#fef08a',
    signature: '白金圣石圆形泉台 · 翡翠与金辉交织的圣光泉水涟漪 · 升腾金色圣光十字微粒',
  },
  {
    id: 'totem_spirit_link',
    name: '灵魂链接图腾',
    category: '萨满 · 减伤均摊图腾',
    accent: '#2dd4bf',
    signature: '先祖狼首双角木雕图腾柱 · 青碧灵魂刻纹 · 环绕升腾的灵魂链接青光环',
  },
  {
    id: 'totem_mana_tide',
    name: '法力之潮图腾',
    category: '萨满 · 回蓝图腾',
    accent: '#38bdf8',
    signature: '深海蓝纹雕刻图腾柱 · 嵌顶奥术蓝晶水滴 · 流淌蓝波与上浮法力泡泡',
  },
  {
    id: 'totem_healing_tide',
    name: '治疗之潮图腾',
    category: '萨满 · 群疗图腾',
    accent: '#4ade80',
    signature: '翡翠珊瑚雕饰水纹图腾 · 贝翼挂坠 · 涌动治愈碧水与暖金生命光尘',
  },
  {
    id: 'totem_windfury',
    name: '风怒图腾',
    category: '萨满 · 急速图腾',
    accent: '#facc15',
    signature: '古铜风鹰首图腾柱 · 羽翼刻纹 · 高速旋转青金疾风气环与跳动雷电火花',
  },
  {
    id: 'maze_exit_portal',
    name: '副本出口传送门',
    category: '迷宫地标 · 传送门',
    accent: '#60a5fa',
    signature: '符文古石传送门基座 · 双层反向旋转冰蓝星界漩涡 · 外溢传送光符微粒',
  },
  {
    id: 'maze_void_torch',
    name: '暮光暗影火炬',
    category: '20人迷宫 · 墙面火把',
    accent: '#c084fc',
    signature: '黑曜石壁挂铁托架 · 紫金箍火炬 · 摇曳跳动的暮光紫炎与上升暗影火星',
  },
  {
    id: 'maze_entrance_marker',
    name: '副本入口传送石标',
    category: '迷宫地标 · 出生点',
    accent: '#34d399',
    signature: '青石微型法阵火盆地标 · 翠金守护符文光核与微光环',
  },
  {
    id: 'maze_wall_candle_amber',
    name: '暗堡壁挂蜡烛',
    category: '影牙迷宫 · 墙面蜡烛',
    accent: '#f59e0b',
    signature: '黑铁壁托与金属蜡盘 · 象牙白蜡柱垂泪 · 暖金跳动烛火与微光尘',
  },
  {
    id: 'maze_wall_candle_miner',
    name: '矿道黄铜蜡烛',
    category: '死矿迷宫 · 墙面蜡烛',
    accent: '#fbbf24',
    signature: '古铜矿道壁托与防风托盘 · 蜜蜡粗烛 · 明亮琥珀烛焰',
  },
  {
    id: 'maze_wall_candle_crimson',
    name: '血色祭坛蜡烛',
    category: '血色迷宫 · 墙面蜡烛',
    accent: '#f87171',
    signature: '鎏金铜座壁挂烛台 · 猩红祭礼蜡柱 · 圣金暖红烛焰',
  },
  {
    id: 'maze_wall_candle_ember',
    name: '焦土残垣蜡烛',
    category: '斯坦索姆 · 墙面蜡烛',
    accent: '#fb923c',
    signature: '熏黑铸铁支架 · 暗淡牛油残烛 · 橙红余烬微火',
  },
  {
    id: 'maze_wall_candle_venom',
    name: '神殿幽绿蜡烛',
    category: '祖格迷宫 · 墙面蜡烛',
    accent: '#a3e635',
    signature: '苔蚀青铜蛇纹烛座 · 翡翠咒术蜡柱 · 幽绿跳动毒火',
  },
  {
    id: 'maze_wall_candle_twilight',
    name: '暮光符文蜡烛',
    category: '巨龙之魂 · 墙面蜡烛',
    accent: '#c084fc',
    signature: '黑曜石壁挂烛托 · 暗紫符文黑蜡 · 暮光紫金双色烛火',
  },
  {
    id: 'maze_mine_barrel',
    name: '矿道木桶与矿灯',
    category: '死矿迷宫 · 墙角装饰',
    accent: '#d97706',
    signature: '铁箍橡木补给桶 · 桶旁暖光矿工提灯与碎木块',
  },
];

export interface CommonPetMeta {
  id: CommonPetId;
  name: string;
  role: string;
  accent: string;
  signature: string;
}

export const COMMON_PETS_META: CommonPetMeta[] = [
  {
    id: 'pet_water_elemental',
    name: '水元素',
    role: '法师 · 常驻/召唤宠物',
    accent: '#38bdf8',
    signature: '旋转水流凝成元素躯体 · 冰晶护腕与胸核 · 亮青双眼与环绕浮水滴',
  },
  {
    id: 'pet_ghoul',
    name: '邪恶食尸鬼',
    role: '死亡骑士 · 亡灵召唤物',
    accent: '#84cc16',
    signature: '佝偻腐绿亡灵身形 · 外露惨白肋骨与裹尸布 · 发光黄眼与毒爪',
  },
  {
    id: 'pet_spirit_wolf',
    name: '幽灵狼 / 幽魂之狼',
    role: '猎人宠物 · 萨满狼魂',
    accent: '#67e8f9',
    signature: '半透冰蓝灵体四足野狼 · 蓬松魂焰狼鬃 · 长吻獠牙与幽光尾焰',
  },
  {
    id: 'pet_felguard',
    name: '恶魔卫士',
    role: '术士 · 恶魔随从',
    accent: '#f87171',
    signature: '赤红黑铁魔化战将 · 弯曲黑曜魔角与邪能绿眼 · 锯齿重型邪能战斧',
  },
  {
    id: 'pet_gargoyle',
    name: '黑锋石像鬼',
    role: '死亡骑士 · 限时召唤',
    accent: '#94a3b8',
    signature: '凌空振翅黑曜石像鬼 · 宽大蝠翼与双角石首 · 冰蓝符文眼与利爪',
  },
];

/** 根据副本 ID 解析对应的迷宫墙壁像素蜡烛模型 */
export function resolveMazeWallCandleProp(dungeonId?: string | null): CommonPropId {
  switch (dungeonId) {
    case 'deadmines':
      return 'maze_wall_candle_miner';
    case 'scarlet_monastery':
      return 'maze_wall_candle_crimson';
    case 'stratholme':
      return 'maze_wall_candle_ember';
    case 'zulgurub':
      return 'maze_wall_candle_venom';
    case 'dragon_soul':
      return 'maze_wall_candle_twilight';
    case 'shadowfang_keep':
    default:
      return 'maze_wall_candle_amber';
  }
}

interface MazeCandlePalette {
  bracketDark: string;
  bracketHi: string;
  panCol: string;
  waxHi: string;
  waxMain: string;
  waxShade: string;
  flameOuter: string;
  flameInner: string;
  flameCore: string;
  glowRgba: string;
  sparkCol: string;
}

const MAZE_CANDLE_PALETTES: Record<
  | 'maze_wall_candle_amber'
  | 'maze_wall_candle_miner'
  | 'maze_wall_candle_crimson'
  | 'maze_wall_candle_ember'
  | 'maze_wall_candle_venom'
  | 'maze_wall_candle_twilight',
  MazeCandlePalette
> = {
  maze_wall_candle_amber: {
    bracketDark: '#1e293b',
    bracketHi: '#64748b',
    panCol: '#475569',
    waxHi: '#fef9c3',
    waxMain: '#f5e6c8',
    waxShade: '#d6c096',
    flameOuter: '#ea580c',
    flameInner: '#facc15',
    flameCore: '#ffffff',
    glowRgba: 'rgba(245, 158, 11, 0.14)',
    sparkCol: '#fde047',
  },
  maze_wall_candle_miner: {
    bracketDark: '#451a03',
    bracketHi: '#d97706',
    panCol: '#b45309',
    waxHi: '#fef3c7',
    waxMain: '#fde68a',
    waxShade: '#d97706',
    flameOuter: '#f59e0b',
    flameInner: '#fef08a',
    flameCore: '#ffffff',
    glowRgba: 'rgba(251, 191, 36, 0.15)',
    sparkCol: '#fef08a',
  },
  maze_wall_candle_crimson: {
    bracketDark: '#451a03',
    bracketHi: '#eab308',
    panCol: '#ca8a04',
    waxHi: '#fecaca',
    waxMain: '#dc2626',
    waxShade: '#991b1b',
    flameOuter: '#ef4444',
    flameInner: '#fde047',
    flameCore: '#ffffff',
    glowRgba: 'rgba(248, 113, 113, 0.14)',
    sparkCol: '#fef08a',
  },
  maze_wall_candle_ember: {
    bracketDark: '#1c1917',
    bracketHi: '#57534e',
    panCol: '#44403c',
    waxHi: '#e7e5e4',
    waxMain: '#a8a29e',
    waxShade: '#78716c',
    flameOuter: '#dc2626',
    flameInner: '#fb923c',
    flameCore: '#fef9c3',
    glowRgba: 'rgba(251, 146, 60, 0.14)',
    sparkCol: '#fdba74',
  },
  maze_wall_candle_venom: {
    bracketDark: '#14261a',
    bracketHi: '#4d7c0f',
    panCol: '#3f6212',
    waxHi: '#ecfccb',
    waxMain: '#a3e635',
    waxShade: '#65a30d',
    flameOuter: '#22c55e',
    flameInner: '#bef264',
    flameCore: '#f7fee7',
    glowRgba: 'rgba(163, 230, 53, 0.14)',
    sparkCol: '#d9f99d',
  },
  maze_wall_candle_twilight: {
    bracketDark: '#1e1b2e',
    bracketHi: '#7e22ce',
    panCol: '#581c87',
    waxHi: '#e9d5ff',
    waxMain: '#9333ea',
    waxShade: '#581c87',
    flameOuter: '#7e22ce',
    flameInner: '#e879f9',
    flameCore: '#fef9c3',
    glowRgba: 'rgba(192, 132, 252, 0.15)',
    sparkCol: '#f5d0fe',
  },
};

function drawMazeWallCandleToBuf(
  b: ReturnType<typeof makePixBuf>,
  midX: number,
  t: number,
  phase: number,
  bTimeMs: number,
  pal: MazeCandlePalette
) {
  const sway = Math.round(Math.sin(phase * 2) * 1.1);
  const flick = Math.floor(bTimeMs / 100) % 2;

  // 底部微弱暖光点缀（紧凑，不臃肿）
  b.ellipse(midX, 56, 7.5, 2.5, pal.glowRgba);
  b.ellipse(midX, 55, 5.0, 1.8, 'rgba(0, 0, 0, 0.35)');

  // 金属壁挂托架 + 底座滴蜡托盘
  b.rect(midX - 2, 49, 4, 6, pal.bracketDark);
  b.rect(midX - 2, 49, 1, 5, pal.bracketHi);
  b.hline(midX - 5, midX + 4, 48, pal.panCol);
  b.hline(midX - 4, midX + 3, 49, pal.bracketDark);
  b.px(midX - 4, 47, pal.bracketHi);
  b.px(midX + 3, 47, pal.bracketHi);

  // 纤细蜡烛本体（高光面 + 主体 + 暗面 + 侧边融蜡滴泪）
  b.rect(midX - 2, 34, 4, 14, pal.waxMain);
  b.rect(midX - 2, 34, 1, 14, pal.waxHi);
  b.rect(midX + 1, 35, 1, 13, pal.waxShade);
  // 顶端融蜡凹口与烛泪
  b.hline(midX - 2, midX + 1, 34, pal.waxHi);
  b.rect(midX - 3, 36, 1, 4, pal.waxHi);
  b.px(midX + 2, 38, pal.waxMain);
  b.px(midX + 2, 39, pal.waxShade);

  // 黑烛芯
  b.rect(midX, 31, 1, 3, '#18181b');

  // 摇曳水滴状像素烛焰（纤巧柔和）
  const fx = midX + sway;
  const fy = 25 - flick;
  b.ellipse(fx, fy + 2, 2.8, 4.4, pal.flameOuter);
  b.ellipse(fx, fy + 2, 1.8, 3.0, pal.flameInner);
  b.ellipse(fx, fy + 3, 1.0, 1.6, pal.flameCore);
  b.px(fx, fy - 2, pal.flameInner);
  // 升腾微星
  const sparkY = 19 - Math.round((t * 6) % 6);
  b.px(fx + (flick === 0 ? -2 : 2), sparkY, pal.sparkCol);
}

/** 从地面效果 spellId 解析对应的图腾或圣光井像素模型 */
export function resolveCommonPropFromGroundSpell(spellId?: string | null): CommonPropId {
  const sid = (spellId || '').toLowerCase();
  if (sid.includes('lightwell') || sid.includes('light_well') || sid.includes('圣光井')) {
    return 'lightwell';
  }
  if (sid.includes('spirit_link') || sid.includes('灵魂链接')) {
    return 'totem_spirit_link';
  }
  if (sid.includes('mana_tide') || sid.includes('法力之潮')) {
    return 'totem_mana_tide';
  }
  if (sid.includes('healing_tide') || sid.includes('治疗之潮')) {
    return 'totem_healing_tide';
  }
  return 'totem_windfury';
}

/** 从宠物 Unit 名称/技能 ID 解析对应的像素宠物模型 */
export function resolveCommonPetId(name?: string | null, summonSpellId?: string | null): CommonPetId {
  const key = `${name || ''} ${summonSpellId || ''}`.toLowerCase();
  if (key.includes('水') || key.includes('water')) return 'pet_water_elemental';
  if (key.includes('石像鬼') || key.includes('gargoyle')) return 'pet_gargoyle';
  if (key.includes('狼') || key.includes('wolf') || key.includes('feral_spirit')) return 'pet_spirit_wolf';
  if (key.includes('恶魔') || key.includes('felguard') || key.includes('demon')) return 'pet_felguard';
  return 'pet_ghoul';
}

export function renderCommonPropPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  propId: CommonPropId,
  timeMs: number,
  scale = 2.0,
  anchor: 'center' | 'bottom-center' = 'bottom-center'
) {
  const W = 64;
  const H = 64;
  const baseRowY =
    propId === 'tombstone_ally' || propId === 'tombstone_mob'
      ? 56
      : propId.startsWith('maze_wall_candle_') || propId === 'lightwell' || propId === 'maze_mine_barrel'
        ? 55
        : 54;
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
    namespace: 'common_prop',
    modelId: propId,
    modelVersion: 'common-prop-v1',
    variantKey: 'prop',
    yawBucket: 0,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const b = makePixBuf(W, H);
      const midX = 32;
      const t = (bTimeMs % 1200) / 1200;
      const phase = t * Math.PI * 2;

      if (propId === 'tombstone_ally' || propId === 'tombstone_mob') {
        const isAlly = propId === 'tombstone_ally';
        const wispRise = Math.round(((t * 14) % 14));
        const wispSway = Math.round(Math.sin(phase) * 1.6);

        // 地面阴影与泥土/碎石冢基座
        b.ellipse(midX, 55, 18, 6, 'rgba(0, 0, 0, 0.45)');
        b.ellipse(midX, 53, 15, 4.8, isAlly ? '#292524' : '#1c1917');
        b.ellipse(midX, 52, 13, 3.8, isAlly ? '#44403c' : '#292524');
        // 基座碎石与青苔点缀
        b.rect(midX - 13, 51, 4, 3, '#57534e');
        b.rect(midX + 9, 51, 4, 3, '#44403c');
        b.px(midX - 10, 50, isAlly ? '#4d7c0f' : '#365314');
        b.px(midX + 7, 50, isAlly ? '#65a30d' : '#3f6212');

        // 墓碑石座台阶
        b.rect(midX - 12, 46, 24, 6, '#334155');
        b.hline(midX - 12, midX + 11, 46, '#64748b');
        b.hline(midX - 11, midX + 10, 51, '#1e293b');

        // 圆顶石碑主体（带石材受光面、暗面、斜裂纹）
        for (let y = 16; y <= 46; y++) {
          let hw = 10;
          if (y < 24) {
            const dy = (24 - y) / 8;
            hw = Math.max(4, Math.round(Math.sqrt(Math.max(0, 1 - dy * dy)) * 10));
          }
          if (!isAlly && y === 22) hw -= 1; // 魔物墓碑边角残缺
          b.hline(midX - hw, midX + hw, y, '#475569');
          if (hw >= 3) {
            b.hline(midX - hw + 1, midX - 2, y, '#64748b'); // 左侧受光面
            b.hline(midX + 3, midX + hw - 1, y, '#334155'); // 右侧阴影面
          }
          b.px(midX - hw, y, '#94a3b8');
        }
        // 碑面内嵌铭文凹框
        b.rect(midX - 6, 26, 12, 16, '#334155');
        b.rect(midX - 5, 27, 10, 14, '#1e293b');

        if (isAlly) {
          // 英雄墓碑：金色圣光十字浮雕 + 碑前插剑 + 幽蓝魂火
          b.rect(midX - 1, 28, 2, 10, '#facc15');
          b.hline(midX - 3, midX + 3, 31, '#facc15');
          b.px(midX, 31, '#fef08a');
          // 斜裂纹与青苔
          b.line(midX + 4, 20, midX + 7, 25, '#1e293b', 1);
          b.px(midX - 8, 23, '#65a30d');
          b.px(midX - 7, 24, '#4d7c0f');
          // 碑前斜插迷你骑士剑
          b.line(midX + 6, 49, midX + 9, 39, '#cbd5e1', 1);
          b.hline(midX + 7, midX + 11, 41, '#d97706');
          b.px(midX + 9, 39, '#facc15');
          // 飘升幽蓝灵魂微光
          const wy = 34 - wispRise;
          b.ellipse(midX - 12 + wispSway, wy, 2.2, 2.6, '#38bdf8');
          b.px(midX - 12 + wispSway, wy, '#e0f2fe');
          const wy2 = 38 - ((wispRise + 7) % 14);
          b.px(midX + 12 - wispSway, wy2, '#93c5fd');
        } else {
          // 魔物墓冢：骷髅印记 + 断剑 + 暗绿鬼火
          b.rect(midX - 2, 29, 4, 4, '#cbd5e1');
          b.rect(midX - 1, 33, 2, 2, '#94a3b8');
          b.px(midX - 1, 30, '#0f172a');
          b.px(midX + 1, 30, '#0f172a');
          // 破损裂缝
          b.line(midX - 7, 21, midX - 2, 26, '#0f172a', 1);
          b.line(midX + 3, 36, midX + 8, 43, '#0f172a', 1);
          // 断刃斜插土堆
          b.line(midX - 9, 50, midX - 13, 42, '#64748b', 2);
          b.px(midX - 13, 42, '#94a3b8');
          // 暗绿亡灵鬼火
          const gy = 36 - wispRise;
          b.ellipse(midX + 12 + wispSway, gy, 2, 2.3, '#4ade80');
          b.px(midX + 12 + wispSway, gy, '#dcfce7');
        }
      } else if (propId === 'lightwell') {
        // 圣光之泉（圣光井）：雕刻白金圆石井台 + 翡翠圣光泉水 + 升腾金色圣光十字微粒
        const pulse = Math.sin(phase);
        const moteA = Math.round(((t * 18) % 18));
        const moteB = Math.round((((t + 0.5) * 18) % 18));

        // 井底圣光漫反射光环与石台投影
        b.ellipse(midX, 53, 22, 8.5, 'rgba(16, 185, 129, 0.28)');
        b.ellipse(midX, 52, 18, 6.8, 'rgba(0, 0, 0, 0.42)');

        // 圆形圣石井壁（圆柱立体灰白石材 + 黄金圣纹箍环）
        for (let y = 35; y <= 51; y++) {
          const wFrac = y < 40 ? 15 : 14;
          b.hline(midX - wFrac, midX + wFrac, y, '#94a3b8');
          b.hline(midX - wFrac + 1, midX - 4, y, '#cbd5e1'); // 左高光
          b.hline(midX + 5, midX + wFrac - 1, y, '#64748b'); // 右暗面
          if (y === 41 || y === 42) {
            b.hline(midX - wFrac, midX + wFrac, y, '#d97706'); // 黄金镶边腰带
            b.hline(midX - wFrac + 2, midX - 3, y, '#facc15');
          }
        }
        // 井壁雕刻竖向圣柱纹
        for (const pxOff of [-9, 0, 9]) {
          b.rect(midX + pxOff - 1, 43, 2, 7, '#475569');
          b.px(midX + pxOff, 45, '#fde047');
        }
        // 井口底座青苔藤蔓点缀
        b.px(midX - 13, 50, '#22c55e');
        b.px(midX - 11, 51, '#16a34a');
        b.px(midX + 11, 50, '#22c55e');

        // 井口白金石环 + 翡翠金色圣泉水面
        b.ellipse(midX, 34, 16, 6.8, '#cbd5e1');
        b.ellipse(midX, 34, 14.5, 5.8, '#f8fafc');
        b.ellipse(midX, 34, 12.5, 4.8, '#059669');
        b.ellipse(midX, 34, 10.2 + pulse * 0.8, 3.8 + pulse * 0.3, '#34d399');
        b.ellipse(midX, 33.5, 6.5, 2.4, '#fef08a');
        b.ellipse(midX, 33.5, 3.2, 1.2, '#ffffff');

        // 井台两侧白金小圣柱（托起顶部微光拱环）
        b.rect(midX - 14, 24, 3, 11, '#cbd5e1');
        b.rect(midX + 11, 24, 3, 11, '#94a3b8');
        b.rect(midX - 14, 22, 3, 2, '#facc15');
        b.rect(midX + 11, 22, 3, 2, '#facc15');

        // 中央升腾的圣光核心光柱与漂浮圣光十字微粒
        for (let y = 16; y <= 32; y += 2) {
          const alpha = (0.35 * (y - 14)) / 20;
          b.hline(midX - 3, midX + 3, y, `rgba(254, 240, 138, ${alpha.toFixed(2)})`);
        }
        const cy1 = 30 - moteA;
        b.px(midX - 4, cy1, '#fef08a');
        b.px(midX - 4, cy1 - 1, '#ffffff');
        b.px(midX - 5, cy1, '#facc15');
        b.px(midX - 3, cy1, '#facc15');
        b.px(midX - 4, cy1 + 1, '#facc15');

        const cy2 = 31 - moteB;
        b.px(midX + 5, cy2, '#86efac');
        b.px(midX + 5, cy2 - 1, '#ffffff');
        b.px(midX, 18 + Math.round(Math.sin(phase) * 2), '#ffffff');
      } else if (
        propId === 'totem_spirit_link' ||
        propId === 'totem_mana_tide' ||
        propId === 'totem_healing_tide' ||
        propId === 'totem_windfury'
      ) {
        const isSpirit = propId === 'totem_spirit_link';
        const isMana = propId === 'totem_mana_tide';
        const isHeal = propId === 'totem_healing_tide';

        const woodHi = isSpirit ? '#57534e' : isMana ? '#475569' : isHeal ? '#78716c' : '#92400e';
        const woodMain = isSpirit ? '#44403c' : isMana ? '#334155' : isHeal ? '#57534e' : '#78350f';
        const woodDark = isSpirit ? '#292524' : isMana ? '#1e293b' : isHeal ? '#292524' : '#451a03';
        const runeMain = isSpirit ? '#2dd4bf' : isMana ? '#38bdf8' : isHeal ? '#4ade80' : '#facc15';
        const runeHi = isSpirit ? '#ccfbf1' : isMana ? '#e0f2fe' : isHeal ? '#dcfce7' : '#fef9c3';
        const runeGlow = isSpirit
          ? 'rgba(45, 212, 191, 0.32)'
          : isMana
            ? 'rgba(56, 189, 248, 0.34)'
            : isHeal
              ? 'rgba(74, 222, 128, 0.34)'
              : 'rgba(250, 204, 21, 0.34)';

        const pulse = Math.sin(phase);
        const rise = Math.round((t * 16) % 16);

        // 地面图腾石座与元素光环
        b.ellipse(midX, 55, 16, 6.2, runeGlow);
        b.ellipse(midX, 54, 12, 4.5, 'rgba(0,0,0,0.45)');
        b.rect(midX - 9, 48, 18, 6, '#334155');
        b.hline(midX - 9, midX + 8, 48, '#64748b');
        b.hline(midX - 8, midX + 7, 53, '#1e293b');

        // 图腾主柱（萨满部落木石图腾，带受光暗面）
        b.rect(midX - 6, 18, 12, 30, woodMain);
        b.rect(midX - 6, 18, 3, 30, woodHi);
        b.rect(midX + 3, 18, 3, 30, woodDark);

        // 分节部落箍环与图腾面具雕饰
        for (const bandY of [23, 34, 45]) {
          b.hline(midX - 7, midX + 6, bandY, '#1c1917');
          b.hline(midX - 7, midX + 6, bandY + 1, '#a8a29e');
        }
        // 中部部落图腾兽面眼瞳与刻痕
        b.px(midX - 3, 28, runeMain);
        b.px(midX + 2, 28, runeMain);
        b.px(midX - 3, 27, runeHi);
        b.px(midX + 2, 27, runeHi);
        b.hline(midX - 3, midX + 2, 31, runeMain);
        // 下部元素符文竖纹
        b.line(midX, 37, midX, 43, runeMain, 2);
        b.px(midX, 39 + Math.round(pulse), runeHi);

        // 顶部各系图腾专属雕塑与环绕动画
        if (isSpirit) {
          // 灵魂链接：双弯角狼首雕顶 + 青碧灵魂环绕丝
          b.line(midX - 5, 18, midX - 10, 10, '#d6d3d1', 2);
          b.line(midX + 5, 18, midX + 10, 10, '#a8a29e', 2);
          b.px(midX - 10, 10, '#ffffff');
          b.px(midX + 10, 10, '#ccfbf1');
          b.ellipse(midX, 16, 6, 4.5, '#0f766e');
          b.px(midX - 2, 15, '#5eead4');
          b.px(midX + 2, 15, '#5eead4');
          // 盘旋灵魂光点
          for (let i = 0; i < 4; i++) {
            const a = phase + (i * Math.PI) / 2;
            const ox = Math.round(midX + Math.cos(a) * 11);
            const oy = Math.round(30 - i * 3 + Math.sin(a) * 3);
            b.px(ox, oy, i % 2 === 0 ? runeHi : runeMain);
          }
        } else if (isMana) {
          // 法力之潮：顶端奥术水滴蓝晶 + 上浮法力泡泡
          b.ellipse(midX, 14, 5, 6, '#0284c7');
          b.ellipse(midX - 1, 13, 3, 4, '#38bdf8');
          b.px(midX - 1, 11, '#ffffff');
          // 两侧雕刻水浪翼片
          b.rect(midX - 10, 21, 4, 7, '#0369a1');
          b.rect(midX + 6, 21, 4, 7, '#0369a1');
          b.px(midX - 9, 22, '#7dd3fc');
          b.px(midX + 7, 22, '#7dd3fc');
          // 蓝白泡泡上升
          b.ellipse(midX - 9, 40 - rise, 2, 2, '#38bdf8');
          b.px(midX - 9, 39 - rise, '#ffffff');
          b.ellipse(midX + 9, 44 - ((rise + 8) % 16), 1.8, 1.8, '#7dd3fc');
        } else if (isHeal) {
          // 治疗之潮：翡翠珊瑚叶冠 + 暖金治愈光尘
          b.line(midX - 2, 18, midX - 8, 10, '#16a34a', 2);
          b.line(midX + 2, 18, midX + 8, 10, '#15803d', 2);
          b.ellipse(midX, 14, 4.5, 4.5, '#4ade80');
          b.px(midX, 13, '#fef08a');
          // 贝翼挂饰
          b.rect(midX - 10, 24, 4, 6, '#22c55e');
          b.rect(midX + 6, 24, 4, 6, '#16a34a');
          // 上升十字治愈微粒
          const hy = 38 - rise;
          b.px(midX - 9, hy, '#4ade80');
          b.px(midX - 9, hy - 1, '#fef08a');
          b.px(midX + 9, 42 - ((rise + 7) % 16), '#dcfce7');
        } else {
          // 风怒图腾：展翅风鹰图腾顶 + 高速旋风环与闪电火花
          b.line(midX - 5, 20, midX - 14, 13, '#d97706', 2);
          b.line(midX + 5, 20, midX + 14, 13, '#b45309', 2);
          b.px(midX - 14, 13, '#fef08a');
          b.px(midX + 14, 13, '#fde047');
          b.ellipse(midX, 15, 5, 4, '#f59e0b');
          b.px(midX, 14, '#ffffff');
          // 疾风旋涡像素环
          for (let i = 0; i < 12; i++) {
            const a = phase * 1.5 + (i / 12) * Math.PI * 2;
            const wx = Math.round(midX + Math.cos(a) * 12);
            const wy = Math.round(33 + Math.sin(a) * 4);
            if (i % 3 !== 2) {
              b.px(wx, wy, i % 4 === 0 ? '#ffffff' : '#fef08a');
            }
          }
        }
      } else if (propId === 'maze_exit_portal') {
        // 副本出口传送门：符文石拱基座 + 反向旋转星界冰蓝传送漩涡
        const spin = phase;
        b.ellipse(midX, 54, 21, 7, 'rgba(56, 189, 248, 0.34)');
        b.ellipse(midX, 53, 16, 5.5, '#1e293b');
        // 两侧符文石柱
        b.rect(midX - 19, 22, 5, 30, '#334155');
        b.rect(midX + 14, 22, 5, 30, '#1e293b');
        b.rect(midX - 18, 22, 2, 28, '#475569');
        b.px(midX - 17, 29, '#38bdf8');
        b.px(midX - 17, 38, '#7dd3fc');
        b.px(midX + 16, 29, '#38bdf8');
        b.px(midX + 16, 38, '#7dd3fc');
        // 顶拱横梁
        b.rect(midX - 18, 16, 36, 6, '#334155');
        b.hline(midX - 17, midX + 16, 16, '#64748b');
        b.px(midX, 18, '#e0f2fe');

        // 传送门漩涡核
        b.ellipse(midX, 36, 13, 15, '#1d4ed8');
        b.ellipse(midX, 36, 10, 12, '#0284c7');
        b.ellipse(midX, 36, 6.5, 8, '#38bdf8');
        b.ellipse(midX, 36, 3.2, 4.2, '#e0f2fe');
        b.px(midX, 36, '#ffffff');
        // 旋转星界符文弧点
        for (let i = 0; i < 8; i++) {
          const a = spin + (i * Math.PI) / 4;
          const px1 = Math.round(midX + Math.cos(a) * 10);
          const py1 = Math.round(36 + Math.sin(a) * 12);
          b.px(px1, py1, i % 2 === 0 ? '#bae6fd' : '#ffffff');
          const a2 = -spin * 1.3 + (i * Math.PI) / 4;
          const px2 = Math.round(midX + Math.cos(a2) * 6);
          const py2 = Math.round(36 + Math.sin(a2) * 7.5);
          b.px(px2, py2, '#e0f2fe');
        }
      } else if (propId === 'maze_void_torch') {
        // 暮光暗影火炬（20人迷宫墙壁火把）
        const sway = Math.round(Math.sin(phase * 2) * 1.4);
        const crackle = Math.floor((bTimeMs / 95) % 3);
        b.ellipse(midX, 54, 12, 4, 'rgba(168, 85, 247, 0.30)');
        // 黑曜铁支架与柱座
        b.rect(midX - 5, 48, 10, 6, '#1e1b2e');
        b.hline(midX - 5, midX + 4, 48, '#4c1d95');
        b.line(midX, 49, midX, 27, '#2e1065', 4);
        b.line(midX - 1, 49, midX - 1, 27, '#581c87', 2);
        b.hline(midX - 3, midX + 2, 27, '#a855f7');
        // 摇曳暮光紫焰
        const fx = midX + sway;
        const fy = 20 - crackle;
        b.ellipse(fx, fy + 2, 5.2, 7.2, '#7e22ce');
        b.ellipse(fx + Math.round(sway * 0.4), fy + 2, 3.6, 5.2, '#c084fc');
        b.ellipse(fx, fy + 3, 1.8, 2.8, '#f3e8ff');
        b.px(fx, fy + 3, '#ffffff');
        b.px(fx - 4 - crackle, fy - 4, '#d8b4fe');
        b.px(fx + 4 + crackle, fy - 3, '#e879f9');
        b.px(fx + sway, fy - 7, '#ffffff');
      } else if (
        propId === 'maze_wall_candle_amber' ||
        propId === 'maze_wall_candle_miner' ||
        propId === 'maze_wall_candle_crimson' ||
        propId === 'maze_wall_candle_ember' ||
        propId === 'maze_wall_candle_venom' ||
        propId === 'maze_wall_candle_twilight'
      ) {
        drawMazeWallCandleToBuf(b, midX, t, phase, bTimeMs, MAZE_CANDLE_PALETTES[propId]);
      } else if (propId === 'maze_mine_barrel') {
        // 死矿迷宫墙角装饰：铁箍橡木补给桶 + 桶旁暖光矿工提灯
        const pulse = Math.sin(phase);
        b.ellipse(midX, 55, 16, 5.5, 'rgba(0, 0, 0, 0.45)');
        b.ellipse(midX + 10, 54, 7, 2.8, 'rgba(251, 191, 36, 0.24)');

        // 橡木桶身（木板竖纹 + 铁箍）
        b.ellipse(midX - 3, 41, 10, 13, '#78350f');
        b.rect(midX - 11, 31, 16, 21, '#92400e');
        b.rect(midX - 11, 31, 4, 21, '#b45309');
        b.rect(midX + 1, 31, 4, 21, '#451a03');
        // 桶顶椭圆与铁箍
        b.ellipse(midX - 3, 31, 9, 3.6, '#b45309');
        b.ellipse(midX - 3, 31, 7, 2.4, '#78350f');
        b.hline(midX - 12, midX + 5, 36, '#334155');
        b.hline(midX - 12, midX + 5, 37, '#64748b');
        b.hline(midX - 12, midX + 5, 46, '#334155');
        b.hline(midX - 12, midX + 5, 47, '#64748b');

        // 桶旁黄铜矿工提灯
        const lx = midX + 11;
        b.rect(lx - 3, 48, 6, 6, '#334155');
        b.rect(lx - 2, 43, 4, 5, '#f59e0b');
        b.rect(lx - 1, 44, 2, 3, pulse > 0 ? '#ffffff' : '#fef08a');
        b.hline(lx - 3, lx + 2, 42, '#b45309');
        b.px(lx, 40, '#94a3b8');
      } else {
        // maze_entrance_marker：副本入口传送石标（石台小法阵火盆）
        const pulse = Math.sin(phase);
        b.ellipse(midX, 54, 14, 5.5, 'rgba(16, 185, 129, 0.28)');
        b.ellipse(midX, 53, 10, 4, '#1e293b');
        b.rect(midX - 8, 45, 16, 7, '#334155');
        b.hline(midX - 8, midX + 7, 45, '#64748b');
        b.ellipse(midX, 43, 9, 4, '#475569');
        b.ellipse(midX, 43, 6.5, 2.8, '#10b981');
        b.ellipse(midX, 41 + Math.round(pulse * 0.6), 4, 4.5, '#34d399');
        b.px(midX, 40, '#ecfdf5');
        b.px(midX - 5, 36 - Math.round((t * 6) % 6), '#6ee7b7');
        b.px(midX + 5, 38 - Math.round(((t + 0.5) * 6) % 6), '#a7f3d0');
      }

      return applyPixelOutline(b.canvas, '#0b0e14');
    },
  });
}

export interface CommonPetDrawOpts {
  petId: CommonPetId;
  rad: number;
  action: PixelAction;
  timeMs: number;
  layers?: Partial<PixelLayerFlags>;
  scale?: number;
}

/** 渲染职业常驻宠物与限时召唤物（64×76 精雕 360° 朝向像素纸娃娃 + 分桶缓存） */
export function renderCommonPetPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: CommonPetDrawOpts
) {
  const meta = COMMON_PETS_META.find((m) => m.id === opts.petId)!;
  const layers: PixelLayerFlags = { ...DEFAULT_PIXEL_LAYERS, ...opts.layers };
  const { pose, cos, sin, isBack } = getContinuousPose(opts.rad);

  const moving = opts.action === 'move';
  const casting = opts.action === 'cast';
  const hitting = opts.action === 'hit';
  const stepPhase = moving ? Math.sin(opts.timeMs * 0.015) : 0;
  const bob = moving
    ? -Math.abs(Math.round(stepPhase * 2))
    : Math.round(Math.sin(opts.timeMs * 0.005) * 1);
  const scale = opts.scale ?? 1.45;

  if (layers.ring) {
    drawFacingRing2D(
      ctx,
      cx,
      cy + 30 * scale,
      21 * scale,
      9 * scale,
      opts.rad,
      meta.accent,
      false,
      casting,
      opts.timeMs
    );
  }

  const W = 64;
  const H = 76;
  const midX = 32;
  const yawBucket = computeYawBucket(opts.rad, DEFAULT_YAW_BUCKETS);
  const animBucket = computeAnimBucket(opts.timeMs, 100, 12);
  const bucketTimeMs = animBucket * 100;
  const layerMask =
    (layers.shadow ? 1 : 0) |
    (layers.cloak ? 2 : 0) |
    (layers.body ? 4 : 0) |
    (layers.head ? 8 : 0) |
    (layers.weapon ? 16 : 0);

  displayBucketedSprite({
    ctx,
    cx,
    cy,
    width: W,
    height: H,
    scale,
    offsetY: -4 * (scale / 1.45),
    namespace: 'common_pet',
    modelId: opts.petId,
    modelVersion: 'common-pet-v1',
    variantKey: `${opts.action}|m${layerMask}`,
    yawBucket,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const octx = out.getContext('2d')!;
      octx.imageSmoothingEnabled = false;

      if (layers.shadow) {
        const sb = makePixBuf(W, H);
        sb.ellipse(midX, 68, 13, 4.4, 'rgba(0, 0, 0, 0.36)');
        octx.drawImage(sb.canvas, 0, 0);
      }

      const b = makePixBuf(W, H);
      const ex = pose.eyeBiasX;
      const t = (bTimeMs % 1200) / 1200;
      const phase = t * Math.PI * 2;
      const dir = cos >= 0 ? 1 : -1;

      if (opts.petId === 'pet_water_elemental') {
        // 法师水元素：旋涡水柱下肢 + 冰晶护腕躯体 + 闪亮寒冰胸核
        const floatY = Math.round(Math.sin(phase) * 1.5);
        const swirlX = Math.round(Math.cos(phase * 1.5) * 2);

        // 下部旋转水涡尾流
        b.ellipse(midX + swirlX, 61, 10, 4, '#0369a1');
        b.ellipse(midX - swirlX, 57, 8, 3.5, '#0284c7');
        b.ellipse(midX, 51 + floatY, 7.5, 6, '#0ea5e9');
        b.px(midX - 7 + swirlX, 58, '#bae6fd');
        b.px(midX + 7 - swirlX, 55, '#e0f2fe');

        // 流动水元素宽肩躯干
        b.ellipse(midX, 39 + floatY, 11 * pose.shoulderScale, 9.5, '#0284c7');
        b.ellipse(midX - 2, 37 + floatY, 7.5, 6.5, '#38bdf8');
        // 胸口冰晶奥术核心
        if (!isBack) {
          b.ellipse(midX + Math.round(cos * 3), 39 + floatY, 3.2, 3.5, '#e0f2fe');
          b.px(midX + Math.round(cos * 3), 39 + floatY, '#ffffff');
        }
        // 冰晶护腕双臂
        const lArmY = 39 + floatY + Math.round(stepPhase * 2);
        const rArmY = 39 + floatY - Math.round(stepPhase * 2);
        b.rect(midX - 15, lArmY, 5, 11, '#0ea5e9');
        b.rect(midX + 10, rArmY, 5, 11, '#0284c7');
        b.rect(midX - 16, lArmY + 6, 6, 4, '#bae6fd'); // 寒冰护腕
        b.rect(midX + 10, rArmY + 6, 6, 4, '#7dd3fc');

        // 头颅与水流头冠
        b.ellipse(midX, 24 + floatY, 8, 7.5, '#0ea5e9');
        b.ellipse(midX - 1, 22 + floatY, 5.5, 5, '#38bdf8');
        b.line(midX - 3, 17 + floatY, midX - 6, 11 + floatY, '#7dd3fc', 2);
        b.line(midX + 3, 17 + floatY, midX + 6, 11 + floatY, '#bae6fd', 2);
        if (pose.faceAlpha > 0.1) {
          b.rect(midX - 4 + ex, 23 + floatY, 2, 2, '#ffffff');
          b.rect(midX + 2 + ex, 23 + floatY, 2, 2, '#ffffff');
        }
        // 环绕浮水滴
        b.px(midX + Math.round(Math.cos(phase) * 14), 31 + Math.round(Math.sin(phase) * 5), '#e0f2fe');
        b.px(midX + Math.round(Math.cos(phase + Math.PI) * 14), 35 + Math.round(Math.sin(phase + Math.PI) * 5), '#bae6fd');
      } else if (opts.petId === 'pet_ghoul') {
        // 死亡骑士邪恶食尸鬼：佝偻腐绿亡灵 + 惨白外露肋骨 + 利爪
        const legOff = Math.round(stepPhase * 3);
        const hunchY = bob + 2;
        b.rect(midX - 6, 51 + hunchY + legOff, 4, 12, '#365314');
        b.rect(midX + 2, 51 + hunchY - legOff, 4, 12, '#1a2e05');
        // 破烂裹尸布
        b.rect(midX - 8, 47 + hunchY, 16, 6, '#3f3f46');
        b.hline(midX - 7, midX + 7, 47 + hunchY, '#71717a');

        // 佝偻腐绿躯干 + 外露肋骨
        b.ellipse(midX, 39 + hunchY, 9.5 * pose.shoulderScale, 9, '#4d7c0f');
        b.ellipse(midX - 2, 37 + hunchY, 6, 6, '#65a30d');
        if (!isBack) {
          for (const ry of [35, 39, 43]) {
            b.hline(midX - 5 + Math.round(cos * 2), midX + 5 + Math.round(cos * 2), ry + hunchY, '#e2e8f0');
          }
          b.line(midX + Math.round(cos * 2), 34 + hunchY, midX + Math.round(cos * 2), 44 + hunchY, '#94a3b8', 1);
        }
        // 垂爪双臂
        b.rect(midX - 13, 37 + hunchY - legOff, 4, 14, '#4d7c0f');
        b.rect(midX + 9, 37 + hunchY + legOff, 4, 14, '#365314');
        b.px(midX - 13, 51 + hunchY - legOff, '#a3e635');
        b.px(midX - 11, 52 + hunchY - legOff, '#bef264');
        b.px(midX + 10, 51 + hunchY + legOff, '#a3e635');
        b.px(midX + 12, 52 + hunchY + legOff, '#bef264');

        // 亡灵头颅与黄眼獠牙
        b.ellipse(midX + Math.round(cos * 2), 26 + hunchY, 7.5, 7, '#65a30d');
        b.ellipse(midX + Math.round(cos * 2) - 1, 24 + hunchY, 5, 4.5, '#84cc16');
        if (pose.faceAlpha > 0.1) {
          b.rect(midX - 4 + ex + Math.round(cos * 2), 24 + hunchY, 2, 2, '#facc15');
          b.rect(midX + 2 + ex + Math.round(cos * 2), 24 + hunchY, 2, 2, '#facc15');
          b.px(midX - 2 + ex + Math.round(cos * 2), 29 + hunchY, '#f8fafc');
          b.px(midX + 2 + ex + Math.round(cos * 2), 29 + hunchY, '#f8fafc');
        }
      } else if (opts.petId === 'pet_spirit_wolf') {
        // 幽灵狼 / 幽魂之狼（真 8 向 3D 水平脊柱投影）：四足疾奔的半透冰蓝灵体狼
        const stride = Math.sin(opts.timeMs * 0.018) * 3.2;
        const leapY = moving ? -Math.abs(Math.round(Math.cos(opts.timeMs * 0.018) * 2)) : bob;
        const rig = createCreatureRig3D({ midX, baseY: 60 + leapY, cos, sin, pitchY: 0.34 });
        const items: DepthDrawItem[] = [];

        // 四足动态（沿局部 f 轴奔跑，按 z 排序）
        for (const [fLeg, sLeg, ph, col] of [
          [7, -4.5, stride, '#0ea5e9'],
          [7, 4.5, -stride, '#0369a1'],
          [-7, -4.5, -stride, '#0284c7'],
          [-7, 4.5, stride, '#0ea5e9'],
        ] as const) {
          const hip = rig.project(fLeg, sLeg, 12);
          const foot = rig.project(fLeg + ph, sLeg, Math.max(0, ph * 0.6));
          items.push({
            z: hip.z,
            draw: () => {
              b.line(hip.x, hip.y, foot.x, foot.y, col, 3);
              b.px(foot.x, foot.y, '#bae6fd');
            },
          });
        }

        // 灵体尾焰（f=-10..-19）
        const t0 = rig.project(-10, 0, 15);
        const t1 = rig.project(-15, Math.sin(opts.timeMs * 0.015) * 1.5, 20);
        const t2 = rig.project(-19, Math.sin(opts.timeMs * 0.015 + 0.7) * 2.0, 25);
        items.push({
          z: (t0.z + t2.z) * 0.5,
          draw: () => {
            b.line(t0.x, t0.y, t1.x, t1.y, '#0284c7', 3);
            b.line(t1.x, t1.y, t2.x, t2.y, '#67e8f9', 2);
            b.px(t2.x, t2.y - 1, '#e0f2fe');
          },
        });

        // 修长狼躯 + 蓬松灵焰狼鬃
        const torso = rig.project(0, 0, 15);
        const mane = rig.project(7, 0, 20);
        items.push({
          z: torso.z,
          draw: () => {
            drawSpineCapsule(b, rig, {
              fFront: 8,
              fRear: -9,
              uFront: 16,
              uRear: 15,
              radiusX: rig.foreshortenX(6.8, 6.6),
              radiusY: 6.4,
              color: '#0ea5e9',
              hiColor: '#38bdf8',
              segments: 5,
            });
            b.ellipse(mane.x, mane.y, rig.foreshortenX(6.2, 6.5), 5.5, '#67e8f9');
          },
        });

        // 狼头 + 双尖耳 + 突出长吻与白獠牙 + 亮青兽瞳
        const head = rig.project(10, 0, 26);
        const snout = rig.project(15, 0, 24.5);
        const earL = rig.project(9, -3.5, 34);
        const earR = rig.project(9, 3.5, 34);
        const eyeL = rig.project(12.5, -2.2, 27.5);
        const eyeR = rig.project(12.5, 2.2, 27.5);
        items.push({
          z: head.z + 1.2,
          draw: () => {
            for (const [ep, col] of [
              [earL, '#67e8f9'],
              [earR, '#bae6fd'],
            ] as const) {
              b.line(head.x + Math.round((ep.x - head.x) * 0.4), head.y - 3, ep.x, ep.y, col, 2);
            }
            b.ellipse(head.x, head.y, rig.foreshortenX(6.4, 6.0), 5.6, '#38bdf8');
            if (!rig.isBack) {
              b.ellipse(snout.x, snout.y, rig.foreshortenX(4.2, 3.2), 2.8, '#7dd3fc');
              b.px(snout.x, snout.y + 2, '#ffffff');
              if (rig.isFaceFeatureVisible(12.5, -2.2, 10)) {
                b.rect(eyeL.x - 1, eyeL.y, 2, 2, '#ffffff');
              }
              if (rig.isFaceFeatureVisible(12.5, 2.2, 10)) {
                b.rect(eyeR.x - 1, eyeR.y, 2, 2, '#e0f2fe');
              }
            }
          },
        });

        flushDepthSorted(items);
      } else if (opts.petId === 'pet_felguard') {
        // 术士恶魔卫士：赤红重甲魔化战将 + 弯角 + 锯齿邪能战斧
        const legOff = Math.round(stepPhase * 3);
        b.rect(midX - 7, 51 + bob + legOff, 5, 13, '#27272a');
        b.rect(midX + 2, 51 + bob - legOff, 5, 13, '#18181b');
        b.rect(midX - 7, 59 + bob + legOff, 5, 5, '#450a0a');
        b.rect(midX + 2, 59 + bob - legOff, 5, 5, '#450a0a');

        // 粗壮恶魔躯干与尖刺铁肩甲
        b.ellipse(midX, 39 + bob, 11.5 * pose.shoulderScale, 10.5, '#7f1d1d');
        b.ellipse(midX - 2, 37 + bob, 7.5, 7, '#b91c1c');
        b.rect(midX - 9, 44 + bob, 18, 4, '#27272a');
        b.px(midX, 45 + bob, '#4ade80'); // 腰带邪能宝石
        // 黑铁尖刺肩甲
        b.ellipse(midX - 11, 35 + bob, 5, 4.5, '#3f3f46');
        b.ellipse(midX + 11, 35 + bob, 5, 4.5, '#27272a');
        b.line(midX - 13, 32 + bob, midX - 16, 26 + bob, '#cbd5e1', 2);
        b.line(midX + 13, 32 + bob, midX + 16, 26 + bob, '#94a3b8', 2);

        // 头颅 + 弯曲黑曜魔角 + 邪能绿眼
        b.ellipse(midX, 24 + bob, 7.8, 7.2, '#991b1b');
        b.line(midX - 6, 20 + bob, midX - 12, 11 + bob, '#18181b', 3);
        b.line(midX + 6, 20 + bob, midX + 12, 11 + bob, '#18181b', 3);
        b.px(midX - 12, 11 + bob, '#a1a1aa');
        b.px(midX + 12, 11 + bob, '#a1a1aa');
        if (pose.faceAlpha > 0.1) {
          b.rect(midX - 4 + ex, 23 + bob, 2, 2, '#4ade80');
          b.rect(midX + 2 + ex, 23 + bob, 2, 2, '#4ade80');
        }

        // 重型邪能战斧（随面向换手）
        if (layers.weapon) {
          const wx = Math.round(midX + cos * 6 - sin * 14);
          const swing = casting ? -6 : 0;
          b.line(wx, 55 + bob + swing, wx + dir * 2, 18 + bob + swing, '#52525b', 2);
          b.rect(wx + dir * 2 - 4, 18 + bob + swing, 9, 10, '#71717a');
          b.line(wx + dir * 2 + 4, 17 + bob + swing, wx + dir * 2 + 4, 29 + bob + swing, '#4ade80', 1);
          b.px(wx + dir * 2, 22 + bob + swing, '#86efac');
        }
      } else {
        // 死亡骑士黑锋石像鬼（真 8 向 3D 凌空振翅骨架）
        const flap = Math.sin(opts.timeMs * 0.02) * 5;
        const hoverY = Math.round(Math.sin(phase) * 2.5);
        const rig = createCreatureRig3D({ midX, baseY: 56 + hoverY, cos, sin, pitchY: 0.34 });
        const items: DepthDrawItem[] = [];

        // 左右 3D 振翅蝠翼（锚定肩部 f=-1, s=±5, u=22）
        for (const side of [-1, 1] as const) {
          const root = rig.project(-1, side * 5, 22);
          const tipTop = rig.project(-7, side * 21, 36 - flap);
          const tipBot = rig.project(-8, side * 16, 18 - flap);
          items.push({
            z: (root.z + tipTop.z) * 0.5,
            draw: () => {
              b.line(root.x, root.y, tipTop.x, tipTop.y, '#1e293b', 3);
              b.line(tipTop.x, tipTop.y, tipBot.x, tipBot.y, '#334155', 4);
              b.line(root.x, root.y, tipBot.x, tipBot.y, '#0f172a', 3);
            },
          });
        }

        // 尖尾
        const t0 = rig.project(-4, 0, 12);
        const t1 = rig.project(-13, 0, 3);
        items.push({
          z: (t0.z + t1.z) * 0.5,
          draw: () => {
            b.line(t0.x, t0.y, t1.x, t1.y, '#1e293b', 2);
          },
        });

        // 双爪腿
        for (const side of [-1, 1] as const) {
          const hip = rig.project(0, side * 4.5, 11);
          const foot = rig.project(1, side * 7, 1);
          items.push({
            z: hip.z,
            draw: () => {
              b.line(hip.x, hip.y, foot.x, foot.y, '#334155', 2);
              b.px(foot.x, foot.y + 1, '#94a3b8');
            },
          });
        }

        // 石质躯干
        const torso = rig.project(0, 0, 19);
        items.push({
          z: torso.z,
          draw: () => {
            b.ellipse(torso.x, torso.y, rig.foreshortenX(7.0, 8.0), 9.2, '#475569');
            b.ellipse(torso.x, torso.y - 2, rig.foreshortenX(4.4, 5.0), 5.8, '#64748b');
          },
        });

        // 双角狰狞石首 + 冰蓝符文瞳
        const head = rig.project(3, 0, 32);
        const hornL = rig.project(1, -8, 43);
        const hornR = rig.project(1, 8, 43);
        const eyeL = rig.project(6, -3, 33);
        const eyeR = rig.project(6, 3, 33);
        items.push({
          z: head.z + 1.2,
          draw: () => {
            b.line(head.x - 2, head.y - 4, hornL.x, hornL.y, '#1e293b', 2);
            b.line(head.x + 2, head.y - 4, hornR.x, hornR.y, '#1e293b', 2);
            b.ellipse(head.x, head.y, rig.foreshortenX(6.8, 6.8), 6.4, '#475569');
            if (!rig.isBack) {
              if (rig.isFaceFeatureVisible(6, -3, 3)) b.rect(eyeL.x - 1, eyeL.y, 2, 2, '#38bdf8');
              if (rig.isFaceFeatureVisible(6, 3, 3)) b.rect(eyeR.x - 1, eyeR.y, 2, 2, '#38bdf8');
            }
          },
        });

        flushDepthSorted(items);
      }

      if (hitting) {
        b.ellipse(midX, 36, 13, 17, 'rgba(255, 255, 255, 0.24)');
      }

      const outlined = applyPixelOutline(b.canvas, '#0b0e14');
      octx.save();
      if (opts.petId === 'pet_spirit_wolf') {
        octx.globalAlpha = 0.88;
      }
      octx.drawImage(outlined, 0, 0);
      octx.restore();
      return out;
    },
  });
}
