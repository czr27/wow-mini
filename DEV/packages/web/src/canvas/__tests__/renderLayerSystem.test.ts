import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeAnchoredDrawRect,
  computeHorizontalWeaponFromHand,
  computeVerticalWeaponFromHand,
  computeWeaponSegmentFromHand,
  RENDER_LAYER_PRIORITY,
  RENDER_PREEMPTION_PRIORITY,
  RenderLayerQueue,
  resolveTerrainAnchor,
  resolveWeaponAnchor,
} from '../renderLayerSystem.js';
import {
  resolveCombatActionPixelVfx,
  resolveCombatVfxActualPos,
  resolveUnitVfxAnchors,
  resolveVfxScreenEndpoints,
} from '../../combat/vfxBindingResolver.js';

describe('renderLayerSystem (统一锚点 / 图层优先级 / 摄像距离 / 抢占优先级 / 出现顺序)', () => {
  it('1. 地形底部中间锚点 & 武器分类锚点符合规范', () => {
    const terrain = resolveTerrainAnchor();
    assert.deepEqual({ x: terrain.anchorX, y: terrain.anchorY }, { x: 0.5, y: 1.0 });

    // 短柄武器（匕首/刀剑）：下方 5%
    const dagger = resolveWeaponAnchor('dagger');
    assert.equal(dagger.anchorX, 0.5);
    assert.equal(dagger.anchorY, 0.95);

    // 长柄武器（法杖/长矛）：下方 30%
    const staff = resolveWeaponAnchor('staff');
    assert.equal(staff.anchorX, 0.5);
    assert.equal(staff.anchorY, 0.7);

    // 横向手持类（手持端统一在左、上下居中 anchorY = 0.5）
    for (const kind of ['book', 'gun', 'cannon', 'bow', 'crossbow'] as const) {
      const a = resolveWeaponAnchor(kind);
      assert.equal(a.orientation, 'horizontal');
      assert.equal(a.anchorY, 0.5);
      assert.ok(a.anchorX > 0 && a.anchorX < 0.5, `${kind} 手持端应在左侧`);
    }

    const rect = computeAnchoredDrawRect(100, 200, 40, 20, resolveWeaponAnchor('gun'));
    assert.ok(Math.abs(rect.dx - (100 - 40 * 0.22)) < 1e-6);
    assert.ok(Math.abs(rect.dy - (200 - 20 * 0.5)) < 1e-6);
  });

  it('2. 排序严格遵循：图层优先级 → 摄像距离 → 抢占优先级（光效 > 角色）→ 出现顺序（后出现优先）', () => {
    const order: string[] = [];
    const queue = new RenderLayerQueue((_x, y) => y);

    // 同一实际坐标 (100, 100)，测试同层同距离的抢占优先级与出现顺序
    queue.add({
      layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
      actualPos: { x: 100, y: 100 },
      preemptionPriority: RENDER_PREEMPTION_PRIORITY.CHARACTER,
      spawnOrder: 1,
      paint: () => order.push('char_early'),
    });
    queue.add({
      layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
      actualPos: { x: 100, y: 100 },
      preemptionPriority: RENDER_PREEMPTION_PRIORITY.CHARACTER,
      spawnOrder: 2,
      paint: () => order.push('char_late'),
    });
    queue.add({
      layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
      actualPos: { x: 100, y: 100 },
      preemptionPriority: RENDER_PREEMPTION_PRIORITY.VFX_LIGHT,
      spawnOrder: 0,
      paint: () => order.push('light_vfx'),
    });
    queue.add({
      layerPriority: RENDER_LAYER_PRIORITY.GROUND_RING,
      actualPos: { x: 100, y: 500 }, // 即使更靠近摄像机，低优先级光圈仍先画（被遮盖）
      preemptionPriority: RENDER_PREEMPTION_PRIORITY.GROUND_RING,
      spawnOrder: 99,
      paint: () => order.push('ground_ring'),
    });
    queue.add({
      layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
      actualPos: { x: 100, y: 150 }, // 更靠近摄像机的角色
      preemptionPriority: RENDER_PREEMPTION_PRIORITY.CHARACTER,
      spawnOrder: 0,
      paint: () => order.push('char_near'),
    });

    queue.flush();
    assert.deepEqual(order, [
      'ground_ring',
      'char_early',
      'char_late',
      'light_vfx',
      'char_near',
    ]);
  });

  it('3. 投掷物实际坐标随轨迹变化，且回春术/复活光柱锚定脚部中点', () => {
    const midActual = resolveCombatVfxActualPos({
      kind: 'ranged_single',
      fromX: 0,
      fromY: 0,
      toX: 100,
      toY: 0,
      progress: 0.18, // fastT=0.36, ft=0.5 → 中点 x=50
    });
    assert.ok(Math.abs(midActual.x - 50) < 1e-6);

    const anchor = resolveUnitVfxAnchors({ screenX: 200, screenY: 300 });
    const rejuvEp = resolveVfxScreenEndpoints({
      kind: 'heal_single',
      fallbackFrom: { x: 100, y: 100 },
      fallbackTo: { x: 200, y: 300 },
      toAnchor: anchor,
    });
    assert.deepEqual(rejuvEp.to, anchor.bottomCenter, '回春术/单体治疗光柱应锚定脚部中点');

    const resEp = resolveVfxScreenEndpoints({
      kind: 'boss_beam_resurrect',
      fallbackFrom: { x: 100, y: 100 },
      fallbackTo: { x: 200, y: 300 },
      toAnchor: anchor,
    });
    assert.deepEqual(resEp.to, anchor.bottomCenter, '复活光柱应锚定脚部中点');
  });

  it('4. 击退技能：单体映射为突刺 (melee_spear_single)，AoE 映射为横扫 (melee_sword_aoe)', () => {
    const singleKb = resolveCombatActionPixelVfx({
      action: { actorId: 'p1', spellId: 'knockback_push', spellName: '击退', kind: 'KNOCKBACK' },
      playerScale: 1,
      bossScale: 1,
    });
    assert.equal(singleKb?.kind, 'melee_spear_single');

    const aoeKb = resolveCombatActionPixelVfx({
      action: { actorId: 'p1', spellId: 'typhoon', spellName: '台风击退', kind: 'KNOCKBACK', radius: 90 },
      playerScale: 1,
      bossScale: 1,
    });
    assert.equal(aoeKb?.kind, 'melee_sword_aoe');
  });

  it('5. 武器绕持握手部严格按武器分类锚点旋转计算', () => {
    // 竖向短柄剑（底端 5% 在手下方，95% 在手上方）
    const sword = computeWeaponSegmentFromHand(50, 60, 40, -Math.PI / 2, 'sword');
    assert.ok(Math.abs(sword.pivotX - 50) < 1e-6 && Math.abs(sword.pivotY - 60) < 1e-6);
    assert.ok(Math.abs(sword.baseY - 62) < 1e-6, '短柄底端应在手部下方 5% (+2px)');
    assert.ok(Math.abs(sword.tipY - 22) < 1e-6, '短柄尖端应在手部上方 95% (-38px)');

    // 竖向长柄法杖（底端 30% 在手下方，70% 在手上方）
    const staff = computeVerticalWeaponFromHand(50, 60, 50, 0, 'staff');
    assert.equal(staff.baseY, 75, '长柄底端应在手部下方 30% (+15px)');
    assert.equal(staff.tipY, 25, '长柄顶端应在手部上方 70% (-35px)');

    // 横向火枪（左侧 22% 在手后方，78% 在手前方）
    const gun = computeHorizontalWeaponFromHand(50, 50, 100, 1, 0, 'gun');
    assert.equal(gun.baseX, 28, '枪尾应在手部后方 22% (-22px)');
    assert.equal(gun.tipX, 128, '枪口应在手部前方 78% (+78px)');
  });
});
