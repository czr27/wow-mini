import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VFX_ANCHOR_PROFILES,
  buildUnitAnchorGeometry,
  planMultiTargetHops,
  resolveAnchorSlotPoint,
  resolveVfxAnchorPlan,
  type VfxAnchorProfile,
} from '../vfxAnchorSystem.js';
import {
  getBundledSkillVfxCatalog,
  getEffectiveVfxDefaultAnchor,
  resolveSkillEffectiveAnchorProfile,
  setVfxDefaultAnchor,
  syncClassSkillByName,
} from '../../combat/skillVfxBindingStore.js';
import { resolveVfxScreenEndpoints } from '../../combat/vfxBindingResolver.js';

describe('vfxAnchorSystem (统一单点/双点/多点锚点拓扑 + 5种放置位置 + 继承与覆盖)', () => {
  const selfGeom = buildUnitAnchorGeometry({
    unitId: 'caster',
    feetX: 100,
    feetY: 200,
    bodyWidthPx: 40,
    bodyHeightPx: 60,
    viewFacingRad: 0,
  });
  const targetGeom = buildUnitAnchorGeometry({
    unitId: 'target_1',
    feetX: 300,
    feetY: 200,
    bodyWidthPx: 50,
    bodyHeightPx: 80,
    viewFacingRad: Math.PI,
  });

  it('1. 5 种锚点放置位置均按规范精确解析（含无物件兜底到指定坐标）', () => {
    const fallback = { x: 450, y: 120 };

    // 1) 指定坐标
    const p1 = resolveAnchorSlotPoint({ object: 'map_coord', placement: 'coord' }, targetGeom, fallback);
    assert.deepEqual(p1.point, fallback);

    // 2) 物件坐标（底部中点）
    const p2 = resolveAnchorSlotPoint({ object: 'target', placement: 'unit_coord' }, targetGeom, fallback);
    assert.deepEqual(p2.point, { x: 300, y: 200 });

    // 3) 物件几何中心
    const p3 = resolveAnchorSlotPoint({ object: 'target', placement: 'geometric_center' }, targetGeom, fallback);
    assert.deepEqual(p3.point, { x: 300, y: 160 });

    // 4) 物件指定区域（武器 / 头顶 / 胸口 / 脚底）
    const p4w = resolveAnchorSlotPoint(
      { object: 'self', placement: 'region', region: 'weapon' },
      selfGeom,
      fallback
    );
    assert.ok(p4w.point.x > selfGeom.unitCoord.x, '面向右时武器锚点应在角色前方');
    const p4h = resolveAnchorSlotPoint(
      { object: 'target', placement: 'region', region: 'head' },
      targetGeom,
      fallback
    );
    assert.ok(p4h.point.y < targetGeom.geometricCenter.y, '头顶区域应在几何中心上方');

    // 5) 物件中心范围随机区域（默认中心 30%）
    const p5 = resolveAnchorSlotPoint(
      { object: 'target', placement: 'random_range', rangeFraction: 0.3 },
      targetGeom,
      fallback,
      0.5,
      -0.5
    );
    assert.ok(Math.abs(p5.point.x - targetGeom.geometricCenter.x) <= targetGeom.bodyWidthPx * 0.15 + 1e-6);
    assert.ok(Math.abs(p5.point.y - targetGeom.geometricCenter.y) <= targetGeom.bodyHeightPx * 0.15 + 1e-6);
    assert.ok(p5.randomBox && Math.abs(p5.randomBox.w - 15) < 1e-6);

    // 兜底：物件缺失时自动退化到指定坐标
    const pFallback = resolveAnchorSlotPoint({ object: 'target', placement: 'geometric_center' }, null, fallback);
    assert.deepEqual(pFallback.point, fallback);
  });

  it('2. 多点特殊锚点同时支持「按距离链式传导 (chain_nearest)」与「起点直连多终点 (fan_direct)」', () => {
    const tFar = buildUnitAnchorGeometry({ unitId: 't_far', feetX: 460, feetY: 200, bodyWidthPx: 40, bodyHeightPx: 60 });
    const tNear = buildUnitAnchorGeometry({ unitId: 't_near', feetX: 200, feetY: 200, bodyWidthPx: 40, bodyHeightPx: 60 });
    const tMid = buildUnitAnchorGeometry({ unitId: 't_mid', feetX: 320, feetY: 200, bodyWidthPx: 40, bodyHeightPx: 60 });

    // A) chain_nearest：应按距离贪心排序 caster -> t_near -> t_mid -> t_far（3段首尾相连）
    const chainPlan = resolveVfxAnchorPlan(DEFAULT_VFX_ANCHOR_PROFILES.chain_bounce, {
      self: selfGeom,
      targets: [tFar, tNear, tMid],
      toCoord: { x: 300, y: 200 },
    });
    assert.equal(chainPlan.topology, 'multi');
    assert.equal(chainPlan.multiLinkMode, 'chain_nearest');
    assert.equal(chainPlan.segments.length, 3);
    assert.equal(chainPlan.segments[0]!.fromUnitId, 'caster');
    assert.equal(chainPlan.segments[0]!.toUnitId, 't_near');
    assert.equal(chainPlan.segments[1]!.fromUnitId, 't_near');
    assert.equal(chainPlan.segments[1]!.toUnitId, 't_mid');
    assert.equal(chainPlan.segments[2]!.fromUnitId, 't_mid');
    assert.equal(chainPlan.segments[2]!.toUnitId, 't_far');
    assert.equal(chainPlan.markers.middles.length, 2);
    assert.equal(chainPlan.markers.ends.length, 1);

    // B) fan_direct：起点分别直连 3 个目标（3条并发连线，起点均为 caster）
    const fanPlan = resolveVfxAnchorPlan(DEFAULT_VFX_ANCHOR_PROFILES.link_tether, {
      self: selfGeom,
      targets: [tFar, tNear, tMid],
      toCoord: { x: 300, y: 200 },
    });
    assert.equal(fanPlan.topology, 'multi');
    assert.equal(fanPlan.multiLinkMode, 'fan_direct');
    assert.equal(fanPlan.segments.length, 3);
    for (const seg of fanPlan.segments) {
      assert.equal(seg.fromUnitId, 'caster');
      assert.equal(seg.delayMs, 0);
    }
    assert.equal(fanPlan.markers.middles.length, 0);
    assert.equal(fanPlan.markers.ends.length, 3);

    // C) planMultiTargetHops 同步验证
    const posMap = new Map([
      ['t_far', { x: 460, y: 200 }],
      ['t_near', { x: 200, y: 200 }],
      ['t_mid', { x: 320, y: 200 }],
    ]);
    const chainHops = planMultiTargetHops({
      profile: DEFAULT_VFX_ANCHOR_PROFILES.chain_bounce,
      actorId: 'caster',
      actorPos: { x: 100, y: 200 },
      targetIds: ['t_far', 't_near', 't_mid'],
      getTargetPos: (id) => posMap.get(id),
    });
    assert.deepEqual(
      chainHops.map((h) => `${h.fromId}->${h.toId}`),
      ['caster->t_near', 't_near->t_mid', 't_mid->t_far']
    );

    const fanHops = planMultiTargetHops({
      profile: { ...DEFAULT_VFX_ANCHOR_PROFILES.chain_bounce, multiLinkMode: 'fan_direct', hopDelayMs: 0 },
      actorId: 'caster',
      actorPos: { x: 100, y: 200 },
      targetIds: ['t_far', 't_near', 't_mid'],
      getTargetPos: (id) => posMap.get(id),
    });
    assert.deepEqual(
      fanHops.map((h) => `${h.fromId}->${h.toId}`),
      ['caster->t_far', 'caster->t_near', 'caster->t_mid']
    );
  });

  it('3. 技能默认继承对应特效的默认锚点配置，并支持单技能覆盖与同职业同名同步', () => {
    const cat = getBundledSkillVfxCatalog();
    const customDefault: VfxAnchorProfile = {
      topology: 'dual',
      start: { object: 'self', placement: 'region', region: 'head' },
      end: { object: 'target', placement: 'geometric_center' },
    };
    setVfxDefaultAnchor(cat, 'ranged_single', customDefault);
    assert.equal(getEffectiveVfxDefaultAnchor('ranged_single', cat).start?.region, 'head');

    const mage = cat.classes.find((c) => c.classId === 'MAGE')!;
    const skill = mage.specs[0]!.skills[0]!;
    skill.vfxKind = 'ranged_single';
    delete skill.anchorOverride;
    // 未覆盖时继承特效默认
    const inherited = resolveSkillEffectiveAnchorProfile(skill, cat)!;
    assert.equal(inherited.start?.region, 'head');

    // 单独覆盖并同步同职业同名技能
    const override: VfxAnchorProfile = {
      topology: 'dual',
      start: { object: 'self', placement: 'region', region: 'chest' },
      end: { object: 'target', placement: 'unit_coord' },
    };
    syncClassSkillByName(cat, 'MAGE', skill.name, { anchorOverride: override });
    const overridden = resolveSkillEffectiveAnchorProfile(skill, cat)!;
    assert.equal(overridden.start?.region, 'chest');
    assert.equal(overridden.end.placement, 'unit_coord');

    // 通过 resolveVfxScreenEndpoints 验证覆盖即时生效
    const ep = resolveVfxScreenEndpoints({
      kind: 'ranged_single',
      fallbackFrom: { x: 100, y: 200 },
      fallbackTo: { x: 300, y: 200 },
      fromAnchor: {
        bottomCenter: selfGeom.unitCoord,
        bodyCenter: selfGeom.geometricCenter,
        weaponPos: selfGeom.regions.weapon,
        bodyWidthPx: selfGeom.bodyWidthPx,
        bodyHeightPx: selfGeom.bodyHeightPx,
        geometry: selfGeom,
      },
      toAnchor: {
        bottomCenter: targetGeom.unitCoord,
        bodyCenter: targetGeom.geometricCenter,
        weaponPos: targetGeom.regions.weapon,
        bodyWidthPx: targetGeom.bodyWidthPx,
        bodyHeightPx: targetGeom.bodyHeightPx,
        geometry: targetGeom,
      },
      anchorProfile: overridden,
    });
    assert.deepEqual(ep.from, selfGeom.regions.chest);
    assert.deepEqual(ep.to, targetGeom.unitCoord);

    // 清空覆盖后恢复继承特效默认
    syncClassSkillByName(cat, 'MAGE', skill.name, { anchorOverride: null });
    assert.equal(resolveSkillEffectiveAnchorProfile(skill, cat)!.start?.region, 'head');
  });
});
