/**
 * 赶路迷宫运行时：调用引擎 Prim 生成器；缺失时向服务器拉取/固化。
 */
import {
  generateMazeLayout,
  getMazeProfile,
  isMazeLayoutViewportCurrent,
  MAZE_CANVAS_LOGICAL_SIZE,
  type MazeLayout,
  type MazeTrashSpawnSpec,
} from '@cata-raid-sim/engine';

const memoryCache = new Map<string, MazeLayout>();

function cacheKey(dungeonId: string, stageIndex: number): string {
  return `${dungeonId}::${stageIndex}`;
}

export function getMazeLayoutSync(
  dungeonId: string,
  stageIndex: number,
  canvasWidth = MAZE_CANVAS_LOGICAL_SIZE.width,
  canvasHeight = MAZE_CANVAS_LOGICAL_SIZE.height
): MazeLayout {
  const key = cacheKey(dungeonId, stageIndex);
  const hit = memoryCache.get(key);
  if (hit && isMazeLayoutViewportCurrent(hit)) return hit;
  if (hit) memoryCache.delete(key);

  const profile = getMazeProfile(dungeonId);
  const layout = generateMazeLayout({
    dungeonId,
    stageIndex,
    profile,
    canvasWidth,
    canvasHeight,
  });
  memoryCache.set(key, layout);
  return layout;
}

/** 异步：优先内存 → 服务器缓存 → 本地生成并 POST 固化 */
export async function ensureMazeLayout(
  dungeonId: string,
  stageIndex: number,
  canvasWidth = MAZE_CANVAS_LOGICAL_SIZE.width,
  canvasHeight = MAZE_CANVAS_LOGICAL_SIZE.height
): Promise<MazeLayout> {
  const key = cacheKey(dungeonId, stageIndex);
  const mem = memoryCache.get(key);
  if (mem && isMazeLayoutViewportCurrent(mem)) return mem;

  try {
    const res = await fetch(`/api/maze-layouts/${encodeURIComponent(dungeonId)}/${stageIndex}`, {
      cache: 'no-cache',
    });
    if (res.ok) {
      const data = (await res.json()) as { layout?: MazeLayout };
      if (data?.layout?.waypoints?.length && isMazeLayoutViewportCurrent(data.layout)) {
        memoryCache.set(key, data.layout);
        return data.layout;
      }
    }
  } catch {
    // offline / server down — generate locally
  }

  const layout = getMazeLayoutSync(dungeonId, stageIndex, canvasWidth, canvasHeight);
  try {
    await fetch(`/api/maze-layouts/${encodeURIComponent(dungeonId)}/${stageIndex}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ layout }),
    });
  } catch {
    // persistence best-effort
  }
  return layout;
}

export function trashSpawnsToMobs(
  spawns: MazeTrashSpawnSpec[],
  getPoint: (dist: number) => { x: number; y: number },
  totalLen: number
): Array<{
  id: string;
  name: string;
  mobModel: string;
  packIndex: number;
  distAlongMaze: number;
  x: number;
  y: number;
  maxHp: number;
  isEncounter: boolean;
  facingRad: number;
}> {
  const nonEncounterIndices = new Set<number>();
  let nonEncSeen = 0;
  spawns.forEach((s, idx) => {
    if (s.isEncounter === false) {
      if (nonEncSeen % 2 === 1) {
        nonEncounterIndices.add(idx);
      }
      nonEncSeen++;
    }
  });

  const filtered = spawns.filter((_, idx) => !nonEncounterIndices.has(idx));
  const packCounts = new Map<number, number>();
  for (const s of filtered) {
    packCounts.set(s.packIndex, (packCounts.get(s.packIndex) ?? 0) + 1);
  }
  const packSeen = new Map<number, number>();

  return filtered.map((s, idx) => {
    const dist = totalLen * s.pathT;
    const onPath = getPoint(dist);
    const useWorld =
      typeof s.worldX === 'number' &&
      typeof s.worldY === 'number' &&
      Number.isFinite(s.worldX) &&
      Number.isFinite(s.worldY);
    const baseX = useWorld ? s.worldX! : onPath.x + s.offsetX;
    const baseY = useWorld ? s.worldY! : onPath.y + s.offsetY;

    const pIdx = packSeen.get(s.packIndex) ?? 0;
    packSeen.set(s.packIndex, pIdx + 1);
    const pTotal = packCounts.get(s.packIndex) ?? 1;
    const spreadAngle =
      pTotal > 1
        ? (pIdx / pTotal) * Math.PI * 2 + ((s.packIndex * 1.15 + idx * 0.45) % (Math.PI * 2))
        : (idx * 2.1) % (Math.PI * 2);
    const isEnc = s.isEncounter !== false;
    const spreadRadius = isEnc
      ? pTotal > 1
        ? 7 + ((pIdx * 3 + idx * 2) % 5)
        : 4
      : pTotal > 1
        ? 3.5 + ((pIdx * 2 + idx) % 3)
        : 2;
    const spreadX = Math.cos(spreadAngle) * spreadRadius;
    const spreadY = Math.sin(spreadAngle) * spreadRadius * 0.82;

    return {
      id: s.id,
      name: s.name,
      mobModel: s.mobModel,
      packIndex: s.packIndex,
      distAlongMaze: dist,
      x: baseX + spreadX,
      y: baseY + spreadY,
      maxHp: s.maxHp,
      isEncounter: s.isEncounter !== false,
      facingRad: typeof s.facingRad === 'number' && Number.isFinite(s.facingRad) ? s.facingRad : Math.random() * Math.PI * 2,
    };
  });
}

export function clearMazeMemoryCache(): void {
  memoryCache.clear();
}
