import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CombatEngine } from '../engine/CombatEngine.js';
import { spawnCombatUnit } from '../engine/UnitSpawn.js';
import { tickEnemyAdds } from '../ai/AddAI.js';
import {
  pickMorchokCrystalPosition,
  RESONATING_CRYSTAL_MIN_TANK_DIST_PX,
} from '../bosses/dragonsoul/morchok.js';
import { yardsToPx } from '../classes/ClassRegistry.js';
import {
  DEFAULT_COMBAT_DISPLAY_PREFS,
  resolveCombatDisplayPrefs,
  type Unit,
} from '../types.js';

function makeUnit(partial: Partial<Unit> & Pick<Unit, 'id' | 'name' | 'classId' | 'role'>): Unit {
  return {
    isPlayer: false,
    isAlive: true,
    alive: true,
    hp: 50_000,
    maxHp: 50_000,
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
      speed: 1,
    },
    ...partial,
  };
}

describe('综合机制验证：DS 水晶 30 码 / 小怪出生仇恨 / 目标的目标开关', () => {
  it('1. DS 莫卓克共鸣水晶刷新点严格距离坦克 >= 30 码 (240px)', () => {
    assert.equal(RESONATING_CRYSTAL_MIN_TANK_DIST_PX, yardsToPx(30));
    const tank = makeUnit({
      id: 'tank',
      name: '主坦',
      classId: 'WARRIOR',
      role: 'TANK',
      position: { x: 400, y: 220 },
    });
    const healerNearTank = makeUnit({
      id: 'healer',
      name: '奶骑',
      classId: 'PALADIN',
      role: 'HEALER',
      position: { x: 420, y: 230 },
    });
    const pos = pickMorchokCrystalPosition([tank, healerNearTank]);
    const distToTank = Math.hypot(pos.x - tank.position.x, pos.y - tank.position.y);
    assert.ok(
      distToTank >= RESONATING_CRYSTAL_MIN_TANK_DIST_PX,
      `水晶距离坦克应 >= ${RESONATING_CRYSTAL_MIN_TANK_DIST_PX}px，实际 ${distToTank.toFixed(1)}px`
    );
  });

  it('2. 敌方小怪出生瞬间锁定最近存活友方并写入初始仇恨，随后按仇恨追击并普攻', () => {
    const engine = new CombatEngine();
    const farTank = makeUnit({
      id: 'tank',
      name: '主坦',
      classId: 'WARRIOR',
      role: 'TANK',
      position: { x: 100, y: 200 },
    });
    const nearMage = makeUnit({
      id: 'mage',
      name: '法师',
      classId: 'MAGE',
      role: 'DPS',
      position: { x: 380, y: 200 },
    });
    engine.addUnit(farTank);
    engine.addUnit(nearMage);

    const add = spawnCombatUnit(engine, {
      id: 'add_1',
      name: '荒野狼人',
      unitKind: 'ADD',
      role: 'ENEMY',
      classId: 'NPC',
      hp: 30_000,
      maxHp: 30_000,
      position: { x: 420, y: 200 },
    });

    assert.equal(add.targetId, 'mage', '出生瞬间应优先咬最近的目标');
    assert.equal(engine.threatManager.getTopThreatSource(add.id), 'mage');

    // 坦克嘲讽/制造高仇恨后，小怪切换追击坦克
    engine.threatManager.addThreat(add.id, 'tank', 5000);
    const lastAtk = new Map<string, number>();
    tickEnemyAdds(engine, undefined, 500, lastAtk);
    assert.equal(add.targetId, 'tank');
    assert.ok(add.position.x < 420, '小怪应主动向新仇恨目标移动');
  });

  it('3. 目标的目标与焦点的目标默认开启，且支持取消勾选', () => {
    assert.equal(DEFAULT_COMBAT_DISPLAY_PREFS.showTargetOfTarget, true);
    assert.equal(DEFAULT_COMBAT_DISPLAY_PREFS.showFocusTarget, true);
    const custom = resolveCombatDisplayPrefs({
      showTargetOfTarget: false,
      showFocusTarget: false,
    });
    assert.equal(custom.showTargetOfTarget, false);
    assert.equal(custom.showFocusTarget, false);
  });
});
