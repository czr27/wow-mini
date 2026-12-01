import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { facingDirToRad, type FacingDir } from '../facingOctant.js';
import { createCreatureRig3D, flushDepthSorted } from '../pixelPaperDoll/creatureRig3D.js';

describe('creatureRig3D (非人形水平脊柱 3D 投影与八向深度插值)', () => {
  it('1. 8 个标准朝向产生 8 组完全独立的骨架投影（不再退化为 2 向镜像）', () => {
    const signatures = new Set<string>();
    for (let d = 0; d < 8; d++) {
      const rad = facingDirToRad(d as FacingDir);
      const rig = createCreatureRig3D({
        midX: 32,
        baseY: 64,
        cos: Math.cos(rad),
        sin: Math.sin(rad),
      });
      const head = rig.project(13, 0, 24);
      const tail = rig.project(-18, 0, 18);
      const fl = rig.project(8, -5, 12);
      const rr = rig.project(-8, 5, 12);
      const sig = [
        head.x,
        head.y,
        Math.round(head.z),
        tail.x,
        tail.y,
        Math.round(tail.z),
        fl.x,
        fl.y,
        rr.x,
        rr.y,
      ].join(',');
      signatures.add(sig);
    }
    assert.equal(signatures.size, 8, '8 个朝向应产生 8 组独立骨架坐标与深度');
  });

  it('2. 正视/背视深度反转、透视缩短与双眼可见性符合 3D 几何规范', () => {
    // 正视（朝南：sin = +1, cos = 0）
    const front = createCreatureRig3D({ midX: 32, baseY: 64, cos: 0, sin: 1 });
    assert.equal(front.isBack, false);
    assert.ok(front.project(14, 0, 24).z > front.project(-18, 0, 16).z, '正视时头应在尾前景');
    assert.equal(front.foreshortenX(16, 8), 8, '正视时躯干横宽应透视缩短至 rxFront');
    assert.equal(front.isFaceFeatureVisible(16, -2.5, 14), true, '正视左眼可见');
    assert.equal(front.isFaceFeatureVisible(16, 2.5, 14), true, '正视右眼可见');

    // 背视（朝北：sin = -1, cos = 0）
    const back = createCreatureRig3D({ midX: 32, baseY: 64, cos: 0, sin: -1 });
    assert.equal(back.isBack, true);
    assert.ok(back.project(-18, 0, 16).z > back.project(14, 0, 24).z, '背视时尾应在头前景');
    assert.equal(back.isFaceFeatureVisible(16, -2.5, 14), false, '背视左眼隐藏');
    assert.equal(back.isFaceFeatureVisible(16, 2.5, 14), false, '背视右眼隐藏');

    // 侧视（朝东：cos = +1, sin = 0）
    const east = createCreatureRig3D({ midX: 32, baseY: 64, cos: 1, sin: 0 });
    assert.equal(east.foreshortenX(16, 8), 16, '侧视时躯干应拉满至 rxSide');
    assert.equal(east.isFaceFeatureVisible(16, 2.5, 14), true, '朝东时近侧右眼可见');
    assert.equal(east.isFaceFeatureVisible(16, -2.5, 14), false, '朝东时远侧左眼被遮挡');
  });

  it('3. flushDepthSorted 严格按 z 从远到近绘制', () => {
    const order: string[] = [];
    flushDepthSorted([
      { z: 12, draw: () => order.push('head') },
      { z: -15, draw: () => order.push('tail') },
      { z: 0, draw: () => order.push('torso') },
    ]);
    assert.deepEqual(order, ['tail', 'torso', 'head']);
  });
});
