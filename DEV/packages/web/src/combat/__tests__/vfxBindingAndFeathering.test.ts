import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveAoeRingVisualTheme, RANGE_40YD_PX, type Unit } from '@cata-raid-sim/engine';
import { resolveGeneralRingFeatherSpec } from '../../canvas/pixelPaperDoll/pixelVfx.js';
import {
  HEAVY_HIT_DURATION_MS,
  isEnemyActorStrict,
  isHeavyHitDamage,
  resolveAoeParticlePixelScale,
  resolveCharacterActionState,
  resolveCombatActionPixelVfx,
  resolveCombatVfxDepth,
  resolveMazePlayerVfx,
  resolveMazeTrashVfx,
  resolveUnitCcVfx,
  resolveUnitVfxAnchors,
  resolveVfxEntityScaleFactor,
  resolveVfxScreenEndpoints,
} from '../vfxBindingResolver.js';

function makeUnit(partial: Partial<Unit> & Pick<Unit, 'id' | 'name' | 'classId' | 'role'>): Unit {
  return {
    isPlayer: false,
    isAlive: true,
    alive: true,
    hp: 100_000,
    maxHp: 100_000,
    absorb: 0,
    resources: [],
    buffs: [],
    threatTable: [],
    position: { x: 200, y: 200 },
    stats: {
      attackPower: 500,
      spellPower: 500,
      critChance: 0.1,
      haste: 0.1,
      armor: 100,
      spellResist: 0,
      block: 0,
      parry: 0,
      dodge: 0.05,
      mastery: 0.1,
      versatility: 0,
      speed: 0,
    },
    ...partial,
  } as Unit;
}

describe('vfxBindingResolver & healing terrain / feathering rules', () => {
  it('玩家有害技能携带 ENEMY visualTone 不会被误判为 Boss/敌对单位', () => {
    const player = makeUnit({ id: 'p1', name: '法爷', classId: 'MAGE', role: 'DPS', isPlayer: true });
    const boss = makeUnit({ id: 'boss_godfrey', name: '高弗雷勋爵', classId: 'BOSS', role: 'ENEMY', unitKind: 'BOSS' });
    const add = makeUnit({ id: 'add_1', name: '火枪手', classId: 'NPC', role: 'ENEMY', unitKind: 'ADD', summonSpellId: 'rifleman' });

    assert.equal(isEnemyActorStrict(player, 'p1'), false);
    assert.equal(isEnemyActorStrict(boss, 'boss'), true);
    assert.equal(isEnemyActorStrict(add, 'add_1'), true);

    const playerBolt = resolveCombatActionPixelVfx({
      action: { actorId: 'p1', spellId: 'mage_fireball', spellName: '火球术', kind: 'CAST_LAND', visualTone: 'ENEMY' },
      actorUnit: player,
      playerScale: 0.384,
    });
    assert.ok(playerBolt);
    assert.equal(playerBolt.kind, 'ranged_single');
    assert.equal(playerBolt.theme, 'fire');
    assert.ok(playerBolt.scaleMult < 0.5, 'player projectile must use playerScale rather than boss 1.55 scale');
  });

  it('Boss 技能与武器/远程近战类型一致：高弗雷双枪/威利火枪远程，赫洛德重剑旋风，怀特迈恩光柱，瑞文戴尔契约光束', () => {
    const godfrey = makeUnit({ id: 'boss_godfrey', name: '高弗雷勋爵', classId: 'BOSS', role: 'ENEMY', unitKind: 'BOSS' });
    assert.equal(
      resolveCombatActionPixelVfx({
        action: { actorId: 'boss', spellId: 'auto_attack', kind: 'MELEE', visualTone: 'ENEMY' },
        actorUnit: godfrey,
        playerScale: 0.384,
      })?.kind,
      'ranged_single'
    );
    const barrage = resolveCombatActionPixelVfx({
      action: { actorId: 'boss', spellId: 'pistol_barrage', spellName: '双枪弹幕', kind: 'INSTANT', visualTone: 'ENEMY' },
      actorUnit: godfrey,
      playerScale: 0.384,
    });
    assert.equal(barrage?.kind, 'boss_cone');
    assert.equal(barrage?.useActorAsTarget, false);

    const herod = makeUnit({ id: 'boss_herod', name: '赫洛德', classId: 'BOSS', role: 'ENEMY', unitKind: 'BOSS' });
    assert.equal(
      resolveCombatActionPixelVfx({
        action: { actorId: 'boss', spellId: 'herod_strike', spellName: '十字军打击', kind: 'INSTANT', visualTone: 'ENEMY' },
        actorUnit: herod,
        playerScale: 0.384,
      })?.kind,
      'melee_sword_single'
    );
    assert.equal(
      resolveCombatActionPixelVfx({
        action: { actorId: 'boss', spellId: 'herod_charge', spellName: '冲锋', kind: 'INSTANT', visualTone: 'ENEMY' },
        actorUnit: herod,
        playerScale: 0.384,
      })?.kind,
      'charge_afterimage'
    );

    const whitemane = makeUnit({ id: 'boss_whitemane', name: '怀特迈恩', classId: 'BOSS', role: 'ENEMY', unitKind: 'BOSS' });
    const resVfx = resolveCombatActionPixelVfx({
      action: { actorId: 'boss', spellId: 'whitemane_resurrection', spellName: '怀特迈恩·复活', kind: 'INSTANT', visualTone: 'ENEMY' },
      actorUnit: whitemane,
      playerScale: 0.384,
    });
    assert.equal(resVfx?.kind, 'sm_resurrection_pillar');
    assert.equal(resVfx?.theme, 'holy');

    const rivendare = makeUnit({ id: 'boss_rivendare', name: '瑞文戴尔男爵', classId: 'BOSS', role: 'ENEMY', unitKind: 'BOSS' });
    assert.equal(
      resolveCombatActionPixelVfx({
        action: { actorId: 'boss', spellId: 'death_pact', spellName: '死亡契约', kind: 'INSTANT', visualTone: 'ENEMY' },
        actorUnit: rivendare,
        playerScale: 0.384,
      })?.kind,
      'sh_death_pact_beam'
    );
  });

  it('玩家与迷宫小怪武器匹配：血色步兵/增强萨/野德长柄突刺，追踪者猎弓/猎人射击远程，链式治疗与闪电链正确分发', () => {
    assert.equal(resolveMazeTrashVfx('SCARLET_FOOTMAN', '血色步兵').kind, 'melee_spear_single');
    assert.equal(resolveMazeTrashVfx('SCARLET_CENTURION', '血色百夫长').kind, 'melee_spear_single');
    assert.equal(resolveMazeTrashVfx('SCARLET_TRACKER', '血色追踪者').kind, 'ranged_single');
    assert.equal(resolveMazeTrashVfx('LAVA_DRAKE', '熔岩幼龙').theme, 'fire');
    assert.equal(resolveMazeTrashVfx('SCARLET_ACOLYTE', '血色侍僧').theme, 'holy');

    const enhShaman = makeUnit({ id: 's1', name: '萨满', classId: 'SHAMAN', spec: 'ENHANCEMENT', role: 'DPS' });
    const feral = makeUnit({ id: 'd1', name: '野德', classId: 'DRUID', spec: 'FERAL', role: 'DPS' });
    const hunter = makeUnit({ id: 'h1', name: '猎人', classId: 'HUNTER', spec: 'MARKSMANSHIP', role: 'DPS' });
    const ret = makeUnit({ id: 'p2', name: '惩戒', classId: 'PALADIN', spec: 'RETRIBUTION', role: 'DPS' });

    assert.equal(resolveMazePlayerVfx(enhShaman).kind, 'melee_spear_single');
    assert.equal(resolveMazePlayerVfx(feral).kind, 'melee_spear_single');
    assert.equal(resolveMazePlayerVfx(hunter).kind, 'ranged_single');
    assert.equal(resolveMazePlayerVfx(ret).kind, 'melee_sword_single');

    assert.equal(
      resolveCombatActionPixelVfx({
        action: { actorId: 'h1', spellId: 'hunter_kill_command', spellName: '杀戮命令', kind: 'INSTANT' },
        actorUnit: hunter,
        playerScale: 0.384,
      })?.kind,
      'ranged_single'
    );
    assert.equal(
      resolveCombatActionPixelVfx({
        action: { actorId: 'p2', spellId: 'paladin_judgement', spellName: '审判', kind: 'INSTANT' },
        actorUnit: ret,
        playerScale: 0.384,
      })?.kind,
      'ranged_single'
    );

    const chainHeal = resolveCombatActionPixelVfx({
      action: { actorId: 's1', spellId: 'shaman_chain_heal', spellName: '治疗链', kind: 'CAST_LAND', visualTone: 'HEAL' },
      actorUnit: enhShaman,
      playerScale: 0.384,
    });
    assert.equal(chainHeal?.kind, 'chain_bounce');
    assert.equal(chainHeal?.theme, 'nature');
  });

  it('玩家治疗类地形原则为绿色（百花/治疗之潮/圣光井），允许治疗之雨为蓝色例外', () => {
    const restoShaman = makeUnit({ id: 's2', name: '奶萨', classId: 'SHAMAN', spec: 'RESTORATION', role: 'HEALER' });
    const rainFx = resolveCombatActionPixelVfx({
      action: { actorId: 's2', spellId: 'healing_rain', spellName: '治疗之雨', kind: 'INSTANT', visualTone: 'HEAL', radius: 60 },
      actorUnit: restoShaman,
      playerScale: 0.384,
    });
    assert.equal(rainFx?.kind, 'ranged_aoe');
    assert.equal(rainFx?.theme, 'frost');
    assert.equal(rainFx?.groundRadiusPx, 60);

    assert.equal(resolveAoeRingVisualTheme({ groundKind: 'HEAL_ZONE', spellId: 'healing_rain' }), 'frost');
    assert.equal(resolveAoeRingVisualTheme({ groundKind: 'HEAL_ZONE', spellId: 'swiftmend' }), 'nature');
    assert.equal(resolveAoeRingVisualTheme({ groundKind: 'TOTEM', spellId: 'healing_tide' }), 'nature');
    assert.equal(resolveAoeRingVisualTheme({ groundKind: 'TOTEM', spellId: 'lightwell' }), 'nature');
  });

  it('超大半径光圈（如 40 码治疗之潮图腾 320px）提前羽化并提高外圈透明度', () => {
    const small = resolveGeneralRingFeatherSpec(60);
    assert.equal(small.featherStart, 0.9);
    assert.equal(small.alphaMultiplier, 1);

    const tide = resolveGeneralRingFeatherSpec(RANGE_40YD_PX);
    assert.ok(tide.featherStart <= 0.3, `expected early featherStart <= 0.3 for 320px, got ${tide.featherStart}`);
    assert.ok(tide.alphaMultiplier <= 0.65, `expected lower base alpha for 320px outer transparency, got ${tide.alphaMultiplier}`);
  });

  it('特效深度遮挡：Boss 背面打斗与飞行中投射物深度小于 Boss（被遮挡），正面打斗深度大于 Boss（可见）', () => {
    const depthAt = (_wx: number, wy: number) => wy;
    const bossY = 200;

    // 玩家站在 Boss 背面 (y=170) 打 Boss (y=200) -> 碰撞在 Boss 背面，depth < 200，被 Boss 遮挡
    const backMeleeDepth = resolveCombatVfxDepth({
      kind: 'melee_sword_single',
      fromX: 300,
      fromY: 170,
      toX: 300,
      toY: bossY,
      progress: 0.5,
      depthAt,
    });
    assert.ok(backMeleeDepth < bossY, `expected back melee depth < ${bossY}, got ${backMeleeDepth}`);

    // 坦克站在 Boss 正面 (y=240) 打 Boss (y=200) -> depth > 200，正常显示在 Boss 身前
    const frontMeleeDepth = resolveCombatVfxDepth({
      kind: 'melee_sword_single',
      fromX: 300,
      fromY: 240,
      toX: 300,
      toY: bossY,
      progress: 0.5,
      depthAt,
    });
    assert.ok(frontMeleeDepth > bossY, `expected front melee depth > ${bossY}, got ${frontMeleeDepth}`);

    // Boss 背面玩家身上的治疗/锁链 (y=175) -> depth < 200，被 Boss 遮挡
    const behindHealDepth = resolveCombatVfxDepth({
      kind: 'heal_single',
      fromX: 280,
      fromY: 250,
      toX: 300,
      toY: 175,
      progress: 0.4,
      depthAt,
    });
    assert.ok(behindHealDepth < bossY);

    // 全屏压制迷雾始终位于顶层
    const veilDepth = resolveCombatVfxDepth({
      kind: 'void_mists_veil',
      fromX: 200,
      fromY: 200,
      toX: 200,
      toY: 200,
      progress: 0.5,
      depthAt,
    });
    assert.equal(veilDepth, Number.POSITIVE_INFINITY);
  });

  it('特效尺寸动态匹配目标大小，治疗之雨雨滴保持精细像素比例而非按区域半径等比暴涨', () => {
    // 治疗之雨颗粒在 zoom=4 时应保持约 1.5x（而非 60/32*4 = 7.5x 的巨型雨柱）
    const rainParticle5Man = resolveAoeParticlePixelScale(0.384, 4);
    const rainParticle20Man = resolveAoeParticlePixelScale(0.2688, 4);
    assert.ok(rainParticle5Man <= 1.8 && rainParticle5Man >= 1.2, `got ${rainParticle5Man}`);
    assert.ok(rainParticle20Man < rainParticle5Man, '20-man particle scale should shrink proportionally');

    // 小怪体型系数应随幼龙 (1.35) vs 猎犬 (0.78) 动态缩放
    const drake = makeUnit({ id: 'add_drake', name: '熔岩幼龙', classId: 'NPC', role: 'ENEMY', unitKind: 'ADD' });
    const hound = makeUnit({ id: 'add_hound', name: '猎犬', classId: 'NPC', role: 'ENEMY', unitKind: 'ADD' });
    const drakeScale = resolveVfxEntityScaleFactor({
      unit: drake,
      actorId: drake.id,
      playerScale: 0.384,
      bossScale: 0.627,
      monsterScale: 0.6,
      monsterBodyScale: 1.35,
    });
    const houndScale = resolveVfxEntityScaleFactor({
      unit: hound,
      actorId: hound.id,
      playerScale: 0.384,
      bossScale: 0.627,
      monsterScale: 0.6,
      monsterBodyScale: 0.78,
    });
    assert.ok(drakeScale > houndScale);
  });

  it('恐惧、心控、沉默、变形、昏迷、冰墓与窒息等控制 Buff 均有对应主题的持久像素特效绑定', () => {
    const mkBuffed = (spellId: string, tags: string[]) =>
      makeUnit({
        id: 'u_cc',
        name: '受控角色',
        classId: 'PRIEST',
        role: 'HEALER',
        buffs: [{ id: 'b1', spellId, name: spellId, kind: 'DEBUFF', tags, durationMs: 4000, remainingMs: 4000 }] as any,
      });

    assert.deepEqual(resolveUnitCcVfx(mkBuffed('ripsnarl_fear', ['STUN', 'DEBUFF'])), {
      kind: 'cc_imprison',
      theme: 'shadow',
    });
    assert.deepEqual(resolveUnitCcVfx(mkBuffed('balnazzar_fear', ['STUN', 'DEBUFF'])), {
      kind: 'cc_imprison',
      theme: 'shadow',
    });
    assert.deepEqual(resolveUnitCcVfx(mkBuffed('yorsahj_mind_control', ['STUN', 'DEBUFF'])), {
      kind: 'cc_imprison',
      theme: 'shadow',
    });
    assert.deepEqual(resolveUnitCcVfx(mkBuffed('doan_silence', ['SILENCE', 'DEBUFF'])), {
      kind: 'cc_imprison',
      theme: 'frost',
    });
    assert.deepEqual(resolveUnitCcVfx(mkBuffed('doan_polymorph', ['STUN', 'DEBUFF'])), {
      kind: 'cc_imprison',
      theme: 'frost',
    });
    assert.deepEqual(resolveUnitCcVfx(mkBuffed('ice_tomb', ['CC', 'STUN', 'DEBUFF'])), {
      kind: 'cc_imprison',
      theme: 'frost',
    });
    assert.deepEqual(resolveUnitCcVfx(mkBuffed('hammer_of_justice', ['STUN', 'DEBUFF'])), {
      kind: 'cc_imprison',
      theme: 'holy',
    });
    assert.equal(resolveUnitCcVfx(makeUnit({ id: 'u_ok', name: '正常角色', classId: 'MAGE', role: 'DPS' })), null);
  });

  it('角色受击触发阈值：单次伤害 >=20% 最大生命 或 >=30% 剩余生命，持续 0.5s，且优先级 受击 > 走路 > 施法 > 呼吸', () => {
    assert.equal(HEAVY_HIT_DURATION_MS, 500);
    // 满血 10000：受 1900 伤害 (<20% 且 <30%) 不触发；受 2000 (>=20% maxHp) 触发
    assert.equal(isHeavyHitDamage(1900, 10_000, 10_000), false);
    assert.equal(isHeavyHitDamage(2000, 10_000, 10_000), true);
    // 残血 2000 / 10000：受 600 伤害 (仅 6% maxHp，但达 30% 剩余血量) 触发；599 不触发
    assert.equal(isHeavyHitDamage(599, 10_000, 2_000), false);
    assert.equal(isHeavyHitDamage(600, 10_000, 2_000), true);

    // 严格优先级：受击 > 走路 > 施法 > 呼吸
    assert.equal(resolveCharacterActionState({ isHit: true, isMoving: true, isCasting: true }), 'hit');
    assert.equal(resolveCharacterActionState({ isHit: false, isMoving: true, isCasting: true }), 'move');
    assert.equal(resolveCharacterActionState({ isHit: false, isMoving: false, isCasting: true }), 'cast');
    assert.equal(resolveCharacterActionState({ isHit: false, isMoving: false, isCasting: false }), 'idle');
  });

  it('小怪普攻与技能动作按武器类型正确解析为近战/长矛/远程对应像素特效', () => {
    const rifleman = makeUnit({ id: 'add_rifle_1', name: '血色火枪手', classId: 'NPC', role: 'ENEMY', unitKind: 'ADD', summonSpellId: 'rifleman' });
    const footman = makeUnit({ id: 'add_foot_1', name: '血色步兵', classId: 'NPC', role: 'ENEMY', unitKind: 'ADD', summonSpellId: 'scarlet_footman' });
    const ghoul = makeUnit({ id: 'add_ghoul_1', name: '嗜血食尸鬼', classId: 'NPC', role: 'ENEMY', unitKind: 'ADD', summonSpellId: 'bloodthirsty_ghoul' });
    const tank = makeUnit({ id: 'tank1', name: '坦克', classId: 'DK', role: 'TANK' });

    const rifleFx = resolveCombatActionPixelVfx({
      action: { actorId: rifleman.id, spellId: 'auto_attack', spellName: '血色火枪手 攻击', kind: 'INSTANT', targetId: tank.id, visualTone: 'ENEMY' },
      actorUnit: rifleman,
      targetUnit: tank,
      playerScale: 0.384,
      bossScale: 0.6,
    });
    assert.equal(rifleFx?.kind, 'ranged_single');
    assert.equal(rifleFx?.theme, 'fire');

    const footmanFx = resolveCombatActionPixelVfx({
      action: { actorId: footman.id, spellId: 'auto_attack', spellName: '血色步兵 攻击', kind: 'INSTANT', targetId: tank.id, visualTone: 'ENEMY' },
      actorUnit: footman,
      targetUnit: tank,
      playerScale: 0.384,
      bossScale: 0.6,
    });
    assert.equal(footmanFx?.kind, 'melee_spear_single');

    const ghoulFx = resolveCombatActionPixelVfx({
      action: { actorId: ghoul.id, spellId: 'auto_attack', spellName: '嗜血食尸鬼 攻击', kind: 'INSTANT', targetId: tank.id, visualTone: 'ENEMY' },
      actorUnit: ghoul,
      targetUnit: tank,
      playerScale: 0.384,
      bossScale: 0.6,
    });
    assert.equal(ghoulFx?.kind, 'melee_sword_single');
  });

  it('特效起终点锚点：近战/投掷物从武器挥出，投掷物落入目标中间30%身体，远程AoE落于底部中心，连接特效区分地形与角色武器', () => {
    const caster = makeUnit({ id: 'p1', name: '法师', classId: 'MAGE', role: 'DPS', isPlayer: true });
    const boss = makeUnit({ id: 'boss_morchok', name: '莫卓克', classId: 'BOSS', role: 'ENEMY', unitKind: 'BOSS' });

    const casterAnchors = resolveUnitVfxAnchors({
      unit: caster,
      unitId: caster.id,
      screenX: 200,
      screenY: 300,
      viewFacingRad: 0,
      zoom: 1,
    });
    const bossAnchors = resolveUnitVfxAnchors({
      unit: boss,
      unitId: boss.id,
      screenX: 400,
      screenY: 300,
      viewFacingRad: Math.PI,
      zoom: 1,
    });

    // 近战：从自己武器挥出到目标身体中心
    const meleePts = resolveVfxScreenEndpoints({
      kind: 'melee_sword_single',
      fallbackFrom: casterAnchors.bottomCenter,
      fallbackTo: bossAnchors.bottomCenter,
      fromAnchor: casterAnchors,
      toAnchor: bossAnchors,
    });
    assert.deepEqual(meleePts.from, casterAnchors.weaponPos);
    assert.deepEqual(meleePts.to, bossAnchors.bodyCenter);

    // 投掷物：从武器挥出，落入目标整体范围中间 30%（即使传入极端 jitter 也被钳制在 ±15%）
    const projPts = resolveVfxScreenEndpoints({
      kind: 'ranged_single',
      fallbackFrom: casterAnchors.bottomCenter,
      fallbackTo: bossAnchors.bottomCenter,
      fromAnchor: casterAnchors,
      toAnchor: bossAnchors,
      hitJitterX: 0.4,
      hitJitterY: -0.4,
    });
    assert.deepEqual(projPts.from, casterAnchors.weaponPos);
    assert.ok(Math.abs(projPts.to.x - bossAnchors.bodyCenter.x) <= bossAnchors.bodyWidthPx * 0.15 + 1e-6);
    assert.ok(Math.abs(projPts.to.y - bossAnchors.bodyCenter.y) <= bossAnchors.bodyHeightPx * 0.15 + 1e-6);

    // 远程 AoE：放置到目标底部中心锚点
    const aoePts = resolveVfxScreenEndpoints({
      kind: 'ranged_aoe',
      fallbackFrom: casterAnchors.bottomCenter,
      fallbackTo: bossAnchors.bottomCenter,
      fromAnchor: casterAnchors,
      toAnchor: bossAnchors,
    });
    assert.deepEqual(aoePts.to, bossAnchors.bottomCenter);

    // 地形连接：起点为地形坐标，终点为目标对称整体范围中点
    const terrainPos = { x: 260, y: 280 };
    const terrainLink = resolveVfxScreenEndpoints({
      kind: 'link_tether',
      fallbackFrom: terrainPos,
      fallbackTo: casterAnchors.bottomCenter,
      fromAnchor: null,
      toAnchor: casterAnchors,
      fromIsTerrain: true,
    });
    assert.deepEqual(terrainLink.from, terrainPos);
    assert.deepEqual(terrainLink.to, casterAnchors.bodyCenter);

    // 角色连接：起点为角色武器位置，终点为目标对称整体范围中点
    const unitLink = resolveVfxScreenEndpoints({
      kind: 'link_tether',
      fallbackFrom: casterAnchors.bottomCenter,
      fallbackTo: bossAnchors.bottomCenter,
      fromAnchor: casterAnchors,
      toAnchor: bossAnchors,
      fromIsTerrain: false,
    });
    assert.deepEqual(unitLink.from, casterAnchors.weaponPos);
    assert.deepEqual(unitLink.to, bossAnchors.bodyCenter);

    // 光圈 / 地面特效 / 脚底禁锢与复活光柱：圆心/底部锚点严格落到目标底部中心或地面坐标
    for (const groundKind of ['general_ring', 'boss_ground', 'heal_aoe', 'cc_imprison', 'sm_resurrection_pillar'] as const) {
      const gPts = resolveVfxScreenEndpoints({
        kind: groundKind,
        fallbackFrom: casterAnchors.bottomCenter,
        fallbackTo: bossAnchors.bottomCenter,
        fromAnchor: casterAnchors,
        toAnchor: bossAnchors,
      });
      assert.deepEqual(gPts.to, bossAnchors.bottomCenter, `${groundKind} 应落于目标底部中心`);
    }

    // 单体治疗/护盾：落于目标身体中心
    for (const bodyKind of ['heal_single', 'ward_shield'] as const) {
      const bPts = resolveVfxScreenEndpoints({
        kind: bodyKind,
        fallbackFrom: casterAnchors.bottomCenter,
        fallbackTo: bossAnchors.bottomCenter,
        fromAnchor: casterAnchors,
        toAnchor: bossAnchors,
      });
      assert.deepEqual(bPts.from, casterAnchors.weaponPos);
      assert.deepEqual(bPts.to, bossAnchors.bodyCenter, `${bodyKind} 应落于目标身体中心`);
    }
  });
});
