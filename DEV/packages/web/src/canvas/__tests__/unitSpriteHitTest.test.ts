import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  pickUnitBySpriteAlpha,
  resolveAddFootCenterOffsetY,
  resolveBossFootCenterOffsetY,
  resolveClassFootCenterOffsetY,
  type RenderedUnitHitRecord,
} from '../unitSpriteHitTest.js';

function makeRecord(partial: Partial<RenderedUnitHitRecord> & { unitId: string; depth: number }): RenderedUnitHitRecord {
  return {
    screenX: 100,
    screenY: 100,
    screenW: 64,
    screenH: 80,
    sprite: {} as HTMLCanvasElement,
    spriteW: 64,
    spriteH: 80,
    ...partial,
  };
}

describe('unitSpriteHitTest (纸娃娃透明穿透点选 & 脚部中心锚点)', () => {
  it('1. 重叠角色均不透明时，按视角深度由近到远优先选中最前方角色', () => {
    const back = makeRecord({ unitId: 'boss', depth: 10 });
    const front = makeRecord({ unitId: 'player', depth: 50 });
    const hit = pickUnitBySpriteAlpha([back, front], 132, 140, {
      readAlpha: () => 255,
    });
    assert.equal(hit, 'player');
  });

  it('2. 点击落在前方角色纸娃娃的透明区域时，穿透继续往后视角选中后方角色', () => {
    const farBack = makeRecord({ unitId: 'healer', depth: 5 });
    const mid = makeRecord({ unitId: 'boss', depth: 20 });
    const front = makeRecord({ unitId: 'tank', depth: 60 });

    const hit = pickUnitBySpriteAlpha([farBack, mid, front], 110, 110, {
      readAlpha: (rec) => {
        if (rec.unitId === 'tank') return 0; // 前方角色纸娃娃边缘透明像素
        if (rec.unitId === 'boss') return 255; // 后方 Boss 不透明躯干
        return 255;
      },
    });
    assert.equal(hit, 'boss');
  });

  it('3. 连续多层透明像素穿透，直到命中最后方不透明像素；全透明则返回 null', () => {
    const back = makeRecord({ unitId: 'mage', depth: 10 });
    const front = makeRecord({ unitId: 'warrior', depth: 40 });

    assert.equal(
      pickUnitBySpriteAlpha([back, front], 105, 105, {
        readAlpha: () => 10, // 低于默认阈值 24
      }),
      null
    );

    assert.equal(
      pickUnitBySpriteAlpha([back, front], 105, 105, {
        readAlpha: (rec, px, py) => (rec.unitId === 'mage' && px === 5 && py === 5 ? 200 : 0),
      }),
      'mage'
    );
  });

  it('4. canSelect 过滤不可选单位（如图腾）并继续往后视角选', () => {
    const boss = makeRecord({ unitId: 'boss', depth: 10 });
    const totem = makeRecord({ unitId: 'totem_1', depth: 30 });
    const hit = pickUnitBySpriteAlpha([boss, totem], 120, 120, {
      canSelect: (id) => !id.startsWith('totem_'),
      readAlpha: () => 255,
    });
    assert.equal(hit, 'boss');
  });

  it('5. 人物/宠物/Boss/小怪阴影与选中光环圆心精确落在纸娃娃脚部中间', () => {
    // 玩家 64x80 (中心Y=40, 脚底Y=71, offsetY=-4*(s/1.5)), s=1.05 → (31 - 8/3)*1.05 ≈ 29.75
    const playerFootY = resolveClassFootCenterOffsetY({ isPlayer: true, pixelScale: 1 });
    assert.ok(Math.abs(playerFootY - (31 - 4 / 1.5) * 1.05) < 1e-6);

    // 宠物 64x76 (中心Y=38, 脚底Y=68, offsetY=-4*(s/1.45)), s=0.78
    const petFootY = resolveClassFootCenterOffsetY({ isPet: true, pixelScale: 1 });
    assert.ok(Math.abs(petFootY - (30 - 4 / 1.45) * 0.78) < 1e-6);

    // Boss 88x104 (中心Y=52, 脚底Y=94, offsetY=-4), s=1.05 → 40.1
    const bossFootY = resolveBossFootCenterOffsetY(1.05);
    assert.ok(Math.abs(bossFootY - 40.1) < 1e-6);

    // 小怪 64x76 (中心Y=38, 脚底Y=66, +28*scale)
    const addFootY = resolveAddFootCenterOffsetY(0.92, -12);
    assert.ok(Math.abs(addFootY - (-12 + 28 * 0.92)) < 1e-6);
  });
});
