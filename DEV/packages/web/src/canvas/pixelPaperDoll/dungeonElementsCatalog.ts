/**
 * 全 6 副本待重绘元素完整盘点（直接扫描 engine/src/bosses、DungeonMazeProfiles、CombatCanvas 提取）
 * 用于分批像素重绘审批与一键迁移追踪。
 */
export interface DungeonElementAudit {
  id: string;
  name: string;
  tier: '5人本' | '20人团本';
  themeName: string;
  paletteHex: string[];
  bosses: string[];
  mazeTrash: string[];
  summonedAdds: string[];
  specialTerrain: string[];
  specialVfx: string[];
}

export const DUNGEON_ELEMENTS_CATALOG: DungeonElementAudit[] = [
  {
    id: 'shadowfang_keep',
    name: '影牙城堡',
    tier: '5人本',
    themeName: '青石暗堡（阴冷石砖 + 暖黄壁炉火把）',
    paletteHex: ['#3a3a42', '#1a1a22', '#6b7280', '#f59e0b'],
    bosses: [
      '亚什布里男爵',
      '席瓦莱恩男爵',
      '指挥官斯普林瓦尔',
      '沃登勋爵',
      '高弗雷勋爵',
    ],
    mazeTrash: [
      '影牙巡逻狼人 (WORGEN_PATROL)',
      '狂暴黑狼守卫 (DARK_WOLF)',
      '堕落庄园仆从',
      '嚎叫暗影猎手',
      '血牙斥候',
    ],
    summonedAdds: [
      '狼人之灵 (summon_worgen · 席瓦莱恩)',
      '哀嚎卫兵 (wailing_guardsman · 斯普林瓦尔)',
      '痛苦军官 (tormented_officer · 斯普林瓦尔)',
      '嗜血食尸鬼 (bloodthirsty_ghoul · 高弗雷)',
    ],
    specialTerrain: [
      '暗绿亵渎毒池 (斯普林瓦尔 DAMAGE_ZONE)',
      '寒冰碎片冰刺区 (沃登 DAMAGE_ZONE)',
      '青石暗堡走廊火把与石柱',
    ],
    specialVfx: [
      '窒息术浮空锁链 + 苦痛灾厄脉冲 (亚什布里)',
      '背信之盾正面锥形预警 (斯普林瓦尔 CONE_WARNING)',
      '三色魔药投掷抛物线 + 毒/冰药雾 (沃登)',
      '双枪弹幕扇形扫射 + 诅咒之弹弹道 (高弗雷)',
    ],
  },
  {
    id: 'deadmines',
    name: '死亡矿井',
    tier: '5人本',
    themeName: '蒸汽矿道（矿石木梁 + 琥珀矿灯）',
    paletteHex: ['#3f3a32', '#1c1814', '#d97706', '#fbbf24'],
    bosses: [
      '戈洛克托克',
      '赫利克斯·碎轮',
      '死神 5000',
      '撕心船长利普斯纳尔',
      '曲奇',
      '梵妮莎·范克里夫',
    ],
    mazeTrash: [
      '迪菲亚矿工 (DEFIAS_MINER)',
      '地精技师 (GOBLIN_TECH)',
      '机械监工',
      '海盗水手',
      '伐木场劳工',
    ],
    summonedAdds: [
      '笨拙木虱 (oaf · 赫利克斯骑乘)',
      '熔渣 (molten_slag · 死神 5000)',
      '蒸汽 (vapor · 撕心船长)',
      '狂怒狼人 (nightmare_worgen · 梵妮莎)',
    ],
    specialTerrain: [
      '旋转火墙节点 (glubtok_firewall · 戈洛克托克)',
      '粘性炸弹地面雷区 (赫利克斯 DAMAGE_ZONE)',
      '好食物🍖 / 坏食物☠️ 交互地标 (cookie_good_food / cookie_bad_food · 曲奇)',
      '铁甲舰甲板与蒸汽管道',
    ],
    specialVfx: [
      '火焰之拳 / 冰霜之拳双属性爆发 (戈洛克托克)',
      '胸弹定时引爆点名 (赫利克斯)',
      '收割锥形预警 + 过载闪电环 (死神 5000)',
      '迷雾降临全屏暗雾 + 撕喉冲锋残影 (撕心船长)',
      '偏折反伤护盾 + 烈焰爆全屏引爆 (梵妮莎)',
    ],
  },
  {
    id: 'scarlet_monastery',
    name: '血色修道院',
    tier: '5人本',
    themeName: '白石回廊（大理石砖 + 血红旗帜与圣焰）',
    paletteHex: ['#4a4040', '#2a1e1e', '#dc2626', '#f87171'],
    bosses: [
      '审讯员韦沙斯',
      '血法师萨尔诺斯',
      '驯犬者洛克希',
      '奥法师杜安',
      '赫洛德',
      '莫格莱尼与怀特迈恩',
    ],
    mazeTrash: [
      '血色新兵 (SCARLET_FOOTMAN)',
      '血色僧侣 (SCARLET_ACOLYTE)',
      '血色百夫长',
      '血色追踪者',
    ],
    summonedAdds: [
      '猎犬 (hunting_hound · 洛克希)',
      '血色学徒 (scarlet_trainee · 赫洛德)',
      '大检察官怀特迈恩 (whitemane · 双 Boss 阶段出场)',
    ],
    specialTerrain: [
      '奥术爆炸扩散火环 (杜安 DAMAGE_ZONE)',
      '旋风斩危险路径区 (赫洛德 DAMAGE_ZONE)',
      '白石修道院红毯与血色十字旗',
    ],
    specialVfx: [
      '暗言术：痛暗影咒印 + 惩击圣光束 (韦沙斯)',
      '火焰新星 + 烈焰尖刺 (萨尔诺斯)',
      '奥术气泡免疫护罩 + 变形术绵羊 (杜安)',
      '旋风斩高速像素刀风 (赫洛德)',
      '怀特迈恩圣光复活光柱 + 制裁之锤 (大教堂双王)',
    ],
  },
  {
    id: 'stratholme',
    name: '斯坦索姆',
    tier: '5人本',
    themeName: '焦土街巷（焚城余烬 + 幽暗亡灵火）',
    paletteHex: ['#3a322c', '#1a1410', '#ea580c', '#fb923c'],
    bosses: [
      '炮手威利',
      '巴纳扎尔',
      '屠宰房助手拉姆斯登',
      '瑞文戴尔男爵',
    ],
    mazeTrash: [
      '天灾憎恶 (SCOURGE_ABOM)',
      '石像鬼哨兵 (GARGOYLE_SENTRY)',
      '血色火枪手',
      '通灵塔侍僧',
      '食尸鬼群',
    ],
    summonedAdds: [
      '血色火枪手 (rifleman · 炮手威利)',
      '屠宰场亡灵 (undead_add · 拉姆斯登)',
      '骷髅战士 (skeleton · 瑞文戴尔男爵)',
    ],
    specialTerrain: [
      '焚烧街巷火堆与焦土路障',
      '亡灵通灵阵地砖与屠宰房铁栅',
    ],
    specialVfx: [
      '火枪齐射弹道 + 击退冲击波 (炮手威利)',
      '心灵控制紫红连线 + 群体恐惧波纹 (巴纳扎尔)',
      '践踏地面裂纹震荡 (拉姆斯登)',
      '暗影打击 + 顺劈斩 + 死亡契约吞噬骷髅光束 (瑞文戴尔)',
    ],
  },
  {
    id: 'zulgurub',
    name: '祖尔格拉布',
    tier: '5人本',
    themeName: '丛林神殿（青苔石阶 + 毒绿火盆）',
    paletteHex: ['#2f3a28', '#141a10', '#84cc16', '#a3e635'],
    bosses: [
      '高阶祭司温诺希斯',
      '血领主曼多基尔',
      '高阶祭司基尔娜拉',
      '赞吉尔',
      '碎神者金度',
    ],
    mazeTrash: [
      '古拉巴什狂战士 (TROLL_BERSERKER)',
      '剧毒术士 (VENOM_WARLOCK)',
      '毒蜂群',
      '巨魔猎头者',
      '神殿守卫',
    ],
    summonedAdds: [
      '血毒触须 (bloodvenom · 温诺希斯)',
      '迅猛龙奥根 (ohgan · 曼多基尔)',
      '神殿豹 (panther · 基尔娜拉)',
      '赞吉利僵尸 / 古拉巴什狂战士 (赞吉尔)',
      '脆弱屏障 (brittle_barrier) + 古拉巴什之魂 (spirit · 金度)',
    ],
    specialTerrain: [
      '冰釜❄️ / 火釜🔥 / 毒釜☠️ 三色交互大锅 (cauldron_marker_frost/fire/toxic · 赞吉尔)',
      '毒液迷宫毒池 (温诺希斯 DAMAGE_ZONE)',
      '毁灭猛击落点区 (曼多基尔) + 躯体猛击破盾区 (金度)',
    ],
    specialVfx: [
      '毒性链接双人绿毒锁链 + 毒液喷溅 (温诺希斯)',
      '斩首点名红叉 + 放血红光连线 (曼多基尔)',
      '痛苦波暗影冲击 (基尔娜拉)',
      '哈卡之影灵界紫雾滤镜 + 锁链碎裂 (金度)',
    ],
  },
  {
    id: 'dragon_soul',
    name: '巨龙之魂',
    tier: '20人团本',
    themeName: '暮光熔岩（黑曜石地砖 + 暮光紫与熔岩橙）',
    paletteHex: ['#2a1520', '#12080e', '#a855f7', '#fb923c'],
    bosses: [
      '莫卓克',
      '督军佐诺兹',
      '不眠的约萨希',
      '缚风者哈甲拉',
      '奥卓克希昂',
      '战争领主黑角',
      '死亡之翼的背脊',
      '死亡之翼的疯狂',
    ],
    mazeTrash: [
      '暮光狂热龙人 (TWILIGHT_DRAKONID)',
      '炽热熔岩幼龙 (LAVA_DRAKE)',
      '暮光腐化织法者 (TWILIGHT_VOIDWEAVER)',
      '巨龙之魂毁灭者 (DRAGON_ANNIHILATOR)',
    ],
    summonedAdds: [
      '六色软泥血滴：血红/酸绿/暗黄/钴蓝/暗紫/深黑 (yorsahj_blood_* · 约萨希)',
      '冰霜之墓 (ice_tomb) + 传导水晶 (conductive_crystal · 哈甲拉)',
      '暮光龙 (skyfire_drake) + 龙喉强袭者 (skyfire_assault · 黑角)',
      '腐蚀触须 (corruption) + 丑陋的融合怪 (residue · 背脊)',
      '死亡之翼四肢触角 (limb) + 源质箭 (elementium_bolt · 疯狂)',
    ],
    specialTerrain: [
      '碎石柱安全区遮挡石柱 (morchok_pillar · 莫卓克)',
      '共鸣水晶蓝晶分摊点 (resonating_crystal · 莫卓克)',
      '崩解之球紫圈弹射目标点 (zonozz_ball_target · 佐诺兹)',
      '天火号飞艇甲板 + 甲板燃烧火区 + 暮光猛攻大紫圈 (黑角)',
      '龙背装甲板与血浆灼热坑 (背脊)',
    ],
    specialVfx: [
      '大地黑血沸腾全屏扩散 + 共鸣水晶连线 (莫卓克)',
      '崩解之球虚空弹球轨迹 + 黑血阶段全屏紫雾 (佐诺兹)',
      '冰枪齐射 + 闪电风暴传导链 + 旋转冰墙 (哈甲拉)',
      '暮光时刻全屏紫雷 + 凋零之光 + 暮光领域进出切换 (奥卓克希昂)',
      '冲击波锥形 + 源质箭陨石坠落 + 大灾变全屏蓄力 (黑角 / 疯狂)',
    ],
  },
];
