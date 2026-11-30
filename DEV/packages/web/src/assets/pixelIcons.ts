// ============================================================
// Cata Raid Sim — 像素风格职业头像与魔兽世界 4.3 经典技能图标库
// ============================================================

import {
  ALL_CLASSES_NORMALIZED,
  getHastedCastTimeMs,
  LEVEL_80_MAX_HASTE,
  type ClassId,
} from '@cata-raid-sim/engine';
import {
  getClassPaperDollAvatarHtml,
  getSpellPaperDollIconHtml,
} from '../canvas/pixelPaperDoll/pixelIconFallback.js';

const ALL_CLASS_IDS: ClassId[] = [
  'DK',
  'DRUID',
  'SHAMAN',
  'MAGE',
  'ROGUE',
  'WARRIOR',
  'PALADIN',
  'HUNTER',
  'PRIEST',
  'WARLOCK',
];

/**
 * 经典职业纸娃娃像素头像 (24x24 像素兜底) — 运行时优先被 ART/resources/class_*.jpg 覆盖
 */
export const DEFAULT_CLASS_PIXEL_AVATARS: Record<ClassId, string> = ALL_CLASS_IDS.reduce(
  (acc, cid) => {
    acc[cid] = getClassPaperDollAvatarHtml(cid);
    return acc;
  },
  {} as Record<ClassId, string>
);

/** 运行时可变：优先 ART/resources/class_*.jpg，否则纸娃娃像素头像 */
export const CLASS_PIXEL_AVATARS: Record<ClassId, string> = {
  ...DEFAULT_CLASS_PIXEL_AVATARS,
};

/**
 * 技能纸娃娃像素图标兜底字典（不再绘制矢量 SVG，全部使用纸娃娃像素图标）
 */
export const DEFAULT_SPELL_ICONS: Record<string, string> = {};

for (const cls of Object.values(ALL_CLASSES_NORMALIZED)) {
  for (const sp of cls.allSpells) {
    const iconHtml = getSpellPaperDollIconHtml(sp.shortId, sp);
    if (!DEFAULT_SPELL_ICONS[sp.shortId]) {
      DEFAULT_SPELL_ICONS[sp.shortId] = iconHtml;
    }
    if (!DEFAULT_SPELL_ICONS[sp.id]) {
      DEFAULT_SPELL_ICONS[sp.id] = DEFAULT_SPELL_ICONS[sp.shortId];
    }
  }
}

for (const extraId of [
  'spine_grip',
  'heroic_will',
  'mortal_wound',
  'exhaustion',
  'black_blood_ball_impact',
  'ds_scorched_pit',
  'ds_spine_plate',
  'generic_strike',
  'ice_chains',
  'madness_limbs_shield',
  'sh_necrotic_rune',
  'sh_resonance_crystal',
  'sh_ruined_pillar',
  'sh_slaughter_gate',
  'shadow_prison',
  'sm_resurrection_beam',
  'spine_roll',
  'temporal_displacement',
  'toxic_catalyst',
  'toxic_coagulant',
]) {
  if (!DEFAULT_SPELL_ICONS[extraId]) {
    DEFAULT_SPELL_ICONS[extraId] = getSpellPaperDollIconHtml(extraId);
  }
}

/**
 * 实时生效的技能/Buff 图标字典。
 * 在游戏加载时，优先使用 \ART\resources\ 中发现并缓存的像素资源（如 Tranquility.jpg）；否则直接挂载纸娃娃像素图标。
 */
export const SPELL_ICONS: Record<string, string> = { ...DEFAULT_SPELL_ICONS };

/**
 * 4.3 经典技能详细数据说明（用于 Tooltip 悬停显示）
 */
export interface SpellTooltipInfo {
  name: string;
  cost: string;
  castTime: string;
  cooldown: string;
  range: string;
  school: string;
  description: string;
}

export const SPELL_TOOLTIPS: Record<string, SpellTooltipInfo> = {
  death_strike: {
    name: '灵界打击',
    cost: '1 鲜血符文 + 1 冰霜/邪恶符文',
    castTime: '瞬发',
    cooldown: '无 (受符文冷却限制)',
    range: '近战范围',
    school: '物理',
    description: '一次强力的致命攻击，造成 150% 武器伤害加额外物理伤害，并为你恢复相当于过去 5 秒内所受伤害 20% 的生命值（最低为最大生命值的 7%）。同时生成【鲜血护盾】，吸收等同于自愈量一定百分比的物理伤害。',
  },
  heart_strike: {
    name: '心脏打击',
    cost: '1 鲜血符文',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战范围',
    school: '物理',
    description: '立刻打击目标及其附近最多 2 个额外目标，造成高额武器伤害与大量仇恨。',
  },
  death_and_decay: {
    name: '枯萎凋零',
    cost: '1 鲜血符文',
    castTime: '瞬发',
    cooldown: '30 秒',
    range: '30 码',
    school: '暗影',
    description:
      '鼠标指定地面位置释放（与治疗之雨相同）：腐化该区域，每秒对范围内敌人造成暗影伤害，持续 10 秒，并产生高额群体仇恨。',
  },
  dnd: {
    name: '枯萎凋零',
    cost: '1 鲜血符文',
    castTime: '瞬发',
    cooldown: '30 秒',
    range: '30 码',
    school: '暗影',
    description:
      '鼠标指定地面位置释放（与治疗之雨相同）：腐化该区域，每秒对范围内敌人造成暗影伤害，持续 10 秒，并产生高额群体仇恨。',
  },
  lightwell: {
    name: '圣光井',
    cost: '法力',
    castTime: '瞬发',
    cooldown: '3 分钟',
    range: '40 码',
    school: '神圣',
    description:
      '点地放置圣光井（治疗图腾类）：绿色光圈持续 3 分钟，站在圈内的友方周期性获得治疗；同一施法者同时只能存在一口井，新放置会立刻替换旧井。',
  },
  blizzard: {
    name: '暴风雪',
    cost: '法力',
    castTime: '引导 8 秒',
    cooldown: '无',
    range: '40 码',
    school: '冰霜',
    description:
      '鼠标指定地面降下暴风雪（红色伤害地形）：持续打击圈内敌人，持续约 8 秒。',
  },
  rune_strike: {
    name: '符文打击',
    cost: '30 符文能量',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战范围',
    school: '物理',
    description: '打击目标，造成 200% 武器伤害，此技能无法被招架、格挡或闪躲。鲜血专精主力符能消耗与仇恨技能。',
  },
  mind_freeze: {
    name: '心灵冰冻',
    cost: '无消耗 (4.3 优化)',
    castTime: '瞬发 (不受 GCD 影响)',
    cooldown: '10 秒',
    range: '近战范围',
    school: '冰霜',
    description: '用冰冻的心灵打击敌人，打断其正在施放的法术，并在 4 秒内使其无法施放该系别法术。',
  },
  dark_command: {
    name: '黑暗命令',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '8 秒',
    range: '30 码',
    school: '暗影',
    description: '命令目标攻击你，强迫其将仇恨目标切换至施法者，并在 3 秒内使其无法攻击其他目标。核心单体嘲讽技能。',
  },
  bone_shield: {
    name: '白骨之盾',
    cost: '1 邪恶符文',
    castTime: '瞬发',
    cooldown: '1 分钟',
    range: '自身',
    school: '暗影',
    description: '召唤 4 块白骨环绕死骑，使受到的所有伤害降低 20%，并使你的攻击强度提高 2%。每次受到重击消耗一块白骨。',
  },
  vampiric_blood: {
    name: '吸血鬼之血',
    cost: '1 鲜血符文',
    castTime: '瞬发',
    cooldown: '1 分钟',
    range: '自身',
    school: '暗影',
    description: '激活体内的亡灵血脉，生命值上限提高 15%，且受到的所有治疗效果提高 25%，持续 10 秒。核心大减伤救命技能。',
  },
  howling_blast: {
    name: '凛风冲击',
    cost: '1 冰霜符文',
    castTime: '瞬发',
    cooldown: '无',
    range: '30 码',
    school: '冰霜',
    description: '向目标发射一股刺骨寒风，对其造成大量冰霜伤害，并对周围 10 码内所有敌人造成伤害与减速效果。对所有被命中目标施加冰霜疫病。',
  },
  frost_strike: {
    name: '冰霜打击',
    cost: '35 符文能量',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战范围',
    school: '冰霜',
    description: '用附带冰霜能量的武器狠狠打击目标，造成 130% 武器伤害加额外冰霜伤害。冰霜专精核心符文能量泄能技能。',
  },
  obliterate: {
    name: '湮灭',
    cost: '1 冰霜符文 + 1 邪恶符文',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战范围',
    school: '物理',
    description: '凶猛的一次双持/双手打击，造成 250% 武器伤害。目标身上每有一个疾病效果，湮灭伤害提高 12.5%。冰霜专精核心爆发产能技能。',
  },
  pillar_of_frost: {
    name: '冰霜之柱',
    cost: '1 冰霜符文',
    castTime: '瞬发',
    cooldown: '1 分钟',
    range: '自身',
    school: '冰霜',
    description: '召唤冰霜的力量，使你的力量提高 20%，并使你免疫一切击飞与物理位移效果，持续 20 秒。',
  },
  horn_of_winter: {
    name: '寒冬号角',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '20 秒',
    range: '全团范围',
    school: '物理',
    description: '吹响号角，为 30 码内所有队友提供 549 点力量与敏捷增益，持续 2 分钟，同时为自身产生 10 点符文能量。',
  },

  // ── Druid ─────────────────────────────────────
  lifebloom: {
    name: '生命绽放',
    cost: '1,500 法力值',
    castTime: '瞬发',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '在目标身上盛开生命之花，基础持续 15 秒，每 2 秒恢复生命值，可在同一目标身上叠加最多 3 层。多层共用同一个倒计时条，层数只提高每跳治疗量。效果自然结束或被驱散时绽放产生巨额治疗。同一释放者只能对单一目标维持生效，且可被治疗之触、愈合、滋养直接刷新倒计时。',
  },
  rejuvenation: {
    name: '回春术',
    cost: '3,200 法力值',
    castTime: '瞬发',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '治愈目标，在 12 秒内每 3 秒恢复大量生命值。恢复专精铺垫百花齐放与迅捷治愈的核心基础 HoT。',
  },
  regrowth: {
    name: '愈合',
    cost: '4,800 法力值',
    castTime: '1.5 秒',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '快速治愈一名友方目标，立即恢复中等生命值，并在接下来的 6 秒内持续恢复生命。该法术暴击几率额外提高 60%，并可直接刷新目标身上的生命绽放持续时间。',
  },
  healing_touch: {
    name: '治疗之触',
    cost: '5,400 法力值',
    castTime: '2.5 秒',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '治愈一名友方目标，为其恢复 34,000 点生命值。数值以 80 级满级为基准，是德鲁伊单次治疗量最高的强效直接治疗法术，在坦克或队友血线危急时提供中流砥柱般的稳固抬血，并可直接刷新目标身上的生命绽放持续时间。',
  },
  swiftmend: {
    name: '迅捷治愈',
    cost: '1,600 法力值',
    castTime: '瞬发',
    cooldown: '15 秒',
    range: '40 码',
    school: '自然',
    description: '吞噬友方目标身上的回春术或愈合效果，立即为其恢复巨额生命值，并在其脚下生成【百花齐放】绿植法阵，持续治疗站在其中的团队成员。',
  },
  wild_growth: {
    name: '野性成长',
    cost: '4,200 法力值',
    castTime: '瞬发',
    cooldown: '8 秒',
    range: '40 码',
    school: '自然',
    description: '以选中的友方为圆心，在其 15 码范围内挑选血量百分比最低的最多 5 名友方，于 7 秒内持续治疗。治疗效果初始极高，随时间缓慢衰减。',
  },
  natures_swiftness: {
    name: '自然迅捷',
    cost: '无',
    castTime: '瞬发 (不受 GCD 影响)',
    cooldown: '2 分钟',
    range: '自身',
    school: '自然',
    description: '激活后，使你的下一个基础施法时间小于 10 秒的自然法术变为瞬发法术，并使其造成的治疗效果提高 50%。',
  },
  tranquility: {
    name: '宁静',
    cost: '5,600 法力值',
    castTime: '引导 (8 秒)',
    cooldown: '3 分钟 (大灾变优化)',
    range: '全团 40 码',
    school: '自然',
    description: '德鲁伊最强的团队抬血大招！引导期间每 2 秒为 40 码内全团 5 名生命值最低的队友恢复巨量生命值，并施加持续 8 秒可叠层的滋养 HoT。',
  },
  revive: {
    name: '起死回生',
    cost: '6,800 法力值',
    castTime: '10.0 秒 (非战斗状态)',
    cooldown: '无',
    range: '30 码',
    school: '自然',
    description: '令阵亡的灵魂重返肉体，使一名死亡的队友复活，恢复 35% 的生命值与法力值。仅非战斗状态可用。',
  },
  rebirth: {
    name: '复生',
    cost: '6,800 法力值',
    castTime: '2.0 秒',
    cooldown: '10 分钟',
    range: '40 码',
    school: '自然',
    description: '令阵亡盟友的灵魂重返肉体，在战斗中使其立即复活，并恢复其 60% 的生命值与 60% 的法力值。德鲁伊标志性战斗复活大招。',
  },
  starsurge: {
    name: '星涌术',
    cost: '3,100 法力值',
    castTime: '2.0 秒',
    cooldown: '15 秒',
    range: '40 码',
    school: '星界 (奥术+自然)',
    description: '融合日月星辰的力量射向目标，造成极高额星界伤害，并推动蚀星蔽月能量条 15 点。',
  },
  wrath: {
    name: '愤怒',
    cost: '1,800 法力值',
    castTime: '1.5 秒',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '向目标掷出一团愤怒的自然能量，造成自然伤害，并向月蚀方向推动日蚀能量条。',
  },
  starfire: {
    name: '星火术',
    cost: '2,900 法力值',
    castTime: '3.2 秒',
    cooldown: '无',
    range: '40 码',
    school: '奥术',
    description: '凝聚纯净的月神星光打击目标，造成极高额奥术伤害，并向日蚀方向推动蚀星能量。',
  },
  moonfire: {
    name: '月火术',
    cost: '1,700 法力值',
    castTime: '瞬发',
    cooldown: '无',
    range: '40 码',
    school: '奥术',
    description: '一道月光烧灼敌人，立即造成奥术伤害，并在 18 秒内造成额外持续奥术伤害。',
  },
  sunfire: {
    name: '日火术',
    cost: '1,700 法力值',
    castTime: '瞬发',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '一道烈日灼烧敌人，立即造成自然伤害，并在 18 秒内造成额外持续自然伤害。日蚀激活时月火术自动转化。',
  },
  innervate: {
    name: '激活',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '3 分钟',
    range: '40 码',
    school: '自然',
    description: '使友方治疗目标在 10 秒内恢复相当于施法者自身法力值上限 20% 的法力值。核心团队回蓝技能。',
  },
  hurricane: {
    name: '飓风',
    cost: '5,000 法力值',
    castTime: '引导',
    cooldown: '无',
    range: '30 码 (10 码半径)',
    school: '自然',
    description: '在目标区域降下飓风，每秒对范围内敌人造成自然伤害。平衡德鲁伊主要 AoE 技能。',
  },
  starfall: {
    name: '星辰坠落',
    cost: '3,500 法力值',
    castTime: '瞬发',
    cooldown: '1.5 分钟',
    range: '自身 (40 码半径)',
    school: '奥术',
    description: '召唤群星坠落打击附近敌人，持续造成奥术伤害。平衡德鲁伊核心爆发 AoE。',
  },
  barkskin: {
    name: '树皮术',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '1 分钟',
    range: '自身',
    school: '自然',
    description: '树皮包裹身体，受到的所有伤害降低 20%，持续 12 秒。可在变形与控制中施放。',
  },
  // ── Druid Feral（技能 id 与 ART/resources 下载文件名一致）──
  shred: {
    name: '撕碎',
    cost: '40 能量 + 1 连击点',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战',
    school: '物理',
    description: '从背后撕碎目标，造成高额武器伤害并生成 1 点连击点数。野性猫形态主力单体技能。',
  },
  rake: {
    name: '斜掠',
    cost: '35 能量 + 1 连击点',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战',
    school: '物理',
    description: '斜掠目标，立即造成伤害并施加流血效果。野性猫形态核心 DoT。',
  },
  rip: {
    name: '割裂',
    cost: '30 能量 · 终结技',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战',
    school: '物理',
    description: '终结技：撕裂目标造成持续流血伤害，持续时间与连击点数相关。',
  },
  swipe: {
    name: '横扫',
    cost: '45 能量',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战 AoE',
    school: '物理',
    description: '横扫攻击附近敌人，造成物理伤害。猫/熊形态群体输出技能。',
  },
  ferocious_bite: {
    name: '凶猛撕咬',
    cost: '25+ 能量 · 终结技',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战',
    school: '物理',
    description: '终结技：消耗连击点数对目标造成高额物理伤害，可额外消耗能量提高伤害。',
  },
  skull_bash: {
    name: '迎头痛击',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '10 秒',
    range: '近战 / 冲锋',
    school: '物理',
    description: '冲向目标并打断其施法，短时间内封锁该系法术。野性打断技能。',
  },
  berserk: {
    name: '狂暴',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '3 分钟',
    range: '自身',
    school: '物理',
    description: '进入狂暴状态：能量消耗降低，并获得额外爆发效果，持续数秒。野性大冷却。',
  },
  mangle: {
    name: '裂伤',
    cost: '能量 / 怒气',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战',
    school: '物理',
    description: '裂伤目标造成物理伤害，并使其受到的流血伤害提高。猫/熊形态起手技能。',
  },

  // ── Shaman ────────────────────────────────────
  riptide: {
    name: '激流',
    cost: '1,800 法力值',
    castTime: '瞬发',
    cooldown: '6 秒',
    range: '40 码',
    school: '自然',
    description: '用恢复之水冲洗一名友方目标，立即恢复生命值并在 18 秒内持续治疗。同时赋予萨满【潮汐奔涌】增益，使接下来的治疗波施法时间缩短 30%。',
  },
  healing_wave: {
    name: '治疗波',
    cost: '2,100 法力值',
    castTime: '2.5 秒',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '引导温和的治疗波涛，为友方目标恢复适量生命值。法力消耗低廉，是平稳刷血的核心节能技能。',
  },
  chain_heal: {
    name: '治疗链',
    cost: '2,200 法力值',
    castTime: '1.67 秒施法（基础 2.5s · 80级满急速）',
    cooldown: '无冷却',
    range: '40 码',
    school: '自然',
    description: '萨满标志性群体治疗！读条施放一道治愈之链，自动弹跳至最多 4 名受伤最重的队友，每次弹跳衰减 15%，无冷却时间。',
  },
  healing_rain: {
    name: '治疗之雨',
    cost: '6,200 法力值',
    castTime: '2.0 秒',
    cooldown: '10 秒',
    range: '40 码 (10码地面半径)',
    school: '自然',
    description: '在目标地面区域降下甘霖，每秒为区域内最多 6 名友方队友恢复生命值，持续 10 秒。大灾变萨满核心群体阵地抬血技能。',
  },
  spirit_link: {
    name: '灵魂链接图腾',
    cost: '2,800 法力值',
    castTime: '瞬发',
    cooldown: '3 分钟',
    range: '40 码 (可点地放置 · 10码图腾半径)',
    school: '自然',
    description: '与治疗之雨相同：在 40 码内鼠标点地插下图腾。图腾使 10 码内队友受到伤害降低 10%，并每秒均摊生命百分比，使血线平齐！',
  },
  wind_shear: {
    name: '风剪',
    cost: '1,200 法力值',
    castTime: '瞬发 (不受 GCD 影响)',
    cooldown: '6 秒 (极短 CD 打断)',
    range: '25 码',
    school: '自然',
    description: '用狂暴的气流冲击目标，打断其正在施放的法术，并在 2 秒内阻止其施放该系别法术。萨满超短 CD 打断神技。',
  },
  bloodlust: {
    name: '嗜血 / 英勇',
    cost: '5,200 法力值',
    castTime: '瞬发',
    cooldown: '5 分钟 (疲惫 10 分钟)',
    range: '全团 100 码',
    school: '物理',
    description: '全团狂暴大招！使全队和全团所有成员的急速提高 30%，持续 40 秒。同时施加 10 分钟【疲惫】Debuff，期间无法再次从嗜血/英勇/时间扭曲受益。',
  },
  exhaustion: {
    name: '疲惫',
    cost: '无',
    castTime: '被动',
    cooldown: '10 分钟',
    range: '自身',
    school: '物理',
    description: '筋疲力尽：10 分钟内无法再次从嗜血、英勇或时间扭曲中受益。不可驱散。',
  },
  ancestral_spirit: {
    name: '先祖之魂',
    cost: '6,800 法力值',
    castTime: '10.0 秒 (非战斗状态)',
    cooldown: '无',
    range: '30 码',
    school: '自然',
    description: '召唤先祖的神灵，使一名阵亡的队友重获新生，恢复 35% 生命与法力值。',
  },
  lightning_bolt: {
    name: '闪电箭',
    cost: '1,400 法力值',
    castTime: '2.0 秒 (移动中可施法)',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '向目标射出一道闪电，造成自然伤害，并为施法者恢复法力值。元素萨满核心输出与产能技能。',
  },
  lava_burst: {
    name: '熔岩爆裂',
    cost: '2,200 法力值',
    castTime: '1.5 秒',
    cooldown: '8 秒',
    range: '40 码',
    school: '火焰',
    description: '将熔岩投向目标，造成巨额火焰伤害。若目标身上有烈焰震击效果，则必出暴击！',
  },
  chain_lightning: {
    name: '闪电链',
    cost: '2,200 法力值',
    castTime: '2.0 秒施法（基础 2.0s · 80级满急速 1.33s）',
    cooldown: '3 秒',
    range: '40 码',
    school: '自然',
    description: '射出闪电弹跳至周围最多 4 个目标，造成连锁自然伤害。每次命中敌人时通过【大地之流】为施法者恢复法力值。',
  },
  earth_shield: {
    name: '大地之盾',
    cost: '1,800 法力值',
    castTime: '瞬发',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '为友方目标施加 9 层大地之盾。受击时消耗 1 层回复约 6,800 生命（3 秒内置 CD），并使其受到你的治疗效果提高 20%。坦克保命核心维护技能。',
  },
  unleash_life: {
    name: '生命释放',
    cost: '1,600 法力值',
    castTime: '瞬发',
    cooldown: '15 秒',
    range: '40 码',
    school: '自然',
    description: '释放大地生命武器之力，立即治疗友方目标约 8,500 生命，并使你的下一次直接治疗或治疗之雨效果提高 30%，持续 10 秒。',
  },
  healing_tide: {
    name: '治疗之潮图腾',
    cost: '1,200 法力值',
    castTime: '瞬发',
    cooldown: '3 分钟',
    range: '40 码半径',
    school: '自然',
    description: '召唤治疗之潮图腾，持续 10 秒，每 2 秒为附近最多 5 名伤势最重的友方恢复约 5,200 生命值。恢复萨满团刷大冷却。',
  },
  ascendance: {
    name: '升腾',
    cost: '1,000 法力值',
    castTime: '瞬发',
    cooldown: '3 分钟',
    range: '自身',
    school: '自然',
    description: '化身升腾形态 15 秒：造成的伤害提高 35%。恢复专精额外将你的治疗量 100% 均摊复制给附近最多 5 名受伤友方。',
  },
  ancestral_guidance: {
    name: '先祖指引',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '2 分钟',
    range: '自身',
    school: '自然',
    description: '激活 10 秒：你造成的直接伤害的 40%、直接治疗的 60% 转化为智能群体治疗，均摊给最多 3 名伤势最重的友方。',
  },
  thunderstorm: {
    name: '雷霆风暴',
    cost: '无消耗',
    castTime: '瞬发（不占 GCD）',
    cooldown: '45 秒',
    range: '近身 AoE',
    school: '自然',
    description: '释放雷霆风暴造成自然伤害并击退敌人，同时恢复约 15% 最大法力值。元素萨满紧急回蓝与清怪技能。',
  },
  flame_shock: {
    name: '烈焰震击',
    cost: '7% 基础法力值',
    castTime: '瞬发',
    cooldown: '6 秒 (与大地震击共享)',
    range: '40 码',
    school: '火焰',
    description: '用炽热的火焰冲击目标，造成火焰伤害并在 18 秒内造成持续燃烧。',
  },
  earth_shock: {
    name: '大地震击',
    cost: '8% 基础法力值',
    castTime: '瞬发',
    cooldown: '6 秒',
    range: '40 码',
    school: '自然',
    description: '震击目标造成自然伤害，消耗闪电盾层数造成额外巨量爆发自然伤害。',
  },

  // ── Mage ──────────────────────────────────────
  fireball: {
    name: '火球术',
    cost: '2,400 法力值',
    castTime: '2.25 秒',
    cooldown: '无',
    range: '40 码',
    school: '火焰',
    description: '发射一枚炽热的火球，造成巨量火焰伤害并在 8 秒内造成额外燃烧伤害。火法核心主力输出法术。',
  },
  living_bomb: {
    name: '活动炸弹',
    cost: '2,100 法力值',
    castTime: '瞬发',
    cooldown: '无',
    range: '40 码',
    school: '火焰',
    description: '将目标变成一颗定时活体炸弹，在 12 秒内造成持续火焰伤害。效果结束或目标死亡时引爆，对 10 码内所有敌人造成烈焰 AOE 伤害。',
  },
  pyroblast: {
    name: '炎爆术',
    cost: '3,800 法力值',
    castTime: '3.5 秒 (触发热力迸发时瞬发)',
    cooldown: '无',
    range: '40 码',
    school: '火焰',
    description: '召唤一块巨大的炽热岩石砸向敌人，造成毁灭性的火焰伤害并在 12 秒内造成燃烧持续伤害。',
  },
  combustion: {
    name: '燃烧',
    cost: '2,600 法力值',
    castTime: '瞬发',
    cooldown: '2 分钟',
    range: '40 码',
    school: '火焰',
    description: '将目标身上的所有点燃、活动炸弹和炎爆术 DoT 伤害综合计算，瞬间造成火焰伤害并生成一个合并高频超级燃烧 DoT！火法终极爆发大招。',
  },
  counterspell: {
    name: '法术反制',
    cost: '1,500 法力值',
    castTime: '瞬发 (不受 GCD 影响)',
    cooldown: '24 秒',
    range: '40 码',
    school: '奥术',
    description: '反制目标的法术施放，打断其读条并在 4 秒内无法施放该系别所有法术。法师核心打断技能。',
  },
  time_warp: {
    name: '时间扭曲',
    cost: '4,200 法力值',
    castTime: '瞬发',
    cooldown: '5 分钟 (时空移位 10 分钟)',
    range: '全团 100 码',
    school: '奥术',
    description: '扭曲时间流动，使所有小队和团队成员的急速提高 30%，持续 40 秒。法师版嗜血/英勇。',
  },
  arcane_blast: {
    name: '奥术冲击',
    cost: '1,500 ~ 6,000 法力值 (随充能翻倍)',
    castTime: '2.0 秒',
    cooldown: '无',
    range: '40 码',
    school: '奥术',
    description: '用纯净的奥术能量冲击目标，造成高额奥术伤害。每次施法使奥冲伤害提高 10%，施法时间缩短 0.1 秒，但法力消耗提高 150%，最多叠加 4 层。',
  },
  arcane_missiles: {
    name: '奥术飞弹',
    cost: '触发【飞弹连发】后无消耗',
    castTime: '引导 (2.5 秒)',
    cooldown: '无',
    range: '40 码',
    school: '奥术',
    description: '向目标连续发射 5 波奥术飞弹，造成极高额奥术伤害。只能在造成伤害触发【飞弹连发】增益后施放。',
  },
  arcane_barrage: {
    name: '奥术弹幕',
    cost: '1,800 法力值',
    castTime: '瞬发',
    cooldown: '3 秒',
    range: '40 码',
    school: '奥术',
    description: '向目标发射多枚急速奥术飞弹造成即时爆发伤害，并清空所有奥术冲击充能层数以重置法力消耗。',
  },
  arcane_power: {
    name: '奥术强化',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '1.5 分钟',
    range: '自身',
    school: '奥术',
    description: '唤醒体内的奥术潜能，使你的法术伤害提高 20%，但法术的法力消耗提高 10%，持续 15 秒。奥法主力爆发大招。',
  },
  frostbolt: {
    name: '寒冰箭',
    cost: '2,100 法力值',
    castTime: '2.0 秒',
    cooldown: '无',
    range: '40 码',
    school: '冰霜',
    description: '射出一支寒冰飞箭，造成冰霜伤害并使目标移动速度降低 40%，持续 9 秒。同时有几率触发冰指增益。',
  },
  ice_lance: {
    name: '冰枪术',
    cost: '1,200 法力值',
    castTime: '瞬发',
    cooldown: '无',
    range: '40 码',
    school: '冰霜',
    description: '向目标投掷一柄锋利的冰矛，造成冰霜伤害。对被冰冻的目标造成双倍伤害（配合冰指可视为冻结目标）。',
  },
  deep_freeze: {
    name: '深度冻结',
    cost: '1,800 法力值',
    castTime: '瞬发',
    cooldown: '30 秒',
    range: '30 码',
    school: '冰霜',
    description: '将目标冻结在坚冰中，使其昏迷 5 秒。对永久免疫昏迷的首领级怪物，深度冻结将造成毁灭性的巨额冰霜伤害！',
  },
  frozen_orb: {
    name: '寒冰宝珠',
    cost: '2,600 法力值',
    castTime: '瞬发',
    cooldown: '1 分钟',
    range: '40 码',
    school: '冰霜',
    description: '发射旋转的冰霜宝珠，减缓敌人速度并在经过路径上持续造成范围冰霜伤害。',
  },
  arcane_brilliance: {
    name: '奥术光辉',
    cost: '2,800 法力值',
    castTime: '瞬发',
    cooldown: '无',
    range: '40 码',
    school: '奥术',
    description: '将达拉然肯瑞托的奥术智慧灌注给全团成员，使所有小队和团队成员的法术强度提高 10%，法力值上限提高 400 点，持续 1 小时。',
  },

  // ── Rogue ─────────────────────────────────────
  sinister_strike: {
    name: '影袭',
    cost: '40 能量',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战范围',
    school: '物理',
    description: '凶狠地打击敌人，造成 145% 武器伤害并产生 1 个连击点数。战斗贼核心产星技能。',
  },
  slice_and_dice: {
    name: '切割',
    cost: '25 能量 + 1~5 连击点',
    castTime: '瞬发终结技',
    cooldown: '无',
    range: '自身',
    school: '物理',
    description: '终结技，消耗连击点数使你的近战近身攻击速度提高 40%，持续时间取决于消耗的连击点数。',
  },
  eviscerate: {
    name: '刺骨',
    cost: '35 能量 + 1~5 连击点',
    castTime: '瞬发终结技',
    cooldown: '无',
    range: '近战范围',
    school: '物理',
    description: '终结技，将武器深深刺入目标体内造成大量物理直接伤害，伤害随连击点数显著提高。',
  },
  kick: {
    name: '脚踢',
    cost: '15 能量',
    castTime: '瞬发 (不受 GCD 影响)',
    cooldown: '10 秒',
    range: '近战范围',
    school: '物理',
    description: '快速踢击目标，打断其正在施放的法术，并在 5 秒内使其无法施放该系别所有法术。盗贼核心打断技。',
  },
  adrenaline_rush: {
    name: '冲动',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '2 分钟',
    range: '自身',
    school: '物理',
    description: '激发生命潜能，使你的能量回复速度提高 100%，攻击速度提高 20%，持续 15 秒。战斗贼主力爆发大招。',
  },
  mutilate: {
    name: '毁伤',
    cost: '60 能量',
    castTime: '瞬发',
    cooldown: '无',
    range: '近战范围',
    school: '物理',
    description: '用双匕首同时狠狠刺向目标，造成 200% 武器伤害并产生 2 个连击点数。对中毒目标伤害额外提高 20%。',
  },
  envenom: {
    name: '毒伤',
    cost: '35 能量 + 1~5 连击点',
    castTime: '瞬发终结技',
    cooldown: '无',
    range: '近战范围',
    school: '自然',
    description: '终结技，吞噬目标身上的致命毒药造成即时自然爆发伤害，并使毒药触发几率提高 15%。',
  },
  rupture: {
    name: '割裂',
    cost: '25 能量 + 1~5 连击点',
    castTime: '瞬发终结技',
    cooldown: '无',
    range: '近战范围',
    school: '物理',
    description: '撕裂目标伤口的终结技，在持续时间内造成极高额无视护甲的流血持续伤害。',
  },
  vendetta: {
    name: '宿敌',
    cost: '无消耗',
    castTime: '瞬发',
    cooldown: '2 分钟',
    range: '30 码',
    school: '物理',
    description: '标记一名敌人为死敌，使你对其造成的所有物理与自然伤害提高 20%，持续 20 秒。',
  },
  feint: {
    name: '佯攻',
    cost: '20 能量',
    castTime: '瞬发 (不受 GCD 影响)',
    cooldown: '无',
    range: '自身',
    school: '物理',
    description: '进行佯攻，使你受到的范围攻击 (AoE) 伤害降低 50%，持续 5 秒。无冷却时间，是潜行者应对首领全团 AOE 的核心减伤手段。',
  },
  nourish: {
    name: '滋养',
    cost: '1,800 法力值',
    castTime: '2.5 秒',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '为一名友方目标恢复 9,500 点生命值。若目标身上拥有你的回春术、愈合、生命绽放或野性成长，滋养的治疗效果提高 20%，并可直接刷新目标身上的生命绽放持续时间。',
  },
  natures_cure: {
    name: '自然之愈',
    cost: '2,600 法力值',
    castTime: '瞬发',
    cooldown: '8 秒',
    range: '40 码',
    school: '自然',
    description: '净化一名友方目标，移除其身上所有魔法、诅咒和中毒效果各 1 个（恢复专精核心驱散）。',
  },
  healing_surge: {
    name: '治疗之涌',
    cost: '3,800 法力值',
    castTime: '1.5 秒',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '一次极其迅捷的应急治疗法术，为一名友方目标恢复 16,000 点生命值。法力消耗较高。',
  },
  greater_healing_wave: {
    name: '强效治疗波',
    cost: '4,200 法力值',
    castTime: '2.5 秒',
    cooldown: '无',
    range: '40 码',
    school: '自然',
    description: '引导澎湃的潮汐之力，为一名友方目标恢复 32,000 点大量生命值。单体大抬血核心技能。',
  },
  cleanse_spirit: {
    name: '净化灵魂',
    cost: '2,400 法力值',
    castTime: '瞬发',
    cooldown: '8 秒',
    range: '40 码',
    school: '自然',
    description: '净化一名友方目标，驱散其身上的 1 个诅咒效果；恢复专精下，可同时驱散 1 个魔法效果。',
  },
  remove_curse: {
    name: '解除诅咒',
    cost: '1,500 法力值',
    castTime: '瞬发',
    cooldown: '8 秒',
    range: '40 码',
    school: '奥术',
    description: '解除一名友方目标身上的 1 个诅咒效果。',
  },
  remove_corruption: {
    name: '清除腐蚀',
    cost: '2,200 法力值',
    castTime: '瞬发',
    cooldown: '8 秒',
    range: '40 码',
    school: '自然',
    description: '移除一名友方目标身上的 1 个诅咒和 1 个中毒效果。',
  },
};

for (const tooltipId of Object.keys(SPELL_TOOLTIPS)) {
  if (!DEFAULT_SPELL_ICONS[tooltipId]) {
    const iconHtml = getSpellPaperDollIconHtml(tooltipId);
    DEFAULT_SPELL_ICONS[tooltipId] = iconHtml;
    SPELL_ICONS[tooltipId] = iconHtml;
  }
}

// Auto-populate Lv.80 max-haste tooltips for all spells across all 10 Cataclysm classes
const _schoolCn: Record<string, string> = {
  PHYSICAL: '物理',
  FIRE: '火焰',
  FROST: '冰霜',
  SHADOW: '暗影',
  NATURE: '自然',
  ARCANE: '奥术',
  HOLY: '神圣',
};
const _resCn: Record<string, string> = {
  MANA: '法力值',
  ENERGY: '能量',
  RAGE: '怒气',
  FOCUS: '集中值',
  RUNIC_POWER: '符文能量',
  HOLY_POWER: '神圣能量',
  COMBO_POINTS: '连击点',
  RUNE: '符文',
  NONE: '无消耗',
};
for (const cls of Object.values(ALL_CLASSES_NORMALIZED)) {
  for (const sp of cls.allSpells) {
    if (!SPELL_TOOLTIPS[sp.shortId]) {
      const hastedMs = sp.castTimeMs > 0 ? getHastedCastTimeMs(sp.castTimeMs, LEVEL_80_MAX_HASTE) : 0;
      SPELL_TOOLTIPS[sp.shortId] = {
        name: sp.name,
        cost: sp.resourceCostAmount > 0 ? `${sp.resourceCostAmount} ${_resCn[sp.resourceKind] || sp.resourceKind}` : '无消耗',
        castTime:
          sp.castTimeMs <= 0
            ? (sp.gcdCategory === 'OFF_GCD' ? '瞬发（不占 GCD）' : '瞬发')
            : `${(hastedMs / 1000).toFixed(2)} 秒施法（基础 ${(sp.castTimeMs / 1000).toFixed(1)}s）`,
        cooldown: sp.cooldownMs > 0 ? `${(sp.cooldownMs / 1000).toFixed(sp.cooldownMs % 1000 ? 1 : 0)} 秒` : '无冷却',
        range: sp.school === 'PHYSICAL' && sp.classId !== 'HUNTER' ? '近战范围' : '40 码',
        school: _schoolCn[sp.school] || sp.school,
        description: sp.description,
      };
    }
  }
}

for (const tooltipId of Object.keys(SPELL_TOOLTIPS)) {
  if (!DEFAULT_SPELL_ICONS[tooltipId]) {
    const iconHtml = getSpellPaperDollIconHtml(tooltipId);
    DEFAULT_SPELL_ICONS[tooltipId] = iconHtml;
    SPELL_ICONS[tooltipId] = iconHtml;
  }
}

// ============================================================
// 外部美术资源 (\ART\resources\) 图标加载与同步机制
// 优先从 \ART\resources\ 寻找图片（如宁静技能存在 Tranquility.jpg 就用它，否则用自绘画）
// ============================================================

import {
  CUSTOM_ART_URLS,
  CUSTOM_CLASS_ART_URLS,
  initArtResourceIcons as loadArtResourceIcons,
  subscribeToIconChanges,
  findMatchingArtFile,
} from './iconLoader.js';
import { getDungeonCertificatePixelDataUrl } from '../canvas/pixelPaperDoll/dungeonCertificateIcons.js';

export {
  CUSTOM_ART_URLS,
  CUSTOM_CLASS_ART_URLS,
  subscribeToIconChanges,
  findMatchingArtFile,
};

/**
 * 浏览器启动进游戏前下载并校验 ART/resources 像素图标：
 * 命中本地 IndexedDB Hash 缓存直接复用，未命中或 Hash 变更时从服务端下载。
 */
export async function initArtResourceIcons(
  onProgress?: import('./iconLoader.js').ArtLoadProgressCallback
) {
  return loadArtResourceIcons(
    SPELL_ICONS,
    DEFAULT_SPELL_ICONS,
    SPELL_TOOLTIPS,
    CLASS_PIXEL_AVATARS,
    DEFAULT_CLASS_PIXEL_AVATARS,
    onProgress
  );
}

/**
 * 获取技能/Buff 图标 HTML（统一缓存管理）：
 * 优先使用已下载并缓存的 \ART\resources\ 像素资源；否则生成纸娃娃像素图标并写入同一套缓存字典。
 */
export function getSpellIcon(spellId: string, fallback?: string): string {
  if (!spellId) return fallback || '';
  const existing = SPELL_ICONS[spellId];
  if (existing) return existing;
  if (fallback) return fallback;
  const def = DEFAULT_SPELL_ICONS[spellId];
  if (def) {
    SPELL_ICONS[spellId] = def;
    return def;
  }
  const generated = getSpellPaperDollIconHtml(spellId);
  if (generated) {
    DEFAULT_SPELL_ICONS[spellId] = generated;
    SPELL_ICONS[spellId] = generated;
  }
  return generated;
}

/** 职业头像 HTML：优先资源图，否则手绘 */
export function getClassAvatar(classId: ClassId | string): string {
  return (
    CLASS_PIXEL_AVATARS[classId as ClassId] ||
    DEFAULT_CLASS_PIXEL_AVATARS[classId as ClassId] ||
    ''
  );
}

/**
 * 获取技能在 \ART\resources\ 中的图片 URL（若不存在则返回 null）
 */
export function getSpellIconUrl(spellId: string): string | null {
  return CUSTOM_ART_URLS[spellId] || null;
}

export function getClassAvatarUrl(classId: string): string | null {
  return CUSTOM_CLASS_ART_URLS[classId] || null;
}

/** 获取副本通关奖励保底徽章图标 URL（纸娃娃像素风格，支持 dungeonId 或中文副本名） */
export function getDungeonRewardIconUrl(dungeonIdOrName: string): string | null {
  const raw = (dungeonIdOrName || '').trim();
  if (!raw) return null;
  return getDungeonCertificatePixelDataUrl(raw);
}

/**
 * 判断指定技能/Buff 是否正在使用来自 \ART\resources\ 的外部资源图标
 */
export function isArtResourceIcon(spellId: string): boolean {
  return Boolean(CUSTOM_ART_URLS[spellId]);
}

export function isClassArtResourceIcon(classId: string): boolean {
  return Boolean(CUSTOM_CLASS_ART_URLS[classId]);
}

