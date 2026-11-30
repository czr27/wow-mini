import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeProjectileDurationMs,
  configureProjectileSpeed,
  DEFAULT_PROJECTILE_SPEED_CONFIG,
  resolveProjectileSpeedYardsPerSec,
} from '../combatHitFx.js';

describe('投掷物飞行速度可调函数', () => {
  it('默认抛物线 3 码/秒、箭弩炮直线 4.8 码/秒（原 5/8 × 0.6，1 码 = 8px）', () => {
    configureProjectileSpeed(DEFAULT_PROJECTILE_SPEED_CONFIG);
    assert.equal(resolveProjectileSpeedYardsPerSec('arc'), 3);
    assert.equal(resolveProjectileSpeedYardsPerSec('straight'), 4.8);
    // 20 码 = 160px → 抛物线 6667ms，箭弩炮直线 4167ms
    assert.equal(computeProjectileDurationMs(160, 'arc'), 6667);
    assert.equal(computeProjectileDurationMs(160, 'straight'), 4167);
  });

  it('支持通过参数覆盖或运行时配置动态调整速度', () => {
    assert.equal(computeProjectileDurationMs(160, 'arc', { arcYardsPerSec: 10 }), 2000);
    assert.equal(computeProjectileDurationMs(160, 'straight', { straightYardsPerSec: 16 }), 1250);
    configureProjectileSpeed({ arcYardsPerSec: 6, straightYardsPerSec: 10 });
    assert.equal(resolveProjectileSpeedYardsPerSec('arc'), 6);
    assert.equal(resolveProjectileSpeedYardsPerSec('straight'), 10);
    configureProjectileSpeed(DEFAULT_PROJECTILE_SPEED_CONFIG);
  });
});
