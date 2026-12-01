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

export type DmBossId = 'glubtok' | 'helix' | 'foe_reaper' | 'ripsnarl' | 'cookie' | 'vanessa';
export type DmAddId =
  | 'oaf'
  | 'molten_slag'
  | 'vapor'
  | 'nightmare_worgen'
  | 'DEFIAS_MINER'
  | 'GOBLIN_TECH';
export type DmPropId = 'dm_firewall' | 'dm_sticky_bomb' | 'dm_good_food' | 'dm_bad_food';

export interface DmBossMeta {
  id: DmBossId;
  name: string;
  title: string;
  accent: string;
  signature: string;
}

export const DM_BOSSES_META: DmBossMeta[] = [
  {
    id: 'glubtok',
    name: '戈洛克托克',
    title: '一号 · 双头冰火食人魔',
    accent: '#fb923c',
    signature: '双头食人魔（左焰冠/右冰冠）· 奥术战纹巨躯 · 冰火双拳与胸前双生能量核',
  },
  {
    id: 'helix',
    name: '赫利克斯·碎轮',
    title: '二号 · 地精爆破专家',
    accent: '#facc15',
    signature: '大尖耳绿皮地精 · 迪菲亚红巾与黄铜护目镜 · 炸药木桶背囊 · 粘性炸弹与扳手',
  },
  {
    id: 'foe_reaper',
    name: '死神 5000',
    title: '三号 · 蒸汽收割机甲',
    accent: '#f97316',
    signature: '铆钉黄铜麦田机甲 · 破旧尖顶巫师帽 · 胸口炽热熔炉 · 旋转圆锯与液压巨爪',
  },
  {
    id: 'ripsnarl',
    name: '撕心船长利普斯纳尔',
    title: '四号 · 狼人海盗船长',
    accent: '#ef4444',
    signature: '狼人长吻尖耳 · 骷髅羽饰海盗三角帽 · 猩红金扣燕尾礼服 · 双持金护手弯刀',
  },
  {
    id: 'cookie',
    name: '曲奇',
    title: '五号 · 鱼人厨师长',
    accent: '#4ade80',
    signature: '青碧鳞片与橙红颊鳍背鳍 · 高耸褶皱白厨师帽与围裙 · 宽刃剁肉刀与沸腾汤锅',
  },
  {
    id: 'vanessa',
    name: '梵妮莎·范克里夫',
    title: '尾王 · 迪菲亚刺客首领',
    accent: '#dc2626',
    signature: '金棕波浪长发与血红迪菲亚面罩 · 黑金修身刺客皮甲与毒瓶腰带 · 弯月淬毒双匕',
  },
];

export interface DmAddMeta {
  id: DmAddId;
  name: string;
  role: string;
  accent: string;
  personality: string;
  story: string;
  signature: string;
}

export const DM_ADDS_META: DmAddMeta[] = [
  {
    id: 'oaf',
    name: '笨拙木虱',
    role: '赫利克斯召唤',
    accent: '#d97706',
    personality: '憨直鲁莽、力大无穷，听从爆破专家指令时横冲直撞。',
    story: '被赫利克斯用铁链和炸药驯服的独眼食人魔苦力，扛着沉重的钉刺木棒在矿道里当肉盾，脑子里只有砸扁眼前一切的念头。',
    signature: '魁梧独眼食人魔苦力 · 铁链颈环与护腕 · 钉刺重木棒',
  },
  {
    id: 'molten_slag',
    name: '熔渣',
    role: '死神 5000 召唤',
    accent: '#f97316',
    personality: '暴烈滚烫、躁动不安，所经之处留下灼热岩壳与火星。',
    story: '从死神 5000 胸口高炉倾泻而出的滚烫矿渣凝聚成精，黑曜石岩壳下翻涌着刺目熔岩，稍受触碰便会爆发出炽热火浪。',
    signature: '黑曜石龟裂岩壳 · 翻涌橙红熔岩核与飞溅火星',
  },
  {
    id: 'vapor',
    name: '蒸汽',
    role: '撕心船长召唤',
    accent: '#38bdf8',
    personality: '飘忽急躁、气势汹汹，像高压锅炉泄压般扑面而来。',
    story: '铁甲舰破损管线与海雾交融诞生的沸腾水汽元素，黄铜护腕束缚着狂暴气流，在船舱迷雾中卷起令人窒息的滚烫白气。',
    signature: '高压沸腾水汽元素 · 旋涡云团、铜护腕与电蓝怒眼',
  },
  {
    id: 'nightmare_worgen',
    name: '狂怒狼人',
    role: '梵妮莎召唤',
    accent: '#c084fc',
    personality: '阴狠残忍、嗜血成狂，潜伏在暗影中伺机撕碎猎物。',
    story: '被梵妮莎以梦魇毒素与暗影秘药强化的狂暴狼人，双目泛着猩红杀意，利爪上沾染着致命毒液，是刺客首领最危险的暗夜打手。',
    signature: '梦魇暗紫狼人 · 猩红双目、白獠牙与滴血利爪',
  },
  {
    id: 'DEFIAS_MINER',
    name: '迪菲亚矿工',
    role: '迷宫小怪',
    accent: '#ef4444',
    personality: '亡命狠辣、抱团嚣张，蒙着红巾在矿道里肆意掠夺。',
    story: '曾是被暴风城贵族克扣血汗的石匠与劳工，戴上迪菲亚血红面巾后彻底走上反叛之路，挥舞精铁矿镐守卫着偷来的矿脉与物资。',
    signature: '迪菲亚血红面巾 · 矿工头巾、背带工装与精铁矿镐',
  },
  {
    id: 'GOBLIN_TECH',
    name: '地精技师',
    role: '迷宫小怪',
    accent: '#facc15',
    personality: '精明狡黠、热衷搞发明，手里永远攥着扳手和危险玩意。',
    story: '为迪菲亚兄弟会改装机械与炸药的地精工匠，头戴蓝光焊工护目镜，嘴里念叨着图纸与成本，一不留神就会用重扳手敲出火花。',
    signature: '绿皮大尖耳 · 蓝光焊工护目镜、工具包与重型黄铜扳手',
  },
];

export interface DmPropMeta {
  id: DmPropId;
  name: string;
  category: string;
  signature: string;
}

export const DM_PROPS_META: DmPropMeta[] = [
  {
    id: 'dm_firewall',
    name: '旋转火墙节点',
    category: '戈洛克托克机制',
    signature: '焦黑熔岩基座 · 冲天分层像素火柱与飞溅火星',
  },
  {
    id: 'dm_sticky_bomb',
    name: '粘性炸弹雷区',
    category: '赫利克斯机制',
    signature: '脉冲红光警戒环 · 铆钉黑铁炸弹与滋滋火花引信',
  },
  {
    id: 'dm_good_food',
    name: '好食物 🍖',
    category: '曲奇交互地标',
    signature: '木盘大块烤肉大餐 · 翡翠治疗微光与上升增益星点',
  },
  {
    id: 'dm_bad_food',
    name: '坏食物 ☠️',
    category: '曲奇交互地标',
    signature: '发霉紫绿腐鱼铁锅 · 翻涌剧毒气泡与紫绿毒气圈',
  },
];

export interface DmBossDrawOpts {
  bossId: DmBossId;
  rad: number;
  action: PixelAction;
  timeMs: number;
  layers?: Partial<PixelLayerFlags>;
  scale?: number;
}

/** 渲染死亡矿井 6 位首领（88×104 高精度多阶像素纸娃娃 · 对齐影牙城堡精细度） */
export function renderDmBossPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: DmBossDrawOpts
) {
  const meta = DM_BOSSES_META.find((m) => m.id === opts.bossId)!;
  const layers: PixelLayerFlags = { ...DEFAULT_PIXEL_LAYERS, ...opts.layers };
  const { pose, cos, sin, isBack, cloakFront } = getContinuousPose(opts.rad);

  const moving = opts.action === 'move';
  const casting = opts.action === 'cast';
  const hitting = opts.action === 'hit';
  const stepPhase = moving ? Math.sin(opts.timeMs * 0.012) : 0;
  const bob = moving
    ? -Math.abs(Math.round(stepPhase * 2))
    : Math.round(Math.sin(opts.timeMs * 0.004) * 1);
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
    sb.ellipse(
      midX,
      95,
      opts.bossId === 'foe_reaper' || opts.bossId === 'glubtok' ? 26 : 22,
      6.8,
      'rgba(0,0,0,0.38)'
    );
    octx.drawImage(sb.canvas, 0, 0);
  }

  const b = makePixBuf(W, H);
  const ex = pose.eyeBiasX * 1.15;

  // 真 3D 圆柱投影：右手主手 / 左手副手 / 胸前双手施法
  const mainX = Math.round(midX + cos * 9 - sin * 23);
  const mainFront = sin * 9 + cos * 23 >= -3;
  const offX = Math.round(midX + cos * 8 + sin * 23);
  const offFront = sin * 8 - cos * 23 >= -3;
  const frontCastX = Math.round(midX + cos * 13);
  const frontCastFront = sin >= -0.25;

  const drawCloakOrBackpack = () => {
    if (!layers.cloak) return;

    if (opts.bossId === 'foe_reaper') {
      // 死神 5000：背部蒸汽锅炉箱 + 双排黄铜铁烟囱 + 滚滚蒸汽与过载火星
      const sx = Math.round(midX - cos * 11);
      b.rect(sx - 13, 39 + bob, 26, 20, '#44403c');
      b.rect(sx - 12, 40 + bob, 5, 18, '#78716c');
      b.hline(sx - 13, sx + 12, 41 + bob, '#b45309');
      b.hline(sx - 13, sx + 12, 57 + bob, '#78350f');
      // 左右双排烟囱
      for (const ox of [-10, 4]) {
        b.rect(sx + ox, 20 + bob, 6, 22, '#292524');
        b.rect(sx + ox + 1, 21 + bob, 2, 20, '#78716c');
        b.rect(sx + ox - 1, 19 + bob, 8, 3, '#ca8a04');
        b.hline(sx + ox - 1, sx + ox + 6, 19 + bob, '#fef08a');
        b.hline(sx + ox, sx + ox + 5, 29 + bob, '#b45309');
      }
      // 锅炉蒸汽与过载火星
      const puff = Math.floor((opts.timeMs / 95) % 12);
      b.ellipse(sx - 7, 16 - puff + bob, 3.5, 2.8, casting ? '#fb923c' : '#94a3b8');
      b.px(sx - 8, 15 - puff + bob, casting ? '#fef08a' : '#f1f5f9');
      b.ellipse(sx + 7, 14 - ((puff + 6) % 12) + bob, 3.2, 2.5, casting ? '#fde047' : '#cbd5e1');
      return;
    }

    if (opts.bossId === 'helix') {
      // 赫利克斯：背部大号木桶炸药包（铁箍 + 红色TNT管 + 滋滋引信）
      const bx = Math.round(midX - cos * 11);
      const by = 52 + bob;
      b.rect(bx - 10, by, 20, 22, '#78350f');
      b.rect(bx - 9, by + 1, 4, 20, '#b45309');
      b.rect(bx + 6, by + 1, 4, 20, '#451a03');
      // 两条铸铁桶箍与铆钉
      b.rect(bx - 11, by + 4, 22, 3, '#334155');
      b.rect(bx - 11, by + 15, 22, 3, '#334155');
      b.px(bx - 8, by + 5, '#e2e8f0');
      b.px(bx + 7, by + 5, '#e2e8f0');
      // 伸出的红白炸药棒与引信火花
      b.rect(bx - 7, by - 6, 4, 7, '#dc2626');
      b.rect(bx + 3, by - 5, 4, 6, '#dc2626');
      b.line(bx - 5, by - 6, bx - 9, by - 12, '#d97706', 2);
      const sp = Math.floor(opts.timeMs / 85) % 2;
      b.ellipse(bx - 9, by - 13, 2.5 + sp, 2.5 + sp, '#facc15');
      b.px(bx - 9, by - 13, '#ffffff');
      return;
    }

    if (opts.bossId === 'cookie') {
      // 曲奇：鱼人背部成排锯齿橙黄背鳍棘刺
      const fx = Math.round(midX - cos * 10);
      for (let i = 0; i < 6; i++) {
        const fy = 36 + i * 7 + bob;
        const finW = i === 2 || i === 3 ? 6 : 4.5;
        b.ellipse(fx, fy, finW, 3.8, '#d97706');
        b.ellipse(fx - 1, fy - 1, finW * 0.6, 2.2, '#facc15');
        b.px(fx - 2, fy - 1, '#fef08a');
      }
      return;
    }

    if (opts.bossId === 'glubtok') {
      // 戈洛克托克：背部破旧兽皮披挂 + 冰火符文挂饰
      const flutter = stepPhase * 1.5;
      const topHalf = 11 * pose.shoulderScale * (1 - pose.sideFactor * 0.22);
      const botHalf = 16 * pose.shoulderScale * (1 - pose.sideFactor * 0.14);
      for (let y = 46; y <= 84; y++) {
        const t = (y - 46) / 38;
        const half = Math.max(5, Math.round(topHalf + (botHalf - topHalf) * t));
        const rx = Math.round(midX - cos * 6 * t + flutter * t);
        b.hline(rx - half, rx + half, y + bob, '#581c1c');
        b.rect(rx - half + 1, y + bob, 2, 1, '#3b0f0f');
        b.rect(rx + half - 2, y + bob, 2, 1, '#3b0f0f');
        if (y % 5 === 0) b.hline(rx - half + 2, rx + half - 2, y + bob, '#7f1d1d');
      }
      return;
    }

    // 撕心船长 & 梵妮莎：华丽长披风（多层褶皱 + 双层金边 + 背徽）
    const isVanessa = opts.bossId === 'vanessa';
    const cMain = isVanessa ? '#881337' : '#6b1220';
    const cDark = isVanessa ? '#4c0519' : '#380811';
    const cHi = isVanessa ? '#be123c' : '#9f1239';
    const cTrim = isVanessa ? '#f59e0b' : '#eab308';

    const flutter = stepPhase * 2.2;
    const sideNarrow = 1 - pose.sideFactor * 0.22;
    const topHalf = (isVanessa ? 9.5 : 11.2) * pose.shoulderScale * sideNarrow;
    const botHalf = (isVanessa ? 16.5 : 18.2) * pose.shoulderScale * (1 - pose.sideFactor * 0.14);
    for (let y = 43; y <= 89; y++) {
      const t = (y - 43) / 46;
      const half = Math.max(5, Math.round(topHalf + (botHalf - topHalf) * t));
      const rx = Math.round(midX - cos * 6.5 * t + flutter * t);
      b.hline(rx - half, rx + half, y + bob, cMain);
      b.rect(rx - half + 1, y + bob, 2, 1, cDark);
      b.rect(rx + half - 2, y + bob, 2, 1, cDark);
      if (y < 85) {
        b.rect(rx - 2, y + bob, 3, 1, cHi);
        if (half > 10) b.px(rx + 4, y + bob, cDark);
      }
    }
    const botX = Math.round(midX - cos * 6.5 + flutter);
    const th = Math.max(5, Math.round(botHalf) - 1);
    b.hline(botX - th, botX + th, 87 + bob, cTrim);
    b.hline(botX - th, botX + th, 88 + bob, '#fef08a');
    b.hline(botX - Math.max(4, th - 1), botX + Math.max(4, th - 1), 89 + bob, cDark);
    if (isBack) {
      const emX = Math.round(midX - cos * 3 + flutter * 0.5);
      if (isVanessa) {
        // 迪菲亚兄弟会金色齿轮短剑徽记
        b.ellipse(emX, 60 + bob, 4.5, 4.5, '#f59e0b');
        b.ellipse(emX, 60 + bob, 2.2, 2.2, '#4c0519');
        b.line(emX, 53 + bob, emX, 67 + bob, '#fef08a', 1);
      } else {
        // 海盗船长金锚徽记
        b.rect(emX - 1, 55 + bob, 3, 11, '#eab308');
        b.hline(emX - 4, emX + 4, 58 + bob, '#fef08a');
        b.hline(emX - 4, emX + 4, 65 + bob, '#eab308');
      }
    }
  };

  const drawBodyAndHead = () => {
    const stride = Math.round(stepPhase * 4.2);
    const legSpread = Math.round(7.5 * (1 - pose.sideFactor * 0.6));
    const lx = midX - legSpread - 3 + Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const rx = midX + legSpread - 3 - Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const lyLift = stride > 0 ? -1 : 0;
    const ryLift = stride < 0 ? -1 : 0;

    if (opts.bossId === 'glubtok') {
      // ==================== 1. 戈洛克托克（双头冰火食人魔法师） ====================
      if (layers.body) {
        // 粗壮食人魔双腿 + 绑带皮靴
        for (const [bx, lift] of [
          [lx, lyLift],
          [rx, ryLift],
        ] as const) {
          b.rect(bx - 1, 78 + lift, 10, 14, '#451a03');
          b.rect(bx, 79 + lift, 3, 12, '#78350f');
          b.rect(bx + 6, 79 + lift, 3, 12, '#291002');
          b.hline(bx - 2, bx + 9, 78 + lift, '#d97706');
          b.hline(bx - 1, bx + 8, 84 + lift, '#92400e');
          b.rect(bx - 1, 89 + lift, 10, 3, '#1c1917');
        }
        // 宽厚食人魔胸腹（四阶暖棕皮肤明暗 + 肌肉与大肚腩层次）
        const bw = Math.round(34 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.ellipse(midX, 58 + bob, bw * 0.54, 19, '#7c4d32');
        b.ellipse(midX - 2, 55 + bob, bw * 0.44, 15, '#9a6544');
        b.ellipse(midX - 4, 51 + bob, bw * 0.28, 9, '#be855e');
        // 胸腹冰火奥术刺青战纹
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          b.line(fx - 9, 48 + bob, fx - 4, 56 + bob, '#f97316', 2);
          b.px(fx - 6, 51 + bob, '#fef08a');
          b.line(fx + 9, 48 + bob, fx + 4, 56 + bob, '#38bdf8', 2);
          b.px(fx + 6, 51 + bob, '#e0f2fe');
          // 胸肌分割与肚脐阴影
          b.hline(fx - 8, fx - 2, 53 + bob, '#6b3e26');
          b.hline(fx + 2, fx + 8, 53 + bob, '#6b3e26');
          b.rect(fx - 1, 61 + bob, 2, 2, '#5c341f');
        }
        // 迪菲亚破损血红战裙 + 粗犷铁链骷髅腰带
        b.rect(bLeft + 1, 66 + bob, bw - 2, 15, '#7f1d1d');
        b.rect(bLeft + 2, 66 + bob, 4, 14, '#b91c1c');
        b.rect(bLeft + bw - 6, 66 + bob, 4, 14, '#450a0a');
        b.rect(bLeft, 64 + bob, bw, 5, '#292524');
        b.hline(bLeft, bLeft + bw - 1, 64 + bob, '#eab308');
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          b.ellipse(fx, 66 + bob, 4.5, 3.8, '#e2e8f0');
          b.px(fx - 1, 66 + bob, '#09090b');
          b.px(fx + 1, 66 + bob, '#09090b');
        }
        // 粗壮双臂（左火护腕 / 右冰护腕，施法向胸前收拢）
        const armIn = casting ? 6 : 0;
        const lArmY = 47 + bob + (casting ? -4 : Math.round(stepPhase * 2));
        const rArmY = 47 + bob + (casting ? -4 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 8 + armIn, lArmY, 8, 15, '#9a6544');
        b.rect(bLeft - 8 + armIn, lArmY + 9, 8, 5, '#991b1b');
        b.hline(bLeft - 8 + armIn, bLeft - 1 + armIn, lArmY + 9, '#fb923c');
        b.rect(bLeft + bw - armIn, rArmY, 8, 15, '#7c4d32');
        b.rect(bLeft + bw - armIn, rArmY + 9, 8, 5, '#0369a1');
        b.hline(bLeft + bw - armIn, bLeft + bw + 7 - armIn, rArmY + 9, '#7dd3fc');
        // 非对称巨大肩甲（左熔岩焦铁尖刺 / 右寒冰晶刺）
        const ls = 1 - cos * 0.16;
        const rs = 1 + cos * 0.16;
        b.ellipse(bLeft - 4, 45 + bob, 9.5 * ls, 6.8, '#450a0a');
        b.ellipse(bLeft - 4, 44 + bob, 7.5 * ls, 5, '#b91c1c');
        b.ellipse(bLeft - 5, 42 + bob, 4.5 * ls, 2.5, '#fb923c');
        b.line(bLeft - 6, 40 + bob, bLeft - 12, 32 + bob, '#f97316', 2);
        b.px(bLeft - 12, 31 + bob, '#fef08a');

        b.ellipse(bLeft + bw + 4, 45 + bob, 9.5 * rs, 6.8, '#0c4a6e');
        b.ellipse(bLeft + bw + 4, 44 + bob, 7.5 * rs, 5, '#0284c7');
        b.ellipse(bLeft + bw + 5, 42 + bob, 4.5 * rs, 2.5, '#7dd3fc');
        b.line(bLeft + bw + 6, 40 + bob, bLeft + bw + 12, 32 + bob, '#38bdf8', 2);
        b.px(bLeft + bw + 12, 31 + bob, '#f0f9ff');
      }
      if (layers.head) {
        // 双头食人魔：左火头（怒吼焰冠） + 右冰头（冷峻冰冠）
        const headSep = Math.max(7, Math.round(10.5 * (1 - pose.sideFactor * 0.42)));
        const lhx = midX - headSep;
        const rhx = midX + headSep;
        const flick = Math.floor(opts.timeMs / 100) % 2;

        // 左火头
        b.ellipse(lhx, 30 + bob, 9.2, 8.8, '#9a6544');
        b.ellipse(lhx - 2, 27 + bob, 5.5, 4.8, '#be855e');
        b.hline(lhx - 6, lhx + 6, 37 + bob, '#6b3e26');
        // 烈焰铁冠 + 跳动火苗
        b.ellipse(lhx, 22 + bob, 8.5, 3.8, '#991b1b');
        b.hline(lhx - 7, lhx + 7, 22 + bob, '#f97316');
        b.line(lhx - 4, 20 + bob, lhx - 6, 13 - flick + bob, '#ef4444', 2);
        b.line(lhx, 19 + bob, lhx, 11 + flick + bob, '#facc15', 2);
        b.line(lhx + 4, 20 + bob, lhx + 6, 14 - flick + bob, '#f97316', 2);
        b.px(lhx, 11 + flick + bob, '#ffffff');

        // 右冰头
        b.ellipse(rhx, 30 + bob, 9.2, 8.8, '#8c5a3c');
        b.ellipse(rhx - 2, 27 + bob, 5.5, 4.8, '#b07b57');
        b.hline(rhx - 6, rhx + 6, 37 + bob, '#5c341f');
        // 寒冰尖晶王冠
        b.ellipse(rhx, 22 + bob, 8.5, 3.8, '#0369a1');
        b.hline(rhx - 7, rhx + 7, 22 + bob, '#7dd3fc');
        b.line(rhx - 4, 20 + bob, rhx - 6, 13 + bob, '#38bdf8', 2);
        b.line(rhx, 19 + bob, rhx, 11 + bob, '#bae6fd', 2);
        b.line(rhx + 4, 20 + bob, rhx + 6, 13 + bob, '#0284c7', 2);
        b.px(rhx, 11 + bob, '#ffffff');

        if (pose.faceAlpha > 0.1) {
          const exS = Math.round(ex * 0.55);
          // 左火头五官（怒眉+炽眼+双獠牙）
          b.hline(lhx - 5 + exS, lhx - 1 + exS, 26 + bob, '#450a0a');
          b.hline(lhx + 1 + exS, lhx + 5 + exS, 26 + bob, '#450a0a');
          b.rect(lhx - 5 + exS, 28 + bob, 4, 2, '#09090b');
          b.rect(lhx + 1 + exS, 28 + bob, 4, 2, '#09090b');
          b.rect(lhx - 4 + exS, 28 + bob, 2, 2, '#fef08a');
          b.rect(lhx + 2 + exS, 28 + bob, 2, 2, '#fef08a');
          b.hline(lhx - 4 + exS, lhx + 4 + exS, 34 + bob, '#450a0a');
          b.rect(lhx - 4 + exS, 32 + bob, 2, 3, '#f8fafc');
          b.rect(lhx + 2 + exS, 32 + bob, 2, 3, '#f8fafc');

          // 右冰头五官（寒眉+冰眼+獠牙）
          b.hline(rhx - 5 + exS, rhx - 1 + exS, 26 + bob, '#0c4a6e');
          b.hline(rhx + 1 + exS, rhx + 5 + exS, 26 + bob, '#0c4a6e');
          b.rect(rhx - 5 + exS, 28 + bob, 4, 2, '#09090b');
          b.rect(rhx + 1 + exS, 28 + bob, 4, 2, '#09090b');
          b.rect(rhx - 4 + exS, 28 + bob, 2, 2, '#7dd3fc');
          b.rect(rhx + 2 + exS, 28 + bob, 2, 2, '#7dd3fc');
          b.hline(rhx - 4 + exS, rhx + 4 + exS, 34 + bob, '#1e293b');
          b.rect(rhx - 3 + exS, 32 + bob, 2, 3, '#f8fafc');
          b.rect(rhx + 2 + exS, 32 + bob, 2, 3, '#f8fafc');
        }
      }
    } else if (opts.bossId === 'helix') {
      // ==================== 2. 赫利克斯·碎轮（地精爆破专家） ====================
      const gOff = 9; // 地精矮壮精悍比例
      if (layers.body) {
        // 工程钢头皮靴
        for (const [bx, lift] of [
          [lx, lyLift],
          [rx, ryLift],
        ] as const) {
          b.rect(bx, 80 + lift, 7, 12, '#451a03');
          b.rect(bx + 1, 81 + lift, 2, 10, '#78350f');
          b.hline(bx - 1, bx + 7, 80 + lift, '#ca8a04');
          b.rect(bx, 89 + lift, 7, 3, '#64748b'); // 钢包鞋头
          b.px(bx + 1, 89 + lift, '#e2e8f0');
        }
        // 工装裤 + 棕色皮夹克（四阶皮革层次）
        const bw = Math.round(24 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft + 2, 68 + gOff + bob, bw - 4, 10, '#334155');
        b.rect(bLeft, 45 + gOff + bob, bw, 24, '#78350f');
        b.rect(bLeft, 45 + gOff + bob, 4, 24, '#b45309');
        b.rect(bLeft + bw - 5, 45 + gOff + bob, 5, 24, '#451a03');
        // 迪菲亚红领巾
        b.rect(bLeft + 2, 43 + gOff + bob, bw - 4, 4, '#dc2626');
        b.hline(bLeft + 3, bLeft + bw - 4, 43 + gOff + bob, '#f87171');
        // 胸前斜挂炸弹弹药带（3颗黑铁圆弹 + 红火药管）
        if (!isBack) {
          const fx = Math.round(midX + cos * 4);
          b.line(bLeft + 2, 47 + gOff + bob, bLeft + bw - 3, 64 + gOff + bob, '#292524', 3);
          for (const [ox, oy] of [
            [-6, 51],
            [0, 56],
            [6, 61],
          ] as const) {
            b.ellipse(fx + ox, oy + gOff + bob, 3.2, 3.2, '#18181b');
            b.px(fx + ox - 1, oy - 1 + gOff + bob, '#64748b');
            b.px(fx + ox + 1, oy - 3 + gOff + bob, '#facc15');
          }
          // 宽黄铜扣工具腰带
          b.rect(bLeft - 1, 64 + gOff + bob, bw + 2, 5, '#292524');
          b.hline(bLeft, bLeft + bw - 1, 64 + gOff + bob, '#eab308');
          b.rect(fx - 3, 64 + gOff + bob, 6, 5, '#facc15');
          b.rect(fx - 1, 65 + gOff + bob, 2, 3, '#78350f');
        }
        // 双臂与厚重工程皮手套
        const armIn = casting ? 5 : 0;
        const lArmY = 48 + gOff + bob + (casting ? -8 : Math.round(stepPhase * 2));
        const rArmY = 48 + gOff + bob + (casting ? -8 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 6 + armIn, lArmY, 6, 13, '#92400e');
        b.rect(bLeft - 6 + armIn, lArmY + 8, 6, 5, '#292524');
        b.hline(bLeft - 6 + armIn, bLeft - 1 + armIn, lArmY + 8, '#eab308');
        b.rect(bLeft + bw - armIn, rArmY, 6, 13, '#5c2d0c');
        b.rect(bLeft + bw - armIn, rArmY + 8, 6, 5, '#1c1917');
        b.hline(bLeft + bw - armIn, bLeft + bw + 5 - armIn, rArmY + 8, '#eab308');
        // 黄铜铆钉工程肩甲
        const ls = 1 - cos * 0.16;
        const rs = 1 + cos * 0.16;
        for (const [sx, sc] of [
          [bLeft - 3, ls],
          [bLeft + bw + 3, rs],
        ] as const) {
          b.ellipse(sx, 47 + gOff + bob, 7.2 * sc, 5, '#78350f');
          b.ellipse(sx, 46 + gOff + bob, 5.5 * sc, 3.6, '#b45309');
          b.ellipse(sx, 45 + gOff + bob, 2.8 * sc, 1.8, '#facc15');
        }
      }
      if (layers.head) {
        const hy = gOff + bob;
        // 地精标志性横伸大尖耳（左耳带金耳环）
        b.line(midX - 10, 31 + hy, midX - 22, 25 + hy, '#4d7c0f', 4);
        b.line(midX - 10, 30 + hy, midX - 21, 25 + hy, '#84cc16', 2);
        b.rect(midX - 18, 29 + hy, 3, 3, '#facc15'); // 金耳环
        b.line(midX + 10, 31 + hy, midX + 22, 25 + hy, '#3f6212', 4);
        b.line(midX + 10, 30 + hy, midX + 21, 25 + hy, '#65a30d', 2);
        // 绿皮立体地精头颅
        b.ellipse(midX, 31 + hy, 11.5, 10, '#4d7c0f');
        b.ellipse(midX - 1, 29 + hy, 9.5, 8.2, '#65a30d');
        b.ellipse(midX - 3, 27 + hy, 5.5, 4.5, '#84cc16');
        b.hline(midX - 6, midX + 6, 39 + hy, '#365314');
        // 迪菲亚血红头巾 + 脑后红飘带
        b.ellipse(midX, 22 + hy, 12.5, 5, '#991b1b');
        b.ellipse(midX - 2, 20 + hy, 9, 3.2, '#dc2626');
        b.hline(midX - 10, midX + 10, 23 + hy, '#f87171');
        if (isBack || pose.sideFactor > 0.35) {
          const tx = Math.round(midX - cos * 11);
          b.line(tx, 23 + hy, tx - Math.round(cos * 5), 34 + hy, '#b91c1c', 3);
          b.line(tx + 2, 24 + hy, tx - Math.round(cos * 3) + 3, 32 + hy, '#ef4444', 2);
        }
        if (pose.faceAlpha > 0.1) {
          // 超大黄铜双镜片工程护目镜（带金属框、铆钉、深蓝反光镜片）
          b.hline(midX - 11, midX + 11, 27 + hy, '#292524');
          b.rect(midX - 10 + ex, 24 + hy, 8, 7, '#a16207');
          b.rect(midX + 2 + ex, 24 + hy, 8, 7, '#a16207');
          b.hline(midX - 9 + ex, midX - 3 + ex, 24 + hy, '#fde047');
          b.hline(midX + 3 + ex, midX + 9 + ex, 24 + hy, '#fde047');
          b.rect(midX - 9 + ex, 25 + hy, 6, 5, '#0284c7');
          b.rect(midX + 3 + ex, 25 + hy, 6, 5, '#0284c7');
          b.rect(midX - 8 + ex, 26 + hy, 4, 3, '#38bdf8');
          b.rect(midX + 4 + ex, 26 + hy, 4, 3, '#38bdf8');
          b.px(midX - 8 + ex, 25 + hy, '#ffffff');
          b.px(midX + 4 + ex, 25 + hy, '#ffffff');
          // 地精鹰钩鼻 + 狡黠露齿奸笑
          b.rect(midX - 1 + ex, 30 + hy, 3, 4, '#84cc16');
          b.px(midX + ex, 34 + hy, '#3f6212');
          b.rect(midX - 5 + ex, 35 + hy, 10, 3, '#14532d');
          b.hline(midX - 4 + ex, midX + 4 + ex, 36 + hy, '#fef9c3');
          b.px(midX - 2 + ex, 36 + hy, '#14532d');
          b.px(midX + 2 + ex, 36 + hy, '#14532d');
        }
      }
    } else if (opts.bossId === 'foe_reaper') {
      // ==================== 3. 死神 5000（死亡矿井机械收割魔像：履带底盘、铆接铁皮机架、腹部木桶储料仓、外露铜管/管线/齿轮、双橙黄发光独眼） ====================
      const engineTremor = Math.round(Math.sin(opts.timeMs * 0.055) * (casting ? 1.5 : 0.8));
      const gearStep = Math.floor(opts.timeMs / (casting ? 45 : 95)) % 4;
      const trackScroll = Math.floor(opts.timeMs / (casting ? 35 : 80)) % 3;
      const surgeShift = casting ? Math.round(cos * 3) : 0;

      if (layers.body) {
        // 履带式底盘（左右履带架、滚动履带块、驱动/承重轮与咔咔转动的咬合齿轮）
        for (const [bx, lift, side] of [
          [lx - 3 + surgeShift, lyLift, -1],
          [rx - 2 + surgeShift, ryLift, 1],
        ] as const) {
          const ty = 74 + lift + engineTremor;
          // 履带外环与滚动履带齿/块
          b.rect(bx - 1, ty, 13, 18, '#1c1917');
          b.rect(bx, ty + 1, 11, 16, '#292524');
          for (let ti = 0; ti < 5; ti++) {
            const treadY = ty + 1 + ((ti * 3 + trackScroll) % 15);
            b.hline(bx, bx + 10, treadY, ti % 2 === 0 ? '#78716c' : '#44403c');
          }
          // 底盘内侧承重轮与联动齿轮
          b.ellipse(bx + 5, ty + 5, 3.6, 3.2, '#57534e');
          b.ellipse(bx + 5, ty + 13, 3.6, 3.2, '#57534e');
          b.ellipse(bx + 5 + side * 0.5, ty + 9, 4.4, 3.8, '#b45309');
          b.ellipse(bx + 5 + side * 0.5, ty + 9, 2.2, 2, gearStep % 2 === 0 ? '#facc15' : '#f97316');
          // 履带护板边缘与矿尘碎屑
          b.hline(bx - 1, bx + 11, ty + 17, '#a8a29e');
          b.px(bx + (gearStep % 2 === 0 ? -2 : 12), ty + 15, '#9ca3af');
        }

        // 粗重铆接铁皮机架与腹部木桶式储料仓（粗糙焊痕、外露齿轮/蒸汽铜管/管线、矿尘与油污）
        const bw = Math.round(37 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2 + engineTremor * 0.4 + surgeShift);
        const bodyTop = 36 + bob + engineTremor;

        // 粗重铁皮机架主体
        b.rect(bLeft, bodyTop, bw, 38, '#44403c');
        b.rect(bLeft, bodyTop, 6, 38, '#a8a29e');
        b.rect(bLeft + 6, bodyTop, 4, 38, '#78716c');
        b.rect(bLeft + bw - 6, bodyTop, 6, 38, '#27272a');

        // 上下铆接钢箍、铆钉与粗糙焊痕
        b.rect(bLeft - 1, bodyTop + 1, bw + 2, 4, '#57534e');
        b.hline(bLeft, bLeft + bw - 1, bodyTop + 1, '#e2e8f0');
        b.rect(bLeft - 1, bodyTop + 32, bw + 2, 5, '#44403c');
        b.hline(bLeft, bLeft + bw - 1, bodyTop + 32, '#cbd5e1');
        for (const rxOff of [2, 8, 15, bw - 15, bw - 8, bw - 2]) {
          b.px(bLeft + rxOff, bodyTop + 2, '#f8fafc');
          b.px(bLeft + rxOff, bodyTop + 34, '#e2e8f0');
        }
        // 粗糙焊痕与油污/矿尘斑点
        b.line(bLeft + 4, bodyTop + 10, bLeft + 9, bodyTop + 13, '#d6d3d1', 1);
        b.line(bLeft + bw - 10, bodyTop + 16, bLeft + bw - 4, bodyTop + 19, '#a8a29e', 1);
        b.rect(bLeft + 3, bodyTop + 22, 4, 3, '#1c1917'); // 油污渍
        b.px(bLeft + bw - 5, bodyTop + 11, '#1c1917');
        b.px(bLeft + 6, bodyTop + 28, '#9ca3af'); // 矿尘/金属碎屑
        b.px(bLeft + bw - 7, bodyTop + 27, '#cbd5e1');

        // 外露蒸汽铜管、管线与转动齿轮
        b.line(bLeft - 2, bodyTop + 8, bLeft - 2, bodyTop + 29, '#d97706', 2); // 左侧蒸汽铜管
        b.px(bLeft - 2, bodyTop + 14, '#fef08a');
        b.line(bLeft + bw + 1, bodyTop + 7, bLeft + bw + 1, bodyTop + 28, '#b45309', 2); // 右侧蒸汽铜管
        b.line(bLeft + 1, bodyTop + 24, bLeft + bw - 2, bodyTop + 26, '#3f3f46', 1); // 横向管线
        // 机架外露转动齿轮
        b.ellipse(bLeft + 4, bodyTop + 18, 3.6, 3.6, '#b45309');
        b.px(bLeft + 4 + (gearStep % 2 === 0 ? 1 : -1), bodyTop + 18, '#fef08a');
        b.ellipse(bLeft + bw - 4, bodyTop + 22, 3.6, 3.6, '#92400e');
        b.px(bLeft + bw - 4 + (gearStep % 2 === 1 ? 1 : -1), bodyTop + 22, '#facc15');

        // 正面：腹部嵌入木桶式储料仓 + 胸口双橙黄发光独眼（无人类五官）
        if (!isBack) {
          const fx = Math.round(midX + cos * 5 + engineTremor * 0.3 + surgeShift);
          const eyePulse = Math.floor(opts.timeMs / 110) % 2;

          // 正面两团橙黄发光独眼（无鼻无嘴无人脸）
          b.rect(fx - 11, bodyTop + 4, 22, 9, '#292524');
          b.hline(fx - 11, fx + 10, bodyTop + 4, '#94a3b8');
          // 左橙黄独眼
          b.ellipse(fx - 5, bodyTop + 8, 4.4 + (casting ? eyePulse * 0.6 : 0), 3.4, '#c2410c');
          b.ellipse(fx - 5, bodyTop + 8, 3.0, 2.2, '#f97316');
          b.rect(fx - 6, bodyTop + 7, 2, 2, casting ? '#ffffff' : '#fef08a');
          // 右橙黄独眼
          b.ellipse(fx + 5, bodyTop + 8, 4.4 + (casting ? eyePulse * 0.6 : 0), 3.4, '#c2410c');
          b.ellipse(fx + 5, bodyTop + 8, 3.0, 2.2, '#f97316');
          b.rect(fx + 4, bodyTop + 7, 2, 2, casting ? '#ffffff' : '#fef08a');

          // 腹部嵌入木桶式储料仓（弧形木板纹理、木纹暗缝与金属桶箍/铆钉）
          const hopperY = bodyTop + 15;
          b.rect(fx - 10, hopperY, 20, 15, '#78350f');
          b.rect(fx - 9, hopperY + 1, 4, 13, '#b45309'); // 木板向光面
          b.rect(fx + 5, hopperY + 1, 4, 13, '#451a03'); // 木桶暗侧
          // 木板竖缝与矿尘/油污
          b.line(fx - 4, hopperY + 1, fx - 4, hopperY + 13, '#451a03', 1);
          b.line(fx + 1, hopperY + 1, fx + 1, hopperY + 13, '#451a03', 1);
          b.line(fx + 5, hopperY + 1, fx + 5, hopperY + 13, '#290d03', 1);
          b.px(fx - 7, hopperY + 5, '#1c1917'); // 储料仓油污
          b.px(fx + 6, hopperY + 9, '#a8a29e'); // 矿尘
          // 上下木桶铁箍与铆钉
          b.rect(fx - 11, hopperY + 1, 22, 2, '#57534e');
          b.hline(fx - 10, fx + 9, hopperY + 1, '#cbd5e1');
          b.rect(fx - 11, hopperY + 11, 22, 2, '#44403c');
          b.hline(fx - 10, fx + 9, hopperY + 11, '#94a3b8');
          b.px(fx - 8, hopperY + 1, '#fef08a');
          b.px(fx + 8, hopperY + 1, '#fef08a');
          b.px(fx - 8, hopperY + 11, '#e2e8f0');
          b.px(fx + 8, hopperY + 11, '#e2e8f0');
        }

        // 双臂重型机架连接肩部与外露铜管/齿轮
        const lArmY = 43 + bob + engineTremor + (casting ? -3 : Math.round(stepPhase * 2));
        const rArmY = 43 + bob + engineTremor + (casting ? -3 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 8, lArmY, 8, 12, '#57534e');
        b.rect(bLeft - 7, lArmY + 1, 3, 10, '#a8a29e');
        b.hline(bLeft - 8, bLeft - 1, lArmY + 5, '#d97706');
        b.rect(bLeft + bw, rArmY, 8, 12, '#44403c');
        b.rect(bLeft + bw + 1, rArmY + 1, 3, 10, '#78716c');
        b.hline(bLeft + bw, bLeft + bw + 7, rArmY + 5, '#b45309');

        const ls = 1 - cos * 0.16;
        const rs = 1 + cos * 0.16;
        for (const [sx, sc] of [
          [bLeft - 3, ls],
          [bLeft + bw + 3, rs],
        ] as const) {
          b.ellipse(sx, 40 + bob + engineTremor, 8.8 * sc, 6.6, '#57534e');
          b.ellipse(sx, 39 + bob + engineTremor, 6.8 * sc, 4.8, '#94a3b8');
          b.ellipse(sx, 39 + bob + engineTremor, 3.6 * sc, 2.5, '#d97706');
          b.px(sx, 39 + bob + engineTremor, gearStep % 2 === 0 ? '#fef08a' : '#292524');
        }

        // 冲刺/横扫时的蒸汽火花与金属碎屑飞溅
        if (casting) {
          const arcT = Math.floor(opts.timeMs / 85) % 4;
          b.line(
            bLeft - 8,
            40 + bob + arcT * 5,
            bLeft + bw + 8,
            46 + bob - arcT * 3,
            arcT % 2 === 0 ? '#fb923c' : '#fef08a',
            1
          );
          b.px(bLeft - 11, 56 + bob + arcT * 3, '#e2e8f0');
          b.px(bLeft + bw + 11, 52 + bob + arcT * 4, '#fbbf24');
        }
      }
      if (layers.head) {
        // 死神 5000 机甲头壳（无人类脸部五官，纯铆接铁皮机头 + 双侧铜管与顶部探照/传感器）
        const hy = 22 + bob + engineTremor + surgeShift * 0.5;
        b.rect(midX - 11, hy, 22, 15, '#44403c');
        b.rect(midX - 10, hy + 1, 5, 13, '#a8a29e');
        b.rect(midX + 6, hy + 1, 5, 13, '#27272a');
        b.hline(midX - 11, midX + 10, hy, '#cbd5e1');
        b.hline(midX - 11, midX + 10, hy + 14, '#b45309');
        b.px(midX - 9, hy + 2, '#f8fafc');
        b.px(midX + 9, hy + 2, '#cbd5e1');
        b.px(midX - 8, hy + 12, '#9ca3af');
        b.px(midX + 8, hy + 12, '#1c1917');
        // 头顶蒸汽铜管与警示信号灯
        b.rect(midX - 3, hy - 4, 6, 4, '#b45309');
        b.px(midX - 1, hy - 6, casting ? '#fef08a' : '#f97316');
        b.px(midX + 1, hy - 6, casting ? '#ffffff' : '#fbbf24');
        if (pose.faceAlpha > 0.1) {
          // 机甲头前部橙黄光学传感器条（无嘴/无表情特征）
          b.rect(midX - 7 + ex, hy + 5, 14, 4, '#1c1917');
          b.rect(midX - 5 + ex, hy + 6, 4, 2, casting ? '#ffffff' : '#f97316');
          b.rect(midX + 2 + ex, hy + 6, 4, 2, casting ? '#ffffff' : '#f97316');
          b.px(midX - 4 + ex, hy + 6, '#fef08a');
          b.px(midX + 3 + ex, hy + 6, '#fef08a');
        }
      }
    } else if (opts.bossId === 'ripsnarl') {
      // ==================== 4. 撕心船长利普斯纳尔（狼人海盗船长） ====================
      if (layers.body) {
        // 高筒翻边海盗长靴 + 金鞋扣
        for (const [bx, lift] of [
          [lx, lyLift],
          [rx, ryLift],
        ] as const) {
          b.rect(bx, 76 + lift, 8, 16, '#18181b');
          b.rect(bx + 1, 77 + lift, 2, 14, '#3f3f46');
          b.rect(bx - 1, 75 + lift, 10, 4, '#27272a');
          b.hline(bx - 1, bx + 8, 75 + lift, '#eab308');
          b.rect(bx + 2, 84 + lift, 3, 2, '#facc15');
        }
        // 华丽猩红燕尾海盗船长礼服（四阶红丝绒层次 + 燕尾下摆）
        const bw = Math.round(28 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        // 燕尾大衣下摆
        for (let y = 60; y <= 82; y++) {
          const t = (y - 60) / 22;
          const half = Math.round((13 + t * 4.5) * pose.shoulderScale);
          b.hline(midX - half, midX + half, y + bob, '#7f1d1d');
          b.rect(midX - half, y + bob, 3, 1, '#b91c1c');
          b.rect(midX + half - 3, y + bob, 3, 1, '#450a0a');
        }
        b.hline(midX - Math.round(17 * pose.shoulderScale), midX + Math.round(17 * pose.shoulderScale), 82 + bob, '#eab308');
        // 胸甲礼服主体
        b.rect(bLeft, 41 + bob, bw, 22, '#881337');
        b.rect(bLeft, 41 + bob, 4, 22, '#be123c');
        b.rect(bLeft + bw - 5, 41 + bob, 5, 22, '#4c0519');
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          // 黑色内衬马甲 + 雪白蕾丝领巾 + 双排金纽扣
          b.rect(fx - 5, 43 + bob, 10, 20, '#1e293b');
          b.rect(fx - 3, 42 + bob, 6, 6, '#f8fafc');
          b.hline(fx - 2, fx + 2, 47 + bob, '#cbd5e1');
          for (const by of [47, 52, 57]) {
            b.px(fx - 6, by + bob, '#facc15');
            b.px(fx + 5, by + bob, '#facc15');
          }
          // 斜挎海盗黑皮剑带 + 宽金扣腰带
          b.line(bLeft + 2, 43 + bob, bLeft + bw - 3, 60 + bob, '#18181b', 3);
          b.rect(bLeft - 1, 59 + bob, bw + 2, 5, '#18181b');
          b.hline(bLeft, bLeft + bw - 1, 59 + bob, '#eab308');
          b.rect(fx - 3, 59 + bob, 6, 5, '#facc15');
          b.rect(fx - 1, 60 + bob, 2, 3, '#18181b');
        }
        // 双臂（红金宽翻袖 + 灰毛狼爪，施法抬臂蓄力）
        const lArmY = 45 + bob + (casting ? -8 : Math.round(stepPhase * 2));
        const rArmY = 45 + bob + (casting ? -6 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 7, lArmY, 7, 14, '#881337');
        b.rect(bLeft - 7, lArmY + 8, 7, 3, '#eab308');
        b.rect(bLeft - 6, lArmY + 11, 5, 4, '#475569');
        b.rect(bLeft + bw, rArmY, 7, 14, '#581c24');
        b.rect(bLeft + bw, rArmY + 8, 7, 3, '#ca8a04');
        b.rect(bLeft + bw + 1, rArmY + 11, 5, 4, '#334155');
        // 双层金流苏海盗船长肩章
        const ls = 1 - cos * 0.16;
        const rs = 1 + cos * 0.16;
        for (const [sx, sc] of [
          [bLeft - 4, ls],
          [bLeft + bw + 4, rs],
        ] as const) {
          b.ellipse(sx, 43 + bob, 8.8 * sc, 5.2, '#a16207');
          b.ellipse(sx, 42 + bob, 7.0 * sc, 3.8, '#eab308');
          b.hline(sx - 5, sx + 5, 41 + bob, '#fef08a');
          // 垂落金流苏
          for (const fx of [-4, -1, 2, 4]) {
            b.line(sx + fx, 46 + bob, sx + fx, 50 + bob, '#facc15', 1);
          }
        }
      }
      if (layers.head) {
        // 狼人颈鬃 + 狼头 + 尖立双狼耳
        b.ellipse(midX, 37 + bob, 12, 5, '#475569');
        b.ellipse(midX, 28 + bob, 11.8, 10.5, '#334155');
        b.ellipse(midX - 2, 25 + bob, 7, 6, '#64748b');
        b.rect(midX - 12, 14 + bob, 4, 9, '#1e293b');
        b.rect(midX + 8, 14 + bob, 4, 9, '#1e293b');
        b.px(midX - 10, 16 + bob, '#94a3b8');
        b.px(midX + 9, 16 + bob, '#94a3b8');
        if (pose.faceAlpha > 0.1) {
          // 立体狼吻、黑鼻头、猩红凶眼、白森森犬齿
          b.ellipse(midX + ex, 32 + bob, 7.5, 4.5, '#1e293b');
          b.ellipse(midX + ex, 31 + bob, 5.5, 2.8, '#475569');
          b.rect(midX - 2 + ex, 29 + bob, 4, 2, '#09090b');
          b.rect(midX - 7 + ex, 24 + bob, 5, 3, '#09090b');
          b.rect(midX + 2 + ex, 24 + bob, 5, 3, '#09090b');
          b.rect(midX - 6 + ex, 25 + bob, 3, 2, '#ef4444');
          b.rect(midX + 3 + ex, 25 + bob, 3, 2, '#ef4444');
          b.px(midX - 5 + ex, 25 + bob, '#fef08a');
          b.px(midX + 4 + ex, 25 + bob, '#fef08a');
          // 露出獠牙与灰胡须
          b.rect(midX - 5 + ex, 33 + bob, 2, 4, '#ffffff');
          b.rect(midX + 3 + ex, 33 + bob, 2, 4, '#ffffff');
          b.hline(midX - 3 + ex, midX + 2 + ex, 34 + bob, '#991b1b');
        }
        // 豪华宽檐黑金海盗船长三角帽 + 白色骷髅徽章 + 猩红长羽
        const brimW = Math.round(21 * (1 - pose.sideFactor * 0.12));
        b.ellipse(midX, 17 + bob, brimW, 5.2, '#18181b');
        b.hline(midX - brimW + 2, midX + brimW - 2, 17 + bob, '#eab308');
        b.rect(midX - 12, 6 + bob, 24, 11, '#27272a');
        b.hline(midX - 11, midX + 11, 6 + bob, '#facc15');
        // 左侧飘逸大束猩红羽毛
        b.line(midX - 11, 13 + bob, midX - 21, 5 + bob, '#dc2626', 4);
        b.line(midX - 12, 12 + bob, midX - 20, 4 + bob, '#f87171', 2);
        if (!isBack) {
          // 白色骷髅与交叉骨徽章
          const sx = midX + Math.round(cos * 3);
          b.line(sx - 5, 9 + bob, sx + 5, 14 + bob, '#e2e8f0', 1);
          b.line(sx + 5, 9 + bob, sx - 5, 14 + bob, '#e2e8f0', 1);
          b.ellipse(sx, 11 + bob, 3.2, 3, '#f8fafc');
          b.px(sx - 1, 11 + bob, '#09090b');
          b.px(sx + 1, 11 + bob, '#09090b');
        }
      }
    } else if (opts.bossId === 'cookie') {
      // ==================== 5. 曲奇（鱼人厨师长） ====================
      if (layers.body) {
        // 鱼人青碧带蹼双腿与大蹼掌
        for (const [bx, lift] of [
          [lx - 1, lyLift],
          [rx - 1, ryLift],
        ] as const) {
          b.rect(bx + 1, 78 + lift, 6, 12, '#0f766e');
          b.rect(bx + 2, 79 + lift, 2, 10, '#14b8a6');
          // 宽大橙绿蹼足
          b.ellipse(bx + 4, 90 + lift, 6.5, 3, '#0d9488');
          b.hline(bx - 1, bx + 9, 91 + lift, '#2dd4bf');
          b.px(bx, 91 + lift, '#f59e0b');
          b.px(bx + 8, 91 + lift, '#f59e0b');
        }
        // 圆润青碧鱼人躯干（四阶鳞片高光）
        const bw = Math.round(28 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.ellipse(midX, 60 + bob, bw * 0.56, 20, '#115e59');
        b.ellipse(midX - 2, 57 + bob, bw * 0.45, 16, '#0d9488');
        b.ellipse(midX - 4, 53 + bob, bw * 0.3, 10, '#2dd4bf');
        // 洁白厨师围裙 + 红领巾 + 腰带 + 汤渍与口袋木勺
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          // 随风飘动的红厨师围巾（颈部围巾 + 飘带尾端波浪摆动与高光褶皱）
          const scarfWind1 = Math.round(Math.sin(opts.timeMs * 0.011 + 0.4) * 2.4 + stepPhase * 1.4);
          const scarfWind2 = Math.round(Math.sin(opts.timeMs * 0.015 + 1.3) * 3.8 + stepPhase * 2.2);
          b.rect(fx - 7, 43 + bob, 14, 4, '#dc2626');
          b.hline(fx - 7, fx + 6, 43 + bob, '#f87171');
          b.rect(fx - 2, 46 + bob, 4, 4, '#ef4444');
          // 随风飘动的左侧红围巾尾带
          b.line(fx - 6, 45 + bob, fx - 10 + scarfWind1, 49 + bob, '#dc2626', 3);
          b.line(fx - 10 + scarfWind1, 49 + bob, fx - 13 + scarfWind2, 53 + bob, '#b91c1c', 2);
          b.px(fx - 10 + scarfWind1, 49 + bob, '#f87171');
          b.px(fx - 13 + scarfWind2, 53 + bob, '#fca5a5');
          // 随风飘动的右侧红围巾尾带
          b.line(fx + 6, 45 + bob, fx + 10 + scarfWind1, 48 + bob, '#b91c1c', 3);
          b.line(fx + 10 + scarfWind1, 48 + bob, fx + 13 + scarfWind2, 52 + bob, '#991b1b', 2);
          b.px(fx + 10 + scarfWind1, 48 + bob, '#ef4444');
          b.px(fx + 13 + scarfWind2, 52 + bob, '#f87171');
          // 白围裙（立体褶皱阴影）
          b.rect(fx - 10, 47 + bob, 20, 32, '#f8fafc');
          b.rect(fx - 10, 47 + bob, 3, 32, '#cbd5e1');
          b.rect(fx + 7, 47 + bob, 3, 32, '#94a3b8');
          b.hline(fx - 11, fx + 11, 57 + bob, '#dc2626');
          b.hline(fx - 10, fx + 10, 78 + bob, '#cbd5e1');
          // 围裙口袋与插着的木勺柄
          b.rect(fx - 7, 61 + bob, 7, 6, '#e2e8f0');
          b.line(fx - 4, 62 + bob, fx - 2, 55 + bob, '#b45309', 2);
          // 俏皮汤汁油渍
          b.ellipse(fx + 3, 66 + bob, 2.5, 2, '#f97316');
          b.rect(fx - 4, 71 + bob, 3, 3, '#84cc16');
          b.px(fx + 5, 73 + bob, '#dc2626');
        }
        // 鱼人双臂与蹼爪（施法收拢端汤锅）
        const armIn = casting ? 6 : 0;
        const lArmY = 48 + bob + (casting ? -4 : Math.round(stepPhase * 2));
        const rArmY = 48 + bob + (casting ? -4 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 6 + armIn, lArmY, 6, 13, '#14b8a6');
        b.ellipse(bLeft - 3 + armIn, lArmY + 13, 3.5, 3, '#2dd4bf');
        b.rect(bLeft + bw - armIn, rArmY, 6, 13, '#0f766e');
        b.ellipse(bLeft + bw + 3 - armIn, rArmY + 13, 3.5, 3, '#14b8a6');
      }
      if (layers.head) {
        // 经典鱼人大圆头 + 鲜艳橙红锯齿颊鳍
        b.ellipse(midX - 14, 34 + bob, 4.5, 6.2, '#ea580c');
        b.ellipse(midX - 15, 33 + bob, 2.5, 4, '#facc15');
        b.ellipse(midX + 14, 34 + bob, 4.5, 6.2, '#c2410c');
        b.ellipse(midX + 15, 33 + bob, 2.5, 4, '#f59e0b');
        b.ellipse(midX, 33 + bob, 13.2, 11.2, '#0d9488');
        b.ellipse(midX - 2, 30 + bob, 9.5, 7.5, '#14b8a6');
        b.ellipse(midX - 4, 28 + bob, 5, 4, '#5eead4');
        if (pose.faceAlpha > 0.1) {
          // 标志性鱼人鼓起大黄眼 + 尖牙大咧嘴
          b.ellipse(midX - 6 + ex, 30 + bob, 4.2, 4.2, '#ca8a04');
          b.ellipse(midX - 6 + ex, 30 + bob, 3.2, 3.2, '#fef08a');
          b.rect(midX - 6 + ex, 29 + bob, 2, 2, '#09090b');
          b.px(midX - 7 + ex, 28 + bob, '#ffffff');

          b.ellipse(midX + 6 + ex, 30 + bob, 4.2, 4.2, '#ca8a04');
          b.ellipse(midX + 6 + ex, 30 + bob, 3.2, 3.2, '#fef08a');
          b.rect(midX + 5 + ex, 29 + bob, 2, 2, '#09090b');
          b.px(midX + 4 + ex, 28 + bob, '#ffffff');

          // 鱼人咧嘴与锯齿小白牙
          b.ellipse(midX + ex, 39 + bob, 7.5, 3.2, '#134e4a');
          for (const tx of [-5, -2, 1, 4]) {
            b.rect(midX + tx + ex, 37 + bob, 2, 2, '#ffffff');
          }
        }
        // 高耸蓬松带褶皱的雪白厨师帽
        b.rect(midX - 11, 18 + bob, 22, 7, '#e2e8f0');
        b.hline(midX - 11, midX + 10, 23 + bob, '#94a3b8');
        b.hline(midX - 10, midX + 9, 18 + bob, '#ffffff');
        b.ellipse(midX, 11 + bob, 14.5, 8.2, '#ffffff');
        b.ellipse(midX - 9, 14 + bob, 6.5, 5.5, '#f1f5f9');
        b.ellipse(midX + 9, 14 + bob, 6.5, 5.5, '#e2e8f0');
        // 厨师帽立体竖褶阴影
        b.line(midX - 5, 7 + bob, midX - 4, 17 + bob, '#cbd5e1', 1);
        b.line(midX + 4, 7 + bob, midX + 5, 17 + bob, '#cbd5e1', 1);
      }
    } else {
      // ==================== 6. 梵妮莎·范克里夫（迪菲亚女刺客首领） ====================
      if (layers.body) {
        // 过膝黑色刺客长靴 + 猩红靴口翻边与金护膝
        for (const [bx, lift] of [
          [lx, lyLift],
          [rx, ryLift],
        ] as const) {
          b.rect(bx + 1, 75 + lift, 6, 17, '#18181b');
          b.rect(bx + 2, 76 + lift, 2, 15, '#3f3f46');
          b.rect(bx, 74 + lift, 8, 4, '#991b1b');
          b.hline(bx, bx + 7, 74 + lift, '#eab308');
          b.rect(bx + 2, 81 + lift, 3, 2, '#f59e0b');
        }
        // 矫健修身黑金女刺客皮甲（细腰收束）
        const bw = Math.round(22 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft, 41 + bob, bw, 20, '#27272a');
        b.rect(bLeft, 41 + bob, 4, 20, '#52525b');
        b.rect(bLeft + bw - 4, 41 + bob, 4, 20, '#09090b');
        // 不对称开叉暗红刺客战裙
        b.rect(bLeft - 1, 61 + bob, bw + 2, 15, '#18181b');
        b.rect(bLeft, 62 + bob, 5, 14, '#7f1d1d');
        b.rect(bLeft + bw - 5, 62 + bob, 5, 14, '#450a0a');
        if (!isBack) {
          const fx = Math.round(midX + cos * 4);
          // 胸前赤红紧身衣 + 金色交叉绑带
          b.rect(fx - 4, 42 + bob, 8, 15, '#991b1b');
          b.line(fx - 4, 43 + bob, fx + 4, 54 + bob, '#f59e0b', 1);
          b.line(fx + 4, 43 + bob, fx - 4, 54 + bob, '#f59e0b', 1);
          // 腰带 + 翡翠毒药小瓶 + 前垂红金布带
          b.rect(bLeft - 1, 57 + bob, bw + 2, 5, '#7f1d1d');
          b.hline(bLeft, bLeft + bw - 1, 57 + bob, '#facc15');
          b.rect(fx - 6, 58 + bob, 3, 4, '#4ade80'); // 毒药瓶
          b.px(fx - 5, 58 + bob, '#ecfccb');
          b.rect(fx - 2, 62 + bob, 5, 16, '#b91c1c');
          b.hline(fx - 2, fx + 2, 77 + bob, '#facc15');
        }
        // 纤巧双臂（暗红紧身护腕 + 黑露指刺客手套）
        const armIn = casting ? 5 : 0;
        const lArmY = 44 + bob + (casting ? -4 : Math.round(stepPhase * 2));
        const rArmY = 44 + bob + (casting ? -4 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 5 + armIn, lArmY, 5, 13, '#27272a');
        b.rect(bLeft - 5 + armIn, lArmY + 7, 5, 5, '#991b1b');
        b.hline(bLeft - 5 + armIn, bLeft - 1 + armIn, lArmY + 7, '#f59e0b');
        b.rect(bLeft + bw - armIn, rArmY, 5, 13, '#18181b');
        b.rect(bLeft + bw - armIn, rArmY + 7, 5, 5, '#7f1d1d');
        b.hline(bLeft + bw - armIn, bLeft + bw + 4 - armIn, rArmY + 7, '#f59e0b');
        // 流线尖刺暗红刺客护肩
        const ls = 1 - cos * 0.16;
        const rs = 1 + cos * 0.16;
        for (const [sx, sc, side] of [
          [bLeft - 3, ls, -1],
          [bLeft + bw + 3, rs, 1],
        ] as const) {
          b.ellipse(sx, 42 + bob, 7.5 * sc, 5, '#450a0a');
          b.ellipse(sx, 41 + bob, 5.5 * sc, 3.5, '#b91c1c');
          b.line(sx, 39 + bob, sx + side * 6, 33 + bob, '#f59e0b', 2);
          b.px(sx + side * 6, 33 + bob, '#fef08a');
        }
      }
      if (layers.head) {
        // 暖润肤色面庞 + 金棕波浪长发
        b.ellipse(midX, 27 + bob, 10.5, 10, '#f3c6a5');
        b.hline(midX - 6, midX + 6, 36 + bob, '#c98e6b');
        // 蓬松金棕头顶发丝与高光
        b.ellipse(midX, 18 + bob, 11.8, 6.2, '#92400e');
        b.ellipse(midX - 2, 16 + bob, 8.5, 3.8, '#d97706');
        b.hline(midX - 6, midX + 6, 14 + bob, '#fbbf24');
        // 两侧飘逸长鬓发
        b.rect(midX - 12, 20 + bob, 3, 19, '#92400e');
        b.rect(midX - 11, 22 + bob, 1, 13, '#f59e0b');
        b.rect(midX + 9, 20 + bob, 3, 19, '#78350f');
        b.rect(midX + 10, 22 + bob, 1, 13, '#d97706');
        if (pose.faceAlpha > 0.1) {
          // 标志性迪菲亚血红蒙面巾（带布褶阴影与高光边缘）
          b.rect(midX - 10, 29 + bob, 20, 9, '#991b1b');
          b.rect(midX - 9, 29 + bob, 18, 4, '#dc2626');
          b.hline(midX - 9, midX + 9, 29 + bob, '#f87171');
          b.hline(midX - 7, midX + 7, 34 + bob, '#7f1d1d');
          // 凌厉细眉 + 翡翠绿电眼
          b.hline(midX - 7 + ex, midX - 2 + ex, 22 + bob, '#78350f');
          b.hline(midX + 2 + ex, midX + 7 + ex, 22 + bob, '#78350f');
          b.rect(midX - 6 + ex, 24 + bob, 4, 3, '#09090b');
          b.rect(midX + 2 + ex, 24 + bob, 4, 3, '#09090b');
          b.rect(midX - 5 + ex, 25 + bob, 2, 2, '#4ade80');
          b.rect(midX + 3 + ex, 25 + bob, 2, 2, '#4ade80');
          b.px(midX - 5 + ex, 24 + bob, '#ffffff');
          b.px(midX + 3 + ex, 24 + bob, '#ffffff');
        } else {
          // 背面丰盈波浪长发与红面巾脑后系带
          b.ellipse(midX, 25 + bob, 12, 11, '#78350f');
          b.rect(midX - 6, 32 + bob, 12, 14, '#92400e');
          b.hline(midX - 4, midX + 4, 36 + bob, '#d97706');
          b.hline(midX - 9, midX + 9, 30 + bob, '#dc2626');
          b.line(midX, 31 + bob, midX - 5, 42 + bob, '#b91c1c', 2);
          b.line(midX, 31 + bob, midX + 5, 41 + bob, '#ef4444', 2);
        }
      }
    }
  };

  const drawMainWpn = () => {
    if (!layers.weapon) return;
    const wy = bob + (casting ? -6 : 0);
    const tilt = Math.round(cos * 5 - sin * 2);

    if (opts.bossId === 'glubtok') {
      if (casting) {
        // 戈洛克托克施法：双手胸前托举旋转交融的冰火双生奥术球
        const fx = frontCastX;
        const fy = 47 + bob;
        const a = opts.timeMs * 0.011;
        const ox = Math.round(Math.cos(a) * 8);
        const oy = Math.round(Math.sin(a) * 3);
        b.ellipse(fx - ox, fy + oy, 7.5, 7.5, '#b91c1c');
        b.ellipse(fx - ox, fy + oy, 4.8, 4.8, '#f97316');
        b.px(fx - ox, fy + oy, '#fef08a');
        b.ellipse(fx + ox, fy - oy, 7.5, 7.5, '#0369a1');
        b.ellipse(fx + ox, fy - oy, 4.8, 4.8, '#38bdf8');
        b.px(fx + ox, fy - oy, '#ffffff');
      } else {
        // 右手烈焰拳（多层火核 + 上升火星）
        const rise = Math.floor((opts.timeMs / 90) % 10);
        b.ellipse(mainX, 56 + wy, 8.2, 8.2, '#991b1b');
        b.ellipse(mainX, 55 + wy, 5.8, 5.8, '#f97316');
        b.ellipse(mainX - 1, 54 + wy, 3.2, 3.2, '#fef08a');
        b.rect(mainX - 4, 46 - rise + wy, 2, 2, '#fb923c');
        b.px(mainX + 3, 44 - ((rise + 5) % 10) + wy, '#fef08a');
      }
    } else if (opts.bossId === 'helix') {
      // 赫利克斯：施法双手高举大号定时粘弹，常态右手持粘性炸弹
      const bx = casting ? frontCastX : mainX;
      const by = casting ? 41 + bob + Math.round(Math.sin(opts.timeMs * 0.016) * 2) : 56 + wy;
      const br = casting ? 9.2 : 6.8;
      const blink = Math.floor(opts.timeMs / 120) % 2;
      if (casting) {
        b.rect(bx - 12, by + 3, 5, 5, '#292524');
        b.rect(bx + 7, by + 3, 5, 5, '#1c1917');
      }
      b.ellipse(bx, by, br, br, '#18181b');
      b.ellipse(bx - 2, by - 2, br * 0.45, br * 0.45, '#52525b');
      b.ellipse(bx, by + 1, 3, 3, blink ? '#ef4444' : '#7f1d1d');
      b.rect(bx - 3, by - br - 2, 6, 3, '#ca8a04');
      b.line(bx, by - br - 2, bx + 6, by - br - 8, '#d97706', 2);
      b.ellipse(bx + 7, by - br - 9, 3.2 + blink, 3.2 + blink, '#f97316');
      b.px(bx + 7, by - br - 9, '#ffffff');
    } else if (opts.bossId === 'foe_reaper') {
      // 死神 5000：右臂巨大弧形锯齿收割刃（布满齿痕油污、金属碎屑与横扫火花）
      const spin = Math.floor(opts.timeMs / (casting ? 35 : 95)) % 4;
      const sweepArc = casting ? Math.round(Math.sin(opts.timeMs * 0.026) * 5) : 0;
      const sx = mainX + (casting ? 2 : 0);
      const sy = 57 + wy + sweepArc;
      // 弧形锯齿收割刃外缘与油污/磨损铁身
      b.ellipse(sx, sy, 13, 12, '#94a3b8');
      b.ellipse(sx, sy, 10, 9.5, '#475569');
      b.ellipse(sx, sy, 6, 5.5, '#27272a');
      b.ellipse(sx, sy, 3.2, 3.2, '#b45309');
      b.px(sx, sy, '#fef08a');
      // 弧形收割齿与齿痕油污
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + spin * 0.32;
        const tx = Math.round(sx + Math.cos(a) * 13);
        const ty = Math.round(sy + Math.sin(a) * 12.5);
        b.rect(tx, ty, 2, 2, casting ? '#fef08a' : i % 3 === 0 ? '#9ca3af' : '#f8fafc');
        if (i % 4 === 0) {
          b.px(Math.round(sx + Math.cos(a) * 9), Math.round(sy + Math.sin(a) * 8.5), '#1c1917'); // 齿痕油污
        }
      }
      // 锥形横扫刀锋残影与碎屑
      if (casting) {
        b.line(sx + 8, sy - 10, sx + 16, sy - 4, '#fef08a', 1);
        b.line(sx + 8, sy + 10, sx + 16, sy + 4, '#fb923c', 1);
        b.px(sx + 15, sy, '#e2e8f0');
      }
    } else if (opts.bossId === 'ripsnarl') {
      // 撕心船长：右手精雕金护手海盗弯刀（短柄剑锚点：握持点在底端 5%，绕手部旋转）
      if (casting) {
        const shake = Math.round(Math.sin(opts.timeMs * 0.045));
        const hx = mainX - Math.round(cos * 3) + shake;
        const hy = 44 + bob;
        const seg = computeVerticalWeaponFromHand(hx, hy, 40, -Math.round(sin * 13 + cos * 7), 'sword', 30);
        const guard = seg.at(0.12);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#ef4444', 5);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#f8fafc', 2);
        b.rect(guard.x - 5, guard.y - 1, 10, 3, '#facc15');
        b.px(seg.tipX, seg.tipY - 2, '#fef08a');
      } else {
        const seg = computeVerticalWeaponFromHand(mainX, 59 + wy, 39, tilt * 1.3, 'sword');
        const guard = seg.at(0.1);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#64748b', 4);
        b.line(guard.x, guard.y, seg.tipX + 1, seg.tipY + 1, '#f1f5f9', 2);
        b.px(seg.tipX, seg.tipY, '#ffffff');
        b.ellipse(guard.x, guard.y, 5, 3, '#eab308');
        b.rect(seg.baseX - 1, seg.baseY, 3, 5, '#451a03');
      }
    } else if (opts.bossId === 'cookie') {
      // 曲奇：施法双手端沸腾黑铁汤锅，常态右手宽刃铁剁肉刀（短柄斧锚点：握持点在底端 5%）
      if (casting) {
        const fx = frontCastX;
        const fy = 49 + bob;
        const isGood = Math.floor(opts.timeMs / 520) % 2 === 0;
        b.rect(fx - 13, fy + 2, 4, 5, '#14b8a6');
        b.rect(fx + 9, fy + 2, 4, 5, '#0f766e');
        b.ellipse(fx, fy + 5, 11.5, 7, '#27272a');
        b.ellipse(fx, fy + 1, 11, 5.2, '#52525b');
        b.ellipse(fx, fy + 1, 9, 4, isGood ? '#16a34a' : '#6b21a8');
        b.ellipse(fx - 1, fy, 6.5, 2.8, isGood ? '#4ade80' : '#a855f7');
        const rise = Math.floor((opts.timeMs / 85) % 12);
        b.rect(fx - 4, fy - 4 - rise, 2, 2, isGood ? '#fef08a' : '#c084fc');
        b.rect(fx + 3, fy - 2 - ((rise + 6) % 12), 2, 2, isGood ? '#86efac' : '#a3e635');
      } else {
        const seg = computeVerticalWeaponFromHand(mainX, 55 + wy, 30, tilt * 0.6, 'axe');
        const bladeBase = seg.at(0.28);
        const bladeTop = seg.tipY;
        const cx = Math.round((bladeBase.x + seg.tipX) * 0.5);
        b.line(seg.baseX, seg.baseY, bladeBase.x, bladeBase.y, '#78350f', 3);
        b.rect(cx - 5, bladeTop, 10, Math.max(12, bladeBase.y - bladeTop), '#94a3b8');
        b.rect(cx - 5, bladeTop, 3, Math.max(12, bladeBase.y - bladeTop), '#f8fafc');
        b.hline(cx - 5, cx + 4, bladeTop, '#ffffff');
        b.rect(cx + 1, bladeTop + 4, 2, 2, '#1e293b'); // 菜刀挂孔
        b.hline(bladeBase.x - 2, bladeBase.x + 2, bladeBase.y, '#eab308');
      }
    } else {
      // 梵妮莎：右手弯月淬毒匕首（短柄匕首锚点：握持点在底端 5%，绕手部旋转）
      const vx = casting ? frontCastX - 5 : mainX;
      const vy = casting ? 48 + bob : 55 + wy;
      const seg = computeVerticalWeaponFromHand(vx, vy, 22, casting ? 14 : tilt * 1.4, 'dagger', 18);
      const guard = seg.at(0.14);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#64748b', 3);
      b.line(guard.x, guard.y, seg.tipX, seg.tipY, '#f8fafc', 1);
      b.rect(seg.tipX - 1, seg.tipY, 3, 3, '#4ade80'); // 淬毒绿刃尖
      b.px(seg.tipX, seg.tipY, '#ecfccb');
      b.rect(guard.x - 3, guard.y, 6, 2, '#f59e0b');
      b.rect(seg.baseX - 1, seg.baseY, 2, 4, '#7f1d1d');
      if (casting) {
        // 偏折护盾红金闪光
        b.ellipse(frontCastX, 44 + bob, 9, 4, 'rgba(239,68,68,0.45)');
      }
    }
  };

  const drawOffWpn = () => {
    if (!layers.weapon) return;
    const wy = bob + (casting ? -4 : 0);
    if (opts.bossId === 'glubtok' && !casting) {
      // 左手寒冰拳（多层冰晶 + 寒气粒子）
      const rise = Math.floor((opts.timeMs / 95) % 10);
      b.ellipse(offX, 56 + wy, 8.2, 8.2, '#0c4a6e');
      b.ellipse(offX, 55 + wy, 5.8, 5.8, '#38bdf8');
      b.ellipse(offX - 1, 54 + wy, 3.2, 3.2, '#e0f2fe');
      b.rect(offX + 3, 46 - rise + wy, 2, 2, '#bae6fd');
      b.px(offX - 4, 44 - ((rise + 5) % 10) + wy, '#ffffff');
    } else if (opts.bossId === 'helix' && !casting) {
      // 左手重型黄铜工程扳手（短柄锤锚点：握持点在底端 5%，绕手旋转）
      const seg = computeVerticalWeaponFromHand(offX, 58 + wy, 30, Math.round(cos * 4), 'mace');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#94a3b8', 3);
      b.line(seg.baseX - 1, seg.baseY - 1, seg.tipX - 1, seg.tipY + 1, '#e2e8f0', 1);
      b.rect(seg.tipX - 5, seg.tipY - 4, 10, 7, '#ca8a04');
      b.rect(seg.tipX - 2, seg.tipY - 4, 4, 4, '#0d1118');
    } else if (opts.bossId === 'foe_reaper') {
      // 左臂巨大弧形锯齿收割刃（布满齿痕油污、金属碎屑与横扫联动）
      const sweepOff = casting ? -Math.round(Math.sin(opts.timeMs * 0.026) * 4) : 0;
      const lx刃 = offX + (casting ? -2 : 0);
      const ly刃 = 57 + wy + sweepOff;
      b.rect(offX - 6, 47 + wy, 12, 7, '#44403c');
      b.hline(offX - 6, offX + 5, 48 + wy, '#d97706');
      b.ellipse(lx刃, ly刃, 11, 11, '#94a3b8');
      b.ellipse(lx刃, ly刃, 8.2, 8.2, '#3f3f46');
      b.ellipse(lx刃, ly刃, 3.5, 3.5, '#b45309');
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - opts.timeMs * 0.012;
        b.rect(
          Math.round(lx刃 + Math.cos(a) * 11.5),
          Math.round(ly刃 + Math.sin(a) * 11.5),
          2,
          2,
          casting ? '#fef08a' : '#e2e8f0'
        );
        if (i % 3 === 0) {
          b.px(Math.round(lx刃 + Math.cos(a) * 7.5), Math.round(ly刃 + Math.sin(a) * 7.5), '#1c1917');
        }
      }
    } else if (opts.bossId === 'ripsnarl') {
      // 左手副海盗弯刀（短柄剑锚点：握持点在底端 5%，绕手旋转）
      const seg = computeVerticalWeaponFromHand(offX, 59 + wy, 35, Math.round(cos * 5), 'sword');
      const guard = seg.at(0.1);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#64748b', 4);
      b.line(guard.x, guard.y, seg.tipX + 1, seg.tipY + 1, '#e2e8f0', 2);
      b.ellipse(guard.x, guard.y, 5, 3, '#eab308');
    } else if (opts.bossId === 'cookie' && !casting) {
      // 左手大木勺/汤勺（短柄锤锚点：握持点在底端 5%，绕手旋转）
      const seg = computeVerticalWeaponFromHand(offX, 58 + wy, 30, Math.round(cos * 3), 'mace');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#92400e', 2);
      b.ellipse(seg.tipX, seg.tipY - 2, 4.5, 5.5, '#b45309');
      b.ellipse(seg.tipX - 1, seg.tipY - 3, 2.5, 3.2, '#d97706');
    } else if (opts.bossId === 'vanessa') {
      // 左手副弯月淬毒匕首（短柄匕首锚点：握持点在底端 5%，绕手旋转）
      const vx = casting ? frontCastX + 5 : offX;
      const vy = casting ? 48 + bob : 55 + wy;
      const seg = computeVerticalWeaponFromHand(vx, vy, 22, casting ? -14 : -6, 'dagger', 18);
      const guard = seg.at(0.14);
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#64748b', 3);
      b.line(guard.x, guard.y, seg.tipX, seg.tipY, '#e2e8f0', 1);
      b.rect(seg.tipX - 1, seg.tipY, 3, 3, '#4ade80');
      b.rect(guard.x - 3, guard.y, 6, 2, '#f59e0b');
      b.rect(vx - 1, vy + 5, 2, 5, '#7f1d1d');
    }
  };

  const isFrontCastBoss =
    casting &&
    (opts.bossId === 'glubtok' ||
      opts.bossId === 'helix' ||
      opts.bossId === 'cookie' ||
      opts.bossId === 'vanessa');
  const isMainFront = isFrontCastBoss ? frontCastFront : mainFront;

  if (!isMainFront) drawMainWpn();
  if (!offFront) drawOffWpn();
  if (!cloakFront) drawCloakOrBackpack();
  drawBodyAndHead();
  if (cloakFront) drawCloakOrBackpack();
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

/** 渲染死亡矿井 6 种召唤 Add 与迷宫小怪（64×76 精雕像素） */
export function renderDmAddPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: { addId: DmAddId; rad: number; timeMs: number; scale?: number }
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
    namespace: 'dm_add',
    modelId: opts.addId,
    modelVersion: 'dm-add-v1',
    variantKey: `y:${yawBucket}`,
    yawBucket,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const timeMs = bTimeMs;
      const bob = Math.round(Math.sin(timeMs * 0.008) * 1.5);
      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const octx = out.getContext('2d')!;
      octx.imageSmoothingEnabled = false;

      const sb = makePixBuf(W, H);
      sb.ellipse(midX, 67, 15, 4.5, 'rgba(0,0,0,0.35)');
      octx.drawImage(sb.canvas, 0, 0);

      const b = makePixBuf(W, H);
      const ex = pose.eyeBiasX * 0.85;

  if (opts.addId === 'molten_slag') {
    // 熔渣（黑曜石龟裂岩壳 + 翻涌橙红熔岩核心 + 熔岩脉络、上下弹跳运动与飞溅火星）
    const bounceCycle = (opts.timeMs * 0.0065) % (Math.PI * 2);
    const bounceWave = Math.sin(bounceCycle);
    const slagBounceY = Math.round(Math.abs(bounceWave) * 5.5);
    const slagSquash = Math.round(Math.cos(bounceCycle) * 2.2);
    const squish = Math.round(Math.sin(opts.timeMs * 0.01) * 1.5) + slagSquash * 0.6;
    const sway = Math.round(Math.sin(opts.timeMs * 0.014) * 2.4);
    const sBob = bob - slagBounceY;
    b.ellipse(midX, 49 + sBob, 16.5 + squish, 14 - squish, '#1c1917');
    b.ellipse(midX, 48 + sBob, 13.5, 11.5, '#b91c1c');
    b.ellipse(midX - 2, 47 + sBob, 9.5 + squish * 0.6, 7.8, '#f97316');
    b.ellipse(midX - 2, 46 + sBob, 5.2, 4.2, '#fef08a');
    b.px(midX - 2, 46 + sBob, '#ffffff');
    // 岩壳块面、棱角高光与亮橙/金黄熔岩裂隙
    b.rect(midX - 12, 41 + sBob, 6, 5, '#292524');
    b.px(midX - 11, 41 + sBob, '#57534e');
    b.px(midX - 10, 42 + sBob, '#a8a29e');
    b.px(midX - 7, 44 + sBob, '#fb923c');
    b.px(midX - 6, 43 + sBob, '#fde047');
    b.rect(midX + 6, 48 + sBob, 6, 5, '#292524');
    b.px(midX + 7, 48 + sBob, '#57534e');
    b.px(midX + 10, 49 + sBob, '#78716c');
    b.px(midX + 6, 50 + sBob, '#f97316');
    b.px(midX + 5, 49 + sBob, '#fde047');
    b.rect(midX - 3, 55 + sBob, 7, 4, '#44403c');
    b.hline(midX - 2, midX + 3, 55 + sBob, '#78716c');
    b.px(midX, 56 + sBob, '#fb923c');
    if (pose.faceAlpha > 0.1) {
      b.rect(midX - 5 + ex, 43 + sBob, 3, 2, '#ffffff');
      b.rect(midX + 2 + ex, 43 + sBob, 3, 2, '#ffffff');
      b.px(midX - 4 + ex, 43 + sBob, '#fde047');
      b.px(midX + 3 + ex, 43 + sBob, '#fde047');
      b.px(midX - 1 + ex, 45 + sBob, '#991b1b');
    }
    const rise = Math.floor((opts.timeMs / 85) % 13);
    const sparkHop1 = Math.round(Math.abs(Math.sin(opts.timeMs * 0.018)) * 3.5);
    const sparkHop2 = Math.round(Math.abs(Math.cos(opts.timeMs * 0.021)) * 3.5);
    b.rect(midX - 5 + sway, 32 - rise + sBob - sparkHop1, 2, 2, '#fb923c');
    b.px(midX - 4 + sway, 31 - rise + sBob - sparkHop1, '#fef08a');
    b.px(midX + 5 - sway, 30 - ((rise + 6) % 13) + sBob - sparkHop2, '#fef08a');
    b.px(midX + 1, 34 - ((rise + 10) % 13) + sBob - sparkHop1, '#f97316');
  } else if (opts.addId === 'vapor') {
    // 高压沸腾蒸汽元素（上下弹跳浮动 + 旋涡云团 + 黄铜护腕 + 喷气水汽纹与电蓝怒眼）
    const steamHopCycle = (opts.timeMs * 0.007) % (Math.PI * 2);
    const steamBounceY = Math.round(Math.abs(Math.sin(steamHopCycle)) * 6);
    const steamStretchY = Math.round(Math.sin(steamHopCycle) * 2.2);
    const sway = Math.round(Math.sin(opts.timeMs * 0.012) * 2.4);
    const puff = Math.round(Math.cos(opts.timeMs * 0.016) * 1.4);
    const vBob = bob - steamBounceY;
    b.ellipse(midX + sway, 46 + vBob, 14.5 + puff, 15.5 + steamStretchY * 0.6, '#0284c7');
    b.ellipse(midX - 3 + sway, 42 + vBob, 11.5, 11.5 + steamStretchY * 0.5, '#38bdf8');
    b.ellipse(midX + 4 + sway, 50 + vBob, 9.5 + puff, 8.2, '#bae6fd');
    b.ellipse(midX + sway, 37 + vBob - steamStretchY * 0.5, 7.5, 6.2, '#f0f9ff');
    b.px(midX - 6 + sway, 46 + vBob, '#e0f2fe');
    b.px(midX + 6 + sway, 43 + vBob, '#0369a1');
    b.px(midX - 2 + sway, 52 + vBob, '#7dd3fc');
    b.px(midX + 5 + sway, 47 + vBob, '#ffffff');
    // 左右黄铜护腕、铆钉高光与泄压气团
    const cuffBounce = Math.round(Math.cos(steamHopCycle) * 2);
    b.rect(midX - 15 + sway, 44 + vBob + cuffBounce, 4, 5, '#b45309');
    b.px(midX - 14 + sway, 44 + vBob + cuffBounce, '#fbbf24');
    b.px(midX - 14 + sway, 47 + vBob + cuffBounce, '#fef08a');
    b.rect(midX + 11 + sway, 44 + vBob - cuffBounce, 4, 5, '#b45309');
    b.px(midX + 12 + sway, 44 + vBob - cuffBounce, '#fbbf24');
    b.px(midX + 12 + sway, 47 + vBob - cuffBounce, '#fef08a');
    if (pose.faceAlpha > 0.1) {
      b.hline(midX - 6 + ex + sway, midX - 2 + ex + sway, 36 + vBob, '#0369a1');
      b.hline(midX + 2 + ex + sway, midX + 6 + ex + sway, 36 + vBob, '#0369a1');
      b.rect(midX - 5 + ex + sway, 38 + vBob, 3, 2, '#1e3a8a');
      b.rect(midX + 2 + ex + sway, 38 + vBob, 3, 2, '#1e3a8a');
      b.px(midX - 4 + ex + sway, 38 + vBob, '#ffffff');
      b.px(midX + 3 + ex + sway, 38 + vBob, '#ffffff');
      b.px(midX + ex + sway, 41 + vBob, '#0284c7');
    }
    const jet = Math.floor((opts.timeMs / 95) % 10);
    const vapHop1 = Math.round(Math.abs(Math.sin(opts.timeMs * 0.019)) * 4);
    const vapHop2 = Math.round(Math.abs(Math.cos(opts.timeMs * 0.022)) * 4);
    b.px(midX - 9 + sway, 30 - jet + vBob - vapHop1, '#e0f2fe');
    b.px(midX + 8 - sway, 29 - ((jet + 5) % 10) + vBob - vapHop2, '#ffffff');
  } else if (opts.addId === 'oaf') {
    // 笨拙木虱（憨直独眼/狂躁食人魔苦力 · 腹部疤痕、狰狞表情、脚踝扎带与钉刺重木棒 · 腿脚交替迈步走动动画）
    const walkPhase = opts.timeMs * 0.011;
    const stride = Math.sin(walkPhase);
    const liftL = Math.max(0, Math.sin(walkPhase));
    const liftR = Math.max(0, -Math.sin(walkPhase));
    const stepShiftL = Math.round(stride * 3.5);
    const stepShiftR = Math.round(-stride * 3.5);
    const stepLiftL = Math.round(liftL * 3.2);
    const stepLiftR = Math.round(liftR * 3.2);
    const walkBob = Math.round(Math.abs(stride) * 1.4);
    const baseY = bob - walkBob;

    const stomp = Math.round(Math.abs(Math.sin(opts.timeMs * 0.009)) * 2);
    const snarl = Math.round(Math.sin(opts.timeMs * 0.014));

    // 粗壮双腿交替迈步（前摆/后蹬位移 + 抬腿高度 + 脚踝扎带与脚趾细节）
    const lLegX = midX - 9 + stepShiftL;
    const rLegX = midX + 2 + stepShiftR;
    const lLegY = 53 + baseY - stepLiftL;
    const rLegY = 53 + baseY - stepLiftR;
    const lLegH = Math.max(8, 13 - Math.round(stepLiftL * 0.4));
    const rLegH = Math.max(8, 13 - Math.round(stepLiftR * 0.4));

    // 左腿
    b.rect(lLegX, lLegY, 7, lLegH, '#5c3a21');
    b.rect(lLegX + 1, lLegY + 1, 2, Math.max(5, lLegH - 2), '#78350f');
    b.hline(lLegX, lLegX + 6, lLegY, '#b45309');
    b.hline(lLegX, lLegX + 6, lLegY + lLegH - 5, '#3f1d0b');
    b.hline(lLegX, lLegX + 6, lLegY + lLegH - 4, '#d97706');
    b.px(lLegX + 5, lLegY + lLegH - 5, '#fef08a');
    b.px(lLegX + 1, lLegY + lLegH - 1, '#d97706');
    b.px(lLegX + 4, lLegY + lLegH - 1, '#fef08a');

    // 右腿
    b.rect(rLegX, rLegY, 7, rLegH, '#5c3a21');
    b.rect(rLegX + 1, rLegY + 1, 2, Math.max(5, rLegH - 2), '#78350f');
    b.hline(rLegX, rLegX + 6, rLegY, '#b45309');
    b.hline(rLegX, rLegX + 6, rLegY + rLegH - 5, '#3f1d0b');
    b.hline(rLegX, rLegX + 6, rLegY + rLegH - 4, '#d97706');
    b.px(rLegX + 5, rLegY + rLegH - 5, '#fef08a');
    b.px(rLegX + 1, rLegY + rLegH - 1, '#d97706');
    b.px(rLegX + 4, rLegY + rLegH - 1, '#fef08a');

    // 魁梧躯干、胸肌明暗、腹部疤痕与皮带扣
    b.ellipse(midX, 42 + baseY, 14.5 * pose.shoulderScale, 13.5, '#92400e');
    b.ellipse(midX - 2, 39 + baseY, 10, 8.5, '#b45309');
    b.px(midX - 4, 38 + baseY, '#d97706');
    b.px(midX + 5, 42 + baseY, '#78350f');
    if (pose.faceAlpha > 0.1) {
      // 单道斜向利器切割伤疤 + 翻皮边缘与渗血血痕
      b.line(midX - 5, 39 + baseY, midX + 5, 45 + baseY, '#3b0712', 1);
      b.line(midX - 5, 38 + baseY, midX + 4, 44 + baseY, '#d97706', 1);
      b.px(midX - 2, 42 + baseY, '#dc2626');
      b.px(midX + 2, 44 + baseY, '#991b1b');
      b.px(midX + 3, 45 + baseY, '#b91c1c');
    }
    b.rect(midX - 11, 47 + baseY, 22, 7, '#451a03');
    b.hline(midX - 10, midX + 10, 47 + baseY, '#d97706');
    b.rect(midX - 2, 46 + baseY, 4, 4, '#ca8a04');
    b.px(midX - 1, 47 + baseY, '#fef08a');
    // 左右双臂随步伐反向自然摆动与铁链护腕
    const lArmSwing = Math.round(-stride * 2);
    const rArmSwing = Math.round(stride * 2);
    b.rect(midX - 17, 37 + baseY + lArmSwing, 5, 11, '#92400e');
    b.px(midX - 16, 38 + baseY + lArmSwing, '#b45309');
    b.rect(midX - 17, 45 + baseY + lArmSwing, 5, 2, '#64748b');
    b.rect(midX + 12, 37 + baseY + rArmSwing, 5, 11, '#78350f');
    b.rect(midX + 12, 45 + baseY + rArmSwing, 5, 2, '#475569');
    // 食人魔头部、拧紧浓眉、铁颈环与狰狞咧牙
    b.ellipse(midX, 24 + baseY, 9.5, 8.5, '#b45309');
    b.ellipse(midX - 2, 21 + baseY, 5, 4, '#d97706');
    b.px(midX + 4, 21 + baseY, '#92400e');
    b.hline(midX - 8, midX + 8, 31 + baseY, '#64748b'); // 铁颈环
    b.px(midX - 6, 31 + baseY, '#94a3b8');
    b.px(midX - 2, 31 + baseY, '#e2e8f0');
    b.px(midX + 2, 31 + baseY, '#f8fafc');
    b.px(midX + 6, 31 + baseY, '#94a3b8');
    if (pose.faceAlpha > 0.1) {
      // 拧紧倒八字狰狞浓眉与鼻梁皱纹
      b.line(midX - 6 + ex, 19 + baseY + snarl, midX - 2 + ex, 21 + baseY, '#451a03', 1);
      b.line(midX + 6 + ex, 19 + baseY - snarl, midX + 2 + ex, 21 + baseY, '#451a03', 1);
      b.px(midX + ex, 21 + baseY, '#78350f');
      b.rect(midX - 5 + ex, 22 + baseY, 3, 2, '#fef08a');
      b.rect(midX + 2 + ex, 22 + baseY, 3, 2, '#ef4444');
      b.px(midX - 4 + ex, 22 + baseY, '#ffffff');
      b.px(midX + 3 + ex, 22 + baseY, '#fca5a5');
      // 咧开狞笑血口与交错獠牙
      b.rect(midX - 5 + ex, 26 + baseY, 10, 4, '#450a0a');
      b.hline(midX - 5 + ex, midX + 4 + ex, 26 + baseY, '#dc2626');
      b.rect(midX - 4 + ex, 26 + baseY, 2, 3, '#f8fafc');
      b.px(midX - 1 + ex, 29 + baseY, '#e2e8f0');
      b.rect(midX + 2 + ex, 26 + baseY, 2, 3, '#ffffff');
      b.px(midX + 4 + ex, 29 + baseY, '#cbd5e1');
    }
    // 钉刺重木棒（握柄缠布 + 铁钉刺阵 + 棒端高光）
    const wx = Math.round(midX + cos * 6 - sin * 16);
    b.line(wx, 54 + baseY + rArmSwing, wx, 18 + baseY - stomp + rArmSwing, '#78350f', 4);
    b.line(wx - 1, 52 + baseY + rArmSwing, wx - 1, 19 + baseY - stomp + rArmSwing, '#92400e', 1);
    b.rect(wx - 2, 43 + baseY + rArmSwing, 4, 3, '#d97706');
    b.px(wx - 2, 19 + baseY - stomp + rArmSwing, '#e2e8f0');
    b.px(wx + 2, 22 + baseY - stomp + rArmSwing, '#f8fafc');
    b.px(wx - 2, 25 + baseY - stomp + rArmSwing, '#cbd5e1');
    b.px(wx + 2, 28 + baseY - stomp + rArmSwing, '#e2e8f0');
    b.px(wx - 2, 31 + baseY - stomp + rArmSwing, '#cbd5e1');
  } else if (opts.addId === 'nightmare_worgen') {
    // 狂怒梦魇狼人（狂暴混合人狼形态：佝偻宽肩、炸毛深灰/焦棕鬃毛、凸起筋络与旧抓痕、浑浊暗金兽瞳、外翻獠牙与滴落涎水、长前肢巨爪、半屈后肢肉垫与绷直炸毛狼尾）
    const slash = Math.round(Math.sin(opts.timeMs * 0.015) * 2);
    const tremor = Math.round(Math.sin(opts.timeMs * 0.048));
    const breath = Math.round(Math.sin(opts.timeMs * 0.011) * 1.4);
    const droop = 2 + Math.abs(Math.round(breath * 0.7)); // 佝偻前倾与呼吸起伏
    const tailTwitch = Math.round(Math.cos(opts.timeMs * 0.022));

    // 向后绷直、毛发炸起的蓬松粗重狼尾（先绘制在躯干后方/侧后方）
    const tailY = 47 + bob + droop + tailTwitch;
    b.line(midX - 5, tailY, midX - 18, tailY - 2 + tremor, '#451a03', 3);
    b.line(midX - 6, tailY - 1, midX - 19, tailY - 3 + tremor, '#7c7291', 1);
    for (let ti = -16; ti <= -6; ti += 2) {
      const tx = midX + ti;
      const ty = tailY - 1 + Math.round(ti * 0.12) + tremor;
      b.px(tx, ty - 2, ti % 4 === 0 ? '#a8a29e' : '#92400e');
      b.px(tx, ty + 2, '#292524');
    }
    b.px(midX - 19, tailY - 2 + tremor, '#d6d3d1');

    // 交替迈步走动的后肢与宽大脚掌（含抬脚起伏、前后摆动与厚肉垫）
    const walkCycle = (opts.timeMs * 0.0085) % (Math.PI * 2);
    const lLift = Math.max(0, Math.sin(walkCycle));
    const rLift = Math.max(0, Math.sin(walkCycle + Math.PI));
    const lStride = Math.round(Math.cos(walkCycle) * 2.4);
    const rStride = Math.round(Math.cos(walkCycle + Math.PI) * 2.4);
    const lLegX = midX - 9 + lStride;
    const rLegX = midX + 3 + rStride;
    const lLegY = 51 + bob - Math.round(lLift * 4) + (slash > 0 ? -1 : 0);
    const rLegY = 52 + bob - Math.round(rLift * 4) + (slash < 0 ? -1 : 0);
    const lLegH = Math.max(10, 13 - Math.round(lLift * 1.5));
    const rLegH = Math.max(9, 12 - Math.round(rLift * 1.5));
    b.rect(lLegX, lLegY, 6, lLegH, '#3f3a46');
    b.rect(rLegX, rLegY, 6, rLegH, '#2c2730');
    // 后肢肌肉与焦棕/深灰毛发层次
    b.rect(lLegX + 1, lLegY + 1, 2, Math.max(7, lLegH - 3), '#78350f');
    b.px(lLegX + 2, lLegY + 3, '#a8a29e');
    b.rect(rLegX + 1, rLegY + 1, 2, Math.max(6, rLegH - 3), '#57534e');
    // 宽大脚掌与厚肉垫随步态抬起/落地
    const lFootY = lLegY + lLegH - 1;
    const rFootY = rLegY + rLegH - 1;
    b.rect(lLegX - 1, lFootY, 8, 3, '#292524');
    b.hline(lLegX, lLegX + 6, lFootY + 2, '#78350f'); // 脚底厚肉垫
    b.rect(rLegX - 1, rFootY, 8, 3, '#1c1917');
    b.hline(rLegX, rLegX + 6, rFootY + 2, '#5c2d0c');
    if (lLift > 0.25) b.px(lLegX + (lStride >= 0 ? 7 : -1), lFootY + 1, '#a8a29e');
    if (rLift > 0.25) b.px(rLegX + (rStride >= 0 ? 7 : -1), rFootY + 1, '#a8a29e');

    // 高大佝偻、异常宽厚的躯干与胸廓呼吸起伏 + 凸起筋络 + 旧抓痕/撕裂淡疤
    const torsoY = 40 + bob + droop;
    const shoulderW = 13.5 * pose.shoulderScale + breath * 0.5;
    b.ellipse(midX + tremor * 0.3, torsoY, shoulderW, 12.2 + breath * 0.4, '#3f3a46');
    b.ellipse(midX - 2, torsoY - 2, shoulderW * 0.72, 8.8, '#5c534a');
    // 颈肩与背脊炸开粗硬鬃毛（深灰 + 焦棕杂乱毛刺）
    for (let mx = -12; mx <= 12; mx += 2) {
      const mSpike = ((Math.abs(mx) + 1) % 3) + (mx === 0 ? 2 : 0);
      const my = torsoY - 10 - mSpike + (mx % 4 === 0 ? tremor : 0);
      b.px(midX + mx, my, Math.abs(mx) % 4 === 0 ? '#92400e' : '#71717a');
      b.px(midX + mx, my + 1, Math.abs(mx) % 2 === 0 ? '#451a03' : '#3f3f46');
    }
    // 胸腹稍薄毛发下紧绷的肌肉轮廓、凸起筋络与旧抓痕/撕裂淡疤
    b.line(midX - 6, torsoY - 4, midX - 2, torsoY + 2, '#a8a29e', 1); // 胸肌/筋络凸起
    b.line(midX + 2, torsoY - 4, midX + 6, torsoY + 2, '#92400e', 1);
    b.line(midX - 1, torsoY - 5, midX - 1, torsoY + 5, '#292524', 1); // 腹中线沟壑
    // 旧抓痕与撕裂淡疤（浅灰白/淡肉色撕裂痕 + 暗边）
    b.line(midX - 7, torsoY + 1, midX - 2, torsoY + 5, '#d6d3d1', 1);
    b.px(midX - 6, torsoY + 2, '#fca5a5');
    b.line(midX + 2, torsoY + 2, midX + 7, torsoY + 6, '#e7e5e4', 1);
    b.px(midX + 5, torsoY + 5, '#ef4444');

    // 偏长且更强壮的前肢 + 巨大兽爪、拉长指骨与黑色弯爪如短刃
    const lArmY = 36 + bob + droop + (slash > 0 ? -2 : 0);
    const rArmY = 37 + bob + droop + (slash < 0 ? -2 : 0);
    // 左前肢（强壮肌肉、焦棕毛束与血管/筋络）
    b.rect(midX - 16, lArmY, 5, 13, '#4a4340');
    b.rect(midX - 15, lArmY + 1, 2, 11, '#92400e');
    b.px(midX - 14, lArmY + 4, '#d6d3d1'); // 前臂筋络高光
    // 左巨大兽爪与黑色弯刃爪
    b.rect(midX - 17, lArmY + 12, 6, 4, '#292524');
    b.px(midX - 17, lArmY + 16, '#09090b');
    b.px(midX - 15, lArmY + 17, '#09090b');
    b.px(midX - 13, lArmY + 16, '#09090b');
    b.px(midX - 17, lArmY + 15, '#94a3b8'); // 弯爪刃口反光

    // 右前肢
    b.rect(midX + 11, rArmY, 5, 13, '#332e36');
    b.rect(midX + 12, rArmY + 1, 2, 11, '#5c2d0c');
    b.rect(midX + 11, rArmY + 12, 6, 4, '#1c1917');
    b.px(midX + 12, rArmY + 16, '#09090b');
    b.px(midX + 14, rArmY + 17, '#09090b');
    b.px(midX + 16, rArmY + 16, '#09090b');
    b.px(midX + 16, rArmY + 15, '#94a3b8');

    // 狼首与厚重兽化颌骨（前突口鼻、炸毛脸颊、向后抿贴尖耳）
    const headY = 25 + bob + droop + tremor * 0.35;
    b.ellipse(midX, headY, 9.2, 8.2, '#4a4340');
    b.ellipse(midX - 2, headY - 2, 5.5, 4.2, '#78350f');
    // 炸开的颈侧与脸颊鬃毛
    b.px(midX - 9, headY + 1, '#92400e');
    b.px(midX + 9, headY + 1, '#71717a');
    b.px(midX - 8, headY - 3, '#a8a29e');
    b.px(midX + 8, headY - 3, '#78350f');
    // 向后抿贴、紧绷捕捉声响的尖耳
    b.line(midX - 5, headY - 6, midX - 12, headY - 9 - slash * 0.5, '#3f3a46', 2);
    b.px(midX - 12, headY - 9 - slash * 0.5, '#92400e');
    b.line(midX + 5, headY - 6, midX + 12, headY - 9 + slash * 0.5, '#2c2730', 2);
    b.px(midX + 12, headY - 9 + slash * 0.5, '#71717a');

    if (pose.faceAlpha > 0.1) {
      // 前突兽化口鼻与张开鼻翼
      b.rect(midX - 4 + ex, headY - 1, 8, 5, '#57534e');
      b.hline(midX - 3 + ex, midX + 2 + ex, headY - 1, '#a8a29e');
      b.px(midX - 2 + ex, headY, '#09090b'); // 张开鼻孔
      b.px(midX + 1 + ex, headY, '#09090b');
      b.px(midX - 2 + ex, headY - 1, '#52525b');
      // 深陷眼窝 + 浑浊暗金瞳色与充血凶光
      b.rect(midX - 6 + ex, headY - 4, 4, 3, '#18181b'); // 深陷眼窝
      b.rect(midX + 2 + ex, headY - 4, 4, 3, '#18181b');
      b.rect(midX - 5 + ex, headY - 3, 2, 2, '#a16207'); // 浑浊暗金瞳仁
      b.rect(midX + 2 + ex, headY - 3, 2, 2, '#a16207');
      b.px(midX - 5 + ex, headY - 3, '#ef4444'); // 充血红丝/凶光
      b.px(midX + 3 + ex, headY - 3, '#ef4444');
      // 厚重颌骨、外翻獠牙与顺着尖牙垂落的涎水
      b.rect(midX - 5 + ex, headY + 3, 10, 3, '#450a0a');
      b.rect(midX - 4 + ex, headY + 2, 2, 3, '#f8fafc'); // 左上外翻獠牙
      b.rect(midX + 2 + ex, headY + 2, 2, 3, '#f8fafc'); // 右上外翻獠牙
      b.px(midX - 1 + ex, headY + 5, '#e2e8f0'); // 下颌尖牙
      b.px(midX + 1 + ex, headY + 5, '#e2e8f0');
      const droolLen = 2 + Math.floor((opts.timeMs / 180) % 2);
      b.line(midX - 3 + ex, headY + 5, midX - 3 + ex, headY + 5 + droolLen, '#bae6fd', 1); // 垂落涎水
      b.px(midX + 3 + ex, headY + 5, '#e0f2fe');
    }

    // 挥动中的利爪撕裂残影/血光
    const wx = Math.round(midX + cos * 5 - sin * 14);
    b.rect(wx - 3, 44 + bob + droop + slash, 6, 7, '#991b1b');
    b.px(wx - 2, 45 + bob + droop + slash, '#ef4444');
    b.px(wx - 3, 52 + bob + droop + slash, '#09090b');
    b.px(wx, 52 + bob + droop + slash, '#09090b');
    b.px(wx + 3, 52 + bob + droop + slash, '#09090b');
    b.px(wx - 3, 53 + bob + droop + slash, '#dc2626');
  } else if (opts.addId === 'DEFIAS_MINER') {
    // 迪菲亚矿工（腿脚交替迈步走动 + 沉重铁镐挥舞劈砸 + 灰黄肤色 + 红黑面罩/破旧粗麻短衫 + 晃动矿灯帽）
    const walkCycle = opts.timeMs * 0.012;
    const walkPhase = walkCycle % (Math.PI * 2);
    const lLift = Math.max(0, Math.sin(walkPhase));
    const rLift = Math.max(0, Math.sin(walkPhase + Math.PI));
    const lStride = Math.round(Math.cos(walkPhase) * 2.6);
    const rStride = Math.round(Math.cos(walkPhase + Math.PI) * 2.6);

    // 锄头/铁镐挥舞节奏（举高后向前劈砸，而非左右摇摆）
    const pickCycle = (opts.timeMs % 820) / 820;
    const forwardThrust = Math.max(0, Math.sin(pickCycle * Math.PI * 2));
    const swing = Math.round(forwardThrust * 4.5);
    const pickAngle = 0.25 + forwardThrust * 0.72; // 从高举前倾向前劈出，固定前向挥舞方向
    const armSwing = Math.round(forwardThrust * 3.2);
    const lampSway = Math.round(Math.sin(opts.timeMs * 0.019));
    const lampGlow = Math.floor(opts.timeMs / 140) % 2;

    if (Math.abs(cos) > 0.65) {
      // 纯侧身专绘（保留原正/背面不变）：侧身迈步工靴、窄粗麻短衫、侧面矿灯帽与叼烟侧脸、朝 sd 挥劈铁镐
      const sd = cos >= 0 ? 1 : -1;
      const rearLegX = midX - sd * 2 - Math.round(lStride * 0.8);
      const frontLegX = midX + sd * 2 + Math.round(rStride * 0.8);
      b.rect(rearLegX - 2, 52 + bob - Math.round(lLift * 3), 4, 12, '#1f1d20');
      b.rect(rearLegX - 2, 61 + bob - Math.round(lLift * 3), 5, 3, '#290d03');
      b.rect(frontLegX - 2, 52 + bob - Math.round(rLift * 3), 4, 12, '#27272a');
      b.rect(frontLegX - 2, 61 + bob - Math.round(rLift * 3), 5, 3, '#3b1506');
      // 侧身破旧粗麻短衫 + 皮带与腰侧小布袋
      b.rect(midX - 5, 35 + bob, 10, 16, '#8c7a5b');
      b.rect(sd > 0 ? midX + 1 : midX - 5, 35 + bob, 4, 15, '#c7a474');
      b.px(midX + sd * 2, 39 + bob, '#991b1b');
      b.rect(midX - 5, 48 + bob, 10, 2.5, '#451a03');
      b.rect(midX - sd * 4 - 1, 50 + bob, 3, 3.5, '#a89675');
      // 侧身灰黄面孔 + 矿灯帽（油灯在额前 sd 侧） + 叼烟侧嘴
      b.ellipse(midX, 24 + bob, 7.2, 7.4, '#c7a474');
      b.rect(midX + sd * 5, 24 + bob, 2, 3, '#c7a474');
      b.ellipse(midX, 17 + bob, 8.2, 3.6, '#57534e');
      const lx = midX + sd * 3 + lampSway;
      b.rect(lx - 1, 13 + bob, 3, 3, '#b45309');
      b.px(lx, 12 + bob - lampGlow, '#fef08a');
      b.rect(midX + sd * 3, 22 + bob, 2, 2, '#09090b');
      b.px(midX + sd * 3, 22 + bob, '#f87171');
      // 叼在侧嘴的香烟与火星
      b.rect(midX + sd * 6 - (sd > 0 ? 0 : 4), 26 + bob, 4, 1.5, '#f5f5f4');
      b.px(midX + sd * 10, 26 + bob, '#fde047');
      // 侧身挥劈沉重铁镐（朝 sd 方向挥出）
      const handX = midX + sd * 7;
      const handY = 46 + bob - armSwing;
      b.line(midX, 38 + bob, handX, handY, '#c7a474', 3);
      const tipX = Math.round(handX + sd * Math.sin(pickAngle) * 20);
      const tipY = Math.round(handY - Math.cos(pickAngle) * 20 + swing * 0.5);
      b.line(handX, handY, tipX, tipY, '#5c2d0c', 2.5);
      b.line(tipX - sd * 4, tipY - 3, tipX + sd * 5, tipY + 3, '#94a3b8', 2);
      b.px(tipX + sd * 5, tipY + 3, '#ffffff');
    } else {
    // 瘦削结实双腿交替迈步走动、抬脚、前后摆动、裤腿矿灰尘土与粗皮工靴
    const lLegX = midX - 6 + lStride;
    const lLegY = 52 + bob - Math.round(lLift * 4.2);
    const lLegH = Math.max(10, 13 - Math.round(lLift * 1.5));
    const rLegX = midX + 1.5 + rStride;
    const rLegY = 52 + bob - Math.round(rLift * 4.2);
    const rLegH = Math.max(10, 13 - Math.round(rLift * 1.5));

    b.rect(lLegX, lLegY, 4.5, lLegH, '#27272a');
    b.rect(rLegX, rLegY, 4.5, rLegH, '#1f1d20');
    b.rect(lLegX + 1, lLegY + 1, 2, Math.max(6, lLegH - 3), '#57534e'); // 矿灰擦痕/尘土
    b.rect(rLegX + 0.5, rLegY + 1, 2, Math.max(6, rLegH - 3), '#44403c');
    b.rect(lLegX, lLegY + lLegH - 3, 5, 3, '#3b1506'); // 工靴
    b.rect(rLegX, rLegY + rLegH - 3, 5, 3, '#290d03');
    b.px(lLegX + 1, lLegY + lLegH - 1, '#a8a29e'); // 靴底尘土
    b.px(rLegX + 1, rLegY + rLegH - 1, '#78716c');
    if (lLift > 0.25) {
      b.px(lLegX + (lStride >= 0 ? 5 : -1), lLegY + lLegH - 2, '#d6b47c');
    }
    if (rLift > 0.25) {
      b.px(rLegX + (rStride >= 0 ? 5 : -1), rLegY + rLegH - 2, '#a8a29e');
    }

    // 躯干：破旧粗麻布短衫 + 右侧/胸侧撕裂赤膊皮肤与擦伤、油污、矿灰
    b.rect(midX - 7.5, 35 + bob, 15, 16, '#8c7a5b'); // 粗麻布底色
    b.rect(midX - 7, 35 + bob, 3, 15, '#a89675'); // 麻布高光
    b.rect(midX + 4, 35 + bob, 3.5, 15, '#57534e'); // 矿灰与油污暗影
    // 衣衫撕裂与部分赤膊露肤（灰黄劳工肤色 + 擦伤与油污斑点）
    b.rect(midX + 1, 36 + bob, 5, 7, '#c7a474'); // 撕裂露出的灰黄胸肌/肩侧
    b.px(midX + 2, 37 + bob, '#deb98a'); // 结实肌肉高光
    b.px(midX + 3, 39 + bob, '#991b1b'); // 皮肤擦伤红痕
    b.px(midX + 4, 41 + bob, '#7f1d1d'); // 擦伤暗血
    b.px(midX - 4, 40 + bob, '#1c1917'); // 油污斑块
    b.px(midX - 3, 44 + bob, '#57534e'); // 碎石划痕
    b.px(midX - 6, 46 + bob, '#292524');
    // 下摆撕裂锯齿边
    b.px(midX - 6, 51 + bob, '#78674a');
    b.px(midX - 2, 51 + bob, '#292524');
    b.px(midX + 5, 51 + bob, '#57534e');

    // 腰间破旧皮带 + 挂镐头、矿凿、粗麻绳与小布袋
    b.rect(midX - 8, 48 + bob, 16, 2.5, '#451a03');
    b.hline(midX - 7, midX + 6, 48 + bob, '#78350f');
    b.rect(midX - 1, 48 + bob, 2, 3, '#94a3b8'); // 锈蚀铁扣
    // 小布袋（左侧垂挂）
    b.rect(midX - 10, 50 + bob, 3, 3.5, '#a89675');
    b.px(midX - 9, 49.5 + bob, '#d6b47c'); // 束口麻绳
    // 粗麻绳盘绕（右侧腰间）
    b.rect(midX + 7, 49.5 + bob, 3.5, 3, '#b48a4e');
    b.px(midX + 8, 50 + bob, '#78350f');
    // 挂在腰侧的矿凿与小镐头
    b.line(midX - 7, 50 + bob, midX - 9, 55 + bob, '#94a3b8', 1); // 矿凿
    b.px(midX - 9, 55 + bob, '#e2e8f0');
    b.rect(midX + 6, 52 + bob, 3, 2, '#64748b'); // 备用小镐头
    b.px(midX + 6, 52 + bob, '#cbd5e1');

    // 瘦削结实双臂随锄头挥舞联动、擦伤与厚茧手掌
    const lArmY = 36 + bob + armSwing;
    const rArmY = 36 + bob - armSwing;
    b.rect(midX - 11.5, lArmY, 4, 11, '#c7a474'); // 左臂灰黄肤色
    b.px(midX - 10.5, lArmY + 2, '#991b1b'); // 手臂擦伤
    b.px(midX - 10.5, lArmY + 6, '#57534e'); // 矿尘
    b.rect(midX + 7.5, rArmY, 4, 11, '#a68558'); // 右臂暗影
    b.px(midX + 9, rArmY + 4, '#7f1d1d');
    // 厚茧手掌（粗糙黄褐茧皮 + 尘土）
    b.rect(midX - 12, lArmY + 11, 4.5, 3.5, '#b8925a');
    b.px(midX - 11, lArmY + 11.5, '#e5c690'); // 厚茧高光
    b.rect(midX + 7.5, rArmY + 11, 4.5, 3.5, '#9c7844');
    b.px(midX + 9, rArmY + 12, '#d6b47c');

    // 灰黄面孔、简陋矿灯帽与晃动油灯微光
    b.ellipse(midX, 24 + bob, 8.2, 7.6, '#c7a474'); // 灰黄肤色脸颊
    b.ellipse(midX - 2, 22 + bob, 4.5, 3.2, '#d6b788');
    b.px(midX + 4, 24 + bob, '#78716c'); // 脸颊矿灰
    // 简陋矿灯帽（破旧帆布/铁皮帽壳 + 晃动油灯与微光）
    b.ellipse(midX, 17 + bob, 9.2, 3.8, '#57534e');
    b.hline(midX - 7, midX + 6, 16 + bob, '#78716c');
    b.rect(midX - 2 + lampSway, 13 + bob, 4, 3, '#b45309'); // 矿灯灯罩
    b.px(midX - 1 + lampSway, 13 + bob, '#fbbf24');
    b.px(midX + lampSway, 12 + bob - lampGlow, '#fef08a'); // 晃动油灯火苗
    if (lampGlow === 1) {
      b.px(midX - 1 + lampSway, 12 + bob, '#fde047');
      b.px(midX + 1 + lampSway, 12 + bob, '#fb923c');
    }

    if (pose.faceAlpha > 0.1) {
      // 疲惫凶狠的眼睛（深陷眼窝/怨愤眉角 + 血丝/凶光）
      b.hline(midX - 5 + ex, midX - 2 + ex, 21 + bob, '#292524'); // 怨愤皱眉
      b.hline(midX + 2 + ex, midX + 5 + ex, 21 + bob, '#292524');
      b.rect(midX - 4 + ex, 22 + bob, 2.5, 2, '#09090b');
      b.rect(midX + 2 + ex, 22 + bob, 2.5, 2, '#09090b');
      b.px(midX - 4 + ex, 22 + bob, '#f87171'); // 疲惫凶狠红光
      b.px(midX + 2 + ex, 22 + bob, '#fca5a5');
      // 正常嘴角微歪叼烟（露出口鼻与歪嘴，香烟卷与火星/灰白烟丝）
      const mouthX = Math.round(midX + 1.5 + ex);
      const mouthY = 27 + bob;
      b.px(mouthX - 2, mouthY, '#7c4d32'); // 上唇/嘴角
      b.px(mouthX - 1, mouthY + 1, '#5c3420'); // 歪嘴唇线
      b.px(mouthX, mouthY, '#d9a07b'); // 嘴角肤色
      // 歪着叼在嘴角的卷烟（纸卷 + 红黄明暗交替的燃着烟头 + 跳动火星 + 飘升烟气）
      b.rect(mouthX + 1, mouthY - 1, 4, 1.6, '#f5f5f4');
      const emberPulse = Math.floor(opts.timeMs / 130) % 3;
      const tipColor = emberPulse === 0 ? '#fde047' : emberPulse === 1 ? '#facc15' : '#ef4444';
      const glowColor = emberPulse === 2 ? '#fb923c' : '#dc2626';
      b.px(mouthX + 5, mouthY - 1, tipColor); // 燃着烟头（黄亮核心与深红交替）
      b.px(mouthX + 6, mouthY - 1, glowColor); // 烟头红橙余烬边缘
      const puff = Math.floor(opts.timeMs / 140) % 5;
      const sparkX = mouthX + 5 + ((puff % 2) === 0 ? 0 : 1);
      const sparkY = mouthY - 2 - (puff % 2);
      b.px(sparkX, sparkY, puff % 2 === 0 ? '#fde047' : '#ef4444'); // 红黄交替火星
      if (puff >= 2) {
        b.px(mouthX + 6, mouthY - 2, '#f97316');
      }
      // 向上飘散并逐渐扩散的烟气像素群
      const s1y = mouthY - 2 - puff;
      const s1x = mouthX + 5 + Math.round(Math.sin(opts.timeMs * 0.008 + puff) * 1.2);
      b.px(s1x, s1y, '#e7e5e4');
      b.px(s1x + 1, s1y - 1, '#d6d3d1');
      const s2y = mouthY - 4 - ((puff + 1) % 5);
      const s2x = mouthX + 6 + Math.round(Math.cos(opts.timeMs * 0.007 + puff) * 1.5);
      b.px(s2x, s2y, '#d6d3d1');
      b.px(s2x - 1, s2y - 1, '#a8a29e');
      b.px(s2x + 1, s2y - 1, '#a8a29e');
      const s3y = mouthY - 6 - ((puff + 2) % 5);
      const s3x = mouthX + 7 + Math.round(Math.sin(opts.timeMs * 0.006) * 1.6);
      b.px(s3x, s3y, '#a8a29e');
      b.px(s3x - 1, s3y - 1, '#78716c');
    }

    // 沉重铁镐/锄头向前挥劈（柄长适度缩短，固定向前劈砸方向，不向两侧摇摆）
    const wx = Math.round(midX + cos * 5 - sin * 14);
    const gripY = 53 + bob - armSwing;
    const shaftLen = 22;
    const tipX = Math.round(wx + Math.sin(pickAngle) * shaftLen);
    const tipY = Math.round(gripY - Math.cos(pickAngle) * shaftLen + swing * 0.55);
    const perpX = Math.cos(pickAngle);
    const perpY = Math.sin(pickAngle);

    // 向前挥劈轨迹提示
    const arcCenterX = wx + 5;
    const arcCenterY = gripY - 10;
    for (let s = -2; s <= 2; s++) {
      const a = -Math.PI * 0.5 + pickAngle + s * 0.14;
      const ax = Math.round(arcCenterX + Math.cos(a) * 11);
      const ay = Math.round(arcCenterY + Math.sin(a) * 11);
      b.px(ax, ay, s === 0 ? '#fde047' : '#cbd5e1');
    }

    b.line(wx, gripY, tipX, tipY, '#5c2d0c', 2.5);
    b.line(
      Math.round(wx - perpX),
      Math.round(gripY - perpY),
      Math.round(tipX - perpX),
      Math.round(tipY - perpY),
      '#92400e',
      1
    );
    b.rect(tipX - 2, tipY - 1, 4, 3, '#64748b'); // 镐头套环
    const lPickX = Math.round(tipX - perpX * 5.5 + Math.sin(pickAngle) * 2.5);
    const lPickY = Math.round(tipY - perpY * 5.5 - Math.cos(pickAngle) * 2.5);
    const rPickX = Math.round(tipX + perpX * 6 + Math.sin(pickAngle) * 3);
    const rPickY = Math.round(tipY + perpY * 6 - Math.cos(pickAngle) * 3);
    b.line(lPickX, lPickY, tipX, tipY, '#94a3b8', 2); // 左侧镐尖
    b.line(tipX, tipY, rPickX, rPickY, '#64748b', 2); // 右侧镐刃
    b.px(lPickX, lPickY, '#f8fafc');
    b.px(rPickX, rPickY, '#cbd5e1');
    b.px(tipX, tipY, '#ffffff');
    if (forwardThrust > 0.65) {
      b.px(rPickX + 2, rPickY - 2, '#fb923c');
      b.px(rPickX + 3, rPickY + 1, '#fde047');
    }
    }
  } else {
    // 地精技师（绿皮大尖耳 + 蓝光焊工护目镜 + 强皮革纹理工装、金属纽扣 + 邪恶坏笑嘴脸 + 挥动重型铁锤）
    const hammer = Math.round(Math.sin(opts.timeMs * 0.014) * 2);
    const smirk = Math.round(Math.cos(opts.timeMs * 0.012));
    // 腿脚交替迈步走动动画（左右深棕皮革长靴/裤腿抬脚与前后摆动）
    const walkPhase = (opts.timeMs * 0.009) % (Math.PI * 2);
    const lLift = Math.max(0, Math.sin(walkPhase));
    const rLift = Math.max(0, Math.sin(walkPhase + Math.PI));
    const lStride = Math.round(Math.cos(walkPhase) * 2.2);
    const rStride = Math.round(Math.cos(walkPhase + Math.PI) * 2.2);
    const lBootX = midX - 6 + lStride;
    const rBootX = midX + 1 + rStride;
    const lBootY = 54 + bob - Math.round(lLift * 3.5);
    const rBootY = 54 + bob - Math.round(rLift * 3.5);
    const lBootH = Math.max(8, 11 - Math.round(lLift * 1.5));
    const rBootH = Math.max(8, 11 - Math.round(rLift * 1.5));

    b.rect(lBootX, lBootY, 5, lBootH, '#3b1506');
    b.rect(rBootX, rBootY, 5, rBootH, '#3b1506');
    b.rect(lBootX + 1, lBootY + 1, 2, Math.max(6, lBootH - 2), '#78350f');
    b.rect(rBootX + 1, rBootY + 1, 2, Math.max(6, rBootH - 2), '#78350f');
    b.px(lBootX + 1, lBootY + 2, '#b45309');
    b.px(rBootX + 1, rBootY + 2, '#b45309');
    if (lLift > 0.25) b.px(lBootX + (lStride >= 0 ? 5 : -1), lBootY + lBootH - 1, '#d97706');
    if (rLift > 0.25) b.px(rBootX + (rStride >= 0 ? 5 : -1), rBootY + rBootH - 1, '#d97706');
    // 强皮革质感上衣（多层皮革明暗、缝线纹理与双排/中线金属纽扣）
    b.rect(midX - 7, 39 + bob, 14, 15, '#7c2d12');
    b.rect(midX - 7, 39 + bob, 3, 15, '#b45309');
    b.px(midX - 6, 40 + bob, '#d97706');
    b.px(midX - 6, 45 + bob, '#d97706');
    b.rect(midX + 4, 39 + bob, 3, 15, '#431407');
    // 皮革缝线与光泽折痕
    b.hline(midX - 6, midX + 5, 42 + bob, '#9a3412');
    b.hline(midX - 6, midX + 5, 52 + bob, '#451a03');
    // 腰带与工具包
    b.hline(midX - 7, midX + 6, 48 + bob, '#ca8a04');
    b.rect(midX - 6, 49 + bob, 3, 3, '#5c2d0c');
    b.rect(midX + 3, 49 + bob, 3, 3, '#a16207');
    if (pose.faceAlpha > 0.1) {
      // 前襟金属纽扣（黄铜/亮金扣面 + 暗边）
      for (const by of [41, 44, 46]) {
        b.rect(midX - 1, by + bob, 2, 2, '#d97706');
        b.px(midX - 1, by + bob, '#fef08a');
        b.rect(midX - 3, by + bob, 1, 2, '#92400e');
        b.rect(midX + 2, by + bob, 1, 2, '#92400e');
      }
    }
    // 皮革袖套与暗影手臂
    b.rect(midX - 11, 40 + bob, 4, 9, '#7c2d12');
    b.px(midX - 10, 41 + bob, '#b45309');
    b.rect(midX + 7, 40 + bob, 4, 9, '#431407');
    // 地精尖耳
    b.line(midX - 8, 30 + bob, midX - 16, 26 + bob, '#65a30d', 2);
    b.px(midX - 15, 26 + bob, '#84cc16');
    b.px(midX - 16, 26 + bob, '#bef264');
    b.line(midX + 8, 30 + bob, midX + 16, 26 + bob, '#65a30d', 2);
    b.px(midX + 15, 26 + bob, '#84cc16');
    b.px(midX + 16, 26 + bob, '#bef264');
    // 地精头部、邪恶斜挑浓眉与护目镜
    b.ellipse(midX, 30 + bob, 8.5, 7.5, '#65a30d');
    b.ellipse(midX - 2, 27 + bob, 4, 3, '#84cc16');
    b.hline(midX - 5, midX + 5, 22 + bob, '#4d7c0f');
    if (pose.faceAlpha > 0.1) {
      // 邪恶上挑恶眉
      b.line(midX - 6 + ex, 25 + bob, midX - 2 + ex, 26 + bob, '#1a2e05', 1);
      b.line(midX + 6 + ex, 25 + bob, midX + 2 + ex, 26 + bob, '#1a2e05', 1);
      // 焊工护目镜与蓝光镜片
      b.rect(midX - 6 + ex, 27 + bob, 5, 4, '#ca8a04');
      b.rect(midX + 1 + ex, 27 + bob, 5, 4, '#ca8a04');
      b.hline(midX - 6 + ex, midX + 6 + ex, 27 + bob, '#facc15');
      b.rect(midX - 5 + ex, 28 + bob, 3, 2, '#38bdf8');
      b.rect(midX + 2 + ex, 28 + bob, 3, 2, '#38bdf8');
      b.px(midX - 4 + ex, 28 + bob, '#ffffff');
      b.px(midX + 3 + ex, 28 + bob, '#ffffff');
      // 邪恶歪嘴坏笑 + 尖牙
      b.rect(midX - 4 + ex, 32 + bob, 8, 2, '#450a0a');
      b.line(midX - 4 + ex, 33 + bob, midX + 4 + ex, 32 + bob + smirk * 0.5, '#fca5a5', 1);
      b.px(midX - 2 + ex, 32 + bob, '#ffffff');
      b.px(midX + 2 + ex, 32 + bob, '#ffffff');
    }
    // 手持羊角/起钉锤：锤柄缩短，锤头一端方正敲击面、另一端带弧度弯钩起钉槽
    const wx = Math.round(midX + cos * 5 - sin * 13);
    const hy = 34 + bob + hammer;
    // 较短握柄（从手部约 49 向上延伸至锤头根部 hy + 2）
    b.line(wx, 49 + bob, wx, hy + 2, '#78350f', 2);
    b.line(wx - 1, 48 + bob, wx - 1, hy + 2, '#b45309', 1);
    // 锤头主体（偏左/一端方正敲击面）
    b.rect(wx - 4, hy - 1, 6, 4, '#64748b');
    b.hline(wx - 4, wx + 1, hy - 1, '#e2e8f0');
    b.rect(wx - 3, hy, 4, 2, '#94a3b8');
    b.px(wx - 3, hy, '#ffffff');
    b.rect(wx - 5, hy - 1, 2, 4, '#cbd5e1'); // 方正敲击面
    // 另一端弧度弯钩（起钉爪 + 中间 V 形起钉缺口）
    b.line(wx + 2, hy, wx + 6, hy - 2, '#94a3b8', 1);
    b.line(wx + 2, hy + 2, wx + 6, hy + 2, '#475569', 1);
    b.px(wx + 6, hy - 1, '#e2e8f0');
    b.px(wx + 7, hy, '#cbd5e1');
    b.px(wx + 5, hy, '#1e293b'); // 起钉槽凹口
    b.px(wx + 7, hy + 1, '#64748b');
  }

  const outlined = applyPixelOutline(b.canvas, '#0b0e14');
  octx.save();
  if (opts.addId === 'vapor') octx.globalAlpha = 0.86;
  octx.drawImage(outlined, 0, 0);
  octx.restore();

      return out;
    },
  });
}

/** 渲染死亡矿井 4 种特色地形与交互元素 */
export function renderDmPropPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  propId: DmPropId,
  timeMs: number,
  scale = 2.2,
  anchor: 'center' | 'bottom-center' = 'bottom-center'
) {
  const W = 80;
  const H = 64;
  const baseRowY =
    propId === 'dm_firewall'
      ? 51
      : propId === 'dm_sticky_bomb'
        ? 48
        : propId === 'dm_good_food'
          ? 39
          : 44;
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
    namespace: 'dm_prop',
    modelId: propId,
    modelVersion: 'dm-prop-v1',
    variantKey: 'prop',
    yawBucket: 0,
    animBucket,
    bucketTimeMs,
    buildSprite: (bTimeMs) => {
      const b = makePixBuf(W, H);
      const midX = 40;
      const t = (bTimeMs % 1200) / 1200;

  if (propId === 'dm_firewall') {
    // 火焰底部收紧为紧凑火舌根部与零星余烬火星，避免下半截显得臃肿
    b.ellipse(midX, 50, 10.5, 2.8, '#7f1d1d');
    b.hline(midX - 8, midX + 8, 49, '#dc2626');
    b.hline(midX - 5, midX + 5, 48.5, '#f97316');
    b.px(midX - 11, 50, '#451a03');
    b.px(midX + 11, 50, '#292524');
    b.px(midX - 4, 51, '#fb923c');
    b.px(midX + 5, 51, '#fef08a');
    const flick = Math.floor(timeMs / 95) % 2;
    const sway = Math.round(Math.sin(timeMs * 0.015) * 1.5);
    // 底部适度收拢、中段弧线内收并向顶端拉尖的火舌轮廓
    for (let fy = 0; fy < 22; fy++) {
      const y = 48 - fy - flick;
      const u = fy / 21;
      // u=0..0.24 略微鼓起，u>0.24 沿弧线向 0 收尖
      const curveFactor =
        u < 0.24
          ? Math.sqrt(Math.max(0, 1 - Math.pow((0.24 - u) / 0.24, 2) * 0.22))
          : Math.pow(1 - (u - 0.24) / 0.76, 1.5);
      const halfW = Math.max(0, Math.round(curveFactor * 9.2));
      const cx = midX + Math.round(sway * Math.pow(u, 1.25));
      if (halfW === 0) {
        b.px(cx, y, fy >= 16 ? '#fef08a' : '#f97316');
        if (fy === 21) b.px(cx, y - 1, '#ffffff');
      } else {
        b.hline(cx - halfW, cx + halfW, y, fy > 12 ? '#f97316' : '#dc2626');
        if (halfW >= 2) {
          const innerCurve = u < 0.28 ? 0.85 : Math.pow(1 - (u - 0.28) / 0.72, 1.4);
          const innerW = Math.max(1, Math.round(innerCurve * 6.0));
          b.hline(cx - innerW, cx + innerW, y, fy > 8 ? '#facc15' : '#fb923c');
        }
        if (halfW >= 2 && fy >= 2 && fy <= 14) {
          const coreCurve = u < 0.22 ? 0.9 : Math.max(0, Math.pow(1 - (u - 0.22) / 0.78, 1.55));
          const coreW = Math.round(coreCurve * 3.2);
          if (coreW > 0) {
            b.hline(cx - coreW, cx + coreW, y, '#ffffff');
          }
        }
      }
    }
    // 侧翼小火苗紧贴主火舌两侧收窄并向上拉尖
    for (let sy = 0; sy < 10; sy++) {
      const sRatio = sy / 9;
      const sCurve = sRatio < 0.25 ? 1 : Math.pow(1 - (sRatio - 0.25) / 0.75, 1.45);
      const sHalf = Math.max(0, Math.round(sCurve * 2.2));
      const ly = 47 - sy - flick;
      const lx = midX - 6 + Math.round(sway * 0.6 * sRatio);
      b.hline(lx - sHalf, lx + sHalf, ly, sy > 6 ? '#facc15' : sy > 2 ? '#f97316' : '#dc2626');
      if (sHalf === 0 && sy === 9) b.px(lx, ly - 1, '#fef08a');

      const ry = 47 - sy - flick;
      const rx = midX + 6 + Math.round(sway * 0.6 * sRatio);
      b.hline(rx - sHalf, rx + sHalf, ry, sy > 6 ? '#fde047' : sy > 2 ? '#f97316' : '#dc2626');
      if (sHalf === 0 && sy === 9) b.px(rx, ry - 1, '#fef08a');
    }
    const rise = Math.floor(t * 18);
    b.rect(midX - 9 + sway, 27 - rise, 2, 2, '#fef08a');
    b.rect(midX + 8 + sway, 24 - ((rise + 9) % 18), 2, 2, '#fb923c');
  } else if (propId === 'dm_sticky_bomb') {
    // 地面警戒虚线环（细碎点阵，不画粗长僵硬导向）
    for (let i = 0; i < 36; i++) {
      if (i % 3 === 2) continue;
      const a = (i / 36) * Math.PI * 2;
      const gx = Math.round(midX + Math.cos(a) * 29);
      const gy = Math.round(45 + Math.sin(a) * 11.5);
      b.px(gx, gy, i % 2 === 0 ? '#ef4444' : '#fca5a5');
    }
    const pulse = Math.floor(timeMs / 160) % 2;
    const hitAlpha = pulse ? 0.36 : 0.14;
    // 铁壳粘性炸弹本体（四阶明暗 + 铆钉 + 粘液底盘）
    b.ellipse(midX, 44, 10, 4, '#27272a'); // 粘液吸附座
    b.px(midX - 7, 45, '#52525b');
    b.px(midX + 6, 45, '#3f3f46');
    b.ellipse(midX, 38, 10.5, 9.5, '#18181b');
    b.ellipse(midX - 3, 35, 5, 4.2, '#52525b');
    b.px(midX - 5, 34, '#94a3b8');
    b.px(midX - 8, 40, '#71717a');
    b.px(midX + 8, 39, '#3f3f46');
    // 黄铜引信座与细弯弯曲曲导火索（短促微弯，不再粗长僵直）
    b.rect(midX - 3, 27, 6, 3, '#ca8a04');
    b.hline(midX - 2, midX + 2, 27, '#fef08a');
    b.px(midX, 25, '#d97706');
    b.px(midX + 2, 23, '#d97706');
    b.px(midX + 3, 21, '#b45309');
    b.px(midX + 5, 20, '#d97706');
    const sparkX = midX + 5;
    const sparkY = 19 - pulse;
    b.rect(sparkX - 1, sparkY - 1, 3, 3, '#f97316');
    b.px(sparkX, sparkY, '#ffffff');
    // 在炸弹本体叠加警示红闪（保留地面虚线不闪，且正常返回缓存画布，避免早退导致后续帧不绘制）
    b.ellipse(midX, 38, 10.5, 9.5, `rgba(255, 68, 68, ${hitAlpha})`);
    b.rect(midX - 3, 27, 6, 3, `rgba(255, 68, 68, ${hitAlpha})`);
    if (pulse) {
      b.px(midX + 2, 37, '#ef4444');
      b.px(midX - 1, 40, '#f87171');
    }
  } else if (propId === 'dm_good_food') {
    // 地面光圈由权威 general_ring 统一绘制（避免像素圈与光圈覆盖范围不一致）
    // 鸡腿与可乐轻微上下浮动，垂直居中对齐画布圆心 (midY = 32)
    const legBob = Math.round(Math.sin(t * Math.PI * 2) * 1.4);
    const colaBob = Math.round(Math.cos(t * Math.PI * 2 + 0.8) * 1.2);

    // 烤鸡腿（左侧：肉块 + 焦脆高光 + 骨柄与骨节）
    const legX = midX - 8;
    const legY = 32 + legBob;
    b.ellipse(legX, legY, 7.5, 5, '#9a3412');
    b.ellipse(legX - 1.5, legY - 1.2, 5.2, 3, '#ea580c');
    b.px(legX - 2.5, legY - 1.8, '#fb923c');
    b.px(legX + 1, legY, '#fde047');
    b.rect(legX + 5.8, legY - 1, 6, 2.4, '#f8fafc');
    b.ellipse(legX + 12.2, legY, 2, 2.4, '#f8fafc');
    b.px(legX + 11.8, legY - 0.8, '#e2e8f0');

    // 可乐罐/饮料杯（右侧：深棕可乐色、红色罐身/拉环与气泡）
    const colaX = midX + 8;
    const colaY = 33 + colaBob;
    b.rect(colaX - 4, colaY - 10, 8, 11, '#7f1d1d');
    b.rect(colaX - 3, colaY - 9, 2, 9, '#ef4444');
    b.rect(colaX - 3.5, colaY - 5, 7, 3, '#451a03');
    b.hline(colaX - 3, colaX + 3, colaY - 4, '#b45309');
    b.hline(colaX - 3.5, colaX + 3.5, colaY - 10.5, '#cbd5e1');
    b.px(colaX + 1, colaY - 11.5, '#f8fafc'); // 拉环高光

    const rise = Math.floor(t * 14);
    b.rect(midX - 8, 18 - rise, 2, 2, '#86efac');
    b.rect(midX + 6, 16 - ((rise + 7) % 14), 2, 2, '#fef08a');
  } else {
    // 坏食物：地面光圈由权威 general_ring 统一绘制，食物主体居中于画布圆心 (midY = 32)
    b.ellipse(midX, 36, 16, 8, '#27272a');
    b.px(midX - 9, 37, '#52525b');
    b.px(midX + 9, 37, '#3f3f46');
    b.ellipse(midX, 31, 14, 7, '#581c87');

    // 坏食物 ☠️ 液面动画波纹与扩散涟漪
    const waveA = Math.round(Math.sin(t * Math.PI * 2) * 1.4);
    const waveB = Math.round(Math.cos(t * Math.PI * 2 + 1.2) * 1.2);
    const rippleP = (t * 2) % 1;
    b.ellipse(midX + waveA * 0.5, 30 + waveB * 0.3, 11, 5, '#84cc16');
    b.ellipse(midX - waveB * 0.5, 30.5 - waveA * 0.3, 7.5, 3.2, '#a3e635');
    b.hline(midX - 8 + waveA, midX + 2 + waveA, 29.5, '#bef264');
    b.hline(midX - 2 - waveB, midX + 8 - waveB, 31.5, '#65a30d');

    const ripRx = Math.max(3, Math.round(4 + rippleP * 9));
    const ripRy = Math.max(1.5, Math.round(1.6 + rippleP * 3.2));
    for (let s = 0; s < 18; s++) {
      if (s % 3 === Math.floor(rippleP * 12) % 3) continue;
      const ang = (s / 18) * Math.PI * 2;
      b.px(
        Math.round(midX + Math.cos(ang) * ripRx),
        Math.round(30.5 + Math.sin(ang) * ripRy),
        s % 2 === 0 ? '#bef264' : '#d8b4fe'
      );
    }

    b.px(midX - 4 + waveA, 30, '#bef264');
    b.px(midX + 3 - waveB, 31, '#3f6212');
    b.line(midX + 4, 29, midX + 13, 21, '#4d7c0f', 3);
    b.px(midX + 13, 20, '#a3e635');
    const rise = Math.floor(t * 14);
    b.ellipse(midX - 5, 22 - rise, 2.5, 2.5, '#c084fc');
    b.px(midX - 6, 21 - rise, '#f3e8ff');
    b.ellipse(midX + 3, 19 - ((rise + 7) % 14), 2, 2, '#a3e635');
  }

      return applyPixelOutline(b.canvas, '#0b0e14');
    },
  });
}
