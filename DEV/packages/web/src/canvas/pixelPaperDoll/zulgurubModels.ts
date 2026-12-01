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
import { computeVerticalWeaponFromHand } from '../renderLayerSystem';
import {
  createCreatureRig3D,
  drawSpineCapsule,
  flushDepthSorted,
  type DepthDrawItem,
} from './creatureRig3D';

export type ZgBossId = 'venoxis' | 'mandokir' | 'kilnara' | 'zanzil' | 'jindo';
export type ZgAddId =
  | 'bloodvenom'
  | 'ohgan'
  | 'panther'
  | 'zanzili_zombie'
  | 'spirit'
  | 'TROLL_BERSERKER';
export type ZgPropId =
  | 'zg_cauldron_frost'
  | 'zg_cauldron_fire'
  | 'zg_cauldron_toxic'
  | 'zg_venom_pool'
  | 'zg_brittle_barrier'
  | 'zg_spirit_chains';

export interface ZgBossMeta {
  id: ZgBossId;
  name: string;
  title: string;
  accent: string;
  signature: string;
}

export const ZG_BOSSES_META: ZgBossMeta[] = [
  {
    id: 'venoxis',
    name: '高阶祭司温诺希斯',
    title: '一号 · 蛇神祭司',
    accent: '#84cc16',
    signature: '眼镜蛇金绿头冠 · 蛇鳞祭司袍 · 毒蛇权杖 · 施法双手聚毒球',
  },
  {
    id: 'mandokir',
    name: '血领主曼多基尔',
    title: '二号 · 血战巨魔领主',
    accent: '#ef4444',
    signature: '猩红羽冠骨面 · 兽骨尖刺重肩甲 · 斩首巨剑 · 施法高举蓄力',
  },
  {
    id: 'kilnara',
    name: '高阶祭司基尔娜拉',
    title: '三号 · 豹神女祭司',
    accent: '#f59e0b',
    signature: '黑豹牙饰头冠 · 金纹豹皮战甲 · 双持利爪 · 施法交叉撕裂蓄力',
  },
  {
    id: 'zanzil',
    name: '赞吉尔',
    title: '四号 · 巫毒炼金巨魔',
    accent: '#a3e635',
    signature: '彩羽骷髅巫毒面具 · 骨串长袍 · 施法双手托举三色巫毒药瓶吟唱',
  },
  {
    id: 'jindo',
    name: '碎神者金度',
    title: '尾王 · 古拉巴什妖术师',
    accent: '#c084fc',
    signature: '灰绿刺青巨魔 · 白骨棘干枯羽与血珠 · 暗紫墨绿血神巫袍与挂饰 · 骨质献祭颅杖与暗影魂丝',
  },
];

export interface ZgAddMeta {
  id: ZgAddId;
  name: string;
  role: string;
  accent: string;
  personality: string;
  story: string;
  signature: string;
}

export const ZG_ADDS_META: ZgAddMeta[] = [
  {
    id: 'bloodvenom',
    name: '血毒触须',
    role: '温诺希斯召唤',
    accent: '#a3e635',
    personality: '阴险蠕动、剧毒缠身，悄然扭动着喷吐致命酸液。',
    story: '从蛇神祭坛毒池与温诺希斯的血毒法术中滋生的畸变触须，紫黑躯干上鼓动着荧光绿毒囊，不断向祭坛周围喷洒腐蚀剧毒。',
    signature: '紫黑扭曲毒触须 · 荧光绿毒囊与喷吐毒液',
  },
  {
    id: 'ohgan',
    name: '奥根',
    role: '血领主曼多基尔亡灵迅猛龙坐骑',
    accent: '#e2e8f0',
    personality: '低伏迅猛、冷酷嗜血，被亡灵法术驱动，步态跑动时骨骼咔咔作响，专门追杀禁锢灵魂。',
    story: '血领主曼多基尔的亡灵迅猛龙坐骑，焦黑枯骨与脊尾骨刺外露，残存发黑皮肉、暗沉腐筋与沾染旧血泥污的破烂巨魔皮质鞍具；被击杀后可被血领主再度复活。',
    signature: '焦黑枯骨与发黑残肉 · 脊尾短骨刺 · 大张狭长颌骨惨白幽光 · 腐筋骨爪与破烂皮鞍',
  },
  {
    id: 'panther',
    name: '神殿豹',
    role: '法老神殿受供奉神猫',
    accent: '#eab308',
    personality: '沉稳敏捷、神秘高贵，身形修长拉长，四腿爬行时自带神殿圣物威仪，光影下流转鎏金与琥珀金辉。',
    story: '身形修长挺拔（躯干拉长20%）的法老神殿受供奉神猫，纯黑被毛如抛光黑曜石，皮毛间散落细碎不规则鎏金色斑纹如金粉渗入深色毛皮并缓缓反光。双耳尖挺直立、内侧铺浅金绒毛，透亮荧蓝眼瞳配古埃及式黑色眼线；脖颈戴宽重法老黄金项圈（饰青琉璃珠、圣甲虫与安卡符号），头顶托小巧日盘圣饰，纤细有力四肢带乌黑肉垫，尾梢缠细金环，以四腿爬动步态在神殿中悄然行进。',
    signature: '黑曜石纯黑修长身形(+20%长度)与细碎鎏金斑纹 · 四腿爬动动画 · 挺直尖耳与日盘圣饰 · 荧蓝眼瞳与古埃及黑眼线 · 法老金项圈与尾梢细金环',
  },
  {
    id: 'zanzili_zombie',
    name: '赞吉尔僵尸',
    role: '赞吉尔巫毒药剂实验产物',
    accent: '#84cc16',
    personality: '呆滞疯狂、无自主神智，依靠赞吉尔巫毒药水驱动僵硬蹒跚，近身散播腐烂疫病。',
    story: '荆棘谷赞吉尔巫毒药剂催生的巨魔丧尸，药剂实验失败产物。灰褐腐皮大片溃烂剥落，露出泛黄肌腱、惨白骨节与流淌黏滑暗绿脓水的腐臭躯体，残存浸透毒液污渍的破烂粗布腰布与褪色图腾绳带。',
    signature: '灰褐溃烂腐皮 · 泛黄肌腱与惨白骨节 · 暗绿脓水与腐烂疫病 · 歪斜断牙鼓胀灰白眼 · 破烂腰布与褪色图腾绳带',
  },
  {
    id: 'spirit',
    name: '古拉巴什之魂',
    role: '血神仪式神殿守卫灵',
    accent: '#d97706',
    personality: '肃穆威严、冰冷沉静，受血神仪式锚定守护神殿秩序，仅在触碰神殿禁忌时缓缓苏醒拦截入侵者。',
    story: '被血神仪式牢牢钉在神殿中的古老部族守卫灵，非狂暴怨灵亦非飘散幽魂。暗沉青铜色半凝灵躯厚重沉稳如固化古石像，佩完整庄重的骨羽冠冕、肃穆巨魔面容与稳定暗金眼芒，身披古拉巴什鼎盛时期的清晰兽皮与骨甲战争图腾，灵体边缘流淌淡淡赭色烟气，手握实体感更强的骨战斧挺拔而立。',
    signature: '暗沉青铜半凝灵躯 · 固化石像般厚重轮廓 · 完整骨羽冠冕与暗金沉静眼芒 · 鼎盛战争图腾兽皮骨甲与赭色烟气 · 实体骨战斧挺拔守卫',
  },
  {
    id: 'TROLL_BERSERKER',
    name: '古拉巴什狂暴者',
    role: '祖尔格拉布活体攻城凶兽',
    accent: '#dc2626',
    personality: '狂怒焚心、嗜血猛冲，平时步履沉重迟缓，负伤陷入狂暴后肌肉紧绷震颤，嘶吼着猛冲撕碎敌人。',
    story: '经巫毒药剂扭曲改造的巨型丛林巨魔，身躯远比普通巨魔宽厚壮硕，肌肉臃肿虬结，肩背隆起畸形肉团。青灰皮肤遍布扭曲增生筋肉、暗红刺青、干涸血渍与丛林泥污，巨型獠牙向外横生、下颌突出、充血赤红眼瞳只剩嗜血本能；几乎不着甲胄，仅缠磨损兽皮腰裙并挂兽牙串与干枯巫毒符，双臂粗壮如树干，挥舞沉重狼牙棒或粗铁链猛冲。',
    signature: '巫毒扭曲青灰巨型巨魔 · 臃肿虬结肌肉与肩背畸形肉团 · 外横巨牙与充血赤红眼瞳 · 磨损兽皮腰裙、兽牙串与干枯巫毒符 · 树干粗臂与沉重狼牙棒/粗铁链',
  },
];

export interface ZgPropMeta {
  id: ZgPropId;
  name: string;
  category: string;
  signature: string;
}

export const ZG_PROPS_META: ZgPropMeta[] = [
  {
    id: 'zg_cauldron_frost',
    name: '冰釜 ❄️',
    category: '赞吉尔交互大锅',
    signature: '厚重黑铁巨釜 · 沸腾冰蓝寒霜药液与飘雪冰晶',
  },
  {
    id: 'zg_cauldron_fire',
    name: '火釜 🔥',
    category: '赞吉尔交互大锅',
    signature: '厚重黑铁巨釜 · 翻滚烈焰岩浆与跃动火星',
  },
  {
    id: 'zg_cauldron_toxic',
    name: '毒釜 ☠️',
    category: '赞吉尔交互大锅',
    signature: '厚重黑铁巨釜 · 冒泡剧毒绿液与骷髅毒雾',
  },
  {
    id: 'zg_venom_pool',
    name: '毒液迷宫毒池',
    category: '温诺希斯地形区',
    signature: '暗绿荧光剧毒沼泽 · 翻涌毒泡与蛇神符文边',
  },
  {
    id: 'zg_brittle_barrier',
    name: '脆弱屏障锁链',
    category: '金度灵界机关',
    signature: '暗紫符文水晶屏障 · 哈卡束缚锁链与裂纹高光',
  },
  {
    id: 'zg_spirit_chains',
    name: '灵界紫雾锁链阵',
    category: '金度灵界舞台',
    signature: '幽紫灵界迷雾旋涡 · 悬浮神灵锁链与灵魂火点',
  },
];

interface ZgBossPalette {
  outline: string;
  skin: string;
  skinMid: string;
  skinDark: string;
  armorHi: string;
  armorMain: string;
  armorMid: string;
  armorDark: string;
  trimHi: string;
  trim: string;
  accent: string;
  cloakHi: string;
  cloakMain: string;
  cloakDark: string;
  cloakTrim: string;
  eye: string;
}

const ZG_PALETTES: Record<ZgBossId, ZgBossPalette> = {
  venoxis: {
    outline: '#091408',
    skin: '#4ade80',
    skinMid: '#22c55e',
    skinDark: '#15803d',
    armorHi: '#3f6212',
    armorMain: '#274010',
    armorMid: '#1a2e0a',
    armorDark: '#0f1c06',
    trimHi: '#fef08a',
    trim: '#eab308',
    accent: '#a3e635',
    cloakHi: '#365314',
    cloakMain: '#1a2e05',
    cloakDark: '#0d1803',
    cloakTrim: '#a3e635',
    eye: '#fef08a',
  },
  mandokir: {
    outline: '#160909',
    skin: '#5eead4',
    skinMid: '#2dd4bf',
    skinDark: '#0f766e',
    armorHi: '#b91c1c',
    armorMain: '#7f1d1d',
    armorMid: '#450a0a',
    armorDark: '#240505',
    trimHi: '#fef3c7',
    trim: '#d97706',
    accent: '#ef4444',
    cloakHi: '#991b1b',
    cloakMain: '#5c1111',
    cloakDark: '#300808',
    cloakTrim: '#f59e0b',
    eye: '#fef08a',
  },
  kilnara: {
    outline: '#140f08',
    skin: '#38bdf8',
    skinMid: '#0284c7',
    skinDark: '#0369a1',
    armorHi: '#44403c',
    armorMain: '#292524',
    armorMid: '#1c1917',
    armorDark: '#0c0a09',
    trimHi: '#fde047',
    trim: '#d97706',
    accent: '#f59e0b',
    cloakHi: '#78350f',
    cloakMain: '#451a03',
    cloakDark: '#260e02',
    cloakTrim: '#facc15',
    eye: '#facc15',
  },
  zanzil: {
    outline: '#0d140a',
    skin: '#67e8f9',
    skinMid: '#22d3ee',
    skinDark: '#0e7490',
    armorHi: '#4d7c0f',
    armorMain: '#365314',
    armorMid: '#1e2e0b',
    armorDark: '#101a06',
    trimHi: '#f8fafc',
    trim: '#cbd5e1',
    accent: '#a3e635',
    cloakHi: '#6b21a8',
    cloakMain: '#4c1d95',
    cloakDark: '#2e1065',
    cloakTrim: '#a3e635',
    eye: '#a3e635',
  },
  jindo: {
    outline: '#13091a',
    skin: '#8ca394',
    skinMid: '#647d6e',
    skinDark: '#43594d',
    armorHi: '#3b2454',
    armorMain: '#241838',
    armorMid: '#183329',
    armorDark: '#0f1f19',
    trimHi: '#f8fafc',
    trim: '#dc2626',
    accent: '#c084fc',
    cloakHi: '#2a3d33',
    cloakMain: '#1d142c',
    cloakDark: '#101c17',
    cloakTrim: '#991b1b',
    eye: '#a855f7',
  },
};

export interface ZgBossDrawOpts {
  bossId: ZgBossId;
  rad: number;
  action: PixelAction;
  timeMs: number;
  layers?: Partial<PixelLayerFlags>;
  scale?: number;
}

/** 渲染祖尔格拉布 5 位首领（88×104 高精度多阶像素纸娃娃 + 法系双手吟唱 / 物理蓄力） */
export function renderZgBossPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: ZgBossDrawOpts
) {
  const pal = ZG_PALETTES[opts.bossId];
  const meta = ZG_BOSSES_META.find((m) => m.id === opts.bossId)!;
  const layers: PixelLayerFlags = { ...DEFAULT_PIXEL_LAYERS, ...opts.layers };
  const { pose, cos, sin, isBack, cloakFront } = getContinuousPose(opts.rad);

  const moving = opts.action === 'move';
  const casting = opts.action === 'cast';
  const hitting = opts.action === 'hit';
  const stepPhase = moving ? Math.sin(opts.timeMs * 0.012) : 0;
  const bob = moving ? -Math.abs(Math.round(stepPhase * 2)) : Math.round(Math.sin(opts.timeMs * 0.004) * 1);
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

  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;

  if (layers.shadow) {
    const sb = makePixBuf(W, H);
    sb.ellipse(midX, 94, 23, 6.8, 'rgba(0,0,0,0.36)');
    octx.drawImage(sb.canvas, 0, 0);
  }

  const b = makePixBuf(W, H);
  const ex = pose.eyeBiasX * 1.15;

  const drawCloak = () => {
    if (!layers.cloak) return;
    const flutter = stepPhase * 2;
    const sideNarrow = 1 - pose.sideFactor * 0.22;
    const topHalf = 10.2 * pose.shoulderScale * sideNarrow;
    const botHalf = 17.2 * pose.shoulderScale * (1 - pose.sideFactor * 0.14);
    for (let y = 44; y <= 88; y++) {
      const t = (y - 44) / 44;
      const half = Math.max(6, Math.round(topHalf + (botHalf - topHalf) * t));
      const rx = Math.round(midX - cos * 6.2 * t + flutter * t);
      b.hline(rx - half, rx + half, y + bob, pal.cloakMain);
      b.rect(rx - half + 1, y + bob, 3, 1, pal.cloakDark);
      b.rect(rx + half - 3, y + bob, 3, 1, pal.cloakDark);
      if (y < 84) b.rect(rx - 1, y + bob, 3, 1, pal.cloakHi);
    }
    const botX = Math.round(midX - cos * 6.2 + flutter);
    const th = Math.max(6, Math.round(botHalf) - 1);
    b.hline(botX - th, botX + th, 86 + bob, pal.cloakTrim);
    b.hline(botX - th, botX + th, 87 + bob, pal.trimHi);
    b.hline(botX - Math.max(5, th - 1), botX + Math.max(5, th - 1), 88 + bob, pal.cloakDark);
    if (isBack) {
      // 古拉巴什部落背面图腾刺绣
      const emX = Math.round(midX - cos * 2.8 + flutter * 0.45);
      b.rect(emX - 2, 54 + bob, 4, 14, pal.trim);
      b.hline(emX - 5, emX + 5, 58 + bob, pal.trimHi);
      b.hline(emX - 4, emX + 4, 64 + bob, pal.trim);
      b.px(emX, 58 + bob, pal.accent);
    }
  };

  const drawBody = () => {
    if (!layers.body) return;
    const stride = Math.round(stepPhase * 4);
    const legSpread = Math.round(7.2 * (1 - pose.sideFactor * 0.6));
    const lx = midX - legSpread - 3 + Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const rx = midX + legSpread - 3 - Math.round(stride * (0.4 + pose.sideFactor * 0.6));

    // 巨魔骨胫护腿 + 部落绑带与赤足爪趾
    for (const [bx, lift] of [
      [lx, stride > 0 ? -1 : 0],
      [rx, stride < 0 ? -1 : 0],
    ]) {
      b.rect(bx, 78 + lift, 8, 14, pal.armorDark);
      b.rect(bx + 1, 79 + lift, 3, 10, pal.armorMid);
      b.hline(bx - 1, bx + 8, 78 + lift, pal.trim);
      b.hline(bx, bx + 7, 83 + lift, pal.trimHi);
      b.rect(bx, 89 + lift, 8, 3, pal.skinMid);
      b.px(bx + 1, 91 + lift, '#f8fafc');
      b.px(bx + 6, 91 + lift, '#f8fafc');
    }

    const isVen = opts.bossId === 'venoxis';
    const isKil = opts.bossId === 'kilnara';
    const isZan = opts.bossId === 'zanzil';
    const isJin = opts.bossId === 'jindo';
    // 金度：高大瘦削的古拉巴什巨魔，暗紫与墨绿相间陈旧褪色仪式巫袍，衣摆垂挂骷髅/兽牙/干枯爬虫标本与巫毒咒符
    for (let y = 58; y <= 84; y++) {
      const t = (y - 58) / 26;
      const half = Math.round(
        (isVen
          ? 10.6 + t * 4.4 + Math.sin(t * Math.PI * 2 + stepPhase) * 0.9
          : isKil
          ? 11.4 + t * 3.8 + Math.abs(stepPhase) * 1.1
          : isZan
          ? 10.2 + t * 3.4 + ((y % 3) - 1) * 0.8 + stepPhase * 0.7
          : isJin
          ? 11.6 + t * 5.2 + Math.sin(t * Math.PI + stepPhase) * 1.0
          : 12.5 + t * 5.8) * pose.shoulderScale
      );
      const jindoBand = y % 7 < 4 ? '#231636' : '#1b362b';
      const jindoFaded = y % 5 === 0 ? '#4b4554' : jindoBand;
      const rowMain = isJin ? jindoFaded : pal.armorMain;
      const rowHi = isJin ? '#3c2b54' : pal.armorHi;
      const rowDark = isJin ? '#11211b' : pal.armorDark;
      b.hline(midX - half, midX + half, y + bob, rowMain);
      b.rect(midX - half, y + bob, 3, 1, rowHi);
      b.rect(midX + half - 3, y + bob, 4, 1, rowDark);
      if (isVen) {
        // 温诺希斯祭袍侧向蛇鳞暗纹与毒绿/金边细颗粒
        const scaleShift = y % 2 === 0 ? 1 : -1;
        b.px(midX - half + 2 + scaleShift, y + bob, pal.trim);
        b.px(midX + half - 2 - scaleShift, y + bob, pal.accent);
        if (y % 5 === 0) b.hline(midX - half + 4, midX - half + 6, y + bob, '#84cc16');
      } else if (isKil) {
        // 基尔娜拉战裙黑曜石底 + 琥珀金豹斑颗粒与侧边战裂开衩
        const spotX = midX - half + 3 + ((y * 3) % Math.max(4, half * 2 - 5));
        if (y % 3 === 0) b.px(spotX, y + bob, '#f59e0b');
        if (y % 4 === 1) b.px(midX + half - 3, y + bob, '#fde047');
        if (y >= 74) {
          b.px(midX - half + 1, y + bob, pal.outline);
          b.px(midX + half - 1, y + bob, pal.outline);
        }
      } else if (isZan) {
        // 赞吉尔：破旧巫毒残布下摆锯齿撕裂 + 冰/火/毒药剂斑点颗粒
        if (y >= 73 && (y + Math.round(stepPhase * 2)) % 3 === 0) {
          b.px(midX - half, y + bob, pal.outline);
          b.px(midX + half, y + bob, pal.outline);
        }
        if (y % 4 === 0) {
          const dropCol = y % 12 === 0 ? '#38bdf8' : y % 8 === 0 ? '#f97316' : '#a3e635';
          b.px(midX - half + 3, y + bob, dropCol);
          b.px(midX + half - 3, y + bob, dropCol);
        }
      } else if (isJin) {
        // 金度：暗紫与墨绿陈旧巫袍 + 血神图腾纹路与褪色斑驳
        if (y >= 75 && (y + Math.round(stepPhase * 2)) % 3 === 0) {
          b.px(midX - half, y + bob, pal.outline);
          b.px(midX + half, y + bob, pal.outline);
        }
        if (y % 4 === 0) {
          b.px(midX - half + 3, y + bob, '#991b1b');
          b.px(midX + half - 3, y + bob, '#34d399');
        }
        if (y % 6 === 0) {
          b.hline(midX - half + 5, midX - half + 7, y + bob, '#7f1d1d');
          b.hline(midX + half - 7, midX + half - 5, y + bob, '#2f5241');
        }
      }
      if (!isBack) {
        const fx = Math.round(midX + cos * 5);
        if (isVen) {
          // 温诺希斯祭司垂带 + 蜿蜒毒蛇纹带
          const coil = Math.round(Math.sin(y * 0.45 + stepPhase * 1.6) * 2);
          b.rect(fx - 3, y + bob, 6, 1, pal.armorDark);
          b.rect(fx - 3, y + bob, 1, 1, pal.trim);
          b.rect(fx + 2, y + bob, 1, 1, pal.trim);
          b.px(fx + coil, y + bob, '#a3e635');
          if (y % 4 === 0) b.px(fx - coil, y + bob, '#eab308');
        } else if (isKil) {
          // 基尔娜拉猎豹战裙前襟：暗褐/金纹猎装腰带垂带与金爪饰点
          b.rect(fx - 3, y + bob, 6, 1, '#451a03');
          b.rect(fx - 3, y + bob, 1, 1, '#f59e0b');
          b.rect(fx + 2, y + bob, 1, 1, '#f59e0b');
          if (y % 3 === 0) b.px(fx - 1, y + bob, '#fde047');
          if (y % 5 === 0) b.px(fx + 1, y + bob, '#f97316');
        } else if (isZan) {
          // 赞吉尔巫毒残破腰布：歪斜残布条 + 骨饰与毒液飞溅
          const ragShift = Math.round(Math.sin(y * 0.5 + stepPhase) * 1.5);
          b.rect(fx - 2 + ragShift, y + bob, 5, 1, '#1e2e0b');
          if (y % 3 === 0) b.px(fx - 2 + ragShift, y + bob, '#e2e8f0');
          if (y % 4 === 0) b.px(fx + 2 + ragShift, y + bob, '#a3e635');
        } else if (isJin) {
          // 金度巫袍前襟：暗紫墨绿血神图腾垂带 + 垂挂骷髅、兽牙、干枯爬虫标本与巫毒咒符
          const sway = Math.round(Math.sin(opts.timeMs * 0.008 + y * 0.25) * 1.2);
          b.rect(fx - 4, y + bob, 8, 1, '#1a2e25');
          b.rect(fx - 4, y + bob, 1, 1, '#b91c1c');
          b.rect(fx + 3, y + bob, 1, 1, '#b91c1c');
          if (y === 64 || y === 72) {
            // 血神图腾印记
            b.hline(fx - 2, fx + 2, y + bob, '#dc2626');
            b.px(fx, y + bob + 1, '#fca5a5');
          }
          if (y === 81) {
            // 衣摆垂挂：微型骷髅、兽牙、干枯爬虫标本、巫毒咒符
            b.rect(fx - 8 + sway, 81 + bob, 3, 3, '#f1f5f9');
            b.px(fx - 7 + sway, 82 + bob, '#0f172a');
            b.line(fx - 4 - sway, 80 + bob, fx - 3 - sway, 85 + bob, '#fef9c3', 1);
            b.rect(fx + 1 + sway, 80 + bob, 2, 5, '#78553a');
            b.px(fx + 2 + sway, 83 + bob, '#a8a29e');
            b.rect(fx + 5 - sway, 81 + bob, 3, 4, '#991b1b');
            b.px(fx + 6 - sway, 82 + bob, '#fef08a');
          }
        } else {
          b.rect(fx - 4, y + bob, 8, 1, pal.armorDark);
          b.rect(fx - 4, y + bob, 1, 1, pal.trim);
          b.rect(fx + 3, y + bob, 1, 1, pal.trim);
          if (y % 4 === 0) b.hline(fx - 2, fx + 2, y + bob, pal.trimHi);
          if (y % 6 === 0) b.px(fx, y + bob, pal.accent);
        }
      }
    }
    const skHalf = Math.round(
      (isVen ? 14.8 : isKil ? 15.2 : isZan ? 13.6 : isJin ? 14.2 : 17.5) * pose.shoulderScale
    );
    b.hline(midX - skHalf, midX + skHalf, 82 + bob, pal.trim);
    b.hline(midX - skHalf, midX + skHalf, 83 + bob, pal.trimHi);

    // 胸甲宽度差异化：金度高大瘦削妖术师躯干，配暗紫/墨绿仪式巫袍与腰间挂件
    const bw = Math.round(
      (opts.bossId === 'mandokir'
        ? 28
        : isVen
        ? 20.5
        : isKil
        ? 21.5
        : isZan
        ? 19.5
        : isJin
        ? 19.5
        : 24) * pose.shoulderScale
    );
    const bLeft = Math.round(midX - bw / 2);
    b.rect(bLeft, 41 + bob, bw, 19, isJin ? '#221536' : pal.armorMain);
    b.rect(bLeft, 41 + bob, 4, 19, isJin ? '#1d362b' : pal.armorHi);
    b.rect(bLeft + 4, 41 + bob, 3, 19, isJin ? '#362252' : pal.armorMid);
    b.rect(bLeft + bw - 5, 41 + bob, 5, 19, isJin ? '#10211a' : pal.armorDark);
    b.hline(bLeft + 2, bLeft + bw - 3, 41 + bob, isJin ? '#dc2626' : pal.trimHi);
    if (isJin) {
      // 灰绿巨魔手臂古老刺青纹路
      b.px(bLeft - 5, 49 + bob, '#991b1b');
      b.px(bLeft - 4, 51 + bob, '#c084fc');
      b.px(bLeft + bw + 3, 49 + bob, '#991b1b');
      b.px(bLeft + bw + 4, 51 + bob, '#c084fc');
    }

    // 腰带 + 饰扣：赞吉尔巫毒骨扣，金度腰间捆着巫毒人偶、草药包与献祭匕首
    b.rect(bLeft - 1, 56 + bob, bw + 2, 5, pal.armorDark);
    b.hline(bLeft, bLeft + bw - 1, 56 + bob, pal.trim);
    b.hline(bLeft, bLeft + bw - 1, 60 + bob, isJin ? '#34d399' : pal.trimHi);
    if (!isBack) {
      const fx = Math.round(midX + cos * 5);
      if (isVen) {
        b.ellipse(fx, 58 + bob, 3.6, 2.8, '#eab308');
        b.px(fx, 58 + bob, '#a3e635');
        b.px(fx - 3, 58 + bob, '#fef08a');
        b.px(fx + 3, 58 + bob, '#fef08a');
      } else if (isKil) {
        b.ellipse(fx, 58 + bob, 3.8, 2.6, '#d97706');
        b.px(fx - 1, 58 + bob, '#fde047');
        b.px(fx + 1, 58 + bob, '#fde047');
        b.px(fx, 59 + bob, '#f59e0b');
      } else if (isZan) {
        b.ellipse(fx, 58 + bob, 3.5, 2.5, '#cbd5e1');
        b.px(fx, 58 + bob, '#a3e635');
        b.px(fx - 2, 59 + bob, '#38bdf8');
        b.px(fx + 2, 59 + bob, '#f97316');
      } else if (isJin) {
        // 腰间巫毒人偶、草药包与献祭匕首
        b.rect(fx - 7, 57 + bob, 3, 5, '#855836');
        b.px(fx - 6, 58 + bob, '#dc2626');
        b.rect(fx - 2, 57 + bob, 4, 4, '#2d5a3c');
        b.px(fx - 1, 58 + bob, '#86efac');
        b.line(fx + 3, 57 + bob, fx + 6, 62 + bob, '#e2e8f0', 2);
        b.px(fx + 3, 57 + bob, '#dc2626');
      } else {
        b.ellipse(fx, 58 + bob, 4, 3.2, '#f8fafc');
        b.px(fx - 1, 58 + bob, '#09090b');
        b.px(fx + 1, 58 + bob, '#09090b');
      }
      // 胸前部落图腾/骨链/魔药带精雕
      if (opts.bossId === 'venoxis') {
        // 温诺希斯：双盘金蛇护胸 + 蛇鳞颗粒 + 发光毒囊吊坠
        b.hline(fx - 7, fx + 7, 43 + bob, '#eab308');
        b.line(bLeft + 3, 45 + bob, fx, 51 + bob, '#eab308', 2);
        b.line(bLeft + bw - 4, 45 + bob, fx, 51 + bob, '#84cc16', 2);
        b.px(bLeft + 4, 47 + bob, '#fef08a');
        b.px(bLeft + bw - 5, 47 + bob, '#bef264');
        b.rect(fx - 2, 50 + bob, 5, 6, '#15803d');
        b.rect(fx - 1, 51 + bob, 3, 4, '#a3e635');
        b.px(fx, 52 + bob, '#fef08a');
      } else if (opts.bossId === 'zanzil') {
        // 白骨项链 + 斜挂冰/火/毒三色小魔药瓶
        b.hline(fx - 8, fx + 8, 44 + bob, '#e2e8f0');
        b.line(bLeft + 2, 44 + bob, bLeft + bw - 3, 55 + bob, '#3f2e1e', 2);
        b.rect(fx - 6, 46 + bob, 3, 4, '#38bdf8');
        b.rect(fx - 1, 49 + bob, 3, 4, '#f97316');
        b.rect(fx + 4, 51 + bob, 3, 4, '#a3e635');
      } else if (opts.bossId === 'jindo') {
        // 哈卡崇拜血色珠串 + 血神祭祀胸印
        b.hline(fx - 8, fx + 8, 44 + bob, '#991b1b');
        for (const bx of [-6, -3, 0, 3, 6]) {
          b.px(fx + bx, 45 + bob, bx % 2 === 0 ? '#dc2626' : '#f87171');
        }
        b.rect(fx - 3, 47 + bob, 6, 7, '#2a163d');
        b.rect(fx - 1, 48 + bob, 2, 5, '#dc2626');
        b.px(fx, 50 + bob, '#c084fc');
      } else if (opts.bossId === 'kilnara') {
        // 豹神翡翠颈圈 + 金纹豹斑护胸
        b.hline(fx - 8, fx + 8, 43 + bob, '#f59e0b');
        b.px(fx - 4, 43 + bob, '#4ade80');
        b.px(fx, 43 + bob, '#4ade80');
        b.px(fx + 4, 43 + bob, '#4ade80');
        b.rect(fx - 5, 47 + bob, 3, 2, '#f59e0b');
        b.rect(fx + 2, 50 + bob, 3, 2, '#f59e0b');
      } else {
        // 曼多基尔血战白骨肋甲 + 斜跨金链
        b.line(bLeft + 3, 43 + bob, bLeft + bw - 4, 55 + bob, pal.trimHi, 2);
        b.hline(fx - 7, fx - 2, 46 + bob, '#f8fafc');
        b.hline(fx + 2, fx + 7, 46 + bob, '#f8fafc');
        b.hline(fx - 6, fx - 2, 50 + bob, '#e2e8f0');
        b.hline(fx + 2, fx + 6, 50 + bob, '#e2e8f0');
      }
    }

    // 双臂（施法双手托举/蓄力联动）
    const isTwoHandChant =
      casting && (opts.bossId === 'venoxis' || opts.bossId === 'zanzil' || opts.bossId === 'jindo');
    const isPhysCharge = casting && (opts.bossId === 'mandokir' || opts.bossId === 'kilnara');
    const lArmY = 46 + bob + (isTwoHandChant ? -4 : isPhysCharge ? -8 : Math.round(stepPhase * 2));
    const rArmY = 46 + bob + (isTwoHandChant ? -4 : isPhysCharge ? -6 : -Math.round(stepPhase * 2));
    const armIn = isTwoHandChant ? 5 : 0;

    b.rect(bLeft - 7 + armIn, lArmY, 7, 13, pal.skinMid);
    b.hline(bLeft - 7 + armIn, bLeft - 1 + armIn, lArmY + 9, pal.trim);
    b.rect(bLeft + bw - armIn, rArmY, 7, 13, pal.skinDark);
    b.hline(bLeft + bw - armIn, bLeft + bw + 6 - armIn, rArmY + 9, pal.trim);

    // 部落巨魔重肩甲（兽骨/蛇鳞/羽饰）
    const ls = 1 - cos * 0.16;
    const rs = 1 + cos * 0.16;
    for (const [sx, sc, side] of [
      [bLeft - 4, ls, -1],
      [bLeft + bw + 4, rs, 1],
    ] as const) {
      b.ellipse(sx, 44 + bob, 8.8 * sc, 6.2, pal.armorDark);
      b.ellipse(sx, 43 + bob, 7.0 * sc, 4.8, pal.armorMain);
      b.ellipse(sx, 41 + bob, 4.2 * sc, 2.5, pal.trim);
      if (opts.bossId === 'mandokir' || opts.bossId === 'zanzil') {
        // 兽骨尖牙肩刺
        b.line(sx, 39 + bob, sx + side * 6, 30 + bob, '#f8fafc', 2);
      } else if (opts.bossId === 'jindo') {
        // 肩头耸立尖长白色骨棘、干枯羽毛与哈卡血色珠串
        b.line(sx, 40 + bob, sx + side * 7, 27 + bob, '#f8fafc', 2);
        b.line(sx + side * 2, 41 + bob, sx + side * 9, 32 + bob, '#9a7b56', 1);
        b.px(sx + side * 3, 43 + bob, '#dc2626');
        b.px(sx + side * 5, 45 + bob, '#f87171');
      }
    }
    if (isJin) {
      // 周身漂浮细碎暗影魂丝
      const drift = Math.round(Math.sin(opts.timeMs * 0.007) * 3);
      b.line(bLeft - 8, 42 + bob + drift, bLeft - 3, 50 + bob - drift, '#a855f7', 1);
      b.line(bLeft + bw + 4, 44 + bob - drift, bLeft + bw + 9, 53 + bob + drift, '#7e22ce', 1);
      b.px(bLeft - 9, 36 + bob - drift, '#c084fc');
      b.px(bLeft + bw + 9, 38 + bob + drift, '#e9d5ff');
    }
  };

  const drawHead = () => {
    if (!layers.head) return;
    const hy = bob;
    const isVen = opts.bossId === 'venoxis';
    const isKil = opts.bossId === 'kilnara';
    const isZan = opts.bossId === 'zanzil';
    const isJin = opts.bossId === 'jindo';
    // 巨魔长耳（带金耳环） + 1/2/5 号各自独立脸型轮廓（1号蛇神细长冷峻，2号血领主方硬战狂脸，5号金度宽厚威严祭司脸）
    b.line(midX - 10, 26 + hy, midX - 19, 21 + hy, pal.skinMid, 3);
    b.line(midX + 10, 26 + hy, midX + 19, 21 + hy, pal.skinDark, 3);
    b.rect(midX - 16, 25 + hy, 2, 3, pal.trimHi);
    b.rect(midX + 14, 25 + hy, 2, 3, pal.trim);
    const faceRx = isVen ? 9.6 : isKil ? 10.6 : isZan ? 9.6 : isJin ? 9.2 : 11.8;
    const faceRy = isVen ? 11.6 : isKil ? 10.2 : isZan ? 11.2 : isJin ? 12.2 : 10.8;
    b.ellipse(midX, 27 + hy, faceRx, faceRy, pal.skinMid);
    b.ellipse(midX - 1, 25 + hy, faceRx * 0.8, faceRy * 0.78, pal.skin);
    if (!isVen && !isZan && !isKil && !isJin) {
      // 2号曼多基尔：刚硬方正下颌线与颧骨战痕
      b.rect(midX - 10, 27 + hy, 20, 7, pal.skinMid);
      b.rect(midX - 8, 25 + hy, 15, 5, pal.skin);
      b.hline(midX - 9, midX + 9, 35 + hy, pal.skinDark);
      b.px(midX - 7, 29 + hy, pal.skinDark);
      b.px(midX + 7, 29 + hy, pal.skinDark);
    } else {
      b.hline(
        midX - (isVen || isZan ? 5 : isJin ? 7 : 6),
        midX + (isVen || isZan ? 5 : isJin ? 7 : 6),
        36 + hy,
        pal.skinDark
      );
    }

    if (pose.faceAlpha > 0.08) {
      if (opts.bossId === 'zanzil') {
        // 赞吉尔瘦削白骨巫毒面具 + 裂纹、振振有词开合嘴型与下颌骨齿颗粒
        b.ellipse(midX + ex * 0.7, 27 + hy, 8.6, 10.2, '#e2e8f0');
        b.rect(midX - 5 + ex, 23 + hy, 3, 4, '#09090b');
        b.rect(midX + 2 + ex, 23 + hy, 3, 4, '#09090b');
        b.rect(midX - 4 + ex, 24 + hy, 2, 2, pal.eye);
        b.rect(midX + 3 + ex, 24 + hy, 2, 2, pal.eye);
        b.px(midX + ex, 26 + hy, '#64748b');
        b.px(midX + ex, 27 + hy, '#64748b');
        const chatterPhase = Math.sin(opts.timeMs * (casting ? 0.028 : 0.016));
        const mouthOpenH = chatterPhase > 0.35 ? 3 : chatterPhase > -0.25 ? 2 : 1;
        const mouthShiftX = Math.round(Math.sin(opts.timeMs * 0.021) * 1);
        const mouthCenterX = Math.round(midX + ex + mouthShiftX);
        b.rect(mouthCenterX - 3, 31 + hy, 6, mouthOpenH, '#1e293b');
        b.hline(mouthCenterX - 3, mouthCenterX + 2, 31 + hy, '#09090b');
        if (mouthOpenH >= 2) {
          b.hline(mouthCenterX - 2, mouthCenterX + 1, 31 + hy + mouthOpenH - 1, '#475569');
        }
        b.px(midX - 3 + ex, 34 + hy, '#f8fafc');
        b.px(midX - 1 + ex, 34 + hy, '#a3e635');
        b.px(midX + 1 + ex, 34 + hy, '#f8fafc');
        b.px(midX + 3 + ex, 34 + hy, '#38bdf8');
        if (casting || chatterPhase > 0.2) {
          const chantGlowY = 31 + hy + Math.round(mouthOpenH * 0.5);
          b.px(mouthCenterX - 4, chantGlowY, '#a3e635');
          b.px(mouthCenterX + 3, chantGlowY, '#38bdf8');
        }
      } else if (isVen) {
        // 1号温诺希斯：压眉狭长蛇眼 + 阴冷竖瞳高光 + 内收尖锐毒牙
        b.hline(midX - 7 + ex, midX - 2 + ex, 22 + hy, '#14532d');
        b.hline(midX + 2 + ex, midX + 7 + ex, 22 + hy, '#14532d');
        b.rect(midX - 7 + ex, 23 + hy, 5, 2, '#09090b');
        b.rect(midX + 2 + ex, 23 + hy, 5, 2, '#09090b');
        b.hline(midX - 6 + ex, midX - 3 + ex, 24 + hy, pal.eye);
        b.hline(midX + 3 + ex, midX + 6 + ex, 24 + hy, pal.eye);
        b.px(midX - 5 + ex, 24 + hy, '#bef264');
        b.px(midX + 4 + ex, 24 + hy, '#bef264');
        // 颧骨与下颌毒鳞颗粒
        b.px(midX - 7 + ex, 28 + hy, '#15803d');
        b.px(midX + 7 + ex, 28 + hy, '#15803d');
        // 内收尖毒牙（不像普通巨魔那样宽阔外扩）
        b.rect(midX - 4 + ex, 31 + hy, 2, 4, '#f8fafc');
        b.rect(midX + 2 + ex, 31 + hy, 2, 4, '#f8fafc');
        b.px(midX - 4 + ex, 35 + hy, '#bef264');
        b.px(midX + 3 + ex, 35 + hy, '#bef264');
      } else if (isKil) {
        // 3号基尔娜拉：猎豹锋锐斜挑眼 + 琥珀金瞳 + 颧骨豹斑点 + 紧致微翘短獠牙
        b.hline(midX - 8 + ex, midX - 2 + ex, 22 + hy, '#d97706');
        b.hline(midX + 2 + ex, midX + 8 + ex, 22 + hy, '#d97706');
        b.rect(midX - 7 + ex, 23 + hy, 5, 3, '#09090b');
        b.rect(midX + 2 + ex, 23 + hy, 5, 3, '#09090b');
        b.rect(midX - 6 + ex, 24 + hy, 3, 2, pal.eye);
        b.rect(midX + 3 + ex, 24 + hy, 3, 2, pal.eye);
        b.px(midX - 5 + ex, 24 + hy, '#ffffff');
        b.px(midX + 4 + ex, 24 + hy, '#ffffff');
        // 颧骨琥珀/黑曜豹斑颗粒
        b.px(midX - 7 + ex, 28 + hy, '#f59e0b');
        b.px(midX + 7 + ex, 28 + hy, '#f59e0b');
        b.px(midX - 6 + ex, 29 + hy, '#09090b');
        b.px(midX + 6 + ex, 29 + hy, '#09090b');
        // 紧致短小微翘獠牙（比普通巨魔更短、更贴唇线）
        b.rect(midX - 5 + ex, 31 + hy, 2, 3, '#fef9c3');
        b.rect(midX + 3 + ex, 31 + hy, 2, 3, '#fef9c3');
        b.px(midX - 6 + ex, 31 + hy, '#f8fafc');
        b.px(midX + 5 + ex, 31 + hy, '#f8fafc');
      } else if (isJin) {
        // 金度：狭长阴诡狂热面庞 + 浑浊暗紫幽光眼瞳 + 外翻突出獠牙 + 古老刺青
        b.hline(midX - 7 + ex, midX - 2 + ex, 22 + hy, '#3b0764');
        b.hline(midX + 2 + ex, midX + 7 + ex, 22 + hy, '#3b0764');
        b.rect(midX - 7 + ex, 23 + hy, 5, 3, '#1e1035');
        b.rect(midX + 2 + ex, 23 + hy, 5, 3, '#1e1035');
        b.rect(midX - 6 + ex, 24 + hy, 3, 2, '#9333ea');
        b.rect(midX + 3 + ex, 24 + hy, 3, 2, '#9333ea');
        b.px(midX - 5 + ex, 24 + hy, '#d8b4fe');
        b.px(midX + 4 + ex, 24 + hy, '#d8b4fe');
        // 额心与颧骨古老刺青纹路
        b.px(midX + ex, 21 + hy, '#991b1b');
        b.px(midX - 7 + ex, 27 + hy, '#581c87');
        b.px(midX + 7 + ex, 27 + hy, '#581c87');
        // 外翻突出獠牙
        b.rect(midX - 8 + ex, 31 + hy, 2, 5, '#f8fafc');
        b.rect(midX + 6 + ex, 31 + hy, 2, 5, '#f8fafc');
        b.px(midX - 9 + ex, 31 + hy, '#ffffff');
        b.px(midX + 8 + ex, 31 + hy, '#ffffff');
      } else {
        // 2号曼多基尔：血战领主刚毅双眉 + 炽红怒眼 + 外扩粗短战獠牙
        b.hline(midX - 8 + ex, midX - 2 + ex, 22 + hy, '#991b1b');
        b.hline(midX + 2 + ex, midX + 8 + ex, 22 + hy, '#991b1b');
        b.rect(midX - 7 + ex, 23 + hy, 5, 3, '#09090b');
        b.rect(midX + 2 + ex, 23 + hy, 5, 3, '#09090b');
        b.rect(midX - 6 + ex, 24 + hy, 3, 2, pal.eye);
        b.rect(midX + 3 + ex, 24 + hy, 3, 2, pal.eye);
        b.px(midX - 4 + ex, 24 + hy, '#fef08a');
        b.px(midX + 5 + ex, 24 + hy, '#fef08a');
        // 血战领主外扩战獠牙（更靠外侧、带锐利牙尖）
        b.rect(midX - 8 + ex, 31 + hy, 2, 4, '#ffffff');
        b.rect(midX + 6 + ex, 31 + hy, 2, 4, '#ffffff');
        b.px(midX - 9 + ex, 31 + hy, '#e2e8f0');
        b.px(midX + 8 + ex, 31 + hy, '#e2e8f0');
      }
    } else {
      b.ellipse(midX, 27 + hy, 11.5, 10.5, pal.skinDark);
    }

    // 5 位首领标志性巨魔头冠/羽饰
    if (opts.bossId === 'venoxis') {
      // 眼镜蛇头冠（张开蛇颈 + 蛇鳞颗粒 + 毒牙金饰）
      b.ellipse(midX, 17 + hy, 16.5, 6.2, '#14532d');
      b.ellipse(midX, 16 + hy, 13, 4.5, '#15803d');
      b.ellipse(midX, 15 + hy, 9.5, 3.2, '#84cc16');
      for (const sx of [-13, -9, -5, 5, 9, 13]) {
        b.px(midX + sx, 17 + hy, '#a3e635');
      }
      b.rect(midX - 4, 7 + hy, 8, 10, '#eab308');
      b.hline(midX - 3, midX + 3, 7 + hy, '#fef08a');
      b.px(midX - 2, 11 + hy, '#ef4444');
      b.px(midX + 2, 11 + hy, '#ef4444');
      b.px(midX, 14 + hy, '#a3e635');
    } else if (opts.bossId === 'mandokir') {
      // 猩红巨魔战冠羽饰
      b.ellipse(midX, 16 + hy, 12, 5, '#7f1d1d');
      for (const fx of [-9, -4, 0, 4, 9]) {
        b.line(midX + fx, 14 + hy, midX + fx * 1.4, 3 + hy, fx % 2 === 0 ? '#ef4444' : '#f59e0b', 2);
      }
    } else if (opts.bossId === 'kilnara') {
      // 黑豹头盔 + 尖豹耳
      b.ellipse(midX, 16 + hy, 12.5, 6, '#1c1917');
      b.rect(midX - 10, 8 + hy, 4, 7, '#292524');
      b.rect(midX + 6, 8 + hy, 4, 7, '#292524');
      b.hline(midX - 9, midX + 9, 17 + hy, '#f59e0b');
    } else if (opts.bossId === 'zanzil') {
      // 彩羽巫毒高冠
      b.hline(midX - 11, midX + 11, 16 + hy, '#eab308');
      for (const [fx, col] of [
        [-10, '#38bdf8'],
        [-5, '#f97316'],
        [0, '#a3e635'],
        [5, '#c084fc'],
        [10, '#38bdf8'],
      ] as const) {
        b.line(midX + fx, 15 + hy, midX + fx * 1.35, 3 + hy, col, 2);
      }
    } else {
      // 金度：尖长白色骨棘头饰、干枯羽毛与哈卡血色珠串
      b.ellipse(midX, 16 + hy, 12, 4.5, '#2e1b47');
      b.hline(midX - 10, midX + 10, 16 + hy, '#dc2626');
      b.line(midX - 7, 15 + hy, midX - 13, 3 + hy, '#f8fafc', 2);
      b.line(midX + 7, 15 + hy, midX + 13, 3 + hy, '#f8fafc', 2);
      b.line(midX, 15 + hy, midX, 4 + hy, '#e2e8f0', 2);
      b.line(midX - 4, 15 + hy, midX - 8, 6 + hy, '#a1805a', 1);
      b.line(midX + 4, 15 + hy, midX + 8, 6 + hy, '#a1805a', 1);
      b.px(midX - 5, 16 + hy, '#ef4444');
      b.px(midX, 16 + hy, '#f87171');
      b.px(midX + 5, 16 + hy, '#ef4444');
    }
  };

  // 真 3D 圆柱投影右手/左手/胸前双手吟唱
  const mainX = Math.round(midX + cos * 9 - sin * 22);
  const mainFront = sin * 9 + cos * 22 >= -3;
  const offX = Math.round(midX + cos * 8 + sin * 22);
  const offFront = sin * 8 - cos * 22 >= -3;
  const frontCastX = Math.round(midX + cos * 13);
  const frontCastFront = sin >= -0.25;

  const drawMainWpn = () => {
    if (!layers.weapon) return;
    const wy = bob + (casting ? -6 : 0);
    const tilt = Math.round(cos * 5 - sin * 2);

    if (opts.bossId === 'zanzil' && casting) {
      // 赞吉尔施法：双手托起巫毒药瓶在胸前吟唱，冰/火/毒三色随机切换
      const bucket = Math.floor(opts.timeMs / 440);
      const idx = Math.abs((bucket * 5 + 2) ^ (bucket >> 1)) % 3;
      const cols: Array<[string, string, string]> = [
        ['#38bdf8', '#0284c7', '#e0f2fe'], // 冰
        ['#f97316', '#b91c1c', '#fef08a'], // 火
        ['#a3e635', '#3f6212', '#ecfccb'], // 毒
      ];
      const [liq, liqDark, hi] = cols[idx]!;
      const fx = frontCastX;
      const fy = 46 + bob + Math.round(Math.sin(opts.timeMs * 0.012) * 1.5);
      b.rect(fx - 11, fy + 2, 5, 5, pal.skinMid);
      b.rect(fx + 6, fy + 2, 5, 5, pal.skinDark);
      b.ellipse(fx, fy, 8.5, 8, '#e2e8f0');
      b.ellipse(fx, fy + 1, 6.8, 6.2, liqDark);
      b.ellipse(fx, fy, 6, 4.4, liq);
      b.hline(fx - 4, fx + 4, fy - 2, '#ffffff');
      b.rect(fx - 3, fy - 11, 6, 5, '#cbd5e1');
      const rise = Math.floor((opts.timeMs / 80) % 13);
      b.rect(fx - 2, fy - 14 - rise, 2, 2, liq);
      b.px(fx + 2, fy - 12 - ((rise + 6) % 13), hi);
      return;
    }

    if ((opts.bossId === 'venoxis' || opts.bossId === 'jindo') && casting) {
      // 温诺希斯 / 金度施法：双手在胸前凝聚剧毒球 / 哈卡灵界紫球
      const fx = frontCastX;
      const fy = 46 + bob;
      const isVenox = opts.bossId === 'venoxis';
      const pulse = Math.round(Math.sin(opts.timeMs * 0.015) * 1.8);
      b.rect(fx - 11, fy + 1, 5, 5, pal.skinMid);
      b.rect(fx + 6, fy + 1, 5, 5, pal.skinDark);
      b.ellipse(fx, fy, 7.5 + pulse, 7.5 + pulse, isVenox ? '#15803d' : '#581c87');
      b.ellipse(fx, fy, 5, 5, isVenox ? '#a3e635' : '#c084fc');
      b.rect(fx - 2, fy - 2, 4, 4, '#ffffff');
      return;
    }

    if (opts.bossId === 'mandokir') {
      if (casting) {
        // 曼多基尔物理蓄力：高举血槽斩首巨剑斜后蓄力（短柄剑锚点：底端 5%，绕手旋转）
        const shake = Math.round(Math.sin(opts.timeMs * 0.045));
        const hx = mainX - Math.round(cos * 3) + shake;
        const hy = 46 + bob;
        const seg = computeVerticalWeaponFromHand(hx, hy, 44, -Math.round(sin * 14 + cos * 8), 'sword', 32);
        const guard = seg.at(0.12);
        const mid = seg.at(0.55);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#ef4444', 5);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#f8fafc', 2);
        b.line(seg.baseX, seg.baseY - 1, seg.tipX, seg.tipY, '#fef08a', 1);
        b.rect(guard.x - 6, guard.y, 13, 3, '#d97706');
        b.hline(guard.x - 5, guard.x + 6, guard.y, '#fef08a');
        const ct = (opts.timeMs % 420) / 420;
        const rIn = Math.round((1 - ct) * 13);
        b.rect(mid.x + rIn, mid.y - Math.round(rIn * 0.4), 2, 2, '#f87171');
        b.rect(mid.x - rIn, mid.y + Math.round(rIn * 0.4), 2, 2, '#fef08a');
        b.px(seg.tipX, seg.tipY - 2, '#ffffff');
      } else {
        const seg = computeVerticalWeaponFromHand(mainX, 62 + wy, 50, tilt, 'sword');
        const guard = seg.at(0.12);
        const bloodBot = seg.at(0.2);
        const bloodTop = seg.at(0.92);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#64748b', 5);
        b.line(guard.x, guard.y, seg.tipX, seg.tipY, '#e2e8f0', 2);
        b.line(bloodBot.x + 1, bloodBot.y, bloodTop.x + 1, bloodTop.y, '#ef4444', 1);
        b.rect(guard.x - 6, guard.y - 1, 13, 3, '#d97706');
        b.hline(guard.x - 5, guard.x + 6, guard.y - 1, '#fef08a');
        b.rect(seg.baseX - 1, seg.baseY, 3, 6, '#451a03');
        b.rect(seg.baseX - 2, seg.baseY + 5, 5, 3, '#eab308');
      }
    } else if (opts.bossId === 'kilnara') {
      // 基尔娜拉右手护腕三刃金豹爪（短柄匕首锚点：握持点在底端 5%，绕手旋转）
      const kx = casting ? frontCastX - 5 : mainX;
      const ky = casting ? 48 + bob : 54 + wy;
      const seg = computeVerticalWeaponFromHand(kx, ky, 15, casting ? 13 : tilt * 1.4, 'dagger', 14);
      b.rect(kx - 3, ky - 2, 6, 6, '#b45309');
      for (const dy of [-3, 0, 3]) {
        b.line(seg.baseX, seg.baseY + dy, seg.tipX, seg.tipY + dy, '#fde047', 2);
        b.px(seg.tipX, seg.tipY + dy, '#ffffff');
      }
    } else if (opts.bossId === 'venoxis') {
      // 温诺希斯毒蛇缠绕法杖（长柄法杖锚点：握持点在底端 30%，绕手旋转）
      const seg = computeVerticalWeaponFromHand(mainX, 58 + wy, 56, tilt, 'staff');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#3f6212', 3);
      b.line(seg.baseX, seg.baseY - 1, seg.tipX, seg.tipY + 1, '#84cc16', 1);
      const tx = seg.tipX;
      const ty = seg.tipY - 2;
      b.ellipse(tx, ty, 7, 6.5, '#15803d');
      b.ellipse(tx, ty - 1, 4.5, 4, '#a3e635');
      b.px(tx - 2, ty - 2, '#ef4444');
      b.px(tx + 2, ty - 2, '#ef4444');
      b.px(tx - 2, ty + 4, '#ffffff');
      b.px(tx + 2, ty + 4, '#ffffff');
    } else if (opts.bossId === 'jindo') {
      // 金度：骨质妖术法杖（长柄法杖锚点：握持点在底端 30%，绕手旋转）
      const seg = computeVerticalWeaponFromHand(mainX, 58 + wy, 56, tilt, 'staff');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#e2e8f0', 3);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#7e22ce', 1);
      const tx = seg.tipX;
      const ty = seg.tipY - 2;
      b.ellipse(tx, ty, 6.5, 6.0, '#f8fafc');
      b.px(tx - 2, ty, '#09090b');
      b.px(tx + 2, ty, '#09090b');
      b.px(tx - 2, ty, '#c084fc');
      b.px(tx + 2, ty, '#c084fc');
      b.rect(tx - 3, ty + 4, 6, 2, '#991b1b');
      const smokeShift = Math.round(Math.sin(opts.timeMs * 0.01) * 2);
      const smokeRise = Math.floor((opts.timeMs / 110) % 7);
      b.px(tx + smokeShift, ty - 7 - smokeRise, '#3f3f46');
      b.px(tx - smokeShift, ty - 10 - smokeRise, '#27272a');
      const a = opts.timeMs * 0.008;
      b.rect(Math.round(tx + Math.cos(a) * 8), Math.round(ty + Math.sin(a) * 7), 2, 2, '#c084fc');
    } else {
      // 赞吉尔常态右手巫毒骷髅毒杖（长柄法杖锚点：握持点在底端 30%，绕手旋转）
      const seg = computeVerticalWeaponFromHand(mainX, 58 + wy, 56, tilt, 'staff');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#78350f', 3);
      const tx = seg.tipX;
      const ty = seg.tipY - 2;
      b.ellipse(tx, ty, 6.5, 6.5, '#e2e8f0');
      b.ellipse(tx, ty, 4, 4, '#a3e635');
      b.px(tx - 1, ty - 1, '#ffffff');
    }
  };

  const drawOffWpn = () => {
    if (!layers.weapon) return;
    if (opts.bossId === 'kilnara') {
      const kx = casting ? frontCastX + 5 : offX;
      const ky = casting ? 48 + bob : 55 + bob;
      const seg = computeVerticalWeaponFromHand(kx, ky, 14, casting ? -12 : -6, 'dagger', 14);
      for (const dy of [-3, 0, 3]) {
        b.line(seg.baseX, seg.baseY + dy, seg.tipX, seg.tipY + dy, '#f59e0b', 2);
      }
    }
  };

  const isFrontCast =
    casting &&
    (opts.bossId === 'venoxis' ||
      opts.bossId === 'zanzil' ||
      opts.bossId === 'jindo' ||
      opts.bossId === 'kilnara');
  const isMainFront = isFrontCast ? frontCastFront : mainFront;

  if (!isMainFront) drawMainWpn();
  if (!offFront) drawOffWpn();
  if (!cloakFront) drawCloak();
  drawBody();
  if (cloakFront) drawCloak();
  drawHead();
  if (offFront) drawOffWpn();
  if (isMainFront) drawMainWpn();

  const outlined = applyPixelOutline(b.canvas, pal.outline);
  octx.drawImage(outlined, 0, 0);

  if (hitting) {
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = 'rgba(255, 105, 105, 0.45)';
    octx.fillRect(0, 0, W, H);
    octx.globalCompositeOperation = 'source-over';
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    out,
    0,
    0,
    W,
    H,
    Math.round(cx - (W * scale) / 2),
    Math.round(cy - (H * scale) / 2 - 4),
    Math.round(W * scale),
    Math.round(H * scale)
  );
  ctx.restore();
}

/** 渲染祖尔格拉布 6 种召唤 Add 与迷宫小怪（64×76 精雕像素） */
export function renderZgAddPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: { addId: ZgAddId; rad: number; timeMs: number; scale?: number }
) {
  const { pose, cos, sin } = getContinuousPose(opts.rad);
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
    namespace: 'zg_add',
    modelId: opts.addId,
    modelVersion: 'zg-add-v1',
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

  if (opts.addId === 'bloodvenom') {
    // 血毒触须：顶部荧光绿圆球保持不变，后方紫色触手收尖并被圆球挡住尖端，保留左右摇摆并增加向前拍打地面
    const sway = Math.round(Math.sin(opts.timeMs * 0.01) * 4);
    const slamCycle = (opts.timeMs % 1500) / 1500;
    // 在周期后段向前倾压拍打地面正前方，其余时间自然左右摇摆
    const slamWave = slamCycle > 0.62 ? Math.sin(((slamCycle - 0.62) / 0.38) * Math.PI) : 0;
    const slamFwdX = Math.round(slamWave * 9);
    const slamDownY = Math.round(slamWave * 14);
    const tipBaseY = 16 + slamDownY;

    b.ellipse(midX, 60, 14, 6, '#3b0764');
    b.ellipse(midX, 61, 10, 3.5, '#4c1d95');
    b.px(midX - 6, 61, '#84cc16');
    b.px(midX + 5, 62, '#a3e635');
    if (slamWave > 0.25) {
      // 拍击地面正前方时的毒液飞溅与落点涟漪
      const splashX = midX + sway + slamFwdX;
      const splashY = Math.min(64, tipBaseY + 6);
      b.ellipse(splashX, splashY, 6 + Math.round(slamWave * 4), 2.5, '#65a30d');
      b.px(splashX - 5, splashY - 2, '#bef264');
      b.px(splashX + 6, splashY - 3, '#a3e635');
    }

    const spanY = Math.max(24, 60 - tipBaseY);
    for (let y = tipBaseY; y <= 60; y++) {
      const t = (y - tipBaseY) / spanY;
      const curveOffset = Math.sin(t * Math.PI * 1.6) * (5 + sway * (1 - t));
      const slamBend = (1 - t) * (1 - t) * slamFwdX;
      const sx = Math.round(midX + curveOffset + slamBend);
      // 顶部最尖端收窄到 0~1px，使最尖部分正好落入顶部圆球后方被挡住
      const hw = t < 0.08 ? 0 : Math.max(1, Math.round((t - 0.05) * 8.5));
      b.hline(sx - hw, sx + hw, y, '#581c87');
      if (hw >= 1) {
        b.px(sx - hw + 1, y, '#9333ea');
        b.px(sx + Math.max(1, hw - 1), y, '#2e1065');
      }
      if (t > 0.14 && y % 8 === 0) {
        b.ellipse(sx, y, 2.5, 2, '#a3e635');
        b.px(sx - 1, y - 1, '#ecfccb');
      }
    }

    const orbX = Math.round(midX + sway + slamFwdX);
    const orbY = tipBaseY;
    b.ellipse(orbX, orbY, 4, 4, '#a3e635');
    b.px(orbX, orbY - 1, '#ecfccb');
    b.px(orbX, orbY - 5 + Math.floor((opts.timeMs / 160) % 4), '#bef264');
  } else if (opts.addId === 'ohgan') {
    // 奥根（Ohgan，真 8 向 3D 水平脊柱投影）：低伏四腿爬动亡灵迅猛龙、焦黑枯骨、脊尾骨刺、腐筋骨爪、破烂巨魔皮鞍与亡灵幽光
    const crawlCycle = opts.timeMs * 0.015;
    const lowBob = bob + 3 + Math.round(Math.abs(Math.sin(crawlCycle)) * 2.0);
    const rattle = Math.round(Math.sin(crawlCycle * 3) * 1.1);
    const bodyPitch = Math.round(Math.sin(crawlCycle) * 1.2);
    const rig = createCreatureRig3D({ midX, baseY: 64 + lowBob, cos, sin, pitchY: 0.34 });
    const items: DepthDrawItem[] = [];

    // 四条骨腿（沿局部 f 轴交替爬动 + 关节腐筋 + 锋利骨爪）
    const crawlLimbs: Array<[number, number, number]> = [
      [8, -5.5, Math.sin(crawlCycle)],
      [8, 5.5, Math.sin(crawlCycle + Math.PI * 0.85)],
      [-8, -5.5, Math.sin(crawlCycle + Math.PI * 0.35)],
      [-8, 5.5, Math.sin(crawlCycle + Math.PI * 1.25)],
    ];
    for (const [fLeg, sLeg, phase] of crawlLimbs) {
      const strideF = phase * 3.0;
      const liftU = Math.max(0, phase * 2.6);
      const hip = rig.project(fLeg, sLeg, 13);
      const knee = rig.project(fLeg + strideF * 0.4 + 1, sLeg, 7 + liftU * 0.6);
      const foot = rig.project(fLeg + strideF + 1.5, sLeg, liftU);
      const claw = rig.project(fLeg + strideF + 4.5, sLeg, liftU);
      items.push({
        z: hip.z,
        draw: () => {
          b.line(hip.x, hip.y, knee.x, knee.y, '#332924', 3);
          b.line(knee.x, knee.y, foot.x, foot.y, '#d6cfc2', 2);
          // 关节腐筋
          b.hline(knee.x - 2, knee.x + 2, knee.y, '#4c1d3d');
          b.px(knee.x, knee.y, '#9d174d');
          // 骨爪与高光
          b.line(foot.x, foot.y, claw.x, claw.y, '#f1f5f9', 2);
          b.px(claw.x, claw.y, '#ffffff');
        },
      });
    }

    // 分段突出尾骨 + 尾尖短骨刺 + 亡灵魂火余烬
    const t0 = rig.project(-11, 0, 15);
    const t1 = rig.project(-18, Math.sin(crawlCycle) * 2.0, 19);
    const t2 = rig.project(-24, Math.cos(crawlCycle) * 2.6, 22);
    items.push({
      z: (t0.z + t2.z) * 0.5,
      draw: () => {
        b.line(t0.x, t0.y, t1.x, t1.y, '#d6cfc2', 3);
        b.line(t1.x, t1.y, t2.x, t2.y, '#e2e8f0', 2);
        b.px(t1.x, t1.y - 2, '#ffffff');
        b.px(t2.x, t2.y - 2, '#f8fafc');
        const sparkOff = Math.floor((opts.timeMs / 130) % 5);
        b.px(t2.x, t2.y - 3 - sparkOff, '#e2e8f0');
      },
    });

    // 低伏枯骨躯干 + 肋骨纹理 + 背脊骨刺 + 破烂巨魔皮鞍
    const torso = rig.project(0, 0, 15);
    items.push({
      z: torso.z,
      draw: () => {
        drawSpineCapsule(b, rig, {
          fFront: 9,
          fRear: -10,
          uFront: 16 - bodyPitch * 0.3,
          uRear: 15,
          radiusX: rig.foreshortenX(7.0, 7.2),
          radiusY: 6.4,
          color: '#261d1a',
          hiColor: '#3b2f2a',
          segments: 5,
        });
        // 突出肋骨与背脊短骨刺
        for (const fRib of [-6, -2, 2, 6]) {
          const ribTop = rig.project(fRib, 0, 20);
          const ribBot = rig.project(fRib, 0, 12);
          b.line(ribTop.x, ribTop.y, ribBot.x, ribBot.y, '#cbd5e1', 1);
          b.line(ribTop.x, ribTop.y, ribTop.x, ribTop.y - 4, '#f8fafc', 1);
          b.px(ribTop.x, ribTop.y - 4, '#ffffff');
        }
        // 破烂巨魔皮鞍具（沾旧血与泥污）
        const saddle = rig.project(-1, 0, 20);
        const srx = Math.round(rig.foreshortenX(6, 5));
        b.rect(saddle.x - srx, saddle.y - 2, srx * 2, 5, '#5c3a21');
        b.hline(saddle.x - srx + 1, saddle.x + srx - 1, saddle.y - 2, '#784a29');
        b.px(saddle.x - 2, saddle.y, '#7f1d1d');
        b.px(saddle.x + 2, saddle.y, '#991b1b');
      },
    });

    // 狭长头骨、大张颌骨、参差利齿与空洞眼窝惨白幽光（完整保留原版凶悍骨龙头型并接入 8 向 3D 投影）
    const head = rig.project(13.5, 0, 27 - bodyPitch - rattle * 0.4);
    const snout = rig.project(21.5, 0, 26.5 - bodyPitch);
    const jawRoot = rig.project(11.5, 0, 24.5 - bodyPitch);
    const jawTip = rig.project(20.5, 0, 20.5 - bodyPitch);
    const eyeL = rig.project(15.5, -2.8, 28 - bodyPitch);
    const eyeR = rig.project(15.5, 2.8, 28 - bodyPitch);
    const glowShift = Math.round(Math.sin(opts.timeMs * 0.02) * 1.2);
    items.push({
      z: head.z + 1.2,
      draw: () => {
        // 狭长上颌头骨主轮廓（侧视狭长霸气，正/背视自然透视收窄）
        b.ellipse(head.x, head.y - 1, rig.foreshortenX(9.2, 6.8), 4.6, '#e2e8f0');
        b.ellipse(head.x, head.y - 2, rig.foreshortenX(6.5, 4.8), 2.8, '#f1f5f9');
        if (!rig.isBack) {
          // 前伸上颌骨梁与鼻腔暗槽
          b.line(head.x, head.y - 2, snout.x, snout.y - 1, '#f1f5f9', 4);
          b.line(head.x, head.y - 3, snout.x, snout.y - 2, '#f8fafc', 1);
          b.px(snout.x - Math.round(cos * 1.5), snout.y - 2, '#334155');
          // 大张下颌骨与颌关节干枯暗肉
          b.line(jawRoot.x, jawRoot.y, jawTip.x, jawTip.y, '#cbd5e1', 2);
          b.rect(jawRoot.x - 1, jawRoot.y - 1, 3, 3, '#261d1a');
          // 参差上下利齿（沿上颌与下颌线排布 4 组交错尖牙）
          for (const tFrac of [0.22, 0.48, 0.72, 0.94]) {
            const ux = Math.round(head.x + (snout.x - head.x) * tFrac);
            const uy = Math.round(head.y + (snout.y - head.y) * tFrac);
            const lx = Math.round(jawRoot.x + (jawTip.x - jawRoot.x) * tFrac);
            const ly = Math.round(jawRoot.y + (jawTip.y - jawRoot.y) * tFrac);
            b.px(ux, uy + 1, '#ffffff');
            b.px(ux, uy + 2, '#f8fafc');
            b.px(lx, ly - 1, '#f8fafc');
          }
          // 空洞眼窝（深黑大眼眶 + 惨白亡灵幽光微动）
          if (rig.isFaceFeatureVisible(15.5, -2.8, 13.5)) {
            b.ellipse(eyeL.x, eyeL.y, 2.6, 2.3, '#090d16');
            b.px(eyeL.x + Math.round(glowShift * 0.5), eyeL.y, '#f8fafc');
            b.px(eyeL.x + rig.sideSign, eyeL.y, '#e2e8f0');
          }
          if (rig.isFaceFeatureVisible(15.5, 2.8, 13.5)) {
            b.ellipse(eyeR.x, eyeR.y, 2.6, 2.3, '#090d16');
            b.px(eyeR.x + Math.round(glowShift * 0.5), eyeR.y, '#f8fafc');
            b.px(eyeR.x + rig.sideSign, eyeR.y, '#e2e8f0');
          }
        } else {
          // 背视后脑枕骨棱脊与颌骨暗影
          b.hline(head.x - 4, head.x + 4, head.y - 2, '#cbd5e1');
          b.px(head.x, head.y - 4, '#f8fafc');
          b.rect(head.x - 2, head.y + 1, 4, 2, '#261d1a');
        }
      },
    });

    flushDepthSorted(items);
  } else if (opts.addId === 'panther') {
    // 神殿豹（真 8 向 3D 水平脊柱投影）：修长黑曜石躯干 + 鎏金斑纹 + 法老黄金项圈 + 日盘圣饰 + 荧蓝眼瞳与古埃及眼线 + 弯尾金环
    const sheenShift = Math.round(Math.sin(opts.timeMs * 0.005) * 1.2);
    const crawlCycle = opts.timeMs * 0.013;
    const crawlBob = bob + 2 + Math.round(Math.abs(Math.sin(crawlCycle)) * 1.4);
    const rig = createCreatureRig3D({ midX, baseY: 64 + crawlBob, cos, sin, pitchY: 0.34 });
    const items: DepthDrawItem[] = [];

    // 四肢（短腿 + 完整前伸脚掌与乌黑肉垫，沿局部 f 轴交替爬动）
    const limbs: Array<[number, number, number, string]> = [
      [9, -4.8, Math.sin(crawlCycle), '#111318'],
      [9, 4.8, Math.sin(crawlCycle + Math.PI * 0.85), '#181b22'],
      [-9, -4.8, Math.sin(crawlCycle + Math.PI * 0.35), '#181b22'],
      [-9, 4.8, Math.sin(crawlCycle + Math.PI * 1.25), '#111318'],
    ];
    for (const [fLeg, sLeg, phase, furCol] of limbs) {
      const strideF = phase * 2.5;
      const liftU = Math.max(0, phase * 2.0);
      const hip = rig.project(fLeg, sLeg, 11);
      const foot = rig.project(fLeg + strideF, sLeg, liftU);
      const paw = rig.project(fLeg + strideF + 2, sLeg, liftU);
      items.push({
        z: hip.z,
        draw: () => {
          b.line(hip.x, hip.y, foot.x, foot.y, furCol, 3);
          if (furCol === '#111318') b.px(foot.x, foot.y - 2, '#eab308');
          b.ellipse(paw.x, paw.y, 2.8, 1.5, '#14171f');
          b.px(paw.x, paw.y + 1, '#07080a');
        },
      });
    }

    // 优雅弯曲长尾 + 尾梢细金环
    const tailWag = Math.sin(crawlCycle - 1.2) * 2.4;
    const t0 = rig.project(-12, 0, 15);
    const t1 = rig.project(-18, tailWag * 0.7, 22);
    const t2 = rig.project(-22, tailWag, 29);
    items.push({
      z: (t0.z + t2.z) * 0.5,
      draw: () => {
        b.line(t0.x, t0.y, t1.x, t1.y, '#101218', 2);
        b.line(t1.x, t1.y, t2.x, t2.y, '#141820', 2);
        b.px(t1.x, t1.y, '#eab308');
        b.rect(t2.x - 1, t2.y - 1, 3, 3, '#facc15');
        b.px(t2.x, t2.y - 1, '#fef9c3');
      },
    });

    // 修长黑曜石躯干 + 细碎鎏金斑纹
    const torso = rig.project(0, 0, 14);
    items.push({
      z: torso.z,
      draw: () => {
        drawSpineCapsule(b, rig, {
          fFront: 10,
          fRear: -11,
          uFront: 15,
          uRear: 14,
          radiusX: rig.foreshortenX(7.6, 7.0),
          radiusY: 6.8,
          color: '#0e1015',
          hiColor: '#262b38',
          segments: 6,
        });
        for (const [fDot, uDot, col] of [
          [-7, 17, '#eab308'],
          [-3, 15, '#facc15'],
          [1, 18, '#fef08a'],
          [5, 16, '#eab308'],
        ] as const) {
          const p = rig.project(fDot + sheenShift * 0.5, 0, uDot);
          b.px(p.x, p.y, col);
        }
      },
    });

    // 宽重法老黄金项圈（青琉璃珠 + 圣甲虫吊坠）
    const collar = rig.project(10, 0, 19);
    items.push({
      z: collar.z + 0.6,
      draw: () => {
        b.ellipse(collar.x, collar.y, rig.foreshortenX(5.8, 5.4), 3.2, '#eab308');
        b.hline(collar.x - 4, collar.x + 4, collar.y - 1, '#fef08a');
        b.px(collar.x - 3, collar.y, '#06b6d4');
        b.px(collar.x + 3, collar.y, '#22d3ee');
        if (!rig.isBack) {
          b.rect(collar.x - 1, collar.y + 1, 3, 3, '#0284c7');
          b.px(collar.x, collar.y + 1, '#fef08a');
          b.px(collar.x, collar.y + 4, '#facc15');
        }
      },
    });

    // 傲娇神猫头颅 + 双耳直立 + 头顶日盘圣饰 + 荧蓝眼瞳
    const smugPhase = opts.timeMs * 0.0055;
    const chinLiftU = Math.max(0, Math.sin(smugPhase)) * 2.2;
    const earPerk = Math.round(Math.cos(smugPhase) * 1.0);
    const head = rig.project(13, 0, 26 + chinLiftU);
    const earL = rig.project(12, -3.8, 33 + chinLiftU - earPerk * 0.5);
    const earR = rig.project(12, 3.8, 33 + chinLiftU + earPerk * 0.5);
    const sun = rig.project(12.5, 0, 38 + chinLiftU);
    const eyeL = rig.project(15.5, -2.4, 26.5 + chinLiftU);
    const eyeR = rig.project(15.5, 2.4, 26.5 + chinLiftU);
    items.push({
      z: head.z + 1.2,
      draw: () => {
        // 双耳
        for (const ep of [earL, earR]) {
          b.line(head.x + Math.round((ep.x - head.x) * 0.5), head.y - 3, ep.x, ep.y, '#12151c', 3);
          if (!rig.isBack) b.line(head.x + Math.round((ep.x - head.x) * 0.5), head.y - 3, ep.x, ep.y + 1, '#fde68a', 1);
        }
        // 头顶小巧日盘圣饰
        b.hline(sun.x - 3, sun.x + 3, sun.y + 3, '#eab308');
        b.ellipse(sun.x, sun.y, 3.4, 3.4, '#facc15');
        b.px(sun.x - 1, sun.y - 1, '#fef9c3');
        b.px(sun.x, sun.y - 2, '#ffffff');
        // 头颅
        b.ellipse(head.x, head.y, rig.foreshortenX(6.8, 6.4), 6.0, '#101218');
        b.ellipse(head.x, head.y - 2, rig.foreshortenX(4.4, 4.2), 3.2, '#232834');
        b.px(head.x, head.y - 3, '#eab308');
        // 荧蓝眼瞳 + 古埃及眼线
        if (!rig.isBack) {
          for (const [ef, es, ep] of [
            [15.5, -2.4, eyeL],
            [15.5, 2.4, eyeR],
          ] as const) {
            if (!rig.isFaceFeatureVisible(ef, es, 13)) continue;
            b.px(ep.x, ep.y - 1, '#050608');
            b.rect(ep.x - 1, ep.y, 2, 1, '#06b6d4');
            b.px(ep.x, ep.y, '#67e8f9');
            b.px(ep.x - 1, ep.y, '#ecfeff');
          }
        }
      },
    });

    flushDepthSorted(items);
  } else if (opts.addId === 'zanzili_zombie') {
    // 赞吉尔僵尸：双脚并拢僵硬跳跃前进（非交替走路），伴随腾空高度、落地缓冲与前扑惯性
    const hopCycle = opts.timeMs * 0.009;
    const rawHopWave = Math.sin(hopCycle);
    // 仅正半周为腾空阶段，负半周/触地段为落地微蹲缓冲
    const airLift = Math.max(0, rawHopWave);
    const hopHeight = Math.round(Math.pow(airLift, 0.78) * 6.5);
    const squash = rawHopWave < -0.55 ? Math.round(((-rawHopWave - 0.55) / 0.45) * 2) : 0;
    const hopForwardX = Math.round(Math.cos(hopCycle) * 1.4);
    const slouchY = bob + 2 - hopHeight + squash;
    const oozeDrop = Math.floor((opts.timeMs / 150) % 5);
    // 跳跃时双臂随腾空/落地惯性同步微晃，而非交替走路摆臂
    const armHopSwing = Math.round((airLift - 0.35) * 2.2);

    // 跳跃双腿：双脚并拢离地腾空，落地时双脚微屈缓冲
    const legGroupOffsetY = -hopHeight + squash;
    const legTuckAngle = airLift > 0.15 ? Math.round(airLift * 2) : 0;
    b.rect(midX - 6 + hopForwardX, 52 + bob + 2 + legGroupOffsetY, 5, 12 - legTuckAngle, '#5c534c');
    b.rect(midX + 1 + hopForwardX, 52 + bob + 2 + legGroupOffsetY, 5, 12 - legTuckAngle, '#4a423c');
    // 剥落处露出惨白骨节与泛黄肌腱
    b.rect(midX - 5 + hopForwardX, 55 + bob + 2 + legGroupOffsetY, 2, 3, '#e2e8f0');
    b.rect(midX + 2 + hopForwardX, 56 + bob + 2 + legGroupOffsetY, 2, 3, '#cbd5e1');
    b.px(midX - 3 + hopForwardX, 53 + bob + 2 + legGroupOffsetY, '#d9b44a');
    b.px(midX + 4 + hopForwardX, 54 + bob + 2 + legGroupOffsetY, '#d9b44a');
    // 褪色图腾绳带缠绕小腿
    b.hline(midX - 6 + hopForwardX, midX - 2 + hopForwardX, 60 + bob + 2 + legGroupOffsetY - legTuckAngle, '#7c6f5b');
    b.hline(midX + 1 + hopForwardX, midX + 5 + hopForwardX, 60 + bob + 2 + legGroupOffsetY - legTuckAngle, '#6b5e4c');

    // 腐化巨魔躯干：灰褐腐皮溃烂剥落、泛黄肌腱、惨白骨节与流淌黏滑暗绿脓水
    b.ellipse(midX + hopForwardX, 43 + slouchY, 10.5 * pose.shoulderScale, 9.5, '#6b6058');
    b.ellipse(midX - 2 + hopForwardX, 40 + slouchY, 6.5, 5.5, '#7d7168');
    // 大片溃烂剥落区（深褐溃烂底 + 泛黄肌腱丝 + 惨白肋骨/骨节）
    b.rect(midX - 6 + hopForwardX, 41 + slouchY, 5, 5, '#2b1e19');
    b.rect(midX + 2 + hopForwardX, 42 + slouchY, 5, 4, '#241814');
    b.line(midX - 5 + hopForwardX, 42 + slouchY, midX - 2 + hopForwardX, 45 + slouchY, '#d9b44a', 1);
    b.line(midX + 3 + hopForwardX, 42 + slouchY, midX + 6 + hopForwardX, 45 + slouchY, '#e2e8f0', 1);
    b.px(midX - 1 + hopForwardX, 46 + slouchY, '#f1f5f9');
    // 体表流淌黏滑暗绿色脓水与腐烂疫病余烬
    b.line(midX - 4 + hopForwardX, 44 + slouchY, midX - 4 + hopForwardX, 49 + slouchY, '#3f6212', 1);
    b.px(midX - 4 + hopForwardX, 49 + slouchY + Math.min(2, oozeDrop), '#84cc16');
    b.line(midX + 4 + hopForwardX, 44 + slouchY, midX + 4 + hopForwardX, 48 + slouchY, '#4d7c0f', 1);
    b.px(midX + 4 + hopForwardX, 48 + slouchY + Math.min(2, oozeDrop), '#a3e635');
    b.px(midX + 1 + hopForwardX, 36 + slouchY - oozeDrop, '#bef264');

    // 破烂巨魔粗布腰布与褪色图腾绳带，布料浸透毒液污渍
    b.rect(midX - 8 + hopForwardX, 48 + slouchY, 16, 5, '#594a38');
    b.rect(midX - 6 + hopForwardX, 50 + slouchY, 4, 4, '#473a2b');
    b.rect(midX + 3 + hopForwardX, 50 + slouchY, 4, 4, '#3e3326');
    // 浸透暗绿/黄绿毒液污渍与褪色绳带
    b.px(midX - 5 + hopForwardX, 49 + slouchY, '#65a30d');
    b.px(midX - 4 + hopForwardX, 51 + slouchY, '#4d7c0f');
    b.px(midX + 4 + hopForwardX, 49 + slouchY, '#84cc16');
    b.px(midX + 5 + hopForwardX, 52 + slouchY, '#365314');
    b.hline(midX - 8 + hopForwardX, midX + 7 + hopForwardX, 48 + slouchY, '#8c7d65');
    b.px(midX - 2 + hopForwardX, 53 + slouchY, '#6b5e4c');

    // 僵尸特征：双臂向前伸举、手掌张开平端向前（随跳跃腾空与落地缓冲同步起伏）
    const fwdX = Math.round(cos * 6) + hopForwardX;
    const fwdDepthY = Math.round(sin * 4);
    const lArmBaseY = 38 + slouchY + armHopSwing;
    const rArmBaseY = 39 + slouchY + armHopSwing;
    const lReachX = midX - 11 + fwdX;
    const rReachX = midX + 7 + fwdX;
    const lPalmY = lArmBaseY + 2 + fwdDepthY;
    const rPalmY = rArmBaseY + 2 + fwdDepthY;

    // 左臂向前抬举并勾勒清晰腐肉轮廓 + 平伸手掌
    b.line(midX - 8 + hopForwardX, lArmBaseY, lReachX, lPalmY, '#6b6058', 4);
    b.line(midX - 8 + hopForwardX, lArmBaseY - 1, lReachX, lPalmY - 1, '#7d7168', 1);
    b.line(midX - 8 + hopForwardX, lArmBaseY + 2, lReachX, lPalmY + 2, '#2b1e19', 1);
    b.px(lReachX - 1, lPalmY, '#e2e8f0'); // 肘/腕骨节
    // 左手掌轮廓与僵直五指/腐肉指尖
    b.rect(lReachX - 4, lPalmY - 2, 5, 5, '#2b1e19');
    b.rect(lReachX - 3, lPalmY - 1, 4, 3, '#5c534c');
    b.px(lReachX - 4, lPalmY - 1, '#7d7168');
    b.px(lReachX - 5, lPalmY, '#84cc16');
    b.px(lReachX - 4, lPalmY + 1, '#d9b44a');
    b.px(lReachX - 3, lPalmY - 2, '#6b6058');

    // 右臂向前抬举并勾勒清晰腐肉轮廓 + 平伸手掌
    b.line(midX + 8 + hopForwardX, rArmBaseY, rReachX, rPalmY, '#5c534c', 4);
    b.line(midX + 8 + hopForwardX, rArmBaseY - 1, rReachX, rPalmY - 1, '#6b6058', 1);
    b.line(midX + 8 + hopForwardX, rArmBaseY + 2, rReachX, rPalmY + 2, '#241814', 1);
    b.px(rReachX + 2, rPalmY, '#cbd5e1'); // 肘/腕骨节
    // 右手掌轮廓与僵直五指/腐肉脓水指尖
    b.rect(rReachX, rPalmY - 2, 5, 5, '#241814');
    b.rect(rReachX + 1, rPalmY - 1, 4, 3, '#6b6058');
    b.px(rReachX + 4, rPalmY - 1, '#7d7168');
    b.px(rReachX + 5, rPalmY, '#a3e635');
    b.px(rReachX + 4, rPalmY + 1, '#84cc16');
    b.px(rReachX + 3, rPalmY - 2, '#5c534c');

    // 巨魔丧尸头颅：灰褐腐皮、眼皮腐烂消失、浑浊灰白眼球向外鼓胀、歪斜断裂獠牙与呆滞疯狂神情
    b.ellipse(midX + hopForwardX, 27 + slouchY, 8.5, 8, '#6b6058');
    b.rect(midX - 5 + hopForwardX, 22 + slouchY, 4, 4, '#2b1e19');
    b.px(midX - 3 + hopForwardX, 23 + slouchY, '#e2e8f0');
    b.px(midX + 4 + hopForwardX, 28 + slouchY, '#3f6212');
    if (pose.faceAlpha > 0.1) {
      // 眼皮腐烂消失，浑浊灰白眼球向外鼓胀，神情呆滞疯狂
      b.rect(midX - 6 + ex + hopForwardX, 24 + slouchY, 4, 3, '#cbd5e1');
      b.rect(midX + 2 + ex + hopForwardX, 24 + slouchY, 4, 3, '#cbd5e1');
      b.px(midX - 5 + ex + hopForwardX, 25 + slouchY, '#475569');
      b.px(midX + 4 + ex + hopForwardX, 25 + slouchY, '#475569');
      b.px(midX - 6 + ex + hopForwardX, 24 + slouchY, '#f1f5f9');
      b.px(midX + 5 + ex + hopForwardX, 24 + slouchY, '#f1f5f9');
      // 歪斜断裂的巨魔獠牙 + 张口呆滞疯狂神情 + 流绿色哈喇子动画
      b.rect(midX - 6 + ex + hopForwardX, 29 + slouchY, 2, 3, '#e2e8f0');
      b.px(midX - 7 + ex + hopForwardX, 31 + slouchY, '#94a3b8');
      b.rect(midX + 4 + ex + hopForwardX, 29 + slouchY, 2, 2, '#cbd5e1');
      b.px(midX + 5 + ex + hopForwardX, 30 + slouchY, '#4d7c0f');
      b.rect(midX - 2 + ex + hopForwardX, 30 + slouchY, 4, 2, '#2b1e19');

      const droolPhase = (opts.timeMs * 0.0065) % 1;
      const droolSwing = Math.round(Math.sin(opts.timeMs * 0.011) * 1.1);
      const droolLen = 3 + Math.round(Math.sin(droolPhase * Math.PI) * 5);
      const mouthX = Math.round(midX - 1 + ex + hopForwardX);
      const mouthY = 31 + slouchY;
      b.px(mouthX, mouthY, '#a3e635');
      b.line(mouthX, mouthY + 1, mouthX + droolSwing, mouthY + droolLen, '#65a30d', 1);
      b.px(mouthX + droolSwing, mouthY + droolLen, '#bef264');
      const dropY = mouthY + 2 + Math.floor(droolPhase * 7);
      b.px(mouthX - 1 + droolSwing, dropY, '#84cc16');
      if (droolPhase > 0.65) {
        b.px(mouthX + 1 - droolSwing, mouthY + 2 + Math.floor(((droolPhase - 0.65) / 0.35) * 4), '#a3e635');
      }
    }
  } else if (opts.addId === 'spirit') {
    // 古拉巴什之魂：暗沉青铜半凝灵躯、固化石像般厚重沉稳轮廓、完整骨羽冠冕与暗金沉静眼芒、鼎盛时期兽皮骨甲战争图腾、淡淡赭色烟气与实体骨战斧走动守卫
    const walkPhase = (opts.timeMs * 0.0075) % (Math.PI * 2);
    const lLift = Math.max(0, Math.sin(walkPhase));
    const rLift = Math.max(0, Math.sin(walkPhase + Math.PI));
    const lStride = Math.round(Math.cos(walkPhase) * 2.2);
    const rStride = Math.round(Math.cos(walkPhase + Math.PI) * 2.2);
    const stepBob = Math.round(Math.abs(Math.sin(walkPhase)) * 1.2);
    const standY = Math.round(Math.sin(opts.timeMs * 0.0045) * 0.6) - stepBob;

    // 交替迈步走动的双腿与清晰兽皮/骨甲战争图腾
    const lLegX = midX - 7 + lStride;
    const rLegX = midX + 2 + rStride;
    const lLegY = 51 + standY - Math.round(lLift * 3.5);
    const rLegY = 51 + standY - Math.round(rLift * 3.5);
    const lLegH = Math.max(10, 14 - Math.round(lLift * 1.5));
    const rLegH = Math.max(10, 14 - Math.round(rLift * 1.5));

    b.rect(lLegX, lLegY, 5, lLegH, '#544332');
    b.rect(rLegX, rLegY, 5, rLegH, '#463728');
    // 骨甲护胫与鼎盛时期战争图腾线随步态摆动/抬起
    const lGreaveY = lLegY + 3;
    const rGreaveY = rLegY + 3;
    b.rect(lLegX, lGreaveY, 5, 6, '#c7b99e');
    b.rect(rLegX, rGreaveY, 5, 6, '#b8a98c');
    b.hline(lLegX, lLegX + 4, lGreaveY + 1, '#854d0e');
    b.hline(rLegX, rLegX + 4, rGreaveY + 1, '#854d0e');
    b.px(lLegX + 2, lLegY + lLegH - 3, '#a16207');
    b.px(rLegX + 2, rLegY + rLegH - 3, '#a16207');
    if (lLift > 0.25) b.px(lLegX + (lStride >= 0 ? 5 : -1), lLegY + lLegH - 1, '#eab308');
    if (rLift > 0.25) b.px(rLegX + (rStride >= 0 ? 5 : -1), rLegY + rLegH - 1, '#eab308');

    // 厚重沉稳的暗沉青铜色半凝躯干（如固化古石像般轮廓清晰）
    b.rect(midX - 10, 35 + standY, 20, 17, '#6e5840');
    b.rect(midX - 9, 35 + standY, 4, 17, '#876d50');
    b.rect(midX + 5, 35 + standY, 4, 17, '#54422f');
    // 清晰兽皮与骨甲战争图腾（古拉巴什鼎盛时期纹样）
    b.rect(midX - 9, 47 + standY, 18, 5, '#5c4228');
    b.hline(midX - 8, midX + 7, 47 + standY, '#d97706');
    b.line(midX - 6, 38 + standY, midX + 6, 46 + standY, '#d6c7ab', 2);
    b.line(midX + 6, 38 + standY, midX - 6, 46 + standY, '#b5a484', 1);
    b.px(midX, 42 + standY, '#f59e0b');
    b.px(midX - 4, 41 + standY, '#fbbf24');
    b.px(midX + 4, 41 + standY, '#fbbf24');

    // 挺拔双臂与青铜骨甲臂铠
    b.rect(midX - 13, 37 + standY, 4, 12, '#6e5840');
    b.rect(midX + 9, 37 + standY, 4, 12, '#5c4833');
    b.rect(midX - 13, 41 + standY, 4, 4, '#c7b99e');
    b.rect(midX + 9, 41 + standY, 4, 4, '#b8a98c');
    b.px(midX - 12, 42 + standY, '#d97706');
    b.px(midX + 10, 42 + standY, '#d97706');

    // 灵体边缘缓缓流淌淡淡的赭色烟气
    const emberDrift = Math.floor((opts.timeMs / 170) % 6);
    const emberSway = Math.round(Math.sin(opts.timeMs * 0.007) * 1.5);
    b.px(midX - 12 + emberSway, 35 + standY - emberDrift, '#b45309');
    b.px(midX + 12 - emberSway, 36 + standY - ((emberDrift + 2) % 6), '#9a3412');
    b.px(midX - 9, 53 + standY - ((emberDrift + 1) % 5), '#c2410c');
    b.px(midX + 9, 52 + standY - ((emberDrift + 3) % 5), '#b45309');

    // 肃穆沉静巨魔头颅 + 完整庄重骨羽冠冕 + 稳定不躁动暗金微光 + 收敛獠牙
    b.ellipse(midX, 25 + standY, 8.8, 8.2, '#786046');
    b.ellipse(midX - 1, 23 + standY, 6.2, 5.5, '#8c7254');
    // 完整庄重的骨羽冠冕
    b.hline(midX - 7, midX + 7, 17 + standY, '#d97706');
    b.line(midX - 6, 17 + standY, midX - 8, 8 + standY, '#e7dec8', 2);
    b.line(midX - 2, 17 + standY, midX - 2, 7 + standY, '#f3ebd8', 2);
    b.line(midX + 2, 17 + standY, midX + 2, 7 + standY, '#f3ebd8', 2);
    b.line(midX + 6, 17 + standY, midX + 8, 8 + standY, '#d6cbb3', 2);
    b.px(midX, 17 + standY, '#f59e0b');
    if (pose.faceAlpha > 0.1) {
      // 眼窝里稳定、不躁动的暗金色微光，面部线条肃穆沉静
      b.hline(midX - 6 + ex, midX - 2 + ex, 22 + standY, '#54422f');
      b.hline(midX + 2 + ex, midX + 6 + ex, 22 + standY, '#54422f');
      b.rect(midX - 5 + ex, 23 + standY, 3, 2, '#92400e');
      b.rect(midX + 2 + ex, 23 + standY, 3, 2, '#92400e');
      b.px(midX - 4 + ex, 23 + standY, '#eab308');
      b.px(midX + 3 + ex, 23 + standY, '#eab308');
      // 獠牙收敛、唇线平直肃穆
      b.rect(midX - 4 + ex, 29 + standY, 2, 2, '#dfd5be');
      b.rect(midX + 2 + ex, 29 + standY, 2, 2, '#dfd5be');
      b.hline(midX - 2 + ex, midX + 2 + ex, 30 + standY, '#463728');
    }

    // 实体感更强的骨战斧
    const axX = Math.round(midX + cos * 7 - sin * 14);
    b.line(axX, 58 + standY, axX, 16 + standY, '#8c7355', 3);
    b.line(axX, 56 + standY, axX, 17 + standY, '#d6c7ab', 1);
    b.rect(axX - 2, 18 + standY, 8, 9, '#d6c7ab');
    b.rect(axX - 1, 19 + standY, 6, 7, '#f1ebd9');
    b.line(axX + 5, 18 + standY, axX + 5, 27 + standY, '#ffffff', 1);
    b.px(axX + 2, 22 + standY, '#d97706');
  } else {
    // 古拉巴什狂暴者：巫毒药剂扭曲巨型丛林巨魔，宽厚臃肿虬结肌肉、肩背畸形肉团、青灰皮肤与暗红刺青、干涸血渍与丛林泥污、外横巨牙与突出下颌、充血赤红眼瞳、磨损兽皮腰裙挂兽牙串与干枯巫毒符、树干粗臂与沉重狼牙棒/粗铁链
    const dir = cos >= 0 ? 1 : -1;
    const frenzyPulse = Math.sin(opts.timeMs * 0.022);
    const tremorX = Math.round(frenzyPulse * 1.4);
    const heavyStride = Math.round(Math.sin(opts.timeMs * 0.0065) * 1.6);
    const hulkY = bob + Math.round(Math.abs(frenzyPulse) * 1.1);

    // 宽厚粗壮下肢、丛林泥污与干涸血渍
    b.rect(midX - 10, 52 + hulkY + heavyStride, 7, 13, '#576066');
    b.rect(midX + 3, 52 + hulkY - heavyStride, 7, 13, '#475056');
    b.rect(midX - 10, 61 + hulkY + heavyStride, 7, 4, '#4a3728');
    b.rect(midX + 3, 61 + hulkY - heavyStride, 7, 4, '#3d2d20');
    b.px(midX - 7, 56 + hulkY + heavyStride, '#7f1d1d');
    b.px(midX + 6, 57 + hulkY - heavyStride, '#991b1b');

    // 远比普通巨魔宽厚壮硕的躯干 + 臃肿虬结肌肉 + 暗红刺青 + 干涸血渍与泥污
    b.ellipse(midX, 42 + hulkY, 14.5 * pose.shoulderScale, 11.5, '#646e75');
    b.ellipse(midX - 4, 39 + hulkY, 8.5, 7, '#78848c');
    b.ellipse(midX + 4, 41 + hulkY, 8, 6.5, '#525b61');
    // 暗红刺青与干涸血渍/丛林泥污
    b.line(midX - 8, 37 + hulkY, midX - 2, 44 + hulkY, '#991b1b', 2);
    b.line(midX + 7, 37 + hulkY, midX + 2, 44 + hulkY, '#7f1d1d', 1);
    b.px(midX - 5, 45 + hulkY, '#7f1d1d');
    b.px(midX + 4, 43 + hulkY, '#4a3728');
    b.px(midX, 46 + hulkY, '#3d2d20');

    // 肩背隆起畸形肉团（狂怒药剂扭曲增生）
    b.ellipse(midX - 8, 33 + hulkY, 6.5, 5, '#7c3a3a');
    b.ellipse(midX + 8, 34 + hulkY, 6, 4.8, '#683030');
    b.px(midX - 9, 32 + hulkY, '#991b1b');
    b.px(midX + 8, 33 + hulkY, '#b91c1c');

    // 几乎不着甲胄：仅缠磨损兽皮腰裙，挂兽牙串与干枯巫毒符
    b.rect(midX - 12, 47 + hulkY, 24, 6, '#5c4028');
    b.rect(midX - 11, 50 + hulkY, 5, 4, '#47301d');
    b.rect(midX + 6, 50 + hulkY, 5, 4, '#3d2919');
    b.hline(midX - 11, midX + 11, 47 + hulkY, '#785436');
    // 兽牙串
    for (const tx of [-7, -3, 1, 5]) {
      b.rect(midX + tx, 48 + hulkY, 2, 3, '#f1ebd9');
    }
    // 干枯巫毒符
    b.rect(midX - 12 + tremorX, 45 + hulkY, 3, 5, '#6b4c35');
    b.px(midX - 11 + tremorX, 46 + hulkY, '#dc2626');
    b.rect(midX + 10 - tremorX, 45 + hulkY, 3, 5, '#5c402b');
    b.px(midX + 11 - tremorX, 46 + hulkY, '#991b1b');

    // 树干般粗壮的双臂与紧绷震颤筋肉
    b.rect(midX - 17, 36 + hulkY + tremorX, 6, 15, '#646e75');
    b.rect(midX + 11, 36 + hulkY - tremorX, 6, 15, '#525b61');
    b.ellipse(midX - 14, 41 + hulkY + tremorX, 3.5, 4, '#78848c');
    b.ellipse(midX + 14, 41 + hulkY - tremorX, 3.5, 4, '#646e75');
    b.px(midX - 15, 44 + hulkY + tremorX, '#7f1d1d');
    b.px(midX + 14, 43 + hulkY - tremorX, '#4a3728');

    // 巨魔头颅 + 长耳 + 外横巨大獠牙 + 突出下颌 + 充血赤红眼瞳
    b.line(midX - 10, 25 + hulkY, midX - 16, 20 + hulkY, '#646e75', 3);
    b.line(midX + 10, 25 + hulkY, midX + 16, 20 + hulkY, '#525b61', 3);
    b.ellipse(midX, 24 + hulkY, 10, 8.8, '#646e75');
    b.rect(midX - 7, 27 + hulkY, 14, 5, '#525b61'); // 下颌突出
    b.px(midX - 4, 20 + hulkY, '#991b1b');
    b.px(midX + 4, 21 + hulkY, '#7f1d1d');
    if (pose.faceAlpha > 0.1) {
      // 眼瞳充血赤红
      b.rect(midX - 6 + ex, 21 + hulkY, 4, 3, '#7f1d1d');
      b.rect(midX + 2 + ex, 21 + hulkY, 4, 3, '#7f1d1d');
      b.px(midX - 5 + ex, 22 + hulkY, '#ef4444');
      b.px(midX + 4 + ex, 22 + hulkY, '#dc2626');
      b.px(midX - 6 + ex, 21 + hulkY, '#fca5a5');
      b.px(midX + 5 + ex, 21 + hulkY, '#fca5a5');
      // 巨大獠牙向外横生
      b.line(midX - 5 + ex, 29 + hulkY, midX - 10 + ex, 25 + hulkY, '#f8fafc', 2);
      b.line(midX + 5 + ex, 29 + hulkY, midX + 10 + ex, 25 + hulkY, '#f1f5f9', 2);
      b.px(midX - 10 + ex, 25 + hulkY, '#ef4444');
      b.px(midX + 10 + ex, 25 + hulkY, '#ef4444');
    }

    // 沉重狼牙棒与粗铁链
    const wx = Math.round(midX + cos * 6 - sin * 16);
    const ox = Math.round(midX + cos * 5 + sin * 16);
    // 右手沉重狼牙棒
    b.line(wx, 55 + hulkY + tremorX, wx + dir * 3, 21 + hulkY + tremorX, '#5c4028', 4);
    b.ellipse(wx + dir * 3, 20 + hulkY + tremorX, 6.5, 7.5, '#3f464c');
    b.px(wx + dir * 3 - 4, 18 + hulkY + tremorX, '#e2e8f0');
    b.px(wx + dir * 3 + 4, 18 + hulkY + tremorX, '#e2e8f0');
    b.px(wx + dir * 3, 12 + hulkY + tremorX, '#f8fafc');
    b.px(wx + dir * 3 - 3, 24 + hulkY + tremorX, '#cbd5e1');
    b.px(wx + dir * 3 + 3, 24 + hulkY + tremorX, '#cbd5e1');
    // 左手垂挂粗铁链
    for (let cy = 46; cy <= 62; cy += 3) {
      const linkSway = Math.round(Math.sin(opts.timeMs * 0.012 + cy * 0.4) * 1.5);
      b.rect(ox - 1 + linkSway, cy + hulkY - tremorX, 3, 2, '#94a3b8');
      b.px(ox + linkSway, cy + hulkY - tremorX, '#e2e8f0');
    }
  }

  const outlined = applyPixelOutline(b.canvas, '#0b0e14');
  octx.save();
  if (opts.addId === 'spirit') {
    octx.globalAlpha = 0.88;
  }
  octx.drawImage(outlined, 0, 0);
  octx.restore();

      return out;
    },
  });
}

/** 渲染祖尔格拉布 4 种特色交互大锅与灵界屏障 */
export function renderZgPropPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  propId: ZgPropId,
  timeMs: number,
  scale = 2.2,
  anchor?: 'center' | 'bottom-center'
) {
  const W = 80;
  const H = 64;
  const resolvedAnchor = anchor ?? (propId === 'zg_venom_pool' ? 'center' : 'bottom-center');
  const baseRowY =
    propId === 'zg_brittle_barrier' ? 57 : propId === 'zg_spirit_chains' ? 58 : 54;
  const offsetY =
    resolvedAnchor === 'bottom-center'
      ? Math.round((H - baseRowY) * scale)
      : propId === 'zg_venom_pool'
        ? Math.round((H / 2 - 43) * scale)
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
    namespace: 'zg_prop',
    modelId: propId,
    modelVersion: 'zg-prop-v1',
    variantKey: 'prop',
    yawBucket: 0,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const b = makePixBuf(W, H);
      const midX = 40;
      const t = (bTimeMs % 1300) / 1300;

  if (propId === 'zg_venom_pool') {
    // 温诺希斯毒液迷宫毒池：分层毒沼 + 荧光冒泡 + 蛇毒烟丝
    b.ellipse(midX, 43, 33, 14, '#1a2e05');
    b.ellipse(midX, 43, 28, 11.5, '#365314');
    b.ellipse(midX - 2, 42, 22, 8.5, '#65a30d');
    b.ellipse(midX + 4, 43, 14, 5.5, '#a3e635');
    const pop1 = Math.floor(t * 14);
    const pop2 = Math.floor(((t + 0.5) % 1) * 14);
    b.ellipse(midX - 11, 41 - Math.min(4, pop1), 3.2, 2.6, '#d9f99d');
    b.px(midX - 12, 40 - Math.min(4, pop1), '#ffffff');
    b.ellipse(midX + 10, 44 - Math.min(4, pop2), 2.6, 2.2, '#bef264');
    // 上升毒气像素
    b.rect(midX - 6, 32 - pop1, 2, 2, '#84cc16');
    b.rect(midX + 6, 30 - pop2, 2, 2, '#ecfccb');
  } else if (propId === 'zg_spirit_chains') {
    // 灵界紫雾锁链阵：虚空地面、扭曲空间纹理、环形锁阵与交错悬浮魂纹玄铁锁链、翻涌半透明紫雾、体积光束、细碎灵能光点与幽光轮廓
    const phase = t * Math.PI * 2;
    const voidCx = midX;
    const voidCy = 45;

    // 1. 暗部沉黑虚空地面与扭曲空间纹理
    b.ellipse(voidCx, voidCy, 36, 15, '#05030a');
    b.ellipse(voidCx, voidCy, 33, 13.5, '#0b0614');
    const warpStep = Math.floor(t * 24);
    for (let wi = 0; wi < 28; wi++) {
      const ang = (wi / 28) * Math.PI * 2 + Math.sin(phase + wi * 0.6) * 0.14;
      const distFactor = 0.35 + ((wi * 17 + warpStep) % 10) / 15;
      const wx = Math.round(voidCx + Math.cos(ang) * 29 * distFactor);
      const wy = Math.round(voidCy + Math.sin(ang) * 11 * distFactor);
      const warpCol = wi % 3 === 0 ? '#3b0764' : wi % 3 === 1 ? '#1e1b4b' : '#581c87';
      b.px(wx, wy, warpCol);
    }

    // 2. 环形锁阵阵型（外环魂纹阵基 + 内环法阵）
    const ringRot = t * Math.PI * 2;
    const outerSegs = 36;
    for (let i = 0; i < outerSegs; i++) {
      const a = ringRot + (i / outerSegs) * Math.PI * 2;
      const rx = Math.round(voidCx + Math.cos(a) * 30);
      const ry = Math.round(voidCy + Math.sin(a) * 11.5);
      b.px(rx, ry, i % 4 === 0 ? '#e9d5ff' : i % 2 === 0 ? '#a855f7' : '#6b21a8');
    }
    const innerSegs = 24;
    for (let i = 0; i < innerSegs; i++) {
      const a = -ringRot * 0.7 + (i / innerSegs) * Math.PI * 2;
      const rx = Math.round(voidCx + Math.cos(a) * 19);
      const ry = Math.round(voidCy + Math.sin(a) * 7.2);
      b.px(rx, ry, i % 3 === 0 ? '#d8b4fe' : '#7e22ce');
    }

    // 3. 翻涌流动半透明紫雾层
    const mistDriftX = Math.round(Math.sin(phase) * 3.5);
    const mistDriftY = Math.round(Math.cos(phase * 1.3) * 1.6);
    b.ellipse(voidCx - 10 + mistDriftX, 43 + mistDriftY, 15, 6.5, 'rgba(88, 28, 135, 0.42)');
    b.ellipse(voidCx + 11 - mistDriftX, 45 - mistDriftY, 14, 6.0, 'rgba(107, 33, 168, 0.38)');
    b.ellipse(voidCx + mistDriftX * 0.5, 41 + mistDriftY, 18, 5.5, 'rgba(147, 51, 234, 0.30)');
    b.ellipse(voidCx - 4 - mistDriftX * 0.6, 36 + mistDriftY, 13, 4.8, 'rgba(168, 85, 247, 0.24)');

    // 4. 体积光穿透雾层（斜向灵界光束）
    for (let ray = -1; ray <= 1; ray++) {
      const rayShift = Math.round(Math.sin(phase + ray * 1.4) * 2.5);
      const xTop = midX + ray * 11 + rayShift;
      const xBot = xTop + 7;
      for (let ry = 10; ry <= 44; ry += 2) {
        const p = (ry - 10) / 34;
        const rx = Math.round(xTop + (xBot - xTop) * p);
        const beamAlpha = (1 - p * 0.55) * 0.22;
        b.hline(rx - 1, rx + 1, ry, `rgba(216, 180, 254, ${beamAlpha.toFixed(2)})`);
      }
    }

    // 5. 交错悬浮玄铁锁链（刻魂纹符文 + 锁链微光外溢 + 幽光轮廓）
    const drawSoulChain = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      floatAmp: number,
      phaseOff: number,
      runeCol: string
    ) => {
      const fy0 = y0 + Math.round(Math.sin(phase + phaseOff) * floatAmp);
      const fy1 = y1 + Math.round(Math.cos(phase + phaseOff) * floatAmp);
      const dx = x1 - x0;
      const dy = fy1 - fy0;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;

      // 幽光轮廓与锁链微光外溢
      b.line(x0 + nx * 2.2, fy0 + ny * 2.2, x1 + nx * 2.2, fy1 + ny * 2.2, 'rgba(192, 132, 252, 0.36)', 1);
      b.line(x0 - nx * 2.2, fy0 - ny * 2.2, x1 - nx * 2.2, fy1 - ny * 2.2, 'rgba(192, 132, 252, 0.36)', 1);
      // 玄铁深沉本体与高光边
      b.line(x0, fy0, x1, fy1, '#09090b', 4);
      b.line(x0, fy0, x1, fy1, '#27272a', 2);

      // 链节与魂纹符文刻痕
      const steps = Math.max(5, Math.floor(len / 5.5));
      for (let s = 1; s < steps; s++) {
        const u = s / steps;
        const cxLink = Math.round(x0 + dx * u);
        const cyLink = Math.round(fy0 + dy * u);
        const pulse = Math.sin(phase * 2 + phaseOff + s * 0.9);
        b.rect(cxLink - 1.5, cyLink - 1.5, 3, 3, pulse > 0 ? '#52525b' : '#18181b');
        if (s % 2 === 0) {
          b.px(cxLink, cyLink, runeCol);
          b.px(Math.round(cxLink + nx), Math.round(cyLink + ny), '#f3e8ff');
        }
      }
    };

    // 斜向交错悬浮锁链对 + 环向锁链连结
    drawSoulChain(11, 15, 69, 49, 2.2, 0.0, '#d8b4fe');
    drawSoulChain(69, 15, 11, 49, 2.2, 1.8, '#e9d5ff');
    drawSoulChain(14, 46, 66, 22, 1.8, 3.1, '#c084fc');

    // 中心魂纹枢纽与微光外溢
    const hubPulse = Math.round(Math.sin(phase * 1.5) * 1.2);
    b.ellipse(midX, 33 + hubPulse, 8.5, 8.5, 'rgba(168, 85, 247, 0.32)');
    b.ellipse(midX, 33 + hubPulse, 6.2, 6.2, '#18181b');
    b.ellipse(midX, 33 + hubPulse, 4.0, 4.0, '#6b21a8');
    b.px(midX, 33 + hubPulse - 2, '#f3e8ff');
    b.px(midX, 33 + hubPulse + 2, '#f3e8ff');
    b.px(midX - 2, 33 + hubPulse, '#e9d5ff');
    b.px(midX + 2, 33 + hubPulse, '#e9d5ff');
    b.px(midX, 33 + hubPulse, '#ffffff');

    // 6. 细碎灵能光点向上/环绕飘散
    const sparkCount = 12;
    for (let i = 0; i < sparkCount; i++) {
      const spPhase = (t + i / sparkCount) % 1;
      const baseAngle = (i / sparkCount) * Math.PI * 2 + phase * 0.4;
      const radSpread = 9 + ((i * 7) % 19) + Math.sin(spPhase * Math.PI) * 4;
      const sx = Math.round(voidCx + Math.cos(baseAngle) * radSpread);
      const sy = Math.round(46 - spPhase * 32 + Math.sin(phase + i) * 1.5);
      const sparkCol = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#f3e8ff' : '#c084fc';
      b.px(sx, sy, sparkCol);
    }
  } else if (propId === 'zg_brittle_barrier') {
    // 金度脆弱屏障：暗紫灵界水晶 + 晃动黑色锁链环
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      b.px(midX + Math.cos(a) * 28, 48 + Math.sin(a) * 11, i % 2 === 0 ? '#c084fc' : '#6b21a8');
    }
    b.ellipse(midX, 50, 18, 7, 'rgba(107,33,168,0.45)');
    // 尖晶主体
    for (let y = 0; y < 38; y++) {
      const hw = y < 14 ? Math.round(2 + (y / 14) * 12) : Math.round(14 - ((y - 14) / 24) * 6);
      b.hline(midX - hw, midX + hw, 12 + y, '#581c87');
      b.hline(midX - Math.max(1, hw - 3), midX, 12 + y, '#a855f7');
      if (y > 6 && y < 22) b.px(midX - 3, 12 + y, '#f3e8ff');
    }
    // 黑色锁链环晃动感（上下轻微起伏 + 链节左右摆动与暗黑金属层次）
    const chainPhase = t * Math.PI * 2;
    const upperSwayY = Math.round(Math.sin(chainPhase) * 1.4);
    const upperShiftX = Math.round(Math.cos(chainPhase) * 1.2);
    const lowerSwayY = Math.round(Math.sin(chainPhase + 1.15) * 1.5);
    const lowerShiftX = Math.round(Math.cos(chainPhase + 1.15) * 1.4);

    const drawBlackChainBand = (baseY: number, shiftX: number, halfSpan: number, phaseOffset: number) => {
      const cy = baseY;
      b.hline(midX - halfSpan + shiftX, midX + halfSpan + shiftX, cy, '#09090b');
      b.hline(midX - halfSpan + shiftX, midX + halfSpan + shiftX, cy + 1, '#18181b');
      const linkCount = 7;
      for (let li = 0; li < linkCount; li++) {
        const frac = li / (linkCount - 1);
        const lx = Math.round(midX - halfSpan + frac * halfSpan * 2 + shiftX);
        const ly = Math.round(cy + Math.sin(chainPhase * 1.5 + phaseOffset + li * 0.9) * 1.1);
        b.rect(lx - 1.5, ly - 1, 3, 3, li % 2 === 0 ? '#18181b' : '#27272a');
        b.px(lx, ly, li % 2 === 0 ? '#52525b' : '#3f3f46');
      }
    };

    drawBlackChainBand(30 + upperSwayY, upperShiftX, 13, 0);
    drawBlackChainBand(38 + lowerSwayY, lowerShiftX, 11, 1.4);
  } else {
    // 赞吉尔三色大锅（冰釜 / 火釜 / 毒釜）
    const isFrost = propId === 'zg_cauldron_frost';
    const isFire = propId === 'zg_cauldron_fire';
    const liqMain = isFrost ? '#38bdf8' : isFire ? '#f97316' : '#a3e635';
    const liqDark = isFrost ? '#0284c7' : isFire ? '#dc2626' : '#65a30d';
    const liqHi = isFrost ? '#e0f2fe' : isFire ? '#fef08a' : '#f7fee7';
    const rippleRing2Col = isFrost ? '#bae6fd' : isFire ? '#fed7aa' : '#d9f99d';

    // 地面交互光环
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      b.px(midX + Math.cos(a) * 27, 48 + Math.sin(a) * 11, liqMain);
    }
    // 锅脚与厚重黑铁锅身
    b.rect(midX - 13, 47, 5, 7, '#18181b');
    b.rect(midX + 8, 47, 5, 7, '#18181b');
    b.ellipse(midX, 41, 18, 12, '#27272a');
    b.ellipse(midX - 4, 40, 10, 7, '#3f3f46');
    // 锅沿与沸腾药液面（动态扩散水波纹 + 起伏亮线 + 冒泡粒子）
    b.ellipse(midX, 32, 19, 7.5, '#52525b');
    b.ellipse(midX, 32, 16, 5.8, liqDark);
    const wavePhase = (t * Math.PI * 2 + (isFrost ? 0 : isFire ? 2.1 : 4.2)) % (Math.PI * 2);
    const rippleR1 = 3.2 + ((t * 11.5) % 11.5);
    const rippleR2 = 3.2 + (((t + 0.5) * 11.5) % 11.5);
    const bobY = Math.round(Math.sin(wavePhase) * 0.8);
    b.ellipse(midX - 1, 31.5 + bobY, 12.5 + Math.sin(wavePhase) * 1.1, 4.3 + Math.cos(wavePhase) * 0.5, liqMain);
    // 扩散椭圆水波纹圈（锅内药液涟漪）
    const drawLiquidRipple = (rx: number, ry: number, col: string) => {
      const steps = 20;
      for (let i = 0; i < steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        const px = Math.round(midX + Math.cos(ang) * rx);
        const py = Math.round(31.5 + bobY + Math.sin(ang) * ry);
        if (Math.abs(px - midX) <= 14 && Math.abs(py - 31.5) <= 4.5) {
          b.px(px, py, col);
        }
      }
    };
    drawLiquidRipple(rippleR1, rippleR1 * 0.36, liqHi);
    drawLiquidRipple(rippleR2, rippleR2 * 0.36, rippleRing2Col);
    b.hline(midX - 8 + Math.round(Math.sin(wavePhase) * 2), midX + 5 + Math.round(Math.cos(wavePhase) * 2), 30 + bobY, liqHi);
    // 冒泡粒子
    const rise = Math.floor(t * 16);
    b.ellipse(midX - 6, 26 - rise, 2.5, 2.5, liqMain);
    b.px(midX - 7, 25 - rise, liqHi);
    b.ellipse(midX + 5, 24 - ((rise + 8) % 16), 2, 2, liqHi);
  }

      return applyPixelOutline(b.canvas, '#0b0e14');
    },
  });
}
