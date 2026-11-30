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

export type DsBossId =
  | 'morchok'
  | 'kohcrom'
  | 'zonozz'
  | 'yorsahj'
  | 'hagara'
  | 'ultraxion'
  | 'blackhorn'
  | 'spine'
  | 'madness';

export type DsAddId =
  | 'TWILIGHT_DRAKONID'
  | 'LAVA_DRAKE'
  | 'yorsahj_blood'
  | 'ice_tomb'
  | 'conduit_crystal'
  | 'corruption_tentacle'
  | 'hideous_amalgamation'
  | 'elementium_tentacle'
  | 'elementium_arrow';

export type DsPropId =
  | 'ds_pillar'
  | 'ds_resonance_crystal'
  | 'ds_void_orb'
  | 'ds_ship_fire'
  | 'ds_spine_plate'
  | 'ds_scorched_pit';

export interface DsBossMeta {
  id: Exclude<DsBossId, 'kohcrom'>;
  name: string;
  title: string;
  accent: string;
  signature: string;
}

export const DS_BOSSES_META: DsBossMeta[] = [
  {
    id: 'morchok',
    name: '莫卓克',
    title: '一号 · 玄武熔岩大地巨人',
    accent: '#f97316',
    signature:
      '巍峨敦实玄武黑岩层巨躯 · 细碎火山灰与嶙峋锋利棱角 · 密布龟裂与崩裂岩壳外露熔岩核 · 蜿蜒游走橘红熔岩纹路与冷却深色硬壳 · 岩层接触渗出滚烫岩浆 · 裂隙汇聚灼热橙红熔岩光眼 · 粗壮岩柱巨肢厚重脚掌踩踏碎石 · 持续热浪与岩块撞击沉闷震响 · 孪生倒影完全一致岩质',
  },
  {
    id: 'zonozz',
    name: '督军佐诺兹',
    title: '二号 · 克拉西斯督军',
    accent: '#c084fc',
    signature:
      '巨型深紫暗蓝灰黑无面战将 · 厚重甲壳与尖锐棘刺 · 甲缝浑浊虚空软泥 · 墨色垂触须与幽绿复眼 · 浅黄褐褶皱胸腹与小触须 · 腐蚀节肢螯钳/关节黏液/踏地发黑软泥与浓稠暗紫虚空雾气',
  },
  {
    id: 'yorsahj',
    name: '不眠的约萨希',
    title: '三号 · 无面畸变者',
    accent: '#c084fc',
    signature:
      '暗褐腐朽湿黏罩袍浸透灰紫淤泥 · 衣摆垂挂干瘪古神脏器残片 · 肩头盘绕粗壮扭曲紫触须 · 阿凡达风宽额收颌轮廓与斜展尖耳/晶白光缝 · 颌下软滑触手与紫黑黏膜螯肢 · 腐蚀流光与虚空薄雾',
  },
  {
    id: 'hagara',
    name: '缚风者哈甲拉',
    title: '四号 · 霜电萨满女巫',
    accent: '#60a5fa',
    signature:
      '青灰兽人肤质与冰痕电弧灼纹 · 狼首皮质兜帽/外突獠牙/冰蓝竖瞳与风暴扬起长发 · 紫蓝镶边焦损结冰法袍与狼型尖刺肩甲 · 暗铁链垂冰晶坠与指尖蓝白电弧 · 周身浮冰晶碎棱/地面凝冰纹与分叉闪电',
  },
  {
    id: 'ultraxion',
    name: '奥卓克希昂',
    title: '五号 · 古神腐化虚空巨龙',
    accent: '#94a3b8',
    signature:
      '锻黑陨铁暗灰幽黑龙躯 · 扭曲褶皱与深沉虚空微光 · 剥落甲层下浮动浑浊暗影软泥 · 狭长龙头银白冷冽竖瞳裹暗紫光晕 · 颌部蠕动触须无常规唇齿 · 扁平尖锐背脊棘刺 · 半透灰黑虚空脉络翼膜与消融雾化翼缘 · 粗壮四肢与灰蓝幽光爪尖 · 修长分节长尾散虚无烟絮 · 周身浓稠暗影无熔岩热浪',
  },
  {
    id: 'blackhorn',
    name: '战争领主黑角',
    title: '六号 · 龙喉海盗统帅',
    accent: '#f97316',
    signature:
      '深灰粗厚兽皮与巨型黑牛颅骨头冠 · 撞击凹痕/灼烧焦斑/橙红竖瞳与獠牙骨饰 · 沉暗斧劈肩甲/暗红血渍/铁索与黄铜徽牌 · 粗厚兽皮握柄巨型双刃阔斧 · 干裂皮护胫/破烂深灰披风与宽大蹄爪',
  },
  {
    id: 'spine',
    name: '死亡之翼的背脊',
    title: '七号 · 源质装甲龙背',
    accent: '#ef4444',
    signature: '厚重铆钉源质装甲板 · 翻涌熔岩裂缝与沸腾血浆核 · 施法装甲掀裂迸发炽白岩浆',
  },
  {
    id: 'madness',
    name: '死亡之翼的疯狂',
    title: '八号 · 崩毁灭世巨龙',
    accent: '#ef4444',
    signature:
      '焦黑开裂龙鳞与元素铆接板甲 · 锈蚀铆钉/熔蚀甲面/暗红受热底色 · 赤红狂暴竖瞳与崩裂巨齿 · 半残熔岩翼/赤红利爪/带棘分段尾喷火絮 · 震颤溢黑烟与跳动岩浆光晕',
  },
];

export interface DsAddMeta {
  id: DsAddId;
  name: string;
  role: string;
  accent: string;
  signature: string;
}

export const DS_ADDS_META: DsAddMeta[] = [
  {
    id: 'TWILIGHT_DRAKONID',
    name: '暮光狂热龙人',
    role: '团本小怪',
    accent: '#ef4444',
    signature:
      '暗紫黑硬质龟裂龙鳞与冷光 · 鳞缝冷灰霜雾与四肢黑雾游走 · 刀锋弯棘与前倾蓄势 · 低伏狭长龙头/余烬红竖瞳/涎液触须/紫黑烟 · 半透蓝紫脉络翼膜 · 暗金锤纹暮光布条/旧皮绳/锈蚀护符/亮痕旧铁护片/微卷黑爪 · 分节长尾与尾尖黑紫火团',
  },
  {
    id: 'LAVA_DRAKE',
    name: '炽热熔岩幼龙',
    role: '团本小怪',
    accent: '#fb923c',
    signature: '焦黑玄武岩鳞甲与龟裂 · 短钝熔浆角与琥珀竖瞳 · 口鼻淡白烟缕与背脊短棘 · 翼膜岩浆脉络与赤红爪尖 · 腹透火光与尾尖浮动熔浆 · 热浪及滴落凝渣',
  },
  {
    id: 'yorsahj_blood',
    name: '六色软泥血滴',
    role: '约萨希召唤',
    accent: '#4ade80',
    signature: '古神腐蚀软泥球 · 红绿黄蓝紫黑六色流转与毒泡',
  },
  {
    id: 'ice_tomb',
    name: '冰霜之墓',
    role: '哈甲拉召唤',
    accent: '#38bdf8',
    signature: '覆冰开裂石墓 · 开裂墓盖与石碑 · 霜壳冰棱 · 缝隙淡蓝冷光与积雪雾气',
  },
  {
    id: 'conduit_crystal',
    name: '传导水晶',
    role: '哈甲拉召唤',
    accent: '#22d3ee',
    signature: '细长多面冰系能量水晶 · 内部冰雾冷光沿纹路传导 · 冻结冰层与漂浮冰晶',
  },
  {
    id: 'corruption_tentacle',
    name: '腐蚀触须',
    role: '背脊召唤',
    accent: '#c084fc',
    signature: '紫黑古神腐蚀触须 · 扭动触须节段与腐化紫焰尖端',
  },
  {
    id: 'hideous_amalgamation',
    name: '丑陋的融合怪',
    role: '背脊召唤',
    accent: '#ef4444',
    signature: '熔岩黑曜臃肿融合怪 · 赤红熔核与发光眼点',
  },
  {
    id: 'elementium_tentacle',
    name: '四肢触角',
    role: '疯狂召唤',
    accent: '#f59e0b',
    signature: '熔岩黑曜巨爪触角 · 烈焰裂纹与炽亮尖端',
  },
  {
    id: 'elementium_arrow',
    name: '源质箭',
    role: '疯狂召唤',
    accent: '#fb923c',
    signature: '拖尾炽热源质陨石箭 · 疾速俯冲轨迹与高热核心',
  },
];

export interface DsPropMeta {
  id: DsPropId;
  name: string;
  category: string;
  accent: string;
  signature: string;
}

export const DS_PROPS_META: DsPropMeta[] = [
  {
    id: 'ds_pillar',
    name: '碎石柱',
    category: '莫卓克地形',
    accent: '#9ca3af',
    signature: '青灰暗褐亡灵遗迹断裂倾斜碎石柱、裂纹凹坑与周围碎石残骨',
  },
  {
    id: 'ds_resonance_crystal',
    name: '共鸣水晶',
    category: '莫卓克地形',
    accent: '#38bdf8',
    signature: '脉动蓝晶共鸣分摊点与灵能光辉',
  },
  {
    id: 'ds_void_orb',
    name: '崩解之球',
    category: '佐诺兹机制',
    accent: '#c084fc',
    signature: '暗紫幽绿黑灰浮空崩解球 · 腐朽灵光旋转 · 幽魂面纱与碎骨崩解波纹',
  },
  {
    id: 'ds_ship_fire',
    name: '飞艇火区',
    category: '黑角机制',
    accent: '#fb923c',
    signature: '焦黑枯木棕亮橙烟青灰飞艇残骸火区 · 断裂骨架/帆布燃烧与浓烟火星',
  },
  {
    id: 'ds_spine_plate',
    name: '龙背装甲',
    category: '背脊地形',
    accent: '#fb923c',
    signature:
      '暗金属灰熔岩橙红焦黑分段龙背装甲 · 粗大锈蚀铆钉/熔蚀砸痕/沟槽流熔岩/翘边与背脊棘刺 · 裂隙肌肉与黑烟热浪',
  },
  {
    id: 'ds_scorched_pit',
    name: '灼热坑',
    category: '疯狂地形',
    accent: '#ef4444',
    signature:
      '炭黑橘红浅灰塌陷灼热坑 · 酥脆裂沿/凝固硬壳黑矿渣/翻滚回旋熔浆 · 热浪白烟与气泡火星',
  },
];

export interface DsBossDrawOpts {
  bossId: DsBossId;
  rad: number;
  action: PixelAction;
  timeMs: number;
  layers?: Partial<PixelLayerFlags>;
  scale?: number;
  showTwin?: boolean;
}

/** 渲染巨龙之魂首领（88×104 细颗粒多阶像素纸娃娃：莫卓克 & 孪生倒影克卓莫） */
export function renderDsBossPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: DsBossDrawOpts
) {
  const layers: PixelLayerFlags = { ...DEFAULT_PIXEL_LAYERS, ...opts.layers };
  const isKohcrom = opts.bossId === 'kohcrom';
  const isZonozz = opts.bossId === 'zonozz';
  const accentMap: Record<DsBossId, string> = {
    morchok: '#fb923c',
    kohcrom: '#f97316',
    zonozz: '#c084fc',
    yorsahj: '#38bdf8',
    hagara: '#60a5fa',
    ultraxion: '#a855f7',
    blackhorn: '#f97316',
    spine: '#ef4444',
    madness: '#f59e0b',
  };
  const accent = accentMap[opts.bossId];
  const { pose, cos, sin, isBack } = getContinuousPose(opts.rad);

  const moving = opts.action === 'move';
  const casting = opts.action === 'cast';
  const hitting = opts.action === 'hit';
  const stepPhase = moving ? Math.sin(opts.timeMs * 0.011) : 0;
  const stompPulse = casting ? Math.abs(Math.sin(opts.timeMs * 0.014)) : Math.abs(stepPhase);
  const bob = moving
    ? -Math.abs(Math.round(stepPhase * 2.2))
    : casting
      ? -Math.round(stompPulse * 3)
      : Math.round(Math.sin(opts.timeMs * 0.004) * 1.2);
  const scale = opts.scale ?? 1.45;

  if (layers.ring) {
    drawFacingRing2D(
      ctx,
      cx,
      cy + 41 * scale,
      36 * scale,
      14.5 * scale,
      opts.rad,
      accent,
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
    namespace: 'ds_boss',
    modelId: opts.bossId,
    modelVersion: 'ds-boss-v2',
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
      const stepPhaseB = moving ? Math.sin(bTimeMs * 0.011) : 0;
      const stompPulseB = casting ? Math.abs(Math.sin(bTimeMs * 0.014)) : Math.abs(stepPhaseB);
      const bobB = moving
        ? -Math.abs(Math.round(stepPhaseB * 2.2))
        : casting
          ? -Math.round(stompPulseB * 3)
          : Math.round(Math.sin(bTimeMs * 0.004) * 1.2);
      const stepPhase = stepPhaseB;
      const stompPulse = stompPulseB;
      const bob = bobB;
      void stompPulse;

      if (layers.shadow) {
        const sb = makePixBuf(W, H);
        sb.ellipse(midX, 95, 25, 7.2, 'rgba(0,0,0,0.42)');
        if (isZonozz) {
          // 脚步落地处发黑虚空软泥渍与深邃泥潭
          const lStep = Math.round(Math.sin(bTimeMs * 0.011) * 4);
          sb.ellipse(midX, 95, 31, 9.2, 'rgba(8, 4, 16, 0.84)');
          sb.ellipse(midX - 11 + lStep, 96, 10, 3.6, '#090612');
          sb.ellipse(midX + 11 - lStep, 96, 10, 3.6, '#090612');
          sb.px(midX - 16, 94, '#1e1035');
          sb.px(midX + 16, 94, '#1e1035');
          sb.px(midX - 4, 97, '#090612');
          sb.px(midX + 5, 97, '#090612');
        }
        octx.drawImage(sb.canvas, 0, 0);
      }

      const b = makePixBuf(W, H);
      const ex = pose.eyeBiasX * 1.1;

  if (isZonozz) {
    // 督军佐诺兹：巨型克拉西斯无面战将 · 庞大敦实 · 深紫主色 + 暗蓝与灰黑辅色 · 哑光壳质光泽 · 背甲/肩甲尖锐棘刺 · 甲缝浑浊虚空软泥 · 无脸垂落墨色粗触须与幽绿荧光复眼 · 浅黄褐褶皱胸腹与蠕动小触须 · 巨大锋利节肢螯钳带腐蚀痕 · 关节渗粘稠暗影黏液 · 脚步落地发黑软泥 · 周身浓稠暗紫虚空雾气
    const shellHi = '#4338ca'; // 暗蓝甲壳哑光高光
    const shellMain = '#3b1d5e'; // 深紫主色外骨骼
    const shellMid = '#24123d'; // 深紫暗部
    const shellDark = '#18181b'; // 灰黑辅色甲壳暗面
    const oozeDark = '#18181b'; // 浑浊虚空软泥深色
    const oozeMid = '#3f3f46'; // 浑浊灰黑软泥层
    const oozeVoid = '#7e22ce'; // 虚空软泥暗紫渗光
    const fleshHi = '#d6b88c'; // 浅黄褐胸腹高光
    const fleshMain = '#b59363'; // 浅黄褐胸腹主色
    const fleshFold = '#7c5d37'; // 胸腹褶皱沟壑
    const tentacleDark = '#090710'; // 墨色粗触须
    const tentacleMid = '#1e1633'; // 墨紫触须层次
    const eyeColorCycle = (opts.timeMs % 6000) / 6000;
    const isEyeColorShifted = eyeColorCycle >= 0.45 && eyeColorCycle < 0.55;
    const eyeGlow = isEyeColorShifted ? '#e879f9' : '#4ade80'; // 90% 幽绿荧光复眼，10% 时间切换为虚空紫粉变色
    const eyeBright = isEyeColorShifted ? '#fdf4ff' : '#dcfce7'; // 复眼亮芯
    const wriggle = Math.round(Math.sin(opts.timeMs * 0.0085) * 1.6);
    const oozePulse = Math.round(Math.cos(opts.timeMs * 0.0075) * 1.3);

    // 脚底发黑软泥溅渍与周身浓稠暗紫色虚空雾气
    const drawZonozzVoidMist = () => {
      const m1 = Math.round(Math.sin(opts.timeMs * 0.005) * 2.5);
      const m2 = Math.round(Math.cos(opts.timeMs * 0.006) * 2.2);
      b.ellipse(midX - 22 + m1, 56 + bob * 0.5, 8, 6, 'rgba(88, 28, 135, 0.34)');
      b.ellipse(midX + 22 - m1, 54 + bob * 0.5, 8, 6, 'rgba(88, 28, 135, 0.34)');
      b.ellipse(midX, 34 + bob + m2, 16, 7, 'rgba(59, 7, 100, 0.28)');
      b.ellipse(midX - 16, 78 + m2, 9, 5, 'rgba(76, 29, 149, 0.32)');
      b.ellipse(midX + 16, 78 - m2, 9, 5, 'rgba(76, 29, 149, 0.32)');
      b.px(midX - 24 + m1, 44 + bob, '#c084fc');
      b.px(midX + 24 - m1, 46 + bob, '#a855f7');
      b.px(midX - 18, 66 + bob + m2, '#9333ea');
      b.px(midX + 19, 64 + bob - m2, '#9333ea');
      // 脚步落地处发黑软泥块与溅点
      const drip = Math.floor((opts.timeMs / 130) % 4);
      b.ellipse(midX - 10, 92, 6, 2.2, '#090612');
      b.ellipse(midX + 10, 92, 6, 2.2, '#090612');
      b.px(midX - 13, 91 - (drip % 2), '#18181b');
      b.px(midX + 13, 91 - ((drip + 1) % 2), '#18181b');
    };

    const drawZonozzBody = () => {
      if (!layers.body) return;
      const walkCycle = opts.timeMs * 0.0125;
      const walkPhase = moving ? Math.sin(walkCycle) : 0;
      const stride = moving ? Math.round(walkPhase * 5.2) : 0;
      const legSpread = Math.round(8.6 * (1 - pose.sideFactor * 0.55));
      const lx = midX - legSpread - 4 + Math.round(stride * (0.45 + pose.sideFactor * 0.55));
      const rx = midX + legSpread - 4 - Math.round(stride * (0.45 + pose.sideFactor * 0.55));

      // 粗壮敦实的节肢/甲壳巨肢 + 关节渗出粘稠暗影黏液（仅移动时迈步抬足与左右摆动，代步呼吸/待机时稳立）
      for (const [idx, [bx, side]] of (
        [
          [lx, -1],
          [rx, 1],
        ] as const
      ).entries()) {
        const legPhase = moving ? (idx === 0 ? Math.cos(walkCycle) : -Math.cos(walkCycle)) : 0;
        const lift = moving ? Math.round(Math.min(0, legPhase * 4.2)) : 0;
        const footStepX = moving ? Math.round((idx === 0 ? walkPhase : -walkPhase) * 3.2) : 0;
        const ly = Math.round(74 + lift);
        const legH = Math.max(14, 18 + lift);
        b.rect(bx, ly, 9, legH, shellMain);
        b.rect(bx, ly, 3, legH, shellHi); // 哑光壳质暗蓝反光带
        b.rect(bx + 6, ly, 3, legH, shellDark); // 灰黑壳质暗边
        // 肢体关节处不断渗出粘稠暗影黏液
        b.rect(bx + 1, ly + 4 + oozePulse, 6, 2, oozeDark);
        b.px(bx + 2, ly + 5 + oozePulse, oozeVoid);
        b.px(bx + 5, ly + 9, oozeMid);
        b.line(bx + 4, ly + 10, bx + 4, ly + 13 + (oozePulse > 0 ? 1 : 0), oozeDark, 1);
        // 厚实宽大节肢足随迈步抬起/摆动 + 落地发黑软泥
        const footX = bx + footStepX;
        const footY = ly + 14;
        b.rect(footX - 2, footY, 13, 6, shellMid);
        b.hline(footX - 2, footX + 10, footY, shellHi);
        b.hline(footX - 2, footX + 10, footY + 5, tentacleDark);
        b.px(footX + (side < 0 ? -2 : 11), footY + 3, '#090612');
        b.px(footX + (side < 0 ? -1 : 10), footY + 1, oozeVoid);
        if (lift < -1) {
          b.px(footX + (footStepX >= 0 ? 11 : -2), footY + 4, '#c084fc');
        }

        const dripOff = Math.round(Math.sin(opts.timeMs * 0.016 + side) * 2.5);
        b.rect(footX + side * 7 + dripOff, 91 - Math.abs(dripOff), 3, 2, '#090612');
        b.px(footX + side * 9 - dripOff, 89, oozeVoid);
        b.px(footX + side * 5, 93, oozeMid);
      }

      // 庞大敦实躯干：深紫主色 + 暗蓝与灰黑哑光壳质甲壳 + 丛生尖锐棘刺
      const bw = Math.round(31 * pose.shoulderScale);
      const bLeft = Math.round(midX - bw / 2);
      const by = 40 + bob;
      b.rect(bLeft, by, bw, 35, shellMain);
      b.rect(bLeft, by, 5, 35, shellHi); // 暗蓝哑光光泽带
      b.rect(bLeft + 5, by, 3, 35, shellMid);
      b.rect(bLeft + bw - 6, by, 6, 35, shellDark); // 灰黑甲壳暗侧
      // 甲壳表层哑光壳质光泽点
      b.hline(bLeft + 1, bLeft + 4, by + 5, '#6366f1');
      b.hline(bLeft + 1, bLeft + 3, by + 16, '#6366f1');
      b.px(bLeft + 2, by + 25, '#818cf8');

      // 背甲与体侧丛生尖锐棘刺（尖端锋利）
      b.line(bLeft + 1, by + 1, bLeft - 6, by - 6, shellHi, 2);
      b.px(bLeft - 7, by - 7, '#e0e7ff');
      b.line(bLeft + bw - 2, by + 1, bLeft + bw + 5, by - 6, shellMid, 2);
      b.px(bLeft + bw + 6, by - 7, '#c4b5fd');
      b.line(bLeft + 6, by, bLeft + 4, by - 5, '#a5b4fc', 2);
      b.line(bLeft + bw - 7, by, bLeft + bw - 5, by - 5, '#818cf8', 2);

      // 甲缝流淌的浑浊虚空软泥
      b.hline(bLeft + 2, bLeft + bw - 2, by + 6, oozeDark);
      b.rect(bLeft + 3, by + 7 + oozePulse, 4, 2, oozeMid);
      b.px(bLeft + 4, by + 8 + oozePulse, oozeVoid);
      b.rect(bLeft + bw - 7, by + 7 - oozePulse, 4, 2, oozeDark);
      b.px(bLeft + Math.round(bw * 0.5), by + 6, oozeVoid);
      b.line(bLeft + 8, by + 6, bLeft + 8, by + 10 + Math.abs(oozePulse), oozeDark, 1);

      if (!isBack) {
        const fx = Math.round(midX + cos * 5);
        // 胸腹中央“滚筒洗衣机”视窗：圆筒外框 + 内部物体被高速/翻滚甩动
        const drumX = fx;
        const drumY = by + 17;
        const drumR = 7.4;
        const spinAngle = opts.timeMs * 0.022;
        const spinCos = Math.cos(spinAngle);
        const spinSin = Math.sin(spinAngle);
        const tumbleX = Math.round(spinCos * 3.6);
        const tumbleY = Math.round(spinSin * 3.6);
        const secondAngle = spinAngle + Math.PI * 1.15;
        const tumble2X = Math.round(Math.cos(secondAngle) * 3.2);
        const tumble2Y = Math.round(Math.sin(secondAngle) * 3.2);

        b.ellipse(drumX, drumY, drumR + 1.2, drumR + 1.2, shellDark);
        b.ellipse(drumX, drumY, drumR, drumR, '#1e1b2e');
        b.ellipse(drumX, drumY, drumR - 1.4, drumR - 1.4, '#0f172a');

        // 滚筒内壁旋转叶片/水流弧线
        for (let bIdx = 0; bIdx < 3; bIdx++) {
          const ba = spinAngle + (bIdx * Math.PI * 2) / 3;
          const bx = Math.round(drumX + Math.cos(ba) * 4.4);
          const by2 = Math.round(drumY + Math.sin(ba) * 4.4);
          b.px(bx, by2, bIdx === 0 ? eyeGlow : '#94a3b8');
        }

        // 桶内被甩动的两个团状物（触须/软泥团）随圆周翻滚甩动
        b.ellipse(drumX + tumbleX, drumY + tumbleY, 2.8, 2.2, fleshMain);
        b.px(drumX + tumbleX, drumY + tumbleY, fleshHi);
        b.px(drumX + tumbleX + Math.round(spinSin * 2), drumY + tumbleY - Math.round(spinCos * 2), oozeVoid);

        b.ellipse(drumX + tumble2X, drumY + tumble2Y, 2.3, 2.0, tentacleMid);
        b.px(drumX + tumble2X, drumY + tumble2Y, '#c084fc');

        // 洗衣机玻璃视窗弧面反光
        b.line(drumX - 4, drumY - 4, drumX - 1, drumY - 6, '#e2e8f0', 1);
        b.px(drumX - 4, drumY - 3, '#ffffff');

        // 洗衣机面板海尔兄弟双子剪影图标（放大2倍，一高一矮 / 黑发卷发 + 蓝色短裤）
        const hbX = drumX;
        const hbY = Math.round(by + 17 + drumR + 4.5);
        const hbScale = 2;
        const drawHbBlock = (dx: number, dy: number, color: string) => {
          b.rect(hbX + dx * hbScale, hbY + dy * hbScale, hbScale, hbScale, color);
        };
        // 左边哥哥（偏高，深黑卷发头 + 肤色脸与小身躯 + 蓝短裤）
        drawHbBlock(-3, -3, '#18181b');
        drawHbBlock(-3, -2, '#f5cfb2');
        drawHbBlock(-3, -1, '#f5cfb2');
        drawHbBlock(-3, 0, '#2563eb');
        // 右边弟弟（稍矮，深黑短发头 + 肤色脸与小身躯 + 蓝短裤）
        drawHbBlock(2, -2, '#18181b');
        drawHbBlock(2, -1, '#f5cfb2');
        drawHbBlock(2, 0, '#2563eb');
      } else {
        // 厚重深紫暗蓝灰黑背甲脊与丛生尖锐棘刺、虚空软泥流淌
        const bxMid = Math.round(midX - cos * 3);
        b.rect(bxMid - 5, by + 2, 10, 29, shellDark);
        b.rect(bxMid - 3, by + 3, 6, 27, shellMain);
        b.rect(bxMid - 2, by + 4, 2, 25, shellHi);
        for (const syOff of [6, 13, 20, 26]) {
          b.line(bxMid - 4, by + syOff, bxMid - 9, by + syOff - 5, '#c7d2fe', 2);
          b.line(bxMid + 4, by + syOff, bxMid + 9, by + syOff - 5, '#a5b4fc', 2);
        }
        b.line(bxMid, by + 5, bxMid, by + 28, oozeDark, 1);
        b.px(bxMid, by + 15, oozeVoid);
      }

      // 双臂化为巨大锋利节肢螯钳：边缘带腐蚀痕迹，关节不断渗出粘稠暗影黏液
      const clawSwing = casting ? -8 : moving ? Math.round(stepPhase * 3) : wriggle;
      const lArmX = bLeft - 9;
      const rArmX = bLeft + bw + 1;
      const lArmY = 43 + bob + clawSwing;
      const rArmY = 43 + bob - clawSwing;

      // 左节肢臂 + 关节暗影黏液 + 巨螯
      b.rect(lArmX, lArmY, 8, 13, shellMain);
      b.rect(lArmX, lArmY, 3, 13, shellHi);
      b.rect(lArmX + 5, lArmY, 3, 13, shellDark);
      b.rect(lArmX + 2, lArmY + 10, 5, 3, oozeDark); // 关节渗出粘稠暗影黏液
      b.px(lArmX + 4, lArmY + 12 + (oozePulse > 0 ? 1 : 0), oozeVoid);
      // 左螯钳锋利刃缘与腐蚀坑痕
      b.rect(lArmX - 6, lArmY + 11, 11, 5, shellMid);
      b.hline(lArmX - 7, lArmX + 4, lArmY + 11, '#ddd6fe');
      b.rect(lArmX - 5, lArmY + 17, 9, 4, shellDark);
      b.hline(lArmX - 6, lArmX + 3, lArmY + 20, '#c4b5fd');
      b.px(lArmX - 4, lArmY + 12, '#3f6212'); // 腐蚀痕迹
      b.px(lArmX - 2, lArmY + 14, oozeDark);
      b.px(lArmX - 2, lArmY + 18, oozeVoid);

      // 右节肢臂 + 关节暗影黏液 + 巨螯
      b.rect(rArmX, rArmY, 8, 13, shellDark);
      b.rect(rArmX, rArmY, 2, 13, shellHi);
      b.rect(rArmX + 1, rArmY + 10, 5, 3, oozeDark);
      b.px(rArmX + 3, rArmY + 12 - (oozePulse > 0 ? 1 : 0), oozeVoid);
      b.rect(rArmX - 2, rArmY + 11, 11, 5, shellMain);
      b.hline(rArmX - 2, rArmX + 9, rArmY + 11, '#ddd6fe');
      b.rect(rArmX - 1, rArmY + 17, 9, 4, shellDark);
      b.hline(rArmX - 2, rArmX + 7, rArmY + 20, '#c4b5fd');
      b.px(rArmX + 4, rArmY + 12, '#3f6212'); // 腐蚀痕迹
      b.px(rArmX + 1, rArmY + 14, oozeDark);
      b.px(rArmX + 2, rArmY + 18, oozeVoid);

      // 肩甲丛生尖锐棘刺 + 哑光壳质光泽 + 虚空软泥渗液
      const ls = 1 - cos * 0.14;
      const rs = 1 + cos * 0.14;
      for (const [sx, sc, side] of [
        [bLeft - 4, ls, -1],
        [bLeft + bw + 4, rs, 1],
      ] as const) {
        const sy = 40 + bob + (side < 0 ? clawSwing * 0.45 : -clawSwing * 0.45);
        b.ellipse(sx, sy, 9.8 * sc, 7.5, shellDark);
        b.ellipse(sx, sy - 1, 8.0 * sc, 5.8, shellMain);
        b.ellipse(sx - side * 1.5, sy - 2, 5.4 * sc, 3.4, shellHi);
        b.px(sx - side * 2, sy - 3, '#a5b4fc');
        // 尖锐锋利棘刺群
        b.line(sx + side * 4, sy - 4, sx + side * 10, sy - 11, '#e0e7ff', 2);
        b.px(sx + side * 10, sy - 11, '#ffffff');
        b.line(sx - side * 1, sy - 5, sx - side * 3, sy - 12, '#c7d2fe', 2);
        b.line(sx + side * 6, sy + 1, sx + side * 12, sy - 2, '#a5b4fc', 1);
        // 肩甲缝隙浑浊软泥
        b.px(sx + side * 2, sy + 1, oozeDark);
        b.px(sx + side * 3, sy + 2, oozeMid);
        b.px(sx, sy + 2, oozeVoid);
      }
    };

    const drawZonozzHead = () => {
      if (!layers.head) return;
      const hy = bob;
      // 头部没有人脸的无面外骨骼轮廓
      b.ellipse(midX, 26 + hy, 11.8, 9.8, shellMain);
      b.ellipse(midX - 2, 23 + hy, 8.5, 6.8, shellHi);
      b.ellipse(midX + 3, 28 + hy, 8.2, 7.0, shellDark);
      // 头顶尖锐棘刺与软泥缝隙
      b.line(midX - 5, 17 + hy, midX - 9, 11 + hy, '#c7d2fe', 2);
      b.line(midX + 5, 17 + hy, midX + 9, 11 + hy, '#a5b4fc', 2);
      b.px(midX, 17 + hy, oozeVoid);

      if (pose.faceAlpha > 0.08) {
        // 两枚幽绿荧光复眼藏在丛生触须之间
        b.rect(midX - 6 + ex, 22 + hy, 4, 4, tentacleDark);
        b.rect(midX + 2 + ex, 22 + hy, 4, 4, tentacleDark);
        b.rect(midX - 5 + ex, 23 + hy, 3, 2, eyeGlow);
        b.rect(midX + 2 + ex, 23 + hy, 3, 2, eyeGlow);
        b.px(midX - 5 + ex, 23 + hy, eyeBright);
        b.px(midX + 2 + ex, 23 + hy, eyeBright);

        // 丛生墨色粗触须向前垂落
        b.line(midX - 7 + ex, 25 + hy, midX - 10 + ex + wriggle, 36 + hy, tentacleDark, 3);
        b.line(midX - 3 + ex, 26 + hy, midX - 4 + ex - wriggle, 38 + hy, tentacleMid, 3);
        b.line(midX + 1 + ex, 26 + hy, midX + 2 + ex + wriggle, 38 + hy, tentacleDark, 3);
        b.line(midX + 6 + ex, 25 + hy, midX + 9 + ex - wriggle, 36 + hy, tentacleMid, 3);
        b.px(midX - 10 + ex + wriggle, 37 + hy, oozeVoid);
        b.px(midX + 9 + ex - wriggle, 37 + hy, oozeVoid);
      } else {
        // 背面垂落的墨色粗触须与尖刺
        b.line(midX - 6, 25 + hy, midX - 8 - wriggle, 36 + hy, tentacleDark, 3);
        b.line(midX, 25 + hy, midX + wriggle, 37 + hy, tentacleMid, 3);
        b.line(midX + 6, 25 + hy, midX + 8 + wriggle, 36 + hy, tentacleDark, 3);
      }
    };

    drawZonozzVoidMist();
    if (!isBack) {
      drawZonozzBody();
      drawZonozzHead();
    } else {
      drawZonozzHead();
      drawZonozzBody();
    }

    const outlined = applyPixelOutline(b.canvas, '#07040e');
    octx.drawImage(outlined, 0, 0);

    if (hitting) {
      octx.globalCompositeOperation = 'source-atop';
      octx.fillStyle = 'rgba(216, 180, 254, 0.45)';
      octx.fillRect(0, 0, W, H);
      octx.globalCompositeOperation = 'source-over';
    }

    return spriteCanvas;
  }

  const layersFlag = layers;
  void layersFlag;

  if (opts.bossId === 'yorsahj') {
    // 3号 不眠的约萨希：暗褐腐朽罩袍（哑光湿黏、浸透灰紫淤泥、衣摆垂挂干瘪古神脏器残片）
    // 肩头盘绕粗壮扭曲紫触须 · 头部无面畸变轮廓、正中狭长晶色眼缝浮动淡紫荧光 · 颌下丛生软滑长触手
    // 双臂化为弯曲厚重螯肢（表层覆紫黑滑腻黏膜、关节渗浑浊暗影黏液）· 短粗褶皱灰褐色腐皮下肢踏在软泥上
    // 周身萦绕暗沉虚空薄雾 · 体表融合各色古神血球浮现对应色彩腐蚀流光 · 躯体轮廓缓慢蠕动与细小蠕动物纹 · 触须表层湿润反光
    const t = opts.timeMs;
    const robeMatte = '#42362d';      // 暗褐腐朽罩袍哑光底色
    const robeDamp = '#302620';       // 布料哑光湿黏暗部
    const robeEdge = '#594a3e';       // 布料微弱边缘纹理
    const siltGreyPurple = '#5d5269'; // 浸透罩袍的灰紫淤泥
    const siltSludge = '#271e30';     // 淤泥与软泥深色
    const tentacleBase = '#4c1d95';   // 紫触须深紫基调
    const tentacleMid = '#6d28d9';    // 触须主体
    const tentacleWet = '#d8b4fe';    // 触须表层湿润反光
    const slimeClawDark = '#150b24';  // 螯肢紫黑滑腻黏膜深色
    const slimeClawMid = '#2e1065';   // 螯肢紫黑黏膜主体
    const slimeClawGloss = '#a855f7'; // 螯肢滑腻黏膜反光
    const oozeShadow = '#1a1426';     // 关节渗出的浑浊暗影黏液
    const legRotSkin = '#6e635b';     // 短粗灰褐色腐皮
    const legRotFold = '#3a312c';     // 腐皮褶皱沟壑
    const organDried = '#5c2b35';     // 衣摆干瘪古神脏器残片
    const organDark = '#2d131a';
    const voidMistDark = '#231933';   // 周身暗沉虚空薄雾
    const voidMistSoft = '#3b2c52';
    const eyeCrystal = '#cffafe';     // 正中狭长晶色眼缝
    const eyeVioletGlow = '#e879f9';  // 眼缝浮动的淡紫荧光

    // 六色古神血球融合对应的腐蚀流光色彩（红 / 绿 / 黄 / 蓝 / 紫 / 黑紫）
    const bloodFusionPalette: Array<[string, string]> = [
      ['#ef4444', '#fca5a5'],
      ['#22c55e', '#86efac'],
      ['#eab308', '#fef08a'],
      ['#38bdf8', '#bae6fd'],
      ['#a855f7', '#e9d5ff'],
      ['#7e22ce', '#d8b4fe'],
    ];
    const [corrStream, corrSpark] =
      bloodFusionPalette[Math.floor(t / 560) % bloodFusionPalette.length]!;

    // 躯体轮廓缓慢蠕动与布料/触须节律
    const wriggleX = Math.round(Math.sin(t * 0.0065) * 1.3);
    const wriggleY = Math.round(Math.cos(t * 0.0055) * 1.1);
    const sway = Math.round(Math.sin(t * 0.0085) * 1.8);
    const ripplePhase = Math.floor((t / 160) % 6);

    // 周身萦绕暗沉虚空薄雾
    for (let i = 0; i < 9; i++) {
      const ang = t * 0.0019 + (i / 9) * Math.PI * 2;
      const mx = Math.round(midX + wriggleX * 0.5 + Math.cos(ang) * 25);
      const my = Math.round(52 + bob * 0.4 + Math.sin(ang * 1.25) * 19);
      b.ellipse(mx, my, 4.4, 2.6, i % 2 === 0 ? voidMistDark : voidMistSoft);
      if (i % 3 === 0) {
        b.px(mx + ((ripplePhase + i) % 3) - 1, my - 1, corrStream);
      }
    }

    const drawYorsahjBody = () => {
      if (!layers.body) return;
      const stride = Math.round(stepPhase * 3.0);
      const legSpread = Math.round(7.0 * (1 - pose.sideFactor * 0.5));
      const lx = midX - legSpread - 4 + stride;
      const rx = midX + legSpread - 4 - stride;

      // 短粗下肢，褶皱灰褐色腐皮交替迈步走动、抬脚与前后摆动，踏在软泥之上
      const walkPhase = (t * (moving ? 0.0115 : 0.0068)) % (Math.PI * 2);
      const lStepLift = Math.max(0, Math.sin(walkPhase));
      const rStepLift = Math.max(0, Math.sin(walkPhase + Math.PI));
      const lStepStride = Math.round(Math.cos(walkPhase) * (moving ? 3.6 : 1.4));
      const rStepStride = Math.round(Math.cos(walkPhase + Math.PI) * (moving ? 3.6 : 1.4));
      const walkLx = midX - legSpread - 4 + lStepStride;
      const walkRx = midX + legSpread - 4 + rStepStride;

      for (const [bx, lift, strideOff, side] of [
        [walkLx, Math.round(lStepLift * (moving ? 4.2 : 1.8)), lStepStride, -1],
        [walkRx, Math.round(rStepLift * (moving ? 4.2 : 1.8)), rStepStride, 1],
      ] as const) {
        const ly = 79 + bob - lift;
        const lh = Math.max(9, 12 - Math.round(lift * 0.35));
        b.rect(bx, ly, 8, lh, legRotSkin);
        b.rect(bx + 5, ly, 3, lh, legRotFold);
        // 灰褐色腐皮褶皱
        b.hline(bx, bx + 7, ly + 3, legRotFold);
        b.hline(bx, bx + 6, ly + Math.min(lh - 2, 7), legRotFold);
        b.px(bx + 2, ly + 5, legRotFold);
        // 足底/软泥踏步落点与飞溅腐蚀渗液
        const mudY = 92 - Math.round(lift * 0.45);
        b.ellipse(bx + 4, mudY, 7.0, 3.2, siltSludge);
        b.ellipse(bx + 4, mudY, 4.5, 1.8, siltGreyPurple);
        b.px(bx + side * 2 + 4 + Math.round(strideOff * 0.3), mudY, corrStream);
        if (lift > 1.2) {
          b.px(bx + (strideOff >= 0 ? 8 : -1), ly + lh - 1, corrSpark);
        }
      }

      // 暗褐腐朽罩袍（哑光湿黏布料 + 浸透灰紫淤泥 + 缓慢蠕动轮廓 + 细小蠕动物纹 + 各色古神血球腐蚀流光）
      const bw = Math.round(24 * pose.shoulderScale);
      const bLeft = Math.round(midX + wriggleX * 0.6 - bw / 2);
      const bCenter = midX + Math.round(wriggleX * 0.6);

      for (let y = 41; y <= 82; y++) {
        const prog = (y - 41) / 41;
        const slowWriggle = Math.round(Math.sin(t * 0.007 + y * 0.25) * 1.1);
        const half = Math.max(
          8,
          Math.round(bw * 0.5 + prog * 4.5 + slowWriggle + Math.sin(prog * Math.PI * 2 + stepPhase) * 0.6)
        );
        const ry = y + bob + Math.round(wriggleY * 0.35);

        // 哑光湿黏暗褐腐朽罩袍主体
        b.hline(bCenter - half, bCenter + half, ry, robeMatte);
        b.rect(bCenter - half, ry, 2, 1, robeEdge);
        b.rect(bCenter + half - 2, ry, 2, 1, robeDamp);

        // 浸透灰紫淤泥
        if (y % 4 === 0) {
          b.ellipse(bCenter - Math.round(half * 0.45), ry, 3.2, 1.2, siltGreyPurple);
        }
        if (y % 5 === 1) {
          b.ellipse(bCenter + Math.round(half * 0.45), ry, 3.0, 1.2, siltSludge);
        }
        if (y > 74 && y % 2 === 0) {
          b.hline(bCenter - half + 1, bCenter + half - 1, ry, robeDamp);
        }

        // 表层浮现细小蠕动物纹
        const wormX = bCenter + Math.round(Math.sin(t * 0.009 + y * 0.45) * Math.max(2, half - 3));
        if (y % 3 === 0) {
          b.px(wormX, ry, y % 6 === 0 ? tentacleWet : siltGreyPurple);
        }
      }

      // 衣摆垂挂干瘪古神脏器残片
      for (const [oxOff, oLen, oIdx] of [
        [-8, 7, 0],
        [-2, 9, 1],
        [4, 8, 2],
        [9, 6, 3],
      ] as const) {
        const ox = bCenter + oxOff + Math.round(Math.sin(t * 0.008 + oIdx) * 0.9);
        const oy = 81 + bob;
        b.line(ox, oy, ox + ((oIdx % 2 === 0 ? -1 : 1) * 1), oy + oLen, organDried, 2);
        b.px(ox, oy + Math.floor(oLen * 0.5), organDark);
        b.px(ox + ((oIdx % 2 === 0 ? -1 : 1) * 1), oy + oLen, siltGreyPurple);
      }

      // 体表融合古神血球后浮现对应色彩腐蚀流光
      if (!isBack) {
        const fx = Math.round(bCenter + cos * 4);
        const streamShift = Math.round(Math.sin(t * 0.011) * 1.5);
        b.line(fx - 5, 48 + bob + streamShift, fx + 4, 63 + bob - streamShift, corrStream, 1);
        b.line(fx + 5, 50 + bob - streamShift, fx - 4, 67 + bob + streamShift, corrStream, 1);
        b.line(fx - 2, 56 + bob, fx + 3, 72 + bob, corrStream, 1);
        b.px(fx + streamShift, 54 + bob, corrSpark);
        b.px(fx - streamShift, 62 + bob, corrSpark);
        b.px(fx, 69 + bob, corrSpark);
      }

      // 肩头盘绕粗壮扭曲紫触须（触须表层带湿润反光）
      const ls = 1 - cos * 0.14;
      const rs = 1 + cos * 0.14;
      for (const [sx, sc, side] of [
        [bLeft - 2, ls, -1],
        [bLeft + bw + 2, rs, 1],
      ] as const) {
        const sy = 40 + bob + Math.round(wriggleY * 0.4);
        b.ellipse(sx, sy, 6.8 * sc, 5.2, tentacleBase);
        b.line(sx, sy, sx + side * 6, sy - 9 + sway, tentacleMid, 3);
        b.line(sx + side * 2, sy + 2, sx + side * 8, sy - 3 - sway, tentacleMid, 2);
        // 触须表层湿润反光与腐蚀流光点缀
        b.px(sx + side * 5, sy - 8 + sway, tentacleWet);
        b.px(sx + side * 7, sy - 10 + sway, tentacleWet);
        b.px(sx + side * 7, sy - 3 - sway, tentacleWet);
        b.px(sx + side * 8, sy - 4 - sway, corrStream);
      }

      // 双臂化为弯曲厚重螯肢（表层覆紫黑滑腻黏膜 + 关节渗出浑浊暗影黏液）
      const clawLift = casting ? -8 : moving ? Math.round(stepPhase * 2) : Math.round(Math.sin(t * 0.007) * 1.0);
      const lArmX = bLeft - 8;
      const rArmX = bLeft + bw + 1;
      const lArmY = 45 + bob + clawLift;
      const rArmY = 45 + bob - clawLift;

      // 左侧弯曲厚重螯肢
      b.line(bLeft - 1, 47 + bob + clawLift, lArmX - 2, lArmY + 8, slimeClawMid, 4);
      // 关节渗出浑浊暗影黏液
      b.ellipse(lArmX - 2, lArmY + 6, 3.2, 2.0, oozeShadow);
      b.px(lArmX - 3, lArmY + 8, slimeClawDark);
      b.ellipse(lArmX - 4, lArmY + 13, 6.5, 8.0, slimeClawDark);
      b.ellipse(lArmX - 5, lArmY + 12, 4.5, 5.6, slimeClawMid);
      // 紫黑滑腻黏膜反光与螯钳
      b.px(lArmX - 6, lArmY + 10, slimeClawGloss);
      b.px(lArmX - 5, lArmY + 12, tentacleWet);
      b.line(lArmX - 6, lArmY + 18, lArmX - 9, lArmY + 25, corrStream, 2);
      b.line(lArmX - 1, lArmY + 18, lArmX - 3, lArmY + 24, tentacleMid, 2);

      // 右侧弯曲厚重螯肢
      b.line(bLeft + bw, 47 + bob - clawLift, rArmX + 6, rArmY + 8, slimeClawDark, 4);
      // 关节渗出浑浊暗影黏液
      b.ellipse(rArmX + 5, rArmY + 6, 3.2, 2.0, oozeShadow);
      b.px(rArmX + 6, rArmY + 8, slimeClawDark);
      b.ellipse(rArmX + 7, rArmY + 13, 6.5, 8.0, slimeClawDark);
      b.ellipse(rArmX + 6, rArmY + 12, 4.3, 5.4, slimeClawMid);
      // 紫黑滑腻黏膜反光与螯钳
      b.px(rArmX + 7, rArmY + 10, slimeClawGloss);
      b.px(rArmX + 6, rArmY + 12, tentacleWet);
      b.line(rArmX + 5, rArmY + 18, rArmX + 3, rArmY + 24, corrStream, 2);
      b.line(rArmX + 9, rArmY + 18, rArmX + 11, rArmY + 25, tentacleMid, 2);
    };

    const drawYorsahjHead = () => {
      if (!layers.head) return;
      // 印度式“左右歪头”摆动（Indian head tilt）：以颈部为支点左右侧倾，而非水平平移/转头
      const tiltPhase = t * 0.0135;
      const tiltAngle = Math.sin(tiltPhase) * 0.24 + Math.sin(tiltPhase * 2) * 0.05;
      const sinA = Math.sin(tiltAngle);
      const cosA = Math.cos(tiltAngle);
      const pivotX = midX + wriggleX * 0.4;
      const pivotY = 30 + bob + wriggleY * 0.4;
      const rotHead = (lxOff: number, lyOff: number): [number, number] => [
        Math.round(pivotX + lxOff * cosA - lyOff * sinA),
        Math.round(pivotY + lxOff * sinA + lyOff * cosA),
      ];
      const [hx, hyTop] = rotHead(0, -8);
      const hy = hyTop - 22;
      const headRollPx = Math.round(sinA * 6.5);
      const mucDark = '#140924';     // 暗紫黑阴沟色
      const mucBase = '#2b1347';     // 暗紫主色
      const mucMid = '#4c1d95';      // 紫韵肌理层
      const mucFold = '#1d0d33';     // 纹理褶皱暗部
      const mucBulge = '#6d28d9';    // 肌理隆起微光
      const mucGloss = '#e9d5ff';    // 湿润黏液与生物光斑高光
      const slitCore = '#f0f9ff';    // 晶白光缝核心
      const slitHalo = '#c4b5fd';    // 淡紫幽光外晕

      const earTwitch = Math.round(Math.sin(t * 0.008) * 1.2);
      const pulse = Math.round(Math.sin(t * 0.011) * 0.9);

      // 两侧斜向后扬的纳美/阿凡达式长尖耳轮廓（随左右歪头旋转同步倾斜，保留暗紫/紫光色系与生物质感）
      const [lEarRootX, lEarRootY] = rotHead(-8, -8);
      const [lEarTipX, lEarTipY] = rotHead(-16, -15 + earTwitch);
      b.line(lEarRootX, lEarRootY, lEarTipX, lEarTipY, mucDark, 3);
      b.line(lEarRootX, lEarRootY - 1, lEarTipX + 1, lEarTipY, mucMid, 2);
      b.px(lEarTipX, lEarTipY - 1, mucGloss);

      const [rEarRootX, rEarRootY] = rotHead(8, -8);
      const [rEarTipX, rEarTipY] = rotHead(16, -15 - earTwitch);
      b.line(rEarRootX, rEarRootY, rEarTipX, rEarTipY, mucDark, 3);
      b.line(rEarRootX, rEarRootY - 1, rEarTipX - 1, rEarTipY, mucMid, 2);
      b.px(rEarTipX, rEarTipY - 1, mucGloss);

      // 阿凡达风格头部造型：宽阔额颞、微挺鼻梁与收窄下颌轮廓
      b.ellipse(hx, 22 + hy, 10.2, 8.2, mucDark);
      b.ellipse(hx, 22 + hy, 9.0, 7.2, mucBase);
      b.ellipse(hx - 1.5, 19 + hy, 6.8, 5.0, mucMid);
      // 下颌向内收窄并带轻微生物纹理
      b.ellipse(hx + Math.round(ex * 0.35), 29 + hy, 6.2, 4.4, mucBase);
      b.ellipse(hx + Math.round(ex * 0.35), 30 + hy, 4.4, 3.0, mucFold);

      // 额部与颧颊斑纹/纹理与生物光点（无多余杂色，严格沿用暗紫/紫光/腐蚀流光色系）
      b.hline(hx - 6, hx + 5, 17 + hy, mucFold);
      b.hline(hx - 5, hx + 4, 27 + hy, mucFold);
      b.px(hx - 5, 18 + hy, mucBulge);
      b.px(hx + 5, 18 + hy, mucBulge);
      b.px(hx - 6, 25 + hy, mucGloss);
      b.px(hx + 6, 25 + hy, corrStream);
      b.px(hx, 16 + hy, slitHalo);

      // 颌下丛生软滑短触须（保留湿润反光与暗影渗液）
      for (const [txOff, tLen, tCol] of [
        [-6, 7, mucBase],
        [-3, 9, mucMid],
        [0, 10, mucGloss],
        [3, 9, mucMid],
        [6, 7, mucBase],
      ] as const) {
        const tx = Math.round(hx + txOff + ex * 0.35);
        const wave = Math.round(Math.sin(t * 0.0085 + txOff) * 1.4);
        b.line(tx, 32 + hy, tx + wave, 32 + hy + tLen, tCol, 2);
        b.line(tx, 32 + hy, tx + Math.round(wave * 0.25), 34 + hy, oozeShadow, 1);
        b.px(tx + wave, 32 + hy + tLen, txOff === 0 ? corrStream : mucGloss);
      }

      if (pose.faceAlpha > 0.08) {
        const [eyeCenterX, eyeY] = rotHead(ex * 0.85, -8);
        const eyeShiftX = eyeCenterX - hx;

        // 阿凡达风格横向舒展双眸 + 晶白竖/斜光缝与淡紫幽光（随左右歪头产生高低侧倾差）
        b.rect(hx - 7 + eyeShiftX, eyeY - 1 - headRollPx, 5, 4, mucDark);
        b.rect(hx + 2 + eyeShiftX, eyeY - 1 + headRollPx, 5, 4, mucDark);
        b.hline(hx - 7 + eyeShiftX, hx - 2 + eyeShiftX, eyeY - headRollPx, slitHalo);
        b.hline(hx + 2 + eyeShiftX, hx + 7 + eyeShiftX, eyeY + headRollPx, slitHalo);
        b.rect(hx - 5 + eyeShiftX, eyeY - 1 - headRollPx, 2, 3, slitCore);
        b.rect(hx + 3 + eyeShiftX, eyeY - 1 + headRollPx, 2, 3, slitCore);
        b.px(hx - 5 + eyeShiftX, eyeY - 1 - headRollPx + (pulse > 0 ? 1 : 0), '#ffffff');
        b.px(hx + 4 + eyeShiftX, eyeY - 1 + headRollPx + (pulse > 0 ? 1 : 0), '#ffffff');

        // 鼻梁与鼻翼轮廓（随歪头斜向衔接）
        b.line(hx + eyeShiftX, eyeY + 1, hx + eyeShiftX + headRollPx, eyeY + 5, mucMid, 1);
        b.px(hx - 2 + eyeShiftX + headRollPx, eyeY + 5 - headRollPx, mucFold);
        b.px(hx + 2 + eyeShiftX + headRollPx, eyeY + 5 + headRollPx, mucFold);

        // 下颌微光唇线与腐化光点
        b.hline(hx - 3 + eyeShiftX + headRollPx, hx + 3 + eyeShiftX + headRollPx, 31 + hy, slitHalo);
        b.px(hx + eyeShiftX + headRollPx, 31 + hy, corrSpark);
      }
    };

    if (!isBack) {
      drawYorsahjBody();
      drawYorsahjHead();
    } else {
      drawYorsahjHead();
      drawYorsahjBody();
    }

    const outlined = applyPixelOutline(b.canvas, '#07090f');
    octx.drawImage(outlined, 0, 0);

    if (hitting) {
      octx.globalCompositeOperation = 'source-atop';
      octx.fillStyle = 'rgba(255, 105, 105, 0.45)';
      octx.fillRect(0, 0, W, H);
      octx.globalCompositeOperation = 'source-over';
    }

    return spriteCanvas;
  }

  const flushBossCanvas = () => {
    const outlined = applyPixelOutline(b.canvas, '#07090f');
    octx.drawImage(outlined, 0, 0);

    if (hitting) {
      octx.globalCompositeOperation = 'source-atop';
      octx.fillStyle = 'rgba(255, 105, 105, 0.45)';
      octx.fillRect(0, 0, W, H);
      octx.globalCompositeOperation = 'source-over';
    }

    return spriteCanvas;
  };

  if (opts.bossId === 'hagara') {
    // 4号 缚风者哈甲拉：青灰兽人肤质 · 冰痕与电弧灼纹交错 · 狼首皮质兜帽 · 獠牙向外突出 · 紫蓝镶边法袍（布料焦损、结覆薄冰） · 肩头狼型尖刺肩甲 · 暗铁链垂挂冰晶坠饰 · 指尖跃动细碎蓝白电弧 · 周身浮冰晶碎棱 · 狭长冰蓝竖瞳 · 长发被风暴气流散乱扬起 · 衣料褶皱被狂风拉扯扭曲 · 关节覆薄冰壳 · 裙身图腾被元素力量侵蚀褪色 · 体表交替流转寒霜与雷光 · 地面凝结冰纹 · 偶尔窜出分叉闪电 · 身形被元素之力扭曲 · 皮肤下隐现流动的风暴光丝
    const stormPhase = Math.sin(opts.timeMs * 0.0085);
    const gustWave = Math.cos(opts.timeMs * 0.012);
    const frostArcPulse = 0.5 + 0.5 * Math.sin(opts.timeMs * 0.0095);
    const hWalkCycle = opts.timeMs * 0.0125;
    const hWalkSin = Math.sin(hWalkCycle);
    const hWalkCos = Math.cos(hWalkCycle);
    const stride = Math.round(hWalkSin * 4.8);
    const legSpread = Math.round(6.6 * (1 - pose.sideFactor * 0.52));
    const lx = midX - legSpread - 3 + stride;
    const rx = midX + legSpread - 3 - stride;
    const warpX = Math.round(stormPhase * 1.4);
    const warpY = Math.round(gustWave * 0.9);
    const bx = midX + warpX;
    const by = bob + warpY;
    const spark = Math.floor(opts.timeMs / 95) % 2;
    // 脸部亮度从暗到明再到暗的持续循环（0 -> 1 -> 0 平滑往返）
    const faceCyclePhase = (opts.timeMs % 2800) / 2800;
    const faceDarkness = 0.5 - 0.5 * Math.cos(faceCyclePhase * Math.PI * 2);
    const mixHexColor = (hexA: string, hexB: string, tMix: number): string => {
      const clamped = Math.max(0, Math.min(1, tMix));
      const a = parseInt(hexA.slice(1), 16);
      const bCol = parseInt(hexB.slice(1), 16);
      const rA = (a >> 16) & 255;
      const gA = (a >> 8) & 255;
      const bA = a & 255;
      const rB = (bCol >> 16) & 255;
      const gB = (bCol >> 8) & 255;
      const bB = bCol & 255;
      const r = Math.round(rA + (rB - rA) * clamped);
      const g = Math.round(gA + (gB - gA) * clamped);
      const bl = Math.round(bA + (bB - bA) * clamped);
      return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
    };

    // 地面凝结冰纹与周期性分叉闪电
    if (layers.ring) {
      ctx.save();
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.42 + frostArcPulse * 0.25})`;
      ctx.lineWidth = 1.5;
      const gy = cy + 40 * scale;
      for (const [dx1, dy1, dx2, dy2] of [
        [-28, -4, -8, 4],
        [-14, 7, 12, -5],
        [8, -7, 29, 5],
        [-20, -9, 4, 9],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(cx + dx1 * scale, gy + dy1 * scale);
        ctx.lineTo(cx + dx2 * scale, gy + dy2 * scale);
        ctx.stroke();
      }
      // 偶尔窜出分叉闪电（每 1600ms 周期中的 ~320ms 窗口）
      const boltCycle = opts.timeMs % 1600;
      if (boltCycle < 320) {
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        const sx = cx + (spark ? 18 : -20) * scale;
        const sy = gy - 22 * scale;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 8 * scale, sy + 9 * scale);
        ctx.lineTo(sx - 3 * scale, sy + 16 * scale);
        ctx.lineTo(sx + 10 * scale, sy + 25 * scale);
        ctx.moveTo(sx + 8 * scale, sy + 9 * scale);
        ctx.lineTo(sx + 17 * scale, sy + 13 * scale);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (layers.body) {
      // 双脚交替迈步走动 + 腿部与关节覆薄冰壳 + 青灰兽人肌理
      const footSpecs: Array<[number, number, number, number]> = [
        [lx, Math.round(Math.min(0, hWalkCos * 4.2)), Math.round(hWalkSin * 3.2), -1],
        [rx, Math.round(Math.min(0, -hWalkCos * 4.2)), Math.round(-hWalkSin * 3.2), 1],
      ];
      for (const [legX, lift, footStepX, side] of footSpecs) {
        const legH = Math.max(11, 15 + lift);
        b.rect(legX, 77 + lift, 7, legH, '#52606d');
        b.rect(legX + 1, 78 + lift, 2, Math.max(8, legH - 3), '#7b8794');
        // 关节覆薄冰壳
        b.rect(legX - 1, 79 + lift, 9, 4, '#7dd3fc');
        b.px(legX + 2, 80 + lift, '#e0f2fe');
        // 脚掌随迈步前后错动与抬起
        const footX = legX + footStepX;
        const footY = 89 + lift;
        b.rect(footX - 1, footY, 9, 4, '#334155');
        b.hline(footX - 1, footX + 7, footY, '#38bdf8');
        b.px(footX + (side < 0 ? -1 : 7), footY + 2, '#e0f2fe');
        if (lift < -1) {
          b.px(footX + (footStepX >= 0 ? 8 : -2), footY + 1, '#7dd3fc');
        }
      }

      // 紫蓝镶边法袍裙身：被狂风拉扯扭曲、布料焦损、结覆薄冰、图腾侵蚀褪色
      const windPull = Math.round(gustWave * 3.2);
      for (let y = 57; y <= 85; y++) {
        const t = (y - 57) / 28;
        const half = Math.max(6, Math.round((10.5 + t * 5.8) * pose.shoulderScale));
        const rowShift = bx + Math.round(windPull * t);
        // 狂风拉扯扭曲的紫蓝法袍底色与焦损边
        b.hline(rowShift - half, rowShift + half, y + by, '#1e2952');
        b.rect(rowShift - half, y + by, 3, 1, '#3b82f6');
        b.rect(rowShift + half - 3, y + by, 3, 1, '#4c1d95');
        // 布料焦损黑斑
        if (y === 64 || y === 75) {
          b.rect(rowShift + half - 5, y + by, 4, 2, '#18181b');
          b.px(rowShift + half - 6, y + by, '#ea580c');
        }
        // 裙身结覆薄冰
        if (y === 69 || y === 81) {
          b.hline(rowShift - half + 2, rowShift - 2, y + by, '#7dd3fc');
          b.px(rowShift - half + 3, y + by, '#e0f2fe');
        }
        // 裙身图腾被元素力量侵蚀褪色（断续灰蓝/淡紫纹）
        if (y % 6 === 0) {
          b.px(rowShift - 2, y + by, '#64748b');
          b.px(rowShift + 3, y + by, '#6b7280');
        }
      }

      // 躯干紫蓝镶边法袍 + 皮肤下隐现流动的风暴光丝
      const bw = Math.round(22 * pose.shoulderScale);
      const bLeft = Math.round(bx - bw / 2);
      b.rect(bLeft, 41 + by, bw, 18, '#1e2952');
      b.rect(bLeft, 41 + by, 4, 18, '#3b82f6');
      b.rect(bLeft + bw - 4, 41 + by, 4, 18, '#4c1d95');
      if (!isBack) {
        const fx = Math.round(bx + cos * 4);
        b.rect(fx - 3, 44 + by, 6, 12, '#1d4ed8');
        b.hline(bLeft - 1, bLeft + bw, 56 + by, '#60a5fa');
        // 皮肤/法袍下隐现流动的风暴光丝
        const flow = Math.floor((opts.timeMs / 100) % 7);
        b.line(fx - 2, 45 + by + (flow % 5), fx + 2, 48 + by + ((flow + 2) % 5), '#7dd3fc', 1);
      }

      // 狂风拉扯扭曲的衣料褶皱
      const foldBend = Math.round(stormPhase * 2);
      b.line(bLeft + 3, 45 + by, bLeft + 2 + foldBend, 54 + by, '#0f172a', 1);
      b.line(bLeft + bw - 4, 45 + by, bLeft + bw - 3 + foldBend, 54 + by, '#0f172a', 1);

      // 双臂：青灰兽人肤质 + 冰痕/电弧灼纹 + 关节薄冰 + 指尖蓝白电弧
      const armLift = casting ? -6 : Math.round(stepPhase * 2.2 + gustWave);
      const lHandX = bLeft - 3 + Math.round(gustWave * 1.5);
      const lHandY = 56 + by + armLift;
      const rHandX = bLeft + bw + 3 + Math.round(gustWave * 1.5);
      const rHandY = 56 + by - armLift;

      b.rect(bLeft - 6, 44 + by + armLift, 6, 13, '#64748b'); // 青灰兽人左臂
      b.px(bLeft - 5, 47 + by + armLift, '#7dd3fc'); // 冰痕
      b.rect(bLeft - 6, 49 + by + armLift, 6, 3, '#bae6fd'); // 肘关节薄冰
      b.rect(bLeft + bw, 44 + by - armLift, 6, 13, '#52606d'); // 青灰兽人右臂
      b.px(bLeft + bw + 3, 46 + by - armLift, '#c084fc'); // 电弧灼纹
      b.rect(bLeft + bw, 49 + by - armLift, 6, 3, '#bae6fd');

      // 指尖跃动细碎蓝白电弧
      for (const [hx, hy] of [
        [lHandX, lHandY],
        [rHandX, rHandY],
      ] as const) {
        b.px(hx + (spark ? 2 : -2), hy - 1, '#e0f2fe');
        b.px(hx + (spark ? -1 : 2), hy + 1, '#38bdf8');
        b.px(hx, hy - 2, '#ffffff');
      }

      // 肩头狼型尖刺肩甲 + 暗铁链垂挂冰晶坠饰
      for (const [sx, side] of [
        [bLeft - 4, -1],
        [bLeft + bw + 4, 1],
      ] as const) {
        b.ellipse(sx, 42 + by, 8.2, 5.4, '#273043');
        b.ellipse(sx, 41 + by, 5.5, 3.6, '#3b82f6');
        // 狼型尖刺
        b.line(sx, 38 + by, sx + side * 7, 26 + by + Math.round(gustWave), '#cbd5e1', 3);
        b.line(sx + side * 2, 39 + by, sx + side * 9, 31 + by, '#7dd3fc', 2);
        b.px(sx + side * 7, 25 + by + Math.round(gustWave), '#ffffff');
        // 暗铁链垂挂冰晶坠饰
        b.line(sx + side * 3, 45 + by, sx + side * 4, 52 + by, '#475569', 1);
        b.rect(sx + side * 3, 52 + by, 3, 4, '#38bdf8');
        b.px(sx + side * 4, 56 + by, '#e0f2fe');
      }
    }

    if (layers.head) {
      const hy = by;
      // 长发被风暴气流散乱扬起
      const hairBlow = Math.round(4 + stormPhase * 3);
      const hairDir = cos >= -0.1 ? 1 : -1;
      for (let i = 0; i < 6; i++) {
        const sy = 20 + hy + i * 2;
        b.line(
          bx - hairDir * 7,
          sy,
          bx - hairDir * (14 + hairBlow + (i % 2) * 3),
          sy - 3 + ((i % 3) - 1) * 2 + Math.round(gustWave * 2),
          i % 2 === 0 ? '#60a5fa' : '#94a3b8',
          2
        );
      }

      // 狼首皮质兜帽
      b.ellipse(bx, 25 + hy, 10.8, 9.6, '#334155');
      b.ellipse(bx - 1, 22 + hy, 7.5, 5.5, '#475569');
      // 兜帽狼耳
      b.line(bx - 6, 18 + hy, bx - 11, 10 + hy + Math.round(gustWave), '#475569', 3);
      b.px(bx - 11, 9 + hy + Math.round(gustWave), '#7dd3fc');
      b.line(bx + 6, 18 + hy, bx + 11, 10 + hy + Math.round(gustWave), '#334155', 3);
      b.px(bx + 11, 9 + hy + Math.round(gustWave), '#a855f7');

      // 青灰兽人面部（逐帧重绘，亮度从暗到明再到暗循环）+ 冰痕/电弧灼纹 + 向外突出獠牙 + 狭长冰蓝竖瞳
      const redrawHagaraFaceFrame = () => {
        const fxCenter = bx;
        const fyCenter = 28 + hy;
        const fBase = mixHexColor('#7b8794', '#16161b', faceDarkness);
        const fHi = mixHexColor('#94a3b8', '#25252e', faceDarkness);
        b.ellipse(fxCenter, fyCenter, 9.2, 8.2, fBase);
        b.ellipse(fxCenter - 1.5, fyCenter - 3, 5.5, 4.5, fHi);
        if (faceDarkness > 0.65) {
          b.px(fxCenter - 3, fyCenter + 1, '#09090b');
          b.px(fxCenter + 2, fyCenter + 2, '#09090b');
        }
        // 冰痕与电弧灼纹交错
        b.px(fxCenter - 6, fyCenter - 5, '#7dd3fc');
        b.px(fxCenter + 6, fyCenter - 4, '#c084fc');

        if (pose.faceAlpha > 0.1) {
          // 狭长冰蓝竖瞳
          for (const ox of [-5, 3]) {
            b.rect(fxCenter + ox + ex, fyCenter - 3, 3, 4, '#09090b');
            b.rect(fxCenter + ox + 1 + ex, fyCenter - 3, 1, 4, '#38bdf8');
            b.px(fxCenter + ox + 1 + ex, fyCenter - 2, faceDarkness < 0.35 ? '#ffffff' : '#e0f2fe');
          }
          // 獠牙向外突出
          b.line(fxCenter - 5 + ex, fyCenter + 4, fxCenter - 7 + ex, fyCenter, '#f8fafc', 2);
          b.line(fxCenter + 5 + ex, fyCenter + 4, fxCenter + 7 + ex, fyCenter, '#f8fafc', 2);
          b.px(fxCenter - 7 + ex, fyCenter - 1, '#ffffff');
          b.px(fxCenter + 7 + ex, fyCenter - 1, '#ffffff');
        }
      };
      redrawHagaraFaceFrame();
    }

    // 体表交替流转寒霜与雷光 + 周身浮冰晶碎棱
    if (layers.weapon) {
      const frostMode = frostArcPulse >= 0.5;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + opts.timeMs * 0.0045;
        const sx = Math.round(bx + Math.cos(a) * 23);
        const sy = Math.round(48 + by + Math.sin(a) * 18);
        const isFrostShard = frostMode ? i % 2 === 0 : i % 2 === 1;
        b.rect(sx - 1, sy - 1, 3, 3, isFrostShard ? '#7dd3fc' : '#c084fc');
        b.px(sx, sy, isFrostShard ? '#ffffff' : '#f3e8ff');
      }
      if (casting) {
        // 施法时强化冰雷风暴环绕
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 - opts.timeMs * 0.006;
          b.px(
            Math.round(bx + Math.cos(a) * 29),
            Math.round(50 + by + Math.sin(a) * 14),
            i % 2 === 0 ? '#38bdf8' : '#e879f9'
          );
        }
      }
    }

    return flushBossCanvas();
  }

  if (opts.bossId === 'ultraxion') {
    // 5号 奥卓克希昂：古神腐化的虚空巨龙 · 沉暗死寂 · 无熔岩火光与高温热浪 · 浓稠暗影环绕周身
    const t = opts.timeMs;
    const hover = Math.round(Math.sin(t * 0.0065) * 3.0);
    // 移动状态（moving）下翅膀扇动频率与摆幅加快，待机保持原有沉稳节奏
    const wingFreq = moving ? 0.022 : 0.01;
    const wingAmp = moving ? 7.2 : 5.2;
    const flap = Math.round(Math.sin(t * wingFreq) * wingAmp);
    const drift = Math.floor((t / 140) % 7);
    const voidWave = Math.sin(t * 0.007);
    // 偶尔轻微晃动虚化（沉暗死寂的虚空畸变感）
    const flickerSeed = Math.sin(t * 0.0031) * Math.cos(t * 0.0073);
    const phaseJitterX = flickerSeed > 0.72 ? Math.round(Math.sin(t * 0.09) * 1.4) : 0;
    const phaseJitterY = flickerSeed > 0.72 ? Math.round(Math.cos(t * 0.08) * 1.0) : 0;

    // 色板定义（锻黑陨铁 / 暗灰幽黑 / 虚空灰雾 / 银白冷冽竖瞳与暗紫光晕 / 暗影软泥 / 灰蓝爪光）
    const ironDark = '#121318';       // 幽黑龙躯底色
    const ironPlate = '#23252e';      // 锻黑陨铁鳞甲主色
    const ironMid = '#373b47';        // 暗灰硬质鳞面
    const ironHighlight = '#525869';  // 陨铁冷光边缘
    const voidMistGrey = '#64748b';   // 甲面流淌虚空灰雾
    const voidMistPale = '#94a3b8';   // 稀薄灰白烟絮
    const voidDeepGlow = '#3b245c';   // 深沉虚空微光暗紫
    const voidSubtleGlow = '#6d4aff'; // 深沉虚空微光冷紫
    const oozeDark = '#0b0a10';       // 剥落甲层下浑浊暗影软泥深色
    const oozeSludge = '#272333';     // 暗影软泥浑浊层
    const oozeVoid = '#4c1d95';       // 软泥内暗影脉动
    const eyeSilver = '#f1f5f9';      // 银白冷冽竖瞳
    const eyeCore = '#ffffff';
    const eyeHaloInner = '#a855f7';   // 眼瞳外围暗紫光晕
    const eyeHaloOuter = '#4c1d95';
    const tentacleDark = '#09080d';   // 颌部蠕动触须
    const tentacleMid = '#261c36';
    const wingMembrane = '#171620';   // 宽大半透翼膜
    const wingVeinDark = '#0c0b12';   // 翼膜灰黑虚空脉络
    const wingVeinGrey = '#3f3f52';
    const clawGreyBlue = '#7dd3fc';   // 爪尖泛灰蓝幽光
    const clawBlueDim = '#38bdf8';
    const shadowDense = 'rgba(8, 7, 14, 0.56)';

    if (layers.body) {
      // 周身浓稠暗影环绕（沉暗死寂，无熔岩或高温热浪）
      for (let i = 0; i < 10; i++) {
        const ang = t * 0.0018 + (i / 10) * Math.PI * 2;
        const sx = Math.round(midX + phaseJitterX + Math.cos(ang) * 29);
        const sy = Math.round(52 + hover + phaseJitterY + Math.sin(ang * 1.2) * 23);
        b.ellipse(sx, sy, 5.2, 3.4, shadowDense);
        if (i % 3 === 0) {
          b.px(sx + ((drift + i) % 3) - 1, sy - 1, voidDeepGlow);
        }
      }

      // 强骨骼感半透膜翼：肩胛关节突 -> 折角指骨主梁 -> 三指骨放射骨架 + 翼指间凹弧翼膜与虚空脉络 + 翼缘雾化
      const wx0 = midX + phaseJitterX;
      const wy0 = hover + phaseJitterY;
      const wingSpan = Math.round(29 * (1 - pose.sideFactor * 0.22));
      const shoulderPtX = Math.round(wx0 - cos * 3);
      const shoulderPtY = wy0 + 44;

      for (const side of [-1, 1] as const) {
        const elbowX = shoulderPtX + side * Math.round(wingSpan * 0.42);
        const elbowY = shoulderPtY - 9 + Math.round(flap * 0.45);
        const wristX = shoulderPtX + side * Math.round(wingSpan * 0.78);
        const wristY = shoulderPtY - 22 + flap;
        const finger1X = shoulderPtX + side * wingSpan;
        const finger1Y = shoulderPtY - 28 + flap;
        const finger2X = shoulderPtX + side * Math.round(wingSpan * 0.94);
        const finger2Y = shoulderPtY - 12 + Math.round(flap * 0.75);
        const finger3X = shoulderPtX + side * Math.round(wingSpan * 0.72);
        const finger3Y = shoulderPtY + 4 + Math.round(flap * 0.4);

        // 翼指间凹弧半透膜面与细密虚空脉络（先画膜面，再画锐利骨梁）
        const steps = 10;
        for (let s = 1; s < steps; s++) {
          const u = s / steps;
          const sag = Math.sin(u * Math.PI) * 3.5;
          const xTop = Math.round(elbowX + (finger1X - elbowX) * u);
          const yTop = Math.round(elbowY + (finger1Y - elbowY) * u + sag * 0.5);
          const xMid = Math.round(elbowX + (finger2X - elbowX) * u);
          const yMid = Math.round(elbowY + (finger2Y - elbowY) * u + sag);
          const xBot = Math.round(elbowX + (finger3X - elbowX) * u);
          const yBot = Math.round(elbowY + (finger3Y - elbowY) * u + sag * 0.8);

          b.line(xTop, yTop, xMid, yMid, wingMembrane, 2);
          b.line(xMid, yMid, xBot, yBot, s % 2 === 0 ? wingMembrane : '#13121c', 2);
          if (s === 3 || s === 6) {
            b.px(xMid, yMid, wingVeinGrey);
            b.px(xBot, yBot, wingVeinDark);
          }
        }

        // 三根分明指骨骨架主梁 + 关节节点 + 尖锐骨爪/骨刺
        b.line(elbowX, elbowY, finger1X, finger1Y, ironHighlight, 2);
        b.line(elbowX, elbowY + 1, finger1X, finger1Y + 1, ironDark, 2);
        b.line(elbowX, elbowY, finger2X, finger2Y, ironMid, 2);
        b.line(elbowX, elbowY, finger3X, finger3Y, ironDark, 2);
        b.line(shoulderPtX + side * 6, shoulderPtY, elbowX, elbowY, ironPlate, 3);
        b.line(elbowX, elbowY, wristX, wristY, ironHighlight, 2);

        // 骨节与末端尖刺
        b.px(elbowX, elbowY, '#94a3b8');
        b.px(wristX, wristY, '#cbd5e1');
        b.line(finger1X, finger1Y, finger1X + side * 3, finger1Y - 4, '#cbd5e1', 1);
        b.line(finger2X, finger2Y, finger2X + side * 3, finger2Y - 1, '#94a3b8', 1);
        b.line(finger3X, finger3Y, finger3X + side * 2, finger3Y + 3, '#64748b', 1);

        // 翼缘细碎消融雾化粒子
        for (let i = 0; i < 5; i++) {
          const fy = finger1Y + i * 7 + (drift % 3);
          const fx = finger1X - side * (i % 2) * 2 + side * ((drift + i) % 2);
          b.px(fx, fy, i % 2 === 0 ? voidMistGrey : voidDeepGlow);
        }
      }

      // 修长分节长尾 + 尾梢不断散出丝丝虚无烟絮
      const tailX = midX + phaseJitterX;
      const tailY = 67 + hover + phaseJitterY;
      const seg1X = Math.round(tailX - cos * 6);
      const seg1Y = tailY + 6;
      const seg2X = Math.round(tailX - cos * 11 - sin * 2);
      const seg2Y = tailY + 13;
      const tipX = Math.round(tailX - cos * 15 - sin * 3);
      const tipY = tailY + 20;

      b.line(tailX, tailY, seg1X, seg1Y, ironPlate, 5);
      b.line(seg1X, seg1Y, seg2X, seg2Y, ironMid, 4);
      b.line(seg2X, seg2Y, tipX, tipY, ironDark, 2);
      // 长尾分节环与扁平尾棘
      b.hline(seg1X - 2, seg1X + 2, seg1Y, ironHighlight);
      b.hline(seg2X - 2, seg2X + 2, seg2Y, voidMistGrey);
      b.px(seg1X - 3, seg1Y - 1, ironHighlight);
      b.px(seg2X + 2, seg2Y - 1, ironHighlight);
      // 尾梢不断散出丝丝虚无烟絮
      for (let s = 0; s < 4; s++) {
        const wispX = tipX + Math.round(Math.sin(t * 0.008 + s * 1.4) * (2 + s)) - ((drift + s) % 2);
        const wispY = tipY + s * 2 + (drift % 2);
        b.px(wispX, wispY, s % 2 === 0 ? voidMistPale : voidDeepGlow);
      }

      // 暗灰幽黑龙躯：锻黑陨铁鳞甲 + 扭曲褶皱 + 甲层剥落浮动浑浊暗影软泥 + 虚空灰雾与深沉虚空微光
      const bodyX = midX + phaseJitterX;
      const bodyY = 55 + hover + phaseJitterY;
      b.ellipse(bodyX, bodyY, 15.5, 18.5, ironDark);
      b.ellipse(bodyX - 2, bodyY - 2, 11.5, 13.5, ironPlate);
      b.ellipse(bodyX - 4, bodyY - 4, 6.5, 7.5, ironMid);

      // 鳞面扭曲褶皱与陨铁冷光边缘
      b.line(bodyX - 11, bodyY - 7, bodyX - 4, bodyY - 2, ironHighlight, 1);
      b.line(bodyX + 4, bodyY - 8, bodyX + 11, bodyY - 1, ironPlate, 1);
      b.line(bodyX - 9, bodyY + 4, bodyX - 2, bodyY + 9, ironMid, 1);
      b.line(bodyX + 2, bodyY + 6, bodyX + 9, bodyY + 12, ironDark, 1);

      // 多处甲层剥落，底下浮动浑浊暗影软泥
      const oozeShift = Math.round(voidWave * 1.2);
      b.ellipse(bodyX - 5 + oozeShift, bodyY - 1, 4.2, 3.0, oozeDark);
      b.ellipse(bodyX - 5 + oozeShift, bodyY - 1, 2.6, 1.8, oozeSludge);
      b.px(bodyX - 5 + oozeShift, bodyY - 1, oozeVoid);

      b.ellipse(bodyX + 6 - oozeShift, bodyY + 4, 3.8, 2.8, oozeDark);
      b.ellipse(bodyX + 6 - oozeShift, bodyY + 4, 2.2, 1.5, oozeSludge);
      b.px(bodyX + 6 - oozeShift, bodyY + 4, oozeVoid);

      if (!isBack) {
        b.ellipse(bodyX + Math.round(cos * 3), bodyY + 1, 4.5, 3.4, oozeDark);
        b.ellipse(bodyX + Math.round(cos * 3), bodyY + 1, 2.8, 2.0, oozeSludge);
        b.px(bodyX + Math.round(cos * 3), bodyY + 1, oozeVoid);
      }

      // 甲面流淌虚空灰雾与深沉虚空微光缓缓游走（无熔岩火光）
      const mistX = bodyX + Math.round(Math.cos(t * 0.005) * 7);
      const mistY = bodyY + Math.round(Math.sin(t * 0.006) * 8);
      b.ellipse(mistX, mistY, 4.5, 2.2, voidMistGrey);
      b.px(mistX + (drift % 3) - 1, mistY - 1, voidMistPale);
      const glowX = bodyX + Math.round(Math.sin(t * 0.0045) * 8);
      const glowY = bodyY + Math.round(Math.cos(t * 0.0055) * 7);
      b.px(glowX, glowY, voidSubtleGlow);
      b.px(glowX + 1, glowY, voidDeepGlow);

      // 背脊棘刺扁平尖锐（沿脊背排列）
      for (let s = 0; s < 5; s++) {
        const spY = 39 + s * 6 + hover + phaseJitterY;
        const spX = bodyX - Math.round(cos * 4) - (s % 2);
        b.line(spX, spY, spX - 4, spY - 3, ironPlate, 2);
        b.line(spX - 1, spY - 1, spX - 5, spY - 3, ironHighlight, 1);
        b.px(spX - 5, spY - 3, voidMistPale);
      }

      // 粗壮四肢 + 可爱俏皮甩动脚爪 + 爪尖泛灰蓝幽光 + 剥落甲缝暗影软泥
      const footWagPhase = t * 0.011;
      const lFootWagX = Math.round(Math.sin(footWagPhase) * 2.4);
      const lFootWagY = Math.round(Math.abs(Math.sin(footWagPhase)) * -2.2);
      const rFootWagX = Math.round(Math.sin(footWagPhase + 1.15) * 2.4);
      const rFootWagY = Math.round(Math.abs(Math.sin(footWagPhase + 1.15)) * -2.2);

      const lLegX = bodyX - 12;
      const lLegY = bodyY + 4;
      const rLegX = bodyX + 12;
      const rLegY = bodyY + 4;
      const lFootX = lLegX - 8 + lFootWagX;
      const lFootY = lLegY + 13 + lFootWagY;
      b.line(lLegX, lLegY, lFootX, lFootY, ironPlate, 5);
      b.line(lLegX - 1, lLegY + 1, lFootX - 1, lFootY - 1, ironHighlight, 1);
      b.px(lLegX - 4, lLegY + 6, oozeSludge);
      // 左脚爪甩动与灰蓝幽光爪尖
      b.ellipse(lFootX, lFootY + 1, 3.2, 2.0, ironMid);
      b.px(lFootX - 1, lFootY + 1, clawGreyBlue);
      b.px(lFootX + 1, lFootY + 2, clawBlueDim);
      b.px(lFootX + 3, lFootY + 1, clawGreyBlue);

      const rFootX = rLegX + 8 + rFootWagX;
      const rFootY = rLegY + 13 + rFootWagY;
      b.line(rLegX, rLegY, rFootX, rFootY, ironDark, 5);
      b.line(rLegX, rLegY + 2, rFootX - 1, rFootY - 1, ironMid, 1);
      b.px(rLegX + 4, rLegY + 7, oozeDark);
      // 右脚爪甩动与灰蓝幽光爪尖
      b.ellipse(rFootX, rFootY + 1, 3.2, 2.0, ironPlate);
      b.px(rFootX + 1, lFootY === rFootY ? rFootY + 1 : rFootY + 1, clawGreyBlue);
      b.px(rFootX - 1, rFootY + 2, clawBlueDim);
      b.px(rFootX - 3, rFootY + 1, clawGreyBlue);
    }

    if (layers.head) {
      const hx = midX + phaseJitterX;
      const hy = hover + phaseJitterY;
      // 狭长龙头 + 扁平尖锐冠刺 + 扭曲褶皱
      b.ellipse(hx, 28 + hy, 11.5, 8.2, ironDark);
      b.ellipse(hx - 2, 26 + hy, 8.2, 5.4, ironPlate);
      b.rect(hx - 5 + Math.round(ex * 0.5), 31 + hy, 10, 4, ironDark);
      b.line(hx - 8, 22 + hy, hx - 16, 12 + hy, ironPlate, 2);
      b.line(hx - 8, 21 + hy, hx - 16, 12 + hy, ironHighlight, 1);
      b.line(hx + 8, 22 + hy, hx + 16, 12 + hy, ironMid, 2);
      b.line(hx + 8, 21 + hy, hx + 16, 12 + hy, ironHighlight, 1);
      b.px(hx - 16, 12 + hy, voidMistPale);
      b.px(hx + 16, 12 + hy, voidMistPale);

      // 颌部丛生纤细蠕动触须，无常规唇齿
      const wriggle = Math.round(Math.sin(t * 0.011) * 1.4);
      for (const [txOff, tLen, side] of [
        [-7, 7, -1],
        [-4, 9, -1],
        [-1, 8, -1],
        [2, 9, 1],
        [5, 8, 1],
        [8, 6, 1],
      ] as const) {
        const tx = Math.round(hx + txOff + ex * 0.6);
        const ty = 34 + hy;
        const w = Math.round(Math.sin(t * 0.012 + txOff) * 1.3 + wriggle * side * 0.4);
        b.line(tx, ty, tx + w, ty + tLen, txOff % 2 === 0 ? tentacleDark : tentacleMid, 1);
        b.px(tx + w, ty + tLen, voidDeepGlow);
      }

      if (pose.faceAlpha > 0.08) {
        // 银白冷冽竖瞳，眼瞳外围裹一圈暗紫光晕
        const leX = Math.round(hx - 5 + ex);
        const reX = Math.round(hx + 4 + ex);
        const ey = 27 + hy;

        // 暗紫光晕外圈与内圈
        b.ellipse(leX, ey, 3.2, 3.4, eyeHaloOuter);
        b.ellipse(leX, ey, 2.2, 2.4, eyeHaloInner);
        b.ellipse(reX, ey, 3.2, 3.4, eyeHaloOuter);
        b.ellipse(reX, ey, 2.2, 2.4, eyeHaloInner);

        // 银白冷冽竖瞳
        b.rect(leX, ey - 2, 1, 4, eyeSilver);
        b.px(leX, ey - 1, eyeCore);
        b.rect(reX, ey - 2, 1, 4, eyeSilver);
        b.px(reX, ey - 1, eyeCore);

        // 周期性喷火特效：从龙口前方喷出翻涌火焰束与飞散火星
        const breathCycle = (t * 0.0014) % 1;
        if (breathCycle >= 0.42 && breathCycle <= 0.92) {
          const bt = (breathCycle - 0.42) / 0.5;
          const fade = Math.sin(bt * Math.PI);
          const breathDir = Math.abs(cos) > 0.25 ? (cos >= 0 ? 1 : -1) : 1;
          const mouthX = Math.round(hx + breathDir * 8 + ex * 0.5);
          const mouthY = 32 + hy;
          const reach = Math.max(4, Math.round((8 + bt * 24) * (0.45 + fade * 0.65)));

          for (let step = 0; step <= reach; step += 2) {
            const prog = step / Math.max(1, reach);
            const spread = 1.2 + prog * 4.8 * (0.5 + fade * 0.6);
            const fx = mouthX + breathDir * step;
            const fy = Math.round(mouthY + prog * 5 + Math.sin(t * 0.03 + step * 0.5) * 1.4);
            b.ellipse(fx, fy, spread * 1.35, spread * 0.85, '#dc2626');
            b.ellipse(fx, fy, spread * 0.9, spread * 0.55, '#f97316');
            if (prog < 0.72) {
              b.ellipse(fx, fy, Math.max(1, spread * 0.48), Math.max(1, spread * 0.32), '#fde047');
            }
          }

          // 喷火伴随飞散火星像素
          for (let sp = 0; sp < 6; sp++) {
            const sparkProg = ((bt * 1.4 + sp * 0.17) % 1);
            const sx = Math.round(mouthX + breathDir * (3 + sparkProg * (reach + 6)) + Math.cos(t * 0.04 + sp * 2.1) * 2.2);
            const sy = Math.round(mouthY + sparkProg * 7 + Math.sin(t * 0.035 + sp * 1.7) * 3.5);
            b.px(sx, sy, sp % 2 === 0 ? '#fef08a' : '#fb923c');
          }
        }
      }
    }

    return flushBossCanvas();
  }

  if (opts.bossId === 'blackhorn') {
    // 6号 战争领主黑角：深灰粗厚兽皮 · 巨型黑牛颅骨头冠 · 羊角双角 · 炽亮橙红竖瞳 · 面部短硬黑毛 · 下颌垂挂成串獠牙骨饰 · 高耸宽厚沉暗肩板甲 · 粗重铁索环绕胸肩 · 胸前黄铜图腾徽牌 · 强壮虬结躯干 · 双臂厚重分段铁护手 · 巨型战锤 · 腿部干裂鞣制厚皮护胫 · 背后破烂深灰披风边缘撕裂拉丝 · 代步呼吸沉稳不乱走
    const walkCycle = opts.timeMs * 0.0125;
    const walkPhase = moving ? stepPhase : 0;
    const stride = moving ? Math.round(walkPhase * 5.2) : 0;
    const legSpread = Math.round(8.6 * (1 - pose.sideFactor * 0.55));
    const lx = midX - legSpread - 5 + stride;
    const rx = midX + legSpread - 4 - stride;
    const heave = Math.round(Math.sin(opts.timeMs * 0.008) * 0.9);
    const bx = midX + Math.round(Math.sin(opts.timeMs * 0.014) * 0.45);
    const by = bob;

    // 背后悬挂破烂深灰披风，边缘撕裂拉丝（待机呼吸轻晃，移动时随步态飘动）
    if (layers.cloak) {
      const flutter = moving
        ? Math.round(walkPhase * 2.8)
        : Math.round(Math.sin(opts.timeMs * 0.006) * 0.8);
      const topHalf = Math.round(12 * pose.shoulderScale);
      const botHalf = Math.round(18 * pose.shoulderScale);
      for (let y = 42; y <= 88; y++) {
        const t = (y - 42) / 46;
        const half = Math.max(5, Math.round(topHalf + (botHalf - topHalf) * t));
        const rxCloak = Math.round(bx - cos * 6.5 * t + flutter * t);
        if (y > 82) {
          for (let x = rxCloak - half; x <= rxCloak + half; x++) {
            if ((x + y * 2) % 3 !== 0) {
              b.px(x, y + by, (x + y) % 2 === 0 ? '#374151' : '#4b5563');
            }
            if (y === 88 && (x + Math.floor(opts.timeMs / 160)) % 2 === 0) {
              b.px(x, y + 1 + by, '#6b7280'); // 边缘撕裂拉丝
            }
          }
        } else {
          b.hline(rxCloak - half, rxCloak + half, y + by, '#374151');
          b.rect(rxCloak - half, y + by, 2, 1, '#1f2937');
          b.rect(rxCloak + half - 1, y + by, 2, 1, '#1f2937');
          if (y % 4 === 0) b.hline(rxCloak - half + 2, rxCloak + half - 2, y + by, '#272c35');
        }
      }
    }

    if (layers.body) {
      // 腿部鞣制厚皮护胫（皮料干裂开口、哑光粗粝）+ 宽大厚重蹄爪（待机呼吸站稳不乱走，移动时交替迈步）
      const breathFootLift = moving ? 0 : Math.round(Math.sin(opts.timeMs * 0.005) * 0.5);
      for (const [idx, [legX, side]] of (
        [
          [lx, -1],
          [rx, 1],
        ] as const
      ).entries()) {
        const legPhase = idx === 0 ? Math.cos(walkCycle) : -Math.cos(walkCycle);
        const lift = moving ? Math.round(Math.min(0, legPhase * 4.8)) : breathFootLift;
        const footStrideX = moving ? Math.round((idx === 0 ? walkPhase : -walkPhase) * 3.2) : 0;
        const legTopY = 74 + lift;
        const legH = moving && lift < 0 ? 11 + Math.max(0, 4 + lift) : 15;
        b.rect(legX, legTopY, 10, legH, '#4b5563'); // 哑光深灰粗厚兽皮腿肌
        b.rect(legX + 1, legTopY + 1, 3, Math.max(8, legH - 3), '#6b7280'); // 肌肉隆起紧绷高光
        // 鞣制厚皮护胫 + 干裂开口与陈旧锈扣
        const shinY = legTopY + 2;
        b.rect(legX - 1, shinY, 11, 10, '#3f3f46');
        b.hline(legX - 1, legX + 9, shinY, '#71717a');
        b.px(legX + 2, shinY + 4, '#18181b'); // 皮料干裂开口
        b.line(legX + 5, shinY + 3, legX + 6, shinY + 7, '#18181b', 1);
        b.px(legX + 4, shinY + 6, '#9a3412'); // 锈蚀皮扣
        // 宽大厚重蹄爪（移动时前后跨步并抬起，待机时稳踏地面）
        const hoofX = legX + footStrideX;
        const hoofY = legTopY + 13;
        b.rect(hoofX - 2, hoofY, 13, 6, '#1f242d');
        b.hline(hoofX - 2, hoofX + 10, hoofY, '#4b5563');
        b.px(hoofX + (side < 0 ? -1 : 9), hoofY + 4, '#71717a');
        if (moving && lift < -1) {
          b.px(hoofX + (footStrideX >= 0 ? 10 : -2), hoofY + 5, '#fb923c');
        }
      }

      // 敦实巍峨、强壮虬结躯干 + 深灰粗厚兽皮与哑光粗粝肌理
      const bw = Math.round(33 * pose.shoulderScale);
      const bLeft = Math.round(bx - bw / 2);
      b.rect(bLeft, 39 + by, bw, 36, '#374151');
      b.rect(bLeft, 39 + by, 5, 36, '#4b5563');
      b.rect(bLeft + bw - 5, 39 + by, 5, 36, '#1f2937');
      // 肌肉隆起紧绷与哑光粗粝纹理
      b.ellipse(bx - 6, 46 + by + heave * 0.4, 6, 5, '#4b5563');
      b.ellipse(bx + 6, 46 + by - heave * 0.4, 6, 5, '#3f3f46');
      for (const [gx, gy] of [
        [-10, 44],
        [-3, 49],
        [4, 44],
        [10, 50],
        [-8, 62],
        [7, 63],
      ] as const) {
        b.px(bx + gx, gy + by, '#1f242d');
        b.px(bx + gx + 1, gy + 1 + by, '#6b7280');
      }

      if (!isBack) {
        const fx = Math.round(bx + cos * 5);
        // 胸前嵌黄铜图腾徽牌 + 暗红血渍
        b.rect(fx - 5, 45 + by, 10, 9, '#78350f');
        b.hline(fx - 5, fx + 4, 45 + by, '#f59e0b');
        b.hline(fx - 5, fx + 4, 53 + by, '#b45309');
        b.rect(fx - 1, 47 + by, 2, 5, '#fde047');
        b.hline(fx - 3, fx + 2, 49 + by, '#fde047');
        b.px(fx - 4, 52 + by, '#7f1d1d');
        // 粗厚腰带与锈铁扣
        b.rect(bLeft - 1, 57 + by, bw + 2, 5, '#292524');
        b.rect(fx - 3, 57 + by, 6, 5, '#7c2d12');
        b.px(fx, 59 + by, '#d97706');
      }

      // 粗重铁索环绕胸肩（带陈旧锈迹）
      b.line(bLeft + 2, 40 + by, bLeft + bw - 2, 55 + by, '#52525b', 3);
      b.line(bLeft + bw - 2, 40 + by, bLeft + 2, 55 + by, '#3f3f46', 2);
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const cxLink = Math.round(bLeft + 3 + t * (bw - 6));
        const cyLink = Math.round(41 + by + t * 13);
        b.px(cxLink, cyLink, i % 2 === 0 ? '#94a3b8' : '#9a3412');
      }

      // 高耸宽厚肩板甲：铁料沉暗、斧劈坑洼、干涸暗红血渍凝凹槽、陈旧锈迹
      const armLift = casting ? -8 : Math.round(stepPhase * 2.2);
      for (const [sx, side] of [
        [bLeft - 4, -1],
        [bLeft + bw + 4, 1],
      ] as const) {
        // 高耸宽厚铁肩甲主体（沉暗铁料 + 锈蚀边缘）
        b.rect(sx - 6, 33 + by, 12, 11, '#272c35');
        b.rect(sx - 6, 33 + by, 3, 11, '#3f4652');
        b.hline(sx - 6, sx + 5, 33 + by, '#52525b');
        b.line(sx, 33 + by, sx + side * 6, 25 + by, '#3f4652', 3); // 高耸肩峰角
        // 斧劈坑洼与干涸暗红血渍凝在凹槽
        b.line(sx - 3, 35 + by, sx + 2, 40 + by, '#090d16', 2);
        b.px(sx - 2, 36 + by, '#7f1d1d');
        b.px(sx + 1, 39 + by, '#450a0a');
        b.px(sx + side * 2, 42 + by, '#9a3412'); // 陈旧锈迹
      }

      // 双臂肌肉隆起 + 厚重分段铁护手
      b.rect(bLeft - 8, 44 + by + armLift, 8, 17, '#374151');
      b.rect(bLeft - 8, 52 + by + armLift, 8, 8, '#272c35'); // 分段铁护手
      b.hline(bLeft - 8, bLeft - 1, 52 + by + armLift, '#71717a');
      b.hline(bLeft - 8, bLeft - 1, 56 + by + armLift, '#9a3412');
      b.rect(bLeft + bw, 44 + by - armLift, 8, 17, '#272c35');
      b.rect(bLeft + bw, 52 + by - armLift, 8, 8, '#1f242d');
      b.hline(bLeft + bw, bLeft + bw + 7, 52 + by - armLift, '#52525b');
      b.hline(bLeft + bw, bLeft + bw + 7, 56 + by - armLift, '#7c2d12');
    }

    if (layers.head) {
      const hy = by - (casting ? 2 : 0);
      // 巨型黑牛颅骨头冠 + 粗大弯曲双角（撞击凹痕与灼烧焦斑）
      b.ellipse(bx, 25 + hy, 12.5, 9.5, '#18181b');
      b.ellipse(bx - 2, 22 + hy, 8, 5.5, '#27272a');
      // 颅骨额脊与眼眶骨突
      b.hline(bx - 8, bx + 7, 21 + hy, '#3f3f46');
      b.px(bx - 4, 18 + hy, '#52525b');
      b.px(bx + 3, 19 + hy, '#1c1917'); // 灼烧焦斑

      // 羊角造型双角：粗厚起根后向外展开、向上拱起并向内/后盘旋弯曲，保留撞击凹痕与灼烧焦斑
      b.line(bx - 8, 21 + hy, bx - 16, 15 + hy, '#27272a', 5);
      b.line(bx - 16, 15 + hy, bx - 21, 7 + hy, '#18181b', 4);
      b.line(bx - 21, 7 + hy, bx - 16, 3 + hy, '#18181b', 3);
      b.line(bx - 16, 3 + hy, bx - 12, 7 + hy, '#09090b', 3);
      b.hline(bx - 19, bx - 15, 11 + hy, '#3f3f46'); // 羊角横棱纹
      b.hline(bx - 21, bx - 17, 7 + hy, '#52525b');
      b.px(bx - 14, 16 + hy, '#3f3f46'); // 撞击凹痕
      b.px(bx - 19, 9 + hy, '#1c1917'); // 灼烧焦斑
      b.px(bx - 16, 4 + hy, '#f97316'); // 焦斑余热

      b.line(bx + 8, 21 + hy, bx + 16, 15 + hy, '#27272a', 5);
      b.line(bx + 16, 15 + hy, bx + 21, 7 + hy, '#18181b', 4);
      b.line(bx + 21, 7 + hy, bx + 16, 3 + hy, '#18181b', 3);
      b.line(bx + 16, 3 + hy, bx + 12, 7 + hy, '#09090b', 3);
      b.hline(bx + 15, bx + 19, 11 + hy, '#3f3f46'); // 羊角横棱纹
      b.hline(bx + 17, bx + 21, 7 + hy, '#52525b');
      b.px(bx + 14, 16 + hy, '#3f3f46');
      b.px(bx + 19, 9 + hy, '#1c1917');
      b.px(bx + 16, 4 + hy, '#f97316');

      if (pose.faceAlpha > 0.1) {
        // 面部短硬黑毛与粗犷颌线
        b.ellipse(bx + ex * 0.6, 31 + hy, 9.5, 6.5, '#272c35');
        for (const [fxOff, fyOff] of [
          [-6, 28],
          [-2, 30],
          [3, 28],
          [6, 30],
        ] as const) {
          b.px(bx + fxOff + ex * 0.6, fyOff + hy, '#09090b');
        }
        // 炽亮橙红竖瞳
        for (const ox of [-6, 3]) {
          b.rect(bx + ox + ex, 24 + hy, 4, 4, '#290802');
          b.rect(bx + ox + 1 + ex, 24 + hy, 2, 4, '#fb923c');
          b.px(bx + ox + 1 + ex, 25 + hy, '#fef08a');
        }
        // 鼻吻与下颌垂挂成串獠牙骨饰
        b.ellipse(bx + ex, 32 + hy, 5, 3, '#18181b');
        b.px(bx - 2 + ex, 32 + hy, '#09090b');
        b.px(bx + 2 + ex, 32 + hy, '#09090b');
        for (const [tx, ty] of [
          [-5, 36],
          [-2, 37],
          [1, 37],
          [4, 36],
        ] as const) {
          b.line(bx + tx + ex, 35 + hy, bx + tx + ex, ty + 4 + hy, '#e2e8f0', 2);
          b.px(bx + tx + ex, ty + 4 + hy, '#f8fafc');
        }
      }
    }

    if (layers.weapon) {
      const wy = by + (casting ? -3 : 0);
      const handX = Math.round(bx + cos * 12 - sin * 18);
      const axX = casting ? Math.round(bx + cos * 16 + 4) : handX;
      const axY = casting ? 46 + wy : 46 + wy;
      const shaftTiltX = casting ? 12 : 0;
      const shaftTiltY = casting ? -10 : 14;
      const headCenterX = axX + shaftTiltX;
      const headCenterY = axY + shaftTiltY;
      // 多层兽皮缠绕锤柄（施法时斜着持握，避免遮挡面部）
      b.line(axX - shaftTiltX * 0.45, axY + shaftTiltY, headCenterX, headCenterY, '#292524', 3);
      const wrapSteps = 6;
      for (let wIdx = 0; wIdx <= wrapSteps; wIdx++) {
        const wt = wIdx / wrapSteps;
        const wx = Math.round(axX + shaftTiltX * wt);
        const wyOff = Math.round(axY + shaftTiltY * wt);
        b.hline(wx - 2, wx + 2, wyOff, wIdx % 2 === 0 ? '#78350f' : '#a8a29e');
      }
      // 巨型沉暗铁锤头：厚重锤面、凸起棱脊、撞击凹痕、锈蚀与血渍
      b.rect(headCenterX - 9, headCenterY - 9, 18, 12, '#272c35');
      b.rect(headCenterX - 9, headCenterY - 9, 4, 12, '#64748b');
      b.rect(headCenterX + 5, headCenterY - 9, 4, 12, '#18181b');
      b.hline(headCenterX - 9, headCenterX + 8, headCenterY - 9, '#94a3b8');
      b.hline(headCenterX - 9, headCenterX + 8, headCenterY + 2, '#090d16');
      b.rect(headCenterX - 2, headCenterY - 11, 4, 16, '#3f3f46'); // 锤头中心凸棱
      // 锤面撞击凹痕、锈迹与暗红血渍
      b.px(headCenterX - 6, headCenterY - 4, '#09090b');
      b.px(headCenterX + 6, headCenterY - 6, '#09090b');
      b.px(headCenterX - 5, headCenterY - 1, '#7f1d1d');
      b.px(headCenterX + 4, headCenterY - 2, '#9a3412');
    }

    return flushBossCanvas();
  }

  if (opts.bossId === 'spine') {
    // 7号 死亡之翼的背脊：铆钉源质装甲板 + 翻涌熔岩裂隙 + 施法掀甲露出炽白熔岩核
    const lift = casting ? Math.round(Math.abs(Math.sin(opts.timeMs * 0.014)) * 6) : 0;
    const pulse = Math.round(Math.sin(opts.timeMs * 0.012) * 1.5);

    if (layers.body) {
      // 底层炽热熔岩龙背肉躯
      b.ellipse(midX, 60 + bob, 30, 24, '#7f1d1d');
      b.ellipse(midX, 60 + bob, 24, 18, '#ea580c');
      b.ellipse(midX, 58 + bob, 16 + pulse, 12 + pulse, '#f97316');
      b.ellipse(midX, 58 + bob, 9, 6, '#fde047');

      // 三段厚重黑曜源质装甲板（施法时中间甲板向上掀裂）
      const plates: Array<[number, number, number]> = [
        [28, 16, 0],
        [46 - lift, 18, lift],
        [66, 16, 0],
      ];
      for (const [py, ph, pLift] of plates) {
        b.rect(midX - 24, py + bob, 48, ph, '#1f2937');
        b.rect(midX - 24, py + bob, 7, ph, '#4b5563');
        b.rect(midX + 17, py + bob, 7, ph, '#0f172a');
        b.hline(midX - 24, midX + 23, py + bob, '#94a3b8');
        b.hline(midX - 24, midX + 23, py + ph - 1 + bob, '#090d16');
        // 源质铆钉
        for (const rx of [-18, -8, 8, 18]) {
          b.rect(midX + rx - 1, py + 3 + bob, 2, 2, '#cbd5e1');
          b.rect(midX + rx - 1, py + ph - 5 + bob, 2, 2, '#94a3b8');
        }
        // 中央脊刺与岩浆缝
        b.rect(midX - 3, py - 3 + bob, 6, ph + 2, '#374151');
        b.px(midX, py - 2 + bob, pLift > 1 ? '#fef08a' : '#f97316');
      }
      if (casting) {
        // 掀开装甲板迸发的炽白熔岩肌腱核
        b.ellipse(midX, 62 + bob, 11, 5, '#fef08a');
        b.rect(midX - 5, 61 + bob, 10, 2, '#ffffff');
      }
    }

    return flushBossCanvas();
  }

  if (opts.bossId === 'madness') {
    // 8号 死亡之翼的疯狂：焦黑开裂龙鳞 · 元素合金铆接固定板甲 · 粗大锈蚀铆钉穿透鳞肉 · 甲面凹凸熔蚀 · 鳞缝奔涌橙红岩浆并流淌滴落 · 弯扭尖锐黑龙角带熔烧缺口 · 赤红狂暴竖瞳翻滚焰光 · 颌骨崩裂外露巨齿与火星涎液 · 背脊锯齿棘刺 · 半残破损巨翼镂空贯串熔岩脉络 · 粗壮龙肢与赤红滚烫利爪 · 分段带棘长尾喷吐火絮 · 躯体持续震颤、甲片缝溢黑烟、肌肉扭曲膨起、体表焦痕密布、金属板受热泛暗红底色、岩浆光晕明暗跳动
    const tremorX = Math.round(Math.sin(opts.timeMs * 0.036) * 1.4);
    const tremorY = Math.round(Math.cos(opts.timeMs * 0.029) * 1.1);
    const glowWave = 0.5 + 0.5 * Math.sin(opts.timeMs * 0.0085);
    const magmaPulse = Math.round(glowWave * 2.5);
    const roar = casting ? 3 : 0;
    const flap = Math.round(Math.sin(opts.timeMs * (casting ? 0.016 : 0.01)) * 4.5);
    const tailSwing = Math.round(Math.sin(opts.timeMs * 0.011) * 4);
    const bx = midX + tremorX;
    const by = bob + tremorY;

    // 岩浆光晕明暗跳动（底层地面与体周暖红橙光晕）
    if (layers.ring) {
      ctx.save();
      const gRad = (34 + glowWave * 10) * scale;
      const halo = ctx.createRadialGradient(cx, cy + 36 * scale, 4, cx, cy + 36 * scale, gRad);
      halo.addColorStop(0, `rgba(251, 146, 60, ${0.22 + glowWave * 0.18})`);
      halo.addColorStop(0.55, `rgba(220, 38, 38, ${0.12 + glowWave * 0.12})`);
      halo.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(cx - gRad, cy + 36 * scale - gRad, gRad * 2, gRad * 2);
      ctx.restore();
    }

    const drawMadnessTailAndWings = () => {
      if (!layers.cloak) return;
      const tailDir = cos >= 0.15 ? -1 : 1;

      // 分段带棘长尾 + 尾尖喷吐火絮
      let tpx = bx - tailDir * 14;
      let tpy = 73 + by;
      const segs: Array<[number, number, string, number]> = [
        [tailDir * 7, 3, '#1c1917', 5],
        [tailDir * 8, 2, '#292524', 4],
        [tailDir * 7, -1 + tailSwing * 0.45, '#18181b', 3],
        [tailDir * 7, -3 + tailSwing * 0.85, '#27272a', 2],
      ];
      for (let i = 0; i < segs.length; i++) {
        const [dx, dy, col, th] = segs[i]!;
        const nx = Math.round(tpx + dx);
        const ny = Math.round(tpy + dy);
        b.line(Math.round(tpx), Math.round(tpy), nx, ny, col, th);
        b.line(Math.round(tpx), Math.round(tpy) - 1, nx, ny - 1, '#f97316', 1); // 尾节岩浆缝
        b.px(nx, ny - th, i % 2 === 0 ? '#e2e8f0' : '#f97316'); // 尾节棘刺
        tpx = nx;
        tpy = ny;
      }
      // 尾尖喷吐火絮
      const sparkStep = Math.floor((opts.timeMs / 85) % 7);
      b.ellipse(tpx + tailDir * 3, tpy, 3.5, 2.5, '#f97316');
      b.px(tpx + tailDir * 4, tpy, '#fef08a');
      b.px(tpx + tailDir * (5 + sparkStep), tpy - 2 - (sparkStep % 3), '#fb923c');
      b.px(tpx + tailDir * (7 + sparkStep), tpy + 1 - (sparkStep % 2), '#fde047');

      // 半残破损巨翼：翼膜撕裂镂空 + 脉络贯串熔岩光带
      const wingSpan = Math.round(28 * (1 - pose.sideFactor * 0.22));
      for (const side of [-1, 1] as const) {
        const rootX = bx + side * 12;
        const rootY = 48 + by;
        const tipX = bx + side * wingSpan;
        const tipY = 18 + by + flap - roar;
        const midTipX = bx + side * (wingSpan - 2);
        const midTipY = 34 + by + Math.round(flap * 0.65);
        const lowTipX = bx + side * Math.max(14, wingSpan - 7);
        const lowTipY = 49 + by + Math.round(flap * 0.35);

        // 撕裂镂空翼膜（带锯齿破口与橙红熔岩脉络）
        for (let wy = tipY + 5; wy <= lowTipY; wy += 2) {
          const t = (wy - tipY) / Math.max(1, lowTipY - tipY);
          const xEnd = Math.round(rootX + side * (wingSpan - 12) * (1 - t * 0.32));
          if ((wy + side * 3) % 5 === 0) continue; // 撕裂镂空缺口
          b.hline(Math.min(rootX, xEnd), Math.max(rootX, xEnd), wy, '#18181b');
          if (wy % 4 === 0) {
            b.hline(Math.min(rootX, xEnd), Math.max(rootX, xEnd), wy, '#ea580c'); // 贯串熔岩脉络
          }
        }
        // 半残断裂翼骨与熔岩光带
        b.line(rootX, rootY, tipX, tipY, '#1c1917', 4);
        b.line(rootX, rootY, tipX, tipY, '#f97316', 1);
        b.line(rootX, rootY + 3, midTipX, midTipY, '#292524', 3);
        b.line(rootX, rootY + 3, midTipX, midTipY, '#ef4444', 1);
        b.line(rootX, rootY + 6, lowTipX, lowTipY, '#18181b', 2);
        // 残翼断刺尖端
        b.px(tipX + side, tipY - 1, '#fde047');
        b.px(midTipX + side, midTipY, '#f97316');
      }
    };

    const drawMadnessBody = () => {
      if (!layers.body) return;

      // 粗壮龙肢 + 赤红滚烫利爪 + 鳞甲下扭曲膨起肌肉
      const legSwing = Math.round(stepPhase * 3);
      for (const [lx, ly, side] of [
        [bx - 16, 63 + by + legSwing, -1],
        [bx + 9, 63 + by - legSwing, 1],
      ] as const) {
        b.rect(lx, ly, 8, 22, '#1c1917');
        b.rect(lx + 1, ly + 1, 3, 18, '#451a03'); // 肌肉扭曲膨起受热暗红
        b.line(lx + 1, ly + 4, lx + 6, ly + 15, '#ea580c', 1); // 鳞缝奔涌岩浆
        // 赤红滚烫利爪
        for (const cxOff of [0, 3, 6]) {
          b.line(lx + cxOff, ly + 21, lx + cxOff + side * 2, ly + 27, '#ef4444', 2);
          b.px(lx + cxOff + side * 2, ly + 27, '#fde047');
        }
      }

      // 焦黑开裂龙鳞巨躯 + 肌肉扭曲膨起 + 密布焦痕 + 鳞缝橙红岩浆流淌滴落
      b.ellipse(bx, 61 + by, 23, 19, '#18181b');
      b.ellipse(bx - 3, 57 + by, 15 + magmaPulse * 0.4, 12 + magmaPulse * 0.4, '#451a03');
      b.ellipse(bx + 4, 63 + by, 13, 11, '#292524');
      // 鳞甲下扭曲膨起肌群与体表灼烧焦痕
      b.ellipse(bx - 9, 55 + by, 5, 4, '#5c2d0c');
      b.ellipse(bx + 9, 56 + by, 5, 4, '#451a03');
      for (const [sx, sy] of [
        [-12, 51],
        [-4, 53],
        [5, 51],
        [13, 54],
        [-9, 63],
        [2, 65],
        [10, 62],
      ] as const) {
        b.px(bx + sx, sy + by, '#09090b'); // 焦痕核心
        b.px(bx + sx + 1, sy + by, '#f97316'); // 鳞缝橙红岩浆
      }
      // 岩浆沿裂隙流淌滴落
      const dripLen = Math.floor((opts.timeMs / 120) % 6);
      b.line(bx - 3, 67 + by, bx - 3, 69 + by + dripLen, '#ea580c', 1);
      b.px(bx - 3, 69 + by + dripLen, '#fde047');
      b.line(bx + 7, 66 + by, bx + 7, 68 + by + ((dripLen + 3) % 6), '#f97316', 1);

      // 背脊锯齿棘刺（贯穿焦黑背脊，间杂熔岩光点）
      for (let i = -2; i <= 2; i++) {
        const spX = bx + i * 6;
        const spTop = 39 + by - Math.abs(i) * 2 - (i === 0 ? 3 : 0);
        b.line(spX, 47 + by, spX + i, spTop, '#27272a', 3);
        b.px(spX + i, spTop, i === 0 ? '#fde047' : '#ef4444');
      }

      // 元素合金铆接固定板甲：金属板受热泛暗红底色 + 甲面凹凸熔蚀 + 粗大锈蚀铆钉穿透鳞肉
      for (const [px, pw, tiltSide] of [
        [bx - 21, 13, -1],
        [bx + 8, 13, 1],
      ] as const) {
        b.rect(px, 46 + by, pw, 17, '#3b1514'); // 金属板受热泛暗红底色
        b.rect(px, 46 + by, 3, 17, '#57534e');
        b.hline(px, px + pw - 1, 46 + by, '#78716c');
        // 甲面凹凸熔蚀坑与橘红熔光
        b.rect(px + 4, 50 + by, 4, 3, '#1c1917');
        b.px(px + 5, 51 + by, '#ea580c');
        b.rect(px + 3, 57 + by, 5, 2, '#9a3412');
        // 粗大锈蚀铆钉穿透鳞肉
        for (const [rx, ry] of [
          [px + 2, 48 + by],
          [px + pw - 3, 48 + by],
          [px + 2, 60 + by],
          [px + pw - 3, 60 + by],
        ] as const) {
          b.rect(rx - 1, ry - 1, 3, 3, '#7c2d12'); // 锈蚀铁锈圈
          b.px(rx, ry, '#fb923c'); // 穿透受热铆钉帽
        }
        // 甲片缝隙持续溢出黑烟
        const smokeRise = Math.floor((opts.timeMs / 140) % 7);
        b.px(px + (tiltSide < 0 ? 3 : pw - 4), 44 + by - smokeRise, '#52525b');
        b.px(px + (tiltSide < 0 ? 5 : pw - 6), 42 + by - ((smokeRise + 3) % 7), '#3f3f46');
      }
    };

    const drawMadnessHead = () => {
      if (!layers.head) return;
      const hy = by - roar;

      // 弯扭尖锐黑龙角（角身布满熔烧缺口与暗红裂光）
      b.line(bx - 9, 23 + hy, bx - 17, 15 + hy, '#18181b', 5);
      b.line(bx - 17, 15 + hy, bx - 24, 6 + hy, '#09090b', 3);
      b.px(bx - 13, 19 + hy, '#ea580c'); // 角身熔烧缺口
      b.px(bx - 20, 11 + hy, '#f97316');
      b.px(bx - 25, 5 + hy, '#ef4444');

      b.line(bx + 9, 23 + hy, bx + 17, 15 + hy, '#18181b', 5);
      b.line(bx + 17, 15 + hy, bx + 24, 6 + hy, '#09090b', 3);
      b.px(bx + 13, 19 + hy, '#ea580c');
      b.px(bx + 20, 11 + hy, '#f97316');
      b.px(bx + 25, 5 + hy, '#ef4444');

      // 焦黑开裂龙颅 + 顶部熔烧缺口与黑烟
      b.ellipse(bx, 28 + hy, 13.5, 10.5, '#18181b');
      b.ellipse(bx - 2, 24 + hy, 8.5, 6, '#3b1514');
      b.px(bx - 3, 18 + hy, '#f97316');
      b.px(bx + 4, 19 + hy, '#ea580c');
      const headSmoke = Math.floor((opts.timeMs / 150) % 6);
      b.px(bx + 2, 16 + hy - headSmoke, '#52525b');

      if (pose.faceAlpha > 0.08) {
        // 赤红狂暴竖瞳 + 眼内翻滚焰光
        const eyeSpark = Math.floor(opts.timeMs / 90) % 2;
        for (const ox of [-6, 4]) {
          b.rect(bx + ox + ex, 24 + hy, 4, 4, '#450a0a');
          b.rect(bx + ox + 1 + ex, 24 + hy, 2, 4, '#ef4444'); // 狂暴竖瞳
          b.px(bx + ox + 1 + ex, 25 + hy + eyeSpark, '#fef08a'); // 眼内翻滚焰光
        }

        // 颌骨崩裂外露巨齿 + 涎液化作火星
        b.ellipse(bx + ex, 34 + hy + roar, 9.5, 4.5, '#9a3412');
        b.ellipse(bx + ex, 34 + hy + roar, 5.5, 2.2, '#fde047');
        // 崩裂外露巨齿
        for (const tx of [-7, -3, 1, 5]) {
          b.rect(bx + tx + ex, 32 + hy + roar, 2, 3, '#f8fafc');
          b.rect(bx + tx + ex, 36 + hy + roar, 2, 3, '#e2e8f0');
        }
        // 源质铆钉断裂下颌护片
        b.rect(bx - 9 + ex, 38 + hy + roar, 18, 4, '#3b1514');
        b.hline(bx - 9 + ex, bx + 8 + ex, 38 + hy + roar, '#78716c');
        b.px(bx - 6 + ex, 40 + hy + roar, '#fb923c');
        b.px(bx + 5 + ex, 40 + hy + roar, '#fb923c');
        // 涎液化作火星飞溅
        const emberStep = Math.floor((opts.timeMs / 100) % 6);
        b.px(bx - 4 + ex, 38 + hy + roar + emberStep, emberStep % 2 === 0 ? '#fde047' : '#ef4444');
        b.px(bx + 5 + ex, 37 + hy + roar + ((emberStep + 2) % 6), '#f97316');
      }

      if (casting) {
        // 大灾变炽焰爆发环绕
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 + opts.timeMs * 0.0055;
          b.rect(
            Math.round(bx + Math.cos(a) * 31),
            Math.round(48 + by + Math.sin(a) * 26),
            2,
            2,
            i % 2 === 0 ? '#fef08a' : '#ef4444'
          );
        }
      }
    };

    if (!isBack) {
      drawMadnessTailAndWings();
      drawMadnessBody();
      drawMadnessHead();
    } else {
      drawMadnessHead();
      drawMadnessBody();
      drawMadnessTailAndWings();
    }

    return flushBossCanvas();
  }

  // 莫卓克（与孪生倒影克卓莫共用完全一致的岩质结构，完全独立重绘，不沿用旧版轮廓）
  const t = opts.timeMs;
  const basaltBlack = isKohcrom ? '#141112' : '#111318';    // 主色玄武黑
  const basaltSlab = isKohcrom ? '#241e20' : '#1e222b';     // 玄武岩岩层主块
  const basaltRidge = isKohcrom ? '#383033' : '#323846';    // 嶙峋锋利棱角高光
  const basaltAbyss = '#07080b';                             // 深邃裂隙与岩缝暗部
  const ashDust = isKohcrom ? '#78716c' : '#64748b';        // 表面细碎火山灰
  const ashFine = isKohcrom ? '#a8a29e' : '#94a3b8';        // 细碎火山灰颗粒
  const crustCool = '#171419';                              // 熔岩表面缓慢冷却形成的深色硬壳
  const crustSkin = '#292129';
  const lavaDeep = '#c2410c';                               // 滚烫熔岩暗红橙
  const lavaOrange = isKohcrom ? '#f97316' : '#fb923c';     // 熔岩橘红
  const lavaWhiteHot = '#fde047';                           // 高温灼热内核与纹路核心
  const heatShimmer = isKohcrom
    ? 'rgba(249, 115, 22, 0.24)'
    : 'rgba(251, 146, 60, 0.20)';

  // 岩块撞击摩擦自带的沉闷震响节奏与偏移
  const impactBeat = Math.sin(t * 0.015);
  const grindPulse = Math.cos(t * 0.009);
  const quakeX =
    casting || hitting
      ? Math.round(Math.sin(t * 0.085) * 1.8)
      : Math.abs(impactBeat) > 0.86
        ? Math.round(impactBeat * 1.1)
        : 0;
  const quakeY =
    casting || hitting
      ? Math.round(Math.cos(t * 0.095) * 1.5)
      : Math.round(grindPulse * 0.8);
  const meander = Math.round(Math.sin(t * 0.0068) * 1.6);
  const driftPhase = Math.floor((t / 130) % 7);

  // 1. 地面阴影 + 岩块撞击摩擦沉闷震响波纹与体表持续散发热浪
  if (layers.shadow) {
    const sb = makePixBuf(W, H);
    sb.ellipse(midX + quakeX, 95, 27, 7.6, 'rgba(0, 0, 0, 0.48)');
    // 沉闷震响扩散环
    const shockR = 16 + ((Math.floor(t / 110) % 12) * 1.1);
    sb.ellipse(midX + quakeX, 95, shockR, shockR * 0.32, 'rgba(249, 115, 22, 0.16)');
    octx.drawImage(sb.canvas, 0, 0);
  }

  // 体表持续散发热浪（向上升腾的灼热气团与余烬微粒）
  for (let w = 0; w < 8; w++) {
    const waveAng = t * 0.0024 + (w / 8) * Math.PI * 2;
    const wx = Math.round(midX + quakeX + Math.cos(waveAng) * 23);
    const wy = Math.round(54 + bob + quakeY + Math.sin(waveAng * 1.3) * 22 - ((driftPhase + w) % 4));
    b.ellipse(wx, wy, 4.4, 2.2, heatShimmer);
    if (w % 2 === 0) {
      b.px(wx + ((driftPhase + w) % 3) - 1, wy - 2, w % 4 === 0 ? lavaOrange : lavaDeep);
    }
  }

  // 2. 粗壮岩柱巨肢 + 厚重脚掌 + 踩踏碎石迸散 + 岩层接触处渗出滚烫岩浆与冷却硬壳
  const drawColumnLimbs = () => {
    if (!layers.body) return;
    const stride = Math.round(stepPhase * 3.8);
    const legSpread = Math.round(8.8 * (1 - pose.sideFactor * 0.5));
    const lx = midX + quakeX - legSpread - 4 + stride;
    const rx = midX + quakeX + legSpread - 4 - stride;

    for (const [idx, [bx, lift, side]] of (
      [
        [lx, stride > 0 ? -1.8 : 0, -1],
        [rx, stride < 0 ? -1.8 : 0, 1],
      ] as const
    ).entries()) {
      const ly = Math.round(73 + lift + quakeY * 0.5);
      // 粗壮岩柱腿身（玄武黑 + 玄武岩层棱角）
      b.rect(bx, ly, 10, 17, basaltBlack);
      b.rect(bx, ly, 4, 17, basaltSlab);
      b.rect(bx + 7, ly, 3, 17, basaltAbyss);
      // 腿部棱角与龟裂熔岩纹路
      b.line(bx, ly + 2, bx, ly + 15, basaltRidge, 1);
      b.px(bx + 3, ly + 5 + (meander % 2), lavaOrange);
      b.px(bx + 4, ly + 6 + (meander % 2), lavaWhiteHot);
      b.px(bx + 5, ly + 11, lavaDeep);
      // 岩层接触渗出滚烫岩浆与局部冷却深色硬壳
      b.px(bx + 2, ly + 8, crustCool);
      b.px(bx + 6, ly + 9, lavaOrange);

      // 细碎火山灰覆于岩柱表面
      b.px(bx + 1, ly + 3, ashFine);
      b.px(bx + 5, ly + 13, ashDust);

      // 厚重脚掌
      const footY = ly + 15;
      b.rect(bx - 3, footY, 15, 6, basaltSlab);
      b.rect(bx - 3, footY, 15, 2, basaltRidge);
      b.rect(bx - 3, footY + 4, 15, 2, basaltBlack);
      b.px(bx + (side < 0 ? -2 : 11), footY + 2, lavaOrange);
      b.px(bx + 4, footY + 3, crustCool);

      // 踩踏时碎石迸散与熔岩火星飞溅
      if (moving || casting || Math.abs(impactBeat) > 0.75) {
        const burst = Math.round(Math.sin(t * 0.019 + idx * 1.7) * 3.2);
        const debrisX = bx + side * (7 + Math.abs(burst));
        const debrisY = 91 - Math.abs(burst);
        b.rect(debrisX, debrisY, 3, 2, basaltRidge);
        b.px(debrisX + side * 2, debrisY - 2, ashFine);
        b.px(bx + side * 6 - burst, 90, lavaOrange);
        b.px(bx + side * 4 + burst, 92, lavaWhiteHot);
        b.px(bx + side * 8, 92, crustCool);
      }
    }
  };

  // 3. 巍峨敦实玄武岩岩层躯干 + 密布龟裂 + 多处崩裂外露熔岩核 + 蜿蜒熔岩纹路 + 冷却深色硬壳 + 细碎火山灰
  const drawBasaltTorso = () => {
    if (!layers.body) return;
    const bw = Math.round(32 * pose.shoulderScale);
    const bLeft = Math.round(midX + quakeX - bw / 2);
    const by = 38 + bob + quakeY;

    // 巍峨敦实岩层主块与嶙峋锋利棱角
    b.rect(bLeft, by, bw, 36, basaltBlack);
    b.rect(bLeft, by, 6, 36, basaltSlab);
    b.rect(bLeft + 6, by, 3, 36, basaltRidge);
    b.rect(bLeft + bw - 7, by, 7, 36, basaltAbyss);

    // 顶部与侧缘嶙峋锋利岩角
    b.line(bLeft + 1, by + 2, bLeft - 3, by - 4, basaltRidge, 2);
    b.line(bLeft + 8, by, bLeft + 5, by - 6, basaltRidge, 2);
    b.line(bLeft + bw - 2, by + 2, bLeft + bw + 3, by - 4, basaltSlab, 2);
    b.px(bLeft - 3, by - 4, ashFine);
    b.px(bLeft + 5, by - 6, ashFine);

    // 躯体表层密布龟裂与蜿蜒游走的熔岩纹路
    for (let cy = by + 4; cy <= by + 31; cy += 5) {
      b.hline(bLeft + 1, bLeft + bw - 2, cy, basaltAbyss);
      const crackX = bLeft + 4 + ((cy * 5 + driftPhase * 3) % Math.max(4, bw - 8));
      b.px(crackX, cy - 1, basaltRidge);
      b.px(crackX + 1, cy + 1, ashDust);
    }

    // 表面蒙一层细碎火山灰
    for (let a = 0; a < 10; a++) {
      const ax = bLeft + 2 + ((a * 7 + driftPhase * 2) % Math.max(3, bw - 4));
      const ay = by + 2 + ((a * 5 + Math.floor(t / 220)) % 32);
      b.px(ax, ay, a % 2 === 0 ? ashFine : ashDust);
    }

    if (!isBack) {
      const fx = Math.round(midX + quakeX + cos * 5);
      // 岩壳崩裂处外露滚烫熔岩内核
      b.ellipse(fx, by + 16, 7.6, 8.8, basaltAbyss);
      b.ellipse(fx, by + 16, 5.8, 7.0, lavaDeep);
      b.ellipse(fx - 1, by + 15, 4.0, 4.8, lavaOrange);
      b.rect(fx - 1, by + 14, 2, 3, lavaWhiteHot);

      // 熔岩流动表面缓慢冷却形成的深色硬壳斑块
      b.ellipse(fx + 2, by + 18 + Math.round(meander * 0.4), 2.5, 1.8, crustCool);
      b.px(fx + 2, by + 18 + Math.round(meander * 0.4), crustSkin);

      // 蜿蜒游走的橘红熔岩纹路（在岩层间迂回延伸）
      b.line(bLeft + 2, by + 7, fx - 5, by + 11 + meander * 0.4, lavaOrange, 1);
      b.line(fx - 5, by + 11 + meander * 0.4, fx - 3, by + 15, lavaWhiteHot, 1);
      b.line(bLeft + bw - 3, by + 9, fx + 5, by + 13 - meander * 0.4, lavaOrange, 1);
      b.line(fx + 5, by + 13 - meander * 0.4, fx + 3, by + 18, lavaWhiteHot, 1);
      b.line(fx, by + 23, fx - 6 + meander * 0.5, by + 29, lavaDeep, 1);
      b.line(fx, by + 24, fx + 6 - meander * 0.5, by + 31, lavaOrange, 1);
      b.px(fx + meander, by + 25, lavaWhiteHot);
    } else {
      const bxMid = Math.round(midX + quakeX - cos * 3);
      b.rect(bxMid - 4, by + 3, 8, 28, basaltAbyss);
      b.rect(bxMid - 2, by + 4, 4, 26, basaltSlab);
      b.line(bxMid, by + 5, bxMid + meander * 0.5, by + 28, lavaOrange, 1);
      b.px(bxMid + meander * 0.5, by + 15, lavaWhiteHot);
      b.px(bxMid - 1, by + 21, crustCool);
    }

    // 粗壮岩柱双臂 + 岩层接触渗出滚烫岩浆与冷却硬壳
    const armLift = casting ? -8 : moving ? Math.round(stepPhase * 2.6) : Math.round(impactBeat * 1.2);
    const lArmX = bLeft - 9;
    const rArmX = bLeft + bw + 1;
    const lArmY = 42 + bob + quakeY + armLift;
    const rArmY = 42 + bob + quakeY - armLift;

    // 左岩柱臂与巨拳
    b.rect(lArmX, lArmY, 8, 22, basaltSlab);
    b.rect(lArmX, lArmY, 3, 22, basaltRidge);
    b.line(lArmX + 2, lArmY + 4, lArmX + 5, lArmY + 14 + meander * 0.4, lavaOrange, 1);
    b.px(lArmX + 4, lArmY + 12, crustCool);
    b.px(lArmX + 3, lArmY + 17, lavaWhiteHot);
    b.rect(lArmX - 1, lArmY + 20, 10, 8, basaltBlack);
    b.hline(lArmX - 1, lArmX + 8, lArmY + 20, basaltRidge);
    b.px(lArmX + 2, lArmY + 23, lavaOrange);
    b.px(lArmX + 6, lArmY + 24, crustCool);

    // 右岩柱臂与巨拳
    b.rect(rArmX, rArmY, 8, 22, basaltBlack);
    b.rect(rArmX, rArmY, 2, 22, basaltSlab);
    b.line(rArmX + 5, rArmY + 5, rArmX + 2, lArmY + 15 - armLift - meander * 0.4, lavaDeep, 1);
    b.px(rArmX + 3, rArmY + 11, crustCool);
    b.px(rArmX + 4, rArmY + 16, lavaOrange);
    b.rect(rArmX - 1, rArmY + 20, 10, 8, basaltAbyss);
    b.hline(rArmX - 1, rArmX + 8, rArmY + 20, basaltSlab);
    b.px(rArmX + 5, rArmY + 24, lavaOrange);
    b.px(rArmX + 2, rArmY + 25, crustCool);

    // 棱角嶙峋玄武岩块状巨肩 + 岩层接缝渗出滚烫岩浆与冷却硬壳
    const ls = 1 - cos * 0.14;
    const rs = 1 + cos * 0.14;
    for (const [sx, sc, side] of [
      [bLeft - 4, ls, -1],
      [bLeft + bw + 4, rs, 1],
    ] as const) {
      const sy = 39 + bob + quakeY + (side < 0 ? armLift * 0.45 : -armLift * 0.45);
      const sw = Math.max(8, Math.round(18 * sc));
      const sh = 14;
      const sLeft = Math.round(sx - sw / 2);
      const sTop = Math.round(sy - sh / 2);
      b.rect(sLeft, sTop, sw, sh, basaltBlack);
      b.rect(sLeft, sTop, Math.max(3, Math.round(sw * 0.45)), sh - 2, basaltSlab);
      b.rect(sLeft + Math.round(sw * 0.45), sTop, Math.max(2, Math.round(sw * 0.3)), 4, basaltRidge);
      // 锋利嶙峋块状岩尖与火山灰
      b.rect(sLeft + (side < 0 ? 1 : sw - 5), sTop - 4, 4, 4, basaltRidge);
      b.px(sLeft + (side < 0 ? 2 : sw - 4), sTop - 5, ashFine);
      // 岩层接触处渗出滚烫岩浆与冷却硬壳
      b.px(sx + side * 2, sy + 1, lavaOrange);
      b.px(sx + side * 3, sy + 2, lavaWhiteHot);
      b.px(sx, sy + 2, crustCool);
    }
  };

  // 4. 方块感棱角玄武岩巨首 + 正面裂隙汇聚橙红灼热熔岩光眼
  const drawBasaltHead = () => {
    if (!layers.head) return;
    const hx = midX + quakeX;
    const hy = bob + quakeY;
    const hw = 24;
    const hh = 20;
    const hLeft = Math.round(hx - hw / 2);
    const hTop = Math.round(16 + hy);

    b.rect(hLeft, hTop, hw, hh, basaltBlack);
    b.rect(hLeft, hTop, 11, hh - 3, basaltSlab);
    b.rect(hLeft + hw - 8, hTop + 4, 8, hh - 4, basaltAbyss);
    b.rect(hLeft + 2, hTop + 1, 7, 5, basaltRidge);

    // 方块感嶙峋锋利岩冠与火山灰
    b.rect(hLeft + 1, hTop - 5, 5, 5, basaltRidge);
    b.rect(hLeft + 9, hTop - 7, 6, 7, basaltRidge);
    b.rect(hLeft + 17, hTop - 4, 5, 4, basaltSlab);
    b.px(hLeft + 3, hTop - 6, ashFine);
    b.px(hLeft + 12, hTop - 8, ashFine);
    b.px(hx + 4, 19 + hy, lavaOrange);
    b.px(hx - 5, 19 + hy, lavaDeep);

    if (pose.faceAlpha > 0.08) {
      // 正面裂隙汇聚成橙红灼热熔岩光眼
      b.rect(hx - 8 + ex, 23 + hy, 6, 4, basaltAbyss);
      b.rect(hx + 2 + ex, 23 + hy, 6, 4, basaltAbyss);
      b.hline(hx - 7 + ex, hx - 3 + ex, 24 + hy, lavaDeep);
      b.hline(hx + 3 + ex, hx + 7 + ex, 24 + hy, lavaDeep);
      b.rect(hx - 6 + ex, 24 + hy, 3, 2, lavaOrange);
      b.rect(hx + 3 + ex, 24 + hy, 3, 2, lavaOrange);
      b.px(hx - 5 + ex, 24 + hy, lavaWhiteHot);
      b.px(hx + 4 + ex, 24 + hy, lavaWhiteHot);

      // 裂隙延伸与冷却硬壳/碎个不停的熔岩嘴部 + 岩浆口水滴落
      b.px(hx - 7 + ex, 27 + hy, lavaOrange);
      b.px(hx + 6 + ex, 27 + hy, crustCool);
      const jawChatter = Math.round(Math.sin(t * 0.034) * 1.4);
      const mouthOpenH = Math.max(1, 2 + Math.round((Math.sin(t * 0.042) + 1) * 1.1));
      const mouthY = 31 + hy + Math.round(jawChatter * 0.5);
      b.rect(hx - 5 + ex, mouthY, 10, mouthOpenH, basaltAbyss);
      b.hline(hx - 4 + ex, hx + 4 + ex, mouthY, lavaDeep);
      b.hline(hx - 4 + ex, hx + 4 + ex, mouthY + mouthOpenH - 1, lavaOrange);
      b.px(hx - 2 + ex + Math.round(Math.sin(t * 0.05) * 1.5), mouthY, lavaWhiteHot);
      b.px(hx + 2 + ex + Math.round(Math.cos(t * 0.046) * 1.5), mouthY + mouthOpenH - 1, lavaWhiteHot);

      // 嘴巴碎个不停时不断渗出岩浆口水滴落到地面，落地溅开
      const salivaCycle = (t * 0.0024) % 1;
      const mouthOriginX = Math.round(hx + ex + Math.sin(t * 0.038) * 1.8);
      const mouthOriginY = mouthY + mouthOpenH;
      const salivaGroundY = 95;
      if (salivaCycle < 0.78) {
        const st = salivaCycle / 0.78;
        const dropY = Math.round(mouthOriginY + (salivaGroundY - mouthOriginY) * (st * st));
        const dropX = Math.round(mouthOriginX + Math.sin(st * Math.PI * 2) * 1.4);
        b.px(dropX, dropY - 2, lavaOrange);
        b.rect(dropX - 1, dropY - 1, 3, 2, lavaOrange);
        b.px(dropX, dropY - 1, lavaWhiteHot);
        b.px(dropX, dropY + 1, lavaDeep);
      } else {
        const sp = (salivaCycle - 0.78) / 0.22;
        b.ellipse(mouthOriginX, salivaGroundY, 2.2 + sp * 3.8, 1 + sp * 1.2, lavaDeep);
        b.ellipse(mouthOriginX, salivaGroundY, 1.4 + sp * 2.2, 0.7 + sp * 0.7, lavaOrange);
        b.px(mouthOriginX, salivaGroundY, lavaWhiteHot);
        const spl = Math.round(Math.sin(sp * Math.PI) * 3);
        b.px(mouthOriginX - 2, salivaGroundY - 1 - spl, lavaOrange);
        b.px(mouthOriginX + 2, salivaGroundY - 1 - Math.max(0, spl - 1), lavaWhiteHot);
      }
    }
  };

  if (!isBack) {
    drawBasaltTorso();
    drawColumnLimbs();
    drawBasaltHead();
  } else {
    drawBasaltHead();
    drawColumnLimbs();
    drawBasaltTorso();
  }

  // 5. 莫卓克自身岩层/裂隙渗出滚烫岩浆滴落到地面，落地后形成地面灼热熔岩池/溅落点
  if (layers.body) {
    const dropSpecs: Array<{ srcX: number; srcY: number; landX: number; speed: number; phase: number }> = [
      { srcX: midX + quakeX - 6, srcY: 54 + bob + quakeY, landX: midX + quakeX - 11, speed: 0.0014, phase: 0.1 },
      { srcX: midX + quakeX + 7, srcY: 58 + bob + quakeY, landX: midX + quakeX + 12, speed: 0.0017, phase: 1.9 },
      { srcX: midX + quakeX - 2, srcY: 66 + bob + quakeY, landX: midX + quakeX - 4, speed: 0.0019, phase: 3.7 },
    ];
    const groundY = 95;
    for (const d of dropSpecs) {
      const cycle = ((t * d.speed + d.phase) % 1 + 1) % 1;
      const fallT = Math.min(1, cycle / 0.78);
      const easeFall = fallT * fallT;
      const curX = Math.round(d.srcX + (d.landX - d.srcX) * fallT);
      const curY = Math.round(d.srcY + (groundY - d.srcY) * easeFall);

      if (cycle < 0.78) {
        // 岩浆液滴下落过程：拖尾亮核 + 橙红液滴 + 底部灼热尖端
        b.px(curX, curY - 2, lavaOrange);
        b.rect(curX - 1, curY - 1, 3, 2, lavaOrange);
        b.px(curX, curY - 1, lavaWhiteHot);
        b.px(curX, curY + 1, lavaDeep);
      } else {
        // 落到地面后扩散成灼热岩浆滩与跳动火星
        const poolP = (cycle - 0.78) / 0.22;
        const rx = 2.4 + poolP * 4.2;
        const ry = 1.1 + poolP * 1.4;
        b.ellipse(d.landX, groundY, rx, ry, lavaDeep);
        b.ellipse(d.landX, groundY, Math.max(1.2, rx * 0.65), Math.max(0.7, ry * 0.65), lavaOrange);
        b.px(d.landX, groundY, lavaWhiteHot);
        const splashH = Math.round(Math.sin(poolP * Math.PI) * 3);
        b.px(d.landX - 2, groundY - 1 - splashH, lavaOrange);
        b.px(d.landX + 2, groundY - 1 - Math.max(0, splashH - 1), lavaWhiteHot);
      }
    }
  }

  const outlined = applyPixelOutline(b.canvas, '#050609');
  octx.drawImage(outlined, 0, 0);

  if (hitting) {
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = 'rgba(251, 146, 60, 0.45)';
    octx.fillRect(0, 0, W, H);
    octx.globalCompositeOperation = 'source-over';
  }

  return spriteCanvas;
    },
  });
}

/** 渲染巨龙之魂 6 种小怪与召唤物（64×76 精雕像素） */
export type YorsahjBloodColor = 'red' | 'green' | 'yellow' | 'blue' | 'purple' | 'black';

export function renderDsAddPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: {
    addId: DsAddId;
    rad: number;
    timeMs: number;
    scale?: number;
    bloodColor?: YorsahjBloodColor;
  }
) {
  const { pose, cos, sin } = getContinuousPose(opts.rad);
  const bob = Math.round(Math.sin(opts.timeMs * 0.009) * 1.6);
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
    namespace: 'ds_add',
    modelId: opts.addId,
    modelVersion: 'ds-add-v2',
    variantKey: `y:${yawBucket}${opts.bloodColor ? `:c:${opts.bloodColor}` : ''}`,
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
      const bob = Math.round(Math.sin(bTimeMs * 0.009) * 1.6);
      void bob;
      void bTimeMs;

  if (opts.addId === 'TWILIGHT_DRAKONID') {
    // 暮光狂热龙人（狂热祭司战士重绘）：
    // 暗紫黑硬质鳞片泛冷光 + 细微龟裂 + 鳞缝夹冷灰霜雾 + 黑雾沿四肢缓慢游走
    // 背脊弯棘如刀锋 + 身形前倾蓄势 + 粗旧皮绳缠绕关节 + 细锐发黑微卷利爪
    // 龙头低伏狭长 + 幽红竖瞳像余烬 + 下颌细须沾暗色涎液 + 颚周飘淡紫黑烟
    // 半透翼膜布满蓝紫脉络 + 肩背褪色暮光布条（暗金锤形纹）+ 胸前锈蚀金属护符 + 前臂旧铁护片磨出亮痕
    // 粗壮分节长尾 + 尾尖浮黑紫火团
    const t = opts.timeMs;
    const dir = cos >= -0.08 ? 1 : -1;
    const lunge = Math.round(Math.sin(t * 0.01) * 1.4);
    const breath = Math.round(Math.cos(t * 0.008) * 1.1);
    const frostDrift = Math.floor((t / 150) % 5);
    const smokeDrift = Math.floor((t / 135) % 6);
    const emberPulse = 0.5 + 0.5 * Math.sin(t * 0.015);

    // 色板定义
    const scaleBase = '#281d38';      // 暗紫黑硬质龙鳞主色
    const scaleDeep = '#150f21';      // 龙鳞深暗沟壑
    const scaleCoolLight = '#7c8ba8'; // 鳞片泛出的冷光高光
    const frostMist = '#94a3b8';      // 鳞缝冷灰霜雾
    const frostMistSoft = '#64748b';
    const voidMistDark = '#0c0912';   // 沿四肢缓慢游走的黑雾
    const voidMistMid = '#221833';
    const emberRedCore = '#ef4444';   // 幽红竖瞳余烬
    const emberRedBright = '#fca5a5';
    const emberRedDim = '#7f1d1d';
    const salivaDark = '#2a0d18';     // 下颌细须暗色涎液
    const salivaSheen = '#6b21a8';
    const jawSmokePurple = '#a855f7'; // 颚周淡紫黑烟
    const jawSmokeDark = '#3b0764';
    const wingMembrane = '#211833';   // 半透翼膜底色
    const wingVeinBlue = '#3b82f6';   // 翼膜蓝紫脉络
    const wingVeinViolet = '#9333ea';
    const clothFaded = '#4a3f59';     // 褪色暮光布条
    const clothShadow = '#2c2438';
    const hammerGold = '#ca8a04';     // 暗金锤形纹
    const hammerBright = '#eab308';
    const amuletRust = '#78350f';     // 胸前锈蚀金属护符
    const amuletVerdi = '#2d4f46';    // 锈蚀铜绿/暗斑
    const bracerIron = '#3f3f46';     // 前臂旧铁护片
    const bracerScuff = '#e4e4e7';    // 磨出的亮痕
    const ropeOld = '#6b4f35';        // 关节粗旧皮绳
    const ropeDark = '#3d2b1c';
    const clawBlack = '#09070d';      // 细锐发黑利爪
    const tailFireOuter = '#581c87';  // 尾尖黑紫火团外焰
    const tailFireMid = '#1e1b4b';    // 尾尖黑紫火团暗核
    const tailFireSpark = '#d8b4fe';  // 火团跳动火花

    // 1. 粗壮分节长尾 + 尾尖浮黑紫火团
    const tailBaseX = midX - dir * 5;
    const tailBaseY = 53 + bob + 1;
    const tailSeg1X = midX - dir * 12;
    const tailSeg1Y = 57 + bob + Math.round(lunge * 0.5);
    const tailSeg2X = midX - dir * 18;
    const tailSeg2Y = 56 + bob + breath;
    const tailTipX = midX - dir * 23;
    const tailTipY = 53 + bob - breath;

    b.line(tailBaseX, tailBaseY, tailSeg1X, tailSeg1Y, scaleBase, 5);
    b.line(tailSeg1X, tailSeg1Y, tailSeg2X, tailSeg2Y, scaleBase, 4);
    b.line(tailSeg2X, tailSeg2Y, tailTipX, tailTipY, scaleDeep, 3);
    // 尾节分界环与冷光棱线
    b.px(tailSeg1X, tailSeg1Y - 2, scaleCoolLight);
    b.px(tailSeg1X, tailSeg1Y + 2, scaleDeep);
    b.px(tailSeg2X, tailSeg2Y - 2, scaleCoolLight);
    b.px(tailSeg2X, tailSeg2Y + 2, scaleDeep);
    // 尾节背刺
    b.px(tailSeg1X - dir, tailSeg1Y - 3, scaleCoolLight);
    b.px(tailSeg2X - dir, tailSeg2Y - 2, frostMist);

    // 尾尖上方悬浮跳动的黑紫火团
    const flameX = tailTipX - dir * 2 + Math.round(Math.sin(t * 0.014) * 1.2);
    const flameY = tailTipY - 4 - Math.abs(Math.round(Math.cos(t * 0.012) * 1.5));
    b.ellipse(flameX, flameY, 3.6, 3.2, tailFireOuter);
    b.ellipse(flameX, flameY + 1, 2.1, 1.8, tailFireMid);
    b.px(flameX, flameY - 3 - (smokeDrift % 2), tailFireSpark);
    b.px(flameX - dir * 2, flameY - 2, jawSmokePurple);
    b.px(flameX + dir * 2, flameY - 1, voidMistDark);

    // 2. 半透翼膜布满蓝紫脉络（身形前倾微展）
    const wingWave = Math.round(Math.sin(t * 0.01) * 2.2);
    const lWingTipX = midX - 18;
    const rWingTipX = midX + 18;
    const wingTopY = 26 + bob + wingWave;
    const wingBotY = 44 + bob + Math.round(wingWave * 0.5);
    // 左翼膜与蓝紫脉络
    b.line(midX - 5, 34 + bob + 1, lWingTipX, wingTopY, scaleDeep, 2);
    b.line(midX - 5, 35 + bob + 1, lWingTipX + 1, wingBotY, wingMembrane, 3);
    b.line(midX - 7, 35 + bob + 1, lWingTipX + 3, wingTopY + 5, wingVeinBlue, 1);
    b.line(midX - 9, 36 + bob + 1, lWingTipX + 4, wingBotY - 3, wingVeinViolet, 1);
    // 右翼膜与蓝紫脉络
    b.line(midX + 5, 34 + bob + 1, rWingTipX, wingTopY, scaleDeep, 2);
    b.line(midX + 5, 35 + bob + 1, rWingTipX - 1, wingBotY, wingMembrane, 3);
    b.line(midX + 7, 35 + bob + 1, rWingTipX - 3, wingTopY + 5, wingVeinViolet, 1);
    b.line(midX + 9, 36 + bob + 1, rWingTipX - 4, wingBotY - 3, wingVeinBlue, 1);

    // 3. 背脊弯棘如刀锋（前倾弧线排列）
    for (let i = 0; i < 5; i++) {
      const sy = 26 + i * 5 + bob + Math.round((i - 2) * 0.4 * dir);
      const sx = midX - dir * (3 - Math.min(2, i)) + (i < 2 ? dir : 0);
      const tipX = sx - dir * 5;
      const tipY = sy - 4;
      b.line(sx, sy, tipX, tipY, scaleDeep, 2);
      b.line(sx, sy - 1, tipX, tipY, scaleCoolLight, 1);
      b.px(tipX, tipY, frostMist);
    }

    // 4. 下肢：前倾蓄势、暗紫黑硬质鳞片泛冷光、关节粗旧皮绳、黑雾沿四肢游走、微卷发黑利爪
    const legPairs: Array<[number, number, number]> = [
      [midX - 8 + dir, 49 + bob + lunge, -1],
      [midX + 3 + dir, 51 + bob - lunge, 1],
    ];
    for (const [legX, ly, side] of legPairs) {
      b.rect(legX, ly, 5, 13, scaleBase);
      b.rect(legX, ly, 2, 13, scaleCoolLight);
      b.rect(legX + 3, ly, 2, 13, scaleDeep);
      // 细微龟裂
      b.px(legX + 2, ly + 2, scaleDeep);
      b.px(legX + 1, ly + 9, scaleDeep);
      // 关节粗旧皮绳缠绕
      b.rect(legX - 1, ly + 4, 7, 2, ropeOld);
      b.px(legX + 1, ly + 4, ropeDark);
      b.px(legX + 4, ly + 5, ropeDark);
      // 鳞缝冷灰霜雾
      b.px(legX - 1, ly + 7 - (frostDrift % 3), frostMistSoft);
      // 黑雾沿下肢缓慢游走
      const legSmokeY = ly + 1 + ((smokeDrift + (side > 0 ? 2 : 0)) % 11);
      b.px(legX + (side > 0 ? 4 : -1), legSmokeY, voidMistDark);
      b.px(legX + (side > 0 ? 5 : -2), Math.max(ly, legSmokeY - 1), voidMistMid);
      // 细锐发黑利爪（爪尖微卷）
      b.rect(legX - 1, ly + 13, 7, 2, clawBlack);
      b.px(legX - 2, ly + 13, clawBlack);
      b.px(legX - 2, ly + 14, scaleCoolLight);
      b.px(legX + 6, ly + 13, clawBlack);
      b.px(legX + 6, ly + 14, scaleCoolLight);
    }

    // 5. 躯体前倾蓄势：硬质鳞片、细微龟裂与冷光、肩背褪色暮光布条（暗金锤纹）、胸前锈蚀金属护符、鳞缝冷灰霜雾
    const torsoX = midX - 8 + dir * 2;
    const torsoY = 33 + bob + 1;
    b.rect(torsoX, torsoY, 17, 18, scaleBase);
    b.rect(torsoX, torsoY, 3, 18, scaleCoolLight);
    b.rect(torsoX + 13, torsoY, 4, 18, scaleDeep);
    // 鳞片细微龟裂纹路
    b.hline(torsoX + 1, torsoX + 15, torsoY + 5, scaleDeep);
    b.hline(torsoX + 1, torsoX + 15, torsoY + 12, scaleDeep);
    b.px(torsoX + 5, torsoY + 3, scaleDeep);
    b.px(torsoX + 11, torsoY + 9, scaleDeep);
    b.px(torsoX + 7, torsoY + 15, scaleCoolLight);

    // 肩背缠绕褪色暮光布条 + 暗金锤形纹
    b.rect(torsoX + 1, torsoY + 1, 15, 11, clothFaded);
    b.rect(torsoX + 1, torsoY + 1, 15, 2, clothShadow);
    b.line(torsoX + 2, torsoY + 11, torsoX + 14, torsoY + 5, clothShadow, 1);
    // 暗金锤形纹（竖柄 + 宽锤头）
    const hx = torsoX + 8;
    const hy = torsoY + 4;
    b.hline(hx - 2, hx + 2, hy, hammerBright);
    b.hline(hx - 1, hx + 1, hy + 1, hammerGold);
    b.px(hx, hy + 2, hammerGold);
    b.px(hx, hy + 3, hammerBright);

    // 胸前佩戴锈蚀金属护符
    const amX = torsoX + 8 + dir * 2;
    const amY = torsoY + 11;
    b.rect(amX - 2, amY - 1, 5, 4, amuletRust);
    b.px(amX, amY, hammerGold);
    b.px(amX - 2, amY + 2, amuletVerdi);
    b.px(amX + 2, amY - 1, amuletVerdi);

    // 鳞缝夹冷灰霜雾
    b.px(torsoX + 1, torsoY + 6 - (frostDrift % 4), frostMist);
    b.px(torsoX + 15, torsoY + 9 - ((frostDrift + 2) % 4), frostMistSoft);
    b.px(torsoX + 6, torsoY + 16 - (frostDrift % 3), frostMist);

    // 6. 前臂：旧铁护片磨出亮痕 + 关节粗旧皮绳 + 黑雾沿前臂游走 + 微卷发黑利爪
    const armX = midX + dir * 11;
    const armY = 39 + bob + 1 - Math.round(lunge * 0.4);
    b.rect(armX - 2, armY - 4, 5, 10, scaleBase);
    // 肘关节粗旧皮绳
    b.rect(armX - 3, armY - 3, 7, 2, ropeOld);
    b.px(armX, armY - 3, ropeDark);
    // 前臂旧铁护片与磨出的亮痕
    b.rect(armX - 2, armY, 5, 6, bracerIron);
    b.px(armX - 1, armY + 1, bracerScuff);
    b.px(armX, armY + 2, bracerScuff);
    b.px(armX + 1, armY + 4, bracerScuff);
    // 黑雾沿前臂缓慢游走
    const armSmokeY = armY - 2 + (smokeDrift % 9);
    b.px(armX + dir * 3, armSmokeY, voidMistDark);
    b.px(armX + dir * 4, Math.max(armY - 4, armSmokeY - 1), voidMistMid);
    // 细锐发黑利爪（爪尖微卷）
    b.px(armX - 1, armY + 7, clawBlack);
    b.px(armX - 1, armY + 8, scaleCoolLight);
    b.px(armX + 1, armY + 8, clawBlack);
    b.px(armX + 2, armY + 7, clawBlack);
    b.px(armX + 2, armY + 6, scaleCoolLight);

    // 7. 龙头低伏狭长 + 幽红竖瞳像余烬 + 下颌细须沾暗色涎液 + 颚周飘淡紫黑烟
    const headX = midX + dir * 4;
    const headY = 23 + bob + 1;
    // 低伏狭长龙首与前伸吻部
    b.ellipse(headX, headY, 8.2, 4.8, scaleBase);
    b.rect(headX + (dir > 0 ? 1 : -7), headY, 7, 4, scaleBase);
    b.px(headX - dir * 2, headY - 3, scaleCoolLight);
    b.px(headX + dir * 3, headY - 3, scaleCoolLight);
    b.px(headX - dir * 5, headY - 4, scaleDeep);
    // 幽红竖瞳像余烬
    if (pose.faceAlpha > 0.12) {
      const eyeX = headX + dir * 3 + Math.round(ex * 0.4);
      b.rect(eyeX, headY - 2, 1, 3, emberRedCore);
      b.px(eyeX, headY - 1, emberPulse > 0.5 ? emberRedBright : emberRedDim);
    }
    // 下颌细须沾暗色涎液
    b.px(headX + dir * 2, headY + 4, salivaDark);
    b.px(headX + dir * 3, headY + 5, salivaDark);
    b.px(headX + dir * 4, headY + 6, salivaSheen);
    b.px(headX + dir * 5, headY + 5, salivaDark);
    // 颚周飘淡紫黑烟
    b.px(headX - dir * 4, headY + 2 - (smokeDrift % 4), jawSmokePurple);
    b.px(headX - dir * 5, headY + 1 - ((smokeDrift + 1) % 4), jawSmokeDark);
    b.px(headX + dir * 6, headY + 2 - ((smokeDrift + 2) % 4), jawSmokePurple);
    b.px(headX + dir * 1, headY + 5 - (frostDrift % 3), jawSmokeDark);
  } else if (opts.addId === 'LAVA_DRAKE') {
    // 炽热熔岩幼龙：焦黑玄武岩鳞甲与龟裂、细碎黑灰、短钝熔浆角、琥珀色灼热竖瞳、口鼻淡白烟缕、背脊短棘、翼膜岩浆脉络、短粗四肢与赤红发烫爪尖、腹部透光鳞片、分段带棘长尾与尾尖浮动熔浆、体表热浪光晕、滴落岩浆凝成黑渣
    const t = opts.timeMs;
    const hover = Math.round(Math.sin(t * 0.0085) * 2.5);
    const flap = Math.round(Math.sin(t * 0.013) * 4.5);
    const tailWag = Math.round(Math.sin(t * 0.011 + 0.8) * 3);
    const dir = cos >= -0.1 ? 1 : -1;

    const basaltDark = '#151215';
    const basaltMid = '#262124';
    const basaltHi = '#3a3237';
    const ashGrey = '#52525b';
    const lavaDeep = '#9a3412';
    const lavaCore = '#f97316';
    const lavaHot = '#fde047';
    const amberEye = '#f59e0b';
    const clawHot = '#ef4444';

    const baseY = 44 + hover;
    const headX = midX + dir * 9;
    const headY = baseY - 9;

    // 1. 体表断续升腾热浪光晕
    const wavePhase = Math.floor((t / 140) % 7);
    for (let i = -2; i <= 2; i++) {
      const wx = midX + i * 5 + Math.round(Math.sin(t * 0.01 + i) * 1.5);
      const wy = baseY - 16 - wavePhase + Math.abs(i);
      if ((i + wavePhase) % 2 === 0) {
        b.px(wx, wy, '#fb923c');
        b.px(wx + dir, wy - 2, '#fde047');
      }
    }

    // 2. 分段带棘长尾 + 尾尖浮动熔浆
    const tailRootX = midX - dir * 8;
    const tailRootY = baseY + 2;
    const tailMidX = midX - dir * 16;
    const tailMidY = baseY + 5 + Math.round(tailWag * 0.5);
    const tailTipX = midX - dir * 23;
    const tailTipY = baseY + 3 + tailWag;

    b.line(tailRootX, tailRootY, tailMidX, tailMidY, basaltMid, 4);
    b.line(tailMidX, tailMidY, tailTipX, tailTipY, basaltDark, 3);
    b.px(Math.round((tailRootX + tailMidX) / 2), Math.round((tailRootY + tailMidY) / 2) - 1, lavaCore);
    b.px(Math.round((tailMidX + tailTipX) / 2), Math.round((tailMidY + tailTipY) / 2) - 1, lavaDeep);
    b.px(tailRootX - dir * 2, tailRootY - 3, basaltHi);
    b.px(tailMidX - dir * 2, tailMidY - 3, lavaCore);
    const tipFloatY = tailTipY + Math.round(Math.sin(t * 0.014) * 2.2);
    b.ellipse(tailTipX - dir * 2, tipFloatY, 4.2, 3.6, lavaDeep);
    b.ellipse(tailTipX - dir * 2, tipFloatY, 2.6, 2.2, lavaCore);
    b.px(tailTipX - dir * 2, tipFloatY - 1, lavaHot);

    // 3. 薄脆双翼 + 翼膜布满岩浆脉络
    const wingTipY = baseY - 18 + flap;
    const farWingX = midX - dir * 18;
    const nearWingX = midX + dir * 16;
    b.line(midX - dir * 3, baseY - 6, farWingX, wingTipY, basaltDark, 3);
    b.line(midX - dir * 2, baseY - 5, farWingX + dir * 2, wingTipY + 5, '#451a13', 3);
    b.line(midX - dir * 3, baseY - 5, farWingX + dir * 3, wingTipY + 3, lavaCore, 1);
    b.line(midX + dir * 2, baseY - 7, nearWingX, wingTipY - 2, basaltHi, 3);
    b.line(midX + dir * 2, baseY - 6, nearWingX - dir * 2, wingTipY + 5, '#5c1d14', 4);
    b.line(midX + dir * 3, baseY - 5, nearWingX - dir * 3, wingTipY + 2, lavaCore, 1);
    b.px(Math.round((midX + nearWingX) / 2), Math.round((baseY - 6 + wingTipY) / 2), lavaHot);

    // 4. 短粗四肢 + 赤红发烫爪尖
    const legSwing = Math.round(Math.sin(t * 0.011) * 2);
    b.rect(midX - dir * 6 - 2, baseY + 3 - legSwing, 5, 7, basaltDark);
    b.px(midX - dir * 6 - 2, baseY + 10 - legSwing, clawHot);
    b.px(midX - dir * 6, baseY + 10 - legSwing, lavaHot);
    b.rect(midX + dir * 4 - 2, baseY + 3 + legSwing, 5, 7, basaltMid);
    b.px(midX + dir * 4 - 1, baseY + 10 + legSwing, clawHot);
    b.px(midX + dir * 4 + 1, baseY + 10 + legSwing, lavaHot);

    // 5. 焦黑玄武岩躯干、龟裂纹路、短小背棘与偏薄透光腹部
    b.ellipse(midX, baseY, 10.5, 7.2, basaltMid);
    b.ellipse(midX - dir * 2, baseY - 2, 7.5, 4.5, basaltHi);
    b.ellipse(midX + dir * 1, baseY + 3.5, 6.2, 3.2, lavaDeep);
    b.ellipse(midX + dir * 1, baseY + 3.8, 4.0, 1.8, lavaCore);
    b.px(midX + dir * 1, baseY + 3.5, lavaHot);
    b.line(midX - 5, baseY - 3, midX + 3, baseY + 2, lavaCore, 1);
    b.line(midX + 2, baseY - 4, midX - 2, baseY + 3, lavaDeep, 1);
    b.px(midX - 1, baseY - 1, lavaHot);
    for (let s = 0; s < 4; s++) {
      const sx = midX - dir * (7 - s * 3);
      const sy = baseY - 6 - (s % 2);
      b.px(sx, sy, basaltDark);
      b.px(sx, sy - 1, s % 2 === 0 ? lavaCore : basaltHi);
    }

    // 6. 幼龙头部、短钝龙角缠绕熔浆纹路、琥珀色灼热竖瞳与口鼻淡白烟缕
    b.ellipse(headX, headY, 6.2, 5.0, basaltMid);
    b.ellipse(headX + dir * 2, headY + 1, 3.8, 3.0, basaltDark);
    b.px(headX - dir * 1, headY - 2, lavaCore);
    b.px(headX - dir * 3, headY - 4, ashGrey);
    const hornX = headX - dir * 3;
    const hornY = headY - 4;
    b.line(hornX, hornY, hornX - dir * 3, hornY - 4, basaltDark, 2);
    b.px(hornX - dir * 1, hornY - 1, lavaCore);
    b.px(hornX - dir * 2, hornY - 3, lavaHot);
    if (pose.faceAlpha > 0.12) {
      const eyeX = headX + dir * 3 + Math.round(ex * 0.4);
      const eyeY = headY - 1;
      b.rect(eyeX, eyeY - 1, 1, 3, amberEye);
      b.px(eyeX, eyeY, lavaHot);
    }
    const puff = Math.floor((t / 150) % 8);
    const snoutX = headX + dir * 6;
    const snoutY = headY + 1;
    b.px(snoutX + dir * (puff % 3), snoutY - puff, puff > 4 ? '#cbd5e1' : '#e2e8f0');
    b.px(snoutX + dir * ((puff + 1) % 3) + 1, snoutY - puff - 1, '#94a3b8');

    // 7. 表层浮着细碎黑灰 + 滴落的岩浆接触空气凝成黑渣
    for (let a = 0; a < 5; a++) {
      const ax = midX - 11 + ((a * 5 + Math.floor(t / 260)) % 22);
      const ay = baseY - 11 + ((a * 3 + Math.floor(t / 190)) % 14);
      b.px(ax, ay, ashGrey);
    }
    const dropCycle = (t % 1600) / 1600;
    const dropX = midX + dir * 2;
    if (dropCycle < 0.65) {
      const dy = Math.round(baseY + 6 + (dropCycle / 0.65) * 14);
      b.px(dropX, dy, lavaCore);
      b.px(dropX, dy + 1, lavaHot);
    } else {
      const slagY = baseY + 20;
      b.rect(dropX - 1, slagY, 3, 2, '#27272a');
      b.px(dropX, slagY - 1, '#3f3f46');
    }
  } else if (opts.addId === 'yorsahj_blood') {
    // 六色软泥血滴：中型凝胶畸变史莱姆 · 圆润不规则团状 · 主色半透
    // 胶体质地水润粘稠 · 轮廓持续缓慢波动变形 · 表层薄滑水膜柔和反光 · 边缘不断微微流淌拉伸
    // 体内悬浮细碎气泡与扭曲暗色杂质 · 无固定五官 · 体表随机鼓起大小不一的软凸起 · 受压塌陷回弹
    // 底部附着少量淤泥碎屑 · 落地时轻微震颤 · 体表不时滴落透明粘稠汁液 · 整体软滑富有弹性 · 无硬质结构
    const t = opts.timeMs;
    const palettes: Array<{
      outer: string;
      mid: string;
      core: string;
      film: string;
      spec: string;
      impurity: string;
      silt: string;
    }> = [
      {
        outer: 'rgba(153, 27, 27, 0.72)',
        mid: 'rgba(220, 38, 38, 0.56)',
        core: 'rgba(248, 113, 113, 0.38)',
        film: 'rgba(254, 202, 202, 0.52)',
        spec: 'rgba(255, 255, 255, 0.78)',
        impurity: 'rgba(42, 12, 18, 0.78)',
        silt: '#3b2428',
      }, // 血红
      {
        outer: 'rgba(63, 98, 18, 0.72)',
        mid: 'rgba(101, 163, 13, 0.56)',
        core: 'rgba(163, 230, 53, 0.38)',
        film: 'rgba(217, 249, 157, 0.52)',
        spec: 'rgba(255, 255, 255, 0.78)',
        impurity: 'rgba(24, 34, 10, 0.78)',
        silt: '#2e331e',
      }, // 酸绿
      {
        outer: 'rgba(161, 98, 7, 0.72)',
        mid: 'rgba(202, 138, 4, 0.56)',
        core: 'rgba(250, 204, 21, 0.38)',
        film: 'rgba(254, 240, 138, 0.52)',
        spec: 'rgba(255, 255, 255, 0.78)',
        impurity: 'rgba(45, 29, 6, 0.78)',
        silt: '#382d1a',
      }, // 暗黄
      {
        outer: 'rgba(30, 64, 175, 0.72)',
        mid: 'rgba(37, 99, 235, 0.56)',
        core: 'rgba(96, 165, 250, 0.38)',
        film: 'rgba(191, 219, 254, 0.52)',
        spec: 'rgba(255, 255, 255, 0.78)',
        impurity: 'rgba(12, 22, 54, 0.78)',
        silt: '#1f293d',
      }, // 钴蓝
      {
        outer: 'rgba(88, 28, 135, 0.72)',
        mid: 'rgba(126, 34, 206, 0.56)',
        core: 'rgba(192, 132, 252, 0.38)',
        film: 'rgba(233, 213, 255, 0.52)',
        spec: 'rgba(255, 255, 255, 0.78)',
        impurity: 'rgba(29, 10, 48, 0.78)',
        silt: '#2b2038',
      }, // 暗紫
      {
        outer: 'rgba(24, 24, 27, 0.78)',
        mid: 'rgba(39, 39, 42, 0.62)',
        core: 'rgba(82, 82, 91, 0.42)',
        film: 'rgba(161, 161, 170, 0.48)',
        spec: 'rgba(244, 244, 245, 0.74)',
        impurity: 'rgba(9, 9, 11, 0.86)',
        silt: '#27272a',
      }, // 深黑
    ];
    const BLOOD_COLOR_INDEX: Record<YorsahjBloodColor, number> = {
      red: 0,
      green: 1,
      yellow: 2,
      blue: 3,
      purple: 4,
      black: 5,
    };
    const pal =
      opts.bloodColor != null
        ? palettes[BLOOD_COLOR_INDEX[opts.bloodColor] ?? 0]!
        : palettes[Math.floor(t / 720) % palettes.length]!;

    // 受压塌陷回弹与落地轻微震颤（阻尼弹性波形 + 边缘流淌拉伸）
    const bounceCycle = (t % 1650) / 1650;
    const pressImpulse =
      bounceCycle < 0.22
        ? Math.sin((bounceCycle / 0.22) * Math.PI)
        : Math.exp(-(bounceCycle - 0.22) * 5.2) * Math.cos((bounceCycle - 0.22) * 18) * 0.42;
    const landJitterX = Math.round(
      Math.sin(t * 0.043) * (bounceCycle < 0.55 ? (1 - bounceCycle / 0.55) * 1.4 : 0.35)
    );
    const landJitterY = Math.round(
      Math.cos(t * 0.051) * (bounceCycle < 0.55 ? (1 - bounceCycle / 0.55) * 1.2 : 0.25)
    );

    const blobX = midX + landJitterX;
    const blobY = 50 + bob * 0.65 + landJitterY + Math.round(pressImpulse * 2.2);
    const rxBase = 13.5 + pressImpulse * 2.6;
    const ryBase = 12.2 - pressImpulse * 2.4;

    // 底部附着少量淤泥碎屑与水润泥渍
    const siltY = 63 + Math.round(pressImpulse * 1.1);
    b.ellipse(blobX, siltY + 1, 11.5 + pressImpulse * 1.4, 2.6, 'rgba(28, 22, 26, 0.52)');
    b.rect(blobX - 8, siltY, 3, 2, pal.silt);
    b.rect(blobX + 2, siltY + 1, 4, 2, pal.impurity);
    b.px(blobX - 4, siltY + 2, pal.silt);
    b.px(blobX + 7, siltY, pal.silt);

    // 轮廓持续缓慢波动变形 + 边缘不断微微流淌拉伸（圆润不规则团状，无硬质结构）
    const lobeCount = 12;
    for (let i = 0; i < lobeCount; i++) {
      const ang = (i / lobeCount) * Math.PI * 2 + Math.sin(t * 0.0018 + i) * 0.14;
      const slowWave = Math.sin(t * 0.0032 + i * 1.7) * 1.5 + Math.cos(t * 0.0021 - i * 2.3) * 1.1;
      const stretchOut =
        Math.sin(ang) > 0.35
          ? Math.max(0, Math.sin(t * 0.0045 + i * 1.3)) * 2.4
          : Math.max(0, Math.cos(t * 0.0038 + i * 0.9)) * 1.3;
      const rLobe = 4.6 + slowWave * 0.45 + pressImpulse * (Math.abs(Math.cos(ang)) * 1.1);
      const px = Math.round(blobX + Math.cos(ang) * (rxBase * 0.62 + slowWave * 0.55));
      const py = Math.round(
        blobY + Math.sin(ang) * (ryBase * 0.62 + slowWave * 0.55) + stretchOut * 0.45
      );
      b.ellipse(px, py, rLobe, rLobe * (0.88 - pressImpulse * 0.12), pal.outer);

      // 边缘微微流淌拉伸的粘稠胶舌
      if (i % 3 === 0) {
        const dripStretch = Math.round((0.5 + 0.5 * Math.sin(t * 0.0052 + i * 2.1)) * 3.4);
        b.ellipse(px + Math.round(Math.cos(ang) * 1.5), py + 2 + Math.round(dripStretch * 0.5), 2.1, 1.8 + dripStretch * 0.45, pal.mid);
      }
    }

    // 主体半透凝胶团与内部光晕层次
    b.ellipse(blobX, blobY, rxBase, ryBase, pal.outer);
    b.ellipse(
      blobX + Math.round(Math.sin(t * 0.003) * 1.3),
      blobY + Math.round(Math.cos(t * 0.0026) * 1.1),
      rxBase * 0.78,
      ryBase * 0.76,
      pal.mid
    );
    b.ellipse(
      blobX - 1.5 + Math.round(Math.cos(t * 0.0035) * 1.2),
      blobY - 2 + Math.round(Math.sin(t * 0.0029) * 1.2),
      rxBase * 0.46,
      ryBase * 0.44,
      pal.core
    );

    // 体表随机鼓起大小不一的软凸起（随时间缓慢移位与涨缩）
    const bumps: Array<[number, number, number]> = [
      [-7.5, -4.5, 3.1],
      [7.2, -3.2, 2.4],
      [-5.8, 5.2, 2.7],
      [6.4, 4.8, 3.3],
      [1.2, -8.2, 2.2],
      [-1.8, 7.6, 2.0],
    ];
    bumps.forEach(([bxOff, byOff, bRad], idx) => {
      const pulse = 0.68 + 0.32 * Math.sin(t * 0.0044 + idx * 1.9);
      const driftX = Math.round(Math.sin(t * 0.0023 + idx * 2.4) * 1.6);
      const driftY = Math.round(Math.cos(t * 0.0027 + idx * 1.5) * 1.4);
      const rad = Math.max(1.5, bRad * pulse + pressImpulse * (byOff > 0 ? 0.6 : -0.35));
      const pbx = Math.round(blobX + bxOff + driftX);
      const pby = Math.round(blobY + byOff + driftY);
      b.ellipse(pbx, pby, rad * 1.12, rad * 0.96, pal.mid);
      b.ellipse(pbx - 0.8, pby - 0.8, rad * 0.65, rad * 0.55, pal.film);
    });

    // 体内悬浮细碎气泡与扭曲暗色杂质（无固定五官）
    for (let g = 0; g < 7; g++) {
      const a = t * 0.0028 + g * 1.15;
      const gx = Math.round(blobX + Math.cos(a * 1.1 + g) * (rxBase * 0.48));
      const gy = Math.round(blobY + Math.sin(a * 0.9 - g * 0.7) * (ryBase * 0.46));
      const gr = g % 2 === 0 ? 1.5 : 1.1;
      b.ellipse(gx, gy, gr, gr, pal.film);
      b.px(gx, gy - 0.5, pal.spec);
    }
    for (let m = 0; m < 5; m++) {
      const ma = -t * 0.0022 + m * 1.45;
      const mx = Math.round(blobX + Math.cos(ma) * (rxBase * 0.42));
      const my = Math.round(blobY + Math.sin(ma * 1.3 + m) * (ryBase * 0.42));
      const bend = Math.round(Math.sin(t * 0.006 + m * 2.2) * 1.5);
      b.line(mx - 1, my, mx + 1 + bend, my + 2, pal.impurity, 1);
      b.px(mx + bend, my + 1, pal.impurity);
    }

    // 表层薄滑水膜与柔和反光（高光随波动轻微游走）
    const filmShiftX = Math.round(Math.sin(t * 0.0031) * 1.2);
    const filmShiftY = Math.round(Math.cos(t * 0.0028) * 1.0);
    b.ellipse(
      blobX - 2.5 + filmShiftX,
      blobY - 4.8 + filmShiftY,
      rxBase * 0.56,
      ryBase * 0.28,
      pal.film
    );
    b.ellipse(
      blobX - 4.2 + filmShiftX,
      blobY - 6.2 + filmShiftY,
      2.8,
      1.5,
      pal.spec
    );
    b.px(blobX + 3.5 - filmShiftX, blobY - 5.2 + filmShiftY, pal.film);

    // 体表不时滴落透明粘稠汁液（沿胶体边缘滑落、拉丝并滴落）
    const dripPhase = (t % 1400) / 1400;
    if (dripPhase < 0.85) {
      const dropOriginX = Math.round(blobX + Math.sin(Math.floor(t / 1400) * 2.7) * 8.5);
      const dropStartY = Math.round(blobY + ryBase * 0.72);
      const fallDist = dripPhase * 11.5;
      const curDropY = Math.round(dropStartY + fallDist);

      // 透明粘稠汁液牵丝
      if (dripPhase < 0.58) {
        b.line(dropOriginX, dropStartY - 1, dropOriginX, curDropY, 'rgba(226, 232, 240, 0.45)', 1);
      }
      // 透明粘稠液滴本身
      b.ellipse(dropOriginX, curDropY, 1.8, 2.3, 'rgba(203, 213, 225, 0.58)');
      b.px(dropOriginX - 0.5, curDropY - 1, 'rgba(255, 255, 255, 0.82)');
    }
  } else if (opts.addId === 'ice_tomb') {
    // 独立模型：【冰霜之墓】中小型覆冰石墓（冰蓝/冷白/青灰、墓盖与石碑开裂、霜壳冰棱、缝隙淡蓝冷光、积雪碎冰与阴冷雾气）
    const t = opts.timeMs;
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.0075);
    const shimmer = Math.floor(t / 120) % 8;

    const slateHi = '#64748b';
    const slateMain = '#475569';
    const slateDark = '#273244';
    const iceBlue = '#38bdf8';
    const iceCyan = '#22d3ee';
    const frostWhite = '#e0f2fe';
    const snowBright = '#f8fafc';
    const mistCold = 'rgba(186, 230, 253, 0.24)';

    const tombX = midX;
    const tombTop = 37 + Math.round(bob * 0.25);

    b.ellipse(tombX, 62, 16, 4.8, '#cbd5e1');
    b.ellipse(tombX, 62, 11, 2.8, snowBright);
    b.px(tombX - 13, 61, frostWhite);
    b.px(tombX + 12, 62, iceBlue);
    b.px(tombX - 8, 64, mistCold);

    for (let i = 0; i < 4; i++) {
      const floatY = 54 - ((shimmer + i * 3) % 22);
      const fx = tombX + (i % 2 === 0 ? -13 : 13) + Math.round(Math.sin(t * 0.005 + i * 1.7) * 2.0);
      b.ellipse(fx, floatY + 2, 3.4, 1.8, mistCold);
      b.px(fx, floatY, i % 2 === 0 ? frostWhite : iceCyan);
    }

    b.rect(tombX - 6, tombTop - 8, 7, 13, slateMain);
    b.rect(tombX - 6, tombTop - 8, 2, 13, slateHi);
    b.line(tombX - 3, tombTop - 7, tombX - 1, tombTop + 4, slateDark, 1);
    b.px(tombX - 2, tombTop - 2, iceBlue);

    b.rect(tombX - 9, tombTop + 4, 18, 15, slateMain);
    b.rect(tombX - 9, tombTop + 4, 3, 15, slateHi);
    b.rect(tombX + 6, tombTop + 4, 3, 15, slateDark);

    b.rect(tombX - 10, tombTop + 2, 20, 4, frostWhite);
    b.hline(tombX - 10, tombX + 9, tombTop + 2, snowBright);
    b.line(tombX - 2, tombTop + 2, tombX + 1, tombTop + 17, '#0f172a', 1);
    b.px(tombX - 1, tombTop + 5, pulse > 0.35 ? iceBlue : frostWhite);
    b.px(tombX, tombTop + 10, iceBlue);
    b.px(tombX - 4, tombTop + 14, iceCyan);

    b.hline(tombX - 8, tombX + 7, tombTop + 7, iceBlue);
    b.line(tombX - 7, tombTop + 6, tombX - 7, tombTop + 11, frostWhite, 1);
    b.line(tombX + 4, tombTop + 6, tombX + 4, tombTop + 12, frostWhite, 1);
    b.px(tombX + 4, tombTop + 12, snowBright);
  } else if (opts.addId === 'conduit_crystal') {
    // 独立模型：【传导水晶】中小型冰系亡灵能量水晶（浅蓝/银白/冷青、细长多面、内部冰雾冷光沿纹路传导、底座冻结碎石冰层、周围漂浮冰晶粒子与寒气）
    const t = opts.timeMs;
    const shimmer = Math.floor(t / 120) % 8;

    const slateHi = '#64748b';
    const slateDark = '#273244';
    const iceBlue = '#38bdf8';
    const iceCyan = '#22d3ee';
    const frostWhite = '#e0f2fe';
    const snowBright = '#f8fafc';
    const mistCold = 'rgba(186, 230, 253, 0.24)';

    const cryX = midX;
    const cryBot = 60;
    const cryTop = 22 + bob;
    const cryMidY = Math.round((cryTop + cryBot) * 0.52);

    b.ellipse(cryX, 62, 14, 4.5, '#0e7490');
    b.ellipse(cryX, 62, 9, 2.8, iceBlue);
    b.px(cryX - 10, 61, frostWhite);
    b.px(cryX + 10, 61, frostWhite);

    for (let i = 0; i < 4; i++) {
      const floatY = 54 - ((shimmer + i * 3) % 24);
      const fx = cryX + (i % 2 === 0 ? -11 : 11) + Math.round(Math.sin(t * 0.005 + i * 1.7) * 2.0);
      b.ellipse(fx, floatY + 2, 3.4, 1.8, mistCold);
      b.px(fx, floatY, i % 2 === 0 ? frostWhite : iceCyan);
    }

    b.rect(cryX - 7, cryBot - 3, 14, 4, slateDark);
    b.hline(cryX - 8, cryX + 7, cryBot - 3, frostWhite);
    b.px(cryX - 6, cryBot - 2, slateHi);
    b.px(cryX + 5, cryBot - 2, iceBlue);

    b.rect(cryX - 4, cryTop + 5, 8, cryBot - cryTop - 7, '#0e7490');
    b.rect(cryX - 3, cryTop + 5, 3, cryBot - cryTop - 7, iceCyan);
    b.rect(cryX, cryTop + 6, 2, cryBot - cryTop - 9, frostWhite);
    b.line(cryX - 4, cryTop + 5, cryX, cryTop, iceCyan, 2);
    b.line(cryX + 4, cryTop + 5, cryX, cryTop, frostWhite, 2);
    b.px(cryX, cryTop, snowBright);

    const conduitY = cryTop + 4 + ((shimmer * 3) % Math.max(6, cryBot - cryTop - 8));
    b.ellipse(cryX, cryMidY, 3.2, 5.5, 'rgba(224, 242, 254, 0.34)');
    b.line(cryX - 2, cryTop + 7, cryX + 2, cryMidY, frostWhite, 1);
    b.line(cryX + 2, cryMidY, cryX - 2, cryBot - 5, iceBlue, 1);
    b.hline(cryX - 3, cryX + 3, conduitY, snowBright);
    b.px(cryX, conduitY - 1, iceCyan);
    b.px(cryX, conduitY + 1, iceBlue);
  } else if (opts.addId === 'corruption_tentacle') {
    // 独立模型：【腐蚀触须】紫黑古神腐蚀触须
    const sway = Math.round(Math.sin(opts.timeMs * 0.011) * 3.2);
    b.ellipse(midX, 62, 11, 4.5, '#2e1065');
    b.line(midX, 62, midX + sway * 0.5, 44 + bob, '#3b0764', 7);
    b.line(midX + sway * 0.5, 44 + bob, midX + sway, 24 + bob, '#4c1d95', 5);
    b.line(midX + sway * 0.4, 60, midX + sway * 0.8, 26 + bob, '#9333ea', 2);
    b.px(midX + sway, 22 + bob, '#f0abfc');
    b.px(midX + sway - 2, 24 + bob, '#d8b4fe');
  } else if (opts.addId === 'hideous_amalgamation') {
    // 独立模型：【丑陋的融合怪】熔岩黑曜臃肿融合怪
    const pulse = Math.round(Math.sin(opts.timeMs * 0.012) * 1.4);
    b.ellipse(midX, 49 + bob, 13.5 + pulse * 0.4, 14.5, '#18181b');
    b.ellipse(midX - 1, 48 + bob, 10, 10.5, '#7f1d1d');
    b.ellipse(midX - 1, 48 + bob, 5.5, 6, '#f97316');
    b.px(midX - 1, 47 + bob, '#fef08a');
    b.rect(midX - 5, 38 + bob, 3, 2, '#fde047');
    b.rect(midX + 3, 38 + bob, 3, 2, '#fde047');
  } else if (opts.addId === 'elementium_tentacle') {
    // 独立模型：【四肢触角】熔岩黑曜巨爪触角
    b.ellipse(midX, 51 + bob, 12.5, 14.5, '#18181b');
    b.line(midX - 5, 57 + bob, midX + 3, 40 + bob, '#ea580c', 3);
    b.line(midX - 8, 42 + bob, midX - 10, 29 + bob, '#52525b', 3);
    b.line(midX + 2, 39 + bob, midX + 4, 26 + bob, '#52525b', 3);
    b.px(midX - 10, 29 + bob, '#fde047');
    b.px(midX + 4, 26 + bob, '#fde047');
  } else {
    // 独立模型：【源质箭】拖尾炽热源质陨石箭
    const fall = Math.floor((opts.timeMs / 90) % 8);
    const bx = midX;
    const by = 22 + fall * 3;
    b.line(bx + 7, by - 13, bx, by, '#f97316', 3);
    b.line(bx + 5, by - 10, bx, by, '#fef08a', 1);
    b.ellipse(bx, by, 5.0, 5.0, '#ef4444');
    b.px(bx, by, '#ffffff');
  }

  const outlined = applyPixelOutline(b.canvas, '#07090f');
  octx.drawImage(outlined, 0, 0);

      return spriteCanvas;
    },
  });
}

/** 渲染巨龙之魂 3 种特色地形与机制机关（100ms 离散分桶缓存 + 严格 modelHash 校验） */
export function renderDsPropPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  propId: DsPropId,
  timeMs: number,
  scale = 2.2,
  anchor: 'center' | 'bottom-center' = 'center'
) {
  const W = 80;
  const H = 64;
  const animBucket = computeAnimBucket(timeMs, 100, 12);
  const bucketTimeMs = animBucket * 100;

  displayBucketedSprite({
    ctx,
    cx,
    cy,
    width: W,
    height: H,
    scale,
    offsetY: anchor === 'bottom-center' && propId === 'ds_pillar' ? Math.round(11 * scale) : 0,
    anchor,
    namespace: 'ds_prop',
    modelId: propId,
    modelVersion: 'ds-prop-v2',
    variantKey: 'default',
    yawBucket: 0,
    animBucket,
    bucketTimeMs,
    buildSprite: (tBucket) => {
      const b = makePixBuf(W, H);
      const midX = 40;
      const midY = 36;
      const pulse = Math.round(Math.sin(tBucket * 0.009) * 2);
      void midY;
      void pulse;

  if (propId === 'ds_pillar') {
    // 独立模型：【碎石柱】中小型废墟场景石柱 · 亡灵遗迹色系（青灰/暗褐/尘土灰） · 柱身断裂倾斜、裂纹深浅交错、风化凹坑与石屑、参差断口、柱脚塌裂、周围碎石/尘土/残骨、厚重破败
    const t = timeMs;
    const dustStep = Math.floor(t / 135) % 8;
    const slateMain = '#4b5563';   // 青灰主色
    const slateHi = '#64748b';     // 青灰石棱
    const slateDark = '#27303f';   // 深浅裂纹与暗部
    const brownDark = '#3d281a';   // 暗褐风化凹坑与残块
    const brownMid = '#593d2b';    // 暗褐石屑与塌裂土石
    const ashDust = '#9ca3af';     // 尘土灰
    const boneShard = '#e2e8f0';   // 周围残骨

    const colX = midX;
    const colBaseY = 53;

    // 底部尘土晕染与散落碎石、残骨
    b.ellipse(colX, colBaseY + 2, 16, 4.5, 'rgba(156, 163, 175, 0.25)');
    // 散落碎石块
    b.rect(colX - 16, colBaseY, 4, 3, slateDark);
    b.rect(colX - 12, colBaseY + 1, 3, 2, brownMid);
    b.rect(colX + 9, colBaseY, 4, 3, slateMain);
    b.rect(colX + 13, colBaseY + 1, 3, 2, brownDark);
    // 周围残骨与尘土灰粒
    b.line(colX - 10, colBaseY + 2, colX - 7, colBaseY + 3, boneShard, 1);
    b.px(colX + 7, colBaseY + 2, boneShard);
    b.px(colX - 14, colBaseY - 1, ashDust);
    b.px(colX + 11, colBaseY - 2, ashDust);

    // 柱脚塌裂（暗褐与青灰碎裂基座）
    b.rect(colX - 10, colBaseY - 5, 20, 6, slateDark);
    b.rect(colX - 9, colBaseY - 4, 7, 5, slateMain);
    b.rect(colX + 2, colBaseY - 4, 7, 4, brownDark);
    b.px(colX - 10, colBaseY - 1, brownMid); // 柱脚塌裂缺口
    b.px(colX + 9, colBaseY - 1, '#090d16');

    // 柱身断裂倾斜 + 参差断口（向左微倾断裂，顶部参差锯齿断口）
    b.line(colX - 1, colBaseY - 4, colX - 5, 19, slateMain, 11);
    b.line(colX - 5, colBaseY - 4, colX - 9, 19, slateHi, 3);
    b.line(colX + 4, colBaseY - 4, colX, 19, slateDark, 3);
    // 参差断口
    b.rect(colX - 11, 17, 5, 3, slateHi);
    b.rect(colX - 6, 18, 4, 3, brownMid);
    b.rect(colX - 2, 16, 4, 4, slateMain);
    b.rect(colX + 2, 19, 3, 2, brownDark);

    // 柱身深浅交错裂纹与风化凹坑、石屑
    b.line(colX - 7, 23, colX - 3, 32, slateDark, 1);
    b.line(colX - 3, 32, colX - 6, 42, '#090d16', 1); // 深裂纹
    b.line(colX + 1, 26, colX - 2, 37, brownDark, 1);
    b.line(colX + 3, 35, colX + 1, 46, slateDark, 1);
    // 风化凹坑与石屑
    b.rect(colX - 6, 28, 3, 2, brownDark);
    b.rect(colX + 1, 31, 2, 2, brownDark);
    b.px(colX - 4, 24, ashDust);
    b.px(colX + 2, 40, ashDust);
    b.px(colX - 8, 21 - (dustStep % 4), ashDust); // 石屑/尘土微粒
    b.px(colX + 4, 22 - ((dustStep + 2) % 4), brownMid);
  } else if (propId === 'ds_resonance_crystal') {
    // 独立模型：【共鸣水晶】半通透淡青蓝色晶体 · 无气泡杂质 · 内部折射散光 + 平时极淡缓流纹路 / 激活时沿裂隙脉动波纹光流与晶棱一闪一振
    const t = timeMs;
    const crystalX = midX;
    const baseY = 62;
    const resCycle = (t * 0.00042) % 1;
    const activeRes = resCycle >= 0.56;
    const activeT = activeRes ? (resCycle - 0.56) / 0.44 : 0;
    const throb = activeRes ? Math.sin(activeT * Math.PI * 5) * Math.sin(activeT * Math.PI) : 0;
    const joltY = activeRes ? Math.round(throb * 1.6 - Math.abs(throb) * 1.1) : Math.round(Math.sin(t * 0.0025) * 0.4);
    const topY = 26 + joltY;
    const botY = 59 + joltY;
    const midCrystalY = Math.round((topY + botY) * 0.5);

    const idleVeil = 'rgba(186, 230, 253, 0.14)';
    const idleStream = 'rgba(125, 211, 252, 0.22)';
    const facetDark = '#0e7490';
    const facetAqua = '#22d3ee';
    const facetIce = '#bae6fd';
    const edgeLight = '#e0f2fe';
    const coreFlash = '#ffffff';

    // 半通透淡青蓝色多面晶体（无气泡杂质，干净棱面与折射光带）
    b.line(crystalX, topY, crystalX - 7, topY + 8, facetDark, 2);
    b.line(crystalX, topY, crystalX + 7, topY + 8, facetAqua, 2);
    b.rect(crystalX - 7, topY + 8, 14, botY - topY - 12, facetDark);
    b.rect(crystalX - 5, topY + 7, 10, botY - topY - 10, facetAqua);
    b.rect(crystalX - 2, topY + 4, 5, botY - topY - 7, facetIce);
    b.line(crystalX - 7, botY - 4, crystalX, botY + 2, facetDark, 2);
    b.line(crystalX + 7, botY - 4, crystalX, botY + 2, facetAqua, 2);

    // 晶体内部光线折射散开（斜向折射光束与扇形散射点）
    const refractAngle = activeRes ? Math.sin(t * 0.009) * 2.2 : Math.sin(t * 0.0018) * 0.7;
    const refractAlpha = activeRes ? 0.52 + Math.abs(throb) * 0.35 : 0.16;
    b.line(
      crystalX - 1,
      topY + 6,
      Math.round(crystalX - 5 + refractAngle),
      midCrystalY + 3,
      `rgba(224, 242, 254, ${refractAlpha.toFixed(2)})`,
      1
    );
    b.line(
      crystalX + 1,
      topY + 7,
      Math.round(crystalX + 5 - refractAngle),
      midCrystalY + 5,
      `rgba(186, 230, 253, ${(refractAlpha * 0.9).toFixed(2)})`,
      1
    );

    // 内部裂隙纹路：平时极淡、缓慢流动；激活共鸣时泛起脉动式波纹光流
    const crackWave = activeRes
      ? Math.round(Math.sin(activeT * Math.PI * 6) * 2.2)
      : Math.round(Math.sin(t * 0.0016) * 0.9);
    const crackColor = activeRes
      ? Math.abs(throb) > 0.45
        ? coreFlash
        : edgeLight
      : idleStream;
    b.line(
      crystalX - 4,
      topY + 11 + Math.round(crackWave * 0.4),
      crystalX + 1,
      midCrystalY + crackWave,
      activeRes ? facetIce : idleVeil,
      1
    );
    b.line(
      crystalX + 1,
      midCrystalY + crackWave,
      crystalX + 4,
      botY - 6 - Math.round(crackWave * 0.4),
      crackColor,
      activeRes ? 2 : 1
    );
    b.line(
      crystalX + 4,
      midCrystalY - 2 - crackWave,
      crystalX - 3,
      botY - 7 + Math.round(crackWave * 0.5),
      activeRes ? edgeLight : idleVeil,
      1
    );

    // 晶棱光线游走与一闪一振高光
    const edgePos = activeRes
      ? topY + 2 + ((activeT * 2.4) % 1) * (botY - topY - 4)
      : topY + 5 + ((t * 0.00025) % 1) * (botY - topY - 10);
    const ey = Math.round(edgePos);
    const prismFlash = activeRes && Math.abs(throb) > 0.35;
    b.line(crystalX, topY, crystalX, botY + 1, activeRes ? edgeLight : idleStream, 1);
    b.px(crystalX - 6, ey, prismFlash ? coreFlash : activeRes ? edgeLight : idleStream);
    b.px(crystalX + 6, Math.min(botY, ey + 3), prismFlash ? coreFlash : activeRes ? facetIce : idleVeil);
    b.px(crystalX, topY + 1, prismFlash ? coreFlash : edgeLight);
  } else if (propId === 'ds_void_orb') {
    // 独立模型：【崩解之球】中小型死灵法术浮空能量球（暗紫/幽绿/黑灰、碎裂尸气/骨屑/暗影能量拧成、不规则边缘、腐烂灵光旋转、幽魂面纱、周围碎骨/尘粒/崩解波纹、腐朽裂解感）
    const t = timeMs;
    const rot = t * 0.0065;
    const step = Math.floor(t / 115);

    const orbX = midX;
    const orbY = 30 + Math.round(Math.sin(t * 0.007) * 2.2);
    const voidDark = '#1e0b36';     // 暗紫深部
    const voidMid = '#4c1d95';      // 暗紫暗影能量
    const ashGrey = '#27272a';      // 黑灰尸气与碎屑
    const ashDust = '#64748b';      // 黑灰尘粒
    const rotGreen = '#22c55e';     // 幽绿腐烂灵光
    const rotBright = '#86efac';    // 幽绿亮光
    const wraithVeil = 'rgba(216, 180, 254, 0.42)';
    const boneCol = '#e2e8f0';

    // 周围崩解波纹与腐朽裂解环
    const rippleR = 12 + ((step % 5) * 1.5);
    b.ellipse(orbX, orbY, rippleR, rippleR * 0.72, 'rgba(74, 222, 128, 0.24)');
    b.ellipse(orbX, orbY, rippleR * 0.75, rippleR * 0.55, 'rgba(147, 51, 234, 0.26)');

    // 碎裂尸气、骨屑与暗影能量拧成的不规则边缘团块
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + rot * 0.65;
      const radDist = 8.0 + ((i % 3) - 1) * 1.6;
      const lx = Math.round(orbX + Math.cos(a) * radDist);
      const ly = Math.round(orbY + Math.sin(a) * radDist);
      b.ellipse(lx, ly, 3.6, 3.0, i % 2 === 0 ? voidMid : ashGrey);
    }
    b.ellipse(orbX, orbY, 8.8, 8.2, voidDark);
    b.ellipse(orbX - 1, orbY - 1, 6.0, 5.6, voidMid);

    // 内部腐烂灵光旋转与球体骨屑/尸气纹理
    for (let s = 0; s < 4; s++) {
      const sa = rot * 1.4 + (s / 4) * Math.PI * 2;
      const gx = Math.round(orbX + Math.cos(sa) * 4.4);
      const gy = Math.round(orbY + Math.sin(sa) * 4.0);
      b.px(gx, gy, s % 2 === 0 ? rotGreen : rotBright);
      b.px(Math.round(orbX - Math.cos(sa) * 3.4), Math.round(orbY - Math.sin(sa) * 3.0), '#4ade80');
    }
    b.px(orbX - 2, orbY, boneCol);
    b.px(orbX + 2, orbY + 1, ashDust);

    // 表面缠绕幽魂面纱
    b.line(orbX - 7, orbY - 4, orbX + 6, orbY - 2, wraithVeil, 1);
    b.line(orbX - 6, orbY + 3, orbX + 7, orbY + 1, wraithVeil, 1);

    // 周围漂浮碎骨、尘粒与裂解碎片
    for (let k = 0; k < 8; k++) {
      const ka = -rot * 0.85 + (k / 8) * Math.PI * 2;
      const dist = 13.0 + ((step + k) % 3) * 1.6;
      const px = Math.round(orbX + Math.cos(ka) * dist);
      const py = Math.round(orbY + Math.sin(ka) * dist);
      if (k % 3 === 0) {
        b.px(px, py, boneCol); // 碎骨
      } else if (k % 3 === 1) {
        b.px(px, py, k % 2 === 0 ? rotGreen : ashDust); // 尘粒与腐化微光
      } else {
        b.px(px, py, '#a855f7');
      }
    }
  } else if (propId === 'ds_ship_fire') {
    // 独立模型：【飞艇火区】分段桁架蒙皮飞艇 + 巨大饱满氦气气囊包裹在骨架内部、轮廓舒展 + 尾部两个独立突出的发动机短舱爆炸起火
    const t = timeMs;
    const step = Math.floor(t / 115);

    const zoneX = midX;
    const hullY = 33;
    const charBlack = '#141316';    // 焦黑底色与烧焦处
    const hullWood = '#5c3a21';     // 枯木棕船身与吊舱/短舱木质结构
    const woodDark = '#3b2312';     // 枯木棕暗部
    const metalRib = '#475569';     // 金属桁架骨架
    const metalHi = '#94a3b8';      // 金属桁架高光
    const balloonMain = '#7c2d12';  // 巨大饱满氦气气囊深橙褐蒙皮
    const balloonMid = '#c2410c';   // 气囊饱满中调
    const balloonHi = '#ea580c';    // 气囊受光高亮
    const flameOrange = '#f97316';  // 亮橙火焰
    const flameBright = '#fde047';  // 炽亮焰心
    const smokeGrey = '#52606d';    // 烟青灰浓烟
    const smokeLight = '#7b8794';

    // 1. 舒展轮廓的巨大饱满氦气气囊（包裹在骨架内部，分段蒙皮鼓胀）
    const bagLeft = zoneX - 24;
    const bagRight = zoneX + 14;
    const bagCenterX = (bagLeft + bagRight) * 0.5;
    b.ellipse(bagCenterX, hullY - 4, 21, 10.5, balloonMain);
    b.ellipse(bagCenterX - 2, hullY - 5, 17, 7.8, balloonMid);
    b.ellipse(bagCenterX - 4, hullY - 7, 11.5, 4.4, balloonHi);

    // 2. 飞艇分段桁架蒙皮骨架（纵向主弦梁 + 分段肋环 + 斜撑桁架）
    const segXs = [zoneX - 22, zoneX - 13, zoneX - 4, zoneX + 5, zoneX + 14];
    b.line(zoneX - 24, hullY - 12, zoneX + 16, hullY - 11, metalHi, 2);
    b.line(zoneX - 24, hullY + 4, zoneX + 16, hullY + 5, metalRib, 2);
    b.line(zoneX - 26, hullY - 4, zoneX + 17, hullY - 3, woodDark, 2);
    for (let i = 0; i < segXs.length; i++) {
      const sx = segXs[i]!;
      const topRibY = hullY - 12 + Math.abs(i - 2) * 1.2;
      const botRibY = hullY + 5 - Math.abs(i - 2) * 1.0;
      b.line(sx, topRibY, sx, botRibY, i % 2 === 0 ? metalHi : metalRib, 2);
      if (i < segXs.length - 1) {
        const nx = segXs[i + 1]!;
        b.line(sx, topRibY + 1, nx, botRibY - 1, 'rgba(148, 163, 184, 0.55)', 1);
        b.line(sx, botRibY - 1, nx, topRibY + 1, 'rgba(71, 85, 105, 0.55)', 1);
      }
    }

    // 船身下方悬挂木质吊舱与尾翼安定面
    b.rect(zoneX - 15, hullY + 7, 17, 5, hullWood);
    b.hline(zoneX - 15, zoneX + 1, hullY + 7, woodDark);
    b.line(zoneX - 24, hullY - 5, zoneX - 31, hullY - 12, metalRib, 2);
    b.line(zoneX - 24, hullY - 2, zoneX - 31, hullY + 6, hullWood, 2);

    // 3. 飞艇尾部向外伸出的两个独立突出发动机短舱 + 爆炸起火
    const flick = step % 2;
    const nacelles: Array<{ nx: number; ny: number; side: number }> = [
      { nx: zoneX - 29, ny: hullY - 7, side: -1 },
      { nx: zoneX - 28, ny: hullY + 7, side: 1 },
    ];
    for (const [idx, nac] of nacelles.entries()) {
      // 独立突出短舱支架与短舱外壳
      b.line(zoneX - 21, hullY + nac.side * 4, nac.nx + 3, nac.ny, metalHi, 2);
      b.rect(nac.nx - 5, nac.ny - 3, 9, 6, woodDark);
      b.rect(nac.nx - 4, nac.ny - 2, 7, 4, hullWood);
      b.rect(nac.nx - 5, nac.ny - 3, 3, 6, charBlack); // 爆炸烧焦破口

      // 短舱爆炸起火火球与外焰
      const blastR = 4.2 + ((step + idx) % 2) * 1.1;
      b.ellipse(nac.nx - 3, nac.ny - flick * nac.side * 0.6, blastR * 1.25, blastR * 1.05, '#dc2626');
      b.ellipse(nac.nx - 3, nac.ny - flick * nac.side * 0.6, blastR * 0.85, blastR * 0.72, flameOrange);
      b.ellipse(nac.nx - 2, nac.ny, blastR * 0.45, blastR * 0.4, flameBright);
      b.px(nac.nx - 2, nac.ny, '#ffffff');
    }

    // 尾部爆炸浓烟翻卷与飞溅火星
    for (let sm = 0; sm < 5; sm++) {
      const rise = (step + sm * 2) % 10;
      const sx = zoneX - 28 + Math.round(Math.sin(t * 0.005 + sm * 1.5) * 4.2);
      const sy = hullY - 12 - rise * 1.4;
      b.ellipse(sx, sy, 4.0 + rise * 0.22, 2.3, sm % 2 === 0 ? smokeGrey : smokeLight);
    }
    b.px(zoneX - 33, hullY - 11 - (step % 4), flameOrange);
    b.px(zoneX - 31, hullY + 11 - ((step + 2) % 4), flameBright);
    b.px(zoneX + 12, hullY - 9 - ((step + 1) % 4), flameOrange);
  } else if (propId === 'ds_spine_plate') {
    // 独立模型：【龙背装甲】大型黑龙背部嵌合装甲（暗金属灰/熔岩橙红/焦黑、厚重分段合金板甲、粗大锈蚀铆钉入开裂焦黑鳞肉、熔蚀凹坑/撞击砸痕、甲缝流熔岩沿沟槽下淌、边缘翘起锋利、局部受热泛红、灼烧炭黑、顺背脊排布棘刺、裂隙间肌肉隆起、持续溢黑烟与热浪）
    const t = timeMs;
    const step = Math.floor(t / 110);

    const plateX = midX;
    const metalDark = '#272c35';
    const metalMid = '#4b5563';
    const charBlack = '#121316';
    const muscleFlesh = '#451a03';
    const heatRed = '#b91c1c';
    const lavaOrange = '#f97316';
    const lavaBright = '#fde047';
    const rustDark = '#7c2d12';
    const rustLight = '#9a3412';

    const smokeRise = step % 9;
    b.ellipse(plateX - 5, 17 - smokeRise * 1.3, 4.5, 2.1, 'rgba(39, 39, 42, 0.36)');
    b.ellipse(plateX + 6, 19 - ((smokeRise + 3) % 9) * 1.2, 3.8, 1.9, 'rgba(251, 146, 60, 0.22)');

    b.ellipse(plateX, 39, 18.5, 13.5, charBlack);
    b.ellipse(plateX - 5, 35, 6.5, 4.8, muscleFlesh);
    b.ellipse(plateX + 6, 42, 6.5, 4.8, muscleFlesh);
    b.px(plateX - 4, 35, lavaOrange);
    b.px(plateX + 5, 42, lavaOrange);

    for (const [spX, spY, spH] of [
      [plateX - 12, 24, 6],
      [plateX - 4, 21, 7],
      [plateX + 4, 21, 7],
      [plateX + 12, 24, 6],
    ] as const) {
      b.line(spX, spY + spH, spX, spY, metalMid, 2);
      b.px(spX, spY, spY === 21 ? lavaBright : metalDark);
    }

    for (const [py, ph, pIdx] of [
      [25, 11, 0],
      [38, 11, 1],
    ] as const) {
      const pxL = plateX - 14;
      const pw = 28;
      b.rect(pxL, py, pw, ph, pIdx === 0 ? metalDark : heatRed);
      b.rect(pxL, py, 4, ph, metalMid);
      b.rect(pxL + pw - 5, py, 5, ph, charBlack);
      b.hline(pxL - 1, pxL + pw, py, pIdx === 0 ? '#94a3b8' : lavaOrange);
      b.px(pxL - 1, py - 1, '#cbd5e1');
      b.px(pxL + pw, py - 1, '#94a3b8');
      b.rect(pxL + 17, py + 2, 5, 4, charBlack);
      b.rect(pxL + 5, py + 3, 3, 2, '#09090b');
      b.px(pxL + 6, py + 3, lavaOrange);
      b.line(pxL + 12, py + 2, pxL + 15, py + 6, '#09090b', 1);
      for (const [rx, ry] of [
        [pxL + 2, py + 2],
        [pxL + pw - 3, py + 2],
        [pxL + 2, py + ph - 3],
        [pxL + pw - 3, py + ph - 3],
      ] as const) {
        b.rect(rx - 1, ry - 1, 3, 3, rustDark);
        b.px(rx, ry, rustLight);
      }
    }

    const grooveDrip = step % 6;
    b.hline(plateX - 13, plateX + 12, 36, lavaOrange);
    b.hline(plateX - 9, plateX + 8, 37, lavaBright);
    b.line(plateX - 5, 37, plateX - 5, 44 + grooveDrip, lavaOrange, 1);
    b.px(plateX - 5, 44 + grooveDrip, lavaBright);
    b.line(plateX + 6, 37, plateX + 6, 42 + ((grooveDrip + 2) % 6), '#ea580c', 1);
  } else {
    // 独立模型：【灼热坑】中型地面熔岩凹陷场景（炭黑/橘红/浅灰、地面塌陷浅坑、龟裂焦黑坑壁、岩缝涌翻滚熔浆缓慢回旋、坑沿酥脆岩石带细密裂纹、边缘冷却凝固熔岩硬壳与黑矿渣、热浪光晕、轻薄白烟、灼热气流、熔浆气泡破裂迸细碎火星）
    const t = timeMs;
    const step = Math.floor(t / 110);
    const wave = Math.sin(t * 0.0065);

    const pitX = midX;
    const pitY = 39;
    const coalBlack = '#111215';
    const rockChar = '#262930';
    const crustCool = '#374151';
    const ashLight = '#cbd5e1';
    const magmaOrange = '#f97316';
    const magmaCore = '#fde047';

    b.ellipse(pitX, pitY + 2, 22, 11.5, rockChar);
    b.ellipse(pitX, pitY + 2, 18.5, 8.8, coalBlack);
    b.line(pitX - 20, pitY - 2, pitX - 14, pitY + 1, ashLight, 1);
    b.line(pitX + 15, pitY - 3, pitX + 21, pitY, ashLight, 1);
    b.line(pitX - 11, pitY + 11, pitX - 6, pitY + 14, ashLight, 1);
    b.rect(pitX - 22, pitY + 5, 4, 3, crustCool);
    b.rect(pitX + 18, pitY + 5, 4, 3, coalBlack);
    b.px(pitX - 19, pitY + 8, crustCool);
    b.px(pitX + 19, pitY + 8, coalBlack);

    const swirlX = Math.round(Math.cos(t * 0.0055) * 4.0);
    const swirlY = Math.round(Math.sin(t * 0.0055) * 2.0);
    b.ellipse(pitX, pitY + 2, 15.5, 6.8, '#c2410c');
    b.ellipse(pitX + swirlX, pitY + 2 + swirlY, 10.5, 4.4, magmaOrange);
    b.ellipse(pitX - swirlX * 0.5, pitY + 2 - swirlY * 0.5, 5.2, 2.2, magmaCore);

    const bubPhase = step % 5;
    const bubX = pitX + ((bubPhase % 2 === 0 ? -1 : 1) * 5);
    const bubY = pitY + 2 - (bubPhase % 3);
    b.px(bubX, bubY, '#ffffff');
    b.px(bubX - 2, bubY - 2 - (bubPhase % 2), magmaOrange);
    b.px(bubX + 2, bubY - 3 - ((bubPhase + 1) % 2), magmaCore);

    const wispStep = step % 9;
    b.ellipse(pitX + Math.round(wave * 2), pitY - 6 - wispStep * 0.8, 13, 3.6, 'rgba(251, 146, 60, 0.22)');
    b.ellipse(pitX - 5 + Math.round(wave * 2.5), pitY - 10 - wispStep * 1.2, 5.0, 2.2, 'rgba(226, 232, 240, 0.28)');
    b.ellipse(pitX + 6 - Math.round(wave * 2), pitY - 13 - ((wispStep + 3) % 9) * 1.1, 4.2, 2.0, 'rgba(203, 213, 225, 0.24)');
    b.px(pitX - 2, pitY - 16 - (wispStep % 4), ashLight);
  }

      return applyPixelOutline(b.canvas, '#07090f');
    },
  });
}
