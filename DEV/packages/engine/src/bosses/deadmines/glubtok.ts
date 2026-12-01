import type { BossEncounterModule, BossSkill } from '../core/BossTypes.js';
import type { CombatEngine } from '../../engine/CombatEngine.js';
import type { Unit } from '../../types.js';
import { pickWeightedBossTarget } from '../core/BossTargetPicker.js';

export type GlubtokAiState = {
  glubtokFightMs?: number;
  glubtokPhase?: 'p1' | 'p2';
  glubtokFist?: 'flame' | 'frost';
  glubtokBlossomAcc?: number;
  glubtokFirewallAcc?: number;
  skills?: BossSkill[];
};

function living(engine: CombatEngine): Unit[] {
  return engine.friendlyUnits.filter(u => (u.alive ?? u.isAlive) && (u.hp ?? 0) > 0);
}

export const GlubtokEncounter: BossEncounterModule = {
  id: 'glubtok',
  name: '戈洛克托克',
  dungeonId: 'deadmines',
  tier: '5man',

  createSkills(bossAi: any): BossSkill[] {
    const ai = bossAi as GlubtokAiState;
    return [
      {
        id: 'fists_of_flame',
        name: '火焰之拳',
        castTimeMs: 0,
        cooldownMs: 8000,
        lastCastMs: -2000,
        interruptible: false,
        school: 'FIRE',
        range: 80,
        targetKind: 'MELEE_TARGET',
        description: '火焰之拳；换拳时闪现清仇',
        execute: (boss, engine) => {
          if (ai.glubtokFist === 'frost') return;
          const tank = living(engine).find(u => u.role === 'TANK') || living(engine)[0];
          if (!tank) return;
          engine.dealDamage(boss, tank, 26_000, 'FIRE', false, '火焰之拳');
          // 旁侧溅射
          for (const u of living(engine)) {
            if (u.id === tank.id) continue;
            const dx = (u.position?.x || 0) - (tank.position?.x || 0);
            const dy = (u.position?.y || 0) - (tank.position?.y || 0);
            if (Math.hypot(dx, dy) < 40) {
              engine.dealDamage(boss, u, 12_000, 'FIRE', false, '火焰之拳溅射');
            }
          }
          ai.glubtokFist = 'frost';
          // 闪现：重置仇恨并短距位移
          for (const u of living(engine)) u.threatTable = [];
          engine.threatManager?.resetThreat?.(boss.id);
          if (boss.position) {
            const ang = Math.random() * Math.PI * 2;
            boss.position.x = Math.max(120, Math.min(660, boss.position.x + Math.cos(ang) * 48));
            boss.position.y = Math.max(90, Math.min(280, boss.position.y + Math.sin(ang) * 36));
          }
          engine.effectsManager?.addFloatingText({
            targetId: boss.id,
            text: '🔥→❄️ 换拳闪现！坦克接怪！',
            category: 'STATUS',
            isCrit: true,
          });
        },
      },
      {
        id: 'fists_of_frost',
        name: '冰霜之拳',
        castTimeMs: 0,
        cooldownMs: 8000,
        lastCastMs: -6000,
        interruptible: false,
        school: 'FROST',
        range: 80,
        targetKind: 'MELEE_TARGET',
        description: '冰霜之拳；换拳时闪现清仇',
        execute: (boss, engine) => {
          if (ai.glubtokFist === 'flame') return;
          const tank = living(engine).find(u => u.role === 'TANK') || living(engine)[0];
          if (!tank) return;
          engine.dealDamage(boss, tank, 26_000, 'FROST', false, '冰霜之拳');
          for (const u of living(engine)) {
            if (u.id === tank.id) continue;
            const dx = (u.position?.x || 0) - (tank.position?.x || 0);
            const dy = (u.position?.y || 0) - (tank.position?.y || 0);
            if (Math.hypot(dx, dy) < 40) {
              engine.dealDamage(boss, u, 12_000, 'FROST', false, '冰霜之拳溅射');
            }
          }
          ai.glubtokFist = 'flame';
          for (const u of living(engine)) u.threatTable = [];
          engine.threatManager?.resetThreat?.(boss.id);
          if (boss.position) {
            const ang = Math.random() * Math.PI * 2;
            boss.position.x = Math.max(120, Math.min(660, boss.position.x + Math.cos(ang) * 48));
            boss.position.y = Math.max(90, Math.min(280, boss.position.y + Math.sin(ang) * 36));
          }
          engine.effectsManager?.addFloatingText({
            targetId: boss.id,
            text: '❄️→🔥 换拳闪现！坦克接怪！',
            category: 'STATUS',
            isCrit: true,
          });
        },
      },
    ];
  },

  onTick(deltaMs, boss, engine, bossAiRaw) {
    const ai = bossAiRaw as GlubtokAiState;
    ai.glubtokFightMs = (ai.glubtokFightMs || 0) + deltaMs;
    if (!ai.glubtokFist) ai.glubtokFist = 'flame';
    if (!ai.glubtokPhase) ai.glubtokPhase = 'p1';

    if (ai.glubtokPhase === 'p1' && boss.maxHp > 0 && boss.hp / boss.maxHp <= 0.5) {
      ai.glubtokPhase = 'p2';
      engine.effectsManager?.addFloatingText({
        targetId: boss.id,
        text: '💥 半血！火焰/冰霜花瓣与火墙！',
        category: 'CRIT',
        isCrit: true,
      });
    }

    if (ai.glubtokPhase === 'p2') {
      ai.glubtokBlossomAcc = (ai.glubtokBlossomAcc || 0) + deltaMs;
      if ((ai.glubtokBlossomAcc || 0) >= 5000) {
        ai.glubtokBlossomAcc = 0;
        const fri = living(engine);
        const t = pickWeightedBossTarget(fri);
        const pos = t?.position || boss.position || { x: 400, y: 200 };
        const isFire = Math.random() < 0.5;
        engine.effectsManager?.addGroundEffect({
          kind: 'DAMAGE_ZONE',
          spellId: isFire ? 'fire_blossom' : 'frost_blossom',
          ownerId: boss.id,
          x: pos.x,
          y: pos.y,
          radius: 45,
          colorHex: isFire ? '#F97316' : '#7DD3FC',
          remainingMs: 6000,
          tickIntervalMs: 1000,
          tickValue: 9000,
        });
      }

      ai.glubtokFirewallAcc = (ai.glubtokFirewallAcc || 0) + deltaMs;
      if ((ai.glubtokFirewallAcc || 0) >= 8000) {
        ai.glubtokFirewallAcc = 0;
        engine.emitDbmAlert?.({
          title: '火焰壁垒出现',
          advice: '绕圈移动，避开火墙',
          voiceText: '躲避火墙',
          replaceKey: 'glubtok_firewall',
          severity: 'WARN',
          spellId: 'glubtok_firewall',
          bossId: boss.id,
          source: 'ENCOUNTER',
        });
        const bPos = boss.position || { x: 500, y: 200 };
        // 火墙：生成可观测、可躲避的地面火焰区域（环绕 Boss 约 85px 半径的 4 个节点）
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + ((ai.glubtokFightMs || 0) / 8000) * 0.7;
          engine.effectsManager?.addGroundEffect({
            kind: 'DAMAGE_ZONE',
            spellId: 'glubtok_firewall',
            ownerId: boss.id,
            x: bPos.x + Math.cos(ang) * 85,
            y: bPos.y + Math.sin(ang) * 85,
            radius: 32,
            colorHex: '#EF4444',
            remainingMs: 3500,
            tickIntervalMs: 1000,
            tickValue: 12_000,
          });
        }
        engine.effectsManager?.addFloatingText({
          targetId: boss.id,
          text: '🔥 火墙！绕圈移动，勿穿墙！',
          category: 'STATUS',
          isCrit: true,
        });
      }
    }
  },
};
