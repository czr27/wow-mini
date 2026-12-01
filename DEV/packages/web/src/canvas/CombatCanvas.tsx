import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  playCombatSfx,
  inferSpellSchool,
  type SfxActorRole,
  type SfxEventKind,
} from '../utils/combatSfx.js';
import { playRaidBuffSfx } from '../utils/bgmManager.js';
import { useGameStore } from '../store/gameStore.js';
import {
  Unit,
  GroundEffect,
  FloatingCombatText,
  RunPhase,
  evaluateGroundFormationPosition,
  computeDungeonPriorityZone,
  findLooseAddForTank,
  isPriorityMechanicAdd,
  orderTanksByThreatPriority,
  clampPosWithinTankRange,
  GroundTargetState,
  createAIPersonality,
  resolveFidgetIdleThresholdMs,
  clampToMazePath,
  getMazeDrawOrigin,
  collectMazeCorridorCandles,
  collectMazeDecorations,
  MAZE_HUD_SAFE_INSETS,
  MAZE_TRAVERSE_SPEED_SCALE,
  type MazeCandlePlacement,
  type MazeDecorPlacement,
  resolveAoeAlphaByRadiusPx,
  resolveAoeRingVisualTheme,
  isTotemUnit,
  resolveUnitFacingRad,
  FIDGET_MAX_PX,
  isPosInHazard,
  isFriendlyGroundEffect,
  resolveCombatDisplayPrefs,
  isEnemyActorUnit,
  getUnitMoveSpeedMultiplier,
  isUnitWanderCrowdControlled,
  type CombatDisplayPrefs,
  type MazeLayout,
} from '@cata-raid-sim/engine';
import {
  getMazeLayoutSync,
  ensureMazeLayout,
  trashSpawnsToMobs,
} from '../combat/mazeRuntime.js';
import {
  publishHostMazeSync,
  readGuestMazeSync,
} from '../combat/mazeSyncBridge.js';
import { resolveLocalFloatingTextMode } from './floatingTextFilter.js';
import {
  collectLivingThreatTargetIds,
  isLivingFriendlyForOverlap,
  resolveBossRoomOverlapDimmedIds,
} from './bossRoomOverlapOpacity.js';
import {
  computePathGeometry,
  selectExitClosestHumanLeader,
  stepManualMazeCompanion,
} from './mazeFollowAi.js';
import {
  applyCanvasViewTransform,
  enterScreenSpaceFromIso,
  ISO_ORBIT_PX_PER_TURN,
  ISO_PITCH_DEG_DEFAULT,
  ISO_PITCH_DEG_MIN,
  ISO_PITCH_DEG_MAX,
  getIsoPitchBounds,
  orbitRadiansPerPixel,
  pitchDegFromOrbitDrag,
  pitchDegToSin,
  screenDirToWorld,
  isMouseChordMoveActive,
  viewRelativeFacingRad,
  viewDepthKey,
  viewToWorld,
  worldAabbCoveringCanvas,
  worldToView,
  type ViewCamera,
} from './canvasViewMath.js';
import { stabilizeFacingFrontBack } from './facingOctant.js';

import { CLASS_COLORS } from '../components/AuthAndCharacterModal.js';
import {
  isWrapAroundSplitVfxKind,
  renderPixelVfx,
  type PixelLinkVariant,
  type PixelVfxTheme,
} from './pixelPaperDoll/pixelVfx.js';
import {
  planMultiTargetHops,
  type VfxAnchorProfile,
} from './vfxAnchorSystem.js';
import { getEffectiveVfxDefaultAnchor } from '../combat/skillVfxBindingStore.js';
import {
  resolveCombatActionPixelVfx,
  resolveMazePlayerVfx,
  resolveMazeTrashVfx,
  resolveUnitCcVfx,
  isEnemyActorStrict,
  resolveCombatVfxDepth,
  resolveVfxEntityScaleFactor,
  resolveAoeParticlePixelScale,
  HEAVY_HIT_DURATION_MS,
  isHeavyHitDamage,
  resolveCharacterActionState,
  resolveUnitVfxAnchors,
  resolveVfxScreenEndpoints,
  type ResolvedCombatPixelVfxKind,
} from '../combat/vfxBindingResolver.js';
import { resolveGraphicsQualitySpec } from '../config/graphicsQualityConfig.js';
import {
  type AoeRingState,
  syncPersistentRingsFromGround,
  ingestCombatActionsAsRings,
  drawAoeRing,
  drawConeWarning,
} from '../combat/aoeRingDraw.js';
import {
  createHitFxState,
  ingestCombatActionsAsHitFx,
  pruneHitFx,
  drawHitFx,
  spawnHitProjectile,
  spawnHitSlash,
  spawnHealSnowBurst,
  meleeHandPose,
  computeProjectileDurationMs,
  BOSS_HIT_FX_COLOR,
  HIT_FX_BOSS_SIZE_MULT,
  type HitFxState,
} from '../combat/combatHitFx.js';
import {
  createClassAoePulseState,
  ingestCombatActionsAsClassAoePulses,
  pruneClassAoePulses,
  drawClassAoePulses,
  type ClassAoePulseState,
} from '../combat/combatClassAoePulse.js';
import {
  resolveBossLinkBeams,
  drawBossLinkBeams,
} from '../combat/bossLinkFx.js';
import { drawUnitGroundAnchor, drawUnitSelectionRing } from '../combat/unitSelectionRing.js';
import { setActiveSpriteDrawCapture } from './pixelPaperDoll/pixelCore.js';
import {
  pickUnitBySpriteAlpha,
  resolveAddFootCenterOffsetY,
  resolveBossFootCenterOffsetY,
  resolveClassFootCenterOffsetY,
  type RenderedUnitHitRecord,
} from './unitSpriteHitTest.js';
import {
  compareRenderDrawables,
  RENDER_LAYER_PRIORITY,
  RENDER_PREEMPTION_PRIORITY,
} from './renderLayerSystem.js';
import { drawFiveManBossFallback } from './fiveManBossModels.js';
import {
  NEON_INK,
  drawClassEightDirBody,
  drawCyberBox,
  drawEightDirLayers,
  drawFacingEyePair,
  drawNeonGlowCircle,
  drawNeonGlowLine,
  drawNeonGlowRect,
  facingHandBiasX,
  getActiveFacingPose,
  isFacingBack,
  withBossEightDirFacing,
  type BossEightDirOpts,
} from './eightDirModels.js';
import {
  renderWowClassPixel64,
  warmUpClassPixelSprites,
} from './pixelPaperDoll/classModels.js';
import type { PixelAction } from './pixelPaperDoll/pixelCore.js';
import {
  renderSfkBossPixel,
  renderSfkAddPixel,
  renderSfkPropPixel,
  type SfkBossId,
  type SfkAddId,
  type SfkPropId,
} from './pixelPaperDoll/shadowfangModels.js';
import {
  renderDmBossPixel,
  renderDmAddPixel,
  renderDmPropPixel,
  type DmBossId,
  type DmAddId,
  type DmPropId,
} from './pixelPaperDoll/deadminesModels.js';
import {
  renderZgBossPixel,
  renderZgAddPixel,
  renderZgPropPixel,
  type ZgBossId,
  type ZgAddId,
  type ZgPropId,
} from './pixelPaperDoll/zulgurubModels.js';
import {
  renderSmBossPixel,
  renderSmAddPixel,
  renderSmPropPixel,
  type SmBossId,
  type SmAddId,
  type SmPropId,
} from './pixelPaperDoll/scarletModels.js';
import {
  renderDsBossPixel,
  renderDsAddPixel,
  renderDsPropPixel,
  type DsBossId,
  type DsAddId,
  type DsPropId,
  type YorsahjBloodColor,
} from './pixelPaperDoll/dragonSoulModels.js';
import {
  renderShBossPixel,
  renderShAddPixel,
  renderShPropPixel,
  type ShBossId,
  type ShAddId,
  type ShPropId,
} from './pixelPaperDoll/stratholmeModels.js';
import {
  renderCommonPetPixel,
  renderCommonPropPixel,
  resolveCommonPetId,
  resolveCommonPropFromGroundSpell,
  resolveMazeWallCandleProp,
  type CommonPropId,
} from './pixelPaperDoll/commonModels.js';

interface Props {
  units: Unit[];
  bossUnit?: Unit;
  bossTargetId?: string | null;
  groundEffects: GroundEffect[];
  floatingTexts: FloatingCombatText[];
  runPhase: RunPhase | 'PULL_APPROACH';
  screenShake: boolean;
  selectedUnitId: string | null;
  /** Focus frame target — name always shown in combat */
  focusTargetId?: string | null;
  onSelectUnit: (id: string) => void;
  onSetFocus?: (id: string) => void;
  onPlayerMove?: () => void;
  onCancelCast?: () => void;
  onApproachComplete?: () => void;
  onFastForwardTravel?: () => void;
  revivingUnitId?: string | null;
  reviveProgress?: number;
  autoApproachTarget?: { targetX: number; targetY: number; desiredDist: number } | null;
  onApproachTargetReached?: () => void;
  dungeonTier?: any;
  dungeonId?: string;
  targetBossName?: string;
  currentBossIndex?: number;
  travelRemainingMs?: number;
  totalTravelMs?: number;
  isCorpseRunning?: boolean;
  corpseRunRemainingMs?: number;
  groundTargetState?: GroundTargetState | null;
  onConfirmGroundTarget?: (slotIdx: number, spellId: string, x: number, y: number) => void;
  isGmMode?: boolean;
  onCancelGroundTarget?: () => void;
  /** When true, remote humans/AI/boss lerp to unit.position from host snapshot */
  syncRemotePositions?: boolean;
  /** 联机客人：不本地结算迷宫小怪，只镜像房主快照 */
  isNetworkGuest?: boolean;
  /** Guest: report local player xy to host for broadcast */
  onNetworkMoveReport?: (x: number, y: number, force?: boolean) => void;
  /** Maze auto-path (controlled by TravelRecovery HUD) */
  autoNavActive?: boolean;
  onAutoNavChange?: (active: boolean) => void;
  /** Per-character canvas display prefs (bars / names / FX / terrain) */
  combatDisplayPrefs?: CombatDisplayPrefs | null;
  /** Living enemy units (boss + summoned adds) for Tank AI add-pickup positioning */
  enemyUnits?: Unit[];
}

export type ScaleScene = 'maze' | 'battle';

/**
 * 各场景基础模型缩放（以重构前实际生效数值为初值）：
 * - maze: 迷宫阶段（TRAVEL_RECOVERY；boss 同步用于进门前大尺寸 1.14）
 * - battle: 战斗阶段（COMBAT）
 */
export const SCENE_BASE_SCALES = {
  maze: {
    character: 0.70,   // 原: 0.7(GLOBAL_MAZE_SCALE) * 0.5 * 2.0(GLOBAL_CHARACTER_SCALE)
    monster: 0.90,     // 约 68px 高（略大于迷宫玩家 58.8px，显著小于进门前 Boss 124.5px）
    boss: 1.14,        // 原: 0.76 * 1.5(GLOBAL_BOSS_SCALE)
  },
  battle: {
    character: 0.384,  // 原: 0.8 * 0.5 * 0.6 * 0.8 * 2.0(GLOBAL_CHARACTER_SCALE)
    monster: 0.60,     // 约 42px 高（介于玩家 32.3px 与 Boss 68.5px 之间）
    boss: 0.627,       // 原: 0.76 * 0.5 * 1.1 * 1.5(GLOBAL_BOSS_SCALE)
  },
} as const;

/**
 * 按怪物生态体型精调相对缩放（用于召唤小怪与迷宫小怪）：
 * - 飞龙/石像鬼等大型翼兽：1.35x
 * - 憎恶/木虱/融合怪/狂战士/龙人/奥根等重型怪：1.22x
 * - 人类/人形/常规触须：1.00x
 * - 小狗/黑狼/猎豹/软泥/蒸汽/源质箭等小型单位：0.78x
 */
/**
 * 每个 Boss / 小怪独立的尺寸修正系数（在现有 resolveMonsterBodyScale 基础之上相乘）。
 * 例如大检察官怀特迈恩（whitemane）作为双 Boss 阶段召唤物，乘以修正系数后与 Boss 本体保持同 scale。
 */
export const MONSTER_SCALE_MULTIPLIERS: Record<string, number> = {
  // Boss 实际像素缩放 = 0.627 * 1.05 = 0.65835；Whitemane 召唤物基础 = 0.72 * 0.60 = 0.432
  // 0.65835 / 0.432 ≈ 1.524，使怀特迈恩与 Boss 完全同 scale
  whitemane: (SCENE_BASE_SCALES.battle.boss * 1.05) / (0.72 * SCENE_BASE_SCALES.battle.monster),
};

export function resolveMonsterScaleMultiplier(idOrModel: string, name?: string): number {
  const key = `${idOrModel || ''} ${name || ''}`.toLowerCase();
  if (key.includes('whitemane') || key.includes('怀特迈恩')) {
    return MONSTER_SCALE_MULTIPLIERS.whitemane ?? 1.0;
  }
  for (const [pattern, mult] of Object.entries(MONSTER_SCALE_MULTIPLIERS)) {
    if (key.includes(pattern.toLowerCase())) {
      return mult;
    }
  }
  return 1.0;
}

export function resolveMonsterBodyScale(idOrModel: string, name?: string): number {
  const key = `${idOrModel || ''} ${name || ''}`.toLowerCase();
  let base = 1.0;
  if (/lava_drake|skyfire_drake|gargoyle_sentry|暮光龙|熔岩幼龙|幼龙|石像鬼/.test(key)) {
    base = 1.35;
  } else if (/scourge_abom|oaf|hideous_amalgamation|troll_berserker|twilight_drakonid|ohgan|憎恶|木虱|融合怪|狂战士|龙人|奥根/.test(key)) {
    base = 1.22;
  } else if (/hunting_hound|dark_wolf|panther|molten_slag|vapor|yorsahj_blood|blood_|elementium_arrow|elementium_bolt|猎犬|黑狼|神殿豹|熔渣|蒸汽|血红|酸绿|暗黄|钴蓝|暗紫|深黑|源质箭/.test(key)) {
    base = 0.78;
  }
  return base * resolveMonsterScaleMultiplier(idOrModel, name);
}

/** GM / 房间实时缩放倍率（默认 1.0，叠加在 SCENE_BASE_SCALES 之上） */
export let GLOBAL_CHARACTER_SCALE = 1.0;
export let GLOBAL_BOSS_SCALE = 1.0;
export let GLOBAL_MONSTER_SCALE = 1.0;
export let GLOBAL_MAZE_SCALE = 1.0;
export let ROOM_BOSS_SCALE = 1.0;
export let ROOM_MONSTER_SCALE = 1.0;
export let ROOM_CHARACTER_SCALE = 1.0;

export const SCENE_DEFAULT_SCALE_MULTIPLIERS: Record<ScaleScene, number> = {
  maze: 1.0,
  battle: 1.3,
};

export function getSceneDefaultScaleMultiplier(scene: ScaleScene): number {
  return SCENE_DEFAULT_SCALE_MULTIPLIERS[scene] ?? 1.0;
}

export function getSceneBossScale(scene: ScaleScene): number {
  const mazeMult = scene === 'maze' ? GLOBAL_MAZE_SCALE : 1.0;
  return (
    SCENE_BASE_SCALES[scene].boss *
    getSceneDefaultScaleMultiplier(scene) *
    mazeMult *
    GLOBAL_BOSS_SCALE *
    ROOM_BOSS_SCALE
  );
}

export function getSceneMonsterScale(scene: ScaleScene): number {
  const mazeMult = scene === 'maze' ? GLOBAL_MAZE_SCALE : 1.0;
  return (
    SCENE_BASE_SCALES[scene].monster *
    getSceneDefaultScaleMultiplier(scene) *
    mazeMult *
    GLOBAL_MONSTER_SCALE *
    ROOM_MONSTER_SCALE
  );
}

export function getSceneCharacterScale(scene: ScaleScene, is20Man = false): number {
  const raidScale = is20Man ? 0.7 : 1.0;
  const mazeMult = scene === 'maze' ? GLOBAL_MAZE_SCALE : 1.0;
  return (
    SCENE_BASE_SCALES[scene].character *
    getSceneDefaultScaleMultiplier(scene) *
    raidScale *
    mazeMult *
    GLOBAL_CHARACTER_SCALE *
    ROOM_CHARACTER_SCALE
  );
}

export function getMonsterScale(scene: ScaleScene = 'battle'): number {
  return getSceneMonsterScale(scene);
}

export function setGlobalBossScale(next: number) {
  GLOBAL_BOSS_SCALE = next;
}

export function setGlobalCharacterScale(next: number) {
  GLOBAL_CHARACTER_SCALE = next;
}

export function setGlobalMonsterScale(next: number) {
  GLOBAL_MONSTER_SCALE = next;
}

export function setGlobalMazeScale(next: number) {
  GLOBAL_MAZE_SCALE = next;
}

export function setRoomGmScales(next: {
  bossScale?: number;
  monsterScale?: number;
  characterScale?: number;
}) {
  if (typeof next.bossScale === 'number' && Number.isFinite(next.bossScale)) {
    ROOM_BOSS_SCALE = next.bossScale;
  }
  if (typeof next.monsterScale === 'number' && Number.isFinite(next.monsterScale)) {
    ROOM_MONSTER_SCALE = next.monsterScale;
  }
  if (typeof next.characterScale === 'number' && Number.isFinite(next.characterScale)) {
    ROOM_CHARACTER_SCALE = next.characterScale;
  }
}

export type MobModelType =
  | 'WORGEN_PATROL'
  | 'DARK_WOLF'
  | 'TWILIGHT_DRAKONID'
  | 'LAVA_DRAKE'
  | 'DEFIAS_MINER'
  | 'GOBLIN_TECH'
  | 'SCARLET_FOOTMAN'
  | 'SCARLET_ACOLYTE'
  | 'SCARLET_CENTURION'
  | 'SCARLET_TRACKER'
  | 'hunting_hound'
  | 'scarlet_trainee'
  | 'SCOURGE_ABOM'
  | 'GARGOYLE_SENTRY'
  | 'ACOLYTE_ZIGGURAT'
  | 'undead_add'
  | 'skeleton'
  | 'TROLL_BERSERKER'
  | 'VENOM_WARLOCK'
  | 'bloodvenom'
  | 'panther'
  | 'zanzili_zombie'
  | 'spirit';

export interface TrashMob {
  id: string;
  name: string;
  mobModel: MobModelType;
  packIndex: number;
  /** Path fight pack; false = scenery only (still drawn). */
  isEncounter: boolean;
  distAlongMaze: number;
  x: number;
  y: number;
  /** Idle stand offset from pack anchor — used for mild combat bob. */
  baseX: number;
  baseY: number;
  hp: number;
  visualHp: number; // for smooth health bar lagging chip
  maxHp: number;
  isDead: boolean;
  /** Dead mobs become persistent tombstones (no auto-despawn). */
  isTombstone: boolean;
  dissipateAlpha: number; // kept for legacy FX; tombstones stay at 1
}

interface EncounterSCTItem {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  createdAt: number;
  isCrit: boolean;
}

// ── Boss Drawing Sub-renderers (Shadowfang Keep + Dragon Soul) ──────────────

function drawBaronAshbury(ctx: CanvasRenderingContext2D, boss: Unit, tickCount: number) {
  const isArchangel = boss.hp < boss.maxHp * 0.3;
  const pose = getActiveFacingPose();
  const isBack = isFacingBack(pose);
  const e = pose.eyeBiasX;
  const neonEdge = isArchangel ? '#FF1744' : '#E879F9';
  const eyeColor = isArchangel ? '#FF1744' : '#00FF87';

  const drawBack = () => {
    // 黑暗大天使形态：霓虹赛博虚空蝠翼
    if (isArchangel) {
      const wingFlap = Math.sin(tickCount * 0.16) * 8;
      ctx.fillStyle = NEON_INK;
      ctx.beginPath();
      ctx.moveTo(-14, -26);
      ctx.quadraticCurveTo(-68 + wingFlap, -64, -78 + wingFlap, -20);
      ctx.quadraticCurveTo(-52 + wingFlap, 12, -14, 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, -26);
      ctx.quadraticCurveTo(68 - wingFlap, -64, 78 - wingFlap, -20);
      ctx.quadraticCurveTo(52 - wingFlap, 12, 14, 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(139, 92, 246, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-14, -24);
      ctx.quadraticCurveTo(-62 + wingFlap, -58, -72 + wingFlap, -20);
      ctx.quadraticCurveTo(-48 + wingFlap, 8, -14, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, -24);
      ctx.quadraticCurveTo(62 - wingFlap, -58, 72 - wingFlap, -20);
      ctx.quadraticCurveTo(48 - wingFlap, 8, 14, 0);
      ctx.fill();

      // 翼骨霓虹紫脉
      drawNeonGlowLine(ctx, -14, -22, -62 + wingFlap, -32, 2, '#D946EF', 0.95);
      drawNeonGlowLine(ctx, 14, -22, 62 - wingFlap, -32, 2, '#D946EF', 0.95);
    }

    // 高耸贵族燕尾披风（背面覆盖背部）
    const cloakW = isBack ? 46 : 38;
    drawCyberBox(ctx, -cloakW / 2 - e * 0.3, -30, cloakW, 60, '#160b29', NEON_INK, neonEdge, 2);
    if (isBack) {
      drawNeonGlowLine(ctx, 0, -24, 0, 22, 2, neonEdge, 0.9);
    }
  };

  const drawCore = () => {
    // 维多利亚暗紫礼服主体
    drawCyberBox(ctx, -21, -30, 42, 58, '#120a21', NEON_INK, neonEdge, 1.5);
    drawCyberBox(ctx, -17, -28, 34, 13, '#3b0764', NEON_INK, neonEdge, 1.4);

    // 贵族白领结（Jabot）+ 胸前脉冲虚空核
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(e * 0.4, -26);
    ctx.lineTo(-8 + e * 0.4, -14);
    ctx.lineTo(8 + e * 0.4, -14);
    ctx.closePath();
    ctx.fill();
    drawNeonGlowCircle(ctx, e * 0.4, -19, 3.2, isArchangel ? '#FF1744' : '#A855F7', 1);

    // 高耸立领
    ctx.fillStyle = NEON_INK;
    ctx.beginPath();
    ctx.moveTo(-15, -36);
    ctx.lineTo(-22, -53);
    ctx.lineTo(-10, -41);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(15, -36);
    ctx.lineTo(22, -53);
    ctx.lineTo(10, -41);
    ctx.fill();
    drawNeonGlowLine(ctx, -15, -38, -20, -50, 1.6, neonEdge, 0.85, null);
    drawNeonGlowLine(ctx, 15, -38, 20, -50, 1.6, neonEdge, 0.85, null);

    // 骷髅贵族面容
    ctx.fillStyle = NEON_INK;
    ctx.beginPath();
    ctx.arc(0, -42, 15.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(0, -42, 13.6, 0, Math.PI * 2);
    ctx.fill();

    drawFacingEyePair(ctx, eyeColor, {
      y: -44,
      size: 3.4,
      halfGap: 5,
      look: isArchangel ? 'hollow' : 'glow',
    });
  };

  const drawFront = () => {
    // 贵族礼服袖爪（八向偏移）
    const hBias = facingHandBiasX(pose);
    drawCyberBox(ctx, -27 + hBias, -10, 7, 18, '#1e1b2e', NEON_INK, neonEdge, 1.2);
    drawCyberBox(ctx, 20 + hBias, -10, 7, 18, '#1e1b2e', NEON_INK, neonEdge, 1.2);
    drawNeonGlowCircle(ctx, -23.5 + hBias, 10, 2.5, eyeColor, 0.9);
    drawNeonGlowCircle(ctx, 23.5 + hBias, 10, 2.5, eyeColor, 0.9);
  };

  drawEightDirLayers(pose, { back: drawBack, core: drawCore, front: drawFront });

  if (isArchangel) {
    ctx.fillStyle = '#E879F9';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('😈 黑暗大天使形态 (狂暴暗影箭雨！)', 0, -84);
  }
}

function drawBaronSilverlaine(ctx: CanvasRenderingContext2D, boss: Unit, tickCount: number) {
  const pose = getActiveFacingPose();
  const isBack = isFacingBack(pose);
  const e = pose.eyeBiasX;
  const hBias = facingHandBiasX(pose);
  const wSide = pose.weaponSide;

  ctx.save();
  ctx.globalAlpha = 0.86 + Math.sin(tickCount * 0.09) * 0.1;

  const drawBack = () => {
    // 幽灵狼人脊背毛刺与灵体尾焰
    if (isBack) {
      drawNeonGlowLine(ctx, 0, -34, 0, 18, 3, '#00F5D4', 0.95);
      drawNeonGlowLine(ctx, -8, -20, -14, -10, 2, '#2DD4BF', 0.85);
      drawNeonGlowLine(ctx, 8, -20, 14, -10, 2, '#2DD4BF', 0.85);
    }
    drawNeonGlowCircle(ctx, -e * 0.5, 20, 10, '#00F5D4', 0.55, null);
  };

  const drawCore = () => {
    // 深青灵体躯干 + 霓虹青色肋骨/战甲纹
    drawCyberBox(ctx, -23, -30, 46, 56, '#062c30', NEON_INK, '#00F5D4', 1.8);
    drawCyberBox(ctx, -18, -25, 36, 13, '#0f5257', NEON_INK, '#2DD4BF', 1.4);
    for (let i = 0; i < 3; i++) {
      drawNeonGlowRect(ctx, -12, -8 + i * 7, 24, 2.2, '#00F5D4', 0.85, null);
    }

    // 狼人头颅 + 尖耳
    ctx.fillStyle = NEON_INK;
    ctx.beginPath();
    ctx.arc(0, -42, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d4f52';
    ctx.beginPath();
    ctx.arc(0, -42, 14.5, 0, Math.PI * 2);
    ctx.fill();

    // 狼耳（霓虹青边）
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(-13, -50);
    ctx.lineTo(-6, -64);
    ctx.lineTo(-1, -51);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, -50);
    ctx.lineTo(6, -64);
    ctx.lineTo(1, -51);
    ctx.fill();
    drawNeonGlowLine(ctx, -11, -52, -6, -63, 1.5, '#00F5D4', 0.9, null);
    drawNeonGlowLine(ctx, 11, -52, 6, -63, 1.5, '#00F5D4', 0.9, null);

    // 狼吻与獠牙（随 eyeBiasX 产生侧面突吻）
    if (pose.showFace) {
      drawCyberBox(ctx, -6 + e * 1.1, -41, 12, 8, '#115e59', NEON_INK);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4 + e * 1.1, -33, 2.2, 3.4);
      ctx.fillRect(2 + e * 1.1, -33, 2.2, 3.4);
    }

    drawFacingEyePair(ctx, '#5EEAD4', { y: -46.5, size: 3.2, halfGap: 4.8, look: 'beast' });
  };

  const drawFront = () => {
    // 幽灵双利爪（主侧突出）
    const frontX = 25 * wSide + hBias;
    const rearX = -25 * wSide + hBias;
    drawCyberBox(ctx, frontX - 4, -10, 8, 22, '#0d9488', NEON_INK, '#00F5D4', 1.5);
    drawCyberBox(ctx, rearX - 3.5, -6, 7, 18, '#0f766e', NEON_INK, '#2DD4BF', 1.2);
    for (let i = -1; i <= 1; i++) {
      drawNeonGlowLine(ctx, frontX + i * 2.4, 12, frontX + i * 2.8, 21, 1.6, '#00F5D4', 1);
    }
  };

  drawEightDirLayers(pose, { back: drawBack, core: drawCore, front: drawFront });
  ctx.restore();
}

function drawCommanderSpringvale(ctx: CanvasRenderingContext2D, boss: Unit, tickCount: number) {
  const pose = getActiveFacingPose();
  const isBack = isFacingBack(pose);
  const wSide = pose.weaponSide;
  const hBias = facingHandBiasX(pose);
  const e = pose.eyeBiasX;

  const drawBack = () => {
    // 堕落十字军破损披风
    const cloakW = isBack ? 48 : 38;
    drawCyberBox(ctx, -cloakW / 2 - e * 0.2, -30, cloakW, 60, '#0f1f14', NEON_INK, '#39FF14', 1.6);
    if (isBack) {
      // 背面腐化十字架霓虹纹
      drawNeonGlowLine(ctx, 0, -20, 0, 14, 2.4, '#39FF14', 0.9);
      drawNeonGlowLine(ctx, -10, -10, 10, -10, 2.4, '#39FF14', 0.9);
    }
  };

  const drawCore = () => {
    // 脚下亵渎霓虹毒雾
    drawNeonGlowCircle(ctx, 0, 32, 26, '#22C55E', 0.35, null);

    // 黑铁重甲躯干 + 霓虹天灾毒绿胸甲裂纹
    drawCyberBox(ctx, -25, -30, 50, 58, '#182030', NEON_INK, '#39FF14', 1.6);
    drawCyberBox(ctx, -20, -26, 40, 15, '#0f291e', NEON_INK, '#39FF14', 1.5);
    drawNeonGlowLine(ctx, -12, -20, 12, -16, 2, '#39FF14', 0.9);

    // 巨型尖刺肩甲（魔兽大肩甲魂）
    drawCyberBox(ctx, -38, -37, 16, 22, '#273244', NEON_INK, '#39FF14', 1.6);
    drawCyberBox(ctx, 22, -37, 16, 22, '#273244', NEON_INK, '#39FF14', 1.6);
    drawCyberBox(ctx, -34, -46, 6, 9, '#64748b', NEON_INK);
    drawCyberBox(ctx, 28, -46, 6, 9, '#64748b', NEON_INK);

    // 重型铁盔
    ctx.fillStyle = NEON_INK;
    ctx.beginPath();
    ctx.arc(0, -44, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, -44, 15, 0, Math.PI * 2);
    ctx.fill();

    drawFacingEyePair(ctx, '#39FF14', { y: -45, size: 3.4, halfGap: 5.5, look: 'visor' });
  };

  const drawFront = () => {
    // 副手（-wSide）：骷髅塔盾
    const shieldX = -38 * wSide + hBias;
    drawCyberBox(ctx, shieldX - 8, -16, 16, 44, '#131c2e', NEON_INK, '#39FF14', 1.6);
    drawNeonGlowCircle(ctx, shieldX, 4, 5.2, '#39FF14', 0.95, '#e2e8f0');

    // 主手（+wSide）：双手邪恶符文巨剑
    const swordX = 32 * wSide + hBias;
    drawCyberBox(ctx, swordX - 3, -42, 6, 70, '#475569', NEON_INK, '#39FF14', 1.5);
    drawNeonGlowLine(ctx, swordX, -38, swordX, 14, 2.2, '#39FF14', 1);
    drawCyberBox(ctx, swordX - 7, -10, 14, 5, '#d97706', NEON_INK);
  };

  drawEightDirLayers(pose, { back: drawBack, core: drawCore, front: drawFront });
}

function drawLordWalden(ctx: CanvasRenderingContext2D, boss: Unit, tickCount: number) {
  const pose = getActiveFacingPose();
  const isBack = isFacingBack(pose);
  const wSide = pose.weaponSide;
  const hBias = facingHandBiasX(pose);
  const e = pose.eyeBiasX;
  const bobY = Math.sin(tickCount * 0.16) * 2.2;

  const drawBack = () => {
    // 背面：大型赛博霓虹炼金反应罐背包
    if (isBack) {
      drawCyberBox(ctx, -16, -26, 32, 38, '#1e293b', NEON_INK, '#00F0FF', 1.6);
      drawNeonGlowRect(ctx, -11, -18, 8, 22, '#39FF14', 0.95);
      drawNeonGlowRect(ctx, 3, -18, 8, 22, '#00F0FF', 0.95);
    }
  };

  const drawCore = () => {
    // 暗褐皮围裙 + 化学背带
    drawCyberBox(ctx, -20, -28, 40, 56, '#271306', NEON_INK, '#FF5500', 1.4);
    drawCyberBox(ctx, -16, -24, 32, 38, '#451a03', NEON_INK);

    // 疯狂炼金师炸毛灰发 + 头颅
    ctx.fillStyle = NEON_INK;
    ctx.beginPath();
    ctx.arc(0, -40, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, -40, 13, 0, Math.PI * 2);
    ctx.fill();

    drawCyberBox(ctx, -15, -49, 30, 8, '#cbd5e1', NEON_INK);
    drawCyberBox(ctx, -17, -45, 6, 12, '#cbd5e1', NEON_INK);
    drawCyberBox(ctx, 11, -45, 6, 12, '#cbd5e1', NEON_INK);

    // 赛博铜制护目镜 + 霓虹毒绿镜片
    if (pose.showFace) {
      const a0 = ctx.globalAlpha;
      ctx.globalAlpha = a0 * pose.faceAlpha;
      drawCyberBox(ctx, -9 + e, -44, 8, 7, '#ca8a04', NEON_INK);
      drawCyberBox(ctx, 1 + e, -44, 8, 7, '#ca8a04', NEON_INK);
      ctx.globalAlpha = a0;
      drawFacingEyePair(ctx, '#39FF14', { y: -42, size: 2.8, halfGap: 5, look: 'toxic' });
    }

    // 胸前高饱和三色霓虹药剂瓶背带
    if (!isBack) {
      ctx.fillStyle = NEON_INK;
      ctx.fillRect(-18, -14, 36, 6);
      const vialColors = ['#39FF14', '#FF2A55', '#00F0FF'];
      vialColors.forEach((color, i) => {
        drawNeonGlowRect(ctx, -12 + i * 10, -20, 6, 9, color, 0.95);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-11 + i * 10, -22, 4, 2);
      });
    }
  };

  const drawFront = () => {
    // 手中冒泡霓虹冰蓝烧瓶 + 上升气泡
    const fx = 28 * wSide + hBias;
    drawNeonGlowCircle(ctx, fx, -6 + bobY, 8.2, '#00F0FF', 1);
    ctx.fillStyle = NEON_INK;
    ctx.fillRect(fx - 2.5, -18 + bobY, 5, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(fx - 1.5, -17 + bobY, 3, 5);

    drawNeonGlowCircle(ctx, fx, -24 + bobY, 3.2, '#00F0FF', 0.7, null);
    drawNeonGlowCircle(ctx, fx + 3 * wSide, -31 + bobY, 4.2, '#39FF14', 0.65, null);
  };

  drawEightDirLayers(pose, { back: drawBack, core: drawCore, front: drawFront });
}

function drawLordGodfrey(ctx: CanvasRenderingContext2D, boss: Unit, tickCount: number) {
  const pose = getActiveFacingPose();
  const isBack = isFacingBack(pose);
  const wSide = pose.weaponSide;
  const hBias = facingHandBiasX(pose);
  const sf = pose.sideFactor;
  const e = pose.eyeBiasX;

  const drawBack = () => {
    // 酒红贵族长风衣高领 + 背面霓虹绯红镶边
    const coatW = isBack ? 46 : 42;
    drawCyberBox(ctx, -coatW / 2 - e * 0.2, -30, coatW, 60, '#2b0718', NEON_INK, '#FF2A55', 1.8);
    if (isBack) {
      drawNeonGlowLine(ctx, -12, -24, -14, 24, 1.6, '#FACC15', 0.85, null);
      drawNeonGlowLine(ctx, 12, -24, 14, 24, 1.6, '#FACC15', 0.85, null);
    }
  };

  const drawCore = () => {
    // 酒红双排扣长风衣 + 耀金纽扣
    drawCyberBox(ctx, -22, -30, 44, 58, '#3b071e', NEON_INK, '#FF2A55', 1.6);
    if (!isBack) {
      for (let i = 0; i < 4; i++) {
        drawNeonGlowRect(ctx, -6 + e * 0.3, -22 + i * 9, 3, 3, '#FACC15', 0.9);
        drawNeonGlowRect(ctx, 3 + e * 0.3, -22 + i * 9, 3, 3, '#FACC15', 0.9);
      }
    }

    // 贵族面容 + 灰白长发
    ctx.fillStyle = NEON_INK;
    ctx.beginPath();
    ctx.arc(0, -42, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -42, 13, 0, Math.PI * 2);
    ctx.fill();
    drawCyberBox(ctx, -14, -50, 28, 8, '#cbd5e1', NEON_INK);
    drawCyberBox(ctx, -16, -46, 5, 14, '#cbd5e1', NEON_INK);
    drawCyberBox(ctx, 11, -46, 5, 14, '#cbd5e1', NEON_INK);

    // 金丝眼镜 + 冷冽反光瞳孔
    if (pose.showFace) {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-8 + e, -44, 6, 5);
      ctx.strokeRect(2 + e, -44, 6, 5);
      drawFacingEyePair(ctx, '#FF2A55', { y: -43, size: 2.6, halfGap: 5, look: 'hollow' });
    }
  };

  const drawFront = () => {
    // 双持赛博燧发火枪（正面左右展开，侧面随 sideFactor 错位前指）
    const spread = 24 * (1 - sf * 0.35);
    const lx = -spread + hBias;
    const rx = spread + hBias;
    const gunDirL = sf > 0.5 ? wSide : -1;
    const gunDirR = sf > 0.5 ? wSide : 1;

    // 左枪
    drawCyberBox(ctx, lx - 8, -14, 16, 6, '#78350f', NEON_INK);
    drawCyberBox(ctx, lx + (gunDirL > 0 ? -4 : -14), -12, 18, 5, '#475569', NEON_INK, '#FF2A55', 1.2);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(lx - 2, -14, 4, 10);

    // 右枪
    drawCyberBox(ctx, rx - 8, -14, 16, 6, '#78350f', NEON_INK);
    drawCyberBox(ctx, rx + (gunDirR > 0 ? -4 : -14), -12, 18, 5, '#475569', NEON_INK, '#FF2A55', 1.2);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(rx - 2, -14, 4, 10);

    // 霓虹枪口火光 / 硝烟
    const shootTick = tickCount % 25;
    const muzzleL = lx + gunDirL * 16;
    const muzzleR = rx + gunDirR * 16;
    if (shootTick < 5) {
      drawNeonGlowCircle(ctx, muzzleL, -9.5, 4.5, '#FF6B00', 1);
      drawNeonGlowCircle(ctx, muzzleR, -9.5, 4.5, '#FF6B00', 1);
    } else {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
      ctx.beginPath();
      ctx.arc(muzzleL + gunDirL * shootTick * 0.4, -12 - shootTick * 0.4, 2.5 + shootTick * 0.22, 0, Math.PI * 2);
      ctx.arc(muzzleR + gunDirR * shootTick * 0.4, -12 - shootTick * 0.4, 2.5 + shootTick * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawEightDirLayers(pose, { back: drawBack, core: drawCore, front: drawFront });
}

// ── Dragon Soul Boss Sub-renderers (Cyber/Neon × WoW) ───────────────────────

function drawMorchok(ctx: CanvasRenderingContext2D, tickCount: number) {
  const pose = getActiveFacingPose();
  const floatY = Math.sin(tickCount * 0.1) * 3;
  const drawBack = () => {
    if (isFacingBack(pose)) {
      drawNeonGlowLine(ctx, 0, -28, 0, 22, 3, '#F59E0B', 0.9);
      drawNeonGlowLine(ctx, -14, -14, 14, -14, 2, '#F59E0B', 0.8);
    }
    drawCyberBox(ctx, -38, -10 + floatY, 8, 8, '#57534e', NEON_INK, '#F59E0B', 1.2);
    drawCyberBox(ctx, 30, 5 - floatY, 8, 8, '#57534e', NEON_INK, '#F59E0B', 1.2);
  };
  const drawCore = () => {
    drawCyberBox(ctx, -30, -32, 60, 64, '#1c1917', NEON_INK, '#F59E0B', 1.8);
    drawCyberBox(ctx, -24, -28, 48, 20, '#292524', NEON_INK, '#FBBF24', 1.5);
    // 晶簇双肩
    ctx.fillStyle = NEON_INK;
    ctx.beginPath();
    ctx.moveTo(-28, -25); ctx.lineTo(-46, -57); ctx.lineTo(-18, -35); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(28, -25); ctx.lineTo(46, -57); ctx.lineTo(18, -35); ctx.fill();
    drawNeonGlowLine(ctx, -28, -27, -43, -53, 3.2, '#F59E0B', 1);
    drawNeonGlowLine(ctx, 28, -27, 43, -53, 3.2, '#F59E0B', 1);
    drawNeonGlowRect(ctx, -12, -15, 24, 9, '#FBBF24', 0.95);
    drawNeonGlowRect(ctx, -6, 2, 12, 12, '#F59E0B', 0.95);
    ctx.fillStyle = NEON_INK;
    ctx.beginPath(); ctx.arc(0, -42, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#292524';
    ctx.beginPath(); ctx.arc(0, -42, 15.5, 0, Math.PI * 2); ctx.fill();
    drawFacingEyePair(ctx, '#FBBF24', { y: -44, size: 3.6, halfGap: 5.5, look: 'glow' });
  };
  drawEightDirLayers(pose, { back: drawBack, core: drawCore });
}

function drawZonozz(ctx: CanvasRenderingContext2D, tickCount: number) {
  const pose = getActiveFacingPose();
  const sway1 = Math.sin(tickCount * 0.1) * 8;
  const sway2 = Math.cos(tickCount * 0.1) * 8;
  const drawBack = () => {
    drawNeonGlowLine(ctx, -20, 20, -35 + sway1 * 0.5, 45, 4.5, '#7C3AED', 0.9, '#C084FC');
    drawNeonGlowLine(ctx, 20, 20, 35 - sway2 * 0.5, 45, 4.5, '#7C3AED', 0.9, '#C084FC');
    if (isFacingBack(pose)) {
      drawNeonGlowCircle(ctx, 0, -10, 8, '#C084FC', 0.8);
    }
  };
  const drawCore = () => {
    drawCyberBox(ctx, -28, -26, 56, 58, '#130f2e', NEON_INK, '#C084FC', 1.8);
    drawCyberBox(ctx, -22, -22, 44, 20, '#2e1065', NEON_INK, '#A855F7', 1.5);
    const a0 = ctx.globalAlpha;
    const fa = pose.showFace ? pose.faceAlpha : 0.14;
    ctx.globalAlpha = a0 * Math.max(0.2, fa);
    ctx.fillStyle = NEON_INK;
    ctx.beginPath(); ctx.arc(0, -35, 19.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0e7ff';
    ctx.beginPath(); ctx.arc(0, -35, 17.5, 0, Math.PI * 2); ctx.fill();
    const irisX = pose.eyeBiasX * 1.1 + Math.sin(tickCount * 0.05) * 2;
    drawNeonGlowCircle(ctx, irisX, -35, 9, '#FF1744', 1, '#090B14');
    ctx.globalAlpha = a0;
    drawFacingEyePair(ctx, '#E879F9', { y: -48, size: 2.6, halfGap: 14, look: 'hollow' });
  };
  drawEightDirLayers(pose, { back: drawBack, core: drawCore });
}

function drawYorsahj(ctx: CanvasRenderingContext2D, tickCount: number) {
  const pose = getActiveFacingPose();
  const pulse = Math.sin(tickCount * 0.12) * 3;
  const drawBack = () => {
    if (isFacingBack(pose)) {
      drawNeonGlowCircle(ctx, 0, -6, 12, '#A855F7', 0.75);
    }
  };
  const drawCore = () => {
    drawCyberBox(ctx, -26, -26, 52, 56, '#090d1a', NEON_INK, '#A855F7', 1.8);
    drawNeonGlowCircle(ctx, -16, -10 + pulse, 10.5, '#39FF14', 0.95);
    drawNeonGlowCircle(ctx, 16, -10 - pulse, 10.5, '#FF2A55', 0.95);
    drawNeonGlowCircle(ctx, 0, 10 + pulse, 12, '#A855F7', 0.95);
    ctx.fillStyle = NEON_INK;
    ctx.beginPath(); ctx.arc(0, -38, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.arc(0, -38, 14.5, 0, Math.PI * 2); ctx.fill();
    drawFacingEyePair(ctx, '#FACC15', { y: -42, size: 3.4, halfGap: 6, look: 'cross' });
  };
  drawEightDirLayers(pose, { back: drawBack, core: drawCore });
}

function drawHagara(ctx: CanvasRenderingContext2D, tickCount: number) {
  const pose = getActiveFacingPose();
  const wSide = pose.weaponSide;
  const hBias = facingHandBiasX(pose);
  const drawBack = () => {
    drawCyberBox(ctx, -22, -26, 44, 54, '#0c2747', NEON_INK, '#00F0FF', 1.6);
  };
  const drawCore = () => {
    drawCyberBox(ctx, -20, -28, 40, 56, '#0f172a', NEON_INK, '#00F0FF', 1.6);
    drawCyberBox(ctx, -16, -24, 32, 14, '#0369a1', NEON_INK, '#38BDF8', 1.5);
    ctx.fillStyle = NEON_INK;
    ctx.beginPath(); ctx.arc(0, -38, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(0, -38, 12.6, 0, Math.PI * 2); ctx.fill();
    drawFacingEyePair(ctx, '#00F0FF', { y: -40, size: 3.2, halfGap: 4.5, look: 'rune' });
  };
  const drawFront = () => {
    drawNeonGlowCircle(ctx, -28 * wSide + hBias, -12, 7 + Math.sin(tickCount * 0.2) * 1.8, '#FFE600', 1);
    const sx = 26 * wSide + hBias;
    drawCyberBox(ctx, sx - 2, -36, 4, 42, '#bae6fd', NEON_INK, '#00F0FF', 1.3);
    drawNeonGlowCircle(ctx, sx, -40, 4.5, '#00F0FF', 1);
  };
  drawEightDirLayers(pose, { back: drawBack, core: drawCore, front: drawFront });
}

function drawUltraxion(ctx: CanvasRenderingContext2D, tickCount: number) {
  const pose = getActiveFacingPose();
  const wingFlap = Math.sin(tickCount * 0.15) * 10;
  const drawBack = () => {
    ctx.fillStyle = NEON_INK;
    ctx.beginPath();
    ctx.moveTo(-14, -22); ctx.quadraticCurveTo(-68 + wingFlap, -68, -84 + wingFlap, -20);
    ctx.quadraticCurveTo(-56 + wingFlap, 18, -14, 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -22); ctx.quadraticCurveTo(68 - wingFlap, -68, 84 - wingFlap, -20);
    ctx.quadraticCurveTo(56 - wingFlap, 18, 14, 2); ctx.fill();

    ctx.fillStyle = 'rgba(88, 28, 135, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-15, -20); ctx.quadraticCurveTo(-65 + wingFlap, -65, -80 + wingFlap, -20);
    ctx.quadraticCurveTo(-55 + wingFlap, 15, -15, 0); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(15, -20); ctx.quadraticCurveTo(65 - wingFlap, -65, 80 - wingFlap, -20);
    ctx.quadraticCurveTo(55 - wingFlap, 15, 15, 0); ctx.fill();

    drawNeonGlowLine(ctx, -15, -20, -68 + wingFlap, -28, 2.4, '#E879F9', 0.95);
    drawNeonGlowLine(ctx, 15, -20, 68 - wingFlap, -28, 2.4, '#E879F9', 0.95);
  };
  const drawCore = () => {
    drawCyberBox(ctx, -22, -28, 44, 58, '#1e0b38', NEON_INK, '#E879F9', 1.8);
    drawCyberBox(ctx, -16, -24, 32, 18, '#3b0764', NEON_INK, '#C084FC', 1.4);
    drawNeonGlowCircle(ctx, 0, -10, 6.5, '#E879F9', 1);
    ctx.fillStyle = NEON_INK;
    ctx.beginPath(); ctx.arc(0, -42, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath(); ctx.arc(0, -42, 15.5, 0, Math.PI * 2); ctx.fill();
    drawNeonGlowLine(ctx, -10, -48, -24, -68, 3, '#E879F9', 0.9, '#090B14');
    drawNeonGlowLine(ctx, 10, -48, 24, -68, 3, '#E879F9', 0.9, '#090B14');
    drawFacingEyePair(ctx, '#E879F9', { y: -44, size: 3.4, halfGap: 6, look: 'toxic' });
  };
  drawEightDirLayers(pose, { back: drawBack, core: drawCore });
}

function drawWarmasterBlackhorn(ctx: CanvasRenderingContext2D, tickCount: number) {
  const pose = getActiveFacingPose();
  const wSide = pose.weaponSide;
  const hBias = facingHandBiasX(pose);
  const drawBack = () => {
    drawCyberBox(ctx, -28, -28, 56, 56, '#27272a', NEON_INK, '#FF5500', 1.6);
  };
  const drawCore = () => {
    drawCyberBox(ctx, -26, -30, 52, 60, '#1f2937', NEON_INK, '#FF5500', 1.8);
    drawCyberBox(ctx, -20, -26, 40, 16, '#3f3f46', NEON_INK, '#FACC15', 1.4);
    ctx.fillStyle = NEON_INK;
    ctx.beginPath(); ctx.arc(0, -42, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#27272a';
    ctx.beginPath(); ctx.arc(0, -42, 15.5, 0, Math.PI * 2); ctx.fill();
    drawNeonGlowLine(ctx, -12, -46, -34, -44, 3.5, '#e2e8f0', 0.7, null);
    drawNeonGlowLine(ctx, 12, -46, 34, -44, 3.5, '#e2e8f0', 0.7, null);
    drawFacingEyePair(ctx, '#FF2A55', { y: -44, size: 3.4, halfGap: 5, look: 'hollow' });
  };
  const drawFront = () => {
    const hx = 28 * wSide + hBias;
    drawCyberBox(ctx, hx - 2, -45, 4, 62, '#94a3b8', NEON_INK);
    drawCyberBox(ctx, hx - 7, -49, 14, 11, '#FF2A55', NEON_INK, '#FFE600', 1.5);
    const sx = -28 * wSide + hBias;
    drawCyberBox(ctx, sx - 6, -14, 12, 34, '#3f3f46', NEON_INK, '#FF5500', 1.6);
  };
  drawEightDirLayers(pose, { back: drawBack, core: drawCore, front: drawFront });
}

function drawSpineOfDeathwing(ctx: CanvasRenderingContext2D, tickCount: number) {
  const pose = getActiveFacingPose();
  const sway = Math.sin(tickCount * 0.18) * 6;
  drawCyberBox(ctx, -32, -32, 64, 64, '#141210', NEON_INK, '#FF6B00', 2);
  drawCyberBox(ctx, -28, -28, 56, 12, '#292524', NEON_INK);
  drawCyberBox(ctx, -28, 16, 56, 12, '#292524', NEON_INK);
  drawNeonGlowRect(ctx, -8, -26, 16, 52, '#FF6B00', 1, '#FDE047');
  drawNeonGlowLine(ctx, 0, -10, sway, -55, 6, '#FF2A55', 0.95, '#FACC15');
  drawFacingEyePair(ctx, '#FFE047', { y: -6, size: 3.6, halfGap: 11, look: 'glow' });
  if (isFacingBack(pose)) {
    drawNeonGlowRect(ctx, -18, -20, 36, 40, '#FF6B00', 0.35, null);
  }
}

function drawMadnessOfDeathwing(ctx: CanvasRenderingContext2D, tickCount: number) {
  const pose = getActiveFacingPose();
  const jawDrop = Math.sin(tickCount * 0.1) * 4;
  const drawBack = () => {
    ctx.fillStyle = NEON_INK;
    ctx.beginPath();
    ctx.moveTo(-20, -25); ctx.quadraticCurveTo(-78, -68, -88, -15);
    ctx.quadraticCurveTo(-60, 22, -15, 0); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -25); ctx.quadraticCurveTo(78, -68, 88, -15);
    ctx.quadraticCurveTo(60, 22, 15, 0); ctx.fill();
    ctx.fillStyle = 'rgba(185, 28, 28, 0.88)';
    ctx.beginPath();
    ctx.moveTo(-20, -25); ctx.quadraticCurveTo(-75, -65, -85, -15);
    ctx.quadraticCurveTo(-60, 20, -15, 0); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -25); ctx.quadraticCurveTo(75, -65, 85, -15);
    ctx.quadraticCurveTo(60, 20, 15, 0); ctx.fill();
    drawNeonGlowLine(ctx, -20, -20, -76, -24, 2.5, '#FF6B00', 1, '#FFE047');
    drawNeonGlowLine(ctx, 20, -20, 76, -24, 2.5, '#FF6B00', 1, '#FFE047');
  };
  const drawCore = () => {
    drawCyberBox(ctx, -28, -25, 56, 58, '#141210', NEON_INK, '#FF6B00', 2);
    drawNeonGlowRect(ctx, -6, -20, 12, 45, '#FF6B00', 1, '#FFE047');
    ctx.fillStyle = NEON_INK;
    ctx.beginPath(); ctx.arc(0, -45, 21.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#292524';
    ctx.beginPath(); ctx.arc(0, -45, 20, 0, Math.PI * 2); ctx.fill();
    drawNeonGlowLine(ctx, -12, -55, -30, -78, 4, '#FF6B00', 0.9, '#090B14');
    drawNeonGlowLine(ctx, 12, -55, 30, -78, 4, '#FF6B00', 0.9, '#090B14');
    drawCyberBox(ctx, -16, -34 + jawDrop, 32, 14, '#57534e', NEON_INK, '#94a3b8', 1.4);
    drawNeonGlowRect(ctx, -12, -30 + jawDrop, 24, 6, '#FF6B00', 1, '#FFE047');
    drawFacingEyePair(ctx, '#FFE047', { y: -48, size: 4.2, halfGap: 8, look: 'glow' });
  };
  drawEightDirLayers(pose, { back: drawBack, core: drawCore });
}

/** 12fps 精灵动画时间轴（由 RAF 循环每 1000/12 ms 推进 100ms），供模块级辅助绘制函数读取 */
const spriteAnimTimeMsRef = { current: 0 };

export interface CombatCanvasDebugTelemetry {
  fps: number;
  frameMs: number;
  maxFrameMs: number;
  renderMs: number;
  gapOutsideRenderMs: number;
  rafWaitMs: number;
  tickAndSyncMs: number;
  spriteBuildMs: number;
  spriteDrawMs: number;
  vfxAndRingsMs: number;
  ringsAndGroundMs: number;
  linksAndBuffMs: number;
  beamsOnlyMs: number;
  buffTextOnlyMs: number;
  hpBarsOnlyMs: number;
  pixelVfxOnlyMs: number;
  ccImprisonOnlyMs: number;
  aiAndMoveMs: number;
  spritesAndCamMs: number;
  outsideTaskMaxMs?: number;
  outsideOver16MsCount?: number;
  outsideTaskBreakdown?: Record<string, number>;
  crystalHalfRingDrawCount?: number;
  crystalDebugInfo?: string;
  crystalLinkTrace?: string;
  crystalLinkDebugDetail?: string;
  bossRoomFightMs?: number;
  lastSrvTotalTravelMs?: number | null;
  lastSrvTravelRemainingMs?: number | null;
  lastSrvRunPhase?: string | null;
  lastSrvSeq?: number | null;
  lastSrvUpdatedAtMs?: number | null;
  sctMs: number;
  unitsCount: number;
  livingAddsCount: number;
  groundEffectsCount: number;
  pixelVfxCount: number;
  floatingTextsCount: number;
  distant2FpsCount: number;
  viewZoom: number;
  viewZoomRaw: number;
  viewZoomMin: number;
  viewZoomMax: number;
  viewPitchDeg: number;
  viewPitchMin: number;
  viewPitchMax: number;
  viewMode: string;
  runPhase: string;
  mazeMobNames: string[];
  updatedAtMs: number;
}

const combatCanvasDebugTelemetry: CombatCanvasDebugTelemetry = {
  fps: 60,
  frameMs: 16.7,
  maxFrameMs: 16.7,
  renderMs: 0,
  gapOutsideRenderMs: 0,
  rafWaitMs: 0,
  tickAndSyncMs: 0,
  spriteBuildMs: 0,
  spriteDrawMs: 0,
  vfxAndRingsMs: 0,
  ringsAndGroundMs: 0,
  linksAndBuffMs: 0,
  beamsOnlyMs: 0,
  buffTextOnlyMs: 0,
  hpBarsOnlyMs: 0,
  pixelVfxOnlyMs: 0,
  ccImprisonOnlyMs: 0,
  aiAndMoveMs: 0,
  spritesAndCamMs: 0,
  sctMs: 0,
  crystalHalfRingDrawCount: 0,
  crystalDebugInfo: 'ge=0/ring=0/skip=0',
  crystalLinkTrace: 'dist=-/srvDispel=0/hasBuff=0',
  lastSrvTotalTravelMs: null,
  lastSrvTravelRemainingMs: null,
  lastSrvRunPhase: null,
  lastSrvSeq: null,
  lastSrvUpdatedAtMs: null,
  crystalLinkDebugDetail: 'cry=0|srvD=-1|srvL=0|lnk=0|fMs=0',
  bossRoomFightMs: 0,
  unitsCount: 0,
  livingAddsCount: 0,
  groundEffectsCount: 0,
  pixelVfxCount: 0,
  floatingTextsCount: 0,
  distant2FpsCount: 0,
  viewZoom: 2,
  viewZoomRaw: 2,
  viewZoomMin: 1.2,
  viewZoomMax: 2.5,
  viewPitchDeg: ISO_PITCH_DEG_DEFAULT,
  viewPitchMin: ISO_PITCH_DEG_MIN,
  viewPitchMax: ISO_PITCH_DEG_MAX,
  viewMode: 'TOPDOWN',
  runPhase: 'LOBBY',
  mazeMobNames: [],
  updatedAtMs: 0,
};

let frameSpriteBuildAccMs = 0;
let frameSpriteDrawAccMs = 0;
const FRAME_SPRITE_BUILD_SOFT_BUDGET_MS = 8;

export function recordSpriteCacheTiming(buildMs: number, drawMs: number): void {
  frameSpriteBuildAccMs += buildMs;
  frameSpriteDrawAccMs += drawMs;
}

export function isSpriteBuildOverBudget(): boolean {
  return frameSpriteBuildAccMs >= FRAME_SPRITE_BUILD_SOFT_BUDGET_MS;
}

export function getCombatCanvasDebugTelemetry(): CombatCanvasDebugTelemetry {
  return { ...combatCanvasDebugTelemetry };
}

export function recordCrystalLinkTrace(patch: {
  distPx?: number | null;
  srvDispelCountDelta?: number;
  hasLinkBuff?: boolean | null;
  debugDetail?: string;
}): void {
  const cur = combatCanvasDebugTelemetry.crystalLinkTrace || 'dist=-/srvDispel=0/hasBuff=0';
  const parts = cur.split('/');
  let distStr = parts[0] || 'dist=-';
  let dispelNum = Number((parts[1] || 'srvDispel=0').replace('srvDispel=', '')) || 0;
  let buffStr = parts[2] || 'hasBuff=0';
  if (patch.distPx !== undefined) {
    distStr = patch.distPx === null ? 'dist=-' : `dist=${Math.round(patch.distPx)}px`;
  }
  if (typeof patch.srvDispelCountDelta === 'number') {
    dispelNum += patch.srvDispelCountDelta;
  }
  if (patch.hasLinkBuff !== undefined) {
    buffStr = patch.hasLinkBuff === null ? 'hasBuff=-' : `hasBuff=${patch.hasLinkBuff ? 1 : 0}`;
  }
  if (patch.debugDetail) {
    combatCanvasDebugTelemetry.crystalLinkDebugDetail = patch.debugDetail;
  }
  combatCanvasDebugTelemetry.crystalLinkTrace = `${distStr}/srvDispel=${dispelNum}/${buffStr}`;
}

export function recordServerTravelTelemetry(info: {
  totalTravelMs?: number;
  travelRemainingMs?: number;
  runPhase?: string;
  seq?: number;
  updatedAtMs?: number;
}): void {
  if (typeof info.totalTravelMs === 'number') {
    combatCanvasDebugTelemetry.lastSrvTotalTravelMs = info.totalTravelMs;
  }
  if (typeof info.travelRemainingMs === 'number') {
    combatCanvasDebugTelemetry.lastSrvTravelRemainingMs = info.travelRemainingMs;
  }
  if (info.runPhase) {
    combatCanvasDebugTelemetry.lastSrvRunPhase = info.runPhase;
  }
  if (typeof info.seq === 'number') {
    combatCanvasDebugTelemetry.lastSrvSeq = info.seq;
  }
  combatCanvasDebugTelemetry.lastSrvUpdatedAtMs = info.updatedAtMs ?? Date.now();
}

function drawBossModel(
  ctx: CanvasRenderingContext2D,
  bossUnit: Unit,
  pos: { x: number; y: number },
  isSelected: boolean,
  tickCount: number,
  isMoving = false,
  opts?: { showName?: boolean; facingRad?: number; scale?: number; isHit?: boolean; isCasting?: boolean }
) {
  const scale = opts?.scale ?? getSceneBossScale('battle');
  const showName = opts?.showName !== false;
  const facingRad =
    opts?.facingRad ??
    (typeof (bossUnit as { facingRad?: number }).facingRad === 'number'
      ? (bossUnit as { facingRad?: number }).facingRad!
      : Math.PI / 2);
  ctx.save();
  // Running footstep bob animation when pursuing target (only body bobs; ground shadow & selection ring stay planted at feet)
  const runBob = isMoving ? Math.abs(Math.sin(tickCount * 0.35)) * 4 : 0;
  ctx.translate(pos.x, pos.y);
  if (scale !== 1) ctx.scale(scale, scale);

  // Shadow + selection ring planted strictly at boss foot middle (pos = (0, 0))
  const bossFootY = resolveBossFootCenterOffsetY(1.05);
  const shadowScale = isMoving ? 1 - runBob * 0.05 : 1;
  drawUnitGroundAnchor(ctx, {
    shadowRx: 48 * shadowScale,
    shadowRy: 18 * shadowScale,
    shadowAlpha: 0.55,
    ringRx: 52 * shadowScale,
    ringRy: 20 * shadowScale,
    isSelected,
    isEnemy: true,
    isBoss: true,
    tickCount,
  });

  // Subtle dust puffs when boss is running
  if (isMoving && tickCount % 8 < 4) {
    ctx.fillStyle = 'rgba(180, 160, 140, 0.3)';
    ctx.beginPath();
    ctx.arc(-18, -2, 5, 0, Math.PI * 2);
    ctx.arc(18, -1, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(0, -bossFootY - runBob);

  const bId = (bossUnit.id || '').toLowerCase();
  const sfkBossIds: SfkBossId[] = ['ashbury', 'silverlaine', 'springvale', 'walden', 'godfrey'];
  const matchedSfkBoss = sfkBossIds.find((id) => bId === id || bId.includes(id));
  const dmBossIds: DmBossId[] = ['glubtok', 'helix', 'foe_reaper', 'ripsnarl', 'cookie', 'vanessa'];
  const matchedDmBoss = dmBossIds.find(
    (id) => bId === id || bId.includes(id) || (id === 'foe_reaper' && (bId.includes('foereaper') || bId.includes('reaper5000')))
  );
  const zgBossIds: ZgBossId[] = ['venoxis', 'mandokir', 'kilnara', 'zanzil', 'jindo'];
  const matchedZgBoss = zgBossIds.find((id) => bId === id || bId.includes(id));
  const smBossIds: SmBossId[] = ['vishas', 'thalnoren', 'loksey', 'doan', 'herod', 'mograine', 'whitemane'];
  const matchedSmBoss = smBossIds.find((id) => bId === id || bId.includes(id));
  const matchedDsBoss: DsBossId | undefined =
    bId.includes('kohcrom')
      ? 'kohcrom'
      : (
          [
            'morchok',
            'zonozz',
            'yorsahj',
            'hagara',
            'ultraxion',
            'blackhorn',
            'spine',
            'madness',
          ] as Exclude<DsBossId, 'kohcrom'>[]
        ).find((id) => bId === id || bId.includes(id));
  const shBossIds: ShBossId[] = ['willey', 'balnazzar', 'ramstein', 'rivendare'];
  const matchedShBoss = shBossIds.find((id) => bId === id || bId.includes(id));

  if (matchedSfkBoss || matchedDmBoss || matchedZgBoss || matchedSmBoss || matchedDsBoss || matchedShBoss) {
    const bossAny = bossUnit as Unit & {
      hitFlashUntil?: number;
      isCasting?: boolean;
      castState?: unknown;
      castingSpellName?: string | null;
      castUntil?: number;
    };
    const nowMs = Date.now();
    const isHit = Boolean(opts?.isHit) || (bossAny.hitFlashUntil ?? 0) > nowMs;
    const isCasting = Boolean(
      opts?.isCasting ||
        bossAny.isCasting ||
        bossAny.castState ||
        bossAny.castingSpellName ||
        ((bossAny.castUntil ?? 0) > nowMs)
    );
    const bossAction: PixelAction = resolveCharacterActionState({
      isHit,
      isMoving,
      isCasting,
    });
    if (matchedSfkBoss) {
      renderSfkBossPixel(ctx, 0, 0, {
        bossId: matchedSfkBoss,
        rad: facingRad,
        action: bossAction,
        timeMs: spriteAnimTimeMsRef.current,
        layers: {
          shadow: false,
          ring: false,
          cloak: true,
          body: true,
          head: true,
          weapon: true,
        },
        scale: 1.05,
      });
    } else if (matchedDmBoss) {
      renderDmBossPixel(ctx, 0, 0, {
        bossId: matchedDmBoss,
        rad: facingRad,
        action: bossAction,
        timeMs: spriteAnimTimeMsRef.current,
        layers: {
          shadow: false,
          ring: false,
          cloak: true,
          body: true,
          head: true,
          weapon: true,
        },
        scale: 1.05,
      });
    } else if (matchedZgBoss) {
      renderZgBossPixel(ctx, 0, 0, {
        bossId: matchedZgBoss,
        rad: facingRad,
        action: bossAction,
        timeMs: spriteAnimTimeMsRef.current,
        layers: {
          shadow: false,
          ring: false,
          cloak: true,
          body: true,
          head: true,
          weapon: true,
        },
        scale: 1.05,
      });
    } else if (matchedSmBoss) {
      renderSmBossPixel(ctx, 0, 0, {
        bossId: matchedSmBoss,
        rad: facingRad,
        action: bossAction,
        timeMs: spriteAnimTimeMsRef.current,
        layers: {
          shadow: false,
          ring: false,
          cloak: true,
          body: true,
          head: true,
          weapon: true,
        },
        scale: 1.05,
      });
    } else if (matchedDsBoss) {
      renderDsBossPixel(ctx, 0, 0, {
        bossId: matchedDsBoss,
        rad: facingRad,
        action: bossAction,
        timeMs: spriteAnimTimeMsRef.current,
        layers: {
          shadow: false,
          ring: false,
          cloak: true,
          body: true,
          head: true,
          weapon: true,
        },
        scale: 1.05,
      });
    } else if (matchedShBoss) {
      renderShBossPixel(ctx, 0, 0, {
        bossId: matchedShBoss,
        rad: facingRad,
        action: bossAction,
        timeMs: spriteAnimTimeMsRef.current,
        layers: {
          shadow: false,
          ring: false,
          cloak: true,
          body: true,
          head: true,
          weapon: true,
        },
        scale: 1.05,
      });
    }
  } else {
    const bossOpts: BossEightDirOpts = {
      hideHands: true,
      hideMouth: true,
      shoeColor: NEON_INK,
      backShadeAlpha: 0.08,
    };

    // 连续朝向：肩宽/深度/五官；铭牌与施法条不受姿态变换影响
    withBossEightDirFacing(ctx, facingRad, () => {
      if (bId === 'ashbury') {
        drawBaronAshbury(ctx, bossUnit, tickCount);
      } else if (bId === 'silverlaine') {
        drawBaronSilverlaine(ctx, bossUnit, tickCount);
      } else if (bId === 'springvale') {
        drawCommanderSpringvale(ctx, bossUnit, tickCount);
      } else if (bId === 'walden') {
        drawLordWalden(ctx, bossUnit, tickCount);
      } else if (bId === 'godfrey') {
        drawLordGodfrey(ctx, bossUnit, tickCount);
      } else if (bId === 'morchok') {
        drawMorchok(ctx, tickCount);
      } else if (bId === 'zonozz') {
        drawZonozz(ctx, tickCount);
      } else if (bId === 'yorsahj') {
        drawYorsahj(ctx, tickCount);
      } else if (bId === 'hagara') {
        drawHagara(ctx, tickCount);
      } else if (bId === 'ultraxion') {
        drawUltraxion(ctx, tickCount);
      } else if (bId === 'blackhorn') {
        drawWarmasterBlackhorn(ctx, tickCount);
      } else if (bId === 'spine') {
        drawSpineOfDeathwing(ctx, tickCount);
      } else if (bId === 'madness') {
        drawMadnessOfDeathwing(ctx, tickCount);
      } else {
        // 未知 Boss：五人剪影回落（勿误用死亡之翼）
        drawFiveManBossFallback(ctx, tickCount);
      }
    }, bossOpts);
  }

  ctx.restore();

  // Overhead UI in unscaled upright space (aligned with drawBossHpBar above boss head:
  // HP bar sits at y <= hpBarBottom, cast bar & skill prompt sit cleanly below HP bar and above boss body)
  const bossPromptScale = 0.65 * Math.max(0.85, Math.min(1.35, scale / 0.627));
  const bossSpriteTopY = (-52 - resolveBossFootCenterOffsetY(1.05)) * scale;
  const hpBarBottomY = (bossSpriteTopY - 14) / bossPromptScale;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(bossPromptScale, bossPromptScale);

  // Name-only overhead (when HP also on, name is drawn inside drawBossHpBar)
  if (showName) {
    const barH = 13;
    const fontPx = Math.max(8, Math.round(barH * 0.8));
    const label = `💀 ${bossUnit.name}`;
    const y = hpBarBottomY - barH;
    ctx.fillStyle = '#FFE08A';
    ctx.font = `bold ${fontPx}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(2, fontPx * 0.22);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(label, 0, y + barH / 2);
    ctx.fillText(label, 0, y + barH / 2);
    ctx.textBaseline = 'alphabetic';
  }

  const isCasting = Boolean((bossUnit as any)?.isCasting);
  const castingSpellName = (bossUnit as any)?.castingSpellName as string | undefined;
  const overheadSkillName = ((bossUnit as any)?.overheadSkillName ||
    (isCasting ? castingSpellName : null)) as string | null | undefined;
  const castProgress = (bossUnit as any)?.castProgress || 0;

  // Cast bar & skill prompt: placed directly below Boss HP bar so they never occlude Boss body
  if (isCasting && castingSpellName) {
    const barW = 92;
    const barH = 12;
    const barY = hpBarBottomY + 4;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
    ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, barH + 2);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(-barW / 2, barY, barW * Math.min(1, Math.max(0, castProgress)), barH);
    ctx.strokeStyle = '#713F12';
    ctx.lineWidth = 1;
    ctx.strokeRect(-barW / 2, barY, barW, barH);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
    ctx.strokeText(castingSpellName, 0, barY + barH / 2);
    ctx.fillText(castingSpellName, 0, barY + barH / 2);
    ctx.textBaseline = 'alphabetic';
  } else if (overheadSkillName) {
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(overheadSkillName, 0, hpBarBottomY + 13);
  } else if (isMoving) {
    ctx.fillStyle = '#F87171';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏃 追击目标中...', 0, hpBarBottomY + 13);
  }

  ctx.restore();
}

// ── Class Character Drawing (Enhanced Authentic Models) ─────────────────────


/** Combat nameplate gated by display prefs (defaults: self / target / focus). */
function shouldShowCombatName(
  u: Unit,
  selectedUnitId: string | null | undefined,
  focusTargetId: string | null | undefined,
  prefs: CombatDisplayPrefs,
  localPlayerId?: string | null
): boolean {
  if (u.role !== 'ENEMY' && prefs.showAllNames) return true;
  if (u.isPlayer) return prefs.showSelfName;
  if (u.isPet && localPlayerId && u.ownerId === localPlayerId) return prefs.showSelfName;
  if (selectedUnitId && u.id === selectedUnitId) return prefs.showTargetName;
  if (focusTargetId && (u.id === focusTargetId || (focusTargetId === 'boss' && u.role === 'ENEMY'))) {
    return prefs.showFocusName;
  }
  return false;
}

function shouldShowUnitHpBar(
  u: Unit,
  selectedUnitId: string | null | undefined,
  focusTargetId: string | null | undefined,
  prefs: CombatDisplayPrefs,
  localPlayerId?: string | null
): boolean {
  if (u.role !== 'ENEMY' && prefs.showAllHp) return true;
  if (u.isPlayer) return prefs.showSelfHp;
  if (u.isPet && localPlayerId && u.ownerId === localPlayerId) return prefs.showSelfHp;
  if (selectedUnitId && u.id === selectedUnitId) return prefs.showTargetHp;
  if (focusTargetId && u.id === focusTargetId) return prefs.showFocusHp;
  return false;
}

function drawClassCharacter(
  ctx: CanvasRenderingContext2D,
  u: Unit,
  pos: { x: number; y: number },
  isPlayer: boolean,
  isSelected: boolean,
  tickCount: number,
  idx: number,
  opts?: {
    scale?: number;
    showName?: boolean;
    facingRad?: number;
    pixelScale?: number;
    animTimeMs?: number;
    isMoving?: boolean;
    isHit?: boolean;
    isCasting?: boolean;
  }
) {
  const scale = opts?.scale ?? getSceneCharacterScale('battle');
  const showName = opts?.showName ?? true;
  const pixelScale = opts?.pixelScale ?? 1;
  const effectiveAnimTimeMs = opts?.animTimeMs ?? spriteAnimTimeMsRef.current;
  const facingRad =
    opts?.facingRad ??
    (typeof (u as { facingRad?: number }).facingRad === 'number'
      ? (u as { facingRad?: number }).facingRad!
      : Math.PI / 2);
  const isAlive = (u.isAlive ?? u.alive) && u.hp > 0;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  if (scale !== 1) ctx.scale(scale, scale);

  if (!isAlive) {
    // Same weathered pixel marker as maze trash tombstones
    drawTombstoneIcon(ctx, showName ? u.name : '', TOMBSTONE_DRAW_SCALE, 'ally');
    ctx.restore();
    return;
  }

  const isMelee =
    u.role === 'TANK' ||
    u.classId === 'ROGUE' ||
    u.classId === 'WARRIOR' ||
    u.classId === 'DK' ||
    (u.classId === 'PALADIN' && u.role !== 'HEALER');
  const sway = isMelee ? Math.sin(tickCount * 0.12 + idx) * 2.2 : Math.sin(tickCount * 0.06 + idx) * 1.0;

  // Footprint scale: pets smaller, player slightly larger, normal companions mid
  const footScale = u.isPet ? 0.72 : isPlayer ? 1.15 : 1.0;
  // 阴影与选中光环圆心严格对齐脚部中点（对象世界坐标 pos）
  const footY = resolveClassFootCenterOffsetY({ isPet: u.isPet, isPlayer, pixelScale });
  const ringRadiusScale = 1.25;
  const footRx = (u.isPet ? 11 : 16) * footScale * ringRadiusScale;
  const footRy = (u.isPet ? 5 : 7) * footScale * ringRadiusScale;

  // 1. Foot-center shadow + selection ring
  drawUnitGroundAnchor(ctx, {
    shadowRx: footRx * 0.88,
    shadowRy: footRy * 0.85,
    shadowAlpha: 0.4,
    ringRx: footRx,
    ringRy: footRy,
    isSelected,
    isSelf: isPlayer,
    classId: u.classId,
    role: u.role,
    facingRad,
    tickCount,
  });

  ctx.translate(0, -footY);

  if (u.isPet) {
    const petAny = u as Unit & {
      hitFlashUntil?: number;
      castState?: unknown;
      castingSpellName?: string | null;
      castUntil?: number;
      isMoving?: boolean;
    };
    const nowMs = Date.now();
    const petIsHit = Boolean(opts?.isHit) || (petAny.hitFlashUntil ?? 0) > nowMs;
    const petIsMoving = Boolean(opts?.isMoving ?? petAny.isMoving);
    const petIsCast = Boolean(
      opts?.isCasting ||
        petAny.castState ||
        petAny.castingSpellName ||
        ((petAny.castUntil ?? 0) > nowMs)
    );
    const petAction: PixelAction = resolveCharacterActionState({
      isHit: petIsHit,
      isMoving: petIsMoving,
      isCasting: petIsCast,
    });
    renderCommonPetPixel(ctx, 0, 0, {
      petId: resolveCommonPetId(u.name, u.summonSpellId),
      rad: facingRad,
      action: petAction,
      timeMs: effectiveAnimTimeMs,
      layers: {
        shadow: false,
        ring: false,
        cloak: true,
        body: true,
        head: true,
        weapon: true,
      },
      scale: 0.78 * pixelScale,
    });
    ctx.restore();
    return;
  }

  // 2. Class body (continuous facing; dim ambient neon FX for unrelated teammates)
  if (
    u.classId === 'DRUID' ||
    u.classId === 'WARRIOR' ||
    u.classId === 'PALADIN' ||
    u.classId === 'DK' ||
    u.classId === 'HUNTER' ||
    u.classId === 'ROGUE' ||
    u.classId === 'SHAMAN' ||
    u.classId === 'PRIEST' ||
    u.classId === 'MAGE' ||
    u.classId === 'WARLOCK'
  ) {
    const unitAny = u as Unit & {
      hitFlashUntil?: number;
      castState?: unknown;
      castingSpellName?: string | null;
      castUntil?: number;
    };
    const nowMs = Date.now();
    const isHit = Boolean(opts?.isHit) || (unitAny.hitFlashUntil ?? 0) > nowMs;
    const isUnitMoving = Boolean(
      opts?.isMoving ?? (u as { isMoving?: boolean }).isMoving
    );
    const isCasting = Boolean(
      opts?.isCasting ||
        unitAny.castState ||
        unitAny.castingSpellName ||
        ((unitAny.castUntil ?? 0) > nowMs)
    );
    const classAction: PixelAction = resolveCharacterActionState({
      isHit,
      isMoving: isUnitMoving,
      isCasting,
    });
    const qSpec = resolveGraphicsQualitySpec();
    renderWowClassPixel64(ctx, 0, 0, {
      classId: u.classId,
      rad: facingRad,
      action: classAction,
      timeMs: effectiveAnimTimeMs,
      layers: {
        shadow: false,
        ring: false,
        cloak: true,
        body: true,
        head: true,
        weapon: true,
      },
      scale: (isPlayer ? 1.05 : 0.96) * pixelScale,
    });
    // 画质增强层：人物轮廓高光、肩甲/头盔微光与武器光泽细节（性能拉满时跳过）
    if (qSpec.characterDetailLevel >= 1) {
      const detailScale = (isPlayer ? 1.05 : 0.96) * pixelScale;
      const accent = CLASS_COLORS[u.classId] || '#e2e8f0';
      ctx.save();
      // 柔和的脚底接触环境光遮蔽
      const aoGrad = ctx.createRadialGradient(0, 2 * detailScale, 1, 0, 2 * detailScale, 18 * detailScale);
      aoGrad.addColorStop(0, 'rgba(0,0,0,0.28)');
      aoGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aoGrad;
      ctx.beginPath();
      ctx.ellipse(0, 2 * detailScale, 18 * detailScale, 6.5 * detailScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // 头盔/肩甲边缘轮廓微光
      ctx.globalAlpha = qSpec.characterDetailLevel >= 2 ? 0.36 : 0.22;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(0.9, 1.3 * detailScale);
      ctx.beginPath();
      ctx.arc(0, -34 * detailScale, 11 * detailScale, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      if (qSpec.characterDetailLevel >= 2) {
        // 高画质专属：胸甲/武器微弱光泽与高光点
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-3 * detailScale, -39 * detailScale, 2.4 * detailScale, 1.1 * detailScale, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.24;
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = Math.max(0.8, 1.1 * detailScale);
        ctx.beginPath();
        ctx.moveTo(10 * detailScale, -26 * detailScale);
        ctx.lineTo(15 * detailScale, -16 * detailScale);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else {
    drawClassEightDirBody(ctx, u, sway, facingRad, {
      fxIntensity: isPlayer || isSelected ? 1 : 0.25,
      tickCount,
    });
  }

  ctx.restore();
}

/** Fit label into bar width using `...` ellipsis when overflowing. */
function fitNameplateLabel(
  ctx: CanvasRenderingContext2D,
  raw: string,
  maxWidth: number,
  fontPx: number
): string {
  ctx.font = `bold ${fontPx}px sans-serif`;
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let s = raw;
  while (s.length > 1 && ctx.measureText(s + '...').width > maxWidth) {
    s = s.slice(0, -1);
  }
  return s.length < raw.length ? s + '...' : s;
}

function drawNameInsideBar(
  ctx: CanvasRenderingContext2D,
  label: string,
  barW: number,
  barH: number,
  y: number,
  color = '#FFFFFF',
  _allowOverflowIfTruncated = false,
  nameScale = 1
) {
  const fontPx = Math.max(3.6, Math.min(barH - 1.0, barH * 0.78 * nameScale));
  const availW = Math.max(1, barW - 3);
  ctx.font = `bold ${fontPx}px sans-serif`;
  const text = ctx.measureText(label).width <= availW ? label : fitNameplateLabel(ctx, label, availW, fontPx);
  ctx.fillStyle = color;
  ctx.font = `bold ${fontPx}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(1.2, fontPx * 0.24);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
  ctx.strokeText(text, 0, y + barH / 2);
  ctx.fillText(text, 0, y + barH / 2);
  ctx.textBaseline = 'alphabetic';
}

function resolveUnitPlateLayout(
  u: Unit,
  charScale: number,
  pixelScale = 1,
  hasName = false,
  compact = false
): { barW: number; barH: number; y: number } {
  const bodyMult = u.isPet ? 0.78 : u.isPlayer ? 1.05 : 0.96;
  const footShiftY = resolveClassFootCenterOffsetY({ isPet: u.isPet, isPlayer: u.isPlayer, pixelScale });
  const spriteTopY = ((u.isPet ? -28 : -34) * bodyMult * pixelScale - footShiftY) * charScale;
  const minW = compact ? 10 : 22;
  const minWName = compact ? 14 : 28;
  const minH = compact ? 1.8 : 2.8;
  const minHName = compact ? 3.0 : 5.6;
  const barW = u.isPet
    ? hasName
      ? Math.max(compact ? 12 : 22, 62 * charScale)
      : Math.max(compact ? 9 : 16, 44 * charScale)
    : hasName
      ? Math.max(minWName, 86 * charScale)
      : Math.max(minW, 68 * charScale);
  const barH = u.isPet
    ? hasName
      ? Math.max(compact ? 2.6 : 4.6, 9.5 * charScale)
      : Math.max(compact ? 1.6 : 2.4, 4.5 * charScale)
    : hasName
      ? Math.max(minHName, 12.2 * charScale)
      : Math.max(minH, 6.2 * charScale);
  const gap = Math.max(compact ? 1.2 : 2.2, 5.0 * charScale);
  const y = spriteTopY - gap - barH;
  return { barW, barH, y };
}

/** Name-only overhead anchored identically to drawUnitHpBar. */
function drawUnitOverheadName(
  ctx: CanvasRenderingContext2D,
  u: Unit,
  pos: { x: number; y: number },
  opts?: { charScale?: number; pixelScale?: number; color?: string; compact?: boolean }
) {
  if (!((u.isAlive ?? u.alive) && u.hp > 0)) return;
  const charScale = opts?.charScale ?? getSceneCharacterScale('battle');
  const pixelScale = opts?.pixelScale ?? 1;
  const { barH, y } = resolveUnitPlateLayout(u, charScale, pixelScale, true, opts?.compact);
  const fontPx = Math.max(opts?.compact ? 2.6 : 3.8, barH * 0.78);
  const label = u.isPlayer ? `★ ${u.name}` : u.name;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.fillStyle = opts?.color ?? (u.isPet ? '#BAE6FD' : '#FFFFFF');
  ctx.font = `bold ${fontPx}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(opts?.compact ? 0.8 : 1.2, fontPx * 0.24);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
  ctx.strokeText(label, 0, y + barH / 2);
  ctx.fillText(label, 0, y + barH / 2);
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

/** Friendly / pet HP bar — above head; optional name drawn inside the bar. */
function drawUnitHpBar(
  ctx: CanvasRenderingContext2D,
  u: Unit,
  pos: { x: number; y: number },
  opts?: { charScale?: number; pixelScale?: number; name?: string | null; compact?: boolean }
) {
  if (!((u.isAlive ?? u.alive) && u.hp > 0)) return;
  const charScale = opts?.charScale ?? getSceneCharacterScale('battle');
  const pixelScale = opts?.pixelScale ?? 1;
  const classColor = CLASS_COLORS[u.classId as any] || '#888';
  const hpPct = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
  const hasName = !!(opts?.name && opts.name.trim());
  const { barW, barH, y } = resolveUnitPlateLayout(u, charScale, pixelScale, hasName, opts?.compact);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(-barW / 2 - 0.8, y - 0.8, barW + 1.6, barH + 1.6);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(-barW / 2, y, barW, barH);
  ctx.fillStyle = classColor;
  ctx.fillRect(-barW / 2, y, barW * hpPct, barH);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.lineWidth = 0.75;
  ctx.strokeRect(-barW / 2, y, barW, barH);
  if (hasName) {
    const label = u.isPlayer ? `★ ${opts!.name}` : opts!.name!;
    drawNameInsideBar(ctx, label, barW, barH, y, '#FFFFFF', !!u.isPlayer, 0.96);
  }
  ctx.restore();
}

/** Boss HP bar — bright red plate above model; optional name inside. */
function drawBossHpBar(
  ctx: CanvasRenderingContext2D,
  boss: Unit,
  pos: { x: number; y: number },
  opts?: { name?: string | null; modelScale?: number }
) {
  if (!((boss.isAlive ?? boss.alive) && boss.hp > 0)) return;
  const modelScale = opts?.modelScale ?? getSceneBossScale('battle');
  const hpScale = 0.65 * Math.max(0.85, Math.min(1.35, modelScale / 0.627));
  const bossSpriteTopY = (-52 - resolveBossFootCenterOffsetY(1.05)) * modelScale;
  const hpPct = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));
  const hasName = !!(opts?.name && opts.name.trim());
  const barW = hasName ? 110 : 88;
  const barH = hasName ? 13 : 7;
  const y = (bossSpriteTopY - 14) / hpScale - barH;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(hpScale, hpScale);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.fillRect(-barW / 2 - 1.5, y - 1.5, barW + 3, barH + 3);
  ctx.fillStyle = '#2a0000';
  ctx.fillRect(-barW / 2, y, barW, barH);
  ctx.fillStyle = '#FF1A1A';
  ctx.fillRect(-barW / 2, y, barW * hpPct, barH);
  ctx.fillStyle = 'rgba(255, 120, 120, 0.45)';
  ctx.fillRect(-barW / 2, y, barW * hpPct, Math.max(2, barH * 0.35));
  ctx.strokeStyle = '#7F0000';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-barW / 2, y, barW, barH);
  if (hasName) {
    drawNameInsideBar(ctx, `💀 ${opts!.name}`, barW, barH, y, '#FFE08A');
  }
  ctx.restore();
}

/** Draw summoned combat add / tentacle / barrier model on canvas. */
function drawEnemyAddModel(
  ctx: CanvasRenderingContext2D,
  add: Unit,
  pos: { x: number; y: number },
  isSelected: boolean,
  tickCount: number,
  opts?: { showName?: boolean; scale?: number }
) {
  const bodyScale = resolveMonsterBodyScale(add.summonSpellId || add.id || '', add.name);
  const monsterScale = (opts?.scale ?? getSceneMonsterScale('battle')) * bodyScale;
  const addSpriteScale = 0.92 * monsterScale;
  const addSpriteOffsetY = -28 * addSpriteScale;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  if (monsterScale !== 1) ctx.scale(monsterScale, monsterScale);

  // Ground shadow & selection ring centered strictly at add foot middle (pos)
  drawUnitGroundAnchor(ctx, {
    shadowRx: 15,
    shadowRy: 6.5,
    shadowAlpha: 0.45,
    ringRx: 18,
    ringRy: 8.5,
    isSelected,
    isEnemy: true,
    tickCount,
  });

  const sid = add.summonSpellId || '';
  const uid = add.id || '';
  const uname = add.name || '';
  const sway = Math.sin(tickCount * 0.14 + pos.x * 0.05) * 2.5;
  const sfkAddId: SfkAddId | null =
    sid.includes('summon_worgen') || uid.includes('summon_worgen') || uname.includes('狼人之灵')
      ? 'summon_worgen'
      : sid.includes('wailing_guardsman') || uid.includes('wailing_guardsman') || uname.includes('哀嚎卫兵')
        ? 'wailing_guardsman'
        : sid.includes('tormented_officer') || uid.includes('tormented_officer') || uname.includes('痛苦军官')
          ? 'tormented_officer'
          : sid.includes('bloodthirsty_ghoul') || uid.includes('bloodthirsty_ghoul') || uname.includes('嗜血食尸鬼')
            ? 'bloodthirsty_ghoul'
            : null;

  if (sfkAddId) {
    ctx.restore();
    const targetRef = add.position || { x: pos.x + 1, y: pos.y };
    const addRad =
      typeof (add as { facingRad?: number }).facingRad === 'number'
        ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
            mode: 'TOPDOWN',
            yawRad: 0,
            pivotX: pos.x,
            pivotY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            zoom: 1,
          })
        : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
    renderSfkAddPixel(ctx, pos.x, pos.y + addSpriteOffsetY, {
      addId: sfkAddId,
      rad: addRad,
      timeMs: spriteAnimTimeMsRef.current,
      scale: addSpriteScale,
    });
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  }

  const dmAddId: DmAddId | null =
    sid.includes('oaf') || uid.includes('oaf') || uname.includes('笨拙木虱')
      ? 'oaf'
      : sid.includes('molten_slag') || uid.includes('molten_slag') || uname.includes('熔渣')
        ? 'molten_slag'
        : sid.includes('vapor') || uid.includes('vapor') || uname.includes('蒸汽')
          ? 'vapor'
          : sid.includes('nightmare_worgen') || uid.includes('nightmare_worgen') || uname.includes('狂怒狼人')
            ? 'nightmare_worgen'
            : null;

  if (dmAddId) {
    ctx.restore();
    const targetRef = add.position || { x: pos.x + 1, y: pos.y };
    const addRad =
      typeof (add as { facingRad?: number }).facingRad === 'number'
        ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
            mode: 'TOPDOWN',
            yawRad: 0,
            pivotX: pos.x,
            pivotY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            zoom: 1,
          })
        : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
    renderDmAddPixel(ctx, pos.x, pos.y + addSpriteOffsetY, {
      addId: dmAddId,
      rad: addRad,
      timeMs: spriteAnimTimeMsRef.current,
      scale: addSpriteScale,
    });
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  }

  if (
    sid.includes('rifleman') ||
    uid.includes('rifleman') ||
    uname.includes('火枪手')
  ) {
    ctx.restore();
    const targetRef = add.position || { x: pos.x + 1, y: pos.y };
    const addRad =
      typeof (add as { facingRad?: number }).facingRad === 'number'
        ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
            mode: 'TOPDOWN',
            yawRad: 0,
            pivotX: pos.x,
            pivotY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            zoom: 1,
          })
        : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
    renderSmAddPixel(ctx, pos.x, pos.y + addSpriteOffsetY, {
      addId: 'SCARLET_FOOTMAN',
      rad: addRad,
      timeMs: spriteAnimTimeMsRef.current,
      scale: addSpriteScale,
    });
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  }

  const shAddId: ShAddId | null =
    sid.includes('undead_add') || uid.includes('undead_add') || uname.includes('屠宰场亡灵') || uname.includes('亡灵')
      ? 'undead_add'
      : sid.includes('skeleton') || uid.includes('skeleton') || uname.includes('骷髅')
        ? 'skeleton'
        : null;

  if (shAddId) {
    ctx.restore();
    const targetRef = add.position || { x: pos.x + 1, y: pos.y };
    const addRad =
      typeof (add as { facingRad?: number }).facingRad === 'number'
        ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
            mode: 'TOPDOWN',
            yawRad: 0,
            pivotX: pos.x,
            pivotY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            zoom: 1,
          })
        : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
    renderShAddPixel(ctx, pos.x, pos.y + addSpriteOffsetY, {
      addId: shAddId,
      rad: addRad,
      timeMs: spriteAnimTimeMsRef.current,
      scale: addSpriteScale,
    });
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  }

  const zgAddId: ZgAddId | null =
    sid.includes('ohgan') || uid.includes('ohgan') || uname.includes('奥根')
      ? 'ohgan'
      : sid.includes('bloodvenom') || uid.includes('bloodvenom') || uname.includes('血毒触须')
        ? 'bloodvenom'
        : sid.includes('panther') || uid.includes('panther') || uname.includes('神殿豹')
          ? 'panther'
          : sid.includes('zanzili') || uid.includes('zanzili') || uname.includes('僵尸')
            ? 'zanzili_zombie'
            : sid.includes('spirit') || uid.includes('spirit') || uname.includes('之魂') || uname.includes('灵魂')
              ? 'spirit'
              : sid.includes('berserker') || uid.includes('berserker') || uname.includes('狂战士')
                ? 'TROLL_BERSERKER'
                : null;

  if (zgAddId) {
    ctx.restore();
    const targetRef = add.position || { x: pos.x + 1, y: pos.y };
    const addRad =
      typeof (add as { facingRad?: number }).facingRad === 'number'
        ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
            mode: 'TOPDOWN',
            yawRad: 0,
            pivotX: pos.x,
            pivotY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            zoom: 1,
          })
        : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
    renderZgAddPixel(ctx, pos.x, pos.y + addSpriteOffsetY, {
      addId: zgAddId,
      rad: addRad,
      timeMs: spriteAnimTimeMsRef.current,
      scale: addSpriteScale,
    });
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  }

  if (sid.includes('whitemane') || uid.includes('whitemane') || uname.includes('怀特迈恩')) {
    ctx.restore();
    const targetRef = add.position || { x: pos.x + 1, y: pos.y };
    const addRad =
      typeof (add as { facingRad?: number }).facingRad === 'number'
        ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
            mode: 'TOPDOWN',
            yawRad: 0,
            pivotX: pos.x,
            pivotY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            zoom: 1,
          })
        : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
    renderSmBossPixel(ctx, pos.x, pos.y - 12, {
      bossId: 'whitemane',
      rad: addRad,
      action: 'idle',
      timeMs: spriteAnimTimeMsRef.current,
      scale: 0.72 * monsterScale,
    });
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  }

  const smAddId: SmAddId | null =
    sid.includes('hunting_hound') || uid.includes('hunting_hound') || uname.includes('猎犬')
      ? 'hunting_hound'
      : sid.includes('scarlet_trainee') || uid.includes('scarlet_trainee') || uname.includes('见习') || uname.includes('学徒')
        ? 'scarlet_trainee'
        : sid.includes('SCARLET_FOOTMAN') || uname.includes('步兵')
          ? 'SCARLET_FOOTMAN'
          : sid.includes('SCARLET_ACOLYTE') || uname.includes('侍僧')
            ? 'SCARLET_ACOLYTE'
            : sid.includes('SCARLET_CENTURION') || uname.includes('百夫长')
              ? 'SCARLET_CENTURION'
              : sid.includes('SCARLET_TRACKER') || uname.includes('追踪者')
                ? 'SCARLET_TRACKER'
                : null;

  if (smAddId) {
    ctx.restore();
    const targetRef = add.position || { x: pos.x + 1, y: pos.y };
    const addRad =
      typeof (add as { facingRad?: number }).facingRad === 'number'
        ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
            mode: 'TOPDOWN',
            yawRad: 0,
            pivotX: pos.x,
            pivotY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            zoom: 1,
          })
        : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
    renderSmAddPixel(ctx, pos.x, pos.y + addSpriteOffsetY, {
      addId: smAddId,
      rad: addRad,
      timeMs: spriteAnimTimeMsRef.current,
      scale: addSpriteScale,
    });
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  }
  const bloodColorMatch: YorsahjBloodColor | null =
    sid.startsWith('yorsahj_blood_')
      ? (sid.slice('yorsahj_blood_'.length) as YorsahjBloodColor)
      : uid.startsWith('blood_')
        ? (uid.split('_')[1] as YorsahjBloodColor)
        : uname.includes('血红')
          ? 'red'
          : uname.includes('酸绿')
            ? 'green'
            : uname.includes('暗黄')
              ? 'yellow'
              : uname.includes('钴蓝')
                ? 'blue'
                : uname.includes('暗紫')
                  ? 'purple'
                  : uname.includes('深黑')
                    ? 'black'
                    : null;

  if (bloodColorMatch) {
    ctx.restore();
    const targetRef = add.position || { x: pos.x + 1, y: pos.y };
    const addRad =
      typeof (add as { facingRad?: number }).facingRad === 'number'
        ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
            mode: 'TOPDOWN',
            yawRad: 0,
            pivotX: pos.x,
            pivotY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            zoom: 1,
          })
        : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
    renderDsAddPixel(ctx, pos.x, pos.y + addSpriteOffsetY, {
      addId: 'yorsahj_blood',
      rad: addRad,
      timeMs: spriteAnimTimeMsRef.current,
      scale: addSpriteScale,
      bloodColor: bloodColorMatch,
    });
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  }

  const dsExtraAddId: DsAddId | null =
    sid.includes('ice_tomb') || uid.includes('ice_tomb') || uname.includes('冰霜之墓')
      ? 'ice_tomb'
      : sid.includes('conduit_crystal') || uid.includes('conduit_crystal') || uname.includes('传导水晶')
        ? 'conduit_crystal'
        : sid.includes('skyfire_drake') || uid.includes('drake') || uname.includes('暮光龙')
          ? 'LAVA_DRAKE'
          : sid.includes('skyfire_assault') || uid.includes('assault') || uname.includes('龙喉强袭')
            ? 'TWILIGHT_DRAKONID'
            : sid.includes('corruption_tentacle') ||
                uid.includes('corruption_tentacle') ||
                sid.includes('spine_corruption') ||
                sid.includes('void_tentacle') ||
                uid.includes('void_tentacle') ||
                uname.includes('腐蚀') ||
                uname.includes('虚空触须')
              ? 'corruption_tentacle'
              : sid.includes('hideous_amalgamation') ||
                  uid.includes('hideous_amalgamation') ||
                  uid.includes('amalgamation') ||
                  uname.includes('融合怪')
                ? 'hideous_amalgamation'
                : sid.includes('elementium_tentacle') ||
                    uid.includes('elementium_tentacle') ||
                    sid.includes('madness_limb') ||
                    uname.includes('四肢触角') ||
                    uname.includes('肢体')
                  ? 'elementium_tentacle'
                  : sid.includes('elementium_arrow') ||
                      uid.includes('elementium_arrow') ||
                      sid.includes('elementium_bolt') ||
                      uid.includes('elementium_bolt') ||
                      uname.includes('源质箭')
                    ? 'elementium_arrow'
                    : null;

  if (dsExtraAddId) {
    ctx.restore();
    const targetRef = add.position || { x: pos.x + 1, y: pos.y };
    const addRad =
      typeof (add as { facingRad?: number }).facingRad === 'number'
        ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
            mode: 'TOPDOWN',
            yawRad: 0,
            pivotX: pos.x,
            pivotY: pos.y,
            screenX: pos.x,
            screenY: pos.y,
            zoom: 1,
          })
        : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
    const isTranslucentIceBarrier = dsExtraAddId === 'ice_tomb';
    if (isTranslucentIceBarrier) {
      ctx.save();
      ctx.globalAlpha *= 0.5;
    }
    renderDsAddPixel(ctx, pos.x, pos.y + addSpriteOffsetY, {
      addId: dsExtraAddId,
      rad: addRad,
      timeMs: spriteAnimTimeMsRef.current,
      scale: addSpriteScale,
    });
    if (isTranslucentIceBarrier) {
      ctx.restore();
    }
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  } else if (
    sid.includes('bloodvenom') ||
    uname.includes('血毒触须') ||
    sid.includes('tentacle') ||
    sid.includes('limb') ||
    sid.includes('corruption')
  ) {
    if (sid.includes('bloodvenom') || uname.includes('血毒触须')) {
      ctx.restore();
      const targetRef = add.position || { x: pos.x + 1, y: pos.y };
      const addRad =
        typeof (add as { facingRad?: number }).facingRad === 'number'
          ? viewRelativeFacingRad((add as { facingRad?: number }).facingRad!, {
              mode: 'TOPDOWN',
              yawRad: 0,
              pivotX: pos.x,
              pivotY: pos.y,
              screenX: pos.x,
              screenY: pos.y,
              zoom: 1,
            })
          : Math.atan2(targetRef.y - pos.y, targetRef.x - pos.x);
      renderZgAddPixel(ctx, pos.x, pos.y + addSpriteOffsetY, {
        addId: 'bloodvenom',
        rad: addRad,
        timeMs: spriteAnimTimeMsRef.current,
        scale: addSpriteScale,
      });
      if (opts?.showName) {
        ctx.save();
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillText(add.name, pos.x + 1, pos.y - 41);
        ctx.fillStyle = '#FCA5A5';
        ctx.fillText(add.name, pos.x, pos.y - 42);
        ctx.restore();
      }
      return;
    }
    // 其他触须类：紫红扭曲触须 + 毒光核心
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.quadraticCurveTo(-5 + sway, -14, sway * 1.4, -24);
    ctx.quadraticCurveTo(6 + sway, -14, 7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#FCA5A5';
    ctx.beginPath();
    ctx.arc(sway * 0.8, -14, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    sid.includes('brittle_barrier') ||
    uid.includes('barrier') ||
    uname.includes('脆弱屏障')
  ) {
    ctx.restore();
    renderZgPropPixel(ctx, pos.x, pos.y - 8, 'zg_brittle_barrier', spriteAnimTimeMsRef.current, 0.92 * monsterScale);
    if (opts?.showName) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(add.name, pos.x + 1, pos.y - 41);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText(add.name, pos.x, pos.y - 42);
      ctx.restore();
    }
    return;
  } else if (sid.includes('barrier') || sid.includes('crystal') || sid.includes('ice_tomb')) {
    // 水晶/屏障类
    ctx.fillStyle = sid.includes('ice') ? '#38BDF8' : '#A855F7';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(10, -10);
    ctx.lineTo(6, 2);
    ctx.lineTo(-6, 2);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#F3E8FF';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else {
    // 常规召唤小怪（食尸鬼/僵尸/骷髅/豹/狂战士等）
    ctx.fillStyle = '#450A0A';
    ctx.beginPath();
    ctx.arc(0, -10, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Glowing red eyes
    ctx.fillStyle = '#FCA5A5';
    ctx.fillRect(-4, -13, 2.5, 2.5);
    ctx.fillRect(1.5, -13, 2.5, 2.5);
  }

  if (opts?.showName) {
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillText(add.name, 1, -29);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillText(add.name, 0, -30);
  }
  ctx.restore();
}

function resolveAddPlateLayout(
  add: Unit,
  battleMonsterScale: number,
  hasName = false
): { barW: number; barH: number; y: number } {
  const bodyScale = resolveMonsterBodyScale(add.summonSpellId || add.id || '', add.name);
  const effectiveScale = battleMonsterScale * bodyScale;
  const spriteTopY = -12 - 32.2 * effectiveScale;
  const sizeMult = Math.max(0.78, Math.min(1.16, 0.78 + (bodyScale - 0.78) * 0.6));
  const barW = (hasName ? 44 : 32) * sizeMult;
  const barH = (hasName ? 6.6 : 3.6) * sizeMult;
  const y = spriteTopY - 3 - barH;
  return { barW, barH, y };
}

/** Name-only overhead anchored identically to drawEnemyAddHpBar. */
function drawEnemyAddOverheadName(
  ctx: CanvasRenderingContext2D,
  add: Unit,
  pos: { x: number; y: number },
  opts?: { battleMonsterScale?: number }
) {
  if (!((add.isAlive ?? add.alive) && add.hp > 0)) return;
  const battleMonsterScale = opts?.battleMonsterScale ?? getSceneMonsterScale('battle');
  const { barH, y } = resolveAddPlateLayout(add, battleMonsterScale, true);
  const fontPx = Math.max(4.5, barH * 0.8);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.font = `bold ${fontPx}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(1.4, fontPx * 0.24);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.strokeText(add.name, 0, y + barH / 2);
  ctx.fillStyle = '#FCA5A5';
  ctx.fillText(add.name, 0, y + barH / 2);
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

/** Compact red HP plate for hit maze trash mobs — matches Boss Room drawEnemyAddHpBar proportions. */
function drawMazeTrashHpBar(
  ctx: CanvasRenderingContext2D,
  mob: TrashMob,
  pos: { x: number; y: number },
  mazeMonsterScale: number
) {
  if (mob.isDead || mob.isTombstone || mob.hp <= 0 || mob.hp >= mob.maxHp) return;
  const bodyScale = resolveMonsterBodyScale(String(mob.mobModel || ''), mob.name);
  const effectiveScale = mazeMonsterScale * bodyScale;
  const plateScale = mazeMonsterScale / 0.6;
  const sizeMult = Math.max(0.78, Math.min(1.16, 0.78 + (bodyScale - 0.78) * 0.6));
  const barW = 32 * sizeMult * plateScale;
  const barH = 3.6 * sizeMult * plateScale;
  const spriteTopY = -8 - 32.2 * effectiveScale;
  const y = spriteTopY - 3 * plateScale - barH;
  const hpPct = Math.max(0, Math.min(1, mob.visualHp / Math.max(1, mob.maxHp)));
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
  ctx.fillRect(-barW / 2 - 0.5, y - 0.5, barW + 1, barH + 1);
  ctx.fillStyle = '#2a0000';
  ctx.fillRect(-barW / 2, y, barW, barH);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-barW / 2, y, barW * hpPct, barH);
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = Math.max(0.4, 0.8 * plateScale);
  ctx.strokeRect(-barW / 2, y, barW, barH);
  ctx.restore();
}

/** Compact red HP plate for summoned adds; optional name inside. */
function drawEnemyAddHpBar(
  ctx: CanvasRenderingContext2D,
  add: Unit,
  pos: { x: number; y: number },
  opts?: { name?: string | null; battleMonsterScale?: number }
) {
  if (!((add.isAlive ?? add.alive) && add.hp > 0)) return;
  const battleMonsterScale = opts?.battleMonsterScale ?? getSceneMonsterScale('battle');
  const hpPct = Math.max(0, Math.min(1, add.hp / Math.max(1, add.maxHp)));
  const hasName = !!(opts?.name && opts.name.trim());
  const { barW, barH, y } = resolveAddPlateLayout(add, battleMonsterScale, hasName);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
  ctx.fillRect(-barW / 2 - 0.8, y - 0.8, barW + 1.6, barH + 1.6);
  ctx.fillStyle = '#2a0000';
  ctx.fillRect(-barW / 2, y, barW, barH);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-barW / 2, y, barW * hpPct, barH);
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(-barW / 2, y, barW, barH);
  if (hasName) {
    drawNameInsideBar(ctx, opts!.name!, barW, barH, y, '#FECACA');
  }
  ctx.restore();
}

// ── Procedural Dungeon Labyrinth Corridors ──────────────────────────────────
// 1. Shadowfang Keep (5-man Castle Corridors, 10 waypoints)
const SHADOWFANG_WAYPOINTS = [
  { x: 60, y: 80 },    // 1. Entrance top-left
  { x: 240, y: 80 },   // 2. Head east
  { x: 240, y: 220 },  // 3. Turn south
  { x: 120, y: 220 },  // 4. Loop west
  { x: 120, y: 310 },  // 5. Turn south to lower corridor
  { x: 430, y: 310 },  // 6. Long east corridor across bottom
  { x: 430, y: 95 },   // 7. Turn north into central corridor
  { x: 600, y: 95 },   // 8. Turn east
  { x: 600, y: 230 },  // 9. Turn south
  { x: 720, y: 230 },  // 10. Turn east to exit portal!
];

// 2. Dragon Soul (20-man Obsidian Platforms & Twilight Bridges, 10 waypoints)
const DRAGON_SOUL_WAYPOINTS = [
  { x: 60, y: 310 },   // 1. Entrance bottom-left (Wyrmrest base)
  { x: 220, y: 310 },  // 2. East obsidian causeway
  { x: 220, y: 160 },  // 3. North volcanic bridge
  { x: 350, y: 160 },  // 4. East along dragon ridge
  { x: 350, y: 290 },  // 5. South into twilight caldera
  { x: 500, y: 290 },  // 6. East across magma chasm
  { x: 500, y: 85 },   // 7. North up to Wyrmrest terrace
  { x: 620, y: 85 },   // 8. East along high dragon platform
  { x: 620, y: 200 },  // 9. South down to rift platform
  { x: 720, y: 200 },  // 10. Exit: Twilight Gateway
];

/** Melee DPS that stand on the boss flanks in combat formation. */
function isMeleeDpsUnit(u: Unit): boolean {
  return (
    u.classId === 'ROGUE' ||
    u.classId === 'WARRIOR' ||
    ((u.classId === 'DK' || u.classId === 'PALADIN') && u.role === 'DPS')
  );
}

/**
 * Predicted combat standing position — shared by PULL_APPROACH march and
 * BOSS_COMBAT AI so the tank (and party) never teleport on pull.
 * Boss is expected at ~ (500, 180); tank holds left so boss faces away from raid.
 */
function getCombatFormationPos(
  u: Unit,
  idx: number,
  bossPos: { x: number; y: number },
  hpPct = 1
): { x: number; y: number } {
  if (u.role === 'TANK') {
    const tankOffset = idx % 2 === 0 ? -12 : 16;
    return hpPct >= 0.6
      ? { x: 445, y: 180 + tankOffset }
      : { x: 400, y: 180 + tankOffset };
  }
  if (isMeleeDpsUnit(u)) {
    const meleeAngle = Math.PI - 0.45 + (idx % 4) * 0.32;
    const meleeDist = 48 + ((idx * 6) % 12);
    return {
      x: bossPos.x + Math.cos(meleeAngle) * meleeDist,
      y: bossPos.y + Math.sin(meleeAngle) * meleeDist,
    };
  }
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  const nameCode = u.name ? u.name.charCodeAt(0) : 65;
  const hashX = ((idx * 31 + nameCode) % 17) - 8;
  const hashY = ((idx * 43 + nameCode) % 21) - 10;
  return {
    x: 210 + col * 50 + hashX,
    y: 105 + (row % 5) * 36 + hashY,
  };
}

function makeTrashMob(
  partial: Omit<TrashMob, 'baseX' | 'baseY' | 'visualHp' | 'isDead' | 'isTombstone' | 'dissipateAlpha' | 'hp' | 'isEncounter'> & {
    maxHp: number;
    isEncounter?: boolean;
  }
): TrashMob {
  return {
    ...partial,
    isEncounter: partial.isEncounter !== false,
    baseX: partial.x,
    baseY: partial.y,
    hp: partial.maxHp,
    visualHp: partial.maxHp,
    isDead: false,
    isTombstone: false,
    dissipateAlpha: 1.0,
  };
}

function createDungeonTrashMobs(
  tier: '5man' | '20man',
  getPoint: (dist: number) => { x: number; y: number },
  totalLen: number
): TrashMob[] {
  const p1Dist = totalLen * 0.32;
  const p2Dist = totalLen * 0.72;
  const pt1 = getPoint(p1Dist);
  const pt2 = getPoint(p2Dist);

  if (tier === '20man') {
    return [
      makeTrashMob({
        id: 'ds_mob_1',
        name: '暮光狂热龙人',
        mobModel: 'TWILIGHT_DRAKONID',
        packIndex: 1,
        distAlongMaze: p1Dist,
        x: pt1.x - 14,
        y: pt1.y - 16,
        maxHp: 52000,
      }),
      makeTrashMob({
        id: 'ds_mob_2',
        name: '炽热熔岩幼龙',
        mobModel: 'LAVA_DRAKE',
        packIndex: 1,
        distAlongMaze: p1Dist + 18,
        x: pt1.x + 18,
        y: pt1.y + 12,
        maxHp: 46000,
      }),
      makeTrashMob({
        id: 'ds_mob_3',
        name: '暮光腐化织法者',
        mobModel: 'TWILIGHT_DRAKONID',
        packIndex: 2,
        distAlongMaze: p2Dist,
        x: pt2.x - 12,
        y: pt2.y - 14,
        maxHp: 54000,
      }),
      makeTrashMob({
        id: 'ds_mob_4',
        name: '巨龙之魂毁灭者',
        mobModel: 'LAVA_DRAKE',
        packIndex: 2,
        distAlongMaze: p2Dist + 18,
        x: pt2.x + 20,
        y: pt2.y + 10,
        maxHp: 62000,
      }),
    ];
  }

  // 5-man: Shadowfang Keep — lighter pools so discrete hits chip them down visibly
  return [
    makeTrashMob({
      id: 'sfk_mob_1',
      name: '影牙巡逻狼人',
      mobModel: 'WORGEN_PATROL',
      packIndex: 1,
      distAlongMaze: p1Dist,
      x: pt1.x - 12,
      y: pt1.y - 12,
      maxHp: 22000,
    }),
    makeTrashMob({
      id: 'sfk_mob_2',
      name: '狂暴黑狼守卫',
      mobModel: 'DARK_WOLF',
      packIndex: 1,
      distAlongMaze: p1Dist + 16,
      x: pt1.x + 18,
      y: pt1.y + 12,
      maxHp: 18000,
    }),
    makeTrashMob({
      id: 'sfk_mob_3',
      name: '影牙暗影导魔师',
      packIndex: 2,
      mobModel: 'WORGEN_PATROL',
      distAlongMaze: p2Dist,
      x: pt2.x - 12,
      y: pt2.y - 10,
      maxHp: 20000,
    }),
    makeTrashMob({
      id: 'sfk_mob_4',
      name: '影牙重装盾卫',
      mobModel: 'DARK_WOLF',
      packIndex: 2,
      distAlongMaze: p2Dist + 16,
      x: pt2.x + 18,
      y: pt2.y + 12,
      maxHp: 26000,
    }),
  ];
}

function killTrashMobAsTombstone(mob: TrashMob) {
  mob.hp = 0;
  mob.isDead = true;
  mob.isTombstone = true;
  mob.dissipateAlpha = 1.0;
  mob.x = mob.baseX;
  mob.y = mob.baseY;
}

/** Shared pixel tombstone icon (maze trash + combat deaths). Base 0.3, +30%→0.39, +20%→0.468. */
const TOMBSTONE_DRAW_SCALE = 0.468;

function drawTombstoneIcon(
  ctx: CanvasRenderingContext2D,
  name: string,
  scale: number = TOMBSTONE_DRAW_SCALE,
  kind: 'ally' | 'mob' = 'ally'
) {
  ctx.save();
  ctx.scale(scale, scale);

  const propId: CommonPropId = kind === 'mob' ? 'tombstone_mob' : 'tombstone_ally';
  renderCommonPropPixel(ctx, 0, 14, propId, spriteAnimTimeMsRef.current, 1.32, 'bottom-center');

  if (name) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name.length > 6 ? `${name.slice(0, 5)}…` : name, 0, 24);
  }
  ctx.restore();
}

function drawTrashTombstone(ctx: CanvasRenderingContext2D, mob: TrashMob, showName = true) {
  drawTombstoneIcon(ctx, showName ? mob.name : '', TOMBSTONE_DRAW_SCALE, 'mob');
}

function drawTrashMob(
  ctx: CanvasRenderingContext2D,
  mob: TrashMob,
  tickCount: number,
  is20Man: boolean,
  opts?: { scale?: number; showName?: boolean; isSelected?: boolean; characterScale?: number; facingRad?: number }
) {
  const scale = opts?.characterScale ?? opts?.scale ?? getSceneMonsterScale('maze');
  const showName = opts?.showName ?? true;
  if (mob.isDead && !mob.isTombstone && mob.dissipateAlpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, mob.isTombstone ? 1 : mob.dissipateAlpha));
  ctx.translate(mob.x, mob.y);
  if (scale !== 1) ctx.scale(scale, scale);

  if (mob.isTombstone || (mob.isDead && mob.hp <= 0)) {
    drawTrashTombstone(ctx, mob, showName);
    ctx.restore();
    return;
  }

  // 1. Ground Shadow & Selection Ring centered strictly at trash mob foot middle (mob.x, mob.y)
  const mobFootScale = scale * resolveMonsterBodyScale(String(mob.mobModel || ''), mob.name);
  drawUnitGroundAnchor(ctx, {
    shadowRx: 18,
    shadowRy: 7,
    shadowAlpha: 0.45,
    ringRx: 20,
    ringRy: 8,
    isSelected: opts?.isSelected,
    isEnemy: true,
    tickCount,
  });

  // 2. Pixel Model by mobModel
  if (
    mob.mobModel === 'WORGEN_PATROL' ||
    mob.mobModel === 'DARK_WOLF' ||
    (mob.mobModel as string) === 'SCARLET_FOOTMAN' ||
    (mob.mobModel as string) === 'SCARLET_ACOLYTE' ||
    (mob.mobModel as string) === 'SCARLET_CENTURION' ||
    (mob.mobModel as string) === 'SCARLET_TRACKER' ||
    (mob.mobModel as string) === 'hunting_hound' ||
    (mob.mobModel as string) === 'scarlet_trainee' ||
    (mob.mobModel as string) === 'DEFIAS_MINER' ||
    (mob.mobModel as string) === 'GOBLIN_TECH' ||
    (mob.mobModel as string) === 'TROLL_BERSERKER' ||
    (mob.mobModel as string) === 'VENOM_WARLOCK' ||
    (mob.mobModel as string) === 'ohgan' ||
    (mob.mobModel as string) === 'bloodvenom' ||
    (mob.mobModel as string) === 'panther' ||
    (mob.mobModel as string) === 'zanzili_zombie' ||
    (mob.mobModel as string) === 'spirit' ||
    (mob.mobModel as string) === 'SCOURGE_ABOM' ||
    (mob.mobModel as string) === 'GARGOYLE_SENTRY' ||
    (mob.mobModel as string) === 'ACOLYTE_ZIGGURAT' ||
    (mob.mobModel as string) === 'undead_add' ||
    (mob.mobModel as string) === 'skeleton' ||
    (mob.mobModel as string) === 'TWILIGHT_DRAKONID' ||
    (mob.mobModel as string) === 'LAVA_DRAKE'
  ) {
    ctx.restore();
    const mobFallbackRad = (() => {
      let h = 2166136261;
      const key = String(mob.id || mob.name || 'mob');
      for (let i = 0; i < key.length; i++) {
        h ^= key.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (((h >>> 0) % 3600) / 3600) * Math.PI * 2;
    })();
    const mobRad =
      typeof opts?.facingRad === 'number' && Number.isFinite(opts.facingRad)
        ? opts.facingRad
        : typeof (mob as { facingRad?: number }).facingRad === 'number' &&
            Number.isFinite((mob as { facingRad?: number }).facingRad)
          ? (mob as { facingRad?: number }).facingRad!
          : mobFallbackRad;
    const mobPixelScale = (opts?.characterScale ?? opts?.scale ?? getSceneMonsterScale('maze')) * resolveMonsterBodyScale(String(mob.mobModel || ''), mob.name);
    const mobSpriteOffsetY = -28 * mobPixelScale;
    if (mob.mobModel === 'WORGEN_PATROL' || mob.mobModel === 'DARK_WOLF') {
      renderSfkAddPixel(ctx, mob.x, mob.y + mobSpriteOffsetY, {
        addId: mob.mobModel,
        rad: mobRad,
        timeMs: spriteAnimTimeMsRef.current,
        scale: mobPixelScale,
      });
    } else if (
      (mob.mobModel as string) === 'SCARLET_FOOTMAN' ||
      (mob.mobModel as string) === 'SCARLET_ACOLYTE' ||
      (mob.mobModel as string) === 'SCARLET_CENTURION' ||
      (mob.mobModel as string) === 'SCARLET_TRACKER' ||
      (mob.mobModel as string) === 'hunting_hound' ||
      (mob.mobModel as string) === 'scarlet_trainee'
    ) {
      renderSmAddPixel(ctx, mob.x, mob.y + mobSpriteOffsetY, {
        addId: mob.mobModel as SmAddId,
        rad: mobRad,
        timeMs: spriteAnimTimeMsRef.current,
        scale: mobPixelScale,
      });
    } else if (
      (mob.mobModel as string) === 'DEFIAS_MINER' ||
      (mob.mobModel as string) === 'GOBLIN_TECH'
    ) {
      renderDmAddPixel(ctx, mob.x, mob.y + mobSpriteOffsetY, {
        addId: mob.mobModel as DmAddId,
        rad: mobRad,
        timeMs: spriteAnimTimeMsRef.current,
        scale: mobPixelScale,
      });
    } else if (
      (mob.mobModel as string) === 'TROLL_BERSERKER' ||
      (mob.mobModel as string) === 'VENOM_WARLOCK' ||
      (mob.mobModel as string) === 'ohgan' ||
      (mob.mobModel as string) === 'bloodvenom' ||
      (mob.mobModel as string) === 'panther' ||
      (mob.mobModel as string) === 'zanzili_zombie' ||
      (mob.mobModel as string) === 'spirit' ||
      (mob.id || '').startsWith('zulgurub_') ||
      /毒蜂|巨魔猎头者|神殿守卫|狂战士|剧毒术士|血毒|奥根|神殿豹|僵尸|古拉巴什/i.test(
        mob.name || ''
      )
    ) {
      const mStr = String(mob.mobModel || '').toLowerCase();
      const mName = mob.name || '';
      const resolvedZgAdd: ZgAddId =
        mStr.includes('ohgan') || mName.includes('奥根')
          ? 'ohgan'
          : mStr.includes('venom') ||
              mStr.includes('bloodvenom') ||
              mName.includes('剧毒') ||
              mName.includes('血毒') ||
              mName.includes('毒蜂')
            ? 'bloodvenom'
            : mStr.includes('panther') || mName.includes('豹')
              ? 'panther'
              : mStr.includes('zombie') || mName.includes('僵尸')
                ? 'zanzili_zombie'
                : mStr.includes('spirit') || mName.includes('之魂') || mName.includes('灵魂')
                  ? 'spirit'
                  : 'TROLL_BERSERKER';
      renderZgAddPixel(ctx, mob.x, mob.y + mobSpriteOffsetY, {
        addId: resolvedZgAdd,
        rad: mobRad,
        timeMs: spriteAnimTimeMsRef.current,
        scale: mobPixelScale,
      });
    } else if (
      (mob.mobModel as string) === 'SCOURGE_ABOM' ||
      (mob.mobModel as string) === 'GARGOYLE_SENTRY' ||
      (mob.mobModel as string) === 'ACOLYTE_ZIGGURAT' ||
      (mob.mobModel as string) === 'undead_add' ||
      (mob.mobModel as string) === 'skeleton'
    ) {
      renderShAddPixel(ctx, mob.x, mob.y + mobSpriteOffsetY, {
        addId: mob.mobModel as ShAddId,
        rad: mobRad,
        timeMs: spriteAnimTimeMsRef.current,
        scale: mobPixelScale,
      });
    } else {
      renderDsAddPixel(ctx, mob.x, mob.y + mobSpriteOffsetY, {
        addId: mob.mobModel as DsAddId,
        rad: mobRad,
        timeMs: spriteAnimTimeMsRef.current,
        scale: mobPixelScale,
      });
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, mob.isTombstone ? 1 : mob.dissipateAlpha));
    ctx.translate(mob.x, mob.y);
    if (scale !== 1) ctx.scale(scale, scale);
  } else {
  switch (mob.mobModel as string) {
    case 'WORGEN_PATROL': {
      ctx.fillStyle = '#261b1b';
      ctx.fillRect(-10, -14, 20, 24);
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(-8, -12, 16, 10);
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(0, -18, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#292524';
      ctx.fillRect(-5, -16, 10, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -10, 2, 3);
      ctx.fillRect(1, -10, 2, 3);
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(-7, -24);
      ctx.lineTo(-4, -30);
      ctx.lineTo(-1, -24);
      ctx.moveTo(1, -24);
      ctx.lineTo(4, -30);
      ctx.lineTo(7, -24);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-4, -20, 2.5, 2);
      ctx.fillRect(2, -20, 2.5, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-12, -4, 4, 14);
      ctx.fillRect(8, -4, 4, 14);
      break;
    }
    case 'DARK_WOLF': {
      ctx.fillStyle = '#1e1e24';
      ctx.fillRect(-14, -8, 28, 16);
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(-10, -12, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#27272a';
      ctx.fillRect(-18, -12, 8, 5);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-16, -7, 2, 3);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-12, -14, 2.5, 2);
      ctx.fillStyle = '#3f3f46';
      ctx.beginPath();
      ctx.moveTo(-12, -18);
      ctx.lineTo(-9, -24);
      ctx.lineTo(-6, -18);
      ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.fillRect(12, -6, 8, 4);
      break;
    }
    case 'TWILIGHT_DRAKONID': {
      ctx.fillStyle = '#4c0519';
      ctx.fillRect(-12, -16, 24, 28);
      ctx.fillStyle = '#881337';
      ctx.fillRect(-9, -13, 18, 14);
      ctx.fillStyle = '#1f1315';
      ctx.beginPath();
      ctx.arc(0, -20, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-7, -26);
      ctx.lineTo(-12, -34);
      ctx.lineTo(-4, -26);
      ctx.moveTo(7, -26);
      ctx.lineTo(12, -34);
      ctx.lineTo(4, -26);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(10, -32, 3, 44);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(7, -35, 9, 8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-5, -21, 3, 2.5);
      ctx.fillRect(2, -21, 3, 2.5);
      break;
    }
    case 'LAVA_DRAKE': {
      const wingFlap = Math.sin(tickCount * 0.2) * 5;
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(-18 - wingFlap, -22);
      ctx.lineTo(-4, -10);
      ctx.lineTo(-14, 0);
      ctx.moveTo(18 + wingFlap, -22);
      ctx.lineTo(4, -10);
      ctx.lineTo(14, 0);
      ctx.fill();
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(-8, -12, 16, 20);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-5, -10, 10, 12);
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(0, -18, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-3, -12, 6, 3);
      break;
    }
    case 'DEFIAS_MINER': {
      ctx.fillStyle = '#44403c';
      ctx.fillRect(-10, -12, 20, 24);
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(-8, -10, 16, 10);
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(0, -16, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-7, -18, 14, 3);
      ctx.fillStyle = '#78716c';
      ctx.fillRect(8, -6, 4, 16);
      break;
    }
    case 'GOBLIN_TECH': {
      ctx.fillStyle = '#365314';
      ctx.fillRect(-9, -10, 18, 20);
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(-7, -8, 14, 10);
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(0, -14, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-4, -15, 3, 2);
      ctx.fillRect(1, -15, 3, 2);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(10, -8, 4 + Math.sin(tickCount * 0.25), 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'SCARLET_FOOTMAN': {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-10, -14, 20, 26);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-8, -12, 16, 10);
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.arc(0, -18, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-3, -20, 6, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(9, -18, 3, 28);
      break;
    }
    case 'SCARLET_ACOLYTE': {
      ctx.fillStyle = '#881337';
      ctx.fillRect(-9, -12, 18, 24);
      ctx.fillStyle = '#fecaca';
      ctx.fillRect(-7, -10, 14, 12);
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(0, -16, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(8, -26, 3, 32);
      const orb = Math.sin(tickCount * 0.2) * 1.5;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(9.5, -28, 4 + orb, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'SCOURGE_ABOM': {
      ctx.fillStyle = '#3f6212';
      ctx.fillRect(-14, -14, 28, 28);
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(-11, -10, 22, 14);
      ctx.fillStyle = '#1a2e05';
      ctx.beginPath();
      ctx.arc(-4, -18, 7, 0, Math.PI * 2);
      ctx.arc(5, -16, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(-6, -18, 2, 2);
      ctx.fillRect(4, -16, 2, 2);
      break;
    }
    case 'GARGOYLE_SENTRY': {
      const wing = Math.sin(tickCount * 0.18) * 4;
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.moveTo(-16 - wing, -18);
      ctx.lineTo(-4, -6);
      ctx.lineTo(-12, 4);
      ctx.moveTo(16 + wing, -18);
      ctx.lineTo(4, -6);
      ctx.lineTo(12, 4);
      ctx.fill();
      ctx.fillStyle = '#44403c';
      ctx.fillRect(-8, -10, 16, 20);
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.arc(0, -14, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-3, -14, 6, 2);
      break;
    }
    case 'TROLL_BERSERKER': {
      ctx.fillStyle = '#166534';
      ctx.fillRect(-11, -14, 22, 26);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-9, -12, 18, 12);
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(0, -18, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(-3, -32);
      ctx.lineTo(0, -24);
      ctx.moveTo(2, -24);
      ctx.lineTo(5, -32);
      ctx.lineTo(8, -24);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(9, -20, 3, 30);
      break;
    }
    case 'VENOM_WARLOCK': {
      ctx.fillStyle = '#365314';
      ctx.fillRect(-9, -12, 18, 24);
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(-7, -10, 14, 14);
      ctx.fillStyle = '#1a2e05';
      ctx.beginPath();
      ctx.arc(0, -16, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(8, -28, 3, 34);
      const drip = Math.sin(tickCount * 0.22) * 2;
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.arc(9.5, -30 + drip, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      break;
  }
  }

  // 3. 迷宫密室小怪血条由上层 withUprightAt 按 Boss 房同比例统一绘制（此处仅平滑更新 visualHp）
  mob.visualHp += (mob.hp - mob.visualHp) * 0.18;
  if (showName) {
    ctx.fillStyle = is20Man ? '#e879f9' : '#f87171';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mob.name, 0, -32);
  }

  ctx.restore();
}

/**
 * 全屏石质大殿地面：战术网格铺满整张画布，无中间矩形框/区域约束。
 */
/** Boss-room décor in fixed top-down world coords (canvas 780×360). */
const ARENA_ROOM_CX = 390;
const ARENA_ROOM_CY = 180;
const ARENA_ROOM_PILLARS = [
  { x: 50, y: 38 },
  { x: 730, y: 38 },
  { x: 50, y: 322 },
  { x: 730, y: 322 },
] as const;

/**
 * Arena floor in *world* space — call AFTER applyCanvasViewTransform.
 * Grid yaw/pitch-deforms with the ground; rune rings stay at room center (not player).
 */
function drawArenaFloorWorld(
  ctx: CanvasRenderingContext2D,
  cam: ViewCamera,
  canvasW: number,
  canvasH: number
) {
  const aabb = worldAabbCoveringCanvas(cam, canvasW, canvasH, 96);
  const { minX, minY, maxX, maxY } = aabb;
  const span = Math.max(maxX - minX, maxY - minY, 1);

  // 1. Floor fill + highlight at fixed room center
  const floorGrad = ctx.createRadialGradient(
    ARENA_ROOM_CX,
    ARENA_ROOM_CY,
    40,
    ARENA_ROOM_CX,
    ARENA_ROOM_CY,
    span * 0.55
  );
  floorGrad.addColorStop(0, '#15152a');
  floorGrad.addColorStop(0.55, '#111122');
  floorGrad.addColorStop(1, '#080812');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(minX, minY, maxX - minX, maxY - minY);

  // 2. Fine tactical grid (30px world)
  const x0 = Math.floor(minX / 30) * 30;
  const y0 = Math.floor(minY / 30) * 30;
  ctx.strokeStyle = '#1c1c38';
  ctx.lineWidth = 1;
  for (let x = x0; x <= maxX; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, minY);
    ctx.lineTo(x, maxY);
    ctx.stroke();
  }
  for (let y = y0; y <= maxY; y += 30) {
    ctx.beginPath();
    ctx.moveTo(minX, y);
    ctx.lineTo(maxX, y);
    ctx.stroke();
  }

  // 3. Major tile seams every 90px
  const x0m = Math.floor(minX / 90) * 90;
  const y0m = Math.floor(minY / 90) * 90;
  ctx.strokeStyle = '#141428';
  ctx.lineWidth = 1.25;
  for (let x = x0m; x <= maxX; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, minY);
    ctx.lineTo(x, maxY);
    ctx.stroke();
  }
  for (let y = y0m; y <= maxY; y += 90) {
    ctx.beginPath();
    ctx.moveTo(minX, y);
    ctx.lineTo(maxX, y);
    ctx.stroke();
  }

  // 4. Rune rings at fixed room center — independent of camera pivot / player
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ARENA_ROOM_CX, ARENA_ROOM_CY, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ARENA_ROOM_CX, ARENA_ROOM_CY, 74, 0, Math.PI * 2);
  ctx.stroke();

  // 5. Pillars at fixed room corners
  for (const p of ARENA_ROOM_PILLARS) {
    const torchGrad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 45);
    torchGrad.addColorStop(0, 'rgba(251, 146, 60, 0.18)');
    torchGrad.addColorStop(0.4, 'rgba(251, 146, 60, 0.05)');
    torchGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = torchGrad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#131322';
    ctx.strokeStyle = '#24243e';
    ctx.lineWidth = 1.5;
    ctx.fillRect(p.x - 7, p.y - 7, 14, 14);
    ctx.strokeRect(p.x - 7, p.y - 7, 14, 14);
  }
}

/** Screen-space vignette (after enterScreenSpaceFromIso, or before ISO transform). */
function drawArenaVignetteScreen(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.42,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.78
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(3, 3, 7, 0.45)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

/** Cached seamless tile pattern for maze outer cavern / rock texture */
const mazeFloorPatternCache = new Map<string, CanvasPattern | null>();

function getOrCreateMazeRockPattern(
  ctx: CanvasRenderingContext2D,
  theme: { id?: string; ambienceColor?: string; wallColor?: string; floorColor?: string; pathAccent?: string } | null | undefined,
  is20Man: boolean
): CanvasPattern | null {
  const wallColor = theme?.wallColor || (is20Man ? '#1c0b10' : '#121324');
  const ambienceColor = theme?.ambienceColor || (is20Man ? '#110508' : '#080814');
  const key = `${theme?.id || (is20Man ? '20m' : '5m')}|${wallColor}|${ambienceColor}`;
  if (mazeFloorPatternCache.has(key)) {
    return mazeFloorPatternCache.get(key) ?? null;
  }

  const size = 140;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  // Base matches maze wallColor so outer region blends seamlessly with maze walls
  tctx.fillStyle = wallColor;
  tctx.fillRect(0, 0, size, size);

  // Subtle deterministic rock strata / cobblestone blocks
  let s = 1337;
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };

  for (let i = 0; i < 28; i++) {
    const rx = rand() * size;
    const ry = rand() * size;
    const rw = 16 + rand() * 26;
    const rh = 12 + rand() * 20;
    tctx.fillStyle = rand() > 0.5 ? 'rgba(0, 0, 0, 0.16)' : 'rgba(255, 255, 255, 0.03)';
    // Draw wrapped for seamless tiling
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        tctx.beginPath();
        tctx.ellipse(rx + ox, ry + oy, rw * 0.5, rh * 0.5, rand() * Math.PI, 0, Math.PI * 2);
        tctx.fill();
      }
    }
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  mazeFloorPatternCache.set(key, pattern);
  return pattern;
}

/**
 * Maze / Cavern floor in *world* space — drawn after applyCanvasViewTransform.
 * Uses GPU-accelerated seamless maze rock pattern across the entire 2.5D frustum AABB,
 * eliminating per-frame grid line loops and completely hiding outer canvas boundaries.
 */
function drawMazeCavernFloorWorld(
  ctx: CanvasRenderingContext2D,
  cam: ViewCamera,
  canvasW: number,
  canvasH: number,
  theme: { id?: string; ambienceColor?: string; wallColor?: string; floorColor?: string; pathAccent?: string } | null | undefined,
  is20Man: boolean
) {
  // Pad 420px ensures full coverage even at min pitch (20°) and min zoom (0.5)
  const aabb = worldAabbCoveringCanvas(cam, canvasW, canvasH, 420);
  const { minX, minY, maxX, maxY } = aabb;
  const w = maxX - minX;
  const h = maxY - minY;

  const pattern = getOrCreateMazeRockPattern(ctx, theme, is20Man);
  ctx.fillStyle = pattern || theme?.wallColor || (is20Man ? '#1c0b10' : '#121324');
  ctx.fillRect(minX, minY, w, h);
}

/**
 * Subtle screen-space radial vignette for maze cavern.
 */
function drawMazeCavernVignetteScreen(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.48,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.85
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(2, 2, 6, 0.38)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Balanced movement speed constants:
 * - Boss chase speed: 2.8
 * - AI companion follow speed: 2.4
 * - Player combat move speed: 3.0 (balanced with boss speed, slightly faster for kiting/mechanics)
 * - Player maze traversal speed: 3.0 * MAZE_TRAVERSE_SPEED_SCALE
 */
const LOGICAL_CANVAS_W = 780;
const LOGICAL_CANVAS_H = 360;
const PLAYER_COMBAT_MOVE_SPEED = 3.0;
const PLAYER_MAZE_MOVE_SPEED = PLAYER_COMBAT_MOVE_SPEED * MAZE_TRAVERSE_SPEED_SCALE;

/** 统一玩家与 AI 移动速度接口：AI 始终复用玩家速度并受光环/减速/加速倍率影响 */
export function resolveUnitMoveSpeed(
  unit: Unit | null | undefined,
  isMaze = false
): number {
  const base = isMaze ? PLAYER_MAZE_MOVE_SPEED : PLAYER_COMBAT_MOVE_SPEED;
  return base * getUnitMoveSpeedMultiplier(unit);
}

/**
 * 视角调整范围与默认值 [min, max, default]：
 * - 5人本：maze [1.8, 6, 4.8]，boss [1.2, 2.5, 2]
 * - 20人本：maze [1.8, 9, 6]，boss [1.2, 2.5, 2]
 */
export interface CameraZoomBounds {
  readonly defaultZoom: number;
  readonly minZoom: number;
  readonly maxZoom: number;
  readonly step: number;
}

export const BOSS_ZOOM_BOUNDS: CameraZoomBounds = {
  defaultZoom: 2.0,
  minZoom: 1.2,
  maxZoom: 2.5,
  step: 0.08,
};

export const MAZE_ZOOM_BOUNDS: CameraZoomBounds = {
  defaultZoom: 4.8,
  minZoom: 1.8,
  maxZoom: 6.0,
  step: 0.2,
};

export const MAZE_ZOOM_BOUNDS_20MAN: CameraZoomBounds = {
  defaultZoom: 6.0,
  minZoom: 1.8,
  maxZoom: 9.0,
  step: 0.25,
};

/** GM 模式下开放视角下限 0.3、上限至少 4（迷宫保留更高上限 6/9） */
export const GM_CAMERA_ZOOM_MIN = 0.3;
export const GM_CAMERA_ZOOM_MAX = 4;

export function resolveActiveZoomBounds(
  isMaze: boolean,
  isGmMode: boolean,
  is20Man = false
): CameraZoomBounds {
  const base = isMaze
    ? is20Man
      ? MAZE_ZOOM_BOUNDS_20MAN
      : MAZE_ZOOM_BOUNDS
    : BOSS_ZOOM_BOUNDS;
  if (!isGmMode) return base;
  return {
    defaultZoom: base.defaultZoom,
    minZoom: GM_CAMERA_ZOOM_MIN,
    maxZoom: Math.max(GM_CAMERA_ZOOM_MAX, base.maxZoom),
    step: isMaze ? 0.2 : 0.08,
  };
}

/** GM 面板特效比例实时倍率（0.1x ~ 100x）：按施法者类型 × 近战单体 / AoE / 远程投掷物独立可调 */
export interface GmVfxScaleOverrides {
  playerMeleeSingle: number;
  playerMeleeAoe: number;
  playerRanged: number;
  bossMeleeSingle: number;
  bossMeleeAoe: number;
  bossRanged: number;
  addMeleeSingle: number;
  addMeleeAoe: number;
  addRanged: number;
}

export const DEFAULT_GM_VFX_SCALE_OVERRIDES: GmVfxScaleOverrides = {
  playerMeleeSingle: 1,
  playerMeleeAoe: 1,
  playerRanged: 1,
  bossMeleeSingle: 1,
  bossMeleeAoe: 1,
  bossRanged: 1,
  addMeleeSingle: 1,
  addMeleeAoe: 1,
  addRanged: 1,
};

let activeGmVfxScaleOverrides: GmVfxScaleOverrides = {
  ...DEFAULT_GM_VFX_SCALE_OVERRIDES,
};

export function clampGmVfxScale(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(100, Math.max(0.1, Math.round(value * 100) / 100));
}

export function getGmVfxScaleOverrides(): GmVfxScaleOverrides {
  return { ...activeGmVfxScaleOverrides };
}

export function setGmVfxScaleOverrides(
  patch: Partial<GmVfxScaleOverrides>
): GmVfxScaleOverrides {
  const next = { ...activeGmVfxScaleOverrides };
  for (const key of Object.keys(patch) as Array<keyof GmVfxScaleOverrides>) {
    const v = patch[key];
    if (typeof v === 'number') {
      next[key] = clampGmVfxScale(v);
    }
  }
  activeGmVfxScaleOverrides = next;
  return { ...activeGmVfxScaleOverrides };
}

export function resetGmVfxScaleOverrides(): GmVfxScaleOverrides {
  activeGmVfxScaleOverrides = { ...DEFAULT_GM_VFX_SCALE_OVERRIDES };
  return { ...activeGmVfxScaleOverrides };
}

function resolveGmVfxScaleMultForEntry(
  actorKind: 'player' | 'boss' | 'add',
  vfxKind: string
): number {
  const cfg = activeGmVfxScaleOverrides;
  const isMeleeSingle =
    vfxKind === 'melee_sword_single' || vfxKind === 'melee_spear_single';
  const isMeleeAoe =
    vfxKind === 'melee_sword_aoe' || vfxKind === 'melee_spear_aoe';
  const isRanged = vfxKind === 'ranged_single' || vfxKind === 'ranged_aoe';
  if (!isMeleeSingle && !isMeleeAoe && !isRanged) return 1;
  if (actorKind === 'boss') {
    return isMeleeSingle ? cfg.bossMeleeSingle : isMeleeAoe ? cfg.bossMeleeAoe : cfg.bossRanged;
  }
  if (actorKind === 'add') {
    return isMeleeSingle ? cfg.addMeleeSingle : isMeleeAoe ? cfg.addMeleeAoe : cfg.addRanged;
  }
  return isMeleeSingle ? cfg.playerMeleeSingle : isMeleeAoe ? cfg.playerMeleeAoe : cfg.playerRanged;
}

/** 迷宫视角基准倍率（放大迷宫走廊空间，同时按比例补偿小怪/玩家尺寸使屏幕视觉大小不变） */
const MAZE_BASELINE_ZOOM = 0.8;
const MAZE_ISO_BASE_ZOOM_5MAN = 2.25;
const MAZE_ISO_BASE_ZOOM_20MAN = 2.75;
const MAZE_TOPDOWN_BASE_ZOOM = 1.32;

function getMazeBaseZoom(mode: 'ISO' | 'TOPDOWN', is20ManMode: boolean): number {
  return mode === 'ISO'
    ? is20ManMode
      ? MAZE_ISO_BASE_ZOOM_20MAN
      : MAZE_ISO_BASE_ZOOM_5MAN
    : MAZE_TOPDOWN_BASE_ZOOM;
}

const MAZE_CAMERA_STORAGE_KEY = 'cata_maze_camera_v4';
const BOSS_CAMERA_STORAGE_KEY = 'cata_boss_camera_v7';

interface SavedCameraState {
  zoom: number;
  /** 主动缩放的归一化百分比位置（0 ~ 1，映射到 [bounds.minZoom, bounds.maxZoom]） */
  zoomRatio?: number;
  yawRad: number;
  pitchDeg: number;
}

function zoomToRatio(zoom: number, bounds: CameraZoomBounds): number {
  const span = bounds.maxZoom - bounds.minZoom;
  if (span <= 0) return 0.5;
  return Math.min(1, Math.max(0, (zoom - bounds.minZoom) / span));
}

function ratioToZoom(ratio: number, bounds: CameraZoomBounds): number {
  const clamped = Math.min(1, Math.max(0, ratio));
  return bounds.minZoom + (bounds.maxZoom - bounds.minZoom) * clamped;
}

function loadSavedCamera(
  storageKey: string,
  bounds: CameraZoomBounds,
  fallback: SavedCameraState
): SavedCameraState {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(storageKey) : null;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedCameraState>;
      const hasValidRatio =
        typeof parsed.zoomRatio === 'number' && Number.isFinite(parsed.zoomRatio);
      const hasValidZoom =
        typeof parsed.zoom === 'number' && Number.isFinite(parsed.zoom);
      if (
        (hasValidRatio || hasValidZoom) &&
        typeof parsed.yawRad === 'number' &&
        Number.isFinite(parsed.yawRad) &&
        typeof parsed.pitchDeg === 'number' &&
        Number.isFinite(parsed.pitchDeg)
      ) {
        const resolvedZoom = hasValidRatio
          ? ratioToZoom(parsed.zoomRatio!, bounds)
          : Math.min(bounds.maxZoom, Math.max(bounds.minZoom, parsed.zoom!));
        return {
          zoom: resolvedZoom,
          zoomRatio: zoomToRatio(resolvedZoom, bounds),
          yawRad: parsed.yawRad,
          pitchDeg: Math.min(90, Math.max(20, parsed.pitchDeg)),
        };
      }
    }
  } catch {}
  return { ...fallback, zoomRatio: fallback.zoomRatio ?? zoomToRatio(fallback.zoom, bounds) };
}

function persistCameraState(
  storageKey: string,
  bounds: CameraZoomBounds,
  state: SavedCameraState
): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          ...state,
          zoomRatio: state.zoomRatio ?? zoomToRatio(state.zoom, bounds),
        })
      );
    }
  } catch {}
}

// ── Main CombatCanvas Component ───────────────────────────────────────────

export const CombatCanvas: React.FC<Props> = ({
  units,
  bossUnit,
  bossTargetId,
  groundEffects,
  floatingTexts,
  runPhase,
  screenShake,
  selectedUnitId,
  focusTargetId = null,
  dungeonTier = '5man',
  dungeonId,
  targetBossName = '首领',
  currentBossIndex = 0,
  travelRemainingMs,
  totalTravelMs = 7000,
  isCorpseRunning = false,
  corpseRunRemainingMs = 0,
  onSelectUnit,
  onSetFocus,
  onPlayerMove,
  onCancelCast,
  onApproachComplete,
  onFastForwardTravel,
  revivingUnitId,
  reviveProgress = 0,
  autoApproachTarget = null,
  onApproachTargetReached,
  groundTargetState = null,
  onConfirmGroundTarget,
  onCancelGroundTarget,
  syncRemotePositions = false,
  isNetworkGuest = false,
  onNetworkMoveReport,
  autoNavActive = true,
  onAutoNavChange,
  combatDisplayPrefs = null,
  isGmMode = false,
  enemyUnits,
}) => {
  const isGmModeRef = useRef(isGmMode);
  isGmModeRef.current = isGmMode;
  const displayPrefs = resolveCombatDisplayPrefs(combatDisplayPrefs);
  const displayPrefsRef = useRef(displayPrefs);
  displayPrefsRef.current = displayPrefs;
  const runPhaseRef = useRef(runPhase);
  runPhaseRef.current = runPhase;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const initialBossCam = loadSavedCamera(BOSS_CAMERA_STORAGE_KEY, BOSS_ZOOM_BOUNDS, {
    zoom: BOSS_ZOOM_BOUNDS.defaultZoom,
    zoomRatio: zoomToRatio(BOSS_ZOOM_BOUNDS.defaultZoom, BOSS_ZOOM_BOUNDS),
    yawRad: 0,
    pitchDeg: ISO_PITCH_DEG_DEFAULT,
  });
  const initialMazeCam = loadSavedCamera(MAZE_CAMERA_STORAGE_KEY, MAZE_ZOOM_BOUNDS, {
    zoom: MAZE_ZOOM_BOUNDS.defaultZoom,
    zoomRatio: zoomToRatio(MAZE_ZOOM_BOUNDS.defaultZoom, MAZE_ZOOM_BOUNDS),
    yawRad: 0,
    pitchDeg: ISO_PITCH_DEG_DEFAULT,
  });

  const bossZoomRef = useRef(initialBossCam.zoom);
  const bossZoomRatioRef = useRef(
    initialBossCam.zoomRatio ?? zoomToRatio(initialBossCam.zoom, BOSS_ZOOM_BOUNDS)
  );
  const bossYawRadRef = useRef(initialBossCam.yawRad);
  const bossPitchDegRef = useRef(initialBossCam.pitchDeg);

  const mazeZoomRef = useRef(initialMazeCam.zoom);
  const mazeYawRadRef = useRef(initialMazeCam.yawRad);
  const mazePitchDegRef = useRef(initialMazeCam.pitchDeg);

  const saveActiveCamera = () => {
    const gm = isGmModeRef.current;
    if (runPhaseRef.current === 'TRAVEL_RECOVERY') {
      const bounds = resolveActiveZoomBounds(true, gm);
      persistCameraState(MAZE_CAMERA_STORAGE_KEY, bounds, {
        zoom: mazeZoomRef.current,
        zoomRatio: zoomToRatio(mazeZoomRef.current, bounds),
        yawRad: mazeYawRadRef.current,
        pitchDeg: mazePitchDegRef.current,
      });
    } else {
      const bounds = resolveActiveZoomBounds(false, gm);
      persistCameraState(BOSS_CAMERA_STORAGE_KEY, bounds, {
        zoom: bossZoomRef.current,
        zoomRatio: bossZoomRatioRef.current,
        yawRad: bossYawRadRef.current,
        pitchDeg: bossPitchDegRef.current,
      });
    }
  };

  const viewZoomRef = bossZoomRef;
  const viewYawRadRef = bossYawRadRef;
  const viewPitchDegRef = bossPitchDegRef;
  const orbitDragRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    yawAtStart: number;
    pitchDegAtStart: number;
    movedPx: number;
  } | null>(null);

  const getPlayerFinalScale = (overrideIs20Man?: boolean): number => {
    const is20M = overrideIs20Man ?? dungeonTier === '20man';
    return getSceneCharacterScale('battle', is20M);
  };
  const playerFinalScaleRef = useRef<number>(getPlayerFinalScale());
  playerFinalScaleRef.current = getPlayerFinalScale();

  // Dynamic Positions (Centered in the 60% battle rectangle)
  const playerPosRef = useRef<{ x: number; y: number }>({ x: 230, y: 180 });
  const mouseCanvasPosRef = useRef<{ x: number; y: number } | null>(null);
  const renderedUnitHitRecordsRef = useRef<RenderedUnitHitRecord[]>([]);

  const captureUnitSpriteHit = (unitId: string, depth: number, drawFn: () => void) => {
    setActiveSpriteDrawCapture((info) => {
      const m = info.ctx.getTransform();
      const x1 = m.a * info.dx + m.c * info.dy + m.e;
      const y1 = m.b * info.dx + m.d * info.dy + m.f;
      const x2 = m.a * (info.dx + info.dw) + m.c * (info.dy + info.dh) + m.e;
      const y2 = m.b * (info.dx + info.dw) + m.d * (info.dy + info.dh) + m.f;
      const screenX = Math.min(x1, x2);
      const screenY = Math.min(y1, y2);
      const screenW = Math.abs(x2 - x1);
      const screenH = Math.abs(y2 - y1);
      if (screenW > 0 && screenH > 0) {
        renderedUnitHitRecordsRef.current.push({
          unitId,
          depth,
          screenX,
          screenY,
          screenW,
          screenH,
          sprite: info.sprite,
          spriteW: info.spriteW,
          spriteH: info.spriteH,
        });
      }
    });
    try {
      drawFn();
    } finally {
      setActiveSpriteDrawCapture(null);
    }
  };

  // Drop orbit when leaving ISO pref, or while maze locks top-down
  useEffect(() => {
    if (displayPrefs.canvasViewMode !== 'ISO') {
      bossYawRadRef.current = 0;
      bossPitchDegRef.current = ISO_PITCH_DEG_DEFAULT;
      mazeYawRadRef.current = 0;
      mazePitchDegRef.current = ISO_PITCH_DEG_DEFAULT;
      saveActiveCamera();
      orbitDragRef.current = null;
      isMouseChordMovingRef.current = false;
      isRmbHeldRef.current = false;
      isLmbHeldRef.current = false;
    }
  }, [displayPrefs.canvasViewMode]);

  useEffect(() => {
    if (runPhase === 'TRAVEL_RECOVERY') {
      orbitDragRef.current = null;
      isMouseChordMovingRef.current = false;
      isRmbHeldRef.current = false;
      isLmbHeldRef.current = false;
    }
  }, [runPhase]);

  /** Allow ISO (2.5D) in all run phases including maze travel. */
  const isIsoViewAllowed = () =>
    displayPrefsRef.current.canvasViewMode === 'ISO';

  const getViewCamera = (width: number, height: number): ViewCamera => {
    const isMaze = runPhaseRef.current === 'TRAVEL_RECOVERY';
    const mode = isIsoViewAllowed() ? 'ISO' : 'TOPDOWN';
    let screenX = width / 2;
    let screenY = height / 2;
    const is20ManCam = dungeonTierRef.current === '20man';
    const activeBounds = resolveActiveZoomBounds(isMaze, isGmModeRef.current, is20ManCam);
    if (isMaze) {
      mazeZoomRef.current = Math.min(
        activeBounds.maxZoom,
        Math.max(activeBounds.minZoom, mazeZoomRef.current)
      );
    } else {
      bossZoomRef.current = Math.min(
        activeBounds.maxZoom,
        Math.max(activeBounds.minZoom, bossZoomRef.current)
      );
    }
    let zoom = isMaze ? mazeZoomRef.current : bossZoomRef.current;
    let mazeCenterX = width / 2;
    let mazeCenterY = height / 2;
    if (isMaze) {
      const layout = mazeLayoutRef.current;
      if (layout) {
        const { originX, originY, mazeW, mazeH } = getMazeDrawOrigin(layout, width, height);
        mazeCenterX = originX + mazeW / 2;
        mazeCenterY = originY + mazeH / 2;
        screenX = mazeCenterX;
        screenY = mazeCenterY;
      } else {
        screenX = width / 2;
        screenY = (MAZE_HUD_SAFE_INSETS.top + (height - MAZE_HUD_SAFE_INSETS.bottom)) / 2;
      }
    }
    if (mode === 'TOPDOWN') {
      return {
        mode: 'TOPDOWN',
        yawRad: 0,
        pivotX: screenX,
        pivotY: screenY,
        screenX,
        screenY,
        zoom,
      };
    }
    const rawPivot = playerPosRef.current;
    // 迷宫跟随视角下适度向迷宫中心微偏并上抬焦点，减少边缘大块黑空与两侧 HUD 遮挡
    const pivotX = isMaze ? rawPivot.x * 0.72 + mazeCenterX * 0.28 : rawPivot.x;
    const pivotY = isMaze ? rawPivot.y * 0.72 + mazeCenterY * 0.28 : rawPivot.y;
    const camScreenX = isMaze ? width * (is20ManCam ? 0.54 : 0.5) : width / 2;
    const camScreenY = isMaze ? height * 0.44 : height / 2;
    return {
      mode: 'ISO',
      yawRad: isMaze ? mazeYawRadRef.current : bossYawRadRef.current,
      pivotX,
      pivotY,
      screenX: camScreenX,
      screenY: camScreenY,
      pitchSin: pitchDegToSin(
        isMaze ? mazePitchDegRef.current : bossPitchDegRef.current,
        isGmModeRef.current
      ),
      zoom,
    };
  };

  /** ISO/TOPDOWN: upright billboard at projected feet; sprite scales with view zoom. */
  const withUprightAt = (
    ctx: CanvasRenderingContext2D,
    cam: ViewCamera,
    worldPos: { x: number; y: number },
    draw: (screenPos: { x: number; y: number }) => void
  ) => {
    const screenPos = worldToView(worldPos.x, worldPos.y, cam);
    const zoom = cam.zoom && cam.zoom > 0 ? cam.zoom : 1;
    enterScreenSpaceFromIso(ctx, cam);
    if (Math.abs(zoom - 1) >= 1e-6) {
      ctx.translate(screenPos.x, screenPos.y);
      ctx.scale(zoom, zoom);
      ctx.translate(-screenPos.x, -screenPos.y);
    }
    draw(screenPos);
    ctx.restore();
  };

  const clientToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_CANVAS_W / rect.width;
    const scaleY = LOGICAL_CANVAS_H / rect.height;
    const sx = (clientX - rect.left) * scaleX;
    const sy = (clientY - rect.top) * scaleY;
    return viewToWorld(sx, sy, getViewCamera(LOGICAL_CANVAS_W, LOGICAL_CANVAS_H));
  };
  const bossPosRef = useRef<{ x: number; y: number }>({ x: 500, y: 180 });
  const lastBossIdRef = useRef<string | null>(null);
  const isBossMovingRef = useRef<boolean>(false);
  /** Boss 上一帧移动方向（用于朝向：移动中用移动方向） */
  const bossMoveDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  /** 玩家 / AI 移动方向（八向建模） */
  const playerMoveDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const lastPlayerPosForFacingRef = useRef<{ x: number; y: number } | null>(null);
  /** Per-unit front/back face hysteresis state to prevent front↔back face flicker near side-view angles */
  const unitFaceBackStateRef = useRef<Map<string, boolean>>(new Map());
  const stabilizeUnitViewFacing = (unitId: string, rawViewRad: number): number => {
    const prevBack = unitFaceBackStateRef.current.get(unitId);
    const res = stabilizeFacingFrontBack(rawViewRad, prevBack);
    unitFaceBackStateRef.current.set(unitId, res.isBack);
    return res.rad;
  };
  const unitMoveDirRef = useRef<Record<string, { dx: number; dy: number }>>({});
  const companionPositionsRef = useRef<Record<string, { x: number; y: number }>>({});
  /** 远端单位/首领 目标位置 + 速度矢量推算缓存（消除坐标广播跳帧感，定期权威纠偏） */
  const remoteKinematicsRef = useRef<Record<string, {
    targetX: number;
    targetY: number;
    vx: number;
    vy: number;
    lastTargetAtMs: number;
    lastFrameAtMs: number;
  }>>({});
  /** AI 多动症：站桩计时 + 单次小幅踱步偏移（限制在走路区内且 ≤5 码） */
  const companionFidgetRef = useRef<Record<string, {
    idleMs: number;
    activeUntil: number;
    ox: number;
    oy: number;
    lastX: number;
    lastY: number;
  }>>({});
  const keysPressedRef = useRef<Set<string>>(new Set());

  // Mouse chord movement (2.5D boss room: hold RMB + press LMB = walk forward like 'W')
  const isMouseChordMovingRef = useRef<boolean>(false);
  const isRmbHeldRef = useRef<boolean>(false);
  const isLmbHeldRef = useRef<boolean>(false);
  const suppressNextClickRef = useRef<boolean>(false);
  const lastChordMoveEndMsRef = useRef<number>(0);

  // Mouse Click-to-Move & Auto-Pathfinding in Maze
  const clickTargetRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const autoNavActiveRef = useRef<boolean>(autoNavActive);
  autoNavActiveRef.current = autoNavActive;
  const onAutoNavChangeRef = useRef(onAutoNavChange);
  onAutoNavChangeRef.current = onAutoNavChange;
  const setAutoNav = (active: boolean) => {
    autoNavActiveRef.current = active;
    onAutoNavChangeRef.current?.(active);
  };
  const mazeLeadDistRef = useRef<number>(0);

  // Approach pull animation timer — start poses captured so march ends on combat spots
  const approachElapsedRef = useRef<number>(0);
  const approachStartPositionsRef = useRef<Record<string, { x: number; y: number }>>({});
  const approachPullFiredRef = useRef(false);
  /** Fire portal→boss transition once per travel segment (avoid spam / double snap). */
  const portalEnterFiredRef = useRef(false);
  const prevCanvasPhaseRef = useRef<string | null>(null);
  const pullShoutRef = useRef<string | null>(null);

  // FX references
  /** Fill-only AoE rings (instant + persistent), multi-stack via alpha */
  const aoeRingsRef = useRef<AoeRingState[]>([]);
  const aoeSeenActionIdsRef = useRef<Set<string>>(new Set());
  const pendingAoeActionsRef = useRef<any[]>([]);
  /** Instant AoE class-color feathered pulse (above terrain rings, below boss) */
  const classAoePulsesRef = useRef<ClassAoePulseState>(createClassAoePulseState());
  const classAoePulseSeenIdsRef = useRef<Set<string>>(new Set());
  const hitFxRef = useRef<HitFxState>(createHitFxState());
  const hitFxSeenIdsRef = useRef<Set<string>>(new Set());

  // Diablo Dungeon Exploration: Corridor Trash Mobs State Machine
  const resolveDungeonId = useCallback(() => {
    if (dungeonId) return dungeonId;
    return dungeonTier === '20man' ? 'dragon_soul' : 'shadowfang_keep';
  }, [dungeonId, dungeonTier]);

  const mazeLayoutRef = useRef<MazeLayout | null>(null);
  /** Offscreen pre-rendered canvas cache for maze cloud walls & floor path */
  const mazeWallCanvasCacheRef = useRef<{
    seed: number;
    width: number;
    height: number;
    themeId: string;
    canvas: HTMLCanvasElement;
  } | null>(null);
  /** Cached corridor wall candle & decoration placements per maze seed & dungeon */
  const mazeCandleSitesCacheRef = useRef<{
    seed: number;
    width: number;
    height: number;
    is20Man: boolean;
    dungeonId: string;
    candles: MazeCandlePlacement[];
    decors: MazeDecorPlacement[];
  } | null>(null);

  // Live props for the RAF loop — travelRemainingMs was previously closed over stale
  // values (not in effect deps), so elapsed froze until a restart then jumped:
  // full-HP trash → instant tombstones, and party teleports on encounter.
  const travelRemainingMsRef = useRef(travelRemainingMs);
  const totalTravelMsRef = useRef(totalTravelMs);
  const isNetworkGuestRef = useRef(isNetworkGuest);
  const enemyUnitsRef = useRef<Unit[]>(enemyUnits || []);
  const unitsByIdRef = useRef<Map<string, Unit>>(new Map());
  const dungeonTierRef = useRef(dungeonTier);
  const runPhaseLiveRef = useRef(runPhase);
  travelRemainingMsRef.current = travelRemainingMs;
  totalTravelMsRef.current = totalTravelMs;
  isNetworkGuestRef.current = isNetworkGuest;
  enemyUnitsRef.current = enemyUnits || [];
  dungeonTierRef.current = dungeonTier;
  runPhaseLiveRef.current = runPhase;

  /** High-frequency props kept in a ref so the 60fps RAF loop is never torn down per tick */
  const livePropsRef = useRef({
    units,
    bossUnit,
    bossTargetId,
    groundEffects,
    floatingTexts,
    screenShake,
    selectedUnitId,
    focusTargetId,
    onPlayerMove,
    onCancelCast,
    onApproachComplete,
    onFastForwardTravel,
    revivingUnitId,
    reviveProgress,
    autoApproachTarget,
    onApproachTargetReached,
    isCorpseRunning,
    corpseRunRemainingMs,
    groundTargetState,
    syncRemotePositions,
    onNetworkMoveReport,
  });
  livePropsRef.current = {
    units,
    bossUnit,
    bossTargetId,
    groundEffects,
    floatingTexts,
    screenShake,
    selectedUnitId,
    focusTargetId,
    onPlayerMove,
    onCancelCast,
    onApproachComplete,
    onFastForwardTravel,
    revivingUnitId,
    reviveProgress,
    autoApproachTarget,
    onApproachTargetReached,
    isCorpseRunning,
    corpseRunRemainingMs,
    groundTargetState,
    syncRemotePositions,
    onNetworkMoveReport,
  };

  const lastRemSnapshotRef = useRef<{ rem: number; atPerfMs: number }>({ rem: -1, atPerfMs: 0 });
  const perfHudRef = useRef<HTMLDivElement | null>(null);
  const showPerfHud =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('perf') === '1';

  /** Accumulators for maze trash DPS (stable cadence, not re-rolled every frame). */
  const mazeDpsAccMsRef = useRef(0);
  const mazeDpsNextMsRef = useRef(50);
  const mazeRetaliateAccMsRef = useRef(0);
  const mazeHealAccMsRef = useRef(0);

  const refreshMazeLayout = useCallback((): MazeLayout => {
    const did = resolveDungeonId();
    const stage = typeof currentBossIndex === 'number' ? currentBossIndex : 0;
    // Match canvas logical size (780×360) — mismatched 800×400 caused exit-path clamp twitch
    const layout = getMazeLayoutSync(did, stage);
    mazeLayoutRef.current = layout;
    // Best-effort server persist / fetch (async)
    void ensureMazeLayout(did, stage).then((remote) => {
      if (remote && remote.seed === layout.seed) mazeLayoutRef.current = remote;
    });
    return layout;
  }, [resolveDungeonId, currentBossIndex]);

  const initTrashMobs = useCallback((): TrashMob[] => {
    const layout = refreshMazeLayout();
    const { getPoint, totalLen } = computePathGeometry(layout.waypoints);
    const specs = trashSpawnsToMobs(layout.trashSpawns, getPoint, totalLen);
    return specs.map((s) =>
      makeTrashMob({
        id: s.id,
        name: s.name,
        mobModel: s.mobModel as TrashMob['mobModel'],
        packIndex: s.packIndex,
        isEncounter: s.isEncounter,
        distAlongMaze: s.distAlongMaze,
        x: s.x,
        y: s.y,
        maxHp: s.maxHp,
      })
    );
  }, [refreshMazeLayout]);

  const trashMobsRef = useRef<TrashMob[]>(initTrashMobs());
  const lastDungeonTierRef = useRef<string>(dungeonTier);
  const lastTargetBossRef = useRef<string>(targetBossName);
  /** Tracks phase for maze refresh — re-entering TRAVEL must revive trash (no leftover tombstones). */
  const lastPhaseForTrashResetRef = useRef<string | null>(null);
  /** Last travel elapsed used to detect clock rewind on new dungeon segment */
  const lastTravelElapsedRef = useRef<number>(0);
  const isEncounteringRef = useRef<boolean>(false);
  const currentEncounterPackRef = useRef<number>(0);
  const encounterTimerMsRef = useRef<number>(0);
  const encounterSCTRef = useRef<EncounterSCTItem[]>([]);
  /** Elapsed-ms when each pack was fully tombstoned — keeps early-clear march smooth. */
  const packClearedAtElapsedRef = useRef<Record<number, number | null>>({ 1: null, 2: null, 3: null });
  /** 每个角色（含各 AI / 敌方）最近一次技能或攻击的目标单位 ID 或坐标 */
  const lastActionTargetByActorRef = useRef<
    Record<string, { targetId?: string; x?: number; y?: number }>
  >({});
  /** 角色上一帧血量与重击受击(0.5s)/施法释放状态到期时间 */
  const prevHpByUnitIdRef = useRef<Map<string, number>>(new Map());
  const unitHitUntilRef = useRef<Map<string, number>>(new Map());
  const unitCastUntilRef = useRef<Map<string, number>>(new Map());
  /** 玩家记录最后一次其他角色（含 AI / Boss / 队友）的技能或攻击目标 */
  const playerLastOtherActionTargetRef = useRef<{
    targetId?: string;
    x?: number;
    y?: number;
  } | null>(null);

  // Room / local AoE ring pulses (host emit + guest COMBAT_STATE.recentActions)
  useEffect(() => {
    const onActions = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      const actions = detail?.actions;
      if (!Array.isArray(actions) || actions.length === 0) return;
      pendingAoeActionsRef.current.push(...actions);

      const storeState = useGameStore.getState();
      const propUnits = livePropsRef.current.units;
      const liveUnits = propUnits && propUnits.length > 0 ? propUnits : storeState.units;
      const activeBossUnit = livePropsRef.current.bossUnit ?? bossUnit;
      const selfUnitId = storeState.playerUnitId ?? liveUnits.find((u) => u.isPlayer)?.id ?? null;
      const selfUnit = selfUnitId ? liveUnits.find((u) => u.id === selfUnitId) : undefined;
      const listenerPos = selfUnit?.position ?? playerPosRef.current ?? null;
      const bossPos = bossPosRef?.current ?? (activeBossUnit?.position ? { x: activeBossUnit.position.x, y: activeBossUnit.position.y } : null);

      for (const act of actions) {
        const actorId: string = act.actorId ?? '';
        const isSelf = !!selfUnitId && actorId === selfUnitId;
        if (actorId) {
          const actionNowMs = Date.now();
          if (act.kind === 'CAST_START') {
            unitCastUntilRef.current.set(actorId, actionNowMs + 1800);
          } else {
            unitCastUntilRef.current.set(actorId, actionNowMs + 380);
          }
          const actionTarget: { targetId?: string; x?: number; y?: number; atMs?: number } = {
            atMs: actionNowMs,
          };
          if (typeof act.targetId === 'string' && act.targetId && act.targetId !== actorId) {
            actionTarget.targetId = act.targetId;
          }
          if (typeof act.x === 'number' && typeof act.y === 'number') {
            actionTarget.x = act.x;
            actionTarget.y = act.y;
          }
          if (actionTarget.targetId || (actionTarget.x != null && actionTarget.y != null)) {
            lastActionTargetByActorRef.current[actorId] = actionTarget;
            if (!isSelf) {
              playerLastOtherActionTargetRef.current = { ...actionTarget };
            } else if (selfUnit) {
              // 玩家释放攻击或技能后，立刻将朝向转向技能目标单位或施法地点
              const selfPos = playerPosRef.current ?? selfUnit.position;
              const explicitTarget =
                actionTarget.targetId
                  ? (liveUnits.find((u) => u.id === actionTarget.targetId) ??
                    (activeBossUnit && activeBossUnit.id === actionTarget.targetId ? activeBossUnit : undefined) ??
                    (enemyUnitsRef.current || []).find((e) => e.id === actionTarget.targetId))
                  : undefined;
              const aimX =
                explicitTarget?.position?.x ??
                (actionTarget.targetId === 'boss' || actionTarget.targetId?.startsWith('boss')
                  ? bossPos?.x
                  : undefined) ??
                actionTarget.x;
              const aimY =
                explicitTarget?.position?.y ??
                (actionTarget.targetId === 'boss' || actionTarget.targetId?.startsWith('boss')
                  ? bossPos?.y
                  : undefined) ??
                actionTarget.y;
              if (
                selfPos &&
                typeof aimX === 'number' &&
                typeof aimY === 'number' &&
                Math.hypot(aimX - selfPos.x, aimY - selfPos.y) > 0.5
              ) {
                (selfUnit as { facingRad?: number }).facingRad = Math.atan2(
                  aimY - selfPos.y,
                  aimX - selfPos.x
                );
              }
            }
          }
        }
        const findCombatUnit = (id?: string | null): Unit | undefined => {
          if (!id) return undefined;
          const ally = liveUnits.find((u) => u.id === id);
          if (ally) return ally;
          if (activeBossUnit && activeBossUnit.id === id) return activeBossUnit;
          return (enemyUnitsRef.current || []).find((e) => e.id === id);
        };
        const actorUnit = findCombatUnit(actorId);
        const targetUnit = findCombatUnit(act.targetId);
        const isSelfHealTarget =
          !!selfUnitId && act.targetId === selfUnitId && act.visualTone === 'HEAL';
        const isBoss = isEnemyActorStrict(actorUnit, actorId);
        const role: SfxActorRole = isSelf || isSelfHealTarget ? 'self' : isBoss ? 'boss' : 'other';

        let actorPos = act.x != null && act.y != null ? { x: act.x, y: act.y } : null;
        if (!actorPos) {
          if (actorId === 'boss' || actorId.startsWith('boss') || actorUnit?.unitKind === 'BOSS') {
            actorPos = bossPos ?? actorUnit?.position ?? null;
          } else if (actorUnit?.position) {
            actorPos = actorUnit.position;
          }
        }

        let kind: SfxEventKind = 'spell_hit';
        if (act.kind === 'CAST_START') {
          kind = isBoss ? 'boss_cast' : 'cast_start';
        } else if (act.kind === 'MELEE' || act.spellId === 'auto_attack') {
          kind = 'melee';
        } else if (act.visualTone === 'HEAL') {
          kind = 'heal';
        }

        const resolveEntityPosById = (
          entityId?: string | null,
          fallbackPos?: { x: number; y: number } | null
        ): { x: number; y: number } | null => {
          if (!entityId) return fallbackPos ?? null;
          if (
            entityId === 'boss' ||
            entityId.startsWith('boss') ||
            (activeBossUnit && entityId === activeBossUnit.id)
          ) {
            return bossPos
              ? { ...bossPos }
              : activeBossUnit?.position
                ? { x: activeBossUnit.position.x, y: activeBossUnit.position.y }
                : fallbackPos ?? null;
          }
          const u = liveUnits.find((unit) => unit.id === entityId);
          if (u) {
            if (u.isPlayer) return { ...playerPosRef.current };
            return companionPositionsRef.current[u.id]
              ? { ...companionPositionsRef.current[u.id] }
              : u.position
                ? { x: u.position.x, y: u.position.y }
                : fallbackPos ?? null;
          }
          const add = (enemyUnitsRef.current || []).find((e) => e.id === entityId);
          if (add) {
            return companionPositionsRef.current[add.id]
              ? { ...companionPositionsRef.current[add.id] }
              : add.position
                ? { x: add.position.x, y: add.position.y }
                : fallbackPos ?? null;
          }
          return fallbackPos ?? null;
        };

        const resolveActorFromPos = (
          id: string,
          actPos?: { x: number; y: number } | null,
          bossActor?: boolean
        ): { x: number; y: number } | null => {
          const fromId = resolveEntityPosById(id, null);
          if (fromId) return fromId;
          if (bossActor && bossPos) return { ...bossPos };
          if (actPos) return { x: actPos.x, y: actPos.y };
          return null;
        };

        const resolveTargetToPos = (
          actObj: { targetId?: string; x?: number; y?: number },
          fromPos: { x: number; y: number } | null,
          bossActor?: boolean
        ): { x: number; y: number } | null => {
          if (actObj.x != null && actObj.y != null) {
            return { x: actObj.x, y: actObj.y };
          }
          if (actObj.targetId) {
            const byTarget = resolveEntityPosById(actObj.targetId, null);
            if (byTarget) return byTarget;
          }
          if (bossActor && bossPos) return { ...bossPos };
          return fromPos;
        };

        const spawnDirectionalPixelVfx = (opts: {
          prefix: string;
          kind: ResolvedCombatPixelVfxKind;
          theme: PixelVfxTheme;
          actorId: string;
          targetId?: string;
          targetX?: number;
          targetY?: number;
          fallbackActorPos?: { x: number; y: number } | null;
          isBossActor?: boolean;
          useActorAsTarget?: boolean;
          overrideToPos?: { x: number; y: number };
          durationMs: number;
          delayMs?: number;
          loop?: boolean;
          scale: number;
          groundRadiusPx?: number;
          dedupeRadius?: number;
          maxRangePx?: number;
          linkVariant?: PixelLinkVariant;
          anchorProfile?: VfxAnchorProfile;
          isChainContinuationHop?: boolean;
        }) => {
          const fromPos = resolveActorFromPos(opts.actorId, opts.fallbackActorPos, opts.isBossActor);
          if (!fromPos) return;
          const toPos = opts.useActorAsTarget
            ? fromPos
            : opts.overrideToPos ??
              resolveTargetToPos(
                { targetId: opts.targetId, x: opts.targetX, y: opts.targetY },
                fromPos,
                opts.isBossActor
              );
          if (!toPos) return;
          if (
            typeof opts.maxRangePx === 'number' &&
            Math.hypot(toPos.x - fromPos.x, toPos.y - fromPos.y) > opts.maxRangePx
          ) {
            return;
          }
          const vfxList = healPixelVfxRef.current;
          if (typeof opts.dedupeRadius === 'number' && opts.dedupeRadius > 0) {
            const exists = vfxList.some(
              (v) => v.kind === opts.kind && Math.hypot(v.toX - toPos.x, v.toY - toPos.y) < opts.dedupeRadius!
            );
            if (exists) return;
          }
          const trackToUnitId = opts.useActorAsTarget
            ? opts.actorId
            : opts.overrideToPos || (opts.targetX != null && opts.targetY != null)
              ? undefined
              : opts.targetId;
          const isTerrainOrigin = !opts.actorId || act.kind === 'GROUND_PLACE';
          const hitJitterX = (Math.random() - 0.5) * 0.4;
          const hitJitterY = (Math.random() - 0.5) * 0.4;
          const vfxKindStr = String(opts.kind || '');
          const isStraightProjVfx =
            vfxKindStr === 'ranged_arrow' ||
            /arrow|crossbow|cannon|bullet|gun|shot/i.test(vfxKindStr);
          const isArcProjVfx =
            !isStraightProjVfx && (/^ranged_|projectile/i.test(vfxKindStr));
          const computedDurationMs =
            isStraightProjVfx || isArcProjVfx
              ? computeProjectileDurationMs(
                  Math.hypot(toPos.x - fromPos.x, toPos.y - fromPos.y),
                  isStraightProjVfx ? 'straight' : 'arc'
                )
              : opts.durationMs;
          vfxList.push({
            id: `${opts.prefix}_${Date.now()}_${Math.random()}`,
            kind: opts.kind,
            theme: opts.theme,
            fromX: fromPos.x,
            fromY: fromPos.y,
            toX: toPos.x,
            toY: toPos.y,
            fromUnitId: isTerrainOrigin ? undefined : opts.actorId || undefined,
            toUnitId: trackToUnitId,
            fromIsTerrain: isTerrainOrigin,
            hitJitterX,
            hitJitterY,
            linkVariant: opts.linkVariant,
            anchorProfile: opts.anchorProfile,
            isChainContinuationHop: opts.isChainContinuationHop,
            startedAtMs: performance.now() + Math.max(0, opts.delayMs ?? 0),
            durationMs: computedDurationMs,
            loop: Boolean(opts.loop),
            scale: opts.scale,
            groundRadiusPx: opts.groundRadiusPx,
          });
          if (vfxList.length > 40) {
            vfxList.splice(0, vfxList.length - 40);
          }
        };

        // Play raid buff stinger & unified pixel VFX resolved by boss/add/player weapon, melee/ranged & school
        const spText = `${act.spellId ?? ''} ${act.spellName ?? ''}`.toLowerCase();
        const isTrueBossUnit =
          actorId === 'boss' ||
          actorId.startsWith('boss') ||
          actorUnit?.unitKind === 'BOSS' ||
          actorUnit?.classId === 'BOSS';
        const battleBossScale = getSceneBossScale('battle');
        const battleMonsterScale = getSceneMonsterScale('battle');
        const actorBodyScale = actorUnit
          ? resolveMonsterBodyScale(actorUnit.summonSpellId || actorUnit.id || '', actorUnit.name)
          : 1;
        const dynamicBossOrAddScale = resolveVfxEntityScaleFactor({
          unit: actorUnit,
          actorId,
          playerScale: playerFinalScaleRef.current,
          bossScale: battleBossScale,
          monsterScale: battleMonsterScale,
          monsterBodyScale: actorBodyScale,
        });
        const targetBodyScale = targetUnit
          ? resolveMonsterBodyScale(targetUnit.summonSpellId || targetUnit.id || '', targetUnit.name)
          : 1;
        const dynamicTargetScale = resolveVfxEntityScaleFactor({
          unit: targetUnit,
          actorId: act.targetId || '',
          playerScale: playerFinalScaleRef.current,
          bossScale: battleBossScale,
          monsterScale: battleMonsterScale,
          monsterBodyScale: targetBodyScale,
        });
        const resolvedVfx = resolveCombatActionPixelVfx({
          action: act,
          actorUnit,
          targetUnit,
          playerScale: playerFinalScaleRef.current * 2,
          bossScale: dynamicBossOrAddScale,
          targetScale: dynamicTargetScale,
        });
        if (resolvedVfx) {
          const chainIds: string[] = Array.isArray(act.chainTargetIds)
            ? act.chainTargetIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
            : [];
          const effectiveProfile =
            resolvedVfx.anchorProfile ?? getEffectiveVfxDefaultAnchor(resolvedVfx.kind);
          const isMultiAnchorVfx =
            (effectiveProfile.topology === 'multi' ||
              resolvedVfx.kind === 'chain_bounce' ||
              resolvedVfx.kind === 'link_tether') &&
            chainIds.length > 0;
          if (isMultiAnchorVfx) {
            const isChainHeal =
              resolvedVfx.linkVariant === 'chain_heal' ||
              /chain_heal|治疗链/i.test(spText) ||
              act.visualTone === 'HEAL';
            const hopDurationMs = isChainHeal ? 380 : 300;
            const curAnchorPos =
              resolveActorFromPos(actorId, actorPos, isTrueBossUnit) ||
              actorPos ||
              { x: 0, y: 0 };
            const hops = planMultiTargetHops({
              profile: effectiveProfile,
              actorId,
              actorPos: curAnchorPos,
              targetIds: chainIds,
              getTargetPos: (tid) => resolveTargetToPos({ targetId: tid }, curAnchorPos, false),
            });
            if (hops.length === 0) {
              // 仅命中施法者自身（周围无其他目标）时播单体特效
              spawnDirectionalPixelVfx({
                prefix: 'vfx_ch_self',
                kind: isChainHeal ? 'heal_single' : 'ranged_single',
                theme: resolvedVfx.theme,
                actorId,
                targetId: chainIds[0],
                fallbackActorPos: actorPos,
                isBossActor: isTrueBossUnit,
                durationMs: 380,
                scale: playerFinalScaleRef.current * 1.4,
              });
            } else {
              hops.forEach((hop) => {
                spawnDirectionalPixelVfx({
                  prefix: `vfx_ch_${hop.hopIndex}`,
                  kind: resolvedVfx.kind,
                  theme: resolvedVfx.theme,
                  linkVariant:
                    resolvedVfx.linkVariant ??
                    (resolvedVfx.kind === 'chain_bounce'
                      ? isChainHeal
                        ? 'chain_heal'
                        : 'chain_lightning'
                      : undefined),
                  anchorProfile: effectiveProfile,
                  isChainContinuationHop: !hop.isFirstHop,
                  actorId: hop.fromId,
                  targetId: hop.toId,
                  fallbackActorPos: hop.isFirstHop ? actorPos : null,
                  isBossActor: isTrueBossUnit && hop.isFirstHop,
                  durationMs: hopDurationMs,
                  delayMs: hop.delayMs,
                  scale: resolvedVfx.scaleMult,
                });
                if (isChainHeal) {
                  spawnDirectionalPixelVfx({
                    prefix: `vfx_ch_hit_${hop.hopIndex}`,
                    kind: 'heal_single',
                    theme: 'nature',
                    actorId: hop.fromId,
                    targetId: hop.toId,
                    durationMs: 320,
                    delayMs: hop.delayMs + 110,
                    scale: playerFinalScaleRef.current * 1.2,
                  });
                }
              });
            }
          } else {
            const fallbackEnemyConeTarget =
              resolvedVfx.kind === 'boss_cone' && !act.targetId && act.x == null && act.y == null
                ? resolveTargetToPos(
                    { targetId: liveUnits.find((u) => (u.isAlive ?? u.alive) && u.role === 'TANK')?.id },
                    actorPos,
                    isTrueBossUnit
                  )
                : null;
            spawnDirectionalPixelVfx({
              prefix: 'vfx',
              kind: resolvedVfx.kind,
              theme: resolvedVfx.theme,
              linkVariant: resolvedVfx.linkVariant,
              anchorProfile: effectiveProfile,
              actorId,
              targetId: act.targetId,
              targetX: act.x,
              targetY: act.y,
              fallbackActorPos: actorPos,
              isBossActor: isTrueBossUnit,
              useActorAsTarget: resolvedVfx.useActorAsTarget,
              overrideToPos:
                resolvedVfx.kind === 'void_mists_veil'
                  ? { x: ARENA_ROOM_CX, y: ARENA_ROOM_CY }
                  : fallbackEnemyConeTarget ?? undefined,
              durationMs: resolvedVfx.durationMs,
              loop: resolvedVfx.loop,
              scale: resolvedVfx.scaleMult,
              groundRadiusPx: resolvedVfx.groundRadiusPx,
              dedupeRadius: resolvedVfx.dedupeRadius,
              maxRangePx: resolvedVfx.maxRangePx,
            });
          }
        }
        if (
          act.visualTone === 'FRIENDLY' &&
          /mark_of_the_wild|arcane_brilliance|power_word_fortitude|blessing_of_kings|blessing_of_might|bloodlust|heroism|time_warp|野性印记|奥术光辉|真言术：韧|王者|嗜血|英勇/.test(
            spText
          )
        ) {
          playRaidBuffSfx();
        }

        playCombatSfx({
          kind,
          school: inferSpellSchool(act.spellId, act.spellName),
          role,
          actorPos,
          listenerPos,
          actorId,
        });
      }
    };
    window.addEventListener('cata_combat_actions', onActions as EventListener);
    return () => window.removeEventListener('cata_combat_actions', onActions as EventListener);
  }, []);

  // Knockback slide state for local player (triggered by engine.onUnitKnockback / server KNOCKBACK effect)
  const playerKnockbackSlideRef = useRef<{
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    startedAtMs: number;
    durationMs: number;
  } | null>(null);

  useEffect(() => {
    const onKnockback = (ev: Event) => {
      const detail = (ev as CustomEvent).detail as
        | { unitId?: string; x?: number; y?: number }
        | undefined;
      if (!detail || typeof detail.x !== 'number' || typeof detail.y !== 'number') return;
      const localUnit = livePropsRef.current.units.find((u) => u.isPlayer);
      if (!localUnit || (detail.unitId && detail.unitId !== localUnit.id)) return;
      clickTargetRef.current = null;
      setAutoNav(false);
      playerKnockbackSlideRef.current = {
        fromX: playerPosRef.current.x,
        fromY: playerPosRef.current.y,
        toX: detail.x,
        toY: detail.y,
        startedAtMs: performance.now(),
        durationMs: 220,
      };
      if (livePropsRef.current.onPlayerMove) {
        livePropsRef.current.onPlayerMove();
      }
      livePropsRef.current.onNetworkMoveReport?.(detail.x, detail.y, true);
    };
    window.addEventListener('cata_unit_knockback', onKnockback as EventListener);
    return () => window.removeEventListener('cata_unit_knockback', onKnockback as EventListener);
  }, []);

  // Active pixel heal, melee, ranged, boss/CC & link/chain/ward VFX instances with progress and theme
  const healPixelVfxRef = useRef<
    Array<{
      id: string;
      kind:
        | 'heal_single'
        | 'heal_aoe'
        | 'melee_sword_single'
        | 'melee_sword_aoe'
        | 'melee_spear_single'
        | 'melee_spear_aoe'
        | 'ranged_single'
        | 'ranged_aoe'
        | 'boss_cone'
        | 'boss_ground'
        | 'cc_imprison'
        | 'link_tether'
        | 'chain_bounce'
        | 'ward_shield'
        | 'sm_resurrection_pillar'
        | 'boss_beam_resurrect'
        | 'void_mists_veil'
        | 'sh_death_pact_beam'
        | 'full_screen_mist'
        | 'charge_afterimage';
      theme: PixelVfxTheme;
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
      /** 可选：实时追踪的源/目标单位 ID，用于连线/治疗链自动贴合移动对象 */
      fromUnitId?: string;
      toUnitId?: string;
      fromIsTerrain?: boolean;
      hitJitterX?: number;
      hitJitterY?: number;
      linkVariant?: PixelLinkVariant;
      anchorProfile?: VfxAnchorProfile;
      isChainContinuationHop?: boolean;
      startedAtMs: number;
      durationMs: number;
      loop: boolean;
      scale: number;
      groundRadiusPx?: number;
    }>
  >([]);
  const drawActivePixelVfxQueue = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      viewCam: ViewCamera,
      nowMs: number,
      is20ManMode: boolean,
      vfxScaleMult = 1,
      depthOpts?: {
        collectDepthItems?: Array<{
          depth: number;
          layerPriority?: number;
          preemptionPriority?: number;
          spawnOrder?: number;
          paint: () => void;
        }>;
        resolveDepthAt?: (wx: number, wy: number) => number;
        charScale?: number;
      }
    ) => {
      if (healPixelVfxRef.current.length === 0) return;
      const liveUnits = livePropsRef.current.units || [];
      const activeBoss = livePropsRef.current.bossUnit;
      const resolveLiveWorldPos = (
        unitId: string | undefined,
        fallbackX: number,
        fallbackY: number
      ): { x: number; y: number } => {
        if (!unitId) return { x: fallbackX, y: fallbackY };
        if (
          unitId === 'boss' ||
          unitId.startsWith('boss') ||
          (activeBoss && unitId === activeBoss.id)
        ) {
          return bossPosRef.current
            ? { x: bossPosRef.current.x, y: bossPosRef.current.y }
            : { x: fallbackX, y: fallbackY };
        }
        const u = liveUnits.find((item) => item.id === unitId);
        if (u) {
          if (u.isPlayer) return { x: playerPosRef.current.x, y: playerPosRef.current.y };
          const cp = companionPositionsRef.current[u.id];
          if (cp) return { x: cp.x, y: cp.y };
          if (u.position) return { x: u.position.x, y: u.position.y };
        }
        const add = (enemyUnitsRef.current || []).find((e) => e.id === unitId);
        if (add) {
          const cp = companionPositionsRef.current[add.id];
          if (cp) return { x: cp.x, y: cp.y };
          if (add.position) return { x: add.position.x, y: add.position.y };
        }
        return { x: fallbackX, y: fallbackY };
      };

      const remaining: typeof healPixelVfxRef.current = [];
      const activeNonGround = healPixelVfxRef.current.filter((hv) => {
        const elapsed = nowMs - hv.startedAtMs;
        if (!hv.loop && elapsed >= hv.durationMs) return false;
        remaining.push(hv);
        if (elapsed < 0) return false; // 延迟接力帧尚未到触发时间
        return hv.kind !== 'boss_ground';
      });
      const qualitySpec = resolveGraphicsQualitySpec();
      const maxActive = is20ManMode ? (qualitySpec.quality >= 50 ? 28 : 18) : qualitySpec.quality >= 50 ? 22 : 14;
      const vfxToDraw =
        activeNonGround.length > maxActive
          ? activeNonGround.slice(activeNonGround.length - maxActive)
          : activeNonGround;
      const zoomMul = viewCam.zoom && viewCam.zoom > 0 ? viewCam.zoom : 1;
      const bucketedTimeMs =
        qualitySpec.quality >= 80
          ? nowMs
          : Math.floor(nowMs / qualitySpec.vfxTimeStepMs) * qualitySpec.vfxTimeStepMs;
      const charRefScale = depthOpts?.charScale ?? getSceneCharacterScale('battle', is20ManMode);
      const battleBossScale = getSceneBossScale('battle');
      const battleMonsterScale = getSceneMonsterScale('battle');

      const resolveUnitRecord = (unitId?: string): Unit | null => {
        if (!unitId) return null;
        if (
          unitId === 'boss' ||
          unitId.startsWith('boss') ||
          (activeBoss && unitId === activeBoss.id)
        ) {
          return activeBoss ?? null;
        }
        return (
          liveUnits.find((item) => item.id === unitId) ??
          (enemyUnitsRef.current || []).find((e) => e.id === unitId) ??
          null
        );
      };

      const paintOneVfx = (
        hv: (typeof vfxToDraw)[number],
        liveFrom: { x: number; y: number },
        liveTo: { x: number; y: number },
        progBucket: number,
        isDynamicLink: boolean,
        renderPass: 'full' | 'back' | 'front' = 'full'
      ) => {
        const fromSp = worldToView(liveFrom.x, liveFrom.y, viewCam);
        const toSp = worldToView(liveTo.x, liveTo.y, viewCam);
        const fromUnit = hv.fromIsTerrain ? null : resolveUnitRecord(hv.fromUnitId);
        const toUnit = resolveUnitRecord(hv.toUnitId);
        const fromAnchor =
          !hv.fromIsTerrain && hv.fromUnitId
            ? resolveUnitVfxAnchors({
                unit: fromUnit,
                unitId: hv.fromUnitId,
                screenX: fromSp.x,
                screenY: fromSp.y,
                viewFacingRad:
                  fromUnit && typeof (fromUnit as { facingRad?: number }).facingRad === 'number'
                    ? viewRelativeFacingRad((fromUnit as { facingRad?: number }).facingRad!, viewCam)
                    : Math.atan2(toSp.y - fromSp.y, toSp.x - fromSp.x),
                zoom: zoomMul,
                charScale: charRefScale,
                bossScale: battleBossScale,
                monsterScale: battleMonsterScale,
                monsterBodyScale: fromUnit
                  ? resolveMonsterBodyScale(fromUnit.summonSpellId || fromUnit.id || '', fromUnit.name)
                  : 1,
              })
            : null;
        const toAnchor = hv.toUnitId
          ? resolveUnitVfxAnchors({
              unit: toUnit,
              unitId: hv.toUnitId,
              screenX: toSp.x,
              screenY: toSp.y,
              viewFacingRad:
                toUnit && typeof (toUnit as { facingRad?: number }).facingRad === 'number'
                  ? viewRelativeFacingRad((toUnit as { facingRad?: number }).facingRad!, viewCam)
                  : Math.PI / 2,
              zoom: zoomMul,
              charScale: charRefScale,
              bossScale: battleBossScale,
              monsterScale: battleMonsterScale,
              monsterBodyScale: toUnit
                ? resolveMonsterBodyScale(toUnit.summonSpellId || toUnit.id || '', toUnit.name)
                : 1,
            })
          : null;
        const endpoints = resolveVfxScreenEndpoints({
          kind: hv.kind,
          fallbackFrom: fromSp,
          fallbackTo: toSp,
          fromAnchor,
          toAnchor,
          fromIsTerrain: hv.fromIsTerrain,
          hitJitterX: hv.hitJitterX,
          hitJitterY: hv.hitJitterY,
          anchorProfile: hv.anchorProfile,
          isChainContinuationHop: hv.isChainContinuationHop,
        });
        const actorTierForGm: 'player' | 'boss' | 'add' =
          fromUnit?.unitKind === 'BOSS' ||
          fromUnit?.classId === 'BOSS' ||
          hv.fromUnitId === 'boss' ||
          hv.fromUnitId?.startsWith('boss')
            ? 'boss'
            : fromUnit?.unitKind === 'ADD' ||
                fromUnit?.role === 'ENEMY' ||
                hv.fromUnitId?.startsWith('add_') ||
                hv.fromUnitId?.startsWith('trash_')
              ? 'add'
              : 'player';
        const gmScaleMult = resolveGmVfxScaleMultForEntry(actorTierForGm, hv.kind);
        const isTargetWidthVfx =
          hv.kind === 'sm_resurrection_pillar' ||
          hv.kind === 'boss_beam_resurrect' ||
          hv.kind === 'heal_single' ||
          (hv.kind === 'heal_aoe' && !(typeof hv.groundRadiusPx === 'number' && hv.groundRadiusPx > 0));
        const isRadiusSizedAoe =
          (hv.kind === 'ranged_aoe' ||
            hv.kind === 'heal_aoe' ||
            hv.kind === 'melee_sword_aoe' ||
            hv.kind === 'melee_spear_aoe') &&
          typeof hv.groundRadiusPx === 'number' &&
          hv.groundRadiusPx > 0;
        const entityTierBaseScale =
          actorTierForGm === 'boss' ? charRefScale * 4 : charRefScale * 2;
        const baseEffScale =
          hv.kind === 'ranged_aoe' && isRadiusSizedAoe
            ? resolveAoeParticlePixelScale(charRefScale, zoomMul)
            : isRadiusSizedAoe
              ? Math.max(0.25, (hv.groundRadiusPx! * zoomMul) / 36)
              : hv.kind === 'heal_single' && toAnchor
                ? Math.max(0.25, toAnchor.bodyWidthPx / 26)
                : isTargetWidthVfx && toAnchor
                  ? Math.max(0.25, toAnchor.bodyWidthPx / 44)
                : isDynamicLink
                  ? Math.round(Math.min(12, Math.max(0.55, Math.max(hv.scale, entityTierBaseScale) * 0.72 * zoomMul)) * 20) / 20
                  : Math.round(Math.min(12, Math.max(0.35, Math.max(hv.scale, entityTierBaseScale) * 0.65 * zoomMul)) * 20) / 20;
        const effScale = baseEffScale * vfxScaleMult * gmScaleMult;
        // 高画质模式：绘制精细连续的投掷物/弹道飞行轨迹丝带与微粒，消除粗糙跳跃感
        if (qualitySpec.trajectoryGlowPass && hv.kind === 'ranged_single') {
          const fastT = Math.min(1, ((progBucket % 1) + 1) % 1 * 2);
          const headT = Math.min(1, fastT / 0.72);
          if (headT > 0.02 && headT < 0.995) {
            const trailColors: Record<string, [string, string]> = {
              fire: ['#ef4444', '#fed7aa'],
              frost: ['#38bdf8', '#e0f2fe'],
              nature: ['#4ade80', '#dcfce7'],
              holy: ['#facc15', '#fef9c3'],
              shadow: ['#a855f7', '#f3e8ff'],
              physical: ['#a89078', '#f5efe6'],
              defense: ['#e2e8f0', '#ffffff'],
            };
            const [outerCol, coreCol] = trailColors[hv.theme] ?? trailColors.physical;
            const segs = qualitySpec.trajectoryFineSegments;
            const tailStart = Math.max(0, headT - (0.34 + qualitySpec.normalized * 0.28));
            const dx = endpoints.to.x - endpoints.from.x;
            const dy = endpoints.to.y - endpoints.from.y;
            const arcLift = Math.min(34 * zoomMul, Math.hypot(dx, dy) * 0.14);
            const ptAt = (u: number) => ({
              x: endpoints.from.x + dx * u,
              y: endpoints.from.y + dy * u - Math.sin(u * Math.PI) * arcLift,
            });
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (let s = 0; s < segs; s++) {
              const u0 = tailStart + ((headT - tailStart) * s) / segs;
              const u1 = tailStart + ((headT - tailStart) * (s + 1)) / segs;
              const p0 = ptAt(u0);
              const p1 = ptAt(u1);
              const frac = (s + 1) / segs;
              ctx.globalAlpha = frac * (0.28 + qualitySpec.normalized * 0.34);
              ctx.strokeStyle = outerCol;
              ctx.lineWidth = Math.max(1.0, (0.8 + frac * 2.4) * Math.min(2.2, zoomMul * 0.75));
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.stroke();

              ctx.globalAlpha = frac * (0.55 + qualitySpec.normalized * 0.4);
              ctx.strokeStyle = coreCol;
              ctx.lineWidth = Math.max(0.6, (0.45 + frac * 1.15) * Math.min(2.0, zoomMul * 0.65));
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
        renderPixelVfx(ctx, {
          kind: hv.kind,
          theme: hv.theme,
          linkVariant: hv.linkVariant,
          fromX: endpoints.from.x,
          fromY: endpoints.from.y,
          toX: endpoints.to.x,
          toY: endpoints.to.y,
          progress: progBucket,
          timeMs: isDynamicLink ? nowMs : bucketedTimeMs,
          scale: effScale,
          radiusPx: isRadiusSizedAoe ? hv.groundRadiusPx! * zoomMul * gmScaleMult : undefined,
          renderPass,
        });
      };

      if (depthOpts?.collectDepthItems && depthOpts.resolveDepthAt) {
        for (const hv of vfxToDraw) {
          const elapsed = Math.max(0, nowMs - hv.startedAtMs);
          const rawProg = elapsed / Math.max(1, hv.durationMs);
          const progress = hv.loop ? rawProg % 1 : Math.min(1, rawProg);
          const isDynamicLink = hv.kind === 'chain_bounce' || hv.kind === 'link_tether';
          const isSplitWrap = isWrapAroundSplitVfxKind(hv.kind);
          const progBucket =
            qualitySpec.quality >= 80
              ? progress
              : isDynamicLink
                ? Math.round(progress * Math.max(16, qualitySpec.vfxProgressBuckets)) /
                  Math.max(16, qualitySpec.vfxProgressBuckets)
                : Math.round(progress * qualitySpec.vfxProgressBuckets) /
                  qualitySpec.vfxProgressBuckets;
          const liveFrom =
            isDynamicLink || hv.kind === 'ranged_single' || isSplitWrap
              ? resolveLiveWorldPos(hv.fromUnitId, hv.fromX, hv.fromY)
              : { x: hv.fromX, y: hv.fromY };
          const liveTo =
            isDynamicLink || hv.kind === 'heal_single' || isSplitWrap
              ? resolveLiveWorldPos(hv.toUnitId, hv.toX, hv.toY)
              : { x: hv.toX, y: hv.toY };

          if (isSplitWrap) {
            // 横扫 / 旋风按锚点物深度拆分为两层：后半圈在锚点物背后（被角色遮挡），前半圈在锚点物前方
            const anchorWorld = hv.kind === 'melee_spear_aoe' ? liveFrom : liveTo;
            const anchorDepth = depthOpts.resolveDepthAt(anchorWorld.x, anchorWorld.y);
            depthOpts.collectDepthItems.push({
              depth: anchorDepth - 0.02,
              layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
              preemptionPriority: RENDER_PREEMPTION_PRIORITY.TERRAIN,
              spawnOrder: hv.startedAtMs,
              paint: () => {
                enterScreenSpaceFromIso(ctx, viewCam);
                ctx.save();
                paintOneVfx(hv, liveFrom, liveTo, progBucket, isDynamicLink, 'back');
                ctx.restore();
                ctx.restore();
              },
            });
            depthOpts.collectDepthItems.push({
              depth: anchorDepth + 0.02,
              layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
              preemptionPriority: RENDER_PREEMPTION_PRIORITY.VFX_LIGHT,
              spawnOrder: hv.startedAtMs + 0.5,
              paint: () => {
                enterScreenSpaceFromIso(ctx, viewCam);
                ctx.save();
                paintOneVfx(hv, liveFrom, liveTo, progBucket, isDynamicLink, 'front');
                ctx.restore();
                ctx.restore();
              },
            });
            continue;
          }

          const vfxDepth = resolveCombatVfxDepth({
            kind: hv.kind,
            fromX: liveFrom.x,
            fromY: liveFrom.y,
            toX: liveTo.x,
            toY: liveTo.y,
            progress: progBucket,
            depthAt: depthOpts.resolveDepthAt,
          });
          depthOpts.collectDepthItems.push({
            depth: vfxDepth,
            layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
            preemptionPriority:
              hv.kind === 'ranged_single'
                ? RENDER_PREEMPTION_PRIORITY.PROJECTILE
                : RENDER_PREEMPTION_PRIORITY.VFX_LIGHT,
            spawnOrder: hv.startedAtMs,
            paint: () => {
              enterScreenSpaceFromIso(ctx, viewCam);
              ctx.save();
              paintOneVfx(hv, liveFrom, liveTo, progBucket, isDynamicLink, 'full');
              ctx.restore();
              ctx.restore();
            },
          });
        }
        healPixelVfxRef.current = remaining;
        return;
      }

      enterScreenSpaceFromIso(ctx, viewCam);
      for (const hv of vfxToDraw) {
        const elapsed = Math.max(0, nowMs - hv.startedAtMs);
        const rawProg = elapsed / Math.max(1, hv.durationMs);
        const progress = hv.loop ? rawProg % 1 : Math.min(1, rawProg);
        const isDynamicLink = hv.kind === 'chain_bounce' || hv.kind === 'link_tether';
        const progBucket =
          qualitySpec.quality >= 80
            ? progress
            : isDynamicLink
              ? Math.round(progress * Math.max(16, qualitySpec.vfxProgressBuckets)) /
                Math.max(16, qualitySpec.vfxProgressBuckets)
              : Math.round(progress * qualitySpec.vfxProgressBuckets) /
                qualitySpec.vfxProgressBuckets;
        const liveFrom =
          isDynamicLink || hv.kind === 'ranged_single'
            ? resolveLiveWorldPos(hv.fromUnitId, hv.fromX, hv.fromY)
            : { x: hv.fromX, y: hv.fromY };
        const liveTo =
          isDynamicLink || hv.kind === 'heal_single'
            ? resolveLiveWorldPos(hv.toUnitId, hv.toX, hv.toY)
            : { x: hv.toX, y: hv.toY };
        ctx.save();
        paintOneVfx(hv, liveFrom, liveTo, progBucket, isDynamicLink);
        ctx.restore();
      }
      ctx.restore();
      healPixelVfxRef.current = remaining;
    },
    []
  );
  const seenSelfHealFctIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!floatingTexts || floatingTexts.length === 0) return;
    const storeState = useGameStore.getState();
    const selfId = storeState.playerUnitId;
    if (!selfId) return;
    const seen = seenSelfHealFctIdsRef.current;
    let shouldPlay = false;
    for (const fct of floatingTexts) {
      if (seen.has(fct.id)) continue;
      seen.add(fct.id);
      if (fct.category === 'HEAL' && (fct.targetId === selfId || fct.isToPlayer)) {
        shouldPlay = true;
      }
    }
    if (seen.size > 400) {
      seen.clear();
      for (const fct of floatingTexts) seen.add(fct.id);
    }
    if (shouldPlay) {
      playCombatSfx({
        kind: 'heal',
        school: 'nature',
        role: 'self',
        actorId: `recv_heal_${selfId}`,
      });
    }
  }, [floatingTexts]);

  // Keyboard listeners for WASD & Arrow Keys (Alt+1~5 / Tab hostile targeting live in App)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Escape') {
        if (groundTargetState) {
          e.preventDefault();
          e.stopPropagation();
          if (onCancelGroundTarget) onCancelGroundTarget();
          return;
        }
        if (onCancelCast) {
          e.preventDefault();
          e.stopPropagation();
          onCancelCast();
          return;
        }
      }

      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysPressedRef.current.add(key);
        // Pressing WASD turns off auto-pathfinding and click-to-move in combat (maze is always auto-nav)
        if (runPhaseRef.current !== 'TRAVEL_RECOVERY') {
          setAutoNav(false);
          clickTargetRef.current = null;
          if (onPlayerMove) onPlayerMove();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressedRef.current.delete(key);
    };

    const handleBlur = () => {
      keysPressedRef.current.clear();
      isMouseChordMovingRef.current = false;
      isRmbHeldRef.current = false;
      isLmbHeldRef.current = false;
      orbitDragRef.current = null;
    };

    const handleWindowMouseDown = (e: MouseEvent) => {
      // Top-down: RMB cancels ground target. ISO uses canvas pointer handlers instead.
      if (e.button === 2 && groundTargetState && !isIsoViewAllowed()) {
        if (onCancelGroundTarget) onCancelGroundTarget();
      }
    };

    const handleWindowMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        isLmbHeldRef.current = false;
        if (isMouseChordMovingRef.current) {
          isMouseChordMovingRef.current = false;
          lastChordMoveEndMsRef.current = Date.now();
          suppressNextClickRef.current = true;
        }
      } else if (e.button === 2) {
        isRmbHeldRef.current = false;
        if (isMouseChordMovingRef.current) {
          isMouseChordMovingRef.current = false;
          lastChordMoveEndMsRef.current = Date.now();
          suppressNextClickRef.current = true;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('mousedown', handleWindowMouseDown);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('mousedown', handleWindowMouseDown);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [units, onSelectUnit, groundTargetState, onCancelGroundTarget]);

  const updatePointerView = (clientX: number, clientY: number, buttons?: number) => {
    // Store WORLD coords so reticle/logic stay correct under ISO view transform
    mouseCanvasPosRef.current = clientToWorld(clientX, clientY);
    const drag = orbitDragRef.current;
    const rmbHeld = drag?.active || isRmbHeldRef.current || ((buttons ?? 0) & 2) !== 0;
    const lmbHeld = isLmbHeldRef.current || ((buttons ?? 0) & 1) !== 0;

    if (isIsoViewAllowed()) {
      if (rmbHeld && lmbHeld) {
        if (!isMouseChordMovingRef.current) {
          isMouseChordMovingRef.current = true;
          suppressNextClickRef.current = true;
          if (drag) drag.movedPx = Math.max(drag.movedPx, 999);
          setAutoNav(false);
          clickTargetRef.current = null;
          if (onPlayerMove) onPlayerMove();
        }
      } else if (isMouseChordMovingRef.current && (!rmbHeld || !lmbHeld)) {
        isMouseChordMovingRef.current = false;
        lastChordMoveEndMsRef.current = Date.now();
        suppressNextClickRef.current = true;
      }

      if (rmbHeld && drag) {
        const isMaze = runPhaseRef.current === 'TRAVEL_RECOVERY';
        const dx = clientX - drag.startClientX;
        const dy = clientY - drag.startClientY;
        drag.movedPx = Math.max(drag.movedPx, Math.hypot(dx, dy));
        // Horizontal → yaw; vertical → pitch (20°↔90°). Sens from prefs (±50% of 1.0).
        const orbitSens = displayPrefsRef.current.isoOrbitSensitivity || 1;
        const pitchSens = displayPrefsRef.current.isoPitchSensitivity || 1;
        // Drag right → yaw positive (mirrored from prior sign)
        const nextYaw =
          drag.yawAtStart + dx * orbitRadiansPerPixel(ISO_ORBIT_PX_PER_TURN) * orbitSens;
        const nextPitch = pitchDegFromOrbitDrag(
          drag.pitchDegAtStart,
          dy * pitchSens,
          undefined,
          isGmModeRef.current
        );
        if (isMaze) {
          mazeYawRadRef.current = nextYaw;
          mazePitchDegRef.current = nextPitch;
        } else {
          bossYawRadRef.current = nextYaw;
          bossPitchDegRef.current = nextPitch;
        }
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    updatePointerView(e.clientX, e.clientY, e.buttons);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    updatePointerView(e.clientX, e.clientY, e.buttons);
  };

  const handleCanvasMouseLeave = () => {
    mouseCanvasPosRef.current = null;
  };

  // Mouse wheel zooms the view camera independently for maze vs boss room and persists
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Wheel up (deltaY < 0) → zoom in; wheel down → zoom out
      const dir = e.deltaY < 0 ? 1 : e.deltaY > 0 ? -1 : 0;
      if (!dir) return;
      const isMaze = runPhaseRef.current === 'TRAVEL_RECOVERY';
      const bounds = resolveActiveZoomBounds(
        isMaze,
        isGmModeRef.current,
        dungeonTierRef.current === '20man'
      );
      const curZoom = isMaze ? mazeZoomRef.current : bossZoomRef.current;
      const z = Math.min(
        bounds.maxZoom,
        Math.max(bounds.minZoom, curZoom + dir * bounds.step)
      );
      if (isMaze) {
        mazeZoomRef.current = z;
      } else {
        bossZoomRef.current = z;
        bossZoomRatioRef.current = zoomToRatio(z, bounds);
      }
      saveActiveCamera();
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  const handleCanvasContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // Always absorb right-click so the browser context menu never appears over combat.
    e.preventDefault();
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) {
      isRmbHeldRef.current = true;
      e.preventDefault();
      if (!isIsoViewAllowed()) {
        // Top-down / maze: right-click still cancels ground targeting (no orbit)
        if (groundTargetState && onCancelGroundTarget) onCancelGroundTarget();
        return;
      }
      const isMaze = runPhaseRef.current === 'TRAVEL_RECOVERY';
      orbitDragRef.current = {
        active: true,
        startClientX: e.clientX,
        startClientY: e.clientY,
        yawAtStart: isMaze ? mazeYawRadRef.current : bossYawRadRef.current,
        pitchDegAtStart: isMaze ? mazePitchDegRef.current : bossPitchDegRef.current,
        movedPx: 0,
      };
      try {
        (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
      } catch {}

      // If LMB is already down when RMB is pressed (or buttons has LMB):
      if (isIsoViewAllowed() && (isLmbHeldRef.current || (e.buttons & 1) !== 0)) {
        if (runPhaseRef.current !== 'TRAVEL_RECOVERY') {
          isMouseChordMovingRef.current = true;
          setAutoNav(false);
          clickTargetRef.current = null;
          if (onPlayerMove) onPlayerMove();
        }
        suppressNextClickRef.current = true;
        orbitDragRef.current.movedPx = 999;
      }
      return;
    }

    if (e.button === 0) {
      isLmbHeldRef.current = true;
      const rmbHeld = isRmbHeldRef.current || orbitDragRef.current?.active || (e.buttons & 2) !== 0;
      if (isIsoViewAllowed() && rmbHeld) {
        if (runPhaseRef.current !== 'TRAVEL_RECOVERY') {
          isMouseChordMovingRef.current = true;
          setAutoNav(false);
          clickTargetRef.current = null;
          if (onPlayerMove) onPlayerMove();
        }
        suppressNextClickRef.current = true;
        if (orbitDragRef.current) {
          orbitDragRef.current.movedPx = Math.max(orbitDragRef.current.movedPx, 999);
        }
        e.preventDefault();
        return;
      }
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 0) {
      isLmbHeldRef.current = false;
      if (isMouseChordMovingRef.current) {
        isMouseChordMovingRef.current = false;
        lastChordMoveEndMsRef.current = Date.now();
        suppressNextClickRef.current = true;
        e.preventDefault();
      }
      return;
    }

    if (e.button === 2) {
      isRmbHeldRef.current = false;
      if (isMouseChordMovingRef.current) {
        isMouseChordMovingRef.current = false;
        lastChordMoveEndMsRef.current = Date.now();
        suppressNextClickRef.current = true;
      }
      const drag = orbitDragRef.current;
      orbitDragRef.current = null;
      if (drag && drag.movedPx >= 8) {
        saveActiveCamera();
      }
      try {
        (e.currentTarget as HTMLCanvasElement).releasePointerCapture(e.pointerId);
      } catch {}
      // Short click with almost no drag → cancel ground target (ISO & top-down via other path)
      if (
        isIsoViewAllowed() &&
        groundTargetState &&
        onCancelGroundTarget &&
        (!drag || drag.movedPx < 8)
      ) {
        onCancelGroundTarget();
      }
      return;
    }
  };

  // Single-click on canvas (Map Interaction):
  // - Click on unit or boss: directly select/target that unit
  // - Click on empty ground: navigate/walk player to clicked position
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (suppressNextClickRef.current || Date.now() - lastChordMoveEndMsRef.current < 250) {
      suppressNextClickRef.current = false;
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x: clickX, y: clickY } = clientToWorld(e.clientX, e.clientY);

    // 0. Ground Target Placement Confirmation
    if (groundTargetState) {
      const pPos = playerPosRef.current;
      const inCanvas = clickX >= 30 && clickX <= LOGICAL_CANVAS_W - 30 && clickY >= 30 && clickY <= LOGICAL_CANVAS_H - 30;
      const dist = Math.hypot(clickX - pPos.x, clickY - pPos.y);
      const isAllowed = inCanvas && dist <= groundTargetState.maxRange;
      if (isAllowed) {
        if (onConfirmGroundTarget) {
          onConfirmGroundTarget(groundTargetState.slotIdx, groundTargetState.spellId, clickX, clickY);
        }
      }
      return;
    }

    const handleSelectOrFocus = (id: string) => {
      if (e.shiftKey) {
        if (onSetFocus) onSetFocus(id);
      } else {
        onSelectUnit(id);
      }
    };

    // 1. 优先按渲染纸娃娃的像素透明度由近到远（视角前→后）检测：
    //    若点击落在前方角色纸娃娃的透明区域，自动穿透继续往后视角选中后方角色
    const canvasRect = canvas.getBoundingClientRect();
    const clickScreenX =
      canvasRect.width > 0
        ? ((e.clientX - canvasRect.left) * LOGICAL_CANVAS_W) / canvasRect.width
        : 0;
    const clickScreenY =
      canvasRect.height > 0
        ? ((e.clientY - canvasRect.top) * LOGICAL_CANVAS_H) / canvasRect.height
        : 0;
    const capturedIds = new Set<string>();
    for (const rec of renderedUnitHitRecordsRef.current) {
      capturedIds.add(rec.unitId);
    }
    const alphaHitId = pickUnitBySpriteAlpha(
      renderedUnitHitRecordsRef.current,
      clickScreenX,
      clickScreenY,
      {
        canSelect: (id) => {
          const u = unitsByIdRef.current.get(id);
          if (u && isTotemUnit(u)) return false;
          if (bossUnit && id === bossUnit.id) {
            return Boolean((bossUnit.alive ?? bossUnit.isAlive) && runPhase !== 'TRAVEL_RECOVERY');
          }
          if (u && u.role === 'ENEMY') {
            return Boolean((u.alive ?? u.isAlive) && u.hp > 0 && runPhase !== 'TRAVEL_RECOVERY');
          }
          return true;
        },
      }
    );
    if (alphaHitId) {
      handleSelectOrFocus(alphaHitId);
      clickTargetRef.current = null;
      return;
    }

    const viewCam = getViewCamera(LOGICAL_CANVAS_W, LOGICAL_CANVAS_H);
    const isOpaqueHit = (
      unitId: string,
      worldPos: { x: number; y: number },
      baseRadius: number,
      scaleMult = 1
    ): boolean => {
      // 已有纸娃娃像素记录但上述透明度检测未命中，说明点击落在透明区域 → 不得误选该角色
      if (capturedIds.has(unitId)) return false;
      const sp = worldToView(worldPos.x, worldPos.y, viewCam);
      const clickSp = worldToView(clickX, clickY, viewCam);
      const zoom = viewCam.zoom && viewCam.zoom > 0 ? viewCam.zoom : 1;
      const effScale = zoom * scaleMult;
      const localX = (clickSp.x - sp.x) / Math.max(0.01, effScale);
      const localY = (clickSp.y - sp.y) / Math.max(0.01, effScale);
      if (Math.hypot(localX, localY) > baseRadius) return false;
      const u = unitsByIdRef.current.get(unitId);
      if (!u) return true;
      const alive = (u.isAlive ?? u.alive) && u.hp > 0;
      if (!alive) return true;
      // 半透明灵体/隐身类角色若点击落在较外缘透明/稀薄区域，跳过并继续往后找不透明角色
      const alpha = typeof (u as { alpha?: number }).alpha === 'number' ? (u as { alpha?: number }).alpha! : 1;
      if (alpha < 0.35) return false;
      if (u.isPet && (u.name.includes('水') || u.name.includes('Water'))) {
        return Math.hypot(localX, localY + 6) <= 10;
      }
      return true;
    };

    type ClickCandidate = { id: string; depth: number; dist: number; hitRadius: number };
    const candidates: ClickCandidate[] = [];

    const is20MHit = dungeonTier === '20man';
    const mazeClickComp =
      runPhase === 'TRAVEL_RECOVERY'
        ? MAZE_BASELINE_ZOOM / getMazeBaseZoom(viewCam.mode, is20MHit)
        : 1;
    const hitCharScale =
      getSceneCharacterScale(runPhase === 'TRAVEL_RECOVERY' ? 'maze' : 'battle', is20MHit) *
      mazeClickComp;

    if (bossUnit && (bossUnit.alive ?? bossUnit.isAlive) && runPhase !== 'TRAVEL_RECOVERY') {
      const bp = bossPosRef.current;
      const dist = Math.hypot(clickX - bp.x, clickY - bp.y);
      if (dist <= 65 && isOpaqueHit(bossUnit.id, bp, 65, getSceneBossScale('battle'))) {
        candidates.push({
          id: bossUnit.id,
          depth: viewDepthKey(bp.x, bp.y, viewCam),
          dist,
          hitRadius: 65,
        });
      }
    }

    if (runPhase !== 'TRAVEL_RECOVERY') {
      for (const add of enemyUnitsRef.current) {
        if (bossUnit && add.id === bossUnit.id) continue;
        if (!(add.alive ?? add.isAlive) || add.hp <= 0) continue;
        const addPos = companionPositionsRef.current[add.id] || add.position;
        if (!addPos) continue;
        const dist = Math.hypot(clickX - addPos.x, clickY - addPos.y);
        if (dist <= 34 && isOpaqueHit(add.id, addPos, 34, getSceneMonsterScale('battle'))) {
          candidates.push({
            id: add.id,
            depth: viewDepthKey(addPos.x, addPos.y, viewCam),
            dist,
            hitRadius: 34,
          });
        }
      }
    }

    const pp = playerPosRef.current;
    const pUnit = units.find(u => u.isPlayer);
    if (pUnit) {
      const dist = Math.hypot(clickX - pp.x, clickY - pp.y);
      if (dist <= 32 && isOpaqueHit(pUnit.id, pp, 32, hitCharScale)) {
        candidates.push({
          id: pUnit.id,
          depth: viewDepthKey(pp.x, pp.y, viewCam),
          dist,
          hitRadius: 32,
        });
      }
    }

    for (const u of units) {
      if (u.isPlayer || isTotemUnit(u)) continue;
      const pos = companionPositionsRef.current[u.id] || u.position;
      if (!pos) continue;
      const dist = Math.hypot(clickX - pos.x, clickY - pos.y);
      if (dist <= 28 && isOpaqueHit(u.id, pos, 28, hitCharScale)) {
        candidates.push({
          id: u.id,
          depth: viewDepthKey(pos.x, pos.y, viewCam),
          dist,
          hitRadius: 28,
        });
      }
    }

    if (candidates.length > 0) {
      // 按视角深度由近到远排序（depth 越大越靠前/越靠屏幕下方，优先选中最上层角色）
      candidates.sort((a, b) => b.depth - a.depth || a.dist - b.dist);
      handleSelectOrFocus(candidates[0].id);
      clickTargetRef.current = null;
      return;
    }

    // Click-to-move is disabled inside all dungeon phases (use WASD / chord move in combat; auto-march in maze)
  };

  // Double-click on canvas: Select unit or Boss
  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x: clickX, y: clickY } = clientToWorld(e.clientX, e.clientY);

    const handleSelectOrFocus = (id: string) => {
      if (e.shiftKey) {
        if (onSetFocus) onSetFocus(id);
      } else {
        onSelectUnit(id);
      }
    };

    const canvasRect = canvas.getBoundingClientRect();
    const clickScreenX =
      canvasRect.width > 0
        ? ((e.clientX - canvasRect.left) * LOGICAL_CANVAS_W) / canvasRect.width
        : 0;
    const clickScreenY =
      canvasRect.height > 0
        ? ((e.clientY - canvasRect.top) * LOGICAL_CANVAS_H) / canvasRect.height
        : 0;
    const capturedIds = new Set<string>();
    for (const rec of renderedUnitHitRecordsRef.current) {
      capturedIds.add(rec.unitId);
    }
    const alphaHitId = pickUnitBySpriteAlpha(
      renderedUnitHitRecordsRef.current,
      clickScreenX,
      clickScreenY,
      {
        canSelect: (id) => {
          const u = unitsByIdRef.current.get(id);
          if (u && isTotemUnit(u)) return false;
          if (bossUnit && id === bossUnit.id) {
            return Boolean((bossUnit.alive ?? bossUnit.isAlive) && runPhase !== 'TRAVEL_RECOVERY');
          }
          if (u && u.role === 'ENEMY') {
            return Boolean((u.alive ?? u.isAlive) && u.hp > 0 && runPhase !== 'TRAVEL_RECOVERY');
          }
          return true;
        },
      }
    );
    if (alphaHitId) {
      handleSelectOrFocus(alphaHitId);
      return;
    }

    const viewCam = getViewCamera(LOGICAL_CANVAS_W, LOGICAL_CANVAS_H);
    type DoubleClickCandidate = { id: string; depth: number; dist: number };
    const candidates: DoubleClickCandidate[] = [];

    // 1. Double click on Boss (仅对未采集到纸娃娃像素记录的模型兜底)
    if (
      bossUnit &&
      !capturedIds.has(bossUnit.id) &&
      (bossUnit.alive ?? bossUnit.isAlive) &&
      runPhase !== 'TRAVEL_RECOVERY'
    ) {
      const bp = bossPosRef.current;
      const dist = Math.hypot(clickX - bp.x, clickY - bp.y);
      if (dist <= 65) {
        candidates.push({ id: bossUnit.id, depth: viewDepthKey(bp.x, bp.y, viewCam), dist });
      }
    }

    // 1.5 Double click on Summoned Add
    if (runPhase !== 'TRAVEL_RECOVERY') {
      for (const add of enemyUnitsRef.current) {
        if (bossUnit && add.id === bossUnit.id) continue;
        if (capturedIds.has(add.id)) continue;
        if (!(add.alive ?? add.isAlive) || add.hp <= 0) continue;
        const addPos = companionPositionsRef.current[add.id] || add.position;
        if (!addPos) continue;
        const dist = Math.hypot(clickX - addPos.x, clickY - addPos.y);
        if (dist <= 34) {
          candidates.push({ id: add.id, depth: viewDepthKey(addPos.x, addPos.y, viewCam), dist });
        }
      }
    }

    // 2. Double click on Player
    const pp = playerPosRef.current;
    const pUnit = units.find(u => u.isPlayer);
    if (pUnit && !capturedIds.has(pUnit.id)) {
      const dist = Math.hypot(clickX - pp.x, clickY - pp.y);
      if (dist <= 35) {
        candidates.push({ id: pUnit.id, depth: viewDepthKey(pp.x, pp.y, viewCam), dist });
      }
    }

    // 3. Double click on AI Companions (图腾单位不可选)
    for (const u of units) {
      if (u.isPlayer || isTotemUnit(u) || capturedIds.has(u.id)) continue;
      const pos = companionPositionsRef.current[u.id] || u.position;
      if (!pos) continue;
      const dist = Math.hypot(clickX - pos.x, clickY - pos.y);
      if (dist <= 30) {
        candidates.push({ id: u.id, depth: viewDepthKey(pos.x, pos.y, viewCam), dist });
      }
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => b.depth - a.depth || a.dist - b.dist);
      handleSelectOrFocus(candidates[0].id);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let tickCount = 0;
    const SPRITE_ANIM_FPS = 12;
    const SPRITE_ANIM_STEP_MS = 1000 / SPRITE_ANIM_FPS;
    let spriteAnimAccumMs = 0;
    let lastSpriteFramePerfMs = performance.now();
    let lastRafAtPerfMs = performance.now();
    let lastRenderEndPerfMs = lastRafAtPerfMs;
    let windowMaxFrameMs = 0;
    let lastTelemetryPushMs = 0;
    let cachedLinkBeams: ReturnType<typeof resolveBossLinkBeams> = [];
    let lastLinkBeamsComputeAtMs = -Infinity;
    let resonanceCrystalHalfRingDrawCount = 0;
    let bossRoomFightMsAcc = 0;
    let prevBossRoomPhase: string | null = null;

function recordResonanceCrystalHalfRingDraw(): number {
  resonanceCrystalHalfRingDrawCount += 1;
  return resonanceCrystalHalfRingDrawCount;
}

const persistentGeneralRingCache = new Map<string, HTMLCanvasElement>();
    const cachedUnitDepthById = new Map<string, { x: number; y: number; mode: string; yaw: number; pitch: number; depth: number }>();
    const WINDOW_5S_MS = 5000;
    type TimingSample5s = {
      atPerfMs: number;
      frameGapMs: number;
      rafWaitMs: number;
      renderMs: number;
      gapOutsideRenderMs: number;
      tickAndSyncMs: number;
      spriteBuildMs: number;
      spriteDrawMs: number;
      vfxAndRingsMs: number;
      ringsAndGroundMs: number;
      linksAndBuffMs: number;
      beamsOnlyMs: number;
      buffTextOnlyMs: number;
      hpBarsOnlyMs: number;
      pixelVfxOnlyMs: number;
      ccImprisonOnlyMs: number;
      aiAndMoveMs: number;
      spritesAndCamMs: number;
      sctMs: number;
    };
    const samples5s: TimingSample5s[] = [];
    const warmupBudget = dungeonTierRef.current === '20man' ? 24 : 10;
    const warmupRunner = warmUpClassPixelSprites({
      actions: ['idle', 'move'],
      maxPerFrame: warmupBudget,
    });

    // Reset maze trash when: lobby/summary, new travel segment (wipe retry / next boss / first enter), or tier/boss change
    const prevPhaseForTrash = lastPhaseForTrashResetRef.current;
    lastPhaseForTrashResetRef.current = runPhase;
    const enteringTravel =
      runPhase === 'TRAVEL_RECOVERY' && prevPhaseForTrash !== 'TRAVEL_RECOVERY';
    if (
      runPhase === 'LOBBY' ||
      runPhase === 'SUMMARY' ||
      enteringTravel ||
      dungeonTier !== lastDungeonTierRef.current ||
      targetBossName !== lastTargetBossRef.current
    ) {
      lastDungeonTierRef.current = dungeonTier;
      lastTargetBossRef.current = targetBossName;
      trashMobsRef.current = initTrashMobs();
      isEncounteringRef.current = false;
      currentEncounterPackRef.current = 0;
      encounterTimerMsRef.current = 0;
      packClearedAtElapsedRef.current = { 1: null, 2: null, 3: null };
      mazeLeadDistRef.current = 0;
      lastTravelElapsedRef.current = 0;
      mazeDpsAccMsRef.current = 0;
      mazeDpsNextMsRef.current = 50;
      mazeRetaliateAccMsRef.current = 0;
      mazeHealAccMsRef.current = 0;
      const startWp = (mazeLayoutRef.current || refreshMazeLayout()).waypoints[0] || { x: 60, y: 80 };
      playerPosRef.current = { x: startWp.x, y: startWp.y };
      companionPositionsRef.current = {};
      companionFidgetRef.current = {};
      aoeRingsRef.current = [];
      classAoePulsesRef.current = createClassAoePulseState();
      hitFxRef.current = createHitFxState();
      pendingAoeActionsRef.current = [];
    }

    const render = () => {
      tickCount++;
      frameSpriteBuildAccMs = 0;
      frameSpriteDrawAccMs = 0;
      const nowFramePerf = performance.now();
      const rawRafGapMs = Math.max(0, nowFramePerf - lastRafAtPerfMs);
      const rawWaitGapMs = Math.max(0, nowFramePerf - lastRenderEndPerfMs);
      lastRafAtPerfMs = nowFramePerf;
      if (rawRafGapMs > 0 && rawRafGapMs < 2000 && rawRafGapMs > windowMaxFrameMs) {
        windowMaxFrameMs = rawRafGapMs;
      }
      const rawFrameDeltaMs = Math.min(250, Math.max(0, nowFramePerf - lastSpriteFramePerfMs));
      lastSpriteFramePerfMs = nowFramePerf;
      spriteAnimAccumMs += rawFrameDeltaMs;
      while (spriteAnimAccumMs >= SPRITE_ANIM_STEP_MS) {
        spriteAnimAccumMs -= SPRITE_ANIM_STEP_MS;
        spriteAnimTimeMsRef.current += 100;
      }
      if (warmupRunner.total > 0) {
        warmupRunner.warmUpStep(warmupBudget);
      }
      const {
        units,
        bossUnit,
        bossTargetId,
        groundEffects,
        floatingTexts,
        screenShake,
        selectedUnitId,
        focusTargetId,
        onPlayerMove,
        onCancelCast,
        onApproachComplete,
        onFastForwardTravel,
        revivingUnitId,
        reviveProgress,
        autoApproachTarget,
        onApproachTargetReached,
        isCorpseRunning,
        corpseRunRemainingMs,
        groundTargetState,
        syncRemotePositions,
        onNetworkMoveReport,
      } = livePropsRef.current;
      const prefs = displayPrefsRef.current;
      // HiDPI 超采样画布后备缓冲：逻辑坐标系维持 780x360，物理像素按 DPR 提升至 2.0x~2.5x，消除缩放下角色像素过粗
      const baseDpr = typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) ? window.devicePixelRatio : 1;
      const targetDpr = Math.max(2.0, Math.min(2.5, baseDpr));
      const backingW = Math.round(LOGICAL_CANVAS_W * targetDpr);
      const backingH = Math.round(LOGICAL_CANVAS_H * targetDpr);
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }
      ctx.setTransform(targetDpr, 0, 0, targetDpr, 0, 0);
      const width = LOGICAL_CANVAS_W;
      const height = LOGICAL_CANVAS_H;
      const localPlayerId = units.find((u) => u.isPlayer)?.id ?? null;
      const hitFxFilter = {
        showFriendlyProjectiles: prefs.showFriendlyProjectiles,
        showFriendlySlash: prefs.showFriendlySlash,
        showEnemyProjectiles: prefs.showEnemyProjectiles,
        showEnemySlash: prefs.showEnemySlash,
      };
      const showAoeTone = (tone: string) => {
        if (tone === 'HEAL') return prefs.showHealTerrain;
        if (tone === 'FRIENDLY') return prefs.showBuffTerrain;
        return prefs.showDamageTerrain;
      };

      if (runPhase === 'BOSS_COMBAT') {
        if (prevBossRoomPhase !== 'BOSS_COMBAT') {
          bossRoomFightMsAcc = 0;
        } else {
          bossRoomFightMsAcc += rawFrameDeltaMs;
        }
      } else {
        bossRoomFightMsAcc = 0;
      }
      prevBossRoomPhase = runPhase;
      combatCanvasDebugTelemetry.bossRoomFightMs = Math.round(bossRoomFightMsAcc);

      // Entering PULL_APPROACH: always reset march clock (skip-travel can bypass TRAVEL frames)
      if (runPhase === 'PULL_APPROACH' && prevCanvasPhaseRef.current !== 'PULL_APPROACH') {
        approachElapsedRef.current = 0;
        approachPullFiredRef.current = false;
        approachStartPositionsRef.current = {};
        onNetworkMoveReport?.(playerPosRef.current.x, playerPosRef.current.y, true);
      }
      if (runPhase === 'BOSS_COMBAT' && prevCanvasPhaseRef.current !== 'BOSS_COMBAT') {
        onNetworkMoveReport?.(playerPosRef.current.x, playerPosRef.current.y, true);
      }
      if (runPhase === 'TRAVEL_RECOVERY' && prevCanvasPhaseRef.current !== 'TRAVEL_RECOVERY') {
        portalEnterFiredRef.current = false;
      }
      prevCanvasPhaseRef.current = runPhase;

      // Reset boss position if new boss spawned or during staging approach
      if (bossUnit?.id && bossUnit.id !== lastBossIdRef.current) {
        lastBossIdRef.current = bossUnit.id;
        bossPosRef.current = { x: 500, y: 180 };
        if (bossUnit.position) {
          bossUnit.position.x = 500;
          bossUnit.position.y = 180;
        }
      }
      if (runPhase === 'PULL_APPROACH') {
        // Keep boss planted on the right of the room during entry (visible, not missing)
        bossPosRef.current = { x: 500, y: 180 };
        if (bossUnit?.position) {
          bossUnit.position.x = 500;
          bossUnit.position.y = 180;
        }
      }

      ctx.save();

      // Screen Shake on crit
      if (screenShake) {
        const shakeX = (Math.random() - 0.5) * 6;
        const shakeY = (Math.random() - 0.5) * 6;
        ctx.translate(shakeX, shakeY);
      }

      // Arena floor is drawn in world space under the view transform (yaw/pitch).
      // Maze ambience stays screen-fixed (TOPDOWN-locked). Pivot = player feet in ISO.
      const viewCam = getViewCamera(width, height);

      // Check dead members in party
      const deadMembers = units.filter(u => (!u.alive && !u.isAlive) || u.hp <= 0);
      const hasDeadMembers = deadMembers.length > 0;

      // ── Process Player Movement: WASD Hold / Click-to-Move / Maze Auto-Pathfinding ──
      const keys = keysPressedRef.current;
      let moveX = 0;
      let moveY = 0;
      const isChordMove =
        runPhase !== 'TRAVEL_RECOVERY' && isIsoViewAllowed() && isMouseChordMovingRef.current;
      if (runPhase !== 'TRAVEL_RECOVERY') {
        if (keys.has('w') || keys.has('arrowup') || isChordMove) moveY -= 1;
        if (keys.has('s') || keys.has('arrowdown')) moveY += 1;
        if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
        if (keys.has('d') || keys.has('arrowright')) moveX += 1;
      }

      // Lock movement if dead, stunned/rooted (moveSpeedMod === 0), or if in travel phase with dead members waiting for resurrection
      const pUnit = units.find(u => u.isPlayer);
      const isPlayerAlive = !!(pUnit && (pUnit.isAlive ?? pUnit.alive) && pUnit.hp > 0);
      const moveSpeedMult = getUnitMoveSpeedMultiplier(pUnit);
      const canMove = !(runPhase === 'TRAVEL_RECOVERY' && hasDeadMembers) && isPlayerAlive && moveSpeedMult > 0;
      if (moveSpeedMult <= 0 && (moveX !== 0 || moveY !== 0)) {
        clickTargetRef.current = null;
      }

      // ── Dungeon Labyrinth Corridors (Different Mazes per Dungeon Tier) ──
      const is20Man = dungeonTierRef.current === '20man';
      /** 20 人本战斗：人物 / 小怪精灵统一 70% 体积；所有模型整体缩小 50% */
      const combatSpriteScale = is20Man ? 0.7 : 1;
      {
        const hitCheckNowMs = Date.now();
        const sampleHeavyHit = (unit: Unit | null | undefined) => {
          if (!unit) return;
          const prevHp = prevHpByUnitIdRef.current.get(unit.id);
          if (unit.hp <= 0 || !(unit.isAlive ?? unit.alive)) {
            unitHitUntilRef.current.delete(unit.id);
            unitCastUntilRef.current.delete(unit.id);
            prevHpByUnitIdRef.current.set(unit.id, unit.hp);
            return;
          }
          if (typeof prevHp === 'number' && unit.hp < prevHp) {
            const dmg = prevHp - unit.hp;
            if (isHeavyHitDamage(dmg, unit.maxHp, prevHp)) {
              unitHitUntilRef.current.set(unit.id, hitCheckNowMs + HEAVY_HIT_DURATION_MS);
            }
          }
          prevHpByUnitIdRef.current.set(unit.id, unit.hp);
        };
        for (const u of units) sampleHeavyHit(u);
        sampleHeavyHit(bossUnit);
        for (const e of enemyUnitsRef.current || []) sampleHeavyHit(e);
      }
      const isNetworkGuestLive = isNetworkGuestRef.current;
      const mazeLayout = mazeLayoutRef.current || refreshMazeLayout();
      const mazeWaypoints = mazeLayout.waypoints.length
        ? mazeLayout.waypoints
        : is20Man
          ? DRAGON_SOUL_WAYPOINTS
          : SHADOWFANG_WAYPOINTS;
      const mazeTheme = mazeLayout.theme;
      const mazeGeometry = computePathGeometry(mazeWaypoints);
      const { segLens, totalLen: totalMazeLen, getPoint: getPointAlongMaze } = mazeGeometry;

      // ── Synchronized Timeline Calculation (with 60fps sub-tick interpolation) ──
      const totalTProp = totalTravelMsRef.current;
      const totalT = totalTProp && totalTProp > 0 ? totalTProp : (is20Man ? 28000 : 14000);
      const remProp = travelRemainingMsRef.current;
      const rawRem = remProp !== undefined ? remProp : totalT;
      const nowPerf = performance.now();
      if (lastRemSnapshotRef.current.rem !== rawRem) {
        lastRemSnapshotRef.current = { rem: rawRem, atPerfMs: nowPerf };
      }
      // Smoothly interpolate remaining time between discrete engine ticks (up to 250ms span)
      const subTickDelta =
        runPhase === 'TRAVEL_RECOVERY' && rawRem > 0 && rawRem < totalT
          ? Math.min(250, Math.max(0, nowPerf - lastRemSnapshotRef.current.atPerfMs))
          : 0;
      const rem = Math.max(0, rawRem - subTickDelta);
      const elapsed = Math.max(0, Math.min(totalT, totalT - rem));

      // New dungeon / wipe-retry: travel clock rewound → hard-reset trash (drop prior tombstones)
      if (runPhase === 'TRAVEL_RECOVERY' && elapsed + 400 < lastTravelElapsedRef.current) {
        trashMobsRef.current = initTrashMobs();
        packClearedAtElapsedRef.current = { 1: null, 2: null, 3: null };
        mazeLeadDistRef.current = 0;
        mazeDpsAccMsRef.current = 0;
        mazeDpsNextMsRef.current = 50;
        mazeRetaliateAccMsRef.current = 0;
        mazeHealAccMsRef.current = 0;
      } else if (runPhase === 'TRAVEL_RECOVERY' && elapsed + 400 < lastTravelElapsedRef.current - 5000) {
        // Guard against large clock extension (+600s) causing false reset
      }
      if (runPhase === 'TRAVEL_RECOVERY' && lastRemSnapshotRef.current.rem - rawRem > 5000) {
        // When +600s extends remaining time, allow remaining encounter packs to use extended timeline windows cleanly
        for (const mob of trashMobsRef.current) {
          if (mob.isEncounter && !mob.isDead && !mob.isTombstone) {
            mob.hp = mob.maxHp;
            mob.visualHp = mob.maxHp;
          }
        }
      }
      lastTravelElapsedRef.current = elapsed;

      // Guest: mirror host trash + lead ONLY when host actually publishes maze sync (P2P).
      // In server-authoritative mode no host maze sync is broadcast, so guests run the exact same deterministic maze walk & trash combat.
      const guestMaze = isNetworkGuestLive ? readGuestMazeSync() : null;
      const hasHostMazeSync = Boolean(isNetworkGuestLive && typeof guestMaze?.mazeLeadDist === 'number');
      if (hasHostMazeSync && guestMaze) {
          if (typeof guestMaze.mazeLeadDist === 'number') {
            // Soft follow host lead (avoid guest-side teleport when snapshot jumps)
            const cur = mazeLeadDistRef.current;
            const want = guestMaze.mazeLeadDist;
            const d = want - cur;
            const step = Math.max(3.8 * MAZE_TRAVERSE_SPEED_SCALE, Math.abs(d) * 0.28 * MAZE_TRAVERSE_SPEED_SCALE);
            mazeLeadDistRef.current =
              Math.abs(d) <= step ? want : cur + Math.sign(d) * step;
          }
          if (guestMaze.mazeTrash?.length) {
            const byId = new Map(guestMaze.mazeTrash.map((x) => [x.id, x]));
            for (const mob of trashMobsRef.current) {
              const sn = byId.get(mob.id);
              if (!sn) continue;
              mob.hp = sn.hp;
              mob.maxHp = sn.maxHp;
              // Keep visualHp lagging so bars chip smoothly (don't snap to snapshot)
              if (sn.isDead || sn.isTombstone) mob.visualHp = 0;
              mob.isDead = sn.isDead;
              mob.isTombstone = sn.isTombstone;
              if (typeof sn.dissipateAlpha === 'number') mob.dissipateAlpha = sn.dissipateAlpha;
            }
          }
          // Merge host maze floating numbers by id
          if (guestMaze.sctEvents?.length) {
            const seen = new Set(encounterSCTRef.current.map((s) => s.id));
            for (const ev of guestMaze.sctEvents) {
              if (!ev?.id || seen.has(ev.id)) continue;
              seen.add(ev.id);
              encounterSCTRef.current.push({
                id: ev.id,
                text: ev.text,
                x: ev.x,
                y: ev.y,
                color: ev.color,
                createdAt: ev.createdAt || Date.now(),
                isCrit: !!ev.isCrit,
              });
            }
          }
      }

      // Prim 迷宫：场景可刷 ≥6 堆，时间线只打 isEncounter 的 2–3 堆
      const encounterPackIndices = [
        ...new Set(
          mazeLayout.trashSpawns
            .filter((s) => s.isEncounter !== false)
            .map((s) => s.packIndex)
        ),
      ].sort((a, b) => a - b);
      const fallbackEncounterCount = Math.max(0, mazeLayout.packCount ?? 0);
      const encounterList =
        encounterPackIndices.length > 0
          ? encounterPackIndices
          : Array.from({ length: fallbackEncounterCount }, (_, i) => i + 1);
      const packCount = encounterList.length;
      const packWindows = encounterList.map((packIndex, i) => {
        const pathT =
          mazeLayout.trashSpawns.find((s) => s.packIndex === packIndex && s.isEncounter !== false)
            ?.pathT ??
          mazeLayout.trashSpawns.find((s) => s.packIndex === packIndex)?.pathT ??
          ((i + 1) / (packCount + 1)) * 0.85 + 0.08;
        const stopDist = Math.max(0, totalMazeLen * pathT - 34);
        const segStart = packCount > 0 ? (i / packCount) * 0.88 * totalT : 0;
        const segEnd = packCount > 0 ? ((i + 1) / packCount) * 0.88 * totalT : 0;
        const segLen = Math.max(1, segEnd - segStart);
        return {
          packIndex,
          stopDist,
          // 打怪更快：更早开战、更早清完
          fightStart: segStart + segLen * 0.22,
          forceKillAt: segStart + segLen * 0.58,
          clearAt: segEnd,
        };
      });
      const exitSprintStart = 0.9 * totalT;

      const packStillAlive = (packIndex: number) =>
        trashMobsRef.current.some(
          (m) => m.isEncounter && m.packIndex === packIndex && !m.isDead && !m.isTombstone
        );

      if (elapsed < (packWindows[0]?.fightStart ?? 0)) {
        for (const p of encounterList) packClearedAtElapsedRef.current[p] = null;
      } else {
        for (const w of packWindows) {
          if (
            elapsed >= w.fightStart &&
            !packStillAlive(w.packIndex) &&
            packClearedAtElapsedRef.current[w.packIndex] == null
          ) {
            packClearedAtElapsedRef.current[w.packIndex] = elapsed;
          }
        }
      }

      let targetLeadDist = 0;
      let currentEncounterPack = 0;

      if (elapsed >= totalT) {
        targetLeadDist = totalMazeLen;
      } else {
        let handled = false;
        for (let i = 0; i < packWindows.length; i++) {
          const w = packWindows[i];
          const prevStop = i === 0 ? 0 : packWindows[i - 1].stopDist;
          // Final cleared segment runs continuously to totalT so targetLeadDist never snaps backward at exitSprintStart
          const nextFight = i + 1 < packWindows.length ? packWindows[i + 1].fightStart : totalT;
          if (elapsed < w.fightStart) {
            const marchStart = i === 0 ? 0 : packWindows[i - 1].clearAt;
            const denom = Math.max(1, w.fightStart - marchStart);
            const ratio = Math.max(0, Math.min(1, (elapsed - marchStart) / denom));
            targetLeadDist = prevStop + ratio * (w.stopDist - prevStop);
            handled = true;
            break;
          }
          if (packStillAlive(w.packIndex)) {
            targetLeadDist = w.stopDist;
            currentEncounterPack = w.packIndex;
            handled = true;
            break;
          }
          // cleared — march toward next stop / exit until next fight window
          if (elapsed < nextFight) {
            const marchT0 = packClearedAtElapsedRef.current[w.packIndex] ?? w.clearAt;
            const nextStop =
              i + 1 < packWindows.length ? packWindows[i + 1].stopDist : totalMazeLen;
            const denom = Math.max(1, nextFight - marchT0);
            const ratio = Math.max(0, Math.min(1, (elapsed - marchT0) / denom));
            targetLeadDist = w.stopDist + ratio * (nextStop - w.stopDist);
            handled = true;
            break;
          }
        }
        if (!handled) {
          if (packWindows.length === 0) {
            // 无遭遇：全程赶路到出口
            targetLeadDist = totalMazeLen * Math.min(1, elapsed / Math.max(1, totalT));
          } else {
            const last = packWindows[packWindows.length - 1];
            const marchT0 = packClearedAtElapsedRef.current[last.packIndex] ?? last.clearAt;
            const denom = Math.max(1, totalT - marchT0);
            const ratio = Math.max(0, Math.min(1, (elapsed - marchT0) / denom));
            targetLeadDist = last.stopDist + ratio * (totalMazeLen - last.stopDist);
          }
        }
      }

      isEncounteringRef.current = currentEncounterPack > 0;
      currentEncounterPackRef.current = currentEncounterPack;

      // Host/solo: revive before fight / soft deadline kill. Guests only mirror host trash.
      // Ambient (non-encounter) packs stay as scenery and are never force-killed.
      if (!hasHostMazeSync) {
        trashMobsRef.current.forEach((mob) => {
          if (!mob.isEncounter) return;
          const win = packWindows.find((w) => w.packIndex === mob.packIndex);
          if (!win) return;
          const fightStart = win.fightStart;
          const forceKillAt = win.forceKillAt;
          if (elapsed < fightStart) {
            mob.hp = mob.maxHp;
            mob.visualHp = mob.maxHp;
            mob.isDead = false;
            mob.isTombstone = false;
            mob.dissipateAlpha = 1.0;
            mob.x = mob.baseX;
            mob.y = mob.baseY;
          } else if (!mob.isDead && !mob.isTombstone && elapsed >= fightStart) {
            // Timeline floor: HP must visibly drain toward 0 by forceKillAt (never full→tombstone)
            const span = Math.max(1, forceKillAt - fightStart);
            const t = Math.max(0, Math.min(1.05, (elapsed - fightStart) / span));
            const floorHp = Math.max(0, Math.round(mob.maxHp * (1 - t)));
            if (mob.hp > floorHp) mob.hp = floorHp;
            if (elapsed >= forceKillAt || mob.hp <= 0) {
              killTrashMobAsTombstone(mob);
            } else if (currentEncounterPack === mob.packIndex) {
              const bob = Math.sin(tickCount * 0.12 + mob.baseX * 0.05) * 2.2;
              const sway = Math.cos(tickCount * 0.09 + mob.baseY * 0.04) * 1.6;
              mob.x = mob.baseX + sway;
              mob.y = mob.baseY + bob;
            }
          }
        });
      } else {
        trashMobsRef.current.forEach((mob) => {
          if (!mob.isEncounter) return;
          if (!mob.isDead && currentEncounterPack === mob.packIndex) {
            const bob = Math.sin(tickCount * 0.12 + mob.baseX * 0.05) * 2.2;
            const sway = Math.cos(tickCount * 0.09 + mob.baseY * 0.04) * 1.6;
            mob.x = mob.baseX + sway;
            mob.y = mob.baseY + bob;
          }
        });
      }

      // Discrete party ↔ trash combat (chip HP + light return damage). No auto-fade corpses.
      // Publish happens AFTER this block so guests see chipped HP, not only tombstones.
      if (currentEncounterPack > 0) {
        const activePackMobs = trashMobsRef.current.filter(
          m =>
            m.isEncounter &&
            m.packIndex === currentEncounterPack &&
            !m.isDead &&
            !m.isTombstone
        );
        const livingAllies = units.filter(u => (u.isAlive ?? u.alive) && u.hp > 0);

        // Maze combat cadence scaled with path width so fight windows still clear in targetTravelMs
        const frameMs = 16;
        mazeDpsAccMsRef.current += frameMs;
        mazeRetaliateAccMsRef.current += frameMs;
        mazeHealAccMsRef.current += frameMs;

        if (!hasHostMazeSync && activePackMobs.length > 0 && mazeDpsAccMsRef.current >= mazeDpsNextMsRef.current) {
          mazeDpsAccMsRef.current = 0;
          const dpsGap = Math.round((50 + Math.floor(Math.random() * 50)) / MAZE_TRAVERSE_SPEED_SCALE);
          mazeDpsNextMsRef.current = Math.max(28, dpsGap);
          const targetMob = activePackMobs[Math.floor(Math.random() * activePackMobs.length)];
          const isCrit = Math.random() > 0.55;
          const burst = Math.random() < 0.18 ? 1.55 + Math.random() * 0.7 : 0.65 + Math.random() * 0.9;
          const baseHit = is20Man
            ? (isCrit ? 13000 + Math.random() * 7000 : 7000 + Math.random() * 4000)
            : (isCrit ? 7500 + Math.random() * 4000 : 4000 + Math.random() * 2300);
          const dmg = Math.round(baseHit * burst);
          targetMob.hp = Math.max(0, targetMob.hp - dmg);

          // Maze hit FX share combatHitFx (class color / boss dark red; ≤12×12, scale 0.5)
          const meleeCaster = units.find(
            (u) =>
              (u.isAlive ?? u.alive) &&
              (u.classId === 'ROGUE' ||
                u.classId === 'DK' ||
                u.classId === 'WARRIOR' ||
                (u.classId === 'PALADIN' && u.role === 'DPS'))
          );
          const rangedCaster = units.find(
            (u) =>
              (u.isAlive ?? u.alive) &&
              (u.classId === 'MAGE' ||
                u.classId === 'SHAMAN' ||
                u.classId === 'DRUID' ||
                u.classId === 'HUNTER' ||
                u.classId === 'WARLOCK' ||
                u.classId === 'PRIEST')
          );
          if (meleeCaster && Math.random() > 0.4) {
            const mPos = meleeCaster.isPlayer
              ? playerPosRef.current
              : companionPositionsRef.current[meleeCaster.id] || meleeCaster.position || {
                  x: targetMob.x - 20,
                  y: targetMob.y,
                };
            const isSpearMob = meleeCaster.classId === 'HUNTER' || meleeCaster.classId === 'DRUID';
            healPixelVfxRef.current.push({
              id: `vfx_m_${Date.now()}_${Math.random()}`,
              kind: isSpearMob ? 'melee_spear_single' : 'melee_sword_single',
              theme: 'physical',
              fromX: mPos.x,
              fromY: mPos.y,
              toX: targetMob.x,
              toY: targetMob.y,
              startedAtMs: performance.now(),
              durationMs: 360,
              loop: false,
              scale: 1.35 * combatSpriteScale,
            });
          } else if (rangedCaster) {
            const cPos = rangedCaster.isPlayer
              ? playerPosRef.current
              : companionPositionsRef.current[rangedCaster.id] || playerPosRef.current;
            healPixelVfxRef.current.push({
              id: `vfx_r_${Date.now()}_${Math.random()}`,
              kind: 'ranged_single',
              theme: rangedCaster.classId === 'MAGE' ? 'frost' : 'nature',
              fromX: cPos.x,
              fromY: cPos.y,
              toX: targetMob.x,
              toY: targetMob.y,
              startedAtMs: performance.now(),
              durationMs: 480,
              loop: false,
              scale: 1.35 * combatSpriteScale,
            });
          } else {
            const fallbackFrom = playerPosRef.current;
            healPixelVfxRef.current.push({
              id: `vfx_m_${Date.now()}_${Math.random()}`,
              kind: 'melee_sword_single',
              theme: 'physical',
              fromX: fallbackFrom.x,
              fromY: fallbackFrom.y,
              toX: targetMob.x,
              toY: targetMob.y,
              startedAtMs: performance.now(),
              durationMs: 360,
              loop: false,
              scale: 1.35 * combatSpriteScale,
            });
          }

          encounterSCTRef.current.push({
            id: `sct_${Date.now()}_${Math.random()}`,
            text: isCrit ? `💥 ${dmg}!` : `${dmg}`,
            x: targetMob.x + (Math.random() - 0.5) * 24,
            y: targetMob.y - 18,
            color: isCrit ? '#FFD700' : '#FFFFFF',
            createdAt: Date.now(),
            isCrit,
          });

          if (targetMob.hp <= 0) {
            killTrashMobAsTombstone(targetMob);
            encounterSCTRef.current.push({
              id: `tomb_${Date.now()}_${Math.random()}`,
              text: '💀 击杀',
              x: targetMob.x,
              y: targetMob.y - 28,
              color: '#FCA5A5',
              createdAt: Date.now(),
              isCrit: true,
            });
          }
        }

        // Trash returns light damage onto the party (prefer tank, never lethal wipe)
        if (!hasHostMazeSync && activePackMobs.length > 0 && livingAllies.length > 0 && mazeRetaliateAccMsRef.current >= Math.round(130 / MAZE_TRAVERSE_SPEED_SCALE)) {
          mazeRetaliateAccMsRef.current = 0;
          const attacker = activePackMobs[Math.floor(Math.random() * activePackMobs.length)];
          const tank = livingAllies.find(u => u.role === 'TANK');
          // 坦克优先吃伤害；迷宫环节永不致死
          const victim =
            tank && Math.random() < 0.78
              ? tank
              : livingAllies[Math.floor(Math.random() * livingAllies.length)];
          const spike = Math.random() < 0.22 ? 1.8 + Math.random() : 0.55 + Math.random() * 1.1;
          const hit = Math.round(
            (is20Man
              ? 900 + Math.random() * 1400
              : 550 + Math.random() * 900) * spike
          );
          const floorHp = Math.max(1, Math.round(victim.maxHp * 0.22));
          const applied = Math.min(hit, Math.max(0, victim.hp - floorHp));
          if (applied > 0) {
            victim.hp = Math.max(floorHp, victim.hp - applied);
            const vPos = victim.isPlayer
              ? playerPosRef.current
              : companionPositionsRef.current[victim.id] || {
                  x: victim.position?.x ?? attacker.x - 40,
                  y: victim.position?.y ?? attacker.y,
                };

            // Trash return: unified weapon-accurate pixel VFX
            const trashVfx = resolveMazeTrashVfx(attacker.mobModel, attacker.name);
            healPixelVfxRef.current.push({
              id: `vfx_tr_${Date.now()}_${Math.random()}`,
              kind: trashVfx.kind,
              theme: trashVfx.theme,
              fromX: attacker.x,
              fromY: attacker.y,
              toX: vPos.x,
              toY: vPos.y,
              startedAtMs: performance.now(),
              durationMs: trashVfx.durationMs,
              loop: false,
              scale: Math.max(0.45, getSceneMonsterScale('maze') * 1.1),
            });
            if (healPixelVfxRef.current.length > 24) {
              healPixelVfxRef.current.splice(0, healPixelVfxRef.current.length - 24);
            }

            encounterSCTRef.current.push({
              id: `pdmg_${Date.now()}_${Math.random()}`,
              text: `-${applied}`,
              x: vPos.x + (Math.random() - 0.5) * 16,
              y: vPos.y - 14,
              color: '#FCA5A5',
              createdAt: Date.now(),
              isCrit: false,
            });
          }
        }

        // Light healer top-ups so the skirmish breathes (damage in, heal out)
        if (!hasHostMazeSync && livingAllies.length > 0 && mazeHealAccMsRef.current >= Math.round(160 / MAZE_TRAVERSE_SPEED_SCALE)) {
          mazeHealAccMsRef.current = 0;
          const healer = livingAllies.find(u => u.role === 'HEALER');
          const hurt = [...livingAllies]
            .filter(u => u.hp < u.maxHp * 0.96)
            .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (healer && hurt) {
            const healAmt = Math.round(
              is20Man ? 1200 + Math.random() * 1600 : 700 + Math.random() * 1000
            );
            const before = hurt.hp;
            hurt.hp = Math.min(hurt.maxHp, hurt.hp + healAmt);
            const gained = hurt.hp - before;
            if (gained > 0) {
              const hPos = healer.isPlayer
                ? playerPosRef.current
                : companionPositionsRef.current[healer.id] || healer.position || { x: 100, y: 100 };
              const tPos = hurt.isPlayer
                ? playerPosRef.current
                : companionPositionsRef.current[hurt.id] || hurt.position || hPos;
              healPixelVfxRef.current.push({
                id: `vfx_mh_${Date.now()}_${Math.random()}`,
                kind: 'heal_single',
                theme: 'nature',
                fromX: hPos.x,
                fromY: hPos.y,
                toX: tPos.x,
                toY: tPos.y,
                startedAtMs: performance.now(),
                durationMs: 420,
                loop: false,
                scale: 1.45,
              });
              if (healPixelVfxRef.current.length > 24) {
                healPixelVfxRef.current.splice(0, healPixelVfxRef.current.length - 24);
              }
              encounterSCTRef.current.push({
                id: `pheal_${Date.now()}_${Math.random()}`,
                text: `+${gained}`,
                x: tPos.x + (Math.random() - 0.5) * 12,
                y: tPos.y - 18,
                color: '#6EE7B7',
                createdAt: Date.now(),
                isCrit: false,
              });
            }
          }
        }
      }

      // Host/solo: publish AFTER HP chips so guests see bars drain (not full→tombstone)
      if (runPhase === 'TRAVEL_RECOVERY' && !hasHostMazeSync) {
        const nowSct = Date.now();
        const recentSct = encounterSCTRef.current
          .filter((s) => nowSct - s.createdAt < 1200)
          .slice(-24)
          .map((s) => ({
            id: s.id,
            text: s.text,
            x: s.x,
            y: s.y,
            color: s.color,
            createdAt: s.createdAt,
            isCrit: s.isCrit,
          }));
        publishHostMazeSync({
          mazeSeed: mazeLayout.seed,
          mazeDungeonId: mazeLayout.dungeonId,
          mazeStageIndex: mazeLayout.stageIndex,
          mazeLeadDist: mazeLeadDistRef.current,
          mazeTrash: trashMobsRef.current.map((m) => ({
            id: m.id,
            hp: m.hp,
            maxHp: m.maxHp,
            isDead: m.isDead,
            isTombstone: m.isTombstone,
            dissipateAlpha: m.dissipateAlpha,
          })),
          sctEvents: recentSct,
        });
      }

      // Active knockback slide overrides normal movement until landed
      const kbSlide = playerKnockbackSlideRef.current;
      if (kbSlide) {
        const elapsed = performance.now() - kbSlide.startedAtMs;
        const t = Math.min(1, Math.max(0, elapsed / kbSlide.durationMs));
        const ease = 1 - Math.pow(1 - t, 3);
        playerPosRef.current.x = Math.max(30, Math.min(width - 30, kbSlide.fromX + (kbSlide.toX - kbSlide.fromX) * ease));
        playerPosRef.current.y = Math.max(30, Math.min(height - 30, kbSlide.fromY + (kbSlide.toY - kbSlide.fromY) * ease));
        const playerUnit = units.find(u => u.isPlayer);
        if (playerUnit) {
          playerUnit.position.x = playerPosRef.current.x;
          playerUnit.position.y = playerPosRef.current.y;
          (playerUnit as { isMoving?: boolean }).isMoving = t < 1;
        }
        if (t >= 1) {
          playerKnockbackSlideRef.current = null;
          onNetworkMoveReport?.(playerPosRef.current.x, playerPosRef.current.y, true);
        }
      } else if (pUnit && isUnitWanderCrowdControlled(pUnit)) {
        // 恐惧/变羊期间：跟随引擎权威在 10 码范围内随机游荡
        clickTargetRef.current = null;
        if (pUnit.position) {
          const dx = pUnit.position.x - playerPosRef.current.x;
          const dy = pUnit.position.y - playerPosRef.current.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.5) {
            const blend = Math.min(1, rawFrameDeltaMs / 65);
            playerPosRef.current.x += dx * blend;
            playerPosRef.current.y += dy * blend;
            playerMoveDirRef.current = { dx: dx / d, dy: dy / d };
          } else {
            playerPosRef.current.x = pUnit.position.x;
            playerPosRef.current.y = pUnit.position.y;
          }
          (pUnit as { isMoving?: boolean }).isMoving = d > 0.5;
        }
      } else if ((moveX !== 0 || moveY !== 0) && canMove) {
        // Continuous smooth WASD: screen-intent → world (ISO), then normalize
        clickTargetRef.current = null;
        setAutoNav(false);
        const worldIntent = screenDirToWorld(moveX, moveY, viewCam);
        const len = Math.hypot(worldIntent.x, worldIntent.y) || 1;
        // Balanced speed: combat vs maze (scaled by aura moveSpeedMod)
        const speed =
          (runPhase === 'TRAVEL_RECOVERY' ? PLAYER_MAZE_MOVE_SPEED : PLAYER_COMBAT_MOVE_SPEED) *
          moveSpeedMult;
        playerMoveDirRef.current = { dx: worldIntent.x / len, dy: worldIntent.y / len };
        playerPosRef.current.x += (worldIntent.x / len) * speed;
        playerPosRef.current.y += (worldIntent.y / len) * speed;
        playerPosRef.current.x = Math.max(30, Math.min(width - 30, playerPosRef.current.x));
        playerPosRef.current.y = Math.max(30, Math.min(height - 30, playerPosRef.current.y));

        const playerUnit = units.find(u => u.isPlayer);
        if (playerUnit) {
          playerUnit.position.x = playerPosRef.current.x;
          playerUnit.position.y = playerPosRef.current.y;
          (playerUnit as { isMoving?: boolean }).isMoving = true;
        }
        if (onPlayerMove) onPlayerMove();
        if (onNetworkMoveReport) {
          onNetworkMoveReport(playerPosRef.current.x, playerPosRef.current.y);
        }
      } else if (autoApproachTarget && canMove) {
        // Auto-approach target when spell distance was insufficient
        const dx = autoApproachTarget.targetX - playerPosRef.current.x;
        const dy = autoApproachTarget.targetY - playerPosRef.current.y;
        const dist = Math.hypot(dx, dy);
        if (dist > autoApproachTarget.desiredDist) {
          const speed = PLAYER_COMBAT_MOVE_SPEED * moveSpeedMult;
          playerMoveDirRef.current = { dx: dx / dist, dy: dy / dist };
          playerPosRef.current.x += (dx / dist) * Math.min(speed, dist);
          playerPosRef.current.y += (dy / dist) * Math.min(speed, dist);
          playerPosRef.current.x = Math.max(30, Math.min(width - 30, playerPosRef.current.x));
          playerPosRef.current.y = Math.max(30, Math.min(height - 30, playerPosRef.current.y));

          const playerUnit = units.find(u => u.isPlayer);
          if (playerUnit) {
            playerUnit.position.x = playerPosRef.current.x;
            playerUnit.position.y = playerPosRef.current.y;
          }
          if (onPlayerMove) onPlayerMove();
          if (onNetworkMoveReport) {
            onNetworkMoveReport(playerPosRef.current.x, playerPosRef.current.y);
          }
        } else {
          if (onApproachTargetReached) onApproachTargetReached();
        }
      } else if (clickTargetRef.current && canMove) {
        // Mouse Click-to-Move (unified with WASD speed)
        const dest = clickTargetRef.current;
        const dx = dest.x - playerPosRef.current.x;
        const dy = dest.y - playerPosRef.current.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const speed =
            (runPhase === 'TRAVEL_RECOVERY' ? PLAYER_MAZE_MOVE_SPEED : PLAYER_COMBAT_MOVE_SPEED) *
            moveSpeedMult;
          playerMoveDirRef.current = { dx: dx / dist, dy: dy / dist };
          playerPosRef.current.x += (dx / dist) * Math.min(speed, dist);
          playerPosRef.current.y += (dy / dist) * Math.min(speed, dist);
          playerPosRef.current.x = Math.max(30, Math.min(width - 30, playerPosRef.current.x));
          playerPosRef.current.y = Math.max(30, Math.min(height - 30, playerPosRef.current.y));

          const playerUnit = units.find(u => u.isPlayer);
          if (playerUnit) {
            playerUnit.position.x = playerPosRef.current.x;
            playerUnit.position.y = playerPosRef.current.y;
          }
          if (onPlayerMove) onPlayerMove();
          if (onNetworkMoveReport) {
            onNetworkMoveReport(playerPosRef.current.x, playerPosRef.current.y);
          }
        } else {
          clickTargetRef.current = null;
          playerMoveDirRef.current = { dx: 0, dy: 0 };
        }
      } else if (
        runPhase === 'TRAVEL_RECOVERY' &&
        canMove &&
        !hasHostMazeSync
      ) {
        // Host/solo: smooth lead chase — never snap when encounter stopDist engages
        // Guests already soft-follow host mazeLeadDist above
        const cur = mazeLeadDistRef.current;
        const delta = targetLeadDist - cur;
        // 严格封顶为迷宫玩家步行速度，杜绝进迷宫初期因 targetLeadDist 领先过大导致飞奔
        const maxStep = Math.min(
          PLAYER_MAZE_MOVE_SPEED,
          Math.max(1.2 * MAZE_TRAVERSE_SPEED_SCALE, Math.abs(delta) * 0.12)
        );
        if (Math.abs(delta) <= maxStep) mazeLeadDistRef.current = targetLeadDist;
        else mazeLeadDistRef.current = cur + Math.sign(delta) * maxStep;
      }

      // If in TRAVEL_RECOVERY and lead reaches Exit Portal (once per segment):
      const exitPoint = mazeWaypoints[mazeWaypoints.length - 1];
      if (
        runPhase === 'TRAVEL_RECOVERY' &&
        !portalEnterFiredRef.current &&
        Math.hypot(playerPosRef.current.x - exitPoint.x, playerPosRef.current.y - exitPoint.y) <= 30
      ) {
        portalEnterFiredRef.current = true;
        if (onFastForwardTravel) onFastForwardTravel();
      }

      // Proximity pull is handled inside STAGE B after entry snap + boss draw (avoid pre-snap false pulls)

      // ── STAGE A: TRAVEL_RECOVERY (Prim maze) ──
      if (runPhase === 'TRAVEL_RECOVERY') {
      /**
       * Prim topology unchanged. Visual = cloud-like cavities squeezed along the graph.
       * Pre-rendered to an offscreen canvas and cached by seed to eliminate per-frame lag.
       */
      const drawPrimWalls = (layout: MazeLayout, theme: MazeLayout['theme']) => {
        const WALL_TEX_SCALE = 2;
        const themeId = theme?.id ?? '';
        const cache = mazeWallCanvasCacheRef.current;
        if (
          cache &&
          cache.seed === layout.seed &&
          cache.width === width &&
          cache.height === height &&
          cache.themeId === themeId
        ) {
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(cache.canvas, 0, 0, width, height);
          ctx.restore();
          return;
        }

        const offCanvas = document.createElement('canvas');
        offCanvas.width = width * WALL_TEX_SCALE;
        offCanvas.height = height * WALL_TEX_SCALE;
        const offCtx = offCanvas.getContext('2d');
        if (!offCtx) return;
        offCtx.scale(WALL_TEX_SCALE, WALL_TEX_SCALE);

        const { originX, originY } = getMazeDrawOrigin(layout, width, height);
        const { cols, rows, grid, cellSize: cs, seed } = layout;
        const isPath = (c: number, r: number) =>
          c >= 0 && r >= 0 && c < cols && r < rows && !!grid[r * cols + c];

        const u01 = (c: number, r: number, k: number) => {
          let s =
            ((seed >>> 0) ^
              Math.imul(c + 3, 374761393) ^
              Math.imul(r + 7, 668265263) ^
              Math.imul(k + 1, 2147483647)) >>>
            0;
          s = Math.imul(s ^ (s >>> 15), 2246822519) >>> 0;
          s = Math.imul(s ^ (s >>> 13), 3266489917) >>> 0;
          return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
        };

        const fillCloud = (
          cx: number,
          cy: number,
          baseR: number,
          c: number,
          r: number,
          salt: number,
          opts?: { stretchX?: number; stretchY?: number; rot?: number; puffs?: number }
        ) => {
          const stretchX = opts?.stretchX ?? 1;
          const stretchY = opts?.stretchY ?? 1;
          const rot = opts?.rot ?? 0;
          const puffs = opts?.puffs ?? 3;
          const cos = Math.cos(rot);
          const sin = Math.sin(rot);
          for (let p = 0; p < puffs; p++) {
            const ox = (u01(c, r, salt + p * 3) - 0.5) * baseR * 0.45;
            const oy = (u01(c, r, salt + p * 3 + 1) - 0.5) * baseR * 0.45;
            const pr = baseR * (0.58 + 0.48 * u01(c, r, salt + p * 3 + 2));
            const lobes = 12 + Math.floor(u01(c, r, salt + 40 + p) * 6);
            offCtx.beginPath();
            for (let i = 0; i <= lobes; i++) {
              const t = (i / lobes) * Math.PI * 2;
              const jig = 0.62 + 0.55 * u01(c, r, salt + 80 + p * 20 + i);
              const bump = 1 + 0.16 * Math.sin(t * (2 + (p % 3)) + u01(c, r, salt + 5) * 6);
              const px = Math.cos(t) * pr * jig * bump * stretchX;
              const py = Math.sin(t) * pr * jig * bump * stretchY;
              const x = cx + ox + px * cos - py * sin;
              const y = cy + oy + px * sin + py * cos;
              if (i === 0) offCtx.moveTo(x, y);
              else offCtx.lineTo(x, y);
            }
            offCtx.closePath();
            offCtx.fill();
          }
        };

        const cellCenter = (c: number, r: number) => ({
          x: originX + c * cs + cs / 2,
          y: originY + r * cs + cs / 2,
        });

        const entC = layout.entrance?.col ?? 1;
        const entR = layout.entrance?.row ?? 1;
        const exC = layout.exit?.col ?? cols - 2;
        const exR = layout.exit?.row ?? rows - 2;
        const nearPortal = (c: number, r: number, rad = 3.2) =>
          Math.max(Math.abs(c - entC), Math.abs(r - entR)) <= rad ||
          Math.max(Math.abs(c - exC), Math.abs(r - exR)) <= rad;
        const onOuterBand = (c: number, r: number) =>
          c <= 1 || r <= 1 || c >= cols - 2 || r >= rows - 2;

        // 1) Lumpy rock hull near path
        offCtx.fillStyle = theme.wallColor;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (!isPath(c, r)) {
              const touch =
                isPath(c + 1, r) ||
                isPath(c - 1, r) ||
                isPath(c, r + 1) ||
                isPath(c, r - 1) ||
                isPath(c + 1, r + 1) ||
                isPath(c - 1, r + 1) ||
                isPath(c + 1, r - 1) ||
                isPath(c - 1, r - 1);
              if (!touch) continue;
              if (onOuterBand(c, r) && !nearPortal(c, r) && u01(c, r, 200) < 0.42) continue;
            }
            const { x, y } = cellCenter(c, r);
            const path = isPath(c, r);
            const edgeScale =
              onOuterBand(c, r) && !nearPortal(c, r) ? 0.75 + 0.55 * u01(c, r, 201) : 1;
            fillCloud(
              x,
              y,
              cs * (path ? 1.35 : 1.18) * (0.9 + 0.25 * u01(c, r, 1)) * edgeScale,
              c,
              r,
              10,
              {
                stretchX: 0.85 + 0.35 * u01(c, r, 2),
                stretchY: 0.85 + 0.35 * u01(c, r, 3),
                rot: (u01(c, r, 4) - 0.5) * 1.4,
                puffs: path ? 3 : 2,
              }
            );
          }
        }

        // 1b) Outer edge rocky clouds
        offCtx.fillStyle = theme.wallColor;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (!onOuterBand(c, r) || nearPortal(c, r)) continue;
            if (!isPath(c, r)) {
              const touch =
                isPath(c + 1, r) ||
                isPath(c - 1, r) ||
                isPath(c, r + 1) ||
                isPath(c, r - 1);
              if (!touch && u01(c, r, 210) > 0.35) continue;
            }
            if (u01(c, r, 211) > 0.62) continue;
            const { x, y } = cellCenter(c, r);
            const nx = c <= 1 ? -1 : c >= cols - 2 ? 1 : 0;
            const ny = r <= 1 ? -1 : r >= rows - 2 ? 1 : 0;
            const push = cs * (0.55 + 0.9 * u01(c, r, 212));
            fillCloud(
              x + nx * push + (u01(c, r, 213) - 0.5) * cs * 0.4,
              y + ny * push + (u01(c, r, 214) - 0.5) * cs * 0.4,
              cs * (0.7 + 0.65 * u01(c, r, 215)),
              c,
              r,
              220,
              {
                stretchX: 0.7 + 0.6 * u01(c, r, 216),
                stretchY: 0.7 + 0.6 * u01(c, r, 217),
                rot: (u01(c, r, 218) - 0.5) * Math.PI,
                puffs: 2 + (u01(c, r, 219) > 0.5 ? 1 : 0),
              }
            );
          }
        }

        // 2) Subtle carved rim along corridor border + clean wide corridor floor
        const carvePathPass = (radiusMult: number, fillStyle: string, alpha = 1) => {
          offCtx.save();
          offCtx.globalAlpha = alpha;
          offCtx.fillStyle = fillStyle;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              if (!isPath(c, r)) continue;
              const { x, y } = cellCenter(c, r);
              const deg =
                (isPath(c + 1, r) ? 1 : 0) +
                (isPath(c - 1, r) ? 1 : 0) +
                (isPath(c, r + 1) ? 1 : 0) +
                (isPath(c, r - 1) ? 1 : 0);
              const chamber = deg >= 3 ? 1.28 : deg <= 1 ? 1.18 : 1.08;
              const caveR = cs * (0.58 + 0.16 * u01(c, r, 6)) * chamber * radiusMult;
              fillCloud(x, y, caveR, c, r, 20, {
                stretchX: 0.88 + 0.24 * u01(c, r, 7),
                stretchY: 0.88 + 0.24 * u01(c, r, 8),
                rot: (u01(c, r, 9) - 0.5) * Math.PI,
                puffs: 3,
              });

              // Edge connectors — wide & continuous without pinching
              if (isPath(c + 1, r)) {
                const b = cellCenter(c + 1, r);
                const mx = (x + b.x) / 2;
                const my = (y + b.y) / 2;
                const len = Math.hypot(b.x - x, b.y - y);
                fillCloud(mx, my, len * 0.5 * radiusMult, c, r, 30, {
                  stretchX: 1.22,
                  stretchY: 0.72 + 0.12 * u01(c, r, 16),
                  rot: Math.atan2(b.y - y, b.x - x),
                  puffs: 2,
                });
              }
              if (isPath(c, r + 1)) {
                const b = cellCenter(c, r + 1);
                const mx = (x + b.x) / 2;
                const my = (y + b.y) / 2;
                const len = Math.hypot(b.x - x, b.y - y);
                fillCloud(mx, my, len * 0.5 * radiusMult, c, r, 35, {
                  stretchX: 1.22,
                  stretchY: 0.72 + 0.12 * u01(c, r, 23),
                  rot: Math.atan2(b.y - y, b.x - x),
                  puffs: 2,
                });
              }

              // Soft wall-bite only into thick/solid walls (never breach a 1-cell wall separating two corridors)
              const dirs = [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ] as const;
              for (let di = 0; di < dirs.length; di++) {
                const [dc, dr] = dirs[di];
                const nc = c + dc;
                const nr = r + dr;
                if (isPath(nc, nr)) continue;
                if (nc <= 0 || nr <= 0 || nc >= cols - 1 || nr >= rows - 1) continue;
                // Do not carve if another path cell sits on the opposite side of (nc, nr)
                if (isPath(nc + dc, nr + dr)) continue;
                if (u01(c, r, 50 + di) > 0.38) continue;
                const wall = cellCenter(nc, nr);
                const biteR = cs * (0.28 + 0.16 * u01(c, r, 60 + di)) * radiusMult;
                const bx = x * 0.55 + wall.x * 0.45;
                const by = y * 0.55 + wall.y * 0.45;
                fillCloud(bx, by, biteR, nc, nr, 70 + di, {
                  stretchX: 0.8 + 0.3 * u01(c, r, 80 + di),
                  stretchY: 0.8 + 0.3 * u01(c, r, 90 + di),
                  rot: (u01(c, r, 100 + di) - 0.5) * Math.PI,
                  puffs: 2,
                });
              }
            }
          }
          offCtx.restore();
        };

        // Soft stone rim outline + clean corridor floor + subtle ground stone texture
        carvePathPass(1.12, theme.pathAccent || '#6b7280', 0.22);
        carvePathPass(1.0, theme.floorColor, 1);
        offCtx.save();
        offCtx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (!isPath(c, r)) continue;
            const { x, y } = cellCenter(c, r);
            for (let k = 0; k < 2; k++) {
              const sx = x + (u01(c, r, 140 + k * 2) - 0.5) * cs * 0.55;
              const sy = y + (u01(c, r, 141 + k * 2) - 0.5) * cs * 0.55;
              offCtx.beginPath();
              offCtx.ellipse(sx, sy, cs * 0.14, cs * 0.09, u01(c, r, 150 + k) * Math.PI, 0, Math.PI * 2);
              offCtx.fill();
            }
          }
        }
        offCtx.restore();

        mazeWallCanvasCacheRef.current = {
          seed: layout.seed,
          width,
          height,
          themeId,
          canvas: offCanvas,
        };
        ctx.drawImage(offCanvas, 0, 0, width, height);
      };

      /** Deterministic corridor wall candles & tasteful dungeon decor — cached by seed & dungeon. */
      const collectMazeDecorPlan = (
        layout: MazeLayout
      ): { candles: MazeCandlePlacement[]; decors: MazeDecorPlacement[] } => {
        const activeDungeonId = resolveDungeonId();
        const cachedPlan = mazeCandleSitesCacheRef.current;
        if (
          cachedPlan &&
          cachedPlan.seed === layout.seed &&
          cachedPlan.width === width &&
          cachedPlan.height === height &&
          cachedPlan.is20Man === is20Man &&
          cachedPlan.dungeonId === activeDungeonId
        ) {
          return { candles: cachedPlan.candles, decors: cachedPlan.decors };
        }
        const tierKey = is20Man ? '20man' : '5man';
        const candles = collectMazeCorridorCandles(layout, { tier: tierKey });
        const decors = collectMazeDecorations(layout, candles, {
          dungeonId: activeDungeonId,
          tier: tierKey,
        });
        mazeCandleSitesCacheRef.current = {
          seed: layout.seed,
          width,
          height,
          is20Man,
          dungeonId: activeDungeonId,
          candles,
          decors,
        };
        return { candles, decors };
      };

        approachElapsedRef.current = 0;

        // Apply world-space camera transform FIRST so all floor and maze elements yaw/pitch synchronously
        applyCanvasViewTransform(ctx, viewCam);

        // Infinite/full-screen cavern floor & world grid (eliminates "island in black void" look)
        drawMazeCavernFloorWorld(ctx, viewCam, width, height, mazeTheme, is20Man);
        // Render Prim maze rock walls & carved corridors on top of cavern backdrop
        drawPrimWalls(mazeLayout, mazeTheme);

        // Compensate upright sprite scale so enlarging the maze keeps player & mob screen size unchanged
        const mazeBaseZoom = getMazeBaseZoom(viewCam.mode, is20Man);
        const mazeEntityScaleFactor = MAZE_BASELINE_ZOOM / mazeBaseZoom;

        // Collect maze terrain props, trash mobs, and party characters into a single depth-sorted list
        // (larger screen Y / depth = closer to camera = painted later so front occludes back)
        type MazeDepthItem = { depth: number; paint: () => void };
        const mazeDepthItems: MazeDepthItem[] = [];

        const activeDungeonId = resolveDungeonId();
        const { candles: mazeCandles, decors: mazeDecors } = collectMazeDecorPlan(mazeLayout);
        const candlePropId = resolveMazeWallCandleProp(activeDungeonId);
        const candleScreenScale = is20Man ? 0.28 : 0.34;
        const candleDrawScale = candleScreenScale / mazeBaseZoom;

        for (const candle of mazeCandles) {
          const sp = worldToView(candle.x, candle.y, viewCam);
          if (sp.x < -80 || sp.x > width + 80 || sp.y < -80 || sp.y > height + 80) continue;
          mazeDepthItems.push({
            depth: sp.y,
            paint: () => {
              withUprightAt(ctx, viewCam, candle, (usp) => {
                renderCommonPropPixel(
                  ctx,
                  usp.x,
                  usp.y,
                  candlePropId,
                  spriteAnimTimeMsRef.current,
                  candleDrawScale,
                  'bottom-center'
                );
              });
            },
          });
        }

        for (const decor of mazeDecors) {
          const sp = worldToView(decor.x, decor.y, viewCam);
          if (sp.x < -100 || sp.x > width + 100 || sp.y < -100 || sp.y > height + 100) continue;
          const decorScale = (decor.screenScale * (is20Man ? 0.85 : 1)) / mazeBaseZoom;
          mazeDepthItems.push({
            depth: decor.anchor === 'center' ? sp.y - 1000 : sp.y,
            paint: () => {
              withUprightAt(ctx, viewCam, decor, (usp) => {
                const animMs = spriteAnimTimeMsRef.current;
                switch (decor.propKey) {
                  case 'sfk_torch_pillar':
                    renderSfkPropPixel(ctx, usp.x, usp.y, 'sfk_torch_pillar', animMs, decorScale);
                    break;
                  case 'sm_banner_brazier':
                    renderSmPropPixel(ctx, usp.x, usp.y, 'sm_banner_brazier', animMs, decorScale);
                    break;
                  case 'sh_burning_alley':
                    renderShPropPixel(ctx, usp.x, usp.y, 'sh_burning_alley', animMs, decorScale);
                    break;
                  case 'sh_necrotic_rune':
                    renderShPropPixel(ctx, usp.x, usp.y, 'sh_necrotic_rune', animMs, decorScale);
                    break;
                  case 'zg_cauldron_frost':
                  case 'zg_cauldron_fire':
                  case 'zg_cauldron_toxic':
                    renderZgPropPixel(
                      ctx,
                      usp.x,
                      usp.y,
                      decor.propKey,
                      animMs,
                      decorScale,
                      'bottom-center'
                    );
                    break;
                  case 'ds_pillar':
                  case 'ds_resonance_crystal':
                  case 'ds_scorched_pit':
                    renderDsPropPixel(
                      ctx,
                      usp.x,
                      usp.y,
                      decor.propKey,
                      animMs,
                      decorScale,
                      decor.anchor
                    );
                    break;
                  case 'maze_void_torch':
                  case 'maze_mine_barrel':
                    renderCommonPropPixel(
                      ctx,
                      usp.x,
                      usp.y,
                      decor.propKey,
                      animMs,
                      decorScale,
                      decor.anchor
                    );
                    break;
                }
              });
            },
          });
        }

        const ent = mazeLayout.entrance;
        const ex = mazeLayout.exit;
        const entScale = (is20Man ? 0.34 : 0.42) / mazeBaseZoom;
        const exScale = (is20Man ? 0.44 : 0.54) / mazeBaseZoom;
        const entSp = worldToView(ent.x, ent.y, viewCam);
        mazeDepthItems.push({
          depth: entSp.y,
          paint: () => {
            withUprightAt(ctx, viewCam, ent, (usp) => {
              renderCommonPropPixel(
                ctx,
                usp.x,
                usp.y,
                'maze_entrance_marker',
                spriteAnimTimeMsRef.current,
                entScale
              );
            });
          },
        });
        const exSp = worldToView(ex.x, ex.y, viewCam);
        mazeDepthItems.push({
          depth: exSp.y,
          paint: () => {
            withUprightAt(ctx, viewCam, ex, (usp) => {
              renderCommonPropPixel(
                ctx,
                usp.x,
                usp.y,
                'maze_exit_portal',
                spriteAnimTimeMsRef.current,
                exScale
              );
            });
          },
        });

        // Trash Mobs — ISO upright billboard with depth sorting (screen size unchanged)
        // 迷宫小怪若距离坦克 ≤ 30 码 (240px)，自动将朝向转向坦克
        const mazePrimaryTank = units.find(
          (u) => u.role === 'TANK' && (u.isAlive ?? u.alive) && u.hp > 0
        );
        const mazeTankPos = mazePrimaryTank
          ? mazePrimaryTank.isPlayer
            ? playerPosRef.current
            : companionPositionsRef.current[mazePrimaryTank.id] || mazePrimaryTank.position
          : null;
        const MAZE_MOB_FACE_TANK_RANGE_PX = 240; // 30 码
        trashMobsRef.current.forEach(mob => {
          if (!mob.isDead && !mob.isTombstone && mazeTankPos) {
            const distToTank = Math.hypot(mazeTankPos.x - mob.x, mazeTankPos.y - mob.y);
            if (distToTank <= MAZE_MOB_FACE_TANK_RANGE_PX && distToTank > 1) {
              (mob as { facingRad?: number }).facingRad = Math.atan2(
                mazeTankPos.y - mob.y,
                mazeTankPos.x - mob.x
              );
            }
          }
          const mobSp = worldToView(mob.x, mob.y, viewCam);
          mazeDepthItems.push({
            depth: mobSp.y,
            paint: () => {
              withUprightAt(ctx, viewCam, { x: mob.x, y: mob.y }, (sp) => {
                const ox = mob.x;
                const oy = mob.y;
                mob.x = sp.x;
                mob.y = sp.y;
                const rawMobFacing =
                  typeof (mob as { facingRad?: number }).facingRad === 'number'
                    ? (mob as { facingRad?: number }).facingRad!
                    : undefined;
                drawTrashMob(ctx, mob, tickCount, is20Man, {
                  scale: getSceneMonsterScale('maze') * mazeEntityScaleFactor,
                  showName: false,
                  isSelected: mob.id === selectedUnitId,
                  facingRad:
                    rawMobFacing !== undefined
                      ? viewRelativeFacingRad(rawMobFacing, viewCam)
                      : undefined,
                });
                mob.x = ox;
                mob.y = oy;
              });
            },
          });
        });

        // Draw Party in Maze with Smooth Vector Interpolation (NO TELEPORTATION!)
        const sortedParty = [...units].sort((a, b) => {
          const isMeleeA = a.role === 'DPS' && (a.classId === 'ROGUE' || a.classId === 'DK' || a.classId === 'WARRIOR' || a.classId === 'PALADIN');
          const isMeleeB = b.role === 'DPS' && (b.classId === 'ROGUE' || b.classId === 'DK' || b.classId === 'WARRIOR' || b.classId === 'PALADIN');
          const orderA = a.role === 'TANK' ? 0 : isMeleeA ? 1 : a.role === 'DPS' ? 2 : 3;
          const orderB = b.role === 'TANK' ? 0 : isMeleeB ? 1 : b.role === 'DPS' ? 2 : 3;
          return orderA - orderB;
        });

        // Real-dungeon corridor formation: Tank(s) lead in front, Melee/Ranged/Healers follow within 20 yards along the walkable path
        const tankCount = sortedParty.filter((m) => m.role === 'TANK').length;
        const meleeList = sortedParty.filter(
          (m) => m.role === 'DPS' && (m.classId === 'ROGUE' || m.classId === 'DK' || m.classId === 'WARRIOR' || m.classId === 'PALADIN')
        );
        const rangedList = sortedParty.filter(
          (m) => m.role === 'DPS' && !(m.classId === 'ROGUE' || m.classId === 'DK' || m.classId === 'WARRIOR' || m.classId === 'PALADIN')
        );
        const healerList = sortedParty.filter((m) => m.role === 'HEALER');
        const maxTwentyYardsWorld = is20Man ? 28 : 26;
        const maxLateralWorld = Math.max(2.2, (mazeLayout.cellSize || 16) * 0.26);

        const mazeCharScale = getSceneCharacterScale('maze', is20Man) * mazeEntityScaleFactor;
        const mazeRenderUnits: Array<{
          u: Unit;
          rank: number;
          isPlayer: boolean;
          curPos: { x: number; y: number };
          unitSp: { x: number; y: number };
          mazeMoving: boolean;
          facingRad: number;
        }> = [];

        sortedParty.forEach((u, rank) => {
          const isPlayer = !!u.isPlayer;
          const isTank = u.role === 'TANK';
          const isMelee =
            u.role === 'DPS' &&
            (u.classId === 'ROGUE' || u.classId === 'DK' || u.classId === 'WARRIOR' || u.classId === 'PALADIN');
          const isHealer = u.role === 'HEALER';
          const inPackCombat = currentEncounterPack > 0;

          let distBehindTank = 0;
          let laneOffsetNorm = 0;

          if (isTank) {
            const tIdx = sortedParty.filter((m, i) => i < rank && m.role === 'TANK').length;
            distBehindTank = inPackCombat ? -2.5 : 0;
            if (tankCount > 1) {
              laneOffsetNorm = ((tIdx % 2 === 0 ? -1 : 1) * 0.55);
            }
          } else if (isMelee) {
            const mIdx = meleeList.indexOf(u);
            const mRow = is20Man ? Math.floor(mIdx / 3) : Math.floor(mIdx / 2);
            distBehindTank = (inPackCombat ? 4.5 : 7.0) + mRow * 4.5;
            const cols = is20Man ? 3 : 2;
            const col = mIdx % cols;
            laneOffsetNorm = cols === 3 ? (col - 1) * 0.78 : (col === 0 ? -0.68 : 0.68);
          } else if (isHealer) {
            const hIdx = healerList.indexOf(u);
            const hRow = is20Man ? Math.floor(hIdx / 3) : Math.floor(hIdx / 2);
            distBehindTank = (inPackCombat ? 19.0 : 20.0) + hRow * 4.0;
            const groupSize = Math.min(is20Man ? 3 : 2, Math.max(1, healerList.length - hRow * (is20Man ? 3 : 2)));
            const col = hIdx % (is20Man ? 3 : 2);
            laneOffsetNorm = groupSize <= 1 ? 0 : ((col / (groupSize - 1)) * 2 - 1) * 0.75;
          } else {
            const rIdx = rangedList.indexOf(u);
            const rRow = is20Man ? Math.floor(rIdx / 4) : Math.floor(rIdx / 2);
            distBehindTank = (inPackCombat ? 12.5 : 13.5) + rRow * 4.2;
            const cols = is20Man ? 4 : 2;
            const col = rIdx % cols;
            laneOffsetNorm = cols === 4 ? ((col / 3) * 2 - 1) * 0.92 : (col === 0 ? -0.72 : 0.72);
          }

          const clampedBehind = Math.min(maxTwentyYardsWorld, distBehindTank);
          const rankDist = Math.max(0, Math.min(totalMazeLen, mazeLeadDistRef.current - clampedBehind));
          const spinePos = getPointAlongMaze(rankDist);
          const pAhead = getPointAlongMaze(Math.min(totalMazeLen, rankDist + 3));
          const pBehind = getPointAlongMaze(Math.max(0, rankDist - 3));
          const tx = pAhead.x - pBehind.x;
          const ty = pAhead.y - pBehind.y;
          const tLen = Math.hypot(tx, ty) || 1;
          const nx = -ty / tLen;
          const ny = tx / tLen;

          const lateralOffset = laneOffsetNorm * maxLateralWorld;
          const targetPos: { x: number; y: number } = {
            x: spinePos.x + nx * lateralOffset,
            y: spinePos.y + ny * lateralOffset,
          };

          // Smooth Vector Lerp: Absolutely NO instant snapping/teleportation!
          const curPos = isPlayer
            ? playerPosRef.current
            : (companionPositionsRef.current[u.id] || { x: targetPos.x, y: targetPos.y });

          const dx = targetPos.x - curPos.x;
          const dy = targetPos.y - curPos.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 0.5) {
            // Cap step so encounter/timeline corrections never look like teleports
            const step = Math.min(
              dist,
              Math.min(8.5 * MAZE_TRAVERSE_SPEED_SCALE, Math.max(3.6 * MAZE_TRAVERSE_SPEED_SCALE, dist * 0.22 * MAZE_TRAVERSE_SPEED_SCALE))
            );
            curPos.x += (dx / dist) * step;
            curPos.y += (dy / dist) * step;
          } else {
            curPos.x = targetPos.x;
            curPos.y = targetPos.y;
          }

          if (isPlayer) {
            playerPosRef.current = curPos;
            const playerUnit = units.find(unit => unit.isPlayer);
            if (playerUnit) {
              playerUnit.position.x = curPos.x;
              playerUnit.position.y = curPos.y;
            }
          } else {
            companionPositionsRef.current[u.id] = curPos;
            u.position.x = curPos.x;
            u.position.y = curPos.y;
          }

          const mazeMoving = dist > 0.5 || currentEncounterPack === 0;
          (u as { isMoving?: boolean }).isMoving = mazeMoving;
          const actTarget = lastActionTargetByActorRef.current[u.id];
          let lookTarget: { x: number; y: number } | null = null;
          if (actTarget) {
            if (actTarget.targetId) {
              const mobHit = trashMobsRef.current.find((m) => m.id === actTarget.targetId);
              if (mobHit) lookTarget = { x: mobHit.x, y: mobHit.y };
              else {
                const allyHit = units.find((a) => a.id === actTarget.targetId);
                if (allyHit?.position) lookTarget = { x: allyHit.position.x, y: allyHit.position.y };
              }
            }
            if (!lookTarget && typeof actTarget.x === 'number' && typeof actTarget.y === 'number') {
              lookTarget = { x: actTarget.x, y: actTarget.y };
            }
          }
          const worldFacing = resolveUnitFacingRad({
            position: curPos,
            isMoving: mazeMoving && !lookTarget,
            moveDx: dist > 0.5 ? dx : tx,
            moveDy: dist > 0.5 ? dy : ty,
            targetPos: lookTarget,
            fallbackFacingRad: (u as { facingRad?: number }).facingRad,
          });
          (u as { facingRad?: number }).facingRad = worldFacing;
          const unitSp = worldToView(curPos.x, curPos.y, viewCam);
          mazeRenderUnits.push({
            u,
            rank,
            isPlayer,
            curPos: { x: curPos.x, y: curPos.y },
            unitSp,
            mazeMoving,
            facingRad: worldFacing,
          });
        });

        // 20 人本迷宫复用 Boss 房自动隐藏/重叠降不透明度策略（坦克、自己、焦点、目标排除，最少完整显示 5 人）
        const mazeOverlapDimmedIds = is20Man
          ? resolveBossRoomOverlapDimmedIds(
              mazeRenderUnits
                .filter((item) => isLivingFriendlyForOverlap(item.u))
                .map((item) => ({
                  id: item.u.id,
                  sx: item.unitSp.x,
                  sy: item.unitSp.y,
                  depth: item.unitSp.y,
                  isPlayer: item.isPlayer,
                  role: item.u.role,
                })),
              {
                is20Man: true,
                localPlayerId,
                selectedUnitId,
                focusTargetId,
                topThreatTargetIds: new Set<string>(),
                overlapW: Math.max(14, 36 * mazeCharScale),
                overlapH: Math.max(18, 50 * mazeCharScale),
                minFullOpacityCount: 5,
              }
            )
          : new Set<string>();

        mazeRenderUnits.forEach(({ u, rank, isPlayer, curPos, unitSp, mazeMoving, facingRad }) => {
          mazeDepthItems.push({
            depth: unitSp.y,
            paint: () => {
              withUprightAt(ctx, viewCam, curPos, (sp) => {
                const shouldDim = mazeOverlapDimmedIds.has(u.id);
                if (shouldDim) {
                  ctx.save();
                  ctx.globalAlpha *= 0.8;
                }
                const poseNowMs = Date.now();
                drawClassCharacter(ctx, u, sp, !!isPlayer, u.id === selectedUnitId, tickCount, rank, {
                  scale: mazeCharScale,
                  showName: false,
                  pixelScale: 0.92,
                  facingRad: stabilizeUnitViewFacing(u.id, viewRelativeFacingRad(facingRad, viewCam)),
                  isMoving: mazeMoving,
                  isHit: (unitHitUntilRef.current.get(u.id) ?? 0) > poseNowMs,
                  isCasting: (unitCastUntilRef.current.get(u.id) ?? 0) > poseNowMs,
                });
                if (shouldDim) {
                  ctx.restore();
                }
              });

              // 迷宫群活时地图不再绘制黄色竖条（群活读条已由 TravelRecovery HUD 统一展示）
            },
          });
        });

        const nowHit = performance.now();
        pruneHitFx(hitFxRef.current, nowHit);
        drawActivePixelVfxQueue(ctx, viewCam, nowHit, is20Man, mazeEntityScaleFactor, {
          collectDepthItems: mazeDepthItems,
          resolveDepthAt: (wx, wy) => worldToView(wx, wy, viewCam).y,
          charScale: getSceneCharacterScale('maze', is20Man) * mazeEntityScaleFactor,
        });
        mazeDepthItems.sort((a, b) => a.depth - b.depth);
        for (const item of mazeDepthItems) item.paint();

        // Floating SCT — screen-space upright matching Boss Room SCT style, scaled to maze character proportions
        const now = Date.now();
        encounterSCTRef.current = encounterSCTRef.current.filter(item => now - item.createdAt < 1200);
        encounterSCTRef.current.forEach(item => {
          const age = now - item.createdAt;
          const progress = age / 1200;
          const yOffset = Math.sin(progress * Math.PI * 0.5) * 24;
          const alpha = Math.max(0, 1 - Math.pow(progress, 1.4));
          let hash = 0;
          for (let i = 0; i < item.id.length; i++) hash = (hash << 5) - hash + item.id.charCodeAt(i);
          const xJitter = (Math.abs(hash) % 24) - 12;
          const basePx = item.isCrit ? 11.5 : 9.5;
          const fontPx = is20Man ? basePx * 0.88 : basePx;
          const headLift = is20Man ? 16 : 22;
          const screenFeet = worldToView(item.x, item.y, viewCam);
          enterScreenSpaceFromIso(ctx, viewCam);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(screenFeet.x + xJitter, screenFeet.y - headLift - yOffset);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `bold ${fontPx}px "Microsoft YaHei", sans-serif`;
          ctx.lineWidth = item.isCrit ? 2.4 : 2.0;
          ctx.strokeStyle = '#000000';
          ctx.strokeText(item.text, 0, 0);
          ctx.fillStyle = item.color;
          ctx.fillText(item.text, 0, 0);
          ctx.restore();
          ctx.restore();
        });

        // Layer: terrain < trash & characters & VFX (depth-sorted) < hit FX < injured trash HP bars (friendly HP bars & names hidden in maze)
        drawHitFx(ctx, hitFxRef.current, nowHit, hitFxFilter);
        const mazeMonsterEffScale = getSceneMonsterScale('maze') * mazeEntityScaleFactor;
        for (const mob of trashMobsRef.current) {
          if (mob.isDead || mob.isTombstone || mob.hp <= 0 || mob.hp >= mob.maxHp) continue;
          withUprightAt(ctx, viewCam, { x: mob.x, y: mob.y }, (sp) => {
            drawMazeTrashHpBar(ctx, mob, sp, mazeMonsterEffScale);
          });
        }

        // Restore context to screen coordinates and apply radial vignette to fade edges naturally
        ctx.restore();
        drawMazeCavernVignetteScreen(ctx, width, height);
        const mazeRenderEndPerf = performance.now();
        const mazeFrameGap = Math.max(1, mazeRenderEndPerf - lastRenderEndPerfMs);
        lastRenderEndPerfMs = mazeRenderEndPerf;
        combatCanvasDebugTelemetry.fps = Math.min(
          120,
          Math.max(1, Math.round(combatCanvasDebugTelemetry.fps * 0.8 + (1000 / mazeFrameGap) * 0.2))
        );
        combatCanvasDebugTelemetry.runPhase = runPhase;
        combatCanvasDebugTelemetry.viewMode = viewCam.mode;
        const mazeBounds = resolveActiveZoomBounds(true, isGmModeRef.current, is20Man);
        combatCanvasDebugTelemetry.viewZoom = Number(
          (viewCam.zoom && viewCam.zoom > 0 ? viewCam.zoom : 1).toFixed(2)
        );
        combatCanvasDebugTelemetry.viewZoomRaw = Number(mazeZoomRef.current.toFixed(2));
        combatCanvasDebugTelemetry.viewZoomMin = Number(mazeBounds.minZoom.toFixed(2));
        combatCanvasDebugTelemetry.viewZoomMax = Number(mazeBounds.maxZoom.toFixed(2));
        const mazePitchBounds = getIsoPitchBounds(isGmModeRef.current);
        combatCanvasDebugTelemetry.viewPitchDeg = Math.round(mazePitchDegRef.current);
        combatCanvasDebugTelemetry.viewPitchMin = mazePitchBounds.min;
        combatCanvasDebugTelemetry.viewPitchMax = mazePitchBounds.max;
        const activeMazeMobs =
          currentEncounterPack > 0
            ? (trashMobsRef.current || []).filter(
                (m) => m.isEncounter && m.packIndex === currentEncounterPack && !m.isDead && !m.isTombstone
              )
            : (trashMobsRef.current || []).filter((m) => !m.isDead && !m.isTombstone);
        combatCanvasDebugTelemetry.mazeMobNames = Array.from(
          new Set(
            activeMazeMobs
              .map((m) => m.name)
              .filter((n): n is string => Boolean(n && n.trim()))
          )
        );
        combatCanvasDebugTelemetry.updatedAtMs = Date.now();

        animId = requestAnimationFrame(render);
        return;
      }

      // ── STAGE B: PULL_APPROACH — continue from maze positions; AI settle by tank→boss range ───
      if (runPhase === 'PULL_APPROACH') {
        const bossStand = bossPosRef.current;
        const tankUnit = units.find(u => u.role === 'TANK') || units[0];
        const playerIsTank = !!(tankUnit && tankUnit.isPlayer);
        const leftEntry = { x: 110, y: 180 };

        // Capture current maze/world positions once — never teleport to left door
        if (approachElapsedRef.current === 0) {
          const startSnap: Record<string, { x: number; y: number }> = {};
          units.forEach((u, rank) => {
            let entry: { x: number; y: number };
            if (u.isPlayer) {
              entry = { ...playerPosRef.current };
            } else if (companionPositionsRef.current[u.id]) {
              entry = { ...companionPositionsRef.current[u.id] };
            } else if (u.position) {
              entry = { x: u.position.x, y: u.position.y };
            } else {
              entry = {
                x: leftEntry.x - rank * 12,
                y: leftEntry.y + ((rank % 2 === 0 ? -1 : 1) * 10),
              };
            }
            startSnap[u.id] = entry;
            if (u.isPlayer) {
              playerPosRef.current = { ...entry };
            } else {
              companionPositionsRef.current[u.id] = { ...entry };
            }
            if (u.position) {
              u.position.x = entry.x;
              u.position.y = entry.y;
            }
          });
          approachStartPositionsRef.current = startSnap;
        }

        approachElapsedRef.current += 16;

        // Tank combat stand (progress reference)
        const tankIdx = Math.max(0, units.findIndex(u => u.id === tankUnit?.id));
        const tankDest = tankUnit
          ? getCombatFormationPos(tankUnit, tankIdx, bossStand, 1)
          : { x: 445, y: 180 };

        // ── Player tank: free move; soft auto-walk toward stand if idle (no onPlayerMove — that cancelled casts / side-effects) ──
        if (playerIsTank && canMove) {
          const playerMoving =
            moveX !== 0 || moveY !== 0 || !!clickTargetRef.current || !!autoApproachTarget;
          if (!playerMoving) {
            const dx = tankDest.x - playerPosRef.current.x;
            const dy = tankDest.y - playerPosRef.current.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 2) {
              const step = Math.min(dist, 3.6);
              playerPosRef.current.x += (dx / dist) * step;
              playerPosRef.current.y += (dy / dist) * step;
              if (tankUnit.position) {
                tankUnit.position.x = playerPosRef.current.x;
                tankUnit.position.y = playerPosRef.current.y;
              }
            }
          }
        }

        // Resolve current tank world position
        let tankPos = leftEntry;
        if (tankUnit?.isPlayer) {
          tankPos = { ...playerPosRef.current };
        } else if (tankUnit) {
          // AI tank marches on the timed path toward its stand
          const timed = Math.min(1, approachElapsedRef.current / 3500);
          const timedEase = 1 - Math.pow(1 - timed, 2.2);
          const start = approachStartPositionsRef.current[tankUnit.id] || leftEntry;
          tankPos = {
            x: start.x + timedEase * (tankDest.x - start.x),
            y: start.y + timedEase * (tankDest.y - start.y),
          };
          companionPositionsRef.current[tankUnit.id] = { ...tankPos };
          if (tankUnit.position) {
            tankUnit.position.x = tankPos.x;
            tankUnit.position.y = tankPos.y;
          }
        }

        // Formation progress = how close the tank is to the boss (closer → AI more settled)
        const entryDist = Math.hypot(leftEntry.x - bossStand.x, leftEntry.y - bossStand.y);
        const engageDist = 72; // ~fully in position when tank is this close to boss
        const tankBossDist = Math.hypot(tankPos.x - bossStand.x, tankPos.y - bossStand.y);
        const distProgress = Math.max(
          0,
          Math.min(1, (entryDist - tankBossDist) / Math.max(1, entryDist - engageDist))
        );
        // When no player tank, also allow the timed cinematic to finish the pull
        const timedProgress = playerIsTank
          ? 0
          : Math.min(1, approachElapsedRef.current / 3500);
        const progress = Math.max(distProgress, timedProgress);
        const ease = progress * progress * (3 - 2 * progress); // smoothstep

        ctx.fillStyle = '#080812';
        ctx.fillRect(0, 0, width, height);

        if (playerIsTank) {
          ctx.fillStyle = '#FFD700';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            `🛡️ 主坦靠近首领，队友随距离落位（${Math.round(progress * 100)}%）· WASD 移动开怪`,
            width / 2,
            42
          );
        }

        applyCanvasViewTransform(ctx, viewCam);
        drawMazeCavernFloorWorld(ctx, viewCam, width, height, mazeTheme, is20Man);
        enterScreenSpaceFromIso(ctx, viewCam);
        drawMazeCavernVignetteScreen(ctx, width, height);
        ctx.restore();

        // Update approach stands, then paint boss+party by camera depth
        {
          type DepthSprite = { depth: number; paint: () => void };
          const sprites: DepthSprite[] = [];

          if (bossUnit) {
            sprites.push({
              depth: viewDepthKey(bossStand.x, bossStand.y, viewCam),
              paint: () => {
                withUprightAt(ctx, viewCam, bossStand, (sp) => {
                  drawBossModel(ctx, bossUnit, sp, bossUnit.id === selectedUnitId, tickCount, false, {
                    showName: prefs.showBossName && !prefs.showBossHp,
                    scale: getSceneBossScale('maze'),
                  });
                });
              },
            });
          } else {
            sprites.push({
              depth: viewDepthKey(bossStand.x, bossStand.y, viewCam),
              paint: () => {
                ctx.save();
                ctx.translate(bossStand.x, bossStand.y);
                ctx.fillStyle = 'rgba(0,0,0,0.5)';
                ctx.beginPath();
                ctx.ellipse(0, 36, 48, 18, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#7f1d1d';
                ctx.fillRect(-28, -36, 56, 64);
                if (prefs.showBossName && !prefs.showBossHp) {
                  ctx.fillStyle = '#FFE08A';
                  ctx.font = `bold ${Math.max(7, Math.round(12 * 0.85))}px sans-serif`;
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  const label = `💀 ${targetBossName || '首领'}`;
                  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
                  ctx.lineWidth = 2;
                  ctx.strokeText(label, 0, -78 + 6);
                  ctx.fillText(label, 0, -78 + 6);
                  ctx.textBaseline = 'alphabetic';
                }
                ctx.restore();
              },
            });
          }

          units.forEach((u, idx) => {
            const start = approachStartPositionsRef.current[u.id] || { x: 100, y: 180 };
            const dest = getCombatFormationPos(u, idx, bossStand, 1);

            if (u.isPlayer && playerIsTank) {
              if (u.position) {
                u.position.x = playerPosRef.current.x;
                u.position.y = playerPosRef.current.y;
              }
              const pos = { ...playerPosRef.current };
              const showNm = shouldShowCombatName(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
              const showHp = shouldShowUnitHpBar(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
              sprites.push({
                depth: viewDepthKey(pos.x, pos.y, viewCam),
                paint: () => {
                  withUprightAt(ctx, viewCam, pos, (sp) => {
                    drawClassCharacter(ctx, u, sp, true, u.id === selectedUnitId, tickCount, idx, {
                      scale: 0.60 * combatSpriteScale * GLOBAL_CHARACTER_SCALE * ROOM_CHARACTER_SCALE,
                      showName: showNm && !showHp,
                      isMoving: ease < 1,
                    });
                  });
                },
              });
              return;
            }

            if (u.role === 'TANK' && !u.isPlayer) {
              const pos = { ...tankPos };
              const showNm = shouldShowCombatName(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
              const showHp = shouldShowUnitHpBar(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
              sprites.push({
                depth: viewDepthKey(pos.x, pos.y, viewCam),
                paint: () => {
                  withUprightAt(ctx, viewCam, pos, (sp) => {
                    drawClassCharacter(ctx, u, sp, false, u.id === selectedUnitId, tickCount, idx, {
                      scale: 0.60 * combatSpriteScale * GLOBAL_CHARACTER_SCALE * ROOM_CHARACTER_SCALE,
                      showName: showNm && !showHp,
                      isMoving: ease < 1,
                    });
                  });
                },
              });
              return;
            }

            const desired = {
              x: start.x + ease * (dest.x - start.x),
              y: start.y + ease * (dest.y - start.y),
            };
            const cur = u.isPlayer
              ? playerPosRef.current
              : companionPositionsRef.current[u.id] || { ...start };
            const dx = desired.x - cur.x;
            const dy = desired.y - cur.y;
            const dist = Math.hypot(dx, dy);
            const maxStep = 2.2 + ease * 2.8;
            if (dist > 0.5) {
              const step = Math.min(dist, maxStep);
              cur.x += (dx / dist) * step;
              cur.y += (dy / dist) * step;
            } else {
              cur.x = desired.x;
              cur.y = desired.y;
            }

            if (u.isPlayer) {
              playerPosRef.current = { x: cur.x, y: cur.y };
            } else {
              companionPositionsRef.current[u.id] = { x: cur.x, y: cur.y };
            }
            if (u.position) {
              u.position.x = cur.x;
              u.position.y = cur.y;
            }
            const pos = { x: cur.x, y: cur.y };
            const showNm = shouldShowCombatName(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
            const showHp = shouldShowUnitHpBar(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
            sprites.push({
              depth: viewDepthKey(pos.x, pos.y, viewCam),
              paint: () => {
                withUprightAt(ctx, viewCam, pos, (sp) => {
                  drawClassCharacter(ctx, u, sp, !!u.isPlayer, u.id === selectedUnitId, tickCount, idx, {
                    scale: 0.60 * combatSpriteScale * GLOBAL_CHARACTER_SCALE * ROOM_CHARACTER_SCALE,
                    showName: showNm && !showHp,
                    isMoving: dist > 0.5,
                  });
                });
              },
            });
          });

          sprites.sort((a, b) => a.depth - b.depth);
          for (const s of sprites) s.paint();
        }



        // HP bars & overhead names above models — upright billboards
        if (bossUnit && prefs.showBossHp) {
          withUprightAt(ctx, viewCam, bossStand, (sp) => {
            drawBossHpBar(ctx, bossUnit, sp, {
              name: prefs.showBossName ? bossUnit.name : null,
              modelScale: getSceneBossScale('maze'),
            });
          });
        }
        const approachCharEffScale = 0.60 * combatSpriteScale * GLOBAL_CHARACTER_SCALE * ROOM_CHARACTER_SCALE;
        units.forEach((u) => {
          if (!((u.isAlive ?? u.alive) && u.hp > 0)) return;
          const showHp = shouldShowUnitHpBar(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
          const showNm = shouldShowCombatName(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
          if (!showHp && !showNm) return;
          let pos: { x: number; y: number };
          if (u.isPlayer && playerIsTank) pos = playerPosRef.current;
          else if (u.role === 'TANK' && !u.isPlayer) pos = tankPos;
          else if (u.isPlayer) pos = playerPosRef.current;
          else pos = companionPositionsRef.current[u.id] || { x: 100, y: 180 };
          withUprightAt(ctx, viewCam, pos, (sp) => {
            if (showHp) {
              drawUnitHpBar(ctx, u, sp, {
                charScale: approachCharEffScale,
                name: showNm ? u.name : null,
              });
            } else if (showNm) {
              drawUnitOverheadName(ctx, u, sp, {
                charScale: approachCharEffScale,
              });
            }
          });
        });

        // Pull once: grace so left-door snap + boss paint always happen first
        const pullRange = 110;
        const approachGraceMs = 450;
        const canPull =
          !approachPullFiredRef.current &&
          approachElapsedRef.current >= approachGraceMs &&
          (tankBossDist <= pullRange || progress >= 0.98);
        if (canPull) {
          approachPullFiredRef.current = true;
          pullShoutRef.current = `🛡️ ${tankUnit ? tankUnit.name : '主坦'}: "就位！开怪！"`;
          if (onApproachComplete) onApproachComplete();
        }

        ctx.restore();
        animId = requestAnimationFrame(render);
        return;
      }

      // ── STAGE C: BOSS_COMBAT & OTHER PHASES ──────────────────────────────────
      ctx.fillStyle = '#080812';
      ctx.fillRect(0, 0, width, height);

      // Top guide text if combat not started
      if (runPhase === 'LOBBY') {
        ctx.fillStyle = '#64748B';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⏳ 副本准备中 · 请在冒险大厅配置专精与动作条后启程', width / 2, 35);
      } else if (runPhase === 'WIPE_VOTE') {
        ctx.fillStyle = '#EF4444';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💀 全团覆灭 · 正在进行灭团处置投票 · 满血原地重试或返回集结点', width / 2, 35);
      } else if (runPhase === 'SUMMARY') {
        ctx.fillStyle = '#10B981';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏆 全通凯旋！首领战斗报告已生成，可在详情面板查阅 DPS/HPS 分解', width / 2, 35);
      }

      applyCanvasViewTransform(ctx, viewCam);
      drawMazeCavernFloorWorld(ctx, viewCam, width, height, mazeTheme, is20Man);
      enterScreenSpaceFromIso(ctx, viewCam);
      drawMazeCavernVignetteScreen(ctx, width, height);
      ctx.restore();

      // Priest lightwell & Shaman totems are rendered in the main WORLD_ENTITY depth queue (same layer as adds, lowest preemption priority)

      // Active Ground Effects → fill-only AoE rings (no edge stroke) + totem/cone overlays
      const nowFx = performance.now();
      const unitsById = new Map<string, Unit>();
      for (const u of units) unitsById.set(u.id, u);
      if (bossUnit) unitsById.set(bossUnit.id, bossUnit);
      const livingAdds = enemyUnitsRef.current.filter(
        (e) => (!bossUnit || e.id !== bossUnit.id) && (e.isAlive ?? e.alive) && e.hp > 0
      );
      for (const add of livingAdds) unitsById.set(add.id, add);
      unitsByIdRef.current = unitsById;

      if (pendingAoeActionsRef.current.length > 0) {
        const batch = pendingAoeActionsRef.current.splice(0, pendingAoeActionsRef.current.length);
        aoeRingsRef.current = ingestCombatActionsAsRings(
          aoeRingsRef.current,
          batch,
          unitsById,
          nowFx,
          aoeSeenActionIdsRef.current
        );
        ingestCombatActionsAsClassAoePulses(classAoePulsesRef.current, {
          actions: batch,
          unitsById,
          seenIds: classAoePulseSeenIdsRef.current,
          now: nowFx,
        });
        const resolvePos = (unitId: string) => {
          const u = unitsById.get(unitId);
          if (!u) return null;
          if (u.isPlayer) return { ...playerPosRef.current };
          const c = companionPositionsRef.current[unitId];
          if (c) return { ...c };
          if (bossUnit && unitId === bossUnit.id) return { ...bossPosRef.current };
          if (u.position) return { x: u.position.x, y: u.position.y };
          return null;
        };
        ingestCombatActionsAsHitFx(hitFxRef.current, {
          actions: batch,
          unitsById,
          seenIds: hitFxSeenIdsRef.current,
          now: nowFx,
          bossName: bossUnit?.name,
          localPlayerId,
          resolvePos,
          resolveScale: (unitId) => {
            const u = unitsById.get(unitId);
            if (!u) return 1;
            if (u.classId === 'BOSS' || u.unitKind === 'BOSS') return HIT_FX_BOSS_SIZE_MULT;
            return 1;
          },
        });
        // Cap seen-id set to avoid unbounded growth
        if (aoeSeenActionIdsRef.current.size > 200) {
          aoeSeenActionIdsRef.current = new Set(Array.from(aoeSeenActionIdsRef.current).slice(-80));
        }
        if (classAoePulseSeenIdsRef.current.size > 200) {
          classAoePulseSeenIdsRef.current = new Set(Array.from(classAoePulseSeenIdsRef.current).slice(-80));
        }
        if (hitFxSeenIdsRef.current.size > 200) {
          hitFxSeenIdsRef.current = new Set(Array.from(hitFxSeenIdsRef.current).slice(-80));
        }
      }
      // 随 Boss 移动的地面光环（如旋风斩、过载碾压）：锚定平滑后的 bossPosRef，消除帧间抖动
      if (bossUnit) {
        for (const eff of groundEffects) {
          if (
            eff.ownerId === bossUnit.id &&
            (eff.spellId === 'whirlwind' || eff.spellId === 'overdrive')
          ) {
            eff.x = bossPosRef.current.x;
            eff.y = bossPosRef.current.y;
          }
        }
      }
      const beforeVfxAndRingsPerf = performance.now();
      let ringsAndGroundCostMs = 0;
      let linksAndBuffCostMs = 0;
      let beamsOnlyCostMs = 0;
      let buffTextOnlyCostMs = 0;
      let hpBarsOnlyCostMs = 0;
      let pixelVfxOnlyCostMs = 0;
      let ccImprisonOnlyCostMs = 0;
      const beforeRingsAndGroundPerf = performance.now();
      aoeRingsRef.current = syncPersistentRingsFromGround(
        aoeRingsRef.current,
        groundEffects,
        unitsById,
        nowFx
      );
      const baseRingRadiusPx = 36;
      const zoomFactor = viewCam.zoom && viewCam.zoom > 0 ? viewCam.zoom : 1;
      const groundPitch = viewCam.mode === 'ISO' ? (viewCam.pitchSin ?? 0.72) : 1;

      const drawGeneralRingAtWorld = (
        wx: number,
        wy: number,
        radiusPx: number | undefined,
        theme: PixelVfxTheme
      ) => {
        const effR = Math.max(4, radiusPx || 45);
        // general_ring 在 80x80 画布中为正圆（半径严格 36px），缩放 effR / 36 * zoom 后再按 groundPitch 纵深投影，
        // 与世界空间欧氏距离半径 1:1 严格对齐且无大半径裁切
        const ringScale = (effR / baseRingRadiusPx) * zoomFactor;
        const rSp = worldToView(wx, wy, viewCam);
        const progress = (nowFx % 1200) / 1200;
        enterScreenSpaceFromIso(ctx, viewCam);
        ctx.save();
        ctx.translate(rSp.x, rSp.y);
        ctx.scale(1, groundPitch);
        renderPixelVfx(ctx, {
          kind: 'general_ring',
          theme,
          fromX: 0,
          fromY: 0,
          toX: 0,
          toY: 0,
          progress,
          timeMs: nowFx,
          scale: ringScale,
          radiusPx: effR,
        });
        ctx.restore();
        ctx.restore();
        return ringScale;
      };

      const ringScaleByKey = new Map<string, number>();

      for (const ring of aoeRingsRef.current) {
        if (!showAoeTone(ring.tone)) continue;
        const rKey = (ring.spellId || '').toLowerCase();
        const ringTheme: PixelVfxTheme = resolveAoeRingVisualTheme({
          spellId: ring.spellId,
          tone: ring.tone,
          visualTheme: ring.visualTheme,
        });
        const rScale = drawGeneralRingAtWorld(ring.x, ring.y, ring.radius, ringTheme);
        if (rKey) ringScaleByKey.set(rKey, rScale);
      }

      let crystalGeCount = 0;
      let crystalRingCount = 0;
      let crystalSkipReason = 'none';
      for (const r of aoeRingsRef.current) {
        const rk = (r.spellId || '').toLowerCase();
        if (rk.includes('resonating_crystal') || rk.includes('共鸣水晶')) crystalRingCount++;
      }

      for (const eff of groundEffects || []) {
        if (eff.kind === 'CONE_WARNING' || eff.kind === 'TOTEM') continue;
        const eSid = (eff.spellId || '').toLowerCase();
        const isCrystalEff = eSid.includes('resonating_crystal') || eSid.includes('共鸣水晶');
        if (isCrystalEff) crystalGeCount++;
        const isUtilityZone = eff.kind === 'UTILITY_ZONE';
        const isHealZone = !isUtilityZone && eff.kind === 'HEAL_ZONE';
        const isDamageEff = eff.kind === 'DAMAGE_ZONE';

        if (!isHealZone && !isDamageEff && !isUtilityZone) {
          if (isCrystalEff) crystalSkipReason = `zoneKind:${eff.kind}`;
          continue;
        }
        if (isHealZone && !prefs.showHealTerrain) {
          if (isCrystalEff) crystalSkipReason = 'hideHeal';
          continue;
        }
        if (isDamageEff && !prefs.showDamageTerrain) {
          if (isCrystalEff) crystalSkipReason = 'hideDmg';
          continue;
        }
        if (isUtilityZone && !prefs.showBuffTerrain && !prefs.showDamageTerrain) {
          if (isCrystalEff) crystalSkipReason = 'hideMech';
          continue;
        }

        const alreadyDrawnByRing = aoeRingsRef.current.some(
          (r) =>
            r.id === eff.id ||
            (Math.hypot(r.x - eff.x, r.y - eff.y) < 12 &&
              ((isHealZone && r.tone === 'HEAL') ||
                (isUtilityZone && r.tone === 'FRIENDLY') ||
                (isDamageEff && r.tone === 'ENEMY')))
        );
        if (alreadyDrawnByRing) {
          if (isCrystalEff) crystalSkipReason = `ring(${Math.round(eff.x)},${Math.round(eff.y)})`;
          continue;
        }
        if (isCrystalEff) crystalSkipReason = `draw(${Math.round(eff.x)},${Math.round(eff.y)})`;
        const effTheme: PixelVfxTheme = resolveAoeRingVisualTheme({
          groundKind: eff.kind,
          spellId: eff.spellId,
          visualTheme: eff.visualTheme,
        });
        const eScale = drawGeneralRingAtWorld(
          eff.x,
          eff.y,
          eff.radius,
          effTheme
        );
        if (eSid) ringScaleByKey.set(eSid, eScale);
      }
      combatCanvasDebugTelemetry.crystalDebugInfo = `ge=${crystalGeCount}/ring=${crystalRingCount}/${crystalSkipReason}`;

      // 2. 地面效果自身特效：颗粒尺度随角色分辨率自适应，避免大半径地面圈把颗粒像素等比放大到遮挡战局
      type GroundDepthDraw = { depth: number; paint: () => void };
      const groundDepthDraws: GroundDepthDraw[] = [];
      const battleCharParticleScale = resolveAoeParticlePixelScale(
        getSceneCharacterScale('battle', is20Man),
        zoomFactor
      );
      const healZoneEffects = (groundEffects || []).filter(
        (g) =>
          g.kind === 'HEAL_ZONE' &&
          !/healing_rain|healing_tide|治疗之雨|治疗之潮|morchok_pillar|ds_pillar|碎石柱|躲柱子|pillar_cover|pillar_shelter/i.test(
            `${g.spellId || ''}`
          ) &&
          (g.remainingMs == null || g.remainingMs > 0)
      );

      for (const hz of healZoneEffects) {
        const zSp = worldToView(hz.x, hz.y, viewCam);
        groundDepthDraws.push({
          depth: zSp.y,
          paint: () => {
            enterScreenSpaceFromIso(ctx, viewCam);
            ctx.save();
            ctx.translate(zSp.x, zSp.y);
            ctx.scale(1, groundPitch);
            ctx.translate(-zSp.x, -zSp.y);
            renderPixelVfx(ctx, {
              kind: 'heal_aoe',
              theme: 'nature',
              fromX: zSp.x,
              fromY: zSp.y,
              toX: zSp.x,
              toY: zSp.y,
              progress: (nowFx % 1200) / 1200,
              timeMs: nowFx,
              scale: battleCharParticleScale,
              radiusPx: Math.min(180, (hz.radius || 65) * zoomFactor),
            });
            ctx.restore();
            ctx.restore();
          },
        });
      }

      const healingRainEffects = (groundEffects || []).filter(
        (g) =>
          g.kind === 'HEAL_ZONE' &&
          /healing_rain|治疗之雨/i.test(`${g.spellId || ''}`) &&
          (g.remainingMs == null || g.remainingMs > 0)
      );

      for (const hr of healingRainEffects) {
        const zSp = worldToView(hr.x, hr.y, viewCam);
        groundDepthDraws.push({
          depth: zSp.y,
          paint: () => {
            enterScreenSpaceFromIso(ctx, viewCam);
            ctx.save();
            renderPixelVfx(ctx, {
              kind: 'ranged_aoe',
              theme: 'frost',
              fromX: zSp.x,
              fromY: zSp.y,
              toX: zSp.x,
              toY: zSp.y,
              progress: (nowFx % 1200) / 1200,
              timeMs: nowFx,
              scale: battleCharParticleScale,
              radiusPx: Math.min(180, (hr.radius || 60) * zoomFactor),
            });
            ctx.restore();
            ctx.restore();
          },
        });
      }

      for (const hv of healPixelVfxRef.current) {
        if (hv.kind !== 'boss_ground') continue;
        const elapsed = nowFx - hv.startedAtMs;
        if (!hv.loop && elapsed >= hv.durationMs) continue;
        const rawProg = elapsed / Math.max(1, hv.durationMs);
        const progress = hv.loop ? rawProg % 1 : Math.min(1, rawProg);
        const fromSp = worldToView(hv.fromX, hv.fromY, viewCam);
        const toSp = worldToView(hv.toX, hv.toY, viewCam);
        const hvScale = Math.round(Math.min(2.4, Math.max(0.6, hv.scale * 0.55 * zoomFactor)) * 20) / 20;
        groundDepthDraws.push({
          depth: toSp.y,
          paint: () => {
            enterScreenSpaceFromIso(ctx, viewCam);
            ctx.save();
            ctx.translate(toSp.x, toSp.y);
            ctx.scale(1, groundPitch);
            ctx.translate(-toSp.x, -toSp.y);
            renderPixelVfx(ctx, {
              kind: hv.kind,
              theme: hv.theme,
              fromX: fromSp.x,
              fromY: fromSp.y,
              toX: toSp.x,
              toY: toSp.y,
              progress,
              timeMs: nowFx,
              scale: hvScale,
            });
            ctx.restore();
            ctx.restore();
          },
        });
      }

      if (groundDepthDraws.length > 0) {
        groundDepthDraws.sort((a, b) => a.depth - b.depth);
        for (const item of groundDepthDraws) {
          item.paint();
        }
      }

      // Prune legacy class pulses so old feathered circles never mix in
      pruneClassAoePulses(classAoePulsesRef.current, nowFx);

      // Carrier & ground target reticle rings (unified pixel VFX)
      for (const u of units) {
        const bombBuff = u.buffs?.find((b) => b.spellId === 'chest_bomb');
        if (!bombBuff || !(u.isAlive ?? u.alive) || u.hp <= 0) continue;
        const cPos = u.isPlayer
          ? playerPosRef.current
          : companionPositionsRef.current[u.id] || u.position;
        if (!cPos) continue;
        const bSp = worldToView(cPos.x, cPos.y, viewCam);
        enterScreenSpaceFromIso(ctx, viewCam);
        ctx.save();
        ctx.translate(bSp.x, bSp.y);
        ctx.scale(1, groundPitch);
        ctx.translate(-bSp.x, -bSp.y);
        renderPixelVfx(ctx, {
          kind: 'boss_ground',
          theme: 'fire',
          fromX: bSp.x,
          fromY: bSp.y,
          toX: bSp.x,
          toY: bSp.y,
          progress: (nowFx % 1100) / 1100,
          timeMs: nowFx,
          scale: battleCharParticleScale * 1.1,
        });
        ctx.restore();
        ctx.restore();
      }
      for (const u of units) {
        const ballBuff = u.buffs?.find((b) => b.spellId === 'black_blood_ball_carrier');
        if (!ballBuff || !(u.isAlive ?? u.alive)) continue;
      }
      if (groundTargetState && mouseCanvasPosRef.current) {
        const { x, y } = mouseCanvasPosRef.current;
        const { radius, maxRange } = groundTargetState;
        const pPos = playerPosRef.current;
        const dist = Math.hypot(x - pPos.x, y - pPos.y);
        const inCanvas = x >= 30 && x <= width - 30 && y >= 30 && y <= height - 30;
        const isAllowed = inCanvas && dist <= maxRange;
        const gtTheme: PixelVfxTheme = resolveAoeRingVisualTheme({
          spellId: groundTargetState.spellId,
          groundKind: /blizzard|death_and_decay|dnd|rain_of_fire|flamestrike|frozen_orb/i.test(
            groundTargetState.spellId || ''
          )
            ? 'DAMAGE_ZONE'
            : /spirit_link|mana_tide|windfury|barrier/i.test(groundTargetState.spellId || '')
              ? 'TOTEM'
              : 'HEAL_ZONE',
        });
        drawGeneralRingAtWorld(x, y, radius || 45, isAllowed ? gtTheme : 'fire');
        withUprightAt(ctx, viewCam, { x, y: y + radius }, (sp) => {
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = isAllowed ? '#E2E8F0' : '#F87171';
          ctx.fillText(isAllowed ? '左键释放' : '超出范围', sp.x, sp.y + 14);
        });
      }

      // Prune legacy hitFx so old vector/canvas FX never mix in
      pruneHitFx(hitFxRef.current, nowFx);

      const sceneUprightProps: Array<{ depth: number; preemptionPriority?: number; paint: () => void }> = [];
      for (const effect of groundEffects) {
        const effSpellLower = (effect.spellId || '').toLowerCase();
        const sfkPropForEffect: SfkPropId | null =
          effSpellLower.includes('desecrat') || effSpellLower.includes('亵渎')
            ? 'sfk_desecration'
            : effSpellLower.includes('ice_shard') ||
                effSpellLower.includes('ice_shards') ||
                effSpellLower.includes('寒冰碎片') ||
                effSpellLower.includes('冰刺')
              ? 'sfk_ice_shards'
              : effSpellLower.includes('torch_pillar') || effSpellLower.includes('石柱火把')
                ? 'sfk_torch_pillar'
                : null;
        if (sfkPropForEffect) {
          const drawSfk = () => {
            withUprightAt(ctx, viewCam, { x: effect.x, y: effect.y }, (sp) => {
              renderSfkPropPixel(ctx, sp.x, sp.y, sfkPropForEffect, spriteAnimTimeMsRef.current, 0.85);
            });
          };
          if (sfkPropForEffect === 'sfk_torch_pillar') {
            sceneUprightProps.push({ depth: viewDepthKey(effect.x, effect.y, viewCam), paint: drawSfk });
          } else {
            drawSfk();
          }
          continue;
        }
        const dmPropForEffect: DmPropId | null =
          effSpellLower.includes('firewall') ||
          effSpellLower.includes('fire_wall') ||
          effSpellLower.includes('火墙')
            ? 'dm_firewall'
            : effSpellLower.includes('sticky') || effSpellLower.includes('粘性炸弹')
              ? 'dm_sticky_bomb'
              : effSpellLower.includes('good_food') || effSpellLower.includes('好食物')
                ? 'dm_good_food'
                : effSpellLower.includes('bad_food') || effSpellLower.includes('坏食物')
                  ? 'dm_bad_food'
                  : null;
        if (dmPropForEffect) {
          withUprightAt(ctx, viewCam, { x: effect.x, y: effect.y }, (sp) => {
            const propScale = dmPropForEffect === 'dm_firewall' ? 0.56 : 0.88;
            renderDmPropPixel(ctx, sp.x, sp.y, dmPropForEffect, spriteAnimTimeMsRef.current, propScale, 'bottom-center');
          });
          continue;
        }
        const smPropForEffect: SmPropId | null =
          effSpellLower.includes('arcane_ring') ||
          effSpellLower.includes('arcane_explosion') ||
          effSpellLower.includes('奥术爆炸') ||
          effSpellLower.includes('奥术环')
            ? 'sm_arcane_ring'
            : effSpellLower.includes('whirlwind_zone') ||
                effSpellLower.includes('旋风斩危险') ||
                effSpellLower.includes('旋风路径')
              ? 'sm_whirlwind_zone'
              : effSpellLower.includes('banner_brazier') ||
                  effSpellLower.includes('血色旗帜') ||
                  effSpellLower.includes('圣焰火盆')
                ? 'sm_banner_brazier'
                : effSpellLower.includes('resurrection_beam') ||
                    effSpellLower.includes('复活光束') ||
                    effSpellLower.includes('圣光复活')
                  ? 'sm_resurrection_beam'
                  : null;
        if (smPropForEffect) {
          const drawSm = () => {
            withUprightAt(ctx, viewCam, { x: effect.x, y: effect.y }, (sp) => {
              renderSmPropPixel(ctx, sp.x, sp.y, smPropForEffect, spriteAnimTimeMsRef.current, 0.88);
            });
          };
          if (smPropForEffect === 'sm_banner_brazier' || smPropForEffect === 'sm_resurrection_beam') {
            sceneUprightProps.push({ depth: viewDepthKey(effect.x, effect.y, viewCam), paint: drawSm });
          } else {
            drawSm();
          }
          continue;
        }
        const shPropForEffect: ShPropId | null =
          effSpellLower.includes('burning_alley') ||
          effSpellLower.includes('焚烧街巷') ||
          effSpellLower.includes('街巷火堆')
            ? 'sh_burning_alley'
            : effSpellLower.includes('necrotic_rune') ||
                effSpellLower.includes('通灵阵') ||
                effSpellLower.includes('亡灵阵')
              ? 'sh_necrotic_rune'
              : effSpellLower.includes('slaughter_gate') ||
                  effSpellLower.includes('屠宰房') ||
                  effSpellLower.includes('铁栅')
                ? 'sh_slaughter_gate'
                : effSpellLower.includes('ruined_pillar') || effSpellLower.includes('残破石柱')
                  ? 'sh_ruined_pillar'
                  : effSpellLower.includes('sh_resonance_crystal') ||
                    effSpellLower.includes('stratholme_resonance_crystal') ||
                    (effSpellLower.includes('resonance_crystal') &&
                      !effSpellLower.includes('ds_') &&
                      !effSpellLower.includes('morchok'))
                  ? 'sh_resonance_crystal'
                  : null;
        if (shPropForEffect) {
          const drawSh = () => {
            withUprightAt(ctx, viewCam, { x: effect.x, y: effect.y }, (sp) => {
              renderShPropPixel(ctx, sp.x, sp.y, shPropForEffect, spriteAnimTimeMsRef.current, 0.88);
            });
          };
          if (
            shPropForEffect === 'sh_slaughter_gate' ||
            shPropForEffect === 'sh_ruined_pillar' ||
            shPropForEffect === 'sh_resonance_crystal'
          ) {
            sceneUprightProps.push({ depth: viewDepthKey(effect.x, effect.y, viewCam), paint: drawSh });
          } else {
            drawSh();
          }
          continue;
        }
        const zgPropForEffect: ZgPropId | null =
          effSpellLower.includes('cauldron_frost') ||
          effSpellLower.includes('冰釜') ||
          effSpellLower === 'cauldron_marker_frost'
            ? 'zg_cauldron_frost'
            : effSpellLower.includes('cauldron_fire') ||
                effSpellLower.includes('火釜') ||
                effSpellLower === 'cauldron_marker_fire'
              ? 'zg_cauldron_fire'
              : effSpellLower.includes('cauldron_toxic') ||
                  effSpellLower.includes('毒釜') ||
                  effSpellLower === 'cauldron_marker_toxic' ||
                  effSpellLower === 'cauldron_marker_poison'
                ? 'zg_cauldron_toxic'
                : effSpellLower.includes('venom_pool') ||
                    effSpellLower.includes('毒池') ||
                    effSpellLower.includes('毒液')
                  ? 'zg_venom_pool'
                  : effSpellLower.includes('brittle_barrier') ||
                      effSpellLower.includes('脆弱屏障')
                    ? 'zg_brittle_barrier'
                    : effSpellLower.includes('spirit_chains') ||
                        effSpellLower.includes('灵魂锁链') ||
                        effSpellLower.includes('哈卡锁链')
                      ? 'zg_spirit_chains'
                      : null;
        if (zgPropForEffect) {
          const drawZg = () => {
            withUprightAt(ctx, viewCam, { x: effect.x, y: effect.y }, (sp) => {
              renderZgPropPixel(
                ctx,
                sp.x,
                sp.y,
                zgPropForEffect,
                spriteAnimTimeMsRef.current,
                0.88,
                zgPropForEffect === 'zg_venom_pool' ? 'center' : 'bottom-center'
              );
            });
          };
          if (zgPropForEffect !== 'zg_venom_pool') {
            sceneUprightProps.push({ depth: viewDepthKey(effect.x, effect.y, viewCam), paint: drawZg });
          } else {
            drawZg();
          }
          continue;
        }
        const dsPropForEffect: DsPropId | null =
          effSpellLower.includes('morchok_pillar') ||
          effSpellLower.includes('ds_pillar') ||
          effSpellLower.includes('碎石柱')
            ? 'ds_pillar'
            : effSpellLower.includes('resonating_crystal') ||
                effSpellLower.includes('resonance_crystal') ||
                effSpellLower.includes('共鸣水晶')
              ? 'ds_resonance_crystal'
              : effSpellLower.includes('void_orb') ||
                  effSpellLower.includes('崩解之球')
                ? 'ds_void_orb'
                : effSpellLower.includes('ship_fire') ||
                    effSpellLower.includes('deck_fire') ||
                    effSpellLower.includes('飞艇火')
                  ? 'ds_ship_fire'
                  : effSpellLower.includes('spine_plate') ||
                      effSpellLower.includes('龙背装甲')
                    ? 'ds_spine_plate'
                    : effSpellLower.includes('scorched_pit') ||
                        effSpellLower.includes('灼热坑')
                      ? 'ds_scorched_pit'
                      : null;
        if (dsPropForEffect) {
          const drawDs = () => {
            withUprightAt(ctx, viewCam, { x: effect.x, y: effect.y }, (sp) => {
              const isVoidOrb = dsPropForEffect === 'ds_void_orb';
              // 分摊撞球放大一倍 (1.76) 并抬高高度；DS 柱子不透明度抄写图腾（100% 不透明）
              const dsScale = isVoidOrb ? 1.76 : 0.88;
              const dsOffsetY = isVoidOrb ? -18 : 0;
              renderDsPropPixel(
                ctx,
                sp.x,
                sp.y + dsOffsetY,
                dsPropForEffect,
                spriteAnimTimeMsRef.current,
                dsScale,
                dsPropForEffect === 'ds_resonance_crystal' ||
                  dsPropForEffect === 'ds_pillar' ||
                  dsPropForEffect === 'ds_ship_fire'
                  ? 'bottom-center'
                  : 'center'
              );
            });
          };
          if (dsPropForEffect === 'ds_pillar') {
            // DS 柱子图层优先级与抢占优先级严格抄写图腾
            sceneUprightProps.push({
              depth: viewDepthKey(effect.x, effect.y, viewCam),
              preemptionPriority: RENDER_PREEMPTION_PRIORITY.TOTEM,
              paint: drawDs,
            } as any);
          } else if (
            dsPropForEffect === 'ds_resonance_crystal' ||
            dsPropForEffect === 'ds_void_orb'
          ) {
            sceneUprightProps.push({ depth: viewDepthKey(effect.x, effect.y, viewCam), paint: drawDs });
          } else {
            drawDs();
          }
          continue;
        }
        if (effect.kind === 'TOTEM') {
          // Already rendered right above terrain (layer priority second only to terrain)
          continue;
        }
        ctx.save();
        if (effect.kind === 'CONE_WARNING') {
          // 锥形：伤害红填充；描边按施法者敌我
          const coneOwner = unitsById.get(effect.ownerId);
          drawConeWarning(ctx, effect, {
            friendlyCaster: coneOwner ? !isEnemyActorUnit(coneOwner) : false,
          });
        } else if (effect.spellId === 'cookie_bad_food' || effect.spellId === 'cookie_good_food') {
          const isBad = effect.spellId === 'cookie_bad_food';
          ctx.fillStyle = isBad ? '#A855F7' : '#22C55E';
          ctx.beginPath();
          ctx.arc(effect.x, effect.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = isBad ? '#F3E8FF' : '#DCFCE7';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          withUprightAt(ctx, viewCam, { x: effect.x, y: effect.y }, (sp) => {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(isBad ? '☠️ 坏食物' : '🍖 好食物', sp.x, sp.y - 11);
          });
        } else if (effect.spellId === 'glubtok_firewall') {
          ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
          ctx.beginPath();
          ctx.arc(effect.x, effect.y, 8, 0, Math.PI * 2);
          ctx.fill();
          withUprightAt(ctx, viewCam, { x: effect.x, y: effect.y }, (sp) => {
            ctx.fillStyle = '#FDE047';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🔥 火墙', sp.x, sp.y - 12);
          });
        } else if (effect.spellId === 'morchok_pillar') {
          const px = effect.x;
          const py = effect.y;
          // 虚线安全区边界保持全透明
          // 2.5D 碎石柱石块
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.beginPath();
          ctx.ellipse(px, py + 4, 18, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#57534E';
          ctx.beginPath();
          ctx.moveTo(px - 14, py + 2);
          ctx.lineTo(px - 10, py - 24);
          ctx.lineTo(px + 2, py - 28);
          ctx.lineTo(px + 14, py - 18);
          ctx.lineTo(px + 14, py + 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#A8A29E';
          ctx.beginPath();
          ctx.moveTo(px - 10, py - 24);
          ctx.lineTo(px + 2, py - 28);
          ctx.lineTo(px + 14, py - 18);
          ctx.lineTo(px + 2, py - 14);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#D6D3D1';
          ctx.lineWidth = 1;
          ctx.stroke();
          withUprightAt(ctx, viewCam, { x: px, y: py }, (sp) => {
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            ctx.fillText('🛡️ 碎石柱安全区', sp.x + 1, sp.y - 33);
            ctx.fillStyle = '#6EE7B7';
            ctx.fillText('🛡️ 碎石柱安全区', sp.x, sp.y - 34);
          });
        } else if (effect.spellId === 'resonating_crystal') {
          // 共鸣水晶已由 ds_resonance_crystal 像素模型 + 黄色一般光圈（底座中心对齐圆心）渲染
        } else if ((effect.spellId || '').startsWith('cauldron_marker_')) {
          // 已绑定 zg_cauldron_frost / zg_cauldron_fire / zg_cauldron_toxic 像素模型
        } else if (effect.spellId === 'zonozz_ball_target') {
          const zx = effect.x;
          const zy = effect.y;
          const zr = effect.radius || 100;
          const pulse = 0.5 + 0.5 * Math.sin(tickCount * 0.18);
          ctx.strokeStyle = `rgba(192, 132, 252, ${0.65 + pulse * 0.35})`;
          ctx.lineWidth = 2.6;
          ctx.setLineDash([8, 5]);
          ctx.beginPath();
          ctx.arc(zx, zy, zr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          // 4 inward-pointing chevron arrows around the target circle
          for (let i = 0; i < 4; i++) {
            const ang = (i * Math.PI) / 2 + (tickCount * 0.02);
            const ax = zx + Math.cos(ang) * (zr - 6);
            const ay = zy + Math.sin(ang) * (zr - 6);
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(ang + Math.PI);
            ctx.fillStyle = '#FDE047';
            ctx.beginPath();
            ctx.moveTo(7, 0);
            ctx.lineTo(-4, -5);
            ctx.lineTo(-4, 5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          const sec = Math.max(0, (effect.remainingMs || 0) / 1000).toFixed(1);
          withUprightAt(ctx, viewCam, { x: zx, y: zy + zr }, (sp) => {
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.fillText(`⚫ 撞球目标区 (${sec}s)`, sp.x + 1, sp.y + 15);
            ctx.fillStyle = '#E9D5FF';
            ctx.fillText(`⚫ 撞球目标区 (${sec}s)`, sp.x, sp.y + 14);
          });
        } else if (effect.spellId === 'twilight_onslaught_soak') {
          const sx = effect.x;
          const sy = effect.y;
          const sr = effect.radius || 75;
          const sec = Math.max(0, (effect.remainingMs || 0) / 1000).toFixed(1);
          ctx.strokeStyle = 'rgba(216, 180, 254, 0.9)';
          ctx.lineWidth = 2.4;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          withUprightAt(ctx, viewCam, { x: sx, y: sy - sr }, (sp) => {
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.fillText(`🟣 集合分摊 (${sec}s)`, sp.x + 1, sp.y - 7);
            ctx.fillStyle = '#F3E8FF';
            ctx.fillText(`🟣 集合分摊 (${sec}s)`, sp.x, sp.y - 8);
          });
        }
        ctx.restore();
      }

      const beforeAiAndMovePerf = performance.now();
      const stepRemotePosition = (
        kinId: string,
        pos: { x: number; y: number },
        targetPos: { x: number; y: number }
      ) => {
        const nowMs = performance.now();
        let kin = remoteKinematicsRef.current[kinId];
        if (!kin) {
          kin = {
            targetX: targetPos.x,
            targetY: targetPos.y,
            vx: 0,
            vy: 0,
            lastTargetAtMs: nowMs,
            lastFrameAtMs: nowMs,
          };
          remoteKinematicsRef.current[kinId] = kin;
          pos.x = targetPos.x;
          pos.y = targetPos.y;
          return;
        }
        const dtTargetSec = (nowMs - kin.lastTargetAtMs) / 1000;
        const dxTarget = targetPos.x - kin.targetX;
        const dyTarget = targetPos.y - kin.targetY;
        const targetMoved = Math.hypot(dxTarget, dyTarget);
        if (targetMoved > 0.5) {
          if (targetMoved > 220) {
            // 远距离传送/重置直接权威覆盖
            kin.vx = 0;
            kin.vy = 0;
            pos.x = targetPos.x;
            pos.y = targetPos.y;
          } else if (dtTargetSec >= 0.03 && dtTargetSec <= 0.6) {
            const rawVx = dxTarget / dtTargetSec;
            const rawVy = dyTarget / dtTargetSec;
            const speed = Math.hypot(rawVx, rawVy);
            const maxSpeed = 420;
            const scale = speed > maxSpeed ? maxSpeed / speed : 1;
            kin.vx = kin.vx * 0.35 + rawVx * scale * 0.65;
            kin.vy = kin.vy * 0.35 + rawVy * scale * 0.65;
          }
          kin.targetX = targetPos.x;
          kin.targetY = targetPos.y;
          kin.lastTargetAtMs = nowMs;
        } else if (nowMs - kin.lastTargetAtMs > 180) {
          kin.vx *= 0.7;
          kin.vy *= 0.7;
        }

        const dtFrameSec = Math.min(0.05, Math.max(0.004, (nowMs - kin.lastFrameAtMs) / 1000));
        kin.lastFrameAtMs = nowMs;
        const leadSec = Math.min(0.18, Math.max(0, (nowMs - kin.lastTargetAtMs) / 1000));
        const predX = kin.targetX + kin.vx * leadSec;
        const predY = kin.targetY + kin.vy * leadSec;
        const blend = 1 - Math.exp(-14 * dtFrameSec);
        pos.x += (predX - pos.x) * blend;
        pos.y += (predY - pos.y) * blend;
      };

      // 联机房间内 Boss 位置权威唯一归属 3001 服务端（房主与客人一律平滑跟随服务端坐标，严禁本地重复追击算坐标）
      if (syncRemotePositions) {
        if (bossUnit?.position) {
          stepRemotePosition(`boss_${bossUnit.id}`, bossPosRef.current, bossUnit.position);
        }
      }

      // ── Process AI Companions Pathfinding & Behaviors (Item 5: Perturbation & Micro-stepping) ──
      const bossPos = bossPosRef.current;
      // 主坦世界坐标：非高优意图时队友须保持在其 25 码内
      const primaryTank =
        orderTanksByThreatPriority(units.filter((t) => t.role === 'TANK'))[0] ??
        units.find((t) => t.role === 'TANK' && ((t.isAlive ?? t.alive) && t.hp > 0));
      let primaryTankPos: { x: number; y: number } | undefined;
      if (primaryTank) {
        if (primaryTank.isPlayer) {
          primaryTankPos = { ...playerPosRef.current };
        } else {
          primaryTankPos =
            companionPositionsRef.current[primaryTank.id] ||
            (primaryTank.position ? { ...primaryTank.position } : undefined);
        }
      }

      const bossTargetUnit =
        (bossTargetId
          ? units.find((t) => t.id === bossTargetId && (t.alive ?? t.isAlive) && t.hp > 0)
          : null) ?? null;
      const bossTargetPos = bossTargetUnit
        ? bossTargetUnit.isPlayer
          ? { ...playerPosRef.current }
          : companionPositionsRef.current[bossTargetUnit.id] ||
            (bossTargetUnit.position ? { ...bossTargetUnit.position } : undefined)
        : undefined;
      const bossFacingRad = resolveUnitFacingRad({
        position: bossPos,
        isMoving: false,
        moveDx: 0,
        moveDy: 0,
        targetPos: bossTargetPos ?? primaryTankPos ?? null,
        fallbackFacingRad: (bossUnit as { facingRad?: number } | undefined)?.facingRad,
      });
      if (bossUnit) {
        (bossUnit as { facingRad?: number }).facingRad = bossFacingRad;
      }
      const aggroIsNonTank = !!(bossTargetUnit && bossTargetUnit.role !== 'TANK');

      let nearestHealerPos: { x: number; y: number } | undefined;
      {
        let bestD = Infinity;
        for (const h of units) {
          if (h.role !== 'HEALER' || !((h.isAlive ?? h.alive) && h.hp > 0)) continue;
          const hp = h.isPlayer
            ? playerPosRef.current
            : companionPositionsRef.current[h.id] || h.position;
          if (!hp) continue;
          const d = Math.hypot(hp.x - bossPos.x, hp.y - bossPos.y);
          if (d < bestD) {
            bestD = d;
            nearestHealerPos = { x: hp.x, y: hp.y };
          }
        }
      }

      const aiPersonalityCache = new Map<string, ReturnType<typeof createAIPersonality>>();
      const getCachedAiPersonality = (unit: Unit) => {
        const key = `${unit.id || ''}::${unit.name || ''}`;
        let p = aiPersonalityCache.get(key);
        if (!p) {
          p = createAIPersonality(unit.name, unit.id);
          aiPersonalityCache.set(key, p);
        }
        return p;
      };
      const companionFormationCacheRef =
        (companionFidgetRef as unknown as {
          __formationCache?: Record<
            string,
            ReturnType<typeof evaluateGroundFormationPosition>
          >;
        }).__formationCache ?? {};
      (
        companionFidgetRef as unknown as {
          __formationCache?: Record<
            string,
            ReturnType<typeof evaluateGroundFormationPosition>
          >;
        }
      ).__formationCache = companionFormationCacheRef;

      const sharedAllyPositions = units
        .filter((a) => (a.isAlive ?? a.alive) && a.hp > 0 && !isTotemUnit(a))
        .map((a) => {
          const ap = a.isPlayer
            ? playerPosRef.current
            : companionPositionsRef.current[a.id] || a.position;
          return ap ? { id: a.id, x: ap.x, y: ap.y, unit: a } : null;
        })
        .filter((x): x is { id: string; x: number; y: number; unit: Unit } => x !== null);
      const sharedFriendlyUnitIds = new Set(
        units.filter((x) => x.role !== 'ENEMY').map((x) => x.id)
      );
      const bossCastingSpellName = (
        bossUnit as { castingSpellName?: string } | undefined
      )?.castingSpellName;
      const nowAiMs = performance.now();

      units.forEach((u, idx) => {
        if (u.isPlayer) return;

        // Missing pose (hot-join etc.): seed on predicted combat formation, slight perturb
        if (!companionPositionsRef.current[u.id]) {
          const seed = u.position || getCombatFormationPos(u, idx, bossPos, 1);
          const perturbX = ((idx * 17) % 21) - 10;
          const perturbY = ((idx * 23) % 21) - 10;
          companionPositionsRef.current[u.id] = {
            x: seed.x + (u.position ? 0 : perturbX * 0.35),
            y: seed.y + (u.position ? 0 : perturbY * 0.35),
          };
        }
        const pos = companionPositionsRef.current[u.id];
        const isAlive = (u.isAlive ?? u.alive) && u.hp > 0;
        if (!isAlive) return;

        // 联机房间内所有 AI 与远端真人位置均跟随服务端权威广播（仅单机本地运行 AI 寻路）
        const followHostPos = syncRemotePositions && !!u.position;
        if (followHostPos) {
          stepRemotePosition(u.id, pos, u.position);
          return;
        }

        let targetX = pos.x;
        let targetY = pos.y;
        const hpPct = u.hp / u.maxHp;

        // 1. 默认阵型：与 PULL_APPROACH 共用 getCombatFormationPos，开怪不瞬移
        const defaultTarget = getCombatFormationPos(u, idx, bossPos, hpPct);

        // 2. 走位可行域求交：每 3 帧按 idx 错峰重算阵型决策，其余帧复用上一决策并每帧平滑移动
        let formationResult = companionFormationCacheRef[u.id];
        if (!formationResult || tickCount % 3 === idx % 3) {
          const looseAddForTank =
            u.role === 'TANK'
              ? findLooseAddForTank(u, enemyUnitsRef.current, bossUnit, units)
              : null;
          const priorityAddForDps =
            u.role === 'DPS'
              ? enemyUnitsRef.current.find(
                  (e) =>
                    (!bossUnit || e.id !== bossUnit.id) &&
                    (e.alive ?? e.isAlive) &&
                    e.hp > 0 &&
                    isPriorityMechanicAdd(e)
                ) ?? null
              : null;
          const focusEnemy = looseAddForTank || priorityAddForDps;
          const attackTargetPos = focusEnemy?.position
            ? { x: focusEnemy.position.x, y: focusEnemy.position.y }
            : bossPos;

          const dungeonPriorityZone = computeDungeonPriorityZone({
            unit: u,
            boss: bossUnit,
            bossPos,
            allies: sharedAllyPositions,
            groundEffects,
            bossCastingSpellName,
          });

          formationResult = evaluateGroundFormationPosition({
            currentPos: pos,
            unit: u,
            groundEffects,
            defaultTarget,
            bossPos,
            attackTargetPos,
            tankPos: primaryTank && primaryTank.id !== u.id ? primaryTankPos : undefined,
            bossFacingRad,
            bossTargetUnitId: bossTargetId,
            aggroIsNonTank,
            nearestHealerPos,
            isPrimaryTank: !!primaryTank && primaryTank.id === u.id,
            dungeonPriorityZone,
            friendlyUnitIds: sharedFriendlyUnitIds,
            nowMs: nowAiMs,
          });
          companionFormationCacheRef[u.id] = formationResult;
        }

        targetX = formationResult.targetPos.x;
        targetY = formationResult.targetPos.y;

        // 2.5 拟人化反应延迟（0~2000ms）：集合/分摊/躲柱子/躲圈时，不同 AI 按真实人类反应时间均匀错峰响应
        if (runPhase === 'BOSS_COMBAT' && bossUnit && (bossUnit.alive ?? bossUnit.isAlive)) {
          type AiReactionEntry = {
            intentKey: string;
            reactAtMs: number;
            holdX: number;
            holdY: number;
          };
          const reactionHost = companionFidgetRef as unknown as {
            __reactionMap?: Record<string, AiReactionEntry>;
          };
          if (!reactionHost.__reactionMap) {
            reactionHost.__reactionMap = {};
          }
          const reactionMap = reactionHost.__reactionMap;
          const isMechanicOrDodge =
            formationResult.inHazard ||
            formationResult.reason.includes('副本机制') ||
            formationResult.reason.includes('保命机制');
          const intentKey = isMechanicOrDodge
            ? `${formationResult.tradeOffDecision}|${formationResult.reason}|${formationResult.hazardId ?? ''}`
            : `${formationResult.tradeOffDecision}|${Math.round(targetX / 64)},${Math.round(targetY / 64)}`;
          const prevReact = reactionMap[u.id];
          const distToNewGoal = Math.hypot(targetX - pos.x, targetY - pos.y);
          if (!prevReact) {
            reactionMap[u.id] = {
              intentKey,
              reactAtMs: nowAiMs,
              holdX: pos.x,
              holdY: pos.y,
            };
          } else if (prevReact.intentKey !== intentKey) {
            if (distToNewGoal > 18 || isMechanicOrDodge) {
              // 均匀覆盖 0~2000ms：约 20% 反应快(50~350ms)，其余自然错峰到 350~2000ms（坦克上限 1100ms）
              const maxDelayMs = u.role === 'TANK' ? 1100 : 2000;
              const delayMs =
                Math.random() < 0.2
                  ? Math.round(50 + Math.random() * 300)
                  : Math.round(350 + Math.random() * (maxDelayMs - 350));
              reactionMap[u.id] = {
                intentKey,
                reactAtMs: nowAiMs + delayMs,
                holdX: pos.x,
                holdY: pos.y,
              };
            } else {
              reactionMap[u.id] = {
                intentKey,
                reactAtMs: nowAiMs,
                holdX: pos.x,
                holdY: pos.y,
              };
            }
          }
          const activeReact = reactionMap[u.id];
          if (activeReact && nowAiMs < activeReact.reactAtMs) {
            targetX = activeReact.holdX;
            targetY = activeReact.holdY;
          }
        }

        // 3. 多动症：仅在 allowFidget 的可行域内；单次位移 ≤5 码，且不得踏入红圈
        {
          const canFidget =
            runPhase === 'BOSS_COMBAT' &&
            !!bossUnit &&
            !!(bossUnit.alive ?? bossUnit.isAlive) &&
            formationResult.allowFidget;

          let fidget = companionFidgetRef.current[u.id];
          if (!fidget) {
            fidget = { idleMs: 0, activeUntil: 0, ox: 0, oy: 0, lastX: pos.x, lastY: pos.y };
            companionFidgetRef.current[u.id] = fidget;
          }

          const nowMs = nowAiMs;
          const frameDtMs = 1000 / 60;
          const movedPx = Math.hypot(pos.x - fidget.lastX, pos.y - fidget.lastY);
          fidget.lastX = pos.x;
          fidget.lastY = pos.y;
          const fidgetCap = Math.min(
            formationResult.fidgetMaxRadiusPx || FIDGET_MAX_PX,
            FIDGET_MAX_PX
          );

          if (!canFidget) {
            fidget.idleMs = 0;
            fidget.activeUntil = 0;
            fidget.ox = 0;
            fidget.oy = 0;
          } else {
            const personality = getCachedAiPersonality(u);
            const idleThresholdMs = resolveFidgetIdleThresholdMs(personality, {
              role: u.role,
              isMeleeDps: isMeleeDpsUnit(u),
            });
            const atIntent =
              Math.hypot(pos.x - formationResult.targetPos.x, pos.y - formationResult.targetPos.y) <= 14;
            const isFidgeting = nowMs < fidget.activeUntil;

            if (isFidgeting) {
              targetX += fidget.ox;
              targetY += fidget.oy;
            } else {
              fidget.ox = 0;
              fidget.oy = 0;
              if (atIntent && movedPx < 0.85) {
                fidget.idleMs += frameDtMs;
                if (fidget.idleMs >= idleThresholdMs) {
                  const angle =
                    (((personality.seed + Math.floor(nowMs / 17) + idx * 97) % 360) * Math.PI) / 180;
                  const radius = Math.min(
                    fidgetCap,
                    personality.fidgetRadiusPx * (0.55 + ((personality.seed >> 5) % 46) / 100)
                  );
                  let ox = Math.cos(angle) * radius;
                  let oy = Math.sin(angle) * radius;
                  const trial = {
                    x: formationResult.targetPos.x + ox,
                    y: formationResult.targetPos.y + oy,
                  };
                  if (
                    groundEffects.some(
                      (g) =>
                        !isFriendlyGroundEffect(g, sharedFriendlyUnitIds) &&
                        isPosInHazard(trial, g)
                    )
                  ) {
                    ox = 0;
                    oy = 0;
                  }
                  fidget.ox = ox;
                  fidget.oy = oy;
                  fidget.activeUntil = nowMs + personality.fidgetDurationMs;
                  fidget.idleMs = 0;
                  targetX += fidget.ox;
                  targetY += fidget.oy;
                }
              } else if (!atIntent) {
                fidget.idleMs = 0;
              }
            }
          }
        }

        // 踱步偏移后再次压回主坦 25 码（仅低优默认可踱步意图；躲圈与吃治疗圈不受限）
        if (
          primaryTankPos &&
          u.role !== 'TANK' &&
          formationResult.allowFidget &&
          (formationResult.tradeOffDecision === 'DEFAULT_POSITION' ||
            formationResult.tradeOffDecision === 'RETURN_TO_BOSS' ||
            formationResult.tradeOffDecision === 'STAY_IN_CURRENT_HEAL_ZONE')
        ) {
          const stacked = clampPosWithinTankRange({ x: targetX, y: targetY }, primaryTankPos);
          targetX = stacked.x;
          targetY = stacked.y;
        }

        // 全场物理边界（外圈不实际限制移动，角色与玩家均可正常走入外圈，只是看起来更广阔）
        targetX = Math.max(30, Math.min(width - 30, targetX));
        targetY = Math.max(30, Math.min(height - 30, targetY));

        // Clamped normal walking/running speed (杜绝过快瞬移与大步切片)
        // isMoving 使用滞回：避免目标距离刚好卡在阈值附近时跑步动画抽搐
        const dx = targetX - pos.x;
        const dy = targetY - pos.y;
        const dist = Math.hypot(dx, dy);
        const wasMoving = !!(u as any).isMoving;
        if (dist > 1) {
          // AI 移动速度始终复用玩家速度接口，并按 60fps 基准时间归一化（防止 120/144Hz 高刷屏下 AI 集合速度翻倍）
          const frameDtScale = Math.min(2.0, Math.max(0.25, rawFrameDeltaMs / 16.667));
          const maxSpeed = resolveUnitMoveSpeed(u, false) * frameDtScale;
          const step = Math.min(dist, maxSpeed);
          pos.x += (dx / dist) * step;
          pos.y += (dy / dist) * step;
          (u as any).isMoving = wasMoving ? dist > 1.6 : dist > 5.0;
          unitMoveDirRef.current[u.id] = { dx: dx / dist, dy: dy / dist };
        } else {
          (u as any).isMoving = false;
          unitMoveDirRef.current[u.id] = { dx: 0, dy: 0 };
        }

        // 全图自由移动，外圈不限制通行
        pos.x = Math.max(30, Math.min(width - 30, pos.x));
        pos.y = Math.max(30, Math.min(height - 30, pos.y));

        // Sync to unit position
        u.position.x = pos.x;
        u.position.y = pos.y;
      });

      // ── Process Boss Movement & Pursuit AI (仅单机运行；联机房间内由 3001 服务端唯一权威控制) ──
      let bossIsMoving = false;
      const guestFollowHostBoss = syncRemotePositions;
      if (
        !guestFollowHostBoss &&
        runPhase === 'BOSS_COMBAT' &&
        bossUnit &&
        (bossUnit.alive ?? bossUnit.isAlive) &&
        bossUnit.hp > 0
      ) {
        const isCasting = Boolean((bossUnit as any)?.isCasting);

        // 查找当前首领目标（优先仇恨目标，其次存活坦克、玩家或任意活着的队友）
        const primaryTarget = (bossTargetId ? units.find(u => u.id === bossTargetId && (u.alive ?? u.isAlive)) : null)
          || units.find(u => (u.alive ?? u.isAlive) && u.role === 'TANK')
          || units.find(u => (u.alive ?? u.isAlive) && u.isPlayer)
          || units.find(u => (u.alive ?? u.isAlive));

        if (primaryTarget && !isCasting) {
          const tPos = primaryTarget.isPlayer
            ? playerPosRef.current
            : (companionPositionsRef.current[primaryTarget.id] || primaryTarget.position);

          if (tPos) {
            const dx = tPos.x - bossPosRef.current.x;
            const dy = tPos.y - bossPosRef.current.y;
            const dist = Math.hypot(dx, dy);
            // 追击滞回：开始追击 / 停止追击拉开间距，避免目标在临界距离晃动时 Boss 跑步动画抽搐
            const CHASE_START_DIST = 68;
            const CHASE_STOP_DIST = 54;
            const wasChasing = isBossMovingRef.current;
            const shouldChase = wasChasing ? dist > CHASE_STOP_DIST : dist > CHASE_START_DIST;

            if (shouldChase) {
              const bossSpeed = 2.8; // 首领跑步追击速度
              const step = Math.min(bossSpeed, Math.max(0, dist - CHASE_STOP_DIST));
              if (step > 0.35) {
                bossIsMoving = true;
                bossMoveDirRef.current = { dx: dx / dist, dy: dy / dist };
                bossPosRef.current.x += (dx / dist) * step;
                bossPosRef.current.y += (dy / dist) * step;
              }
            } else if (tPos) {
              // 站定时朝向打击目标（供下一帧走位 / 正面锥使用）
              bossMoveDirRef.current = { dx: 0, dy: 0 };
            }

            // 场地全范围自由通行，外圈不硬性设阻
            bossPosRef.current.x = Math.max(30, Math.min(width - 30, bossPosRef.current.x));
            bossPosRef.current.y = Math.max(30, Math.min(height - 30, bossPosRef.current.y));
          }
        }

        // 同步位置到 bossUnit 实例，供伤害判定与技能计算
        if (bossUnit.position) {
          bossUnit.position.x = bossPosRef.current.x;
          bossUnit.position.y = bossPosRef.current.y;
        }
      }
      isBossMovingRef.current = bossIsMoving;

      // Decorative tick% combat FX removed — ST hit FX driven by recentActions (combatHitFx)

      // ── Draw Mouse Click-to-Move Ping Animation ─────────────────────────────
      if (clickTargetRef.current) {
        const elapsed = Date.now() - clickTargetRef.current.time;
        if (elapsed < 600) {
          const pingR = 4 + (elapsed / 600) * 16;
          const alpha = 1 - elapsed / 600;
          ctx.save();
          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(clickTargetRef.current.x, clickTargetRef.current.y, pingR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
          ctx.beginPath();
          ctx.arc(clickTargetRef.current.x, clickTargetRef.current.y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // ── Draw Boss Target Aggro Line ─────────────────────────────────────────
      if (bossUnit && bossUnit.alive && bossTargetId) {
        const targetUnit = units.find(u => u.id === bossTargetId);
        if (targetUnit && targetUnit.alive) {
          const tPos = targetUnit.isPlayer ? playerPosRef.current : companionPositionsRef.current[targetUnit.id];
          if (tPos) {
            ctx.save();
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(bossPos.x, bossPos.y);
            ctx.lineTo(tPos.x, tPos.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // 八向朝向：移动中朝移动方向，否则朝释法/打击对象
      const resolvePosByUnitId = (id: string | null | undefined): { x: number; y: number } | null => {
        if (!id) return null;
        if (bossUnit && (id === bossUnit.id || id === 'boss')) {
          return { ...bossPosRef.current };
        }
        const addMatch = livingAdds.find((a) => a.id === id);
        if (addMatch?.position) {
          return { x: addMatch.position.x, y: addMatch.position.y };
        }
        const sel = units.find((t) => t.id === id);
        if (sel) {
          if (sel.isPlayer) return { ...playerPosRef.current };
          const cp = companionPositionsRef.current[sel.id];
          if (cp) return { ...cp };
          if (sel.position) return { x: sel.position.x, y: sel.position.y };
        }
        return null;
      };

      const resolveActionTargetPos = (
        rec: { targetId?: string; x?: number; y?: number } | undefined | null
      ): { x: number; y: number } | null => {
        if (!rec) return null;
        if (rec.targetId) {
          const tPos = resolvePosByUnitId(rec.targetId);
          if (tPos) return tPos;
        }
        if (typeof rec.x === 'number' && typeof rec.y === 'number') {
          return { x: rec.x, y: rec.y };
        }
        return null;
      };

      const resolveUnitLookTarget = (u: Unit): { x: number; y: number } | null => {
        const ownActPos = resolveActionTargetPos(lastActionTargetByActorRef.current[u.id]);
        if (u.role === 'ENEMY' || u.classId === 'BOSS') {
          if (ownActPos) return ownActPos;
          if (u.targetId && u.targetId !== u.id) {
            const ownEnemyTargetPos = resolvePosByUnitId(u.targetId);
            if (ownEnemyTargetPos) return ownEnemyTargetPos;
          }
          return bossTargetPos ?? primaryTankPos ?? null;
        }
        if (u.isPlayer) {
          // 同步本地玩家选中目标供网络快照共享
          u.targetId = selectedUnitId ?? null;
          // 优先朝向玩家刚释放的攻击/技能目标对象或落点
          if (ownActPos) return ownActPos;
          const selPos = resolvePosByUnitId(selectedUnitId);
          if (selPos) return selPos;
          const otherActorTargetPos = resolveActionTargetPos(playerLastOtherActionTargetRef.current);
          if (otherActorTargetPos) return otherActorTargetPos;
          if (bossUnit && ((bossUnit.isAlive ?? bossUnit.alive) && bossUnit.hp > 0)) {
            return { ...bossPosRef.current };
          }
          return null;
        }
        // 每个 AI 独立计算朝向：优先最近一次自身技能/攻击目标，其次自身 targetId
        if (ownActPos) return ownActPos;
        if (u.targetId && u.targetId !== u.id) {
          const ownTargetPos = resolvePosByUnitId(u.targetId);
          if (ownTargetPos) return ownTargetPos;
        }
        if (u.role === 'HEALER') {
          const hurtAlly = units.find(
            (ally) =>
              ally.id !== u.id &&
              ally.role !== 'ENEMY' &&
              (ally.isAlive ?? ally.alive) &&
              ally.hp > 0 &&
              ally.hp < ally.maxHp * 0.9
          );
          if (hurtAlly) {
            const hurtPos = resolvePosByUnitId(hurtAlly.id);
            if (hurtPos) return hurtPos;
          }
          if (primaryTankPos) return primaryTankPos;
        }
        if (bossUnit && ((bossUnit.isAlive ?? bossUnit.alive) && bossUnit.hp > 0)) {
          return { ...bossPosRef.current };
        }
        return null;
      };

      for (const u of units) {
        const pos = u.isPlayer
          ? playerPosRef.current
          : companionPositionsRef.current[u.id] ||
            (u.position ? { x: u.position.x, y: u.position.y } : null);
        if (!pos) continue;
        const moveDir = u.isPlayer
          ? playerMoveDirRef.current
          : unitMoveDirRef.current[u.id] || { dx: 0, dy: 0 };
        const moving =
          !!(u as { isMoving?: boolean }).isMoving ||
          Math.hypot(moveDir.dx, moveDir.dy) > 0.15;
        if (u.isPlayer && !moving) {
          playerMoveDirRef.current = { dx: 0, dy: 0 };
        }
        const facingRad = resolveUnitFacingRad({
          position: pos,
          isMoving: moving,
          moveDx: moveDir.dx,
          moveDy: moveDir.dy,
          targetPos: resolveUnitLookTarget(u),
          fallbackFacingRad: (u as { facingRad?: number }).facingRad,
        });
        (u as { facingRad?: number }).facingRad = facingRad;
      }
      if (bossUnit) {
        const bMove = bossMoveDirRef.current;
        const bMoving = isBossMovingRef.current || Math.hypot(bMove.dx, bMove.dy) > 0.15;
        (bossUnit as { facingRad?: number }).facingRad = resolveUnitFacingRad({
          position: bossPos,
          isMoving: bMoving,
          moveDx: bMove.dx,
          moveDy: bMove.dy,
          targetPos: resolveUnitLookTarget(bossUnit),
          fallbackFacingRad: (bossUnit as { facingRad?: number }).facingRad,
        });
      }
      for (const add of livingAdds) {
        if (!add.position) continue;
        const aMove = unitMoveDirRef.current[add.id] || { dx: 0, dy: 0 };
        const aMoving =
          !!(add as { isMoving?: boolean }).isMoving || Math.hypot(aMove.dx, aMove.dy) > 0.15;
        (add as { facingRad?: number }).facingRad = resolveUnitFacingRad({
          position: add.position,
          isMoving: aMoving,
          moveDx: aMove.dx,
          moveDy: aMove.dy,
          targetPos: resolveUnitLookTarget(add),
          fallbackFacingRad: (add as { facingRad?: number }).facingRad,
        });
      }
      lastPlayerPosForFacingRef.current = { ...playerPosRef.current };
      const afterAiAndMovePerf = performance.now();
      const aiAndMoveCostMs = Math.max(0, afterAiAndMovePerf - beforeAiAndMovePerf);

      const afterRingsAndGroundPerf = performance.now();
      ringsAndGroundCostMs = Math.max(0, afterRingsAndGroundPerf - beforeRingsAndGroundPerf);
      const beforeLinksAndBuffPerf = performance.now();
      const battleBossScale = getSceneBossScale('battle');
      const battleMonsterScale = getSceneMonsterScale('battle');
      const combatCharEffScale = getSceneCharacterScale('battle', is20Man);

      if (nowFx - lastLinkBeamsComputeAtMs >= 80 || lastLinkBeamsComputeAtMs < 0) {
        lastLinkBeamsComputeAtMs = nowFx;
        cachedLinkBeams = resolveBossLinkBeams({
          units,
          enemyUnits: enemyUnitsRef.current,
          bossUnit,
          groundEffects,
          resolveUnitPos: (unitId) => {
            const u = unitsById.get(unitId);
            if (u) {
              if (u.isPlayer) return { ...playerPosRef.current };
              const c = companionPositionsRef.current[unitId];
              if (c) return { ...c };
              if (bossUnit && unitId === bossUnit.id) return { ...bossPosRef.current };
              return u.position ? { x: u.position.x, y: u.position.y } : null;
            }
            if (bossUnit && unitId === bossUnit.id) return { ...bossPosRef.current };
            const e = (enemyUnitsRef.current || []).find((x) => x.id === unitId);
            return e?.position ? { x: e.position.x, y: e.position.y } : null;
          },
        });
      }
      const bossLinkBeams = cachedLinkBeams;
      {
        const selfUnit = units.find((u) => u.isPlayer) || units.find((u) => u.id === localPlayerId);
        const selfPos = selfUnit
          ? selfUnit.isPlayer
            ? playerPosRef.current
            : companionPositionsRef.current[selfUnit.id] || selfUnit.position || null
          : null;
        const crystals = (groundEffects || []).filter((g) => g.spellId === 'resonating_crystal');
        let nearestDist: number | null = null;
        if (selfPos && crystals.length > 0) {
          nearestDist = crystals.reduce(
            (minD, c) => Math.min(minD, Math.hypot(c.x - selfPos.x, c.y - selfPos.y)),
            Infinity
          );
          if (!Number.isFinite(nearestDist)) nearestDist = null;
        }
        const hasLinkBuff = Boolean(
          selfUnit?.buffs?.some((b) => b.spellId === 'resonating_crystal_link')
        );
        const selfSrvUnit = selfUnit
          ? units.find((u) => u.id === selfUnit.id)
          : undefined;
        const selfSrvPos = selfSrvUnit?.position;
        const srvDist =
          selfSrvPos && crystals.length > 0
            ? Math.round(
                crystals.reduce(
                  (minD, c) => Math.min(minD, Math.hypot(c.x - selfSrvPos.x, c.y - selfSrvPos.y)),
                  Infinity
                )
              )
            : -1;
        const srvHasLink = Boolean(
          selfSrvUnit?.buffs?.some((b) => b.spellId === 'resonating_crystal_link')
        );
        const linkedCount = (units || []).reduce(
          (acc, u) =>
            acc +
            (u.buffs || []).filter((b) => b.spellId === 'resonating_crystal_link').length,
          0
        );
        const fightMs = Math.round(bossRoomFightMsAcc);
        recordCrystalLinkTrace({
          distPx: nearestDist,
          hasLinkBuff: selfUnit ? hasLinkBuff : null,
          debugDetail: `cry=${crystals.length}|srvD=${srvDist}|srvL=${srvHasLink ? 1 : 0}|lnk=${linkedCount}|fMs=${fightMs}`,
        });
      }
      const bombCarrierUnits: Unit[] = [];
      const ballCarrierUnits: Unit[] = [];
      const imprisonedUnits: Array<{ unit: Unit; ccTheme: PixelVfxTheme }> = [];
      for (const u of units) {
        const alive = (u.isAlive ?? u.alive) && u.hp > 0;
        if (alive && u.buffs?.some((b) => b.spellId === 'chest_bomb')) {
          bombCarrierUnits.push(u);
        }
        if ((u.isAlive ?? u.alive) && u.buffs?.some((b) => b.spellId === 'black_blood_ball_carrier')) {
          ballCarrierUnits.push(u);
        }
        if (alive) {
          const ccVfx = resolveUnitCcVfx(u);
          if (ccVfx) {
            imprisonedUnits.push({ unit: u, ccTheme: ccVfx.theme });
          }
        }
      }

      // Layer: terrain < totems < terrain auras < upright props & boss & chars & links & combat VFX (camera depth) < HP bars < SCT
      // ISO: closer-to-camera items paint later so Boss/pillars naturally occlude back-side fighting
      {
        renderedUnitHitRecordsRef.current = [];
        type DepthSprite = {
          depth: number;
          layerPriority?: number;
          preemptionPriority?: number;
          spawnOrder?: number;
          paint: () => void;
        };
        const sprites: DepthSprite[] = sceneUprightProps.map((item, idx) => ({
          ...item,
          layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
          preemptionPriority: item.preemptionPriority ?? RENDER_PREEMPTION_PRIORITY.TERRAIN,
          spawnOrder: idx,
        }));
        // 牧师治疗之井 & 萨满图腾：尺寸缩小 50%（0.28 / 0.24）、不透明（0% 透明）、图层优先级与小怪相同、抢占优先级最低
        for (const eff of groundEffects || []) {
          if (eff.kind !== 'TOTEM' || (eff.remainingMs != null && eff.remainingMs <= 0)) continue;
          const commonPropId = resolveCommonPropFromGroundSpell(eff.spellId);
          const propScale = (commonPropId === 'lightwell' ? 0.56 : 0.48) * 0.5;
          const totemDepth = viewDepthKey(eff.x, eff.y, viewCam);
          sprites.push({
            depth: totemDepth,
            layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
            preemptionPriority: RENDER_PREEMPTION_PRIORITY.TOTEM,
            paint: () => {
              withUprightAt(ctx, viewCam, { x: eff.x, y: eff.y }, (sp) => {
                ctx.save();
                ctx.globalAlpha = 1;
                renderCommonPropPixel(
                  ctx,
                  sp.x,
                  sp.y,
                  commonPropId,
                  spriteAnimTimeMsRef.current,
                  propScale,
                  'bottom-center'
                );
                ctx.restore();
              });
            },
          });
        }
        const camMode = viewCam.mode;
        const camYaw = viewCam.yawRad ?? 0;
        const camPitch = viewCam.pitchSin ?? 0.72;
        const getCachedDepth = (id: string, wx: number, wy: number) => {
          const prev = cachedUnitDepthById.get(id);
          if (
            prev &&
            prev.x === wx &&
            prev.y === wy &&
            prev.mode === camMode &&
            prev.yaw === camYaw &&
            prev.pitch === camPitch
          ) {
            return prev.depth;
          }
          const d = viewDepthKey(wx, wy, viewCam);
          cachedUnitDepthById.set(id, {
            x: wx,
            y: wy,
            mode: camMode,
            yaw: camYaw,
            pitch: camPitch,
            depth: d,
          });
          return d;
        };
        const isInViewport = (wx: number, wy: number, marginPx = 110) => {
          const sp = worldToView(wx, wy, viewCam);
          return (
            sp.x >= -marginPx &&
            sp.x <= width + marginPx &&
            sp.y >= -marginPx &&
            sp.y <= height + marginPx
          );
        };
        if (bossUnit) {
          const bPos = bossPosRef.current;
          const bFacing = (bossUnit as { facingRad?: number }).facingRad || 0;
          if (isInViewport(bPos.x, bPos.y, 140)) {
            const bossDepth = getCachedDepth(`boss_${bossUnit.id}`, bPos.x, bPos.y);
            sprites.push({
              depth: bossDepth,
              layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
              preemptionPriority: RENDER_PREEMPTION_PRIORITY.BOSS,
              paint: () => {
                withUprightAt(ctx, viewCam, bPos, (sp) => {
                  captureUnitSpriteHit(bossUnit.id, bossDepth, () => {
                    const bossPoseNowMs = Date.now();
                    drawBossModel(
                      ctx,
                      bossUnit,
                      sp,
                      bossUnit.id === selectedUnitId,
                      tickCount,
                      isBossMovingRef.current,
                      {
                        showName: prefs.showBossName && !prefs.showBossHp,
                        facingRad: viewRelativeFacingRad(bFacing, viewCam),
                        scale: battleBossScale,
                        isHit: (unitHitUntilRef.current.get(bossUnit.id) ?? 0) > bossPoseNowMs,
                        isCasting: (unitCastUntilRef.current.get(bossUnit.id) ?? 0) > bossPoseNowMs,
                      }
                    );
                  });
                });
              },
            });
          }
        }
        for (const add of livingAdds) {
          const aPos = add.position || { x: bossPosRef.current.x + 40, y: bossPosRef.current.y + 30 };
          if (!isInViewport(aPos.x, aPos.y, 90)) continue;
          const addDepth = getCachedDepth(`add_${add.id}`, aPos.x, aPos.y);
          sprites.push({
            depth: addDepth,
            layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
            preemptionPriority: RENDER_PREEMPTION_PRIORITY.ADD,
            paint: () => {
              withUprightAt(ctx, viewCam, aPos, (sp) => {
                captureUnitSpriteHit(add.id, addDepth, () => {
                  drawEnemyAddModel(ctx, add, sp, add.id === selectedUnitId, tickCount, {
                    showName: false,
                    scale: battleMonsterScale,
                  });
                });
              });
            },
          });
        }
        // 距离本地玩家最远的 15 名非玩家角色（AI / 其它玩家）：仅在性能优先模式下动画帧降为 2fps；高画质模式保持全帧流畅
        const frameQualitySpec = resolveGraphicsQualitySpec();
        const distant2FpsIds = new Set<string>();
        if (frameQualitySpec.allowDistant2FpsThrottle) {
          const pPos = playerPosRef.current;
          const nonPlayerCandidates: Array<{ id: string; distSq: number }> = [];
          for (let i = 0; i < units.length; i++) {
            const candidate = units[i];
            if (!candidate || candidate.isPlayer || isTotemUnit(candidate)) continue;
            const cPos =
              companionPositionsRef.current[candidate.id] ||
              candidate.position || { x: 160 + i * 25, y: 150 + i * 30 };
            const dx = cPos.x - pPos.x;
            const dy = cPos.y - pPos.y;
            nonPlayerCandidates.push({ id: candidate.id, distSq: dx * dx + dy * dy });
          }
          if (nonPlayerCandidates.length > 15) {
            nonPlayerCandidates.sort((a, b) => b.distSq - a.distSq);
            for (let i = 0; i < 15; i++) {
              distant2FpsIds.add(nonPlayerCandidates[i].id);
            }
          }
        }
        const twoFpsAnimTimeMs = Math.floor(spriteAnimTimeMsRef.current / 500) * 500;
        const overlapDimmedIds = is20Man
          ? (() => {
              const topThreatTargetIds = collectLivingThreatTargetIds(
                bossUnit,
                livePropsRef.current.bossTargetId,
                livingAdds
              );
              const overlapCandidates = units
                .map((u, idx) => {
                  if (!isLivingFriendlyForOverlap(u)) return null;
                  const pos = u.isPlayer
                    ? playerPosRef.current
                    : companionPositionsRef.current[u.id] || { x: 160 + idx * 25, y: 150 + idx * 30 };
                  if (!isInViewport(pos.x, pos.y, 90)) return null;
                  const sp = worldToView(pos.x, pos.y, viewCam);
                  return {
                    id: u.id,
                    sx: sp.x,
                    sy: sp.y,
                    depth: getCachedDepth(`unit_${u.id}`, pos.x, pos.y),
                    isPlayer: Boolean(u.isPlayer),
                    role: u.role,
                  };
                })
                .filter((c): c is NonNullable<typeof c> => c !== null);
              return resolveBossRoomOverlapDimmedIds(overlapCandidates, {
                is20Man: true,
                localPlayerId,
                selectedUnitId,
                focusTargetId,
                topThreatTargetIds,
                overlapW: Math.max(16, 40 * combatCharEffScale),
                overlapH: Math.max(20, 56 * combatCharEffScale),
              });
            })()
          : new Set<string>();

        units.forEach((u, idx) => {
          const isPlayer = u.isPlayer;
          const pos = isPlayer
            ? playerPosRef.current
            : companionPositionsRef.current[u.id] || { x: 160 + idx * 25, y: 150 + idx * 30 };
          if (!isInViewport(pos.x, pos.y, 90)) return;
          const isDistant2Fps = !isPlayer && distant2FpsIds.has(u.id);
          const showNm = shouldShowCombatName(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
          const showHp = shouldShowUnitHpBar(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
          const wFacing = (u as { facingRad?: number }).facingRad || 0;
          const unitAnimTimeMs = isDistant2Fps ? twoFpsAnimTimeMs : spriteAnimTimeMsRef.current;
          const unitDepth = getCachedDepth(`unit_${u.id}`, pos.x, pos.y);
          sprites.push({
            depth: unitDepth,
            layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
            preemptionPriority: RENDER_PREEMPTION_PRIORITY.CHARACTER,
            paint: () => {
              withUprightAt(ctx, viewCam, pos, (sp) => {
                const isAsphyxiated = Boolean(u.buffs?.some((b) => b.spellId === 'asphyxiate'));

                // 窒息术：人物悬空，锁链/禁锢特效由像素特效 cc_imprison 统一渲染
                const drawSp = isAsphyxiated
                  ? { x: sp.x, y: sp.y - 14 - Math.sin(tickCount * 0.25 + idx) * 2.5 }
                  : sp;

                captureUnitSpriteHit(u.id, unitDepth, () => {
                  const shouldDim = overlapDimmedIds.has(u.id);
                  if (shouldDim) {
                    ctx.save();
                    ctx.globalAlpha *= 0.8;
                  }
                  const unitPoseNowMs = Date.now();
                  drawClassCharacter(ctx, u, drawSp, !!isPlayer, u.id === selectedUnitId, tickCount, idx, {
                    showName: showNm && !showHp,
                    facingRad: stabilizeUnitViewFacing(u.id, viewRelativeFacingRad(wFacing, viewCam)),
                    scale: combatCharEffScale,
                    animTimeMs: unitAnimTimeMs,
                    isMoving: Boolean((u as { isMoving?: boolean }).isMoving),
                    isHit: (unitHitUntilRef.current.get(u.id) ?? 0) > unitPoseNowMs,
                    isCasting: (unitCastUntilRef.current.get(u.id) ?? 0) > unitPoseNowMs,
                  });
                  if (shouldDim) {
                    ctx.restore();
                  }
                });
                if (!isDistant2Fps || u.id === selectedUnitId) {
                  const hasBlackBloodBall = Boolean(
                    u.buffs?.some((b) => b.spellId === 'black_blood_ball_carrier')
                  );
                  if (hasBlackBloodBall) {
                    renderDsPropPixel(
                      ctx,
                      drawSp.x,
                      drawSp.y - 34,
                      'ds_void_orb',
                      unitAnimTimeMs,
                      1.04,
                      'center'
                    );
                  }
                }
              });
            },
          });
        });

        // Boss/Crystal/Toxic tether beams sorted by midpoint depth & scaled to actor/crystal size
        for (const beam of bossLinkBeams) {
          const zoomMul = viewCam.zoom && viewCam.zoom > 0 ? viewCam.zoom : 1;
          const playerScaleRatio = combatCharEffScale / 0.384;
          const bossScaleRatio = battleBossScale / 0.627;
          const fromUnit = beam.fromUnitId ? unitsById.get(beam.fromUnitId) ?? (bossUnit?.id === beam.fromUnitId ? bossUnit : (enemyUnitsRef.current || []).find((e) => e.id === beam.fromUnitId) ?? null) : null;
          const toUnit = beam.toUnitId ? unitsById.get(beam.toUnitId) ?? (bossUnit?.id === beam.toUnitId ? bossUnit : (enemyUnitsRef.current || []).find((e) => e.id === beam.toUnitId) ?? null) : null;
          const beamScale =
            beam.kind === 'conductive_crystal'
              ? Math.max(0.7, Math.min(2.2, 0.88 * bossScaleRatio * zoomMul))
              : Math.max(0.6, Math.min(1.9, 0.78 * playerScaleRatio * zoomMul));
          const beamTheme: PixelVfxTheme =
            beam.kind === 'toxic_link'
              ? 'nature'
              : beam.kind === 'conductive_crystal'
                ? 'frost'
                : beam.danger
                  ? 'fire'
                  : 'frost';
          const beamDepth =
            (viewDepthKey(beam.fromX, beam.fromY, viewCam) +
              viewDepthKey(beam.toX, beam.toY, viewCam)) *
              0.5 +
            0.25;
          sprites.push({
            depth: beamDepth,
            layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
            preemptionPriority: RENDER_PREEMPTION_PRIORITY.VFX_LIGHT,
            paint: () => {
              const aSp = worldToView(beam.fromX, beam.fromY, viewCam);
              const bSp = worldToView(beam.toX, beam.toY, viewCam);
              const fromAnchor =
                !beam.fromIsTerrain && beam.fromUnitId
                  ? resolveUnitVfxAnchors({
                      unit: fromUnit,
                      unitId: beam.fromUnitId,
                      screenX: aSp.x,
                      screenY: aSp.y,
                      viewFacingRad:
                        fromUnit && typeof (fromUnit as { facingRad?: number }).facingRad === 'number'
                          ? viewRelativeFacingRad((fromUnit as { facingRad?: number }).facingRad!, viewCam)
                          : Math.atan2(bSp.y - aSp.y, bSp.x - aSp.x),
                      zoom: zoomMul,
                      charScale: combatCharEffScale,
                      bossScale: battleBossScale,
                      monsterScale: battleMonsterScale,
                      monsterBodyScale: fromUnit
                        ? resolveMonsterBodyScale(fromUnit.summonSpellId || fromUnit.id || '', fromUnit.name)
                        : 1,
                    })
                  : null;
              const toAnchor = beam.toUnitId
                ? resolveUnitVfxAnchors({
                    unit: toUnit,
                    unitId: beam.toUnitId,
                    screenX: bSp.x,
                    screenY: bSp.y,
                    zoom: zoomMul,
                    charScale: combatCharEffScale,
                    bossScale: battleBossScale,
                    monsterScale: battleMonsterScale,
                    monsterBodyScale: toUnit
                      ? resolveMonsterBodyScale(toUnit.summonSpellId || toUnit.id || '', toUnit.name)
                      : 1,
                  })
                : null;
              const endpoints = resolveVfxScreenEndpoints({
                kind: 'link_tether',
                fallbackFrom: aSp,
                fallbackTo: bSp,
                fromAnchor,
                toAnchor,
                fromIsTerrain: beam.fromIsTerrain,
              });
              enterScreenSpaceFromIso(ctx, viewCam);
              ctx.save();
              renderPixelVfx(ctx, {
                kind: 'link_tether',
                theme: beamTheme,
                linkVariant: beam.kind,
                danger: beam.danger,
                fromX: endpoints.from.x,
                fromY: endpoints.from.y,
                toX: endpoints.to.x,
                toY: endpoints.to.y,
                progress: (nowFx % 1200) / 1200,
                timeMs: nowFx,
                scale: beamScale,
              });
              ctx.restore();
              ctx.restore();
            },
          });
        }

        // Combat pixel VFX queued in healPixelVfxRef sorted by 2.5D contact/unit depth
        drawActivePixelVfxQueue(ctx, viewCam, nowFx, is20Man, 1, {
          collectDepthItems: sprites,
          resolveDepthAt: (wx, wy) => viewDepthKey(wx, wy, viewCam),
          charScale: combatCharEffScale,
        });

        // Imprison / fear / silence / mind-control / stun / ice-tomb lock chains anchored to unit scale & depth
        for (const { unit: u, ccTheme } of imprisonedUnits) {
          const uPos = u.isPlayer
            ? playerPosRef.current
            : companionPositionsRef.current[u.id] || u.position;
          if (!uPos) continue;
          sprites.push({
            depth: viewDepthKey(uPos.x, uPos.y, viewCam) + 0.3,
            layerPriority: RENDER_LAYER_PRIORITY.WORLD_ENTITY,
            preemptionPriority: RENDER_PREEMPTION_PRIORITY.VFX_LIGHT,
            paint: () => {
              const uSp = worldToView(uPos.x, uPos.y, viewCam);
              const ccZoomMul = viewCam.zoom && viewCam.zoom > 0 ? viewCam.zoom : 1;
              const targetAnchor = resolveUnitVfxAnchors({
                unit: u,
                unitId: u.id,
                screenX: uSp.x,
                screenY: uSp.y,
                zoom: ccZoomMul,
                charScale: combatCharEffScale,
                bossScale: battleBossScale,
                monsterScale: battleMonsterScale,
              });
              const endpoints = resolveVfxScreenEndpoints({
                kind: 'cc_imprison',
                fallbackFrom: uSp,
                fallbackTo: uSp,
                toAnchor: targetAnchor,
              });
              enterScreenSpaceFromIso(ctx, viewCam);
              ctx.save();
              renderPixelVfx(ctx, {
                kind: 'cc_imprison',
                theme: ccTheme,
                fromX: endpoints.from.x,
                fromY: endpoints.from.y,
                toX: endpoints.to.x,
                toY: endpoints.to.y,
                progress: (nowFx % 900) / 900,
                timeMs: nowFx,
                scale: Math.max(0.32, combatCharEffScale * 1.15 * ccZoomMul),
              });
              ctx.restore();
              ctx.restore();
            },
          });
        }

        // 统一图层优先级 → 摄像距离 → 抢占优先级（光效 > 投掷物 > 角色 > 地形）→ 出现顺序（后出现优先）
        sprites.forEach((item, idx) => {
          if (item.spawnOrder == null) item.spawnOrder = idx + 1;
        });
        sprites.sort((a, b) =>
          compareRenderDrawables(
            {
              layerPriority: a.layerPriority ?? RENDER_LAYER_PRIORITY.WORLD_ENTITY,
              cameraDepth: a.depth,
              preemptionPriority: a.preemptionPriority ?? RENDER_PREEMPTION_PRIORITY.CHARACTER,
              spawnOrder: a.spawnOrder ?? 0,
            },
            {
              layerPriority: b.layerPriority ?? RENDER_LAYER_PRIORITY.WORLD_ENTITY,
              cameraDepth: b.depth,
              preemptionPriority: b.preemptionPriority ?? RENDER_PREEMPTION_PRIORITY.CHARACTER,
              spawnOrder: b.spawnOrder ?? 0,
            }
          )
        );
        for (const s of sprites) s.paint();
      }
      const afterSpritesPerf = performance.now();
      const spritesAndCamCostMs = Math.max(0, afterSpritesPerf - afterAiAndMovePerf);
      // Toxic link overhead warning labels stay crisp above scene sprites
      for (const beam of bossLinkBeams) {
        if (beam.kind !== 'toxic_link') continue;
        const aSp = worldToView(beam.fromX, beam.fromY, viewCam);
        const bSp = worldToView(beam.toX, beam.toY, viewCam);
        const zoomMul = viewCam.zoom && viewCam.zoom > 0 ? viewCam.zoom : 1;
        const playerScaleRatio = combatCharEffScale / 0.384;
        const liftY = 14 * playerScaleRatio * zoomMul;
        const mx = (aSp.x + bSp.x) * 0.5;
        const my = (aSp.y + bSp.y) * 0.5 - liftY - 10 * zoomMul;
        enterScreenSpaceFromIso(ctx, viewCam);
        ctx.save();
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        const label = beam.danger ? '🟢 拉开扯断!' : '🟢 即将扯断';
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
        ctx.fillText(label, mx + 1, my + 1);
        ctx.fillStyle = beam.danger ? '#BEF264' : '#86EFAC';
        ctx.fillText(label, mx, my);
        ctx.restore();
        ctx.restore();
      }
      const afterBeamsPerf = performance.now();
      beamsOnlyCostMs = Math.max(0, afterBeamsPerf - beforeLinksAndBuffPerf);

      // Helix 胸弹携带者提示标签
      for (const u of bombCarrierUnits) {
        const cPos = u.isPlayer
          ? playerPosRef.current
          : companionPositionsRef.current[u.id] || u.position;
        if (!cPos) continue;
        ctx.save();
        withUprightAt(ctx, viewCam, cPos, (sp) => {
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
          ctx.fillText('💣 胸弹范围(远离)', sp.x + 1, sp.y - 61);
          ctx.fillStyle = '#FCA5A5';
          ctx.fillText('💣 胸弹范围(远离)', sp.x, sp.y - 62);
        });
        ctx.restore();
      }

      // Zonozz 黑光球持球者头顶提示
      for (const u of ballCarrierUnits) {
        const ballBuff = u.buffs?.find((b) => b.spellId === 'black_blood_ball_carrier');
        if (!ballBuff) continue;
        const cPos = u.isPlayer
          ? playerPosRef.current
          : companionPositionsRef.current[u.id] || u.position || { x: 200, y: 200 };
        const sec = Math.max(0, (ballBuff.remainingMs || 0) / 1000).toFixed(1);
        withUprightAt(ctx, viewCam, cPos, (sp) => {
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
          ctx.fillText(`⚫ 持球！去撞Boss (${sec}s)`, sp.x + 1, sp.y - 54);
          ctx.fillStyle = '#FDE047';
          ctx.fillText(`⚫ 持球！去撞Boss (${sec}s)`, sp.x, sp.y - 55);
        });
      }
      const afterBuffTextPerf = performance.now();
      buffTextOnlyCostMs = Math.max(0, afterBuffTextPerf - afterBeamsPerf);

      // HP bars & overhead names overlay — upright billboards above models
      if (bossUnit && prefs.showBossHp) {
        withUprightAt(ctx, viewCam, bossPosRef.current, (sp) => {
          drawBossHpBar(ctx, bossUnit, sp, {
            name: prefs.showBossName ? bossUnit.name : null,
            modelScale: battleBossScale,
          });
        });
      }
      for (const add of livingAdds) {
        const showAddHpBar =
          prefs.showAddHp || add.id === selectedUnitId || add.id === focusTargetId;
        const showAddNameOnly =
          (prefs.showAddName || add.id === selectedUnitId) && !showAddHpBar;
        if (!showAddHpBar && !showAddNameOnly) continue;
        const aPos = add.position || { x: bossPosRef.current.x + 40, y: bossPosRef.current.y + 30 };
        withUprightAt(ctx, viewCam, aPos, (sp) => {
          if (showAddHpBar) {
            drawEnemyAddHpBar(ctx, add, sp, {
              name: prefs.showAddName || add.id === selectedUnitId ? add.name : null,
              battleMonsterScale,
            });
          } else if (showAddNameOnly) {
            drawEnemyAddOverheadName(ctx, add, sp, { battleMonsterScale });
          }
        });
      }
      units.forEach((u, idx) => {
        if (!((u.isAlive ?? u.alive) && u.hp > 0)) return;
        const showHp = shouldShowUnitHpBar(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
        const showNm = shouldShowCombatName(u, selectedUnitId, focusTargetId, prefs, localPlayerId);
        if (!showHp && !showNm) return;
        const pos = u.isPlayer
          ? playerPosRef.current
          : (companionPositionsRef.current[u.id] || { x: 160 + idx * 25, y: 150 + idx * 30 });
        withUprightAt(ctx, viewCam, pos, (sp) => {
          if (showHp) {
            drawUnitHpBar(ctx, u, sp, {
              charScale: combatCharEffScale,
              name: showNm ? u.name : null,
            });
          } else if (showNm) {
            drawUnitOverheadName(ctx, u, sp, {
              charScale: combatCharEffScale,
            });
          }
        });
      });
      const afterHpBarsPerf = performance.now();
      hpBarsOnlyCostMs = Math.max(0, afterHpBarsPerf - afterBuffTextPerf);

      pixelVfxOnlyCostMs = 0;
      ccImprisonOnlyCostMs = 0;

      const afterVfxAndRingsPerf = performance.now();
      linksAndBuffCostMs = Math.max(0, afterVfxAndRingsPerf - beforeLinksAndBuffPerf);
      const beforeSctPerf = performance.now();
      // ── Draw Floating Combat Text (SCT) ────────────────────────────────────
      // 范围由 combatDisplayPrefs 控制（默认：我伤/我疗/疗我/伤我；友方伤/疗关）
      const nowSCT = Date.now();
      const sctPrefs = displayPrefs;

      for (const fct of floatingTexts) {
        const ageMs = nowSCT - fct.createdAtMs;
        if (ageMs > 1500) continue;

        const mode = resolveLocalFloatingTextMode(fct, {
          localPlayerId,
          units,
          bossUnitId: bossUnit?.id,
          prefs: sctPrefs,
        });
        if (!mode) continue;

        const targetUnit = unitsById.get(fct.targetId);
        let feet: { x: number; y: number } | null = null;
        let headLift = 25;
        const isTargetBoss = fct.targetId === bossUnit?.id;

        if (isTargetBoss) {
          feet = { x: bossPos.x, y: bossPos.y };
          headLift = 35;
        } else if (targetUnit) {
          const uPos = targetUnit.isPlayer
            ? playerPosRef.current
            : companionPositionsRef.current[targetUnit.id];
          if (uPos) feet = { x: uPos.x, y: uPos.y };
        }
        if (!feet) continue;

        let hash = 0;
        for (let i = 0; i < fct.id.length; i++) hash = (hash << 5) - hash + fct.id.charCodeAt(i);
        const xJitter = (Math.abs(hash) % 36) - 18;

        const progress = ageMs / 1500;
        const yOffset = Math.sin(progress * Math.PI * 0.5) * 45;
        const alpha = Math.max(0, 1 - Math.pow(progress, 1.4));

        const isAllyFx = mode === 'ALLY_OUTGOING' || mode === 'ALLY_HEAL';
        const basePx =
          mode === 'OUTGOING' || mode === 'ALLY_OUTGOING'
            ? 15.5
            : mode === 'HEAL_SELF' || mode === 'ALLY_HEAL'
              ? 14.5
              : 15;
        const fontPx = fct.isCrit ? basePx * 1.2 : basePx;

        const screenFeet = worldToView(feet.x, feet.y, viewCam);
        enterScreenSpaceFromIso(ctx, viewCam);
        ctx.save();
        ctx.globalAlpha = alpha * (isAllyFx ? 0.72 : 1);
        ctx.translate(screenFeet.x + xJitter, screenFeet.y - headLift - yOffset);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `bold ${fontPx}px "Microsoft YaHei", sans-serif`;
        ctx.lineWidth = fct.isCrit ? 3 : 2.5;
        ctx.strokeStyle = '#000000';

        if (mode === 'OUTGOING' || mode === 'ALLY_OUTGOING') {
          ctx.fillStyle = mode === 'ALLY_OUTGOING' ? '#FDE68A' : '#FFFF00';
          ctx.strokeText(fct.text, 0, 0);
          ctx.fillText(fct.text, 0, 0);
        } else if (mode === 'HEAL_SELF' || mode === 'ALLY_HEAL') {
          ctx.fillStyle =
            mode === 'ALLY_HEAL'
              ? fct.isCrit
                ? '#86EFAC'
                : '#4ADE80'
              : fct.isCrit
                ? '#4ADE80'
                : '#22C55E';
          ctx.strokeStyle = '#022c22';
          const healStr = `+${fct.text.replace(/^\+/, '')}`;
          ctx.strokeText(healStr, 0, 0);
          ctx.fillText(healStr, 0, 0);
        } else {
          ctx.fillStyle = fct.isCrit ? '#FF0000' : '#EF4444';
          ctx.strokeStyle = '#450a0a';
          const dmgStr = `-${fct.text.replace(/^-/, '')}`;
          ctx.strokeText(dmgStr, 0, 0);
          ctx.fillText(dmgStr, 0, 0);
        }
        ctx.restore();
        ctx.restore(); // enterScreenSpaceFromIso
      }

      // ── Ground Target Reticle Overlay (准星与提示文字，光圈已下沉至最低光圈层) ──
      if (groundTargetState && mouseCanvasPosRef.current) {
        const { x, y } = mouseCanvasPosRef.current;
        const { radius, color, maxRange, name } = groundTargetState;
        const pPos = playerPosRef.current;
        const dist = Math.hypot(x - pPos.x, y - pPos.y);
        const inCanvas = x >= 30 && x <= width - 30 && y >= 30 && y <= height - 30;
        const isAllowed = inCanvas && dist <= maxRange;

        ctx.save();

        // 2. Connecting laser guide line from player to reticle
        ctx.strokeStyle = isAllowed ? `${color}55` : 'rgba(120, 120, 120, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(pPos.x, pPos.y);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.setLineDash([]);

        if (isAllowed) {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x - 8, y);
          ctx.lineTo(x + 8, y);
          ctx.moveTo(x, y - 8);
          ctx.lineTo(x, y + 8);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x, y, 2.5, 0, Math.PI * 2);
          ctx.fill();

          withUprightAt(ctx, viewCam, { x, y: y + radius }, (sp) => {
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.shadowColor = '#000000';
            ctx.shadowBlur = 4;
            ctx.fillText(`左键释放 【${name}】`, sp.x, sp.y + 18);
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#9ca3af';
            ctx.font = '9px sans-serif';
            ctx.fillText('右键或ESC取消', sp.x, sp.y + 30);
          });
        } else {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = 'rgba(150, 50, 50, 0.4)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x - 6, y);
          ctx.lineTo(x + 6, y);
          ctx.moveTo(x, y - 6);
          ctx.lineTo(x, y + 6);
          ctx.stroke();

          withUprightAt(ctx, viewCam, { x, y: y + radius }, (sp) => {
            ctx.fillStyle = '#f87171';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('❌ 超出施法范围 (光圈变暗不可释放)', sp.x, sp.y + 18);
            ctx.fillStyle = '#9ca3af';
            ctx.font = '9px sans-serif';
            ctx.fillText('右键或ESC取消', sp.x, sp.y + 30);
          });
        }

        ctx.restore();
      }

      const afterSctPerf = performance.now();
      ctx.restore();
      const renderEndPerf = performance.now();
      lastRenderEndPerfMs = renderEndPerf;
      const renderCostMs = Math.max(0, renderEndPerf - nowFramePerf);
      const vfxAndRingsCostMs = Math.max(0, afterVfxAndRingsPerf - beforeVfxAndRingsPerf);
      const sctCostMs = Math.max(0, afterSctPerf - beforeSctPerf);
      const validFrameGapMs = rawRafGapMs > 0 && rawRafGapMs < 2000 ? rawRafGapMs : 0;
      const validWaitGapMs = rawWaitGapMs > 0 && rawWaitGapMs < 2000 ? rawWaitGapMs : 0;
      const outsideGapMs = Math.max(0, validFrameGapMs - renderCostMs);
      const tickSyncMs = Math.max(0, validFrameGapMs - renderCostMs - validWaitGapMs);
      samples5s.push({
        atPerfMs: renderEndPerf,
        frameGapMs: validFrameGapMs,
        rafWaitMs: validWaitGapMs,
        renderMs: renderCostMs,
        gapOutsideRenderMs: outsideGapMs,
        tickAndSyncMs: tickSyncMs,
        spriteBuildMs: Math.max(0, frameSpriteBuildAccMs),
        spriteDrawMs: Math.max(0, frameSpriteDrawAccMs),
        vfxAndRingsMs: vfxAndRingsCostMs,
        ringsAndGroundMs: ringsAndGroundCostMs,
        linksAndBuffMs: linksAndBuffCostMs,
        beamsOnlyMs: beamsOnlyCostMs,
        buffTextOnlyMs: buffTextOnlyCostMs,
        hpBarsOnlyMs: hpBarsOnlyCostMs,
        pixelVfxOnlyMs: pixelVfxOnlyCostMs,
        ccImprisonOnlyMs: ccImprisonOnlyCostMs,
        aiAndMoveMs: aiAndMoveCostMs,
        spritesAndCamMs: spritesAndCamCostMs,
        sctMs: sctCostMs,
      });
      const cutoffPerfMs = renderEndPerf - WINDOW_5S_MS;
      while (samples5s.length > 0 && samples5s[0].atPerfMs < cutoffPerfMs) {
        samples5s.shift();
      }
      if (nowFramePerf - lastTelemetryPushMs >= 200) {
        lastTelemetryPushMs = nowFramePerf;
        let sumFrame = 0;
        let frameCount = 0;
        let sumWait = 0;
        let sumRender = 0;
        let sumOutside = 0;
        let sumTickSync = 0;
        let sumBuild = 0;
        let sumDraw = 0;
        let sumVfx = 0;
        let sumRingsGround = 0;
        let sumLinksBuff = 0;
        let sumBeamsOnly = 0;
        let sumBuffTextOnly = 0;
        let sumHpBarsOnly = 0;
        let sumPixelVfxOnly = 0;
        let sumCcImprisonOnly = 0;
        let sumAiAndMove = 0;
        let sumSpritesAndCam = 0;
        let sumSct = 0;
        let peak5s = 0;
        for (let i = 0; i < samples5s.length; i++) {
          const s = samples5s[i];
          if (s.frameGapMs > 0) {
            sumFrame += s.frameGapMs;
            frameCount++;
            if (s.frameGapMs > peak5s) peak5s = s.frameGapMs;
          }
          sumWait += s.rafWaitMs;
          sumRender += s.renderMs;
          sumOutside += s.gapOutsideRenderMs;
          sumTickSync += s.tickAndSyncMs;
          sumBuild += s.spriteBuildMs;
          sumDraw += s.spriteDrawMs;
          sumVfx += s.vfxAndRingsMs;
          sumRingsGround += s.ringsAndGroundMs;
          sumLinksBuff += s.linksAndBuffMs;
          sumBeamsOnly += s.beamsOnlyMs;
          sumBuffTextOnly += s.buffTextOnlyMs;
          sumHpBarsOnly += s.hpBarsOnlyMs;
          sumPixelVfxOnly += s.pixelVfxOnlyMs;
          sumCcImprisonOnly += s.ccImprisonOnlyMs;
          sumAiAndMove += s.aiAndMoveMs;
          sumSpritesAndCam += s.spritesAndCamMs;
          sumSct += s.sctMs;
        }
        const n = Math.max(1, samples5s.length);
        const avgFrameMs = frameCount > 0 ? sumFrame / frameCount : 16.7;
        combatCanvasDebugTelemetry.fps = Math.min(
          144,
          Math.max(1, Math.round(1000 / Math.max(1, avgFrameMs)))
        );
        combatCanvasDebugTelemetry.frameMs = Number(avgFrameMs.toFixed(1));
        combatCanvasDebugTelemetry.maxFrameMs = Number(
          Math.max(peak5s, windowMaxFrameMs).toFixed(1)
        );
        combatCanvasDebugTelemetry.renderMs = Number((sumRender / n).toFixed(2));
        combatCanvasDebugTelemetry.gapOutsideRenderMs = Number((sumOutside / n).toFixed(1));
        combatCanvasDebugTelemetry.rafWaitMs = Number((sumWait / n).toFixed(1));
        combatCanvasDebugTelemetry.tickAndSyncMs = Number((sumTickSync / n).toFixed(1));
        combatCanvasDebugTelemetry.spriteBuildMs = Number((sumBuild / n).toFixed(2));
        combatCanvasDebugTelemetry.spriteDrawMs = Number((sumDraw / n).toFixed(2));
        combatCanvasDebugTelemetry.vfxAndRingsMs = Number((sumVfx / n).toFixed(2));
        combatCanvasDebugTelemetry.ringsAndGroundMs = Number((sumRingsGround / n).toFixed(2));
        combatCanvasDebugTelemetry.linksAndBuffMs = Number((sumLinksBuff / n).toFixed(2));
        combatCanvasDebugTelemetry.beamsOnlyMs = Number((sumBeamsOnly / n).toFixed(2));
        combatCanvasDebugTelemetry.buffTextOnlyMs = Number((sumBuffTextOnly / n).toFixed(2));
        combatCanvasDebugTelemetry.hpBarsOnlyMs = Number((sumHpBarsOnly / n).toFixed(2));
        combatCanvasDebugTelemetry.pixelVfxOnlyMs = Number((sumPixelVfxOnly / n).toFixed(2));
        combatCanvasDebugTelemetry.ccImprisonOnlyMs = Number((sumCcImprisonOnly / n).toFixed(2));
        combatCanvasDebugTelemetry.aiAndMoveMs = Number((sumAiAndMove / n).toFixed(2));
        combatCanvasDebugTelemetry.spritesAndCamMs = Number((sumSpritesAndCam / n).toFixed(2));
        combatCanvasDebugTelemetry.sctMs = Number((sumSct / n).toFixed(2));
        if (showPerfHud) {
          console.debug(
            '[RAF-5s]',
            JSON.stringify({
              fps: combatCanvasDebugTelemetry.fps,
              frameMs: combatCanvasDebugTelemetry.frameMs,
              maxFrameMs: combatCanvasDebugTelemetry.maxFrameMs,
              renderMs: combatCanvasDebugTelemetry.renderMs,
              gapOutsideRenderMs: combatCanvasDebugTelemetry.gapOutsideRenderMs,
              rafWaitMs: combatCanvasDebugTelemetry.rafWaitMs,
              tickAndSyncMs: combatCanvasDebugTelemetry.tickAndSyncMs,
              aiAndMoveMs: combatCanvasDebugTelemetry.aiAndMoveMs,
              spritesAndCamMs: combatCanvasDebugTelemetry.spritesAndCamMs,
              ringsAndGroundMs: combatCanvasDebugTelemetry.ringsAndGroundMs,
              linksAndBuffMs: combatCanvasDebugTelemetry.linksAndBuffMs,
              beamsOnlyMs: combatCanvasDebugTelemetry.beamsOnlyMs,
              buffTextOnlyMs: combatCanvasDebugTelemetry.buffTextOnlyMs,
              hpBarsOnlyMs: combatCanvasDebugTelemetry.hpBarsOnlyMs,
              pixelVfxOnlyMs: combatCanvasDebugTelemetry.pixelVfxOnlyMs,
              ccImprisonOnlyMs: combatCanvasDebugTelemetry.ccImprisonOnlyMs,
              spriteBuildMs: combatCanvasDebugTelemetry.spriteBuildMs,
              spriteDrawMs: combatCanvasDebugTelemetry.spriteDrawMs,
              sctMs: combatCanvasDebugTelemetry.sctMs,
            })
          );
        }
        combatCanvasDebugTelemetry.unitsCount = units.length;
        combatCanvasDebugTelemetry.livingAddsCount = (enemyUnitsRef.current || []).filter(
          (e) => (!bossUnit || e.id !== bossUnit.id) && (e.isAlive ?? e.alive) && e.hp > 0
        ).length;
        combatCanvasDebugTelemetry.groundEffectsCount = groundEffects?.length ?? 0;
        combatCanvasDebugTelemetry.pixelVfxCount = healPixelVfxRef.current.length;
        combatCanvasDebugTelemetry.floatingTextsCount = floatingTexts?.length ?? 0;
        combatCanvasDebugTelemetry.distant2FpsCount =
          runPhase === 'BOSS_COMBAT' && units.length > 16 ? Math.min(15, units.length - 1) : 0;
        const bossBounds = resolveActiveZoomBounds(false, isGmModeRef.current, is20Man);
        combatCanvasDebugTelemetry.viewZoom = Number(
          (viewCam.zoom && viewCam.zoom > 0 ? viewCam.zoom : 1).toFixed(2)
        );
        combatCanvasDebugTelemetry.viewZoomRaw = Number(bossZoomRef.current.toFixed(2));
        combatCanvasDebugTelemetry.viewZoomMin = Number(bossBounds.minZoom.toFixed(2));
        combatCanvasDebugTelemetry.viewZoomMax = Number(bossBounds.maxZoom.toFixed(2));
        const bossPitchBounds = getIsoPitchBounds(isGmModeRef.current);
        combatCanvasDebugTelemetry.viewPitchDeg = Math.round(bossPitchDegRef.current);
        combatCanvasDebugTelemetry.viewPitchMin = bossPitchBounds.min;
        combatCanvasDebugTelemetry.viewPitchMax = bossPitchBounds.max;
        combatCanvasDebugTelemetry.viewMode = viewCam.mode;
        combatCanvasDebugTelemetry.runPhase = runPhase;
        combatCanvasDebugTelemetry.mazeMobNames =
          runPhaseLiveRef.current === 'TRAVEL_RECOVERY'
            ? Array.from(
                new Set(
                  (trashMobsRef.current || [])
                    .map((m) => m.name)
                    .filter((n): n is string => Boolean(n && n.trim()))
                )
              )
            : [];
        combatCanvasDebugTelemetry.updatedAtMs = Date.now();
        windowMaxFrameMs = rawRafGapMs > 0 && rawRafGapMs < 2000 ? rawRafGapMs : 0;
        if (perfHudRef.current) {
          perfHudRef.current.textContent = JSON.stringify({
            fps: combatCanvasDebugTelemetry.fps,
            frameMs: combatCanvasDebugTelemetry.frameMs,
            maxFrameMs: combatCanvasDebugTelemetry.maxFrameMs,
            renderMs: combatCanvasDebugTelemetry.renderMs,
            gapOutsideRenderMs: combatCanvasDebugTelemetry.gapOutsideRenderMs,
            rafWaitMs: combatCanvasDebugTelemetry.rafWaitMs,
            tickAndSyncMs: combatCanvasDebugTelemetry.tickAndSyncMs,
            aiAndMoveMs: combatCanvasDebugTelemetry.aiAndMoveMs,
            spritesAndCamMs: combatCanvasDebugTelemetry.spritesAndCamMs,
            ringsAndGroundMs: combatCanvasDebugTelemetry.ringsAndGroundMs,
            linksAndBuffMs: combatCanvasDebugTelemetry.linksAndBuffMs,
            beamsOnlyMs: combatCanvasDebugTelemetry.beamsOnlyMs,
            buffTextOnlyMs: combatCanvasDebugTelemetry.buffTextOnlyMs,
            hpBarsOnlyMs: combatCanvasDebugTelemetry.hpBarsOnlyMs,
            pixelVfxOnlyMs: combatCanvasDebugTelemetry.pixelVfxOnlyMs,
            ccImprisonOnlyMs: combatCanvasDebugTelemetry.ccImprisonOnlyMs,
            spriteBuildMs: combatCanvasDebugTelemetry.spriteBuildMs,
            spriteDrawMs: combatCanvasDebugTelemetry.spriteDrawMs,
            sctMs: combatCanvasDebugTelemetry.sctMs,
            unitsCount: combatCanvasDebugTelemetry.unitsCount,
            groundEffectsCount: combatCanvasDebugTelemetry.groundEffectsCount,
            pixelVfxCount: combatCanvasDebugTelemetry.pixelVfxCount,
            floatingTextsCount: combatCanvasDebugTelemetry.floatingTextsCount,
            bossRoomFightMs: combatCanvasDebugTelemetry.bossRoomFightMs,
          });
        }
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [runPhase, dungeonTier, targetBossName, initTrashMobs, refreshMazeLayout]);

  return (
    <div className="relative w-full h-full min-h-[500px] overflow-hidden bg-[#070710] cursor-crosshair select-none">
      <canvas
        ref={canvasRef}
        width={780}
        height={360}
        onClick={handleCanvasClick}
        onDoubleClick={handleCanvasDoubleClick}
        onMouseMove={handleCanvasMouseMove}
        onMouseLeave={handleCanvasMouseLeave}
        onContextMenu={handleCanvasContextMenu}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className="w-full h-full block"
      />
      {/* Top Center Banner when in Ground Targeting Mode */}
      {groundTargetState && (
        <div className="absolute top-2 left-1/2 transform -translate-x-1/2 flex items-center space-x-2 bg-amber-950/95 border border-amber-400 px-3 py-1 rounded-full shadow-lg z-20 text-xs text-amber-200 animate-pulse pointer-events-none">
          <span>🎯</span>
          <span className="font-bold">
            正在选择【{groundTargetState.name}】释放位置 (鼠标左键确定 · 右键或ESC取消)
          </span>
        </div>
      )}
      {/* Top Left Floating Controls Guide */}
      <div className="absolute top-2 left-3 flex items-center space-x-2 text-[10px] text-gray-300 bg-black/88 px-2.5 py-1 rounded-lg border border-[#3b3b5c] pointer-events-none">
        <span className="text-amber-400 font-bold">🎮 操控：</span>
        <span>
          {runPhase === 'TRAVEL_RECOVERY' ? (
            <>
              迷宫自动行军 ·
              {displayPrefs.canvasViewMode === 'ISO' ? (
                <> 按住 <strong className="text-amber-300 bg-slate-800 px-1 rounded">右键</strong> 旋转视角/俯仰 · </>
              ) : null}
              滚轮缩放（±50%）
            </>
          ) : (
            <>
              单击选人 · 长按 <strong className="text-white bg-slate-800 px-1 rounded">W A S D</strong> 连续移动 ·
              滚轮缩放（±50%）
              {displayPrefs.canvasViewMode === 'ISO' ? (
                <>
                  {' '}
                  · 按住 <strong className="text-amber-300 bg-slate-800 px-1 rounded">右键</strong>{' '}
                  左右转视角/俯仰 · 按住右键按 <strong className="text-amber-300 bg-slate-800 px-1 rounded">左键</strong> 向前走
                </>
              ) : null}
            </>
          )}
          · 按 <strong className="text-amber-300 bg-slate-800 px-1 rounded">Alt+1~5</strong> 切换当前小队目标 · 施法距离不足自动跑向目标
        </span>
      </div>
      {/* Optional lightweight perf HUD (?perf=1) updated via ref without React re-renders */}
      {showPerfHud && (
        <div
          ref={perfHudRef}
          data-testid="raf-perf-hud"
          className="absolute bottom-1 left-1 z-30 max-w-[95%] bg-black/85 text-[10px] font-mono text-emerald-300 px-2 py-0.5 rounded pointer-events-none truncate"
        />
      )}
    </div>
  );
};
