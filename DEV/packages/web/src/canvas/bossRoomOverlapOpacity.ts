import type { ThreatEntry, Unit } from '@cata-raid-sim/engine';

export interface ThreatSourceLike {
  id: string;
  hp: number;
  isAlive?: boolean;
  alive?: boolean;
  targetId?: string | null;
  threatTable?: ReadonlyArray<ThreatEntry>;
}

export interface BossRoomOverlapCandidate {
  id: string;
  sx: number;
  sy: number;
  depth: number;
  isPlayer?: boolean;
  role?: string;
}

export interface BossRoomOverlapOptions {
  is20Man: boolean;
  localPlayerId?: string | null;
  selectedUnitId?: string | null;
  focusTargetId?: string | null;
  topThreatTargetIds: ReadonlySet<string>;
  overlapW: number;
  overlapH: number;
  /** Minimum number of units guaranteed to stay at full opacity (default: 5). */
  minFullOpacityCount?: number;
}

function isUnitLiving(u: { hp: number; isAlive?: boolean; alive?: boolean } | null | undefined): boolean {
  if (!u) return false;
  return Boolean((u.isAlive ?? u.alive) && u.hp > 0);
}

function resolveTopThreatUnitId(enemy: ThreatSourceLike): string | null {
  if (enemy.targetId) return enemy.targetId;
  const table = enemy.threatTable;
  if (!table || table.length === 0) return null;
  let bestId: string | null = null;
  let bestThreat = -Infinity;
  for (const entry of table) {
    if (entry.amount > bestThreat) {
      bestThreat = entry.amount;
      bestId = entry.sourceUnitId;
    }
  }
  return bestId;
}

/**
 * Collects the top-threat target unit IDs of the living Boss and all living adds.
 */
export function collectLivingThreatTargetIds(
  bossUnit: ThreatSourceLike | null | undefined,
  bossTargetId: string | null | undefined,
  livingAdds: ReadonlyArray<ThreatSourceLike>
): Set<string> {
  const result = new Set<string>();
  if (isUnitLiving(bossUnit)) {
    const topId = bossTargetId || (bossUnit ? resolveTopThreatUnitId(bossUnit) : null);
    if (topId) result.add(topId);
  }
  for (const add of livingAdds) {
    if (!isUnitLiving(add)) continue;
    const topId = resolveTopThreatUnitId(add);
    if (topId) result.add(topId);
  }
  return result;
}

/**
 * In 20-man Boss Room, returns IDs of friendly units occluded/overlapped by a front unit
 * that should be rendered at 80% opacity (0.8), excluding:
 * - local player (self)
 * - TANK role units
 * - selected unit & focus target
 * - top-threat targets of any living Boss or living add
 */
export function resolveBossRoomOverlapDimmedIds(
  candidates: ReadonlyArray<BossRoomOverlapCandidate>,
  opts: BossRoomOverlapOptions
): Set<string> {
  const dimmed = new Set<string>();
  if (!opts.is20Man || candidates.length < 2) return dimmed;

  const sorted = candidates
    .map((c, order) => ({ ...c, order }))
    .sort((a, b) => a.depth - b.depth || a.order - b.order);

  for (let i = 0; i < sorted.length; i++) {
    const back = sorted[i];
    if (
      back.isPlayer ||
      (opts.localPlayerId && back.id === opts.localPlayerId) ||
      back.role === 'TANK' ||
      (opts.selectedUnitId && back.id === opts.selectedUnitId) ||
      (opts.focusTargetId && back.id === opts.focusTargetId) ||
      opts.topThreatTargetIds.has(back.id)
    ) {
      continue;
    }

    for (let j = i + 1; j < sorted.length; j++) {
      const front = sorted[j];
      if (
        Math.abs(back.sx - front.sx) < opts.overlapW &&
        Math.abs(back.sy - front.sy) < opts.overlapH
      ) {
        dimmed.add(back.id);
        break;
      }
    }
  }

  const minFull = Math.max(0, opts.minFullOpacityCount ?? 5);
  if (candidates.length > 0 && candidates.length - dimmed.size < minFull) {
    // Keep the front-most (largest depth) units at full opacity until at least minFull are visible
    for (let i = sorted.length - 1; i >= 0 && candidates.length - dimmed.size < minFull; i--) {
      if (dimmed.has(sorted[i].id)) {
        dimmed.delete(sorted[i].id);
      }
    }
  }

  return dimmed;
}

export function isLivingFriendlyForOverlap(u: Unit): boolean {
  return Boolean((u.isAlive ?? u.alive) && u.hp > 0);
}
