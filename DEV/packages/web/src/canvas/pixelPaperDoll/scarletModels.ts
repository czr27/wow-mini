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

export type SmBossId =
  | 'vishas'
  | 'thalnoren'
  | 'loksey'
  | 'doan'
  | 'herod'
  | 'mograine'
  | 'whitemane';

export type SmAddId =
  | 'hunting_hound'
  | 'scarlet_trainee'
  | 'SCARLET_FOOTMAN'
  | 'SCARLET_ACOLYTE'
  | 'SCARLET_CENTURION'
  | 'SCARLET_TRACKER';

export type SmPropId =
  | 'sm_arcane_ring'
  | 'sm_whirlwind_zone'
  | 'sm_banner_brazier'
  | 'sm_resurrection_beam';

export interface SmBossMeta {
  id: SmBossId;
  name: string;
  title: string;
  accent: string;
  signature: string;
}

export const SM_BOSSES_META: SmBossMeta[] = [
  {
    id: 'vishas',
    name: '审讯员韦沙斯',
    title: '一号 · 狂热拷问官',
    accent: '#c084fc',
    signature: '尖顶黑行刑兜帽 · 沾血皮围裙与绷带臂 · 锯齿刑刀与暗影铁灯笼',
  },
  {
    id: 'thalnoren',
    name: '血法师萨尔诺斯',
    title: '二号 · 亡灵烈焰法师',
    accent: '#f97316',
    signature: '青白骷髅面容与燃烧眼眶 · 焦骨法肩与残破血袍 · 黑曜石烈焰骷髅杖',
  },
  {
    id: 'loksey',
    name: '驯犬者洛克希',
    title: '三号 · 兽皮训犬猎手',
    accent: '#d97706',
    signature: '古铜独眼罩络腮胡 · 狼皮毛领猎装 · 骨柄铁棘驯犬杖与黄铜号角',
  },
  {
    id: 'doan',
    name: '奥法师杜安',
    title: '四号 · 图书馆大奥法师',
    accent: '#a855f7',
    signature: '金边红丝绒尖顶法帽与雪白长须 · 紫金星辰法袍 · 星轨杖与奥术气泡盾',
  },
  {
    id: 'herod',
    name: '赫洛德',
    title: '五号 · 血色旋风勇士',
    accent: '#ef4444',
    signature: '猩红马鬃罗马羽盔 · 非对称三尖刺独肩甲露右臂 · 双刃破坏者战斧旋风蓄力',
  },
  {
    id: 'mograine',
    name: '指挥官莫格莱尼',
    title: '六号 · 大教堂圣骑士',
    accent: '#facc15',
    signature: '金红敞面圣盔与金胡 · 鎏金白银重板甲与红十字战袍 · 炽热圣光锤与圣盾',
  },
  {
    id: 'whitemane',
    name: '大检察官怀特迈恩',
    title: '七号 · 大教堂女祭司',
    accent: '#f87171',
    signature: '标志性高耸红金法冠与雪白波浪长发 · 红白高开叉祭司礼袍 · 圣光法杖与复活光球',
  },
];

export interface SmAddMeta {
  id: SmAddId;
  name: string;
  role: string;
  accent: string;
  personality: string;
  story: string;
  signature: string;
}

export const SM_ADDS_META: SmAddMeta[] = [
  {
    id: 'hunting_hound',
    name: '血色猎犬',
    role: '洛克希召唤',
    accent: '#dc2626',
    personality: '机警敏锐、冲劲十足，服从号令却带着几分哈士奇式的野性灵动。',
    story: '由洛克希调教的哈士奇战犬，披着黑白双层厚绒毛与金红色项圈，竖起带浅棕软毛的三角耳、亮出冰蓝杏仁眼与卷翘尾毛，随主人在回廊中迅捷奔袭。',
    signature: '哈士奇黑白厚绒毛与冰蓝眼 · 金红色项圈 · 竖立三角耳与卷翘尾毛',
  },
  {
    id: 'scarlet_trainee',
    name: '血色学徒',
    role: '赫洛德召唤',
    accent: '#f87171',
    personality: '热血冲动、渴望立功，虽然经验尚浅却毫不畏缩。',
    story: '刚刚披上红白见习战衫的年轻信徒，梦想着有朝一日能像赫洛德那样在血色大军中挥舞战斧，单手持圣经随时准备冲锋。',
    signature: '灰布连体兜帽与粗亚麻袍 · 头顶圆框眼镜 · 单持圣经',
  },
  {
    id: 'SCARLET_FOOTMAN',
    name: '血色新兵',
    role: '迷宫小怪',
    accent: '#ef4444',
    personality: '纪律严明、狂热忠诚，坚信以血洗净异端便是荣耀。',
    story: '完成基础操练后编入修道院守备队的正规步兵，身披银铁盔与血色十字战袍，列阵把守着通往各座大厅的石门。',
    signature: '银铁步兵盔 · 血色十字战袍、长矛与圆盾',
  },
  {
    id: 'SCARLET_ACOLYTE',
    name: '血色僧侣',
    role: '迷宫小怪',
    accent: '#fde047',
    personality: '虔诚沉稳、言语冰冷，在圣歌低吟中为同伴灌注圣光。',
    story: '常年伏案研读教义与祈祷文的修道院神职人员，身穿红白祭司袍，手捧圣典与悬浮圣光球，用炽热圣光治愈伤兵并灼烧亵渎者。',
    signature: '红白祭司兜帽袍 · 祈祷圣典与悬浮圣光球',
  },
  {
    id: 'SCARLET_CENTURION',
    name: '血色百夫长',
    role: '血色十字军中层战场指挥官',
    accent: '#b91c1c',
    personality: '身经百战、军纪森严、言行果决杀伐果断，对血色教义绝对忠诚，统领麾下驻守防线并清剿异端，沉稳凶悍如山。',
    story: '血色十字军中层战场指挥官，身形高大魁梧、体魄健硕厚重，脸颊带浅淡刀疤，眼神锐利凌厉、沉稳威严。身着赤红银白镶边重型板甲，甲片拼接规整紧实、铆钉密布，宽大高耸的棱角肩甲镌刻简化十字军图腾并布满刀剑划痕、磕碰凹痕与干涸暗色血渍；腰束宽厚皮质战带挂制式佩剑剑鞘与军用皮囊，关节配灵活护片，头戴封闭式半覆面铁盔熏染斑驳痕迹，一手执精致血色军团长枪，一手着厚重铁护手挺拔而立。',
    signature: '高大魁梧指挥官与浅淡刀疤锐利眼眸 · 赤红银白重型板甲与十字军图腾 · 划痕凹痕与干涸暗血渍 · 宽厚战带佩剑鞘/军用皮囊与灵活护片 · 封闭半覆面铁盔与血色军团长枪/铁护手',
  },
  {
    id: 'SCARLET_TRACKER',
    name: '血色追踪者',
    role: '迷宫小怪',
    accent: '#d97706',
    personality: '冷静寡言、眼力毒辣，擅长在暗处拉弓放箭狙杀目标。',
    story: '游走于林荫回廊与高处的血色斥候，兜帽遮住了大半神情，背着红羽箭袋与猎弓，总能在敌人察觉前发出致命冷箭。',
    signature: '暗红兜帽皮甲 · 复合猎弓与红羽箭袋',
  },
];

export interface SmPropMeta {
  id: SmPropId;
  name: string;
  category: string;
  signature: string;
}

export const SM_PROPS_META: SmPropMeta[] = [
  {
    id: 'sm_arcane_ring',
    name: '奥术爆炸扩散火环',
    category: '杜安机制区',
    signature: '紫金奥术符文结界 · 脉冲扩散烈焰冲击波',
  },
  {
    id: 'sm_whirlwind_zone',
    name: '旋风斩危险路径区',
    category: '赫洛德机制区',
    signature: '高速旋切猩红刀风 · 飞溅火星与裂地尘圈',
  },
  {
    id: 'sm_banner_brazier',
    name: '血色十字旗与圣焰盆',
    category: '白石回廊地标',
    signature: '汉白玉圣焰铜盆 · 高悬金边猩红十字战旗',
  },
  {
    id: 'sm_resurrection_beam',
    name: '圣光复活光柱',
    category: '大教堂双王机制',
    signature: '地面六芒圣光阵 · 冲天金白光柱与上升光羽',
  },
];

export interface SmBossDrawOpts {
  bossId: SmBossId;
  rad: number;
  action: PixelAction;
  timeMs: number;
  layers?: Partial<PixelLayerFlags>;
  scale?: number;
}

const SM_MODEL_HASH_VERSION = 'sm-v10-mograine-arms-hands-larger-tome';

function hashModelSpec(spec: unknown): string {
  const raw = JSON.stringify(spec);
  let h = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

interface HashedSpriteEntry<T> {
  modelHash: string;
  value: T;
}

class HashedSpriteCache<T> {
  private readonly store = new Map<string, HashedSpriteEntry<T>>();
  constructor(private readonly maxEntries: number) {}

  getOrCreate(cacheKey: string, modelHash: string, create: () => T): T {
    const existing = this.store.get(cacheKey);
    if (existing) {
      if (existing.modelHash === modelHash) {
        this.store.delete(cacheKey);
        this.store.set(cacheKey, existing);
        return existing.value;
      }
      this.store.delete(cacheKey);
    }
    const value = create();
    this.store.set(cacheKey, { modelHash, value });
    if (this.store.size > this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    return value;
  }
}

const smBossSpriteCache = new HashedSpriteCache<HTMLCanvasElement>(140);
const smAddSpriteCache = new HashedSpriteCache<HTMLCanvasElement>(120);

/** 渲染血色修道院 7 位首领（88×104 高精度多阶像素纸娃娃 · 高度差异化面部/着装/武器） */
export function renderSmBossPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: SmBossDrawOpts
) {
  const meta = SM_BOSSES_META.find((m) => m.id === opts.bossId)!;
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
  const yawBucket = Math.round(((opts.rad + Math.PI) / (Math.PI * 2)) * 32) % 32;
  const animBucket =
    opts.action === 'move'
      ? Math.floor(opts.timeMs / 90) % 8
      : opts.action === 'cast'
        ? Math.floor(opts.timeMs / 100) % 8
        : Math.floor(opts.timeMs / 160) % 4;
  const layerMask = `${layers.shadow ? 1 : 0}${layers.cloak ? 1 : 0}${layers.body ? 1 : 0}${layers.head ? 1 : 0}${layers.weapon ? 1 : 0}`;
  const modelHash = hashModelSpec({
    v: SM_MODEL_HASH_VERSION,
    bossId: opts.bossId,
    action: opts.action,
    yawBucket,
    animBucket,
    layerMask,
    hitting: hitting ? 1 : 0,
  });
  const cacheKey = `${opts.bossId}|${opts.action}|y${yawBucket}|a${animBucket}|l${layerMask}|h${hitting ? 1 : 0}`;

  const out = smBossSpriteCache.getOrCreate(cacheKey, modelHash, () => {
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = W;
    spriteCanvas.height = H;
    const octx = spriteCanvas.getContext('2d')!;
    octx.imageSmoothingEnabled = false;

    if (layers.shadow) {
      const sb = makePixBuf(W, H);
      sb.ellipse(midX, 95, opts.bossId === 'herod' ? 25 : 22, 6.8, 'rgba(0,0,0,0.36)');
      octx.drawImage(sb.canvas, 0, 0);
    }

    const b = makePixBuf(W, H);
    const ex = pose.eyeBiasX * 1.12;

    const mainX = Math.round(midX + cos * 9 - sin * 23);
    const mainFront = sin * 9 + cos * 23 >= -3;
    const offX = Math.round(midX + cos * 8 + sin * 23);
    const offFront = sin * 8 - cos * 23 >= -3;
    const frontCastX = Math.round(midX + cos * 13);
    const frontCastFront = sin >= -0.25;

  const drawCloak = () => {
    if (!layers.cloak) return;
    if (opts.bossId === 'loksey') {
      // 洛克希：背部挂着灰棕毛皮披挂与箭/猎具包
      const flutter = stepPhase * 1.6;
      const topHalf = 10 * pose.shoulderScale * (1 - pose.sideFactor * 0.22);
      const botHalf = 15.5 * pose.shoulderScale * (1 - pose.sideFactor * 0.14);
      for (let y = 43; y <= 82; y++) {
        const t = (y - 43) / 39;
        const half = Math.max(5, Math.round(topHalf + (botHalf - topHalf) * t));
        const rx = Math.round(midX - cos * 5.8 * t + flutter * t);
        b.hline(rx - half, rx + half, y + bob, '#57534e');
        b.rect(rx - half + 1, y + bob, 3, 1, '#292524');
        b.rect(rx + half - 3, y + bob, 3, 1, '#292524');
        if (y % 4 === 0) b.hline(rx - half + 3, rx + half - 3, y + bob, '#78716c');
      }
      return;
    }

    const cloakMap: Record<
      Exclude<SmBossId, 'loksey'>,
      [string, string, string, string, boolean]
    > = {
      vishas: ['#2e1065', '#170733', '#581c87', '#94a3b8', false],
      thalnoren: ['#450a0a', '#1c0404', '#7f1d1d', '#f97316', true],
      doan: ['#4c1d95', '#2e1065', '#7e22ce', '#facc15', false],
      herod: ['#991b1b', '#450a0a', '#dc2626', '#f8fafc', false],
      mograine: ['#b91c1c', '#6b0f0f', '#ef4444', '#facc15', false],
      whitemane: ['#dc2626', '#7f1d1d', '#f87171', '#fde047', false],
    };

    const [cMain, cDark, cHi, cTrim, tattered] = cloakMap[opts.bossId];
    const flutter = stepPhase * 2.2;
    const sideNarrow = 1 - pose.sideFactor * 0.22;
    const topHalf = (opts.bossId === 'whitemane' ? 9.5 : 10.8) * pose.shoulderScale * sideNarrow;
    const botHalf = (opts.bossId === 'whitemane' ? 16.5 : 17.8) * pose.shoulderScale * (1 - pose.sideFactor * 0.14);

    for (let y = 43; y <= 88; y++) {
      const t = (y - 43) / 45;
      const half = Math.max(5, Math.round(topHalf + (botHalf - topHalf) * t));
      const rx = Math.round(midX - cos * 6.2 * t + flutter * t);
      if (tattered && y > 82) {
        // 血法师残破灼烧下摆
        for (let x = rx - half; x <= rx + half; x++) {
          if ((x + y) % 3 !== 0) b.px(x, y + bob, y === 88 ? '#f97316' : cMain);
        }
      } else {
        b.hline(rx - half, rx + half, y + bob, cMain);
        b.rect(rx - half + 1, y + bob, 2, 1, cDark);
        b.rect(rx + half - 2, y + bob, 2, 1, cDark);
        if (y < 84) b.rect(rx - 1, y + bob, 3, 1, cHi);
      }
    }
    if (!tattered) {
      const botX = Math.round(midX - cos * 6.2 + flutter);
      const th = Math.max(5, Math.round(botHalf) - 1);
      b.hline(botX - th, botX + th, 86 + bob, cTrim);
      b.hline(botX - th, botX + th, 87 + bob, '#fef08a');
      b.hline(botX - Math.max(4, th - 1), botX + Math.max(4, th - 1), 88 + bob, cDark);
    }

    if (isBack && (opts.bossId === 'mograine' || opts.bossId === 'whitemane' || opts.bossId === 'herod')) {
      // 血色十字军背面标志性金白十字徽记
      const emX = Math.round(midX - cos * 2.8 + flutter * 0.45);
      b.rect(emX - 1, 53 + bob, 3, 15, '#fef08a');
      b.hline(emX - 5, emX + 5, 58 + bob, '#fef08a');
      b.px(emX, 58 + bob, '#ef4444');
    }
  };

  const drawBodyAndHead = () => {
    const stride = Math.round(stepPhase * 4.2);
    const legSpread = Math.round(7.4 * (1 - pose.sideFactor * 0.6));
    const lx = midX - legSpread - 3 + Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const rx = midX + legSpread - 3 - Math.round(stride * (0.4 + pose.sideFactor * 0.6));
    const lyLift = stride > 0 ? -1 : 0;
    const ryLift = stride < 0 ? -1 : 0;

    if (opts.bossId === 'vishas') {
      // ==================== 1. 审讯员韦沙斯（尖顶黑行刑兜帽拷问官） ====================
      if (layers.body) {
        for (const [bx, lift] of [
          [lx, lyLift],
          [rx, ryLift],
        ] as const) {
          b.rect(bx, 78 + lift, 7, 14, '#18181b');
          b.rect(bx + 1, 79 + lift, 2, 12, '#3f3f46');
          b.hline(bx - 1, bx + 7, 78 + lift, '#71717a');
        }
        // 瘦长拷问官黑皮围裙 + 暗红血色短袍
        const bw = Math.round(23 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        for (let y = 60; y <= 84; y++) {
          const t = (y - 60) / 24;
          const half = Math.round((11.5 + t * 4.2) * pose.shoulderScale);
          b.hline(midX - half, midX + half, y + bob, '#450a0a');
          b.rect(midX - half, y + bob, 2, 1, '#7f1d1d');
        }
        b.rect(bLeft, 41 + bob, bw, 20, '#27272a');
        b.rect(bLeft, 41 + bob, 4, 20, '#52525b');
        b.rect(bLeft + bw - 4, 41 + bob, 4, 20, '#09090b');
        if (!isBack) {
          const fx = Math.round(midX + cos * 4);
          // 沾血黑灰皮革屠夫/拷问围裙
          b.rect(fx - 7, 45 + bob, 14, 34, '#3f3f46');
          b.rect(fx - 6, 46 + bob, 3, 32, '#52525b');
          b.rect(fx + 2, 54 + bob, 4, 5, '#991b1b'); // 血渍
          b.rect(fx - 4, 65 + bob, 5, 4, '#7f1d1d');
          // 铁链腰带与刑具环
          b.rect(bLeft - 1, 58 + bob, bw + 2, 4, '#18181b');
          for (let cx = bLeft + 1; cx < bLeft + bw - 2; cx += 4) {
            b.rect(cx, 59 + bob, 2, 2, '#cbd5e1');
          }
        }
        // 缠绕沾血亚麻绷带的双臂
        const armIn = casting ? 5 : 0;
        const lArmY = 45 + bob + (casting ? -4 : Math.round(stepPhase * 2));
        const rArmY = 45 + bob + (casting ? -4 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 6 + armIn, lArmY, 6, 14, '#d6d3d1');
        b.hline(bLeft - 6 + armIn, bLeft - 1 + armIn, lArmY + 4, '#991b1b');
        b.hline(bLeft - 6 + armIn, bLeft - 1 + armIn, lArmY + 9, '#78716c');
        b.rect(bLeft + bw - armIn, rArmY, 6, 14, '#a8a29e');
        b.hline(bLeft + bw - armIn, bLeft + bw + 5 - armIn, rArmY + 5, '#991b1b');
        // 铁钉皮肩甲
        b.ellipse(bLeft - 3, 43 + bob, 7, 4.8, '#27272a');
        b.px(bLeft - 5, 41 + bob, '#e2e8f0');
        b.ellipse(bLeft + bw + 3, 43 + bob, 7, 4.8, '#18181b');
        b.px(bLeft + bw + 5, 41 + bob, '#e2e8f0');
      }
      if (layers.head) {
        // 标志性尖顶黑行刑兜帽（完全蒙面，只露两个阴森亮白眼孔 + 额头血红十字烙印）
        b.ellipse(midX, 29 + bob, 11.5, 11.2, '#18181b');
        b.ellipse(midX - 2, 26 + bob, 7, 6.5, '#27272a');
        // 高耸弯曲尖顶帽尖
        b.rect(midX - 8, 13 + bob, 16, 10, '#18181b');
        b.rect(midX - 5, 7 + bob, 10, 7, '#27272a');
        b.rect(midX - 2 + Math.round(cos * 3), 2 + bob, 5, 6, '#18181b');
        // 垂落肩头的暗紫黑兜帽披肩领
        b.ellipse(midX, 39 + bob, 13, 4, '#27272a');
        b.hline(midX - 11, midX + 11, 40 + bob, '#991b1b');
        if (pose.faceAlpha > 0.1) {
          // 额前暗红审讯十字印
          b.rect(midX - 1 + ex, 19 + bob, 2, 5, '#dc2626');
          b.hline(midX - 3 + ex, midX + 2 + ex, 21 + bob, '#dc2626');
          // 兜帽眼洞 + 阴森亮白/紫光双眸
          b.rect(midX - 7 + ex, 26 + bob, 5, 3, '#09090b');
          b.rect(midX + 2 + ex, 26 + bob, 5, 3, '#09090b');
          b.rect(midX - 6 + ex, 27 + bob, 3, 2, casting ? '#c084fc' : '#f8fafc');
          b.rect(midX + 3 + ex, 27 + bob, 3, 2, casting ? '#c084fc' : '#f8fafc');
          // 兜帽嘴部缝合铁线
          b.hline(midX - 4 + ex, midX + 4 + ex, 34 + bob, '#52525b');
          b.px(midX - 2 + ex, 33 + bob, '#94a3b8');
          b.px(midX + 2 + ex, 33 + bob, '#94a3b8');
        }
      }
    } else if (opts.bossId === 'thalnoren') {
      // ==================== 2. 血法师萨尔诺斯（骷髅亡灵烈焰法师） ====================
      if (layers.body) {
        // 焦黑骨靴与残破血焰长袍下摆
        for (const [bx, lift] of [
          [lx, lyLift],
          [rx, ryLift],
        ] as const) {
          b.rect(bx, 81 + lift, 7, 11, '#292524');
          b.hline(bx, bx + 6, 82 + lift, '#f97316');
        }
        for (let y = 58; y <= 86; y++) {
          const t = (y - 58) / 28;
          const half = Math.round((11.5 + t * 6.5) * pose.shoulderScale);
          b.hline(midX - half, midX + half, y + bob, '#7f1d1d');
          b.rect(midX - half, y + bob, 3, 1, '#b91c1c');
          b.rect(midX + half - 3, y + bob, 3, 1, '#3b0707');
          if (!isBack && y % 5 === 0) {
            const fx = Math.round(midX + cos * 4);
            b.hline(fx - 3, fx + 3, y + bob, '#f97316');
          }
        }
        const bw = Math.round(22 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft, 41 + bob, bw, 19, '#581c1c');
        b.rect(bLeft, 41 + bob, 4, 19, '#991b1b');
        b.rect(bLeft + bw - 4, 41 + bob, 4, 19, '#2b0808');
        if (!isBack) {
          const fx = Math.round(midX + cos * 4);
          // 裸露苍白肋骨与胸前悬浮烈焰血晶
          b.hline(fx - 5, fx + 5, 45 + bob, '#cbd5e1');
          b.hline(fx - 4, fx + 4, 48 + bob, '#94a3b8');
          b.ellipse(fx, 51 + bob, 4, 4.5, '#dc2626');
          b.ellipse(fx, 51 + bob, 2.2, 2.5, '#fef08a');
        }
        // 枯骨宽袖双臂
        const armIn = casting ? 5 : 0;
        const lArmY = 45 + bob + (casting ? -4 : Math.round(stepPhase * 2));
        const rArmY = 45 + bob + (casting ? -4 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 6 + armIn, lArmY, 6, 13, '#7f1d1d');
        b.rect(bLeft - 5 + armIn, lArmY + 11, 4, 4, '#cbd5e1'); // 白骨手
        b.rect(bLeft + bw - armIn, rArmY, 6, 13, '#450a0a');
        b.rect(bLeft + bw + 1 - armIn, rArmY + 11, 4, 4, '#94a3b8');
        // 燃烧白骨尖刺法肩
        const flick = Math.floor(opts.timeMs / 95) % 2;
        for (const [sx, side] of [
          [bLeft - 4, -1],
          [bLeft + bw + 4, 1],
        ] as const) {
          b.ellipse(sx, 42 + bob, 7.5, 5.2, '#44403c');
          b.ellipse(sx, 41 + bob, 5, 3.5, '#e2e8f0');
          b.line(sx, 38 + bob, sx + side * 5, 30 - flick + bob, '#f97316', 2);
          b.px(sx + side * 5, 29 - flick + bob, '#fef08a');
        }
      }
      if (layers.head) {
        // 亡灵青白骷髅头颅 + 燃烧赤焰王冠与烈焰眼眶（极高辨识度）
        b.ellipse(midX, 26 + bob, 10.5, 10.2, '#cbd5e1');
        b.ellipse(midX - 2, 23 + bob, 6.5, 5.5, '#f1f5f9');
        b.rect(midX - 6, 33 + bob, 12, 6, '#94a3b8'); // 下颌骨
        // 头顶悬浮烈焰光环与焦黑骨冠
        const fl = Math.floor(opts.timeMs / 100) % 2;
        b.hline(midX - 9, midX + 9, 17 + bob, '#78350f');
        b.line(midX - 6, 16 + bob, midX - 8, 9 - fl + bob, '#ea580c', 2);
        b.line(midX, 15 + bob, midX, 7 + fl + bob, '#facc15', 2);
        b.line(midX + 6, 16 + bob, midX + 8, 9 - fl + bob, '#dc2626', 2);
        b.px(midX, 7 + fl + bob, '#ffffff');
        if (pose.faceAlpha > 0.1) {
          // 深黑骷髅眼眶 + 燃烧橙红鬼火瞳孔
          b.rect(midX - 7 + ex, 24 + bob, 5, 5, '#09090b');
          b.rect(midX + 2 + ex, 24 + bob, 5, 5, '#09090b');
          b.rect(midX - 5 + ex, 26 + bob, 2, 2, '#f97316');
          b.rect(midX + 4 + ex, 26 + bob, 2, 2, '#f97316');
          b.px(midX - 5 + ex, 25 + bob, '#fef08a');
          b.px(midX + 4 + ex, 25 + bob, '#fef08a');
          // 鼻洞 + 露齿骷髅牙缝
          b.rect(midX - 1 + ex, 29 + bob, 2, 3, '#1e293b');
          b.hline(midX - 5 + ex, midX + 5 + ex, 35 + bob, '#1e293b');
          for (const tx of [-4, -1, 2, 4]) {
            b.rect(midX + tx + ex, 34 + bob, 2, 3, '#f8fafc');
          }
        }
      }
    } else if (opts.bossId === 'loksey') {
      // ==================== 3. 驯犬者洛克希（独眼狼皮猎手） ====================
      if (layers.body) {
        // 粗犷厚重猎人绑带皮靴
        for (const [bx, lift] of [
          [lx, lyLift],
          [rx, ryLift],
        ] as const) {
          b.rect(bx, 77 + lift, 8, 15, '#451a03');
          b.rect(bx + 1, 78 + lift, 3, 13, '#78350f');
          b.hline(bx - 1, bx + 8, 77 + lift, '#a8a29e'); // 毛边靴口
          b.hline(bx, bx + 7, 84 + lift, '#b45309');
        }
        // 厚实兽皮猎装胸甲 + 血色暗红战裙
        const bw = Math.round(28 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft + 1, 61 + bob, bw - 2, 17, '#7f1d1d');
        b.rect(bLeft + 2, 61 + bob, 4, 16, '#991b1b');
        b.rect(bLeft, 41 + bob, bw, 21, '#78350f');
        b.rect(bLeft, 41 + bob, 5, 21, '#92400e');
        b.rect(bLeft + bw - 5, 41 + bob, 5, 21, '#451a03');
        // 宽厚灰白狼皮毛领围脖
        b.ellipse(midX, 42 + bob, bw * 0.56, 5.2, '#78716c');
        b.ellipse(midX - 2, 41 + bob, bw * 0.44, 3.2, '#d6d3d1');
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          // 斜挎猎人皮带 + 铜哨与兽牙吊坠
          b.line(bLeft + 2, 44 + bob, bLeft + bw - 3, 59 + bob, '#292524', 3);
          b.rect(fx - 2, 48 + bob, 4, 5, '#facc15');
          b.rect(bLeft - 1, 58 + bob, bw + 2, 5, '#292524');
          b.hline(bLeft, bLeft + bw - 1, 58 + bob, '#d97706');
          b.rect(fx - 3, 58 + bob, 6, 5, '#dc2626');
          b.px(fx, 60 + bob, '#fef08a');
        }
        // 健壮古铜双臂与皮护腕
        const lArmY = 45 + bob + (casting ? -6 : Math.round(stepPhase * 2));
        const rArmY = 45 + bob + (casting ? -8 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 7, lArmY, 7, 14, '#c4835a');
        b.rect(bLeft - 7, lArmY + 8, 7, 5, '#451a03');
        b.rect(bLeft + bw, rArmY, 7, 14, '#9a603e');
        b.rect(bLeft + bw, rArmY + 8, 7, 5, '#292524');
        // 左肩狼头毛皮肩甲 + 右肩铆钉铁皮护肩
        b.ellipse(bLeft - 4, 42 + bob, 9.5, 6.2, '#57534e');
        b.ellipse(bLeft - 5, 40 + bob, 6.5, 4, '#a8a29e');
        b.px(bLeft - 8, 41 + bob, '#ef4444'); // 狼头标本红眼
        b.ellipse(bLeft + bw + 4, 43 + bob, 7.5, 5.2, '#78350f');
        b.hline(bLeft + bw + 1, bLeft + bw + 7, 42 + bob, '#d97706');
      }
      if (layers.head) {
        // 露脸硬汉中年猎手：古铜暖肤、短寸褐发、暗红血色额带、左眼黑独眼罩、粗犷络腮胡
        b.ellipse(midX, 27 + bob, 11, 10.5, '#d6996e');
        b.ellipse(midX - 2, 24 + bob, 6.5, 5.5, '#e8b38c');
        // 短寸褐发与暗红血色额带
        b.ellipse(midX, 17 + bob, 11.2, 5.2, '#5c3a1e');
        b.hline(midX - 7, midX + 7, 15 + bob, '#854d27');
        b.rect(midX - 11, 20 + bob, 22, 3, '#b91c1c');
        b.hline(midX - 10, midX + 10, 20 + bob, '#ef4444');
        if (pose.faceAlpha > 0.1) {
          // 粗黑左眼独眼罩斜带 + 锐利右眼
          b.line(midX - 9 + ex, 22 + bob, midX + 8 + ex, 28 + bob, '#18181b', 1);
          b.rect(midX - 7 + ex, 23 + bob, 5, 5, '#09090b');
          b.rect(midX + 2 + ex, 24 + bob, 4, 3, '#09090b');
          b.rect(midX + 3 + ex, 25 + bob, 2, 2, '#facc15');
          // 浓密棕色络腮胡与硬朗鼻梁
          b.ellipse(midX + ex * 0.7, 34 + bob, 9.5, 5.2, '#451a03');
          b.ellipse(midX + ex * 0.7, 33 + bob, 7.5, 3.2, '#78350f');
          b.hline(midX - 3 + ex, midX + 3 + ex, 33 + bob, '#b87660');
        } else {
          b.ellipse(midX, 26 + bob, 11.2, 10, '#5c3a1e');
          b.rect(midX - 11, 20 + bob, 22, 3, '#b91c1c');
        }
      }
    } else if (opts.bossId === 'doan') {
      // ==================== 4. 奥法师杜安（白胡子紫红尖顶大奥法师） ====================
      if (layers.body) {
        // 华丽血红紫金长法袍（直垂脚踝，完全覆盖靴筒，带金色星辰刺绣）
        for (let y = 56; y <= 90; y++) {
          const t = (y - 56) / 34;
          const half = Math.round((12 + t * 7.2) * pose.shoulderScale);
          b.hline(midX - half, midX + half, y + bob, '#881337');
          b.rect(midX - half, y + bob, 3, 1, '#be123c');
          b.rect(midX + half - 3, y + bob, 4, 1, '#4c0519');
          if (!isBack) {
            const fx = Math.round(midX + cos * 5);
            b.rect(fx - 4, y + bob, 8, 1, '#4c1d95');
            b.rect(fx - 4, y + bob, 1, 1, '#facc15');
            b.rect(fx + 3, y + bob, 1, 1, '#facc15');
            if (y % 6 === 0) b.px(fx, y + bob, '#38bdf8');
          }
        }
        const skH = Math.round(18.5 * pose.shoulderScale);
        b.hline(midX - skH, midX + skH, 88 + bob, '#facc15');
        b.hline(midX - skH, midX + skH, 89 + bob, '#4c1d95');

        const bw = Math.round(24 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft, 41 + bob, bw, 18, '#9f1239');
        b.rect(bLeft, 41 + bob, 4, 18, '#e11d48');
        b.rect(bLeft + bw - 5, 41 + bob, 5, 18, '#4c0519');
        b.rect(bLeft - 1, 55 + bob, bw + 2, 4, '#4c1d95');
        b.hline(bLeft, bLeft + bw - 1, 55 + bob, '#fde047');

        // 宽大垂坠法师袖袍
        const armIn = casting ? 5 : 0;
        const lArmY = 45 + bob + (casting ? -4 : Math.round(stepPhase * 2));
        const rArmY = 45 + bob + (casting ? -4 : -Math.round(stepPhase * 2));
        b.rect(bLeft - 7 + armIn, lArmY, 7, 15, '#881337');
        b.hline(bLeft - 7 + armIn, bLeft - 1 + armIn, lArmY + 13, '#facc15');
        b.rect(bLeft + bw - armIn, rArmY, 7, 15, '#581c24');
        b.hline(bLeft + bw - armIn, bLeft + bw + 6 - armIn, rArmY + 13, '#facc15');
        // 紫金奥术环浮雕法肩
        for (const sx of [bLeft - 3, bLeft + bw + 3]) {
          b.ellipse(sx, 43 + bob, 8.2, 5.5, '#4c1d95');
          b.ellipse(sx, 42 + bob, 5.8, 3.6, '#7e22ce');
          b.ellipse(sx, 41 + bob, 2.5, 2, '#facc15');
        }
      }
      if (layers.head) {
        // 年迈睿智大奥法师：暖白面庞 + 飘逸及胸雪白长须 + 高耸金边红丝绒大法师帽
        b.ellipse(midX, 27 + bob, 10.5, 10, '#f3cfb0');
        if (pose.faceAlpha > 0.1) {
          // 浓密白眉与奥术紫蓝发光双眼
          b.hline(midX - 7 + ex, midX - 2 + ex, 22 + bob, '#f8fafc');
          b.hline(midX + 2 + ex, midX + 7 + ex, 22 + bob, '#f8fafc');
          b.rect(midX - 6 + ex, 24 + bob, 4, 3, '#1e1b4b');
          b.rect(midX + 2 + ex, 24 + bob, 4, 3, '#1e1b4b');
          b.rect(midX - 5 + ex, 25 + bob, 2, 2, '#c084fc');
          b.rect(midX + 3 + ex, 25 + bob, 2, 2, '#c084fc');
          // 飘逸雪白大胡子（垂至胸口，随时间左右轻微甩动，胡梢摆动略滞后）
          const beardSwayBase = Math.sin(opts.timeMs * 0.0068) * 1.45;
          const beardSwayTip = Math.sin(opts.timeMs * 0.0068 - 0.55) * 2.2;
          const beardCenterX = midX + ex * 0.7;
          b.ellipse(beardCenterX + beardSwayBase * 0.55, 36 + bob, 8.5, 6.5, '#e2e8f0');
          b.ellipse(beardCenterX + beardSwayBase, 42 + bob, 5.5, 6.5, '#f8fafc');
          b.rect(Math.round(beardCenterX - 2 + beardSwayTip), 46 + bob, 4, 5, '#cbd5e1');
        } else {
          b.ellipse(midX, 27 + bob, 11, 10, '#e2e8f0');
        }
        // 高耸宽檐红丝绒大法师尖顶帽（金星帽带）
        const brimW = Math.round(20 * (1 - pose.sideFactor * 0.14));
        b.ellipse(midX, 18 + bob, brimW, 4.8, '#881337');
        b.hline(midX - brimW + 2, midX + brimW - 2, 18 + bob, '#facc15');
        b.rect(midX - 10, 10 + bob, 20, 8, '#9f1239');
        b.hline(midX - 9, midX + 9, 15 + bob, '#4c1d95');
        b.px(midX + Math.round(cos * 3), 15 + bob, '#fef08a');
        b.rect(midX - 6, 5 + bob, 12, 6, '#be123c');
        b.rect(midX - 2 + Math.round(cos * 3), 1 + bob, 6, 5, '#881337');
      }
    } else if (opts.bossId === 'herod') {
      // ==================== 5. 赫洛德（血色旋风勇士 · 经典非对称独肩甲 + 罗马红羽盔） ====================
      if (layers.body) {
        // 银铁重战靴 + 红皮护膝
        for (const [bx, lift] of [
          [lx - 1, lyLift],
          [rx, ryLift],
        ] as const) {
          b.rect(bx, 76 + lift, 9, 16, '#475569');
          b.rect(bx + 1, 77 + lift, 3, 14, '#cbd5e1');
          b.rect(bx + 6, 77 + lift, 3, 14, '#1e293b');
          b.rect(bx - 1, 75 + lift, 11, 4, '#b91c1c');
          b.hline(bx, bx + 8, 75 + lift, '#eab308');
        }
        // 极其魁梧的重甲躯干（白底血红十字战袍 + 铆钉重皮腰带）
        const bw = Math.round(32 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft, 60 + bob, bw, 17, '#7f1d1d');
        b.rect(bLeft, 40 + bob, bw, 21, '#64748b');
        b.rect(bLeft, 40 + bob, 5, 21, '#cbd5e1');
        b.rect(bLeft + bw - 5, 40 + bob, 5, 21, '#334155');
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          // 白底血色十字军战袍前片
          b.rect(fx - 7, 42 + bob, 14, 34, '#f1f5f9');
          b.rect(fx - 7, 42 + bob, 1, 34, '#b91c1c');
          b.rect(fx + 6, 42 + bob, 1, 34, '#b91c1c');
          b.rect(fx - 2, 45 + bob, 4, 14, '#dc2626');
          b.hline(fx - 5, fx + 5, 49 + bob, '#dc2626');
          // 厚重铁铆钉红皮腰带
          b.rect(bLeft - 1, 57 + bob, bw + 2, 5, '#450a0a');
          b.hline(bLeft, bLeft + bw - 1, 57 + bob, '#f59e0b');
          b.rect(fx - 3, 57 + bob, 6, 5, '#eab308');
        }
        // 非对称双臂：右臂重锁铁护臂，左臂裸露健壮肌肉 + 红铁护腕（肩甲换至右侧肩膀）
        const lArmY = 44 + bob + (casting ? -6 : Math.round(stepPhase * 2));
        const rArmY = 44 + bob + (casting ? -8 : -Math.round(stepPhase * 2));
        // 左臂强壮暖肤肌肉臂 + 红铁护腕
        b.rect(bLeft - 8, lArmY, 8, 15, '#d6996e');
        b.rect(bLeft - 7, lArmY + 1, 3, 8, '#ebb48c');
        b.rect(bLeft - 8, lArmY + 9, 8, 5, '#991b1b');
        b.hline(bLeft - 8, bLeft - 1, lArmY + 9, '#facc15');
        // 右臂重锁铁护臂
        b.rect(bLeft + bw, rArmY, 8, 15, '#64748b');
        b.rect(bLeft + bw + 1, rArmY + 1, 3, 13, '#cbd5e1');
        b.rect(bLeft + bw, rArmY + 10, 8, 4, '#b91c1c');
        // 经典“赫洛德的护肩”：右侧巨大红银三尖刺独肩甲，左侧无大肩甲！
        const rs = 1 + cos * 0.16;
        const rShoulderCx = bLeft + bw + 5;
        b.ellipse(rShoulderCx, 41 + bob, 11.5 * rs, 8.2, '#475569');
        b.ellipse(rShoulderCx, 40 + bob, 9.2 * rs, 6.2, '#cbd5e1');
        b.ellipse(rShoulderCx, 39 + bob, 6.2 * rs, 3.8, '#dc2626');
        // 三根醒目银钢长尖刺
        b.line(rShoulderCx - 3, 36 + bob, rShoulderCx - 8, 25 + bob, '#cbd5e1', 2);
        b.line(rShoulderCx + 1, 34 + bob, rShoulderCx + 2, 22 + bob, '#e2e8f0', 2);
        b.line(rShoulderCx + 5, 35 + bob, rShoulderCx + 11, 25 + bob, '#f8fafc', 2);
      }
      if (layers.head) {
        // 标志性罗马式钢盔 + 高耸猩红马鬃长羽冠（露出发怒下颌与锐眼）
        b.ellipse(midX, 27 + bob, 11.2, 10.6, '#64748b');
        b.ellipse(midX - 2, 24 + bob, 7.5, 6.2, '#cbd5e1');
        // 高耸猩红马鬃羽冠（极强剪影辨识度）
        b.rect(midX - 3, 4 + bob, 6, 13, '#dc2626');
        b.ellipse(midX - Math.round(cos * 4), 7 + bob, 11, 5.5, '#b91c1c');
        b.ellipse(midX - Math.round(cos * 4) - 2, 6 + bob, 7.5, 3.2, '#ef4444');
        b.hline(midX - 8, midX + 8, 17 + bob, '#eab308');
        if (pose.faceAlpha > 0.1) {
          // 钢盔 T 字护鼻颊甲 + 露出刚毅下巴与怒目
          b.rect(midX - 7 + ex, 24 + bob, 14, 11, '#d6996e');
          b.rect(midX - 1 + ex, 21 + bob, 3, 9, '#94a3b8'); // 护鼻梁
          b.rect(midX - 6 + ex, 24 + bob, 4, 3, '#09090b');
          b.rect(midX + 2 + ex, 24 + bob, 4, 3, '#09090b');
          b.rect(midX - 5 + ex, 25 + bob, 2, 2, '#fef08a');
          b.rect(midX + 3 + ex, 25 + bob, 2, 2, '#fef08a');
          b.hline(midX - 4 + ex, midX + 4 + ex, 32 + bob, '#7c2d12');
        }
      }
    } else if (opts.bossId === 'mograine') {
      // ==================== 6. 血色指挥官莫格莱尼（鎏金白银圣骑士领主） ====================
      if (layers.body) {
        // 白银鎏金重板战靴
        for (const [bx, lift] of [
          [lx, lyLift],
          [rx, ryLift],
        ] as const) {
          b.rect(bx, 76 + lift, 8, 16, '#94a3b8');
          b.rect(bx + 1, 77 + lift, 3, 14, '#f8fafc');
          b.rect(bx + 6, 77 + lift, 2, 14, '#475569');
          b.hline(bx - 1, bx + 8, 76 + lift, '#f59e0b');
          b.rect(bx + 2, 82 + lift, 4, 2, '#facc15');
        }
        // 鎏金银白板甲 + 洁白红金十字长战袍
        const bw = Math.round(28 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        b.rect(bLeft, 60 + bob, bw, 17, '#cbd5e1');
        b.rect(bLeft, 40 + bob, bw, 21, '#e2e8f0');
        b.rect(bLeft, 40 + bob, 5, 21, '#ffffff');
        b.rect(bLeft + bw - 5, 40 + bob, 5, 21, '#64748b');
        if (!isBack) {
          const fx = Math.round(midX + cos * 5);
          // 洁白金边长战袍 + 醒目血红十字圣徽
          b.rect(fx - 7, 42 + bob, 14, 37, '#ffffff');
          b.rect(fx - 7, 42 + bob, 1, 37, '#f59e0b');
          b.rect(fx + 6, 42 + bob, 1, 37, '#f59e0b');
          b.rect(fx - 2, 45 + bob, 4, 15, '#dc2626');
          b.hline(fx - 5, fx + 5, 49 + bob, '#dc2626');
          b.px(fx, 49 + bob, '#fef08a');
          // 黄金圣光腰带
          b.rect(bLeft - 1, 57 + bob, bw + 2, 5, '#b45309');
          b.hline(bLeft, bLeft + bw - 1, 57 + bob, '#fde047');
          b.rect(fx - 3, 57 + bob, 6, 5, '#dc2626');
          b.px(fx, 59 + bob, '#fef08a');
        }
        // 银金重板双臂 + 连续衔接手部（施法高举战锤）
        const lArmY = 44 + bob + (casting ? -4 : Math.round(stepPhase * 2));
        const rArmY = 44 + bob + (casting ? -9 : -Math.round(stepPhase * 2));
        const lArmX = bLeft - 7;
        const rArmX = bLeft + bw;
        b.rect(lArmX, lArmY, 7, 13, '#cbd5e1');
        b.line(lArmX, lArmY, lArmX, lArmY + 12, '#f8fafc', 1);
        b.hline(lArmX, lArmX + 6, lArmY + 9, '#f59e0b');
        b.ellipse(lArmX + 3, lArmY + 14, 3.8, 3.2, '#94a3b8');
        b.ellipse(lArmX + 3, lArmY + 13.5, 2.6, 2.2, '#f5cfb2');
        b.px(lArmX + 2, lArmY + 13, '#ffffff');
        b.px(lArmX + 5, lArmY + 15, '#b87c5a');

        b.rect(rArmX, rArmY, 7, 13, '#94a3b8');
        b.line(rArmX, rArmY, rArmX, rArmY + 12, '#cbd5e1', 1);
        b.hline(rArmX, rArmX + 6, rArmY + 9, '#f59e0b');
        b.ellipse(rArmX + 3, rArmY + 14, 3.8, 3.2, '#64748b');
        b.ellipse(rArmX + 3, rArmY + 13.5, 2.6, 2.2, '#f3c6a5');
        b.px(rArmX + 2, rArmY + 13, '#ffffff');
        b.px(rArmX + 5, rArmY + 15, '#9a5d3e');
        // 对称黄金圣翼重板肩甲
        const ls = 1 - cos * 0.16;
        const rs = 1 + cos * 0.16;
        for (const [sx, sc, side] of [
          [bLeft - 4, ls, -1],
          [bLeft + bw + 4, rs, 1],
        ] as const) {
          b.ellipse(sx, 42 + bob, 9.2 * sc, 6.4, '#64748b');
          b.ellipse(sx, 41 + bob, 7.2 * sc, 4.8, '#f1f5f9');
          b.ellipse(sx, 40 + bob, 4.4 * sc, 2.5, '#f59e0b');
          // 展翼金羽饰
          b.line(sx, 38 + bob, sx + side * 7, 30 + bob, '#facc15', 2);
          b.px(sx + side * 7, 29 + bob, '#fef08a');
        }
      }
      if (layers.head) {
        // 敞面银金皇冠圣盔 + 暖肤刚毅俊容、金色短胡与圣光双眸
        b.ellipse(midX, 26 + bob, 10.8, 10.4, '#e2e8f0');
        b.ellipse(midX - 2, 23 + bob, 7, 5.5, '#ffffff');
        // 金色王冠额饰与顶脊
        b.hline(midX - 10, midX + 10, 17 + bob, '#f59e0b');
        b.rect(midX - 2, 10 + bob, 4, 8, '#facc15');
        b.rect(midX - 7, 12 + bob, 3, 5, '#eab308');
        b.rect(midX + 4, 12 + bob, 3, 5, '#eab308');
        if (pose.faceAlpha > 0.1) {
          // 敞开面甲露出椭圆暖肤脸庞与圣光双眸（无胡须）
          b.ellipse(midX + ex, 27 + bob, 7.2, 6.6, '#ebb48c');
          b.ellipse(midX - 1.5 + ex, 25 + bob, 4.4, 3.4, '#f5cfb2');
          b.hline(midX - 6 + ex, midX - 2 + ex, 22 + bob, '#b45309');
          b.hline(midX + 2 + ex, midX + 6 + ex, 22 + bob, '#b45309');
          b.rect(midX - 6 + ex, 24 + bob, 4, 3, '#1e293b');
          b.rect(midX + 2 + ex, 24 + bob, 4, 3, '#1e293b');
          b.rect(midX - 5 + ex, 25 + bob, 2, 2, '#fef08a');
          b.rect(midX + 3 + ex, 25 + bob, 2, 2, '#fef08a');
          // 指挥官莫格莱尼：时不时嘴嘟着纷纷的，像亲嘴一样（间歇嘟嘴与细碎亲吻开合节奏）
          const puckerCycle = (opts.timeMs % 4200) / 4200;
          const puckerWindow =
            puckerCycle >= 0.48 && puckerCycle <= 0.86
              ? Math.sin(((puckerCycle - 0.48) / 0.38) * Math.PI)
              : 0;
          if (puckerWindow > 0.12) {
            const kissFlutter = Math.sin(opts.timeMs * 0.036);
            const isOpenSmack = kissFlutter > 0.25;
            const puckerFwdX = Math.round(cos * 1.4);
            const puckerShiftX = Math.round(Math.sin(opts.timeMs * 0.022) * 0.8);
            const mx = Math.round(midX + ex + puckerShiftX + puckerFwdX);
            const my = 29 + bob;
            b.rect(mx - 2, my - 1, 4, 4, '#b87c5a');
            b.rect(mx - 1, my, 3, isOpenSmack ? 3 : 2, '#d48c6a');
            if (isOpenSmack) {
              b.px(mx, my + 1, '#5c2c24');
              b.px(mx + 1, my, '#f8fafc');
            } else {
              b.hline(mx - 1, mx + 1, my, '#f5cfb2');
            }
            if (puckerWindow > 0.55) {
              b.px(mx + 2, my - 1, '#fef08a');
            }
          } else {
            b.hline(midX - 3 + ex, midX + 3 + ex, 30 + bob, '#b87c5a');
          }
        }
      }
    } else {
      // ==================== 7. 大检察官怀特迈恩（红金高帽 + 雪白长发 + 红白高开叉女祭司） ====================
      if (layers.body) {
        // 黑色半透明丝袜腿部（在过膝红靴与腰裙之间，半透明透出肉色皮肤与丝袜反光）
        for (const [bx, lift] of [
          [lx + 1, lyLift],
          [rx, ryLift],
        ] as const) {
          const legTopY = 60 + bob + Math.round(lift * 0.45);
          const legBotY = 74 + lift;
          const legH = Math.max(4, legBotY - legTopY);
          b.rect(bx + 1, legTopY, 4, legH, '#eab38e');
          b.px(bx + 2, legTopY + 1, '#f5cfb2');
          for (let sy = legTopY; sy < legBotY; sy++) {
            b.rect(bx + 1, sy, 4, 1, sy % 2 === 0 ? '#18181b' : '#27272a');
            b.px(bx + 1, sy, '#3f3f46');
            if (sy % 3 === 0) {
              b.px(bx + 2, sy, '#e6b89c');
            }
          }
          // 过膝猩红金边女祭司长靴
          b.rect(bx, 74 + lift, 6, 18, '#991b1b');
          b.rect(bx + 1, 75 + lift, 2, 16, '#dc2626');
          b.hline(bx - 1, bx + 6, 74 + lift, '#facc15');
          b.rect(bx + 1, 88 + lift, 5, 4, '#450a0a');
        }
        // 全体上身协同律动 + 完整包裹不露肤 + 衣料与肤色球体阴影层次
        const bw = Math.round(20 * pose.shoulderScale);
        const bLeft = Math.round(midX - bw / 2);
        const upperWaveY = Math.sin(opts.timeMs * 0.014 + 0.35) * 1.35 + Math.cos(opts.timeMs * 0.009) * 0.55;
        const upperWaveX = Math.sin(opts.timeMs * 0.011 + 0.2) * 0.9;
        const upperShiftY = Math.round(upperWaveY);
        const upperShiftX = Math.round(upperWaveX);
        const chestLagY = Math.round(Math.sin(opts.timeMs * 0.016 + 1.05) * 0.95);
        const chestLagX = Math.round(Math.sin(opts.timeMs * 0.013 + 0.85) * 0.55);
        const torsoTop = 45 + bob + upperShiftY;
        const torsoLeft = bLeft + 1 + upperShiftX;
        const neckBridgeY = 35 + bob + upperShiftY;
        const neckBridgeX = midX + Math.round(upperShiftX * 0.65);

        // 颈部与立领无缝衔接，防止头部与躯干之间出现断层缝隙
        b.rect(neckBridgeX - 4, neckBridgeY, 8, 6, '#f3c6a5');
        b.px(neckBridgeX - 3, neckBridgeY + 1, '#f5cfb2');
        b.px(neckBridgeX + 2, neckBridgeY + 2, '#d49d7a');

        // 两侧完整闭合红白长袍裙片（不露腿侧）
        b.rect(bLeft - 2 + Math.round(upperShiftX * 0.4), 60 + bob, 6, 24, '#991b1b');
        b.rect(bLeft + bw - 4 + Math.round(upperShiftX * 0.4), 60 + bob, 6, 24, '#7f1d1d');

        // 完整覆盖的高领修道院祭司长袍躯干（从颈下衔接至腰带）
        b.rect(torsoLeft - 1, 38 + bob + upperShiftY, bw, 20, '#b91c1c');
        b.rect(torsoLeft - 1, 38 + bob + upperShiftY, 4, 20, '#dc2626');
        b.rect(torsoLeft + bw - 5, 38 + bob + upperShiftY, 4, 20, '#7f1d1d');
        // 立领与金边腰带
        b.hline(torsoLeft, torsoLeft + bw - 3, 38 + bob + upperShiftY, '#facc15');
        b.rect(bLeft - 1 + upperShiftX, 57 + bob + upperShiftY, bw + 2, 4, '#991b1b');
        b.hline(bLeft - 1 + upperShiftX, bLeft + bw + upperShiftX, 57 + bob + upperShiftY, '#facc15');

        if (!isBack) {
          const fx = Math.round(midX + cos * 4) + upperShiftX;
          const cy = 45 + bob + upperShiftY + chestLagY;
          const gx = fx + chestLagX;

          // 低胸领口露出约 1/3 球体弧面 + 深红/暖棕球面曲率阴影过渡
          b.rect(fx - 6, 38 + bob + upperShiftY, 12, 6, '#f3c6a5');
          // 球面阴影与红衣交界层次
          b.ellipse(gx - 4.2, cy + 1.0, 5.2, 4.3, '#7f1d1d');
          b.ellipse(gx + 4.2, cy + 1.0, 5.2, 4.3, '#7f1d1d');
          b.ellipse(gx - 4.2, cy + 0.1, 4.8, 3.8, '#dc2626');
          b.ellipse(gx + 4.2, cy + 0.1, 4.8, 3.8, '#dc2626');
          // 约 1/3 露出的圆润球体肤色与球面阴影
          b.ellipse(gx - 4.2, cy - 1.4, 4.2, 2.2, '#f5cfb2');
          b.ellipse(gx + 4.2, cy - 1.4, 4.2, 2.2, '#f5cfb2');
          b.px(gx - 5, cy - 2.3, '#ffffff');
          b.px(gx + 3, cy - 2.3, '#ffffff');
          b.px(gx - 6, cy - 0.8, '#d49d7a');
          b.px(gx + 5, cy - 0.8, '#d49d7a');
          // 中线过渡与球面阴影
          b.px(gx, cy - 2.2, '#b87c5a');
          b.px(gx, cy - 1.1, '#9a5d3e');
          b.px(gx, cy + 0.2, '#7f1d1d');

          // 前襟垂坠长袍球面起伏
          b.rect(fx - 2 + Math.round(upperShiftX * 0.5), 61 + bob, 4, 18, '#b91c1c');
          b.line(fx - 1 + Math.round(upperShiftX * 0.5), 61 + bob, fx - 1 + Math.round(upperShiftX * 0.5), 78 + bob, '#dc2626', 1);
          b.line(fx + 1 + Math.round(upperShiftX * 0.5), 61 + bob, fx + 1 + Math.round(upperShiftX * 0.5), 78 + bob, '#7f1d1d', 1);
        }

        // 肩膀、手臂、手无缝衔接（左右互换：右侧肩头露肤，左侧佩戴红金肩饰） + 球体阴影层次
        const armIn = casting ? 5 : 0;
        const lArmY = 44 + bob + upperShiftY + (casting ? -4 : Math.round(stepPhase * 2));
        const rArmY = 44 + bob + upperShiftY + (casting ? -4 : -Math.round(stepPhase * 2));
        const lShoulderX = bLeft - 1 + upperShiftX;
        const rShoulderX = bLeft + bw + 1 + upperShiftX;
        const lShoulderY = 42 + bob + upperShiftY;
        const rShoulderY = 42 + bob + upperShiftY;
        const lArmX = lShoulderX - 4 + armIn;
        const rArmX = rShoulderX + armIn;

        // 左侧：臂身 -> 手部连续衔接 + 左侧红金肩饰
        b.rect(lArmX, lShoulderY, 5, (lArmY + 12) - lShoulderY, '#f3c6a5');
        b.line(lArmX, lShoulderY, lArmX, lArmY + 12, '#f8fafc', 1);
        b.line(lArmX + 4, lShoulderY, lArmX + 4, lArmY + 12, '#b87c5a', 1);
        b.ellipse(lArmX + 2, lArmY + 13, 3.2, 2.8, '#f5cfb2');
        b.px(lArmX + 1, lArmY + 12, '#ffffff');
        b.px(lArmX + 4, lArmY + 14, '#9a5d3e');

        b.ellipse(bLeft - 2 + upperShiftX, 42 + bob + upperShiftY, 5.8, 4.2, '#7f1d1d');
        b.ellipse(bLeft - 2 + upperShiftX, 41 + bob + upperShiftY, 4.8, 3.2, '#b91c1c');
        b.px(bLeft - 1 + upperShiftX, 40 + bob + upperShiftY, '#facc15');

        // 右侧：肩头露肤 -> 臂身 -> 手部连续衔接（带球体阴影）
        b.ellipse(rShoulderX, rShoulderY, 5.2, 4.0, '#d49d7a');
        b.ellipse(rShoulderX, rShoulderY - 1, 4.6, 3.4, '#f5cfb2');
        b.px(rShoulderX - 2, rShoulderY - 2, '#ffffff');
        b.rect(rArmX, rShoulderY, 5, (rArmY + 12) - rShoulderY, '#f3c6a5');
        b.line(rArmX, rShoulderY, rArmX, rArmY + 12, '#f8fafc', 1);
        b.line(rArmX + 4, rShoulderY, rArmX + 4, rArmY + 12, '#b87c5a', 1);
        b.ellipse(rArmX + 2, rArmY + 13, 3.2, 2.8, '#f5cfb2');
        b.px(rArmX + 1, rArmY + 12, '#ffffff');
        b.px(rArmX + 4, rArmY + 14, '#9a5d3e');
      }
      if (layers.head) {
        // 精致暖白鹅蛋脸 + 标志性雪白波浪披肩长发 + 高耸红金血色大检察官高帽（与上身律动同步不脱节）
        const wmWaveY = Math.sin(opts.timeMs * 0.014 + 0.35) * 1.35 + Math.cos(opts.timeMs * 0.009) * 0.55;
        const wmWaveX = Math.sin(opts.timeMs * 0.011 + 0.2) * 0.9;
        const headShiftX = Math.round(wmWaveX * 0.75);
        const headShiftY = bob + Math.round(wmWaveY);
        b.ellipse(midX + headShiftX, 28 + headShiftY, 10, 10.6, '#f5cfb2');
        b.hline(midX + headShiftX - 5, midX + headShiftX + 5, 37 + headShiftY, '#d49d7a');
        // 雪白柔亮波浪长发（两侧垂至胸口，背面丰盈披散）
        b.rect(midX + headShiftX - 12, 22 + headShiftY, 4, 21, '#e2e8f0');
        b.rect(midX + headShiftX - 11, 23 + headShiftY, 2, 16, '#ffffff');
        b.rect(midX + headShiftX + 8, 22 + headShiftY, 4, 21, '#cbd5e1');
        b.rect(midX + headShiftX + 9, 23 + headShiftY, 2, 16, '#f8fafc');
        if (pose.faceAlpha > 0.1) {
          // 弯眉 + 圣光金眸 + 娇艳红唇
          b.hline(midX + headShiftX - 6 + ex, midX + headShiftX - 2 + ex, 24 + headShiftY, '#94a3b8');
          b.hline(midX + headShiftX + 2 + ex, midX + headShiftX + 6 + ex, 24 + headShiftY, '#94a3b8');
          b.rect(midX + headShiftX - 6 + ex, 26 + headShiftY, 4, 3, '#18181b');
          b.rect(midX + headShiftX + 2 + ex, 26 + headShiftY, 4, 3, '#18181b');
          b.rect(midX + headShiftX - 5 + ex, 27 + headShiftY, 2, 2, '#facc15');
          b.rect(midX + headShiftX + 3 + ex, 27 + headShiftY, 2, 2, '#facc15');
          b.px(midX + headShiftX - 5 + ex, 26 + headShiftY, '#ffffff');
          b.px(midX + headShiftX + 3 + ex, 26 + headShiftY, '#ffffff');
          b.hline(midX + headShiftX - 2 + ex, midX + headShiftX + 2 + ex, 33 + headShiftY, '#dc2626');
        } else {
          // 背面雪白及腰长发
          b.ellipse(midX + headShiftX, 27 + headShiftY, 11.5, 10, '#e2e8f0');
          b.rect(midX + headShiftX - 8, 33 + headShiftY, 16, 16, '#f1f5f9');
          b.hline(midX + headShiftX - 6, midX + headShiftX + 6, 38 + headShiftY, '#ffffff');
          b.hline(midX + headShiftX - 7, midX + headShiftX + 7, 46 + headShiftY, '#cbd5e1');
        }
        // 怀特迈恩标志性“高耸猩红金边血色法冠”（全副本辨识度最高头饰）
        b.rect(midX + headShiftX - 11, 18 + headShiftY, 22, 5, '#facc15');
        b.hline(midX + headShiftX - 10, midX + headShiftX + 10, 19 + headShiftY, '#fef08a');
        b.rect(midX + headShiftX - 10, 9 + headShiftY, 20, 10, '#dc2626');
        b.rect(midX + headShiftX - 9, 10 + headShiftY, 4, 8, '#f87171');
        b.rect(midX + headShiftX + 6, 10 + headShiftY, 4, 8, '#991b1b');
        b.rect(midX + headShiftX - 7, 4 + headShiftY, 14, 6, '#b91c1c');
        b.rect(midX + headShiftX - 3, 1 + headShiftY, 6, 4, '#dc2626');
        b.hline(midX + headShiftX - 10, midX + headShiftX + 10, 10 + headShiftY, '#facc15');
        if (!isBack) {
          // 法冠正中白色金边圣徽
          const cxHat = midX + headShiftX + Math.round(cos * 2);
          b.rect(cxHat - 1, 6 + headShiftY, 3, 10, '#fef08a');
          b.hline(cxHat - 4, cxHat + 4, 11 + headShiftY, '#fef08a');
          b.px(cxHat, 11 + headShiftY, '#ffffff');
        }
      }
    }
  };

  const drawWhitemaneCastHearts = () => {
    const fx = frontCastX;
    const fy = 45 + bob + Math.round(Math.sin(opts.timeMs * 0.012) * 1.5);
    const drawMiniHeart = (
      hx: number,
      hy: number,
      mainColor: string,
      hiColor: string,
      shadeColor: string,
      fadeRatio: number
    ) => {
      const x = Math.round(hx);
      const y = Math.round(hy);
      const keepPixel = (pxOff: number, pyOff: number, salt: number) => {
        if (fadeRatio <= 0) return true;
        const hash = Math.sin((x + pxOff) * 12.9898 + (y + pyOff) * 78.233 + salt * 37.719) * 43758.5453;
        const frac = hash - Math.floor(hash);
        return frac > fadeRatio;
      };
      const drawRectFade = (rx: number, ry: number, rw: number, rh: number, col: string, salt: number) => {
        if (fadeRatio <= 0) {
          b.rect(rx, ry, rw, rh, col);
          return;
        }
        for (let dy = 0; dy < rh; dy++) {
          for (let dx = 0; dx < rw; dx++) {
            if (keepPixel(rx + dx, ry + dy, salt + dx * 3 + dy * 7)) {
              b.px(rx + dx, ry + dy, col);
            }
          }
        }
      };
      const drawHlineFade = (x0: number, x1: number, py: number, col: string, salt: number) => {
        if (fadeRatio <= 0) {
          b.hline(x0, x1, py, col);
          return;
        }
        const start = Math.min(x0, x1);
        const end = Math.max(x0, x1);
        for (let px = start; px <= end; px++) {
          if (keepPixel(px, py, salt + px * 5)) {
            b.px(px, py, col);
          }
        }
      };
      const drawPxFade = (px: number, py: number, col: string, salt: number) => {
        if (fadeRatio <= 0 || keepPixel(px, py, salt)) {
          b.px(px, py, col);
        }
      };

      drawRectFade(x - 2, y - 2, 2, 2, mainColor, 1);
      drawRectFade(x + 1, y - 2, 2, 2, mainColor, 2);
      drawPxFade(x - 2, y - 2, hiColor, 3);
      drawHlineFade(x - 3, x + 3, y - 1, mainColor, 4);
      drawHlineFade(x - 3, x + 3, y, shadeColor, 5);
      drawHlineFade(x - 2, x + 2, y + 1, shadeColor, 6);
      drawHlineFade(x - 1, x + 1, y + 2, shadeColor, 7);
      drawPxFade(x, y + 3, hiColor, 8);
    };

    const heartCount = 5;
    for (let i = 0; i < heartCount; i++) {
      const p = (((opts.timeMs * 0.000625 + i / heartCount) % 1) + 1) % 1;
      const spreadAngle = ((i / heartCount) - 0.5) * 1.65;
      const driftX =
        (Math.sin(p * Math.PI * 2 + i * 1.3) * (3.5 + p * 7.5) +
          Math.sin(spreadAngle) * (2.5 + p * 11.5)) *
        2;
      const flyY = (-p * 24 - Math.abs(Math.sin(p * Math.PI)) * 3.5) * 2;
      const hx = fx + driftX;
      const hy = fy + flyY;
      const fadeRatio = p > 0.5 ? (p - 0.5) * 2 : 0;
      if (fadeRatio >= 1) continue;
      const paletteIdx = i % 3;
      if (paletteIdx === 0) {
        drawMiniHeart(hx, hy, '#f472b6', '#fbcfe8', '#ec4899', fadeRatio);
      } else if (paletteIdx === 1) {
        drawMiniHeart(hx, hy, '#fb7185', '#ffe4e6', '#e11d48', fadeRatio);
      } else {
        drawMiniHeart(hx, hy, '#f43f5e', '#fecdd3', '#be123c', fadeRatio);
      }
    }
  };

  const drawMainWpn = () => {
    if (!layers.weapon) return;
    const wy = bob + (casting ? -6 : 0);
    const tilt = Math.round(cos * 5 - sin * 2);

    if (opts.bossId === 'vishas') {
      if (casting) {
        // 韦沙斯施法：双手胸前凝聚暗言术：痛紫黑咒印球
        const fx = frontCastX;
        const fy = 46 + bob;
        const p = Math.round(Math.sin(opts.timeMs * 0.015) * 2);
        b.ellipse(fx, fy, 7.5 + p, 7.5 + p, '#3b0764');
        b.ellipse(fx, fy, 4.8, 4.8, '#c084fc');
        b.rect(fx - 1, fy - 1, 3, 3, '#ffffff');
      } else {
        // 右手锯齿审讯短刀（短柄匕首锚点：握持点在底端 5%，绕手旋转）
        const seg = computeVerticalWeaponFromHand(mainX, 58 + wy, 28, tilt * 1.3, 'dagger');
        const guard = seg.at(0.14);
        const mid = seg.at(0.55);
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#94a3b8', 3);
        b.px(seg.tipX, seg.tipY, '#ef4444');
        b.px(mid.x, mid.y, '#f8fafc');
        b.rect(guard.x - 4, guard.y - 1, 8, 3, '#52525b');
        b.rect(seg.baseX - 1, seg.baseY, 3, 5, '#27272a');
      }
    } else if (opts.bossId === 'thalnoren') {
      if (casting) {
        // 血法师施法：胸前双手托举烈焰新星火核 + 飞溅火刺
        const fx = frontCastX;
        const fy = 46 + bob;
        const p = Math.round(Math.sin(opts.timeMs * 0.016) * 2);
        b.ellipse(fx, fy, 8.5 + p, 8.5 + p, '#dc2626');
        b.ellipse(fx, fy, 5.5, 5.5, '#f97316');
        b.ellipse(fx, fy, 3, 3, '#fef08a');
        const a = opts.timeMs * 0.012;
        b.rect(Math.round(fx + Math.cos(a) * 11), Math.round(fy + Math.sin(a) * 9), 2, 2, '#facc15');
        b.rect(Math.round(fx - Math.cos(a) * 11), Math.round(fy - Math.sin(a) * 9), 2, 2, '#fb923c');
      } else {
        // 黑曜石烈焰骷髅法杖（长柄法杖锚点：握持点在底端 30%，绕手旋转）
        const seg = computeVerticalWeaponFromHand(mainX, 58 + wy, 56, tilt, 'staff');
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#292524', 3);
        const tx = seg.tipX;
        const ty = seg.tipY - 2;
        b.ellipse(tx, ty, 7, 7, '#dc2626');
        b.ellipse(tx, ty, 4.5, 4.5, '#f97316');
        b.ellipse(tx, ty - 1, 2.5, 2.5, '#fef08a');
      }
    } else if (opts.bossId === 'loksey') {
      // 洛克希：右手骨柄铁棘驯犬短杖（短柄锤锚点：握持点在底端 5%，绕手旋转）
      const handY = (casting ? 54 : 60) + wy;
      const seg = computeVerticalWeaponFromHand(mainX, handY, 38, tilt * 1.2, 'mace');
      b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#78350f', 3);
      const tx = seg.tipX;
      const ty = seg.tipY;
      b.ellipse(tx, ty, 5, 5, '#e2e8f0');
      b.px(tx - 4, ty - 2, '#94a3b8');
      b.px(tx + 4, ty - 2, '#94a3b8');
    } else if (opts.bossId === 'doan') {
      if (casting) {
        // 杜安施法：周身展开奥术气泡护罩 + 胸前奥爆炽焰球
        const fx = frontCastX;
        const fy = 46 + bob;
        b.ellipse(fx, fy, 8, 8, '#7e22ce');
        b.ellipse(fx, fy, 5, 5, '#f97316');
        b.rect(fx - 2, fy - 2, 4, 4, '#fef08a');
        // 半透紫蓝奥术气泡环
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * Math.PI * 2 + opts.timeMs * 0.002;
          b.px(
            Math.round(midX + Math.cos(a) * 28),
            Math.round(52 + bob + Math.sin(a) * 34),
            i % 2 === 0 ? '#c084fc' : '#38bdf8'
          );
        }
      } else {
        // 紫晶奥术星轨大法杖（长柄法杖锚点：握持点在底端 30%，绕手旋转）
        const seg = computeVerticalWeaponFromHand(mainX, 58 + wy, 57, tilt, 'staff');
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#78350f', 3);
        const tx = seg.tipX;
        const ty = seg.tipY - 2;
        b.ellipse(tx, ty, 7.5, 7.5, '#facc15');
        b.ellipse(tx, ty, 5.2, 5.2, '#6b21a8');
        b.ellipse(tx, ty, 3, 3, '#e9d5ff');
      }
    } else if (opts.bossId === 'herod') {
      // 赫洛德：标志性“破坏者”红金双刃长柄战斧（长柄锚点：握持点在底端 30%，绕手旋转）
      if (casting) {
        const a = opts.timeMs * 0.022;
        const ax = Math.round(midX + Math.cos(a) * 26);
        const ay = Math.round(54 + bob + Math.sin(a) * 9);
        // 旋风斩猩红刀气环
        for (let i = 0; i < 28; i++) {
          const sa = a - i * 0.14;
          b.rect(
            Math.round(midX + Math.cos(sa) * 29),
            Math.round(54 + bob + Math.sin(sa) * 10),
            2,
            2,
            i < 10 ? '#fef08a' : '#ef4444'
          );
        }
        b.line(midX, 54 + bob, ax, ay, '#78350f', 3);
        b.ellipse(ax, ay, 8, 6, '#e2e8f0');
        b.ellipse(ax, ay, 4.5, 3.5, '#dc2626');
      } else {
        const seg = computeVerticalWeaponFromHand(mainX, 56 + wy, 58, tilt, 'polearm');
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#78350f', 3);
        const head = seg.at(0.9);
        const tx = head.x;
        const ty = head.y;
        // 双刃红金战斧头
        b.ellipse(tx - 6, ty, 6.5, 8.5, '#cbd5e1');
        b.ellipse(tx + 6, ty, 6.5, 8.5, '#94a3b8');
        b.rect(tx - 3, ty - 6, 6, 12, '#b91c1c');
        b.hline(tx - 3, tx + 2, ty - 6, '#facc15');
        b.px(tx - 11, ty, '#ffffff');
        b.px(tx + 11, ty, '#ffffff');
      }
    } else if (opts.bossId === 'mograine') {
      // 莫格莱尼：施法效果直接复用大检察官怀特迈恩的飞舞爱心效果，常态保留右手战锤（短柄锤锚点：底端 5%）
      if (casting) {
        drawWhitemaneCastHearts();
      } else {
        const seg = computeVerticalWeaponFromHand(mainX, 62 + wy, 42, tilt, 'mace');
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#78350f', 3);
        const tx = seg.tipX;
        const ty = seg.tipY - 2;
        b.rect(tx - 8, ty - 5, 16, 10, '#64748b');
        b.rect(tx - 7, ty - 4, 14, 8, '#cbd5e1');
        b.rect(tx - 3, ty - 4, 6, 8, '#dc2626');
        b.hline(tx - 8, tx + 7, ty - 5, '#facc15');
        b.px(tx, ty - 1, '#fef08a');
      }
    } else {
      // 怀特迈恩：施法胸前双手合拢释放多颗飞舞爱心，常态右手大检察官法杖（长柄法杖锚点：底端 30%）
      if (casting) {
        drawWhitemaneCastHearts();
      } else {
        const seg = computeVerticalWeaponFromHand(mainX, 58 + wy, 57, tilt, 'staff');
        b.line(seg.baseX, seg.baseY, seg.tipX, seg.tipY, '#f8fafc', 3);
        b.line(seg.baseX, seg.baseY - 1, seg.tipX, seg.tipY + 1, '#dc2626', 1);
        const tx = seg.tipX;
        const ty = seg.tipY - 2;
        b.ellipse(tx, ty, 7, 7, '#f59e0b');
        b.ellipse(tx, ty, 4.5, 4.5, '#dc2626');
        b.ellipse(tx, ty, 2.2, 2.2, '#fef08a');
      }
    }
  };

  const drawOffWpn = () => {
    if (!layers.weapon) return;
    const wy = bob + (casting ? -4 : 0);
    if (opts.bossId === 'vishas' && !casting) {
      // 左手暗影审讯铁灯笼
      b.rect(offX - 4, 48 + wy, 8, 12, '#27272a');
      b.rect(offX - 2, 50 + wy, 4, 8, '#a855f7');
      b.px(offX, 53 + wy, '#ffffff');
      b.hline(offX - 5, offX + 4, 48 + wy, '#71717a');
    } else if (opts.bossId === 'loksey') {
      // 左手黄铜狩猎号角（施法吹响迸发金色声波）
      const hy = casting ? 34 + bob : 52 + wy;
      b.line(offX - 4, hy, offX + 6, hy - 5, '#eab308', 3);
      b.ellipse(offX + 7, hy - 6, 3.5, 4.5, '#ca8a04');
      if (casting) {
        b.ellipse(offX + 13, hy - 7, 4, 7, '#fef08a');
      }
    } else if (opts.bossId === 'doan' && !casting) {
      // 左手悬浮金边秘法典籍（横向书本锚点：握持点在左侧 25%）
      const fl = Math.round(Math.sin(opts.timeMs * 0.007) * 2);
      const dir: 1 | -1 = cos >= -0.1 ? 1 : -1;
      const seg = computeHorizontalWeaponFromHand(offX, 51 + wy + fl, 12, dir, 0, 'book');
      const bx0 = Math.min(seg.baseX, seg.tipX);
      const by0 = seg.pivotY - 7;
      b.rect(bx0, by0, 12, 14, '#581c87');
      b.hline(bx0, bx0 + 11, by0, '#facc15');
      b.hline(bx0, bx0 + 11, by0 + 13, '#facc15');
      b.rect(bx0 + 3, by0 + 3, 6, 7, '#f8fafc');
    } else if (opts.bossId === 'mograine') {
      // 指挥官莫格莱尼圣典（横向书本锚点：握持点在左侧 25%）
      const fl = Math.round(Math.sin(opts.timeMs * 0.007) * 1.8);
      const dir: 1 | -1 = cos >= -0.1 ? 1 : -1;
      const bookW = 14;
      const bookH = 16;
      const seg = computeHorizontalWeaponFromHand(offX, 51 + wy + fl, bookW, dir, 0, 'book');
      const bx = Math.min(seg.baseX, seg.tipX);
      const by = seg.pivotY - 8;
      b.rect(bx, by, bookW, bookH, '#b91c1c');
      b.rect(bx, by, 2, bookH, '#7f1d1d');
      b.rect(bx + bookW - 2, by, 2, bookH, '#991b1b');
      b.hline(bx, bx + bookW - 1, by, '#facc15');
      b.hline(bx, bx + bookW - 1, by + bookH - 1, '#facc15');
      const cxBook = bx + 7;
      const cyBook = by + 7;
      b.rect(cxBook - 1, cyBook - 4, 3, 9, '#facc15');
      b.rect(cxBook - 4, cyBook - 1, 9, 3, '#facc15');
      b.px(cxBook, cyBook, '#fef08a');
    }
  };

  const isFrontCastBoss =
    casting &&
    (opts.bossId === 'vishas' ||
      opts.bossId === 'thalnoren' ||
      opts.bossId === 'doan' ||
      opts.bossId === 'whitemane');
  const isMainFront = isFrontCastBoss ? frontCastFront : mainFront;

  if (!isMainFront) drawMainWpn();
  if (!offFront) drawOffWpn();
  if (!cloakFront) drawCloak();
  drawBodyAndHead();
  if (cloakFront) drawCloak();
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
  });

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

  // 更上层独立绘制：飞吻粉爱心（大小与轨迹独立于视角，不随视角旋转变化）
  if ((opts.bossId === 'whitemane' || opts.bossId === 'mograine') && layers.head && !isBack) {
    renderWhitemaneKissUpperLayer(ctx, cx, cy, opts, scale, W, H);
  }
}

function renderWhitemaneKissUpperLayer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: SmBossDrawOpts,
  scale: number,
  W: number,
  H: number
) {
  const kissTimeMs = opts.timeMs * 1.3 * 1.4;
  const kissCycle = (kissTimeMs % 8400) / 8400;
  if (kissCycle < 0.45 || kissCycle >= 0.92) return;

  const kt = (kissCycle - 0.45) / 0.47;
  const heartAlpha = kt >= 0.995 ? 0 : Math.max(0, Math.min(1, (1 - kt) * 2));
  if (heartAlpha <= 0.02 || kt >= 0.995) return;

  const midX = W / 2;
  const mouthX = midX;
  const mouthY = 33;
  const targetX = W - 4;
  const targetY = 3;
  const hx = Math.round(mouthX + (targetX - mouthX) * kt + Math.sin(kt * Math.PI * 2) * 3.2);
  const hy = Math.round(mouthY + (targetY - mouthY) * kt);
  const heartScale = 0.52 + kt * 2.48;

  const hBuf = makePixBuf(W, H);
  const s = (v: number) => Math.round(v * heartScale);
  const rw = Math.max(2, s(2));
  const rh = Math.max(2, s(2));
  hBuf.rect(hx - s(2.5), hy - s(2.5), rw, rh, '#f472b6');
  hBuf.rect(hx + s(1), hy - s(2.5), rw, rh, '#f472b6');
  hBuf.px(hx - s(2.5), hy - s(2.5), '#fbcfe8');
  hBuf.px(hx + s(1), hy - s(2.5), '#f9a8d4');
  hBuf.hline(hx - s(3.8), hx + s(3.8), hy - s(1), '#f472b6');
  hBuf.hline(hx - s(3.8), hx + s(3.8), hy, '#ec4899');
  hBuf.px(hx - s(2.5), hy - s(1), '#fbcfe8');
  hBuf.px(hx - s(1), hy, '#f9a8d4');
  hBuf.hline(hx - s(2.8), hx + s(2.8), hy + s(1.2), '#ec4899');
  hBuf.hline(hx - s(1.6), hx + s(1.6), hy + s(2.5), '#db2777');
  hBuf.px(hx, hy + s(3.8), '#9d174d');

  ctx.save();
  ctx.globalAlpha = heartAlpha;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    hBuf.canvas,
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

/** 渲染血色修道院 6 种召唤 Add 与迷宫小怪（64×76 精雕像素） */
export function renderSmAddPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: { addId: SmAddId; rad: number; timeMs: number; scale?: number }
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
    namespace: 'sm_add',
    modelId: opts.addId,
    modelVersion: 'sm-add-v1',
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

  if (opts.addId === 'hunting_hound') {
    // 血色猎犬（真 8 向 3D 水平脊柱投影）：哈士奇黑白双层绒毛、竖立三角耳、冰蓝杏仁眼、经典面具斑纹、蓬松卷尾、金红项圈
    const rig = createCreatureRig3D({ midX, baseY: 64 + bob, cos, sin, pitchY: 0.34 });
    const tailCurl = Math.round(Math.sin(opts.timeMs * 0.012) * 1.6);
    const stepPhase = Math.sin(opts.timeMs * 0.011);
    const items: DepthDrawItem[] = [];

    // 四肢（前左/前右/后左/后右，步态沿局部 f 轴前后迈步，按 z 深度排序）
    const legs: Array<[number, number, number, string]> = [
      [8, -5, stepPhase, '#e2e8f0'],
      [8, 5, -stepPhase, '#1e293b'],
      [-8, -5, -stepPhase, '#1e293b'],
      [-8, 5, stepPhase, '#e2e8f0'],
    ];
    for (const [fLeg, sLeg, phase, furCol] of legs) {
      const strideF = phase * 2.4;
      const liftU = Math.max(0, phase * 1.8);
      const hip = rig.project(fLeg, sLeg, 13);
      const foot = rig.project(fLeg + strideF, sLeg, liftU);
      items.push({
        z: hip.z,
        draw: () => {
          b.line(hip.x, hip.y, foot.x, foot.y, furCol, 4);
          b.px(Math.round((hip.x + foot.x) * 0.5), Math.round((hip.y + foot.y) * 0.5), furCol === '#e2e8f0' ? '#f8fafc' : '#334155');
          // 灰黑肉垫
          b.hline(foot.x - 2, foot.x + 2, foot.y, '#374151');
          b.px(foot.x, foot.y, '#1f2937');
        },
      });
    }

    // 蓬松卷翘尾毛（挂载于臀后 f=-11..-19，正视藏于身后、背视在最前景）
    const t0 = rig.project(-11, 0, 17);
    const t1 = rig.project(-16, tailCurl * 0.6, 22 + tailCurl * 0.5);
    const t2 = rig.project(-19, tailCurl, 26 + tailCurl);
    items.push({
      z: (t0.z + t2.z) * 0.5,
      draw: () => {
        b.line(t0.x, t0.y, t1.x, t1.y, '#1e293b', 4);
        b.line(t1.x, t1.y, t2.x, t2.y, '#f1f5f9', 3);
        b.px(t2.x, t2.y - 1, '#e2e8f0');
      },
    });

    // 躯干：沿脊柱 (f=-10..+9) 透视缩短胶囊体（黑白双层厚绒毛）
    const torsoCenter = rig.project(0, 0, 15);
    items.push({
      z: torsoCenter.z,
      draw: () => {
        drawSpineCapsule(b, rig, {
          fFront: 9,
          fRear: -10,
          uFront: 16,
          uRear: 15,
          radiusX: rig.foreshortenX(7.5, 8.2),
          radiusY: 7.2,
          color: '#1e293b',
          hiColor: '#e2e8f0',
          segments: 5,
        });
        const chest = rig.project(7, 0, 14);
        b.ellipse(chest.x, chest.y, rig.foreshortenX(5.2, 6.2), 4.8, '#f1f5f9');
      },
    });

    // 金红色项圈（完整环绕颈部 f=+9）
    const collar = rig.project(9.5, 0, 19);
    const buckle = rig.project(12.2, 0, 18.5);
    items.push({
      z: collar.z + 0.6,
      draw: () => {
        const crx = rig.foreshortenX(5.0, 5.8);
        b.ellipse(collar.x, collar.y, crx + 0.8, 4.8, '#eab308');
        b.ellipse(collar.x, collar.y, crx, 3.8, '#dc2626');
        b.hline(collar.x - 4, collar.x + 4, collar.y - 3, '#fbbf24');
        b.hline(collar.x - 4, collar.x + 4, collar.y + 3, '#f59e0b');
        if (!rig.isBack) {
          b.rect(buckle.x - 1, buckle.y - 1, 3, 3, '#facc15');
          b.px(buckle.x, buckle.y, '#ffffff');
        }
      },
    });

    // 头部：竖立三角耳 + 经典面具斑纹 + 冰蓝杏仁眼 + 突出黑鼻镜
    const head = rig.project(13, 0, 23);
    const snout = rig.project(17.5, 0, 21.5);
    const nose = rig.project(19.5, 0, 21.8);
    const earL = rig.project(11.5, -3.6, 28.5);
    const earR = rig.project(11.5, 3.6, 28.5);
    const eyeL = rig.project(15.2, -2.5, 24);
    const eyeR = rig.project(15.2, 2.5, 24);
    items.push({
      z: head.z + 1.2,
      draw: () => {
        // 双耳（按深度先后）
        const ears = [
          { p: earL, dark: '#1e293b', inner: '#b45309' },
          { p: earR, dark: '#e2e8f0', inner: '#d97706' },
        ].sort((a, b2) => a.p.z - b2.p.z);
        for (const ear of ears) {
          b.rect(ear.p.x - 1, ear.p.y - 3, 3, 5, ear.dark);
          b.px(ear.p.x, ear.p.y - 4, ear.dark);
          if (!rig.isBack) b.px(ear.p.x, ear.p.y - 1, ear.inner);
        }
        // 脑壳
        b.ellipse(head.x, head.y, rig.foreshortenX(7.2, 6.8), 6.0, '#f1f5f9');
        b.ellipse(head.x, head.y - 2, rig.foreshortenX(5.4, 5.2), 3.4, '#1e293b');
        // 突出吻部 + 黑鼻镜（非背视时前景可见）
        if (!rig.isBack) {
          b.ellipse(snout.x, snout.y, rig.foreshortenX(4.4, 3.6), 3.2, '#e2e8f0');
          b.rect(nose.x - 1, nose.y - 1, 2, 2, '#09090b');
          // 冰蓝杏仁眼（按单眼朝向可见性绘制）
          if (rig.isFaceFeatureVisible(15.2, -2.5, 13)) {
            b.ellipse(eyeL.x, eyeL.y, 1.6, 1.2, '#38bdf8');
            b.px(eyeL.x, eyeL.y, '#e0f2fe');
          }
          if (rig.isFaceFeatureVisible(15.2, 2.5, 13)) {
            b.ellipse(eyeR.x, eyeR.y, 1.6, 1.2, '#38bdf8');
            b.px(eyeR.x, eyeR.y, '#e0f2fe');
          }
        }
      },
    });

    flushDepthSorted(items);
  } else if (opts.addId === 'SCARLET_ACOLYTE') {
    // 血色僧侣（平滑 360° 连续圆柱插值，无侧面切换顿挫）
    const monkPulse = Math.round(Math.sin(opts.timeMs * 0.01) * 1.5);
    const strikePhase = Math.sin(opts.timeMs * 0.015);
    const punchShift = Math.round(strikePhase * 2.5);
    const sScale = 1 - pose.sideFactor * 0.34;

    // 周身微弱淡金色圣光微光
    b.px(midX - 12, 34 + bob + monkPulse, '#fef08a');
    b.px(midX + 12, 38 + bob - monkPulse, '#fde047');
    b.px(midX - 10, 52 + bob - monkPulse, '#fef9c3');
    b.px(midX + 10, 55 + bob + monkPulse, '#fef08a');

    // 左右拳与手臂 3D 圆柱投影（远臂在袍后、近臂在袍前，连续无跳变）
    const mainDepth = sin * 6 + cos * 11;
    const offDepth = sin * 5 - cos * 11;
    const wx = Math.round(midX + cos * (6 + punchShift * 0.7) - sin * 11);
    const ox = Math.round(midX + cos * (5 - punchShift * 0.7) + sin * 11);
    const drawMonkArm = (isMain: boolean) => {
      const hx = isMain ? wx : ox;
      const hy = 48 + bob + (isMain ? punchShift : -punchShift);
      const sx = Math.round(midX + (isMain ? -sin : sin) * 7.5);
      b.line(sx, 38 + bob, hx, hy, isMain ? '#991b1b' : '#7f1d1d', 3);
      b.px(Math.round((sx + hx) * 0.5), Math.round((38 + bob + hy) * 0.5) + 2, isMain ? '#f8fafc' : '#e2e8f0');
      b.ellipse(hx, hy, 3.4, 3.4, isMain ? '#ebb48c' : '#d69e76');
      b.px(hx, hy, isMain ? '#d97706' : '#b45309');
      if (strikePhase > 0.35) b.px(hx + Math.round(cos * 2), hy - 1, isMain ? '#fef08a' : '#fde047');
    };

    if (mainDepth < 0) drawMonkArm(true);
    if (offDepth < 0) drawMonkArm(false);

    // 紧实耐磨的深红镶白苦修布袍（宽度随 sideFactor 平滑收窄）
    for (let y = 37; y <= 64; y++) {
      const t = (y - 37) / 27;
      const half = Math.max(4, Math.round((7.5 + t * 4.5) * sScale));
      const isHemWorn = y >= 62;
      b.hline(midX - half, midX + half, y + bob, isHemWorn ? '#fca5a5' : '#991b1b');
      b.rect(midX - half, y + bob, 2, 1, isHemWorn ? '#ffffff' : '#f8fafc');
      b.rect(midX + half - 2, y + bob, 2, 1, isHemWorn ? '#e2e8f0' : '#f1f5f9');
    }
    const beltHalf = Math.max(4, Math.round(8 * sScale));
    b.hline(midX - beltHalf, midX + beltHalf - 1, 47 + bob, '#450a0a');
    if (pose.faceAlpha > 0.1) {
      const fx = Math.round(midX + cos * 3.5);
      b.rect(fx - 2, 39 + bob, 4, 5, '#7f1d1d');
      b.px(fx - 1, 41 + bob, '#ef4444');
      b.px(fx, 41 + bob, '#fca5a5');
    }
    // 腰间圣徽与祷文卷轴（随圆柱平滑移动）
    const badgeX = Math.round(midX - sin * 7 - cos * 3);
    const scrollX = Math.round(midX + sin * 6 + cos * 3);
    b.rect(badgeX - 1, 48 + bob, 3, 4, '#78350f');
    b.px(badgeX, 49 + bob, '#fbbf24');
    b.rect(scrollX - 1, 48 + bob, 3, 3, '#fef3c7');
    b.px(scrollX, 49 + bob, '#d97706');

    // 脖颈细窄素色布带
    b.hline(midX - Math.round(5 * sScale), midX + Math.round(4 * sScale), 34 + bob, '#e2e8f0');

    // 锃亮光头与冷峻眉眼（头宽轻微平滑收窄）
    b.ellipse(midX, 24 + bob, 8.2 * (1 - pose.sideFactor * 0.12), 8.2, '#ebb48c');
    b.ellipse(midX - 2, 20 + bob, 4.2, 3.0, '#ffffff');
    b.line(midX - 4, 18 + bob, midX - 1, 20 + bob, '#c27852', 1);
    if (pose.faceAlpha > 0.1) {
      const eyeSpread = Math.round(3 * (1 - pose.sideFactor * 0.35));
      b.hline(midX - eyeSpread - 2 + ex, midX - eyeSpread + 1 + ex, 22 + bob, '#7c2d12');
      b.hline(midX + eyeSpread - 1 + ex, midX + eyeSpread + 2 + ex, 22 + bob, '#7c2d12');
      b.rect(midX - eyeSpread - 1 + ex, 24 + bob, 2, 2, '#09090b');
      b.rect(midX + eyeSpread - 1 + ex, 24 + bob, 2, 2, '#09090b');
      b.px(midX - eyeSpread - 1 + ex, 24 + bob, '#fef08a');
      b.px(midX + eyeSpread - 1 + ex, 24 + bob, '#fef08a');
      b.hline(midX - 2 + ex, midX + 2 + ex, 29 + bob, '#9a3412');
    }

    if (offDepth >= 0) drawMonkArm(false);
    if (mainDepth >= 0) drawMonkArm(true);
  } else if (opts.addId === 'SCARLET_TRACKER') {
    // 血色追踪者（平滑 360° 连续圆柱插值 + 背面清晰披发/束发）
    const crouchBob = bob + Math.round(Math.sin(opts.timeMs * 0.014) * 1.2) + 1;
    const scanPhase = Math.sin(opts.timeMs * 0.012);
    const sweepShift = Math.round(scanPhase * 1.2);
    const sScale = 1 - pose.sideFactor * 0.32;
    const isBackView = pose.faceAlpha <= 0.1;

    // 后背斜插箭束与短弓（背视在前景，正/侧视在后景）
    const drawQuiver = () => {
      const backX = midX - Math.round(cos * 6);
      b.line(backX - 3, 34 + crouchBob, backX + 3, 48 + crouchBob, '#451a03', 2);
      b.line(backX - 1, 33 + crouchBob, backX + 4, 47 + crouchBob, '#e2e8f0', 1);
      b.px(backX - 2, 33 + crouchBob, '#dc2626');
    };
    if (!isBackView) drawQuiver();

    // 瘦削灵动下肢（legSpread 随 sideFactor 平滑收拢，侧面自然前后错步）
    const legSpread = Math.round(4.2 * (1 - pose.sideFactor * 0.65));
    const walkS = Math.round(Math.sin(opts.timeMs * 0.012) * 2.0 * pose.sideFactor);
    const lLegX = midX - legSpread - 2 - walkS;
    const rLegX = midX + legSpread - 2 + walkS;
    b.rect(lLegX, 52 + crouchBob, 4, 13, '#18181b');
    b.rect(rLegX, 52 + crouchBob, 4, 13, '#27272a');
    b.rect(lLegX, 56 + crouchBob, 4, 3, '#7f1d1d');
    b.rect(rLegX, 56 + crouchBob, 4, 3, '#991b1b');
    b.px(lLegX + 1, 57 + crouchBob, '#fca5a5');
    b.px(rLegX + 1, 57 + crouchBob, '#fca5a5');

    // 红黑拼接哑光轻便皮甲躯干（随 sScale 平滑收窄）
    const bw = Math.max(9, Math.round(14 * sScale));
    const bLeft = Math.round(midX - bw / 2);
    b.rect(bLeft, 36 + crouchBob, bw, 14, '#1f1b1c');
    b.rect(bLeft, 36 + crouchBob, Math.max(2, Math.round(bw * 0.3)), 14, '#7f1d1d');
    b.hline(bLeft, bLeft + bw - 1, 49 + crouchBob, '#450a0a');
    b.ellipse(bLeft, 37 + crouchBob, 3.4, 2.5, '#7f1d1d');
    b.ellipse(bLeft + bw - 1, 37 + crouchBob, 3.4, 2.5, '#27272a');
    if (!isBackView) {
      const fx = Math.round(midX + cos * 3);
      b.rect(fx - 1, 39 + crouchBob, 3, 3, '#450a0a');
      b.px(fx, 40 + crouchBob, '#991b1b');
    }
    b.hline(bLeft, bLeft + bw - 1, 48 + crouchBob, '#292524');

    // 手持猎弓（3D 圆柱投影：远景先画、近景后画）
    const bowDepth = sin * 6 + cos * 11;
    const drawBowHand = () => {
      const wx = Math.round(midX + cos * 8 - sin * 11);
      const bDir = cos >= -0.05 ? 1 : -1;
      b.rect(wx - 2, 43 + crouchBob, 3, 3, '#18181b');
      b.line(wx - bDir * 2, 26 + crouchBob, wx - bDir * 2, 52 + crouchBob, '#e2e8f0', 1);
      b.line(wx - bDir * 2, 26 + crouchBob, wx + bDir * 4, 39 + crouchBob, '#78350f', 2);
      b.line(wx + bDir * 4, 39 + crouchBob, wx - bDir * 2, 52 + crouchBob, '#78350f', 2);
      b.hline(Math.min(wx - bDir * 3, wx + bDir * 5), Math.max(wx - bDir * 3, wx + bDir * 5), 39 + crouchBob, '#cbd5e1');
      b.px(wx + bDir * 5, 39 + crouchBob, '#ef4444');
    };
    if (bowDepth < 0) drawBowHand();

    // 头部：皮质束发头套 + 正面清冷面容 / 背面披散束发黑褐长发
    const headRx = 8.4 * (1 - pose.sideFactor * 0.12);
    b.ellipse(midX, 24 + crouchBob, headRx, 8.0, '#27272a');
    b.hline(midX - Math.round(headRx) + 1, midX + Math.round(headRx) - 1, 21 + crouchBob, '#7f1d1d');
    if (!isBackView) {
      b.ellipse(midX + Math.round(cos * 2.5), 26 + crouchBob, 5.6 * (1 - pose.sideFactor * 0.22), 5.2, '#ebb48c');
      const eyeSpread = Math.round(3.2 * (1 - pose.sideFactor * 0.38));
      b.hline(midX - eyeSpread - 1 + ex + sweepShift, midX - eyeSpread + 1 + ex + sweepShift, 24 + crouchBob, '#18181b');
      b.hline(midX + eyeSpread - 1 + ex + sweepShift, midX + eyeSpread + 1 + ex + sweepShift, 24 + crouchBob, '#18181b');
      b.px(midX - eyeSpread + ex + sweepShift, 25 + crouchBob, '#fef08a');
      b.px(midX + eyeSpread + ex + sweepShift, 25 + crouchBob, '#fef08a');
      b.px(midX + ex, 29 + crouchBob, '#c27852');
    } else {
      // 血色追踪者背面头发：深褐黑束发垂落脑后与肩背，束以暗红皮带
      const hairWave = Math.round(Math.sin(opts.timeMs * 0.011) * 1.2);
      b.ellipse(midX, 26 + crouchBob, 7.6, 7.2, '#1c1917');
      b.rect(midX - 7, 25 + crouchBob, 14, 15, '#1c1917');
      b.rect(midX - 5, 26 + crouchBob, 10, 14 + Math.max(0, hairWave), '#292524');
      b.line(midX - 3, 27 + crouchBob, midX - 3 + hairWave, 41 + crouchBob, '#44403c', 2);
      b.line(midX + 2, 27 + crouchBob, midX + 2 + hairWave, 40 + crouchBob, '#44403c', 1);
      b.hline(midX - 6, midX + 6, 22 + crouchBob, '#7f1d1d'); // 束发红皮带
      b.hline(midX - 4, midX + 4, 33 + crouchBob, '#7f1d1d'); // 束马尾红发绳
      b.rect(midX - 3 + hairWave, 34 + crouchBob, 6, 9, '#1c1917');
      b.px(midX + hairWave, 43 + crouchBob, '#44403c');
    }

    if (isBackView) drawQuiver();
    if (bowDepth >= 0) drawBowHand();
  } else if (opts.addId === 'SCARLET_FOOTMAN') {
    // 血色新兵（平滑 360° 连续圆柱插值，无顿挫 + 背面清晰短发）
    const footmanEx = pose.eyeBiasX * 0.34;
    const stiffJitter = Math.round(Math.sin(opts.timeMs * 0.018) * 0.32);
    const stepStiff = Math.round(Math.sin(opts.timeMs * 0.01) * 1.2);
    const swordLift = Math.round(Math.sin(opts.timeMs * 0.011) * 1.2);
    const sScale = 1 - pose.sideFactor * 0.35;
    const isBackView = pose.faceAlpha <= 0.1;

    // 武器与圆木盾 3D 圆柱深度排序（远手在躯干后、近手在躯干前）
    const mainDepth = sin * 6 + cos * 12;
    const offDepth = sin * 5 - cos * 12;
    const wx = Math.round(midX + cos * 7 - sin * 12);
    const ox = Math.round(midX + cos * 6 + sin * 12);
    const drawSword = () => {
      const tilt = Math.round(cos * 3.5);
      b.line(wx, 52 + bob + swordLift, wx + tilt, 34 + bob + swordLift, '#94a3b8', 2);
      b.px(wx + tilt, 34 + bob + swordLift, '#cbd5e1');
      b.hline(wx - 2, wx + 2, 48 + bob + swordLift, '#78350f');
      b.rect(wx - 1, 49 + bob + swordLift, 2, 4, '#451a03');
    };
    const drawShield = () => {
      const shRx = Math.max(3.2, 5.5 * (1 - pose.sideFactor * 0.32));
      b.ellipse(ox, 44 + bob, shRx, 6.2, '#78350f');
      b.ellipse(ox, 44 + bob, shRx * 0.76, 4.8, '#7f1d1d');
      b.rect(ox - 1, 43 + bob, 2, 2, '#94a3b8');
    };
    if (mainDepth < 0) drawSword();
    if (offDepth < 0) drawShield();

    // 腿部与沾满尘土的靴子（平滑收拢与侧面错步）
    const legSpread = Math.round(3.8 * (1 - pose.sideFactor * 0.65));
    const strideX = Math.round(Math.sin(opts.timeMs * 0.01) * 2.0 * pose.sideFactor);
    const lLegX = midX - legSpread - 2 - strideX;
    const rLegX = midX + legSpread - 2 + strideX;
    const ly = 52 + bob + stepStiff;
    const ry = 52 + bob - stepStiff;
    b.rect(lLegX, ly, 5, 13, '#4b5563');
    b.rect(rLegX, ry, 5, 13, '#374151');
    b.rect(lLegX - 1, 61 + bob + stepStiff, 6, 4, '#451a03');
    b.rect(rLegX, 61 + bob - stepStiff, 6, 4, '#292524');
    b.hline(lLegX - 1, lLegX + 4, 64 + bob + stepStiff, '#a8a29e');
    b.hline(rLegX, rLegX + 5, 64 + bob - stepStiff, '#78716c');

    // 红灰粗布制服躯干（随 sScale 平滑收窄）
    const bw = Math.max(10, Math.round(16 * sScale));
    const bLeft = Math.round(midX - bw / 2);
    b.rect(bLeft, 35 + bob, bw, 17, '#6b7280');
    b.rect(bLeft, 35 + bob, Math.max(2, Math.round(bw * 0.2)), 17, '#991b1b');
    b.rect(bLeft + bw - Math.max(2, Math.round(bw * 0.2)), 35 + bob, Math.max(2, Math.round(bw * 0.2)), 17, '#4b5563');
    if (!isBackView) {
      const fx = Math.round(midX + cos * 3);
      b.rect(fx - 2, 39 + bob, 4, 5, '#7f1d1d');
      b.px(fx - 1, 41 + bob, '#ef4444');
      b.px(fx, 41 + bob, '#fca5a5');
    }
    b.hline(bLeft, bLeft + bw - 1, 49 + bob, '#451a03');
    const stoneX = Math.round(midX - sin * 6 - cos * 4);
    b.rect(stoneX - 1, 50 + bob, 3, 4, '#78716c');
    b.px(stoneX, 51 + bob, '#a8a29e');
    b.ellipse(bLeft, 36 + bob, 4.0, 3.0, '#78350f');

    // 头部：正面青涩脸庞 / 背面短发覆盖后脑 + 简易皮护头
    const headRx = 8.2 * (1 - pose.sideFactor * 0.12);
    b.ellipse(midX, 25 + bob, headRx, 7.8, isBackView ? '#3b2416' : '#ebb48c');
    if (!isBackView) {
      b.ellipse(midX - 1, 24 + bob, headRx * 0.68, 5.5, '#f3cba8');
      const eyeSpread = Math.round(3.0 * (1 - pose.sideFactor * 0.35));
      b.rect(midX - eyeSpread - 1 + footmanEx, 24 + bob + stiffJitter, 2, 2, '#1e293b');
      b.rect(midX + eyeSpread - 1 + footmanEx, 24 + bob - stiffJitter, 2, 2, '#1e293b');
      b.px(midX - eyeSpread - 1 + footmanEx, 24 + bob + stiffJitter, '#f8fafc');
      b.px(midX + eyeSpread - 1 + footmanEx, 24 + bob - stiffJitter, '#f8fafc');
      b.hline(midX - 2 + footmanEx, midX + 2 + footmanEx, 29 + bob, '#9a3412');
    } else {
      // 血色新兵背面短发（深棕利落短发覆盖后脑与后颈）
      b.ellipse(midX, 25 + bob, 8.2, 7.6, '#3b2416');
      b.rect(midX - 7, 24 + bob, 14, 9, '#4a2e1b');
      b.hline(midX - 5, midX + 5, 26 + bob, '#5c3a21');
      b.hline(midX - 4, midX + 4, 30 + bob, '#29170d');
      b.px(midX - 3, 33 + bob, '#3b2416');
      b.px(midX + 2, 33 + bob, '#3b2416');
    }
    // 简易皮护头（全朝向覆盖头顶与护耳带）
    b.ellipse(midX, 20 + bob, headRx + 0.2, 4.2, '#78350f');
    b.hline(midX - Math.round(headRx), midX + Math.round(headRx) - 1, 21 + bob, '#92400e');
    b.rect(midX - Math.round(headRx), 21 + bob, 2, 6, '#78350f');
    b.rect(midX + Math.round(headRx) - 2, 21 + bob, 2, 6, '#78350f');

    if (offDepth >= 0) drawShield();
    if (mainDepth >= 0) drawSword();
  } else if (opts.addId === 'scarlet_trainee') {
    // 血色学徒（平滑 360° 连续圆柱插值，无顿挫 + 背面披发 + 额顶眼镜 + 右手圣经）
    const traineeEx = pose.eyeBiasX * 0.34;
    const stiffJitter = Math.round(Math.sin(opts.timeMs * 0.018) * 0.32);
    const stepStiff = Math.round(Math.sin(opts.timeMs * 0.01) * 1.2);
    const hairSway = Math.round(Math.sin(opts.timeMs * 0.011) * 1.5);
    const traineeBookLift = Math.round(Math.sin(opts.timeMs * 0.011) * 1.2);
    const sScale = 1 - pose.sideFactor * 0.35;
    const isBackView = pose.faceAlpha <= 0.1;

    // 右手圣经 3D 圆柱投影
    const bookDepth = sin * 6 + cos * 12;
    const drawBible = () => {
      const traineeWx = Math.round(midX + cos * 7 - sin * 12);
      const traineeBx = traineeWx + 1;
      const traineeBy = 37 + bob + traineeBookLift;
      b.rect(traineeBx - 3, traineeBy, 7, 9, '#7f1d1d');
      b.hline(traineeBx - 3, traineeBx + 3, traineeBy, '#eab308');
      b.hline(traineeBx - 3, traineeBx + 3, traineeBy + 8, '#eab308');
      b.rect(traineeBx - 1, traineeBy + 1, 4, 7, '#fef3c7');
      b.px(traineeBx, traineeBy + 3, '#dc2626');
      b.hline(traineeBx - 1, traineeBx + 2, traineeBy + 4, '#dc2626');
      b.px(traineeBx + 1, traineeBy + 1, '#ffffff');
    };
    if (bookDepth < 0) drawBible();

    // 正/侧视垂落脑后的飘逸长发（平滑随 -cos 移向脑后）
    if (!isBackView) {
      const backHairX = midX - Math.round(cos * 6);
      b.rect(backHairX - 8, 21 + bob, 3, 22, '#451a03');
      b.rect(backHairX - 7, 22 + bob, 2, 23 + Math.max(0, hairSway), '#78350f');
      b.rect(backHairX + 5, 21 + bob, 3, 22, '#292524');
      b.rect(backHairX + 5, 22 + bob, 2, 23 + Math.max(0, -hairSway), '#5c2d0c');
    }

    // 腿部与沾满尘土的靴子（平滑收拢与侧面错步）
    const legSpread = Math.round(3.8 * (1 - pose.sideFactor * 0.65));
    const strideX = Math.round(Math.sin(opts.timeMs * 0.01) * 2.0 * pose.sideFactor);
    const lLegX = midX - legSpread - 2 - strideX;
    const rLegX = midX + legSpread - 2 + strideX;
    const ly = 52 + bob + stepStiff;
    const ry = 52 + bob - stepStiff;
    b.rect(lLegX, ly, 5, 13, '#4b5563');
    b.rect(rLegX, ry, 5, 13, '#374151');
    b.rect(lLegX - 1, 61 + bob + stepStiff, 6, 4, '#451a03');
    b.rect(rLegX, 61 + bob - stepStiff, 6, 4, '#292524');
    b.hline(lLegX - 1, lLegX + 4, 64 + bob + stepStiff, '#a8a29e');
    b.hline(rLegX, rLegX + 5, 64 + bob - stepStiff, '#78716c');

    // 红灰粗布制服躯干（随 sScale 平滑收窄）
    const bw = Math.max(10, Math.round(16 * sScale));
    const bLeft = Math.round(midX - bw / 2);
    b.rect(bLeft, 35 + bob, bw, 17, '#6b7280');
    b.rect(bLeft, 35 + bob, Math.max(2, Math.round(bw * 0.2)), 17, '#991b1b');
    b.rect(bLeft + bw - Math.max(2, Math.round(bw * 0.2)), 35 + bob, Math.max(2, Math.round(bw * 0.2)), 17, '#4b5563');
    if (!isBackView) {
      const fx = Math.round(midX + cos * 3);
      b.rect(fx - 2, 39 + bob, 4, 5, '#7f1d1d');
      b.px(fx - 1, 41 + bob, '#ef4444');
      b.px(fx, 41 + bob, '#fca5a5');
    }
    b.hline(bLeft, bLeft + bw - 1, 49 + bob, '#451a03');
    b.ellipse(bLeft, 36 + bob, 4.0, 3.0, '#78350f');

    // 头部：正面青涩脸庞 + 额顶眼镜 / 背面完整披散长发
    const headRx = 8.2 * (1 - pose.sideFactor * 0.12);
    b.ellipse(midX, 25 + bob, headRx, 7.8, '#ebb48c');
    b.ellipse(midX - 1, 24 + bob, headRx * 0.68, 5.5, '#f3cba8');
    b.ellipse(midX, 20 + bob, headRx + 0.2, 4.2, '#78350f');
    b.hline(midX - Math.round(headRx), midX + Math.round(headRx) - 1, 21 + bob, '#92400e');
    // 头顶圆框眼镜（间距随 sideFactor 平滑透视收窄）
    const headGlassX = Math.round(midX + cos * 3 + traineeEx * 0.3);
    const glassSpread = Math.round(4 * (1 - pose.sideFactor * 0.65));
    b.ellipse(headGlassX - glassSpread, 16 + bob, 2.3, 2.2, '#b45309');
    b.ellipse(headGlassX - glassSpread, 16 + bob, 1.4, 1.3, '#bae6fd');
    b.px(headGlassX - glassSpread - 1, 15 + bob, '#ffffff');
    b.ellipse(headGlassX + glassSpread, 16 + bob, 2.3, 2.2, '#b45309');
    b.ellipse(headGlassX + glassSpread, 16 + bob, 1.4, 1.3, '#bae6fd');
    b.px(headGlassX + glassSpread - 1, 15 + bob, '#ffffff');
    b.hline(headGlassX - glassSpread, headGlassX + glassSpread, 16 + bob, '#d97706');

    if (!isBackView) {
      const eyeSpread = Math.round(3.0 * (1 - pose.sideFactor * 0.35));
      b.rect(midX - eyeSpread - 1 + traineeEx, 24 + bob + stiffJitter, 2, 2, '#1e293b');
      b.rect(midX + eyeSpread - 1 + traineeEx, 24 + bob - stiffJitter, 2, 2, '#1e293b');
      b.px(midX - eyeSpread - 1 + traineeEx, 24 + bob + stiffJitter, '#f8fafc');
      b.px(midX + eyeSpread - 1 + traineeEx, 24 + bob - stiffJitter, '#f8fafc');
      b.hline(midX - 2 + traineeEx, midX + 2 + traineeEx, 29 + bob, '#9a3412');
    } else {
      // 背面披散飘逸长发（覆盖后脑与上背）
      b.ellipse(midX, 25 + bob, 9.2, 8.2, '#451a03');
      b.rect(midX - 9, 24 + bob, 18, 20 + Math.max(0, hairSway), '#451a03');
      b.rect(midX - 7, 25 + bob, 14, 19 + Math.max(0, hairSway), '#5c2d0c');
      b.rect(midX - 5, 26 + bob, 4, 18 + Math.max(0, hairSway), '#78350f');
      b.rect(midX + 1, 26 + bob, 4, 17 + Math.max(0, -hairSway), '#78350f');
      b.line(midX - 3, 28 + bob, midX - 3 + hairSway, 44 + bob, '#92400e', 1);
      b.line(midX + 3, 28 + bob, midX + 3 + hairSway, 43 + bob, '#92400e', 1);
      b.hline(midX - 8, midX + 7, 21 + bob, '#92400e');
    }

    if (bookDepth >= 0) drawBible();
  } else {
    // 血色百夫长（平滑 360° 连续圆柱插值，无顿挫 + 背面全封闭斑驳铁盔）
    const breathPhase = Math.sin(opts.timeMs * 0.0065);
    const stalwartBrace = Math.round(breathPhase * 1.2);
    const marchStep = Math.round(Math.sin(opts.timeMs * 0.009) * 1.5);
    const spearSteady = Math.round(Math.cos(opts.timeMs * 0.008) * 1.4);
    const sScale = 1 - pose.sideFactor * 0.34;
    const isBackView = pose.faceAlpha <= 0.1;

    // 军团长枪与铁护手 3D 圆柱深度排序
    const mainDepth = sin * 6 + cos * 13;
    const offDepth = sin * 5 - cos * 13;
    const wx = Math.round(midX + cos * 7 - sin * 13);
    const ox = Math.round(midX + cos * 5 + sin * 13);
    const drawSpear = () => {
      const tilt = Math.round(cos * 3);
      b.line(wx - tilt * 0.4, 62 + stalwartBrace + spearSteady, wx + tilt, 18 + stalwartBrace + spearSteady, '#78350f', 2);
      b.rect(wx - 2, 46 + stalwartBrace + spearSteady, 4, 2, '#dc2626');
      b.hline(wx + tilt - 2, wx + tilt + 2, 22 + stalwartBrace + spearSteady, '#e2e8f0');
      b.line(wx + tilt, 22 + stalwartBrace + spearSteady, wx + tilt, 11 + stalwartBrace + spearSteady, '#f8fafc', 3);
      b.px(wx + tilt, 11 + stalwartBrace + spearSteady, '#ffffff');
      b.px(wx + tilt, 16 + stalwartBrace + spearSteady, '#dc2626');
    };
    const drawGauntlet = () => {
      b.rect(ox - 3, 42 + stalwartBrace, 6, 7, '#64748b');
      b.hline(ox - 3, ox + 2, 42 + stalwartBrace, '#e2e8f0');
      b.px(ox - 2, 45 + stalwartBrace, '#991b1b');
    };
    if (mainDepth < 0) drawSpear();
    if (offDepth < 0) drawGauntlet();

    // 健硕厚重双腿（随 sideFactor 平滑收拢错步）
    const legSpread = Math.round(4.0 * (1 - pose.sideFactor * 0.65));
    const strideX = Math.round(Math.sin(opts.timeMs * 0.009) * 2.0 * pose.sideFactor);
    const lLegX = midX - legSpread - 3 - strideX;
    const rLegX = midX + legSpread - 3 + strideX;
    const lLegY = 51 + Math.min(0, marchStep);
    const rLegY = 51 + Math.min(0, -marchStep);
    b.rect(lLegX, lLegY, 6, 14, '#7f1d1d');
    b.rect(rLegX, rLegY, 6, 14, '#6b1616');
    b.rect(lLegX, lLegY, 6, 2, '#cbd5e1');
    b.rect(rLegX, rLegY, 6, 2, '#94a3b8');
    b.rect(lLegX, lLegY + 5, 6, 3, '#b91c1c');
    b.rect(rLegX, rLegY + 5, 6, 3, '#991b1b');
    b.rect(lLegX - 1, lLegY + 11, 7, 3, '#451a03');
    b.rect(rLegX, rLegY + 11, 7, 3, '#292524');

    // 高大魁梧赤红银白战甲躯干（随 sScale 平滑收窄）
    const bw = Math.max(12, Math.round(20 * sScale));
    const bLeft = Math.round(midX - bw / 2);
    b.rect(bLeft, 34 + stalwartBrace, bw, 17, '#991b1b');
    b.rect(bLeft + 1, 34 + stalwartBrace, 3, 17, '#dc2626');
    b.rect(bLeft + bw - 4, 34 + stalwartBrace, 3, 17, '#7f1d1d');
    b.hline(bLeft, bLeft + bw - 1, 34 + stalwartBrace, '#e2e8f0');
    b.hline(bLeft, bLeft + bw - 1, 40 + stalwartBrace, '#cbd5e1');
    b.hline(bLeft, bLeft + bw - 1, 45 + stalwartBrace, '#94a3b8');
    if (!isBackView) {
      const fx = Math.round(midX + cos * 3.5);
      b.rect(fx - 1, 36 + stalwartBrace, 2, 7, '#fca5a5');
      b.hline(fx - 3, fx + 2, 39 + stalwartBrace, '#fca5a5');
    }
    b.rect(bLeft, 48 + stalwartBrace, bw, 3, '#451a03');
    b.hline(bLeft, bLeft + bw - 1, 48 + stalwartBrace, '#92400e');
    // 高耸棱角肩甲（随 3D 圆柱深度前后平滑过渡）
    const shHalf = Math.round(bw * 0.5 + 1);
    const lShX = Math.round(midX - sin * shHalf);
    const rShX = Math.round(midX + sin * shHalf);
    for (const [sx, col] of [
      [lShX, '#991b1b'],
      [rShX, '#7f1d1d'],
    ] as const) {
      b.rect(sx - 3, 32 + stalwartBrace, 6, 9, col);
      b.hline(sx - 3, sx + 2, 32 + stalwartBrace, '#f8fafc');
      b.px(sx, 30 + stalwartBrace, '#e2e8f0');
      b.px(sx, 35 + stalwartBrace, '#fde047');
    }

    // 封闭式斑驳铁盔（正面半覆面露凌厉双眼与刀疤；背面全封闭铁盔无开口）
    const helmW = Math.max(12, Math.round(16 * (1 - pose.sideFactor * 0.14)));
    const hLeft = Math.round(midX - helmW / 2);
    b.rect(hLeft, 16 + stalwartBrace, helmW, 15, '#64748b');
    b.rect(hLeft + 1, 16 + stalwartBrace, helmW - 2, 4, '#94a3b8');
    b.hline(hLeft, hLeft + helmW - 1, 16 + stalwartBrace, '#e2e8f0');
    b.rect(midX - 1, 16 + stalwartBrace, 2, 14, '#cbd5e1');
    if (!isBackView) {
      const faceW = Math.max(8, Math.round(12 * (1 - pose.sideFactor * 0.25)));
      const fLeft = Math.round(midX + cos * 2 - faceW / 2);
      b.rect(fLeft, 22 + stalwartBrace, faceW, 8, '#ebb48c');
      b.rect(hLeft, 26 + stalwartBrace, helmW, 5, '#475569');
      const eyeSpread = Math.round(3.2 * (1 - pose.sideFactor * 0.35));
      b.rect(midX - eyeSpread - 1 + ex, 23 + stalwartBrace, 2, 2, '#09090b');
      b.rect(midX + eyeSpread - 1 + ex, 23 + stalwartBrace, 2, 2, '#09090b');
      b.px(midX - eyeSpread + ex, 23 + stalwartBrace, '#f87171');
      b.px(midX + eyeSpread + ex, 23 + stalwartBrace, '#f87171');
      b.line(midX + eyeSpread + ex, 25 + stalwartBrace, midX + eyeSpread + 2 + ex, 28 + stalwartBrace, '#b45309', 1);
    } else {
      // 背面全封闭斑驳铁盔（无开口、护颈铁板与铆钉）
      b.rect(hLeft + 1, 20 + stalwartBrace, helmW - 2, 11, '#475569');
      b.rect(midX - 1, 16 + stalwartBrace, 2, 15, '#94a3b8'); // 背面十字盔脊
      b.hline(hLeft, hLeft + helmW - 1, 27 + stalwartBrace, '#334155'); // 后护颈接缝
      b.hline(hLeft, hLeft + helmW - 1, 30 + stalwartBrace, '#94a3b8'); // 护颈银边
      b.px(hLeft + 3, 23 + stalwartBrace, '#cbd5e1');
      b.px(hLeft + helmW - 4, 23 + stalwartBrace, '#cbd5e1');
      b.px(hLeft + 4, 28 + stalwartBrace, '#1e293b'); // 战损熏痕
    }

    if (offDepth >= 0) drawGauntlet();
    if (mainDepth >= 0) drawSpear();
  }

  const outlined = applyPixelOutline(b.canvas, '#0b0e14');
  octx.drawImage(outlined, 0, 0);
  return out;
    },
  });
}

/** 血色修道院地形/机关离散帧缓存（每 100ms 一档、1200ms 循环共 12 档） */
const SM_PROP_BUCKET_MS = 100;
const SM_PROP_BUCKET_COUNT = 12;
const smPropSpriteCache = new HashedSpriteCache<HTMLCanvasElement>(128);

/** 渲染血色修道院 4 种特色地形与机关（校验模型 hash，不一致时重新计算） */
export function renderSmPropPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  propId: SmPropId,
  timeMs: number,
  scale = 2.2,
  anchor?: 'center' | 'bottom-center'
) {
  const W = 80;
  const H = 64;
  const resolvedAnchor =
    anchor ??
    (propId === 'sm_arcane_ring' || propId === 'sm_whirlwind_zone' ? 'center' : 'bottom-center');
  const bucket =
    ((Math.floor(Math.max(0, timeMs) / SM_PROP_BUCKET_MS) % SM_PROP_BUCKET_COUNT) +
      SM_PROP_BUCKET_COUNT) %
    SM_PROP_BUCKET_COUNT;
  const cacheKey = `${propId}:${bucket}`;
  const bucketTimeMs = bucket * SM_PROP_BUCKET_MS;
  // 使用轻量字符串签名，避免迷宫每帧对每个火盆/旗帜重复 JSON.stringify 导致血色迷宫掉帧
  const propModelHash = `${SM_MODEL_HASH_VERSION}|${propId}|b${bucket}`;

  const out = smPropSpriteCache.getOrCreate(cacheKey, propModelHash, () => {
    const b = makePixBuf(W, H);
    const midX = 40;
    const t = bucket / SM_PROP_BUCKET_COUNT;

    if (propId === 'sm_arcane_ring') {
      // 奥法师杜安：紫金奥术爆炸扩散火环
      const r = 12 + t * 22;
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        b.px(midX + Math.cos(a) * 33, 42 + Math.sin(a) * 14, i % 2 === 0 ? '#a855f7' : '#facc15');
        b.rect(
          Math.round(midX + Math.cos(a) * r),
          Math.round(42 + Math.sin(a) * (r * 0.42)),
          2,
          2,
          i % 2 === 0 ? '#f97316' : '#fef08a'
        );
      }
      b.ellipse(midX, 42, 10, 4.5, '#7e22ce');
      b.ellipse(midX, 42, 5, 2.2, '#f8fafc');
    } else if (propId === 'sm_whirlwind_zone') {
      // 赫洛德：高速旋风斩猩红刀风路径区（粒子严格以画布圆心 midY=32 为锚点旋转）
      const rot = bucketTimeMs * 0.014;
      for (let ring = 0; ring < 3; ring++) {
        const rr = 12 + ring * 9;
        for (let i = 0; i < 12; i++) {
          const a = rot * (ring % 2 === 0 ? 1 : -1.3) + (i / 12) * Math.PI * 2;
          b.rect(
            Math.round(midX + Math.cos(a) * rr),
            Math.round(32 - (ring - 1) * 3 + Math.sin(a) * (rr * 0.38)),
            2,
            2,
            ring === 2 ? '#fef08a' : '#ef4444'
          );
        }
      }
    } else if (propId === 'sm_banner_brazier') {
      // 拆解为两个独立模型：左侧【血色十字旗】中型阵营旗帜道具 + 右侧【圣焰盆】中型仪式青铜火盆
      const t = bucketTimeMs;
      const sway = Math.round(Math.sin((t / 1200) * Math.PI * 2) * 1.4);

      // ==================== 左侧：血色十字旗（暗红麻布色 / 米白 / 暗褐） ====================
      const poleX = midX - 22;
      const linenDark = '#5c1818';     // 暗红麻布深褶
      const linenMain = '#8c2323';     // 暗红麻布主色
      const linenWeave = '#a83232';    // 粗麻布织纹高光
      const creamWhite = '#efe6d5';    // 米白十字徽记与蜡油斑点
      const woodDark = '#2c1810';      // 暗褐风化硬木旗杆
      const woodMid = '#4a2c1d';       // 风化硬木木纹与划痕
      const rustIron = '#7c2d12';      // 锈蚀铁质矛尖

      // 旗杆：风化硬木、木身划痕密布、杆顶装配锈蚀铁质矛尖
      b.rect(poleX - 1, 13, 3, 41, woodDark);
      b.px(poleX, 16, woodMid);
      b.px(poleX - 1, 24, '#6b442a'); // 木身划痕
      b.px(poleX + 1, 33, '#6b442a');
      b.px(poleX - 1, 43, woodMid);
      // 杆顶锈蚀铁质矛尖
      b.line(poleX, 13, poleX, 6, rustIron, 3);
      b.px(poleX, 5, '#9a3412');
      b.px(poleX - 1, 9, '#4b5563');

      // 粗麻布旗面：织纹粗糙、边缘抽丝磨损、四角缝线松散、垂落褶皱老旧、绳结起毛
      const flagLeft = poleX + 2;
      const flagTop = 15;
      const flagW = 16;
      const flagH = 26;
      for (let fy = 0; fy < flagH; fy++) {
        const foldOff = Math.round((fy / flagH) * sway);
        const rowLen = fy >= flagH - 3 ? flagW - ((fy + bucket) % 3) : flagW;
        for (let fx = 0; fx < rowLen; fx++) {
          const px = flagLeft + fx + foldOff;
          const py = flagTop + fy;
          const isWeave = (fx + fy) % 2 === 0;
          const isCrease = fx === 4 || fx === 11;
          b.px(px, py, isCrease ? linenDark : isWeave ? linenWeave : linenMain);
        }
        // 边缘抽丝磨损与四角缝线松散
        const edgePy = flagTop + fy;
        if (fy === 0 || fy === flagH - 1) {
          b.px(flagLeft + rowLen + foldOff, edgePy, '#b91c1c');
        }
        if (fy === 2 || fy === flagH - 3) {
          b.px(flagLeft + foldOff - 1, edgePy, creamWhite); // 四角松散缝线
        }
      }
      // 旗面细小裂口与散落蜡油斑点
      b.px(flagLeft + 3 + sway, flagTop + 6, '#140505'); // 细小裂口
      b.px(flagLeft + 12 + sway, flagTop + 19, '#140505');
      b.px(flagLeft + 4 + sway, flagTop + 9, creamWhite); // 蜡油斑点
      b.px(flagLeft + 11 + sway, flagTop + 14, creamWhite);
      b.px(flagLeft + 6 + sway, flagTop + 22, creamWhite);

      // 正中刺绣米白拉丁十字徽记 + 粗犷针脚 + 十字凹槽凝旧血渍
      const cxFlag = flagLeft + 8 + sway;
      const cyFlag = flagTop + 12;
      // 竖臂（偏长拉丁十字）与横臂
      b.rect(cxFlag - 1, cyFlag - 6, 3, 14, creamWhite);
      b.rect(cxFlag - 4, cyFlag - 2, 9, 3, creamWhite);
      // 粗犷针脚与十字凹槽凝结旧血渍
      b.px(cxFlag - 1, cyFlag - 5, '#d6cbb8');
      b.px(cxFlag + 1, cyFlag + 6, '#d6cbb8');
      b.px(cxFlag, cyFlag - 2, '#6b1616'); // 十字凹槽旧血渍
      b.px(cxFlag, cyFlag + 1, '#5c1212');

      // 绳结起毛
      b.px(flagLeft - 1, flagTop + 2, '#d6cbb8');
      b.px(flagLeft - 1, flagTop + 24, '#a8a29e');

      // ==================== 右侧：圣焰盆（暗青铜锈绿 / 亮金焰光） ====================
      const bowlX = midX + 16;
      const bowlBaseY = 53;
      const bronzeRust = '#3f6255';   // 暗青铜锈绿主色
      const verdigris = '#4d7c6f';    // 铜面氧化绿锈
      const bronzeDark = '#23332d';   // 金属哑光暗部
      const bloodStain = '#5c1b1b';   // 铜面血痕
      const sandAsh = '#cbd5e1';      // 盆内灰白粗沙
      const flameGold = '#facc15';    // 亮金圣光火焰
      const flameCore = '#fef9c3';    // 淡金圣光焰心

      // 底座三足矮支脚（刻圣光细纹）
      for (const legOff of [-8, 0, 7]) {
        b.rect(bowlX + legOff - 1, bowlBaseY - 4, 3, 5, bronzeDark);
        b.px(bowlX + legOff, bowlBaseY - 2, '#fde047'); // 支脚圣光细纹
      }

      // 宽沿浅圆盆体 + 盆外壁铸十字浮雕 + 绿锈与血痕
      b.rect(bowlX - 11, bowlBaseY - 11, 22, 7, bronzeRust);
      b.hline(bowlX - 13, bowlX + 12, bowlBaseY - 12, verdigris); // 宽沿浅圆盆口沿
      b.rect(bowlX - 9, bowlBaseY - 10, 4, 5, verdigris);
      b.rect(bowlX + 6, bowlBaseY - 10, 3, 5, bronzeDark);
      // 盆外壁铸十字浮雕
      b.hline(bowlX - 2, bowlX + 1, bowlBaseY - 8, '#86efac');
      b.line(bowlX - 1, bowlBaseY - 10, bowlX - 1, bowlBaseY - 6, '#86efac', 1);
      b.px(bowlX - 1, bowlBaseY - 10, '#86efac');
      b.px(bowlX - 1, bowlBaseY - 6, '#86efac');
      // 铜面绿锈与血痕
      b.px(bowlX - 7, bowlBaseY - 7, verdigris);
      b.px(bowlX + 5, bowlBaseY - 8, bloodStain);
      b.px(bowlX + 4, bowlBaseY - 6, bloodStain);

      // 盆沿挂老旧皮绳
      b.line(bowlX - 11, bowlBaseY - 11, bowlX - 14, bowlBaseY - 6, '#4a2c1d', 1);
      b.px(bowlX - 14, bowlBaseY - 5, '#78716c');

      // 盆内铺灰白粗沙
      b.hline(bowlX - 10, bowlX + 9, bowlBaseY - 12, sandAsh);
      b.px(bowlX - 5, bowlBaseY - 12, '#94a3b8');
      b.px(bowlX + 4, bowlBaseY - 12, '#94a3b8');

      // 沙中静置长明淡金圣光火焰 + 四周浮动细碎圣光微粒 + 热气扭曲空气
      const fl = Math.floor(t / 95) % 2;
      b.ellipse(bowlX, bowlBaseY - 17 - fl * 0.5, 5.5, 6.5, flameGold);
      b.ellipse(bowlX, bowlBaseY - 16 - fl * 0.5, 3.0, 4.0, flameCore);
      b.px(bowlX, bowlBaseY - 21 - fl, '#ffffff');
      // 火焰四周浮动细碎圣光微粒与热气
      const moteStep = bucket % 6;
      b.px(bowlX - 7, bowlBaseY - 18 - moteStep, '#fef08a');
      b.px(bowlX + 7, bowlBaseY - 17 - ((moteStep + 2) % 6), '#fde047');
      b.px(bowlX - 3, bowlBaseY - 24 - (moteStep % 4), 'rgba(254, 249, 195, 0.55)');
      b.px(bowlX + 4, bowlBaseY - 25 - ((moteStep + 1) % 4), 'rgba(254, 249, 195, 0.55)');
    } else {
      // 怀特迈恩：圣光复活光柱 + 地面六芒圣光阵（高度越高，光柱越淡/透明度上升）
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        b.px(midX + Math.cos(a) * 28, 48 + Math.sin(a) * 10, '#fde047');
      }
      const beamTop = 6;
      const beamBottom = 48;
      const beamH = beamBottom - beamTop;
      for (let py = beamTop; py < beamBottom; py++) {
        // hRatio: 0 在底部（最浓），1 在顶部（最淡，透明度随高度上升）
        const hRatio = (beamBottom - py) / beamH;
        const fade = Math.max(0.06, 1 - Math.pow(hRatio, 1.15) * 0.92);
        const outerAlpha = (0.46 * fade).toFixed(3);
        const midAlpha = (0.74 * fade).toFixed(3);
        const coreAlpha = (0.95 * fade).toFixed(3);
        b.rect(midX - 10, py, 20, 1, `rgba(250,204,21,${outerAlpha})`);
        b.rect(midX - 6, py, 12, 1, `rgba(254,240,138,${midAlpha})`);
        b.rect(midX - 2, py, 4, 1, `rgba(255,255,255,${coreAlpha})`);
      }
      b.ellipse(midX, 48, 16, 6, '#facc15');
      b.ellipse(midX, 48, 9, 3.2, '#ffffff');
      const rise = Math.floor(t * 28);
      const lParticleY = 44 - rise;
      const lParticleFade = Math.max(0.1, 1 - ((48 - lParticleY) / beamH) * 0.85);
      b.rect(midX - 8, lParticleY, 2, 3, `rgba(254,240,138,${lParticleFade.toFixed(2)})`);
      const rParticleY = 42 - ((rise + 14) % 28);
      const rParticleFade = Math.max(0.1, 1 - ((48 - rParticleY) / beamH) * 0.85);
      b.rect(midX + 7, rParticleY, 2, 3, `rgba(255,255,255,${rParticleFade.toFixed(2)})`);
    }

    return propId === 'sm_resurrection_beam' ? b.canvas : applyPixelOutline(b.canvas, '#0b0e14');
  });

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
  const dw = W * scale;
  const dh = H * scale;
  const baseDy = resolvedAnchor === 'bottom-center' ? cy - dh : cy - dh / 2;
  const offsetY =
    resolvedAnchor === 'bottom-center'
      ? Math.round((H - 54) * scale)
      : propId === 'sm_arcane_ring'
        ? Math.round((H / 2 - 42) * scale)
        : 0;
  ctx.drawImage(out, 0, 0, W, H, cx - dw / 2, baseDy + offsetY, dw, dh);
  ctx.restore();
}
