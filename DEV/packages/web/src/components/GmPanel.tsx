import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getDungeonSupportedWildMobs,
  type BossAI,
  type CombatEngine,
  type GmCommandPayload,
} from '@cata-raid-sim/engine';

import {
  setGlobalBossScale,
  setGlobalCharacterScale,
  setGlobalMonsterScale,
  GLOBAL_BOSS_SCALE,
  GLOBAL_CHARACTER_SCALE,
  GLOBAL_MONSTER_SCALE,
  getCombatCanvasDebugTelemetry,
  getGmVfxScaleOverrides,
  setGmVfxScaleOverrides,
  resetGmVfxScaleOverrides,
  type GmVfxScaleOverrides,
} from '../canvas/CombatCanvas.js';
import { getAllTieredSpriteCacheStats } from '../canvas/pixelPaperDoll/pixelCore.js';
import { getGeneralRingCacheStats } from '../canvas/pixelPaperDoll/pixelVfx.js';
import {
  getGraphicsQuality,
  setGraphicsQuality,
  subscribeGraphicsQuality,
} from '../config/graphicsQualityConfig.js';

interface Props {
  engine: CombatEngine;
  bossAi: BossAI | null;
  runPhase: string;
  dungeonId?: string;
  initialPos?: { x: number; y: number } | null;
  onSavePos?: (pos: { x: number; y: number }) => void;
  onIssueGmCommand: (cmd: Omit<GmCommandPayload, 'playerId'>) => string;
  onDisableGm: () => void;
}

const STORAGE_KEY_POS = 'cata_gm_panel_pos';

function loadSavedPos(): { x: number; y: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_POS);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p.x === 'number' && typeof p.y === 'number') return p;
    }
  } catch {}
  return {
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 336) : 900,
    y: 72,
  };
}

export const GmPanel: React.FC<Props> = ({
  engine,
  bossAi,
  runPhase,
  dungeonId,
  initialPos = null,
  onSavePos,
  onIssueGmCommand,
  onDisableGm,
}) => {
  const [pos, setPos] = useState<{ x: number; y: number }>(() =>
    initialPos && typeof initialPos.x === 'number' && typeof initialPos.y === 'number'
      ? initialPos
      : loadSavedPos()
  );
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [enemyDmgMult, setEnemyDmgMult] = useState(() => engine.gmEnemyDamageMult || 1);
  const [bossScaleMult, setBossScaleMult] = useState(() => GLOBAL_BOSS_SCALE);
  const [monsterScaleMult, setMonsterScaleMult] = useState(() => GLOBAL_MONSTER_SCALE);
  const [characterScaleMult, setCharacterScaleMult] = useState(() => GLOBAL_CHARACTER_SCALE);
  const [friendlyInv, setFriendlyInv] = useState(() => !!engine.gmFriendlyInvincible);
  const [enemyInv, setEnemyInv] = useState(() => !!engine.gmEnemyInvincible);
  const supportedWildMobs = useMemo(
    () =>
      getDungeonSupportedWildMobs(
        dungeonId || (engine as { dungeonId?: string } | null | undefined)?.dungeonId
      ),
    [dungeonId, engine, runPhase]
  );
  const [selectedWildMob, setSelectedWildMob] = useState<string>(() => supportedWildMobs[0] || '');
  useEffect(() => {
    if (!supportedWildMobs.includes(selectedWildMob)) {
      setSelectedWildMob(supportedWildMobs[0] || '');
    }
  }, [supportedWildMobs, selectedWildMob]);
  const [showCacheStats, setShowCacheStats] = useState(false);
  const [cacheStatsSnapshot, setCacheStatsSnapshot] = useState(() =>
    getAllTieredSpriteCacheStats()
  );
  const [canvasTelemetry, setCanvasTelemetry] = useState(() =>
    getCombatCanvasDebugTelemetry()
  );
  const [ringCacheStats, setRingCacheStats] = useState(() =>
    getGeneralRingCacheStats()
  );
  const [gmVfxScales, setGmVfxScales] = useState<GmVfxScaleOverrides>(() =>
    getGmVfxScaleOverrides()
  );
  const [graphicsQuality, setGraphicsQualityState] = useState<number>(() => getGraphicsQuality());
  useEffect(() => subscribeGraphicsQuality(setGraphicsQualityState), []);
  const [showVfxScaleControls, setShowVfxScaleControls] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const hasMovedRef = useRef(false);
  const latestPosRef = useRef(pos);
  latestPosRef.current = pos;

  useEffect(() => {
    if (initialPos && typeof initialPos.x === 'number' && typeof initialPos.y === 'number') {
      setPos(initialPos);
    }
  }, [initialPos?.x, initialPos?.y]);

  useEffect(() => {
    if (!showCacheStats) return;
    const refreshDebugInfo = () => {
      setCacheStatsSnapshot(getAllTieredSpriteCacheStats());
      setCanvasTelemetry(getCombatCanvasDebugTelemetry());
      setRingCacheStats(getGeneralRingCacheStats());
    };
    refreshDebugInfo();
    const timer = window.setInterval(refreshDebugInfo, 300);
    return () => window.clearInterval(timer);
  }, [showCacheStats]);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => {
      hasMovedRef.current = true;
      const maxX = typeof window !== 'undefined' ? Math.max(100, window.innerWidth - 300) : 1000;
      const maxY = typeof window !== 'undefined' ? Math.max(100, window.innerHeight - 60) : 700;
      const next = {
        x: Math.round(Math.max(8, Math.min(maxX, e.clientX - dragOffsetRef.current.x))),
        y: Math.round(Math.max(48, Math.min(maxY, e.clientY - dragOffsetRef.current.y))),
      };
      latestPosRef.current = next;
      setPos(next);
    };
    const handleUp = () => {
      setIsDragging(false);
      const saved = latestPosRef.current;
      try {
        localStorage.setItem(STORAGE_KEY_POS, JSON.stringify(saved));
      } catch {}
      onSavePos?.(saved);
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isDragging, onSavePos]);

  const sendCmd = (cmd: Omit<GmCommandPayload, 'playerId'>) => {
    const note = onIssueGmCommand(cmd);
    if (note) setLastFeedback(note);
  };

  const adjustEnemyDmg = (delta: number, reset = false) => {
    const next = reset
      ? 1.0
      : Math.round(Math.max(0.1, Math.min(5.0, enemyDmgMult + delta)) * 10) / 10;
    setEnemyDmgMult(next);
    sendCmd({ kind: 'ENEMY_DMG_MULT', mult: next });
  };

  const adjustBossScale = (delta: number, reset = false) => {
    const next = reset
      ? 1.0
      : Math.round(Math.max(0.2, Math.min(4.0, bossScaleMult + delta)) * 100) / 100;
    setGlobalBossScale(next);
    setBossScaleMult(next);
    sendCmd({
      kind: 'SET_ROOM_GM_SCALE',
      bossScale: next,
      monsterScale: monsterScaleMult,
      characterScale: characterScaleMult,
    });
    setLastFeedback(`Boss 尺寸倍率：${next}x`);
  };

  const adjustMonsterScale = (delta: number, reset = false) => {
    const next = reset
      ? 1.0
      : Math.round(Math.max(0.2, Math.min(4.0, monsterScaleMult + delta)) * 100) / 100;
    setGlobalMonsterScale(next);
    setMonsterScaleMult(next);
    sendCmd({
      kind: 'SET_ROOM_GM_SCALE',
      bossScale: bossScaleMult,
      monsterScale: next,
      characterScale: characterScaleMult,
    });
    setLastFeedback(`小怪尺寸倍率：${next}x`);
  };

  const adjustCharacterScale = (delta: number, reset = false) => {
    const next = reset
      ? 1.0
      : Math.round(Math.max(0.2, Math.min(4.0, characterScaleMult + delta)) * 100) / 100;
    setGlobalCharacterScale(next);
    setCharacterScaleMult(next);
    sendCmd({
      kind: 'SET_ROOM_GM_SCALE',
      bossScale: bossScaleMult,
      monsterScale: monsterScaleMult,
      characterScale: next,
    });
    setLastFeedback(`人物尺寸倍率：${next}x`);
  };

  const skills = bossAi?.skills || [];

  return (
    <div
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
      className="fixed z-[95] w-[308px] rounded-xl border border-amber-500/50 bg-[#121022]/90 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.65)] text-gray-200 select-none"
      data-testid="gm-panel"
    >
      {/* Draggable Header */}
      <div
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          hasMovedRef.current = false;
          dragOffsetRef.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
          setIsDragging(true);
        }}
        onClick={() => {
          if (!hasMovedRef.current) setIsCollapsed((v) => !v);
        }}
        className={`flex items-center justify-between px-3 py-2 bg-amber-950/35 cursor-grab active:cursor-grabbing ${
          isCollapsed ? 'rounded-xl' : 'rounded-t-xl border-b border-amber-500/30'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span className="text-xs">🛠️</span>
          <span className="text-xs font-extrabold text-amber-300 tracking-wide">GM 测试面板</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDisableGm();
            }}
            title="退出 GM 模式（可再次连点角色分工图标12下解锁）"
            className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800/80 hover:bg-red-900/70 text-gray-300 hover:text-red-200 border border-gray-600/60 transition cursor-pointer"
          >
            🔒 退出GM
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setIsCollapsed((v) => !v);
            }}
            title={isCollapsed ? '展开面板' : '折叠面板'}
            className="text-xs text-amber-200 hover:text-white px-1.5 py-0.5 rounded hover:bg-white/10 transition cursor-pointer leading-none"
          >
            {isCollapsed ? '▲' : '▼'}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="p-2.5 space-y-2.5 max-h-[70vh] overflow-y-auto text-[11px]">
          {/* 己方血量 */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-emerald-300/90">己方状态</div>
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'FRIENDLY_HP_PCT', deltaPct: 0.1 })}
                className="px-1.5 py-1 rounded bg-emerald-900/50 hover:bg-emerald-800/70 border border-emerald-500/40 text-emerald-200 font-semibold cursor-pointer"
              >
                +10%血
              </button>
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'FRIENDLY_HP_PCT', deltaPct: -0.1 })}
                className="px-1.5 py-1 rounded bg-rose-900/45 hover:bg-rose-800/70 border border-rose-500/40 text-rose-200 font-semibold cursor-pointer"
              >
                -10%血
              </button>
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'FRIENDLY_FULL_RESTORE' })}
                className="col-span-2 px-1.5 py-1 rounded bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/40 text-emerald-100 font-semibold cursor-pointer"
              >
                全团复活满状态
              </button>
            </div>
          </div>

          {/* 敌方血量 */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-red-300/90">敌方血量</div>
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'ENEMY_HP_PCT', deltaPct: 0.1 })}
                className="px-1.5 py-1 rounded bg-amber-900/45 hover:bg-amber-800/70 border border-amber-500/40 text-amber-200 font-semibold cursor-pointer"
              >
                +10%血
              </button>
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'ENEMY_HP_PCT', deltaPct: -0.1 })}
                className="px-1.5 py-1 rounded bg-red-900/50 hover:bg-red-800/70 border border-red-500/40 text-red-200 font-semibold cursor-pointer"
              >
                -10%血
              </button>
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'ENEMY_SET_HP_ONE' })}
                className="px-1.5 py-1 rounded bg-purple-900/50 hover:bg-purple-800/70 border border-purple-500/40 text-purple-200 font-semibold cursor-pointer"
              >
                1点血
              </button>
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'ENEMY_KILL_ALL' })}
                className="px-1.5 py-1 rounded bg-red-950/80 hover:bg-red-800 border border-red-500/60 text-red-100 font-bold cursor-pointer"
              >
                秒杀
              </button>
            </div>
          </div>

          {/* 敌方伤害加成 */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-orange-300/90">敌方伤害倍率</span>
              <span className="text-[11px] font-extrabold text-orange-200 tabular-nums">
                {Math.round(enemyDmgMult * 100)}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => adjustEnemyDmg(-0.1)}
                className="px-1.5 py-1 rounded bg-sky-900/45 hover:bg-sky-800/70 border border-sky-500/40 text-sky-200 font-semibold cursor-pointer"
              >
                伤害 -10%
              </button>
              <button
                type="button"
                onClick={() => adjustEnemyDmg(0.1)}
                className="px-1.5 py-1 rounded bg-orange-900/50 hover:bg-orange-800/70 border border-orange-500/40 text-orange-200 font-semibold cursor-pointer"
              >
                伤害 +10%
              </button>
              <button
                type="button"
                onClick={() => adjustEnemyDmg(0, true)}
                className="px-1.5 py-1 rounded bg-gray-800/70 hover:bg-gray-700 border border-gray-600/50 text-gray-200 font-semibold cursor-pointer"
              >
                重置100%
              </button>
            </div>
          </div>

          {/* Boss 尺寸倍率 */}
          <div className="space-y-1 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-rose-300/90">Boss 尺寸倍率</span>
              <span className="text-[11px] font-extrabold text-rose-200 tabular-nums">
                {bossScaleMult.toFixed(2)}x
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => adjustBossScale(-0.1)}
                className="px-1.5 py-1 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-600/60 text-slate-200 font-semibold cursor-pointer"
              >
                缩小 -0.1
              </button>
              <button
                type="button"
                onClick={() => adjustBossScale(0.1)}
                className="px-1.5 py-1 rounded bg-rose-900/50 hover:bg-rose-800/70 border border-rose-500/40 text-rose-200 font-semibold cursor-pointer"
              >
                放大 +0.1
              </button>
              <button
                type="button"
                onClick={() => adjustBossScale(0, true)}
                className="px-1.5 py-1 rounded bg-gray-800/70 hover:bg-gray-700 border border-gray-600/50 text-gray-200 font-semibold cursor-pointer"
              >
                重置 1.0x
              </button>
            </div>
          </div>

          {/* 小怪尺寸倍率 */}
          <div className="space-y-1 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-orange-300/90">小怪尺寸倍率</span>
              <span className="text-[11px] font-extrabold text-orange-200 tabular-nums">
                {monsterScaleMult.toFixed(2)}x
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => adjustMonsterScale(-0.1)}
                className="px-1.5 py-1 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-600/60 text-slate-200 font-semibold cursor-pointer"
              >
                缩小 -0.1
              </button>
              <button
                type="button"
                onClick={() => adjustMonsterScale(0.1)}
                className="px-1.5 py-1 rounded bg-orange-900/50 hover:bg-orange-800/70 border border-orange-500/40 text-orange-200 font-semibold cursor-pointer"
              >
                放大 +0.1
              </button>
              <button
                type="button"
                onClick={() => adjustMonsterScale(0, true)}
                className="px-1.5 py-1 rounded bg-gray-800/70 hover:bg-gray-700 border border-gray-600/50 text-gray-200 font-semibold cursor-pointer"
              >
                重置 1.0x
              </button>
            </div>
          </div>

          {/* 人物尺寸倍率 */}
          <div className="space-y-1 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-cyan-300/90">人物尺寸倍率</span>
              <span className="text-[11px] font-extrabold text-cyan-200 tabular-nums">
                {characterScaleMult.toFixed(2)}x
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => adjustCharacterScale(-0.1)}
                className="px-1.5 py-1 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-600/60 text-slate-200 font-semibold cursor-pointer"
              >
                缩小 -0.1
              </button>
              <button
                type="button"
                onClick={() => adjustCharacterScale(0.1)}
                className="px-1.5 py-1 rounded bg-cyan-900/50 hover:bg-cyan-800/70 border border-cyan-500/40 text-cyan-200 font-semibold cursor-pointer"
              >
                放大 +0.1
              </button>
              <button
                type="button"
                onClick={() => adjustCharacterScale(0, true)}
                className="px-1.5 py-1 rounded bg-gray-800/70 hover:bg-gray-700 border border-gray-600/50 text-gray-200 font-semibold cursor-pointer"
              >
                重置 1.0x
              </button>
            </div>
          </div>

          {/* 触发 Boss 机制 */}
          <div className="space-y-1 pt-1 border-t border-white/10">
            <div className="text-[10px] font-bold text-sky-300/90">
              触发当前 Boss 技能/机制 {engine.bossUnit ? `(${engine.bossUnit.name})` : ''}
            </div>
            {skills.length === 0 ? (
              <div className="text-[10px] text-gray-500 italic">进入 Boss 战后显示可触发技能</div>
            ) : (
              <div className="grid grid-cols-2 gap-1">
                {skills.map((skill) => (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => sendCmd({ kind: 'TRIGGER_BOSS_SKILL', skillId: skill.id })}
                    title={skill.description}
                    className="px-2 py-1 rounded bg-indigo-950/70 hover:bg-indigo-800/70 border border-indigo-400/40 text-indigo-100 text-left truncate font-semibold cursor-pointer"
                  >
                    ⚡ {skill.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 副本测试辅助 */}
          <div className="space-y-1 pt-1 border-t border-white/10">
            <div className="text-[10px] font-bold text-amber-300/90">副本测试快捷</div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'RESET_COOLDOWNS' })}
                className="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
              >
                🔄 重置全部 CD
              </button>
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'CLEAR_GROUND_HAZARDS' })}
                className="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
              >
                🧹 清地面危险区
              </button>
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'FAST_FORWARD_10S' })}
                className="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-600/60 text-slate-200 cursor-pointer"
              >
                ⏩ 机制推进 +10s
              </button>
              <button
                type="button"
                onClick={() => sendCmd({ kind: 'ADD_MAZE_TIME_600S' })}
                className="px-2 py-1 rounded bg-teal-900/60 hover:bg-teal-800 border border-teal-500/50 text-teal-100 font-semibold cursor-pointer"
              >
                ⏱️ 迷宫 +600s
              </button>
              <div className="col-span-2 flex items-center gap-1 bg-purple-950/50 border border-purple-400/40 rounded px-1.5 py-1">
                <select
                  value={selectedWildMob}
                  onChange={(e) => setSelectedWildMob(e.target.value)}
                  title="选择当前副本支持的野怪类型"
                  className="flex-1 min-w-0 bg-slate-900/90 border border-purple-500/40 rounded px-1 py-0.5 text-[10px] text-purple-100 outline-none cursor-pointer"
                >
                  {supportedWildMobs.map((mobName) => (
                    <option key={mobName} value={mobName}>
                      {mobName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    sendCmd({
                      kind: 'SPAWN_WILD_PACK',
                      count: 3 + Math.floor(Math.random() * 3),
                      wildMobName: selectedWildMob || undefined,
                    })
                  }
                  title="召唤 3~5 只所选副本野怪（1/30 Boss 血量、1/10 Boss 普攻）"
                  className="px-2 py-0.5 rounded bg-purple-900/80 hover:bg-purple-700/80 border border-purple-400/50 text-purple-100 font-semibold whitespace-nowrap cursor-pointer"
                >
                  🐺 召唤野怪
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !friendlyInv;
                  setFriendlyInv(next);
                  sendCmd({ kind: 'TOGGLE_FRIENDLY_INVINCIBLE', enabled: next });
                }}
                className={`px-2 py-1 rounded border font-semibold cursor-pointer ${
                  friendlyInv
                    ? 'bg-emerald-700/80 border-emerald-400 text-white shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                    : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/60 text-slate-200'
                }`}
              >
                🛡️ 己方无敌{friendlyInv ? ' (开)' : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !enemyInv;
                  setEnemyInv(next);
                  sendCmd({ kind: 'TOGGLE_ENEMY_INVINCIBLE', enabled: next });
                }}
                className={`px-2 py-1 rounded border font-semibold cursor-pointer ${
                  enemyInv
                    ? 'bg-red-700/80 border-red-400 text-white shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                    : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/60 text-slate-200'
                }`}
              >
                👹 敌方无敌{enemyInv ? ' (开)' : ''}
              </button>
              {runPhase === 'TRAVEL_RECOVERY' && (
                <button
                  type="button"
                  onClick={() => sendCmd({ kind: 'SKIP_TRAVEL' })}
                  className="px-2 py-1 rounded bg-amber-900/60 hover:bg-amber-800 border border-amber-500/50 text-amber-100 font-semibold cursor-pointer"
                >
                  ⏭️ 跳过跑路
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowVfxScaleControls((v) => !v)}
                className={`col-span-2 px-2 py-1 rounded border font-semibold cursor-pointer ${
                  showVfxScaleControls
                    ? 'bg-fuchsia-800/80 border-fuchsia-400 text-fuchsia-100'
                    : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/60 text-slate-200'
                }`}
              >
                {showVfxScaleControls ? '🙈 收起特效比例 (0.1~100x)' : '✨ 特效比例调校 (0.1~100x)'}
              </button>
              <div className="col-span-2 rounded bg-slate-900/80 border border-emerald-500/35 px-2 py-1.5 space-y-1">
                <div className="flex items-center justify-between text-[9.5px]">
                  <span className="text-emerald-300 font-bold">⚡ 性能 ↔ 🎨 画质</span>
                  <span className="font-mono text-amber-200">
                    {graphicsQuality === 0
                      ? '性能拉满 (0)'
                      : graphicsQuality >= 80
                        ? `画质拉满 (${graphicsQuality})`
                        : `画质 ${graphicsQuality}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={graphicsQuality}
                  onChange={(e) => {
                    const next = setGraphicsQuality(Number(e.target.value));
                    setGraphicsQualityState(next);
                  }}
                  className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-1 text-[9px]">
                  <button
                    type="button"
                    onClick={() => setGraphicsQualityState(setGraphicsQuality(0))}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/60 cursor-pointer"
                  >
                    性能拉满
                  </button>
                  <button
                    type="button"
                    onClick={() => setGraphicsQualityState(setGraphicsQuality(50))}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/60 cursor-pointer"
                  >
                    均衡
                  </button>
                  <button
                    type="button"
                    onClick={() => setGraphicsQualityState(setGraphicsQuality(100))}
                    className="px-1.5 py-0.5 rounded bg-emerald-800/80 hover:bg-emerald-700 text-emerald-100 border border-emerald-400/50 cursor-pointer"
                  >
                    画质拉满
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !showCacheStats;
                  setShowCacheStats(next);
                  if (next) {
                    setCacheStatsSnapshot(getAllTieredSpriteCacheStats());
                    setCanvasTelemetry(getCombatCanvasDebugTelemetry());
                    setRingCacheStats(getGeneralRingCacheStats());
                  }
                }}
                className={`col-span-2 px-2 py-1 rounded border font-semibold cursor-pointer ${
                  showCacheStats
                    ? 'bg-cyan-800/80 border-cyan-400 text-cyan-100'
                    : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/60 text-slate-200'
                }`}
              >
                {showCacheStats ? '🙈 隐藏调试信息' : '🛠️ 显示调试信息'}
              </button>
            </div>
            {showVfxScaleControls && (
              <div className="mt-1.5 rounded bg-slate-950/90 border border-fuchsia-500/35 px-2 py-1.5 text-[9.5px] text-fuchsia-100 space-y-1.5">
                <div className="flex items-center justify-between font-bold text-fuchsia-300">
                  <span>特效比例倍率（0.1x ~ 100x）</span>
                  <button
                    type="button"
                    onClick={() => setGmVfxScales(resetGmVfxScaleOverrides())}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-fuchsia-400/40 text-[9px] text-fuchsia-200 cursor-pointer"
                  >
                    重置 1x
                  </button>
                </div>
                {(
                  [
                    ['人物·近战单体', 'playerMeleeSingle'],
                    ['人物·AoE', 'playerMeleeAoe'],
                    ['人物·远程投掷', 'playerRanged'],
                    ['Boss·近战单体', 'bossMeleeSingle'],
                    ['Boss·AoE', 'bossMeleeAoe'],
                    ['Boss·远程投掷', 'bossRanged'],
                    ['怪物·近战单体', 'addMeleeSingle'],
                    ['怪物·AoE', 'addMeleeAoe'],
                    ['怪物·远程投掷', 'addRanged'],
                  ] as Array<[string, keyof GmVfxScaleOverrides]>
                ).map(([label, key]) => (
                  <label key={key} className="flex items-center justify-between gap-1.5">
                    <span className="text-slate-300 truncate w-[86px]">{label}</span>
                    <input
                      type="range"
                      min={-1}
                      max={2}
                      step={0.05}
                      value={Math.log10(Math.max(0.1, gmVfxScales[key]))}
                      onChange={(e) => {
                        const nextVal = Math.pow(10, Number(e.target.value));
                        setGmVfxScales(setGmVfxScaleOverrides({ [key]: nextVal }));
                      }}
                      className="flex-1 accent-fuchsia-400 cursor-pointer"
                    />
                    <input
                      type="number"
                      min={0.1}
                      max={100}
                      step={0.1}
                      value={gmVfxScales[key]}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) {
                          setGmVfxScales(setGmVfxScaleOverrides({ [key]: v }));
                        }
                      }}
                      className="w-12 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-right tabular-nums text-fuchsia-200"
                    />
                  </label>
                ))}
              </div>
            )}
            {showCacheStats && (() => {
              const totalSize =
                cacheStatsSnapshot.character.size +
                cacheStatsSnapshot.boss.size +
                cacheStatsSnapshot.burst.size;
              const totalMax =
                cacheStatsSnapshot.character.maxEntries +
                cacheStatsSnapshot.boss.maxEntries +
                cacheStatsSnapshot.burst.maxEntries;
              const totalHits =
                cacheStatsSnapshot.character.hits +
                cacheStatsSnapshot.boss.hits +
                cacheStatsSnapshot.burst.hits;
              const totalMisses =
                cacheStatsSnapshot.character.misses +
                cacheStatsSnapshot.boss.misses +
                cacheStatsSnapshot.burst.misses;
              const totalReq = totalHits + totalMisses;
              const hitRatePct = totalReq > 0 ? ((totalHits / totalReq) * 100).toFixed(1) : '0.0';
              const totalMismatches =
                cacheStatsSnapshot.character.hashMismatches +
                cacheStatsSnapshot.boss.hashMismatches +
                cacheStatsSnapshot.burst.hashMismatches;
              return (
                <div className="mt-1.5 rounded bg-slate-950/90 border border-cyan-500/35 px-2 py-1.5 text-[10px] text-cyan-100 space-y-1.5 tabular-nums">
                  <div className="flex items-center justify-between font-bold text-amber-300">
                    <span>FPS(5s): {canvasTelemetry.fps}</span>
                    <span>帧均: {canvasTelemetry.frameMs}ms</span>
                    <span>峰值: {canvasTelemetry.maxFrameMs}ms</span>
                    <span>绘制: {canvasTelemetry.renderMs}ms</span>
                  </div>
                  <div className="text-[9px] text-amber-100/90 flex items-center justify-between">
                    <span>光环/地效: {canvasTelemetry.ringsAndGroundMs}ms</span>
                    <span>连线/Buff: {canvasTelemetry.linksAndBuffMs}ms</span>
                    <span>建图: {canvasTelemetry.spriteBuildMs}ms</span>
                    <span>贴图: {canvasTelemetry.spriteDrawMs}ms</span>
                  </div>
                  <div className="text-[9px] text-cyan-200/85 flex items-center justify-between">
                    <span>环/VFX总: {canvasTelemetry.vfxAndRingsMs}ms</span>
                    <span>帧外: {canvasTelemetry.gapOutsideRenderMs}ms</span>
                    <span>RAF间隔: {canvasTelemetry.rafWaitMs}ms</span>
                    <span>逻辑/重绘: {canvasTelemetry.tickAndSyncMs}ms</span>
                  </div>
                  <div className="text-[9px] text-amber-200/85 grid grid-cols-3 gap-x-1 gap-y-0.5">
                    <span>连线: {canvasTelemetry.beamsOnlyMs}ms</span>
                    <span>Buff字: {canvasTelemetry.buffTextOnlyMs}ms</span>
                    <span>血条: {canvasTelemetry.hpBarsOnlyMs}ms</span>
                    <span>像素VFX: {canvasTelemetry.pixelVfxOnlyMs}ms</span>
                    <span>禁锢链: {canvasTelemetry.ccImprisonOnlyMs}ms</span>
                    <span>飘字: {canvasTelemetry.sctMs}ms</span>
                    <span>AI/走位: {canvasTelemetry.aiAndMoveMs}ms</span>
                    <span>精灵/镜头: {canvasTelemetry.spritesAndCamMs}ms</span>
                    <span>针外峰值: {canvasTelemetry.outsideTaskMaxMs ?? 0}ms</span>
                    <span>超16ms: {canvasTelemetry.outsideOver16MsCount ?? 0}</span>
                  </div>
                  <div className="text-[9px] text-cyan-200/80 break-words">
                    针外任务:{' '}
                    {Object.keys(canvasTelemetry.outsideTaskBreakdown || {}).length > 0
                      ? Object.entries(canvasTelemetry.outsideTaskBreakdown || {})
                          .sort((a, b) => Number(b[1]) - Number(a[1]))
                          .slice(0, 6)
                          .map(([k, v]) => `${k}:${v}ms`)
                          .join(' | ')
                      : '无'}
                  </div>
                  <div className="text-[9px] text-slate-200 grid grid-cols-3 gap-x-1 gap-y-0.5">
                    <span>团员: {canvasTelemetry.unitsCount}</span>
                    <span>召唤物: {canvasTelemetry.livingAddsCount}</span>
                    <span>2fps远端: {canvasTelemetry.distant2FpsCount}</span>
                    <span>地效: {canvasTelemetry.groundEffectsCount}</span>
                    <span>像素VFX: {canvasTelemetry.pixelVfxCount}</span>
                    <span>飘字: {canvasTelemetry.floatingTextsCount}</span>
                  </div>
                  <div className="text-[9px] text-indigo-200 flex items-center justify-between border-t border-white/10 pt-1">
                    <span>视角: {canvasTelemetry.viewMode}</span>
                    <span>缩放: {canvasTelemetry.viewZoom}x</span>
                    <span>阶段: {canvasTelemetry.runPhase}</span>
                  </div>
                  <div className="text-[9px] text-indigo-200/90 flex items-center justify-between">
                    <span>
                      视角范围: [{canvasTelemetry.viewZoomMin}, {canvasTelemetry.viewZoomMax}]
                    </span>
                    <span>倍率: {canvasTelemetry.viewZoomRaw}x</span>
                  </div>
                  <div className="text-[9px] text-indigo-200/90 flex items-center justify-between">
                    <span>
                      俯仰(Pitch): {canvasTelemetry.viewPitchDeg}° [{canvasTelemetry.viewPitchMin}°, {canvasTelemetry.viewPitchMax}°]
                    </span>
                  </div>
                  <div className="text-[9px] text-amber-300/95 border-t border-white/10 pt-1 break-words">
                    <span>
                      水晶黄圈次数: {canvasTelemetry.crystalHalfRingDrawCount ?? 0} (
                      {canvasTelemetry.crystalDebugInfo ?? '-'}) | 连线追踪:{" "}
                      {canvasTelemetry.crystalLinkTrace ?? '-'} ({canvasTelemetry.crystalLinkDebugDetail ?? '-'}) | 末次服务端时钟: total=
                      {canvasTelemetry.lastSrvTotalTravelMs ?? '-'}ms | rem=
                      {canvasTelemetry.lastSrvTravelRemainingMs ?? '-'}ms | 阶段=
                      {canvasTelemetry.lastSrvRunPhase ?? '-'} | seq=
                      {canvasTelemetry.lastSrvSeq ?? '-'}
                    </span>
                  </div>
                  <div className="text-[9px] text-emerald-200/95 border-t border-white/10 pt-1 break-words">
                    <span>
                      迷宫小怪:{' '}
                      {canvasTelemetry.mazeMobNames.length > 0
                        ? canvasTelemetry.mazeMobNames.join('、')
                        : '无'}
                    </span>
                  </div>
                  <div className="border-t border-white/10 pt-1 space-y-1">
                    <div className="flex items-center justify-between font-bold">
                      <span>命中率: {hitRatePct}%</span>
                      <span>
                        缓存总数: {totalSize}/{totalMax}
                      </span>
                    </div>
                    <div className="text-[9px] text-slate-300 flex items-center justify-between">
                      <span>角:{cacheStatsSnapshot.character.size}</span>
                      <span>首:{cacheStatsSnapshot.boss.size}</span>
                      <span>爆:{cacheStatsSnapshot.burst.size}</span>
                      <span>
                        环:{ringCacheStats.size}/{ringCacheStats.hits}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {lastFeedback && (
            <div className="text-[10px] text-amber-300/90 bg-amber-950/40 border border-amber-500/25 rounded px-2 py-1 truncate">
              {lastFeedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
