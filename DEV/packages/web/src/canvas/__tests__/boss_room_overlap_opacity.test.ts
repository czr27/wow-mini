import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  collectLivingThreatTargetIds,
  resolveBossRoomOverlapDimmedIds,
} from '../bossRoomOverlapOpacity.js';

describe('bossRoomOverlapOpacity', () => {
  it('5人本不触发重叠降透明度', () => {
    const dimmed = resolveBossRoomOverlapDimmedIds(
      [
        { id: 'dps1', sx: 100, sy: 100, depth: 10, role: 'DPS' },
        { id: 'dps2', sx: 105, sy: 102, depth: 20, role: 'DPS' },
      ],
      {
        is20Man: false,
        localPlayerId: 'player',
        selectedUnitId: null,
        focusTargetId: null,
        topThreatTargetIds: new Set(),
        overlapW: 20,
        overlapH: 28,
      }
    );
    assert.equal(dimmed.size, 0);
  });

  it('20人本重叠时仅被遮挡的后方对象降至80%，最前方对象与未重叠对象不变', () => {
    const dimmed = resolveBossRoomOverlapDimmedIds(
      [
        { id: 'dps_back', sx: 100, sy: 100, depth: 10, role: 'DPS' },
        { id: 'dps_front', sx: 108, sy: 105, depth: 20, role: 'DPS' },
        { id: 'healer_far', sx: 220, sy: 100, depth: 15, role: 'HEALER' },
      ],
      {
        is20Man: true,
        localPlayerId: 'player',
        selectedUnitId: null,
        focusTargetId: null,
        topThreatTargetIds: new Set(),
        overlapW: 20,
        overlapH: 28,
      }
    );
    assert.equal(dimmed.has('dps_back'), true);
    assert.equal(dimmed.has('dps_front'), false);
    assert.equal(dimmed.has('healer_far'), false);
  });

  it('自己、坦克、选中目标、焦点目标以及存活Boss/小怪仇恨第一目标豁免降透明度', () => {
    const threatIds = collectLivingThreatTargetIds(
      { id: 'boss', hp: 1000, isAlive: true, targetId: 'ot_dps' },
      'ot_dps',
      [
        { id: 'add_alive', hp: 300, isAlive: true, threatTable: [{ sourceUnitId: 'add_tank_dps', amount: 900 }, { sourceUnitId: 'other', amount: 100 }] },
        { id: 'add_dead', hp: 0, isAlive: false, targetId: 'dead_add_target' },
      ]
    );

    assert.equal(threatIds.has('ot_dps'), true);
    assert.equal(threatIds.has('add_tank_dps'), true);
    assert.equal(threatIds.has('dead_add_target'), false);

    const dimmed = resolveBossRoomOverlapDimmedIds(
      [
        { id: 'player', sx: 100, sy: 100, depth: 1, isPlayer: true, role: 'DPS' },
        { id: 'tank1', sx: 102, sy: 100, depth: 2, role: 'TANK' },
        { id: 'selected1', sx: 104, sy: 100, depth: 3, role: 'HEALER' },
        { id: 'focus1', sx: 106, sy: 100, depth: 4, role: 'DPS' },
        { id: 'ot_dps', sx: 108, sy: 100, depth: 5, role: 'DPS' },
        { id: 'add_tank_dps', sx: 110, sy: 100, depth: 6, role: 'DPS' },
        { id: 'dead_add_target', sx: 111, sy: 100, depth: 7, role: 'DPS' },
        { id: 'front_occluder', sx: 112, sy: 102, depth: 30, role: 'DPS' },
      ],
      {
        is20Man: true,
        localPlayerId: 'player',
        selectedUnitId: 'selected1',
        focusTargetId: 'focus1',
        topThreatTargetIds: threatIds,
        overlapW: 24,
        overlapH: 30,
      }
    );

    assert.equal(dimmed.has('player'), false);
    assert.equal(dimmed.has('tank1'), false);
    assert.equal(dimmed.has('selected1'), false);
    assert.equal(dimmed.has('focus1'), false);
    assert.equal(dimmed.has('ot_dps'), false);
    assert.equal(dimmed.has('add_tank_dps'), false);
    assert.equal(dimmed.has('dead_add_target'), true);
    assert.equal(dimmed.has('front_occluder'), false);
  });
});
