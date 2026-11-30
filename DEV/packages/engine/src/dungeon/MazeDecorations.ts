import type { MazeLayout } from './MazeGenerator.js';

export type MazeCandleFacing = 'N' | 'S' | 'E' | 'W';

export interface MazeCandlePlacement {
  x: number;
  y: number;
  wallCol: number;
  wallRow: number;
  pathCol: number;
  pathRow: number;
  /** Direction from the wall toward the corridor floor */
  facing: MazeCandleFacing;
  corridorKind: 'H' | 'V';
  corridorId: number;
  pairIndex: number;
}

export type MazeDecorPropKey =
  | 'sfk_torch_pillar'
  | 'sm_banner_brazier'
  | 'sh_burning_alley'
  | 'sh_necrotic_rune'
  | 'zg_cauldron_frost'
  | 'zg_cauldron_fire'
  | 'zg_cauldron_toxic'
  | 'ds_pillar'
  | 'ds_resonance_crystal'
  | 'ds_scorched_pit'
  | 'maze_void_torch'
  | 'maze_mine_barrel';

export interface MazeDecorPlacement {
  x: number;
  y: number;
  col: number;
  row: number;
  propKey: MazeDecorPropKey;
  /** Base screen-space scale before zoom compensation */
  screenScale: number;
  anchor: 'center' | 'bottom-center';
}

interface CorridorRun {
  kind: 'H' | 'V';
  fixed: number;
  start: number;
  end: number;
  length: number;
}

function isPathCell(grid: number[], cols: number, rows: number, c: number, r: number): boolean {
  return c >= 0 && r >= 0 && c < cols && r < rows && !!grid[r * cols + c];
}

function isWallCell(grid: number[], cols: number, rows: number, c: number, r: number): boolean {
  return c >= 0 && r >= 0 && c < cols && r < rows && !grid[r * cols + c];
}

function extractCorridors(grid: number[], cols: number, rows: number): CorridorRun[] {
  const runs: CorridorRun[] = [];

  // Horizontal corridors within interior [1..cols-2]
  for (let r = 1; r < rows - 1; r++) {
    let c = 1;
    while (c < cols - 1) {
      if (!isPathCell(grid, cols, rows, c, r)) {
        c++;
        continue;
      }
      const start = c;
      while (c < cols - 1 && isPathCell(grid, cols, rows, c, r)) {
        c++;
      }
      const end = c - 1;
      const length = end - start + 1;
      if (length >= 3) {
        runs.push({ kind: 'H', fixed: r, start, end, length });
      }
    }
  }

  // Vertical corridors within interior [1..rows-2]
  for (let c = 1; c < cols - 1; c++) {
    let r = 1;
    while (r < rows - 1) {
      if (!isPathCell(grid, cols, rows, c, r)) {
        r++;
        continue;
      }
      const start = r;
      while (r < rows - 1 && isPathCell(grid, cols, rows, c, r)) {
        r++;
      }
      const end = r - 1;
      const length = end - start + 1;
      if (length >= 3) {
        runs.push({ kind: 'V', fixed: c, start, end, length });
      }
    }
  }

  return runs;
}

function pickEvenlySpaced<T>(items: T[], count: number): T[] {
  if (items.length === 0 || count <= 0) return [];
  const targetCount = Math.min(count, items.length);
  if (targetCount === 1) {
    return [items[Math.floor((items.length - 1) / 2)]];
  }
  const pickedIndices: number[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < targetCount; i++) {
    const idx = Math.round((i / (targetCount - 1)) * (items.length - 1));
    if (!seen.has(idx)) {
      seen.add(idx);
      pickedIndices.push(idx);
    }
  }
  if (pickedIndices.length < targetCount) {
    for (let idx = 0; idx < items.length && pickedIndices.length < targetCount; idx++) {
      if (!seen.has(idx)) {
        seen.add(idx);
        pickedIndices.push(idx);
      }
    }
    pickedIndices.sort((a, b) => a - b);
  }
  return pickedIndices.map((idx) => items[idx]);
}

/**
 * 确定性地围绕迷宫墙壁布置蜡烛：
 * - 每一个过道至少放一对（左右或上下相对的墙壁各一盏）
 * - 较长的过道按长度均匀增加配对数量
 * - 严禁随机放置
 */
export function collectMazeCorridorCandles(
  layout: MazeLayout,
  opts?: { tier?: '5man' | '20man' }
): MazeCandlePlacement[] {
  const { cols, rows, cellSize: cs, originX, originY, grid } = layout;
  const entC = layout.entrance?.col ?? 1;
  const entR = layout.entrance?.row ?? 1;
  const exC = layout.exit?.col ?? cols - 2;
  const exR = layout.exit?.row ?? rows - 2;
  const is20Man = opts?.tier === '20man';

  const runs = extractCorridors(grid, cols, rows);
  const placements: MazeCandlePlacement[] = [];
  const usedSlots = new Set<string>();

  const nearPortal = (c: number, r: number) =>
    Math.hypot(c - entC, r - entR) < 1.2 || Math.hypot(c - exC, r - exR) < 1.2;

  const pairStep = is20Man ? 5 : 4;
  // Sit tightly along the inner wall face so candles hug the wall without intruding into the walkway
  const wallFaceInset = 0.02 * cs;

  const isTooCloseToExisting = (x: number, y: number, minDistPx: number) =>
    placements.some((p) => Math.hypot(p.x - x, p.y - y) < minDistPx);

  const addCandle = (
    wallCol: number,
    wallRow: number,
    pathCol: number,
    pathRow: number,
    facing: MazeCandleFacing,
    x: number,
    y: number,
    corridorKind: 'H' | 'V',
    corridorId: number,
    pairIndex: number
  ) => {
    const key = `${wallCol},${wallRow},${facing}`;
    if (usedSlots.has(key)) return;
    usedSlots.add(key);
    placements.push({
      x,
      y,
      wallCol,
      wallRow,
      pathCol,
      pathRow,
      facing,
      corridorKind,
      corridorId,
      pairIndex,
    });
  };

  runs.forEach((run, corridorId) => {
    const pairCap =
      run.length <= (is20Man ? 5 : 4)
        ? 1
        : 1 + Math.floor((run.length - 2) / pairStep);

    if (run.kind === 'H') {
      const r = run.fixed;
      const pairedAll: number[] = [];
      const singleAll: number[] = [];
      for (let c = run.start; c <= run.end; c++) {
        const hasTop = isWallCell(grid, cols, rows, c, r - 1);
        const hasBot = isWallCell(grid, cols, rows, c, r + 1);
        if (hasTop && hasBot) pairedAll.push(c);
        else if (hasTop || hasBot) singleAll.push(c);
      }
      const pairedFiltered = pairedAll.filter((c) => !nearPortal(c, r));
      const basePool =
        pairedFiltered.length > 0
          ? pairedFiltered
          : pairedAll.length > 0
            ? pairedAll
            : singleAll.filter((c) => !nearPortal(c, r));
      const fallbackPool = basePool.length > 0 ? basePool : singleAll;
      // Prefer columns whose wall faces stay well-spaced from perpendicular corner candles
      const nonCrowdedPool = fallbackPool.filter((c) => {
        const cx = originX + c * cs + cs / 2;
        const yTop = originY + r * cs - wallFaceInset;
        const yBot = originY + (r + 1) * cs + wallFaceInset;
        return !isTooCloseToExisting(cx, yTop, cs * 0.95) && !isTooCloseToExisting(cx, yBot, cs * 0.95);
      });
      const finalPool = nonCrowdedPool.length >= Math.min(pairCap, fallbackPool.length) ? nonCrowdedPool : fallbackPool;
      const chosenCols = pickEvenlySpaced(finalPool, pairCap);

      chosenCols.forEach((c, pairIndex) => {
        const cx = originX + c * cs + cs / 2;
        if (isWallCell(grid, cols, rows, c, r - 1)) {
          addCandle(
            c,
            r - 1,
            c,
            r,
            'S',
            cx,
            originY + r * cs - wallFaceInset,
            'H',
            corridorId,
            pairIndex
          );
        }
        if (isWallCell(grid, cols, rows, c, r + 1)) {
          addCandle(
            c,
            r + 1,
            c,
            r,
            'N',
            cx,
            originY + (r + 1) * cs + wallFaceInset,
            'H',
            corridorId,
            pairIndex
          );
        }
      });
    } else {
      const c = run.fixed;
      const pairedAll: number[] = [];
      const singleAll: number[] = [];
      for (let r = run.start; r <= run.end; r++) {
        const hasLeft = isWallCell(grid, cols, rows, c - 1, r);
        const hasRight = isWallCell(grid, cols, rows, c + 1, r);
        if (hasLeft && hasRight) pairedAll.push(r);
        else if (hasLeft || hasRight) singleAll.push(r);
      }
      const pairedFiltered = pairedAll.filter((r) => !nearPortal(c, r));
      const basePool =
        pairedFiltered.length > 0
          ? pairedFiltered
          : pairedAll.length > 0
            ? pairedAll
            : singleAll.filter((r) => !nearPortal(c, r));
      const fallbackPool = basePool.length > 0 ? basePool : singleAll;
      const nonCrowdedPool = fallbackPool.filter((r) => {
        const cy = originY + r * cs + cs / 2;
        const xLeft = originX + c * cs - wallFaceInset;
        const xRight = originX + (c + 1) * cs + wallFaceInset;
        return !isTooCloseToExisting(xLeft, cy, cs * 0.95) && !isTooCloseToExisting(xRight, cy, cs * 0.95);
      });
      const finalPool = nonCrowdedPool.length >= Math.min(pairCap, fallbackPool.length) ? nonCrowdedPool : fallbackPool;
      const chosenRows = pickEvenlySpaced(finalPool, pairCap);

      chosenRows.forEach((r, pairIndex) => {
        const cy = originY + r * cs + cs / 2;
        if (isWallCell(grid, cols, rows, c - 1, r)) {
          addCandle(
            c - 1,
            r,
            c,
            r,
            'E',
            originX + c * cs - wallFaceInset,
            cy,
            'V',
            corridorId,
            pairIndex
          );
        }
        if (isWallCell(grid, cols, rows, c + 1, r)) {
          addCandle(
            c + 1,
            r,
            c,
            r,
            'W',
            originX + (c + 1) * cs + wallFaceInset,
            cy,
            'V',
            corridorId,
            pairIndex
          );
        }
      });
    }
  });

  return placements;
}

interface DecorPaletteSpec {
  propKey: MazeDecorPropKey;
  screenScale: number;
  anchor: 'center' | 'bottom-center';
  placement: 'deadend' | 'corner' | 'junction_floor';
}

const DUNGEON_DECOR_SPECS: Record<string, DecorPaletteSpec[]> = {
  shadowfang_keep: [
    { propKey: 'sfk_torch_pillar', screenScale: 0.44, anchor: 'bottom-center', placement: 'corner' },
  ],
  deadmines: [
    { propKey: 'maze_mine_barrel', screenScale: 0.46, anchor: 'bottom-center', placement: 'deadend' },
    { propKey: 'maze_mine_barrel', screenScale: 0.42, anchor: 'bottom-center', placement: 'corner' },
  ],
  scarlet_monastery: [
    { propKey: 'sm_banner_brazier', screenScale: 0.44, anchor: 'bottom-center', placement: 'deadend' },
    { propKey: 'sm_banner_brazier', screenScale: 0.42, anchor: 'bottom-center', placement: 'corner' },
  ],
  stratholme: [
    { propKey: 'sh_burning_alley', screenScale: 0.42, anchor: 'bottom-center', placement: 'deadend' },
    { propKey: 'sh_necrotic_rune', screenScale: 0.44, anchor: 'center', placement: 'junction_floor' },
  ],
  zulgurub: [
    { propKey: 'zg_cauldron_toxic', screenScale: 0.40, anchor: 'bottom-center', placement: 'deadend' },
    { propKey: 'zg_cauldron_fire', screenScale: 0.40, anchor: 'bottom-center', placement: 'corner' },
    { propKey: 'zg_cauldron_frost', screenScale: 0.40, anchor: 'bottom-center', placement: 'deadend' },
  ],
  dragon_soul: [
    { propKey: 'ds_pillar', screenScale: 0.44, anchor: 'bottom-center', placement: 'corner' },
    { propKey: 'maze_void_torch', screenScale: 0.46, anchor: 'bottom-center', placement: 'corner' },
    { propKey: 'ds_resonance_crystal', screenScale: 0.42, anchor: 'bottom-center', placement: 'deadend' },
    { propKey: 'ds_scorched_pit', screenScale: 0.36, anchor: 'center', placement: 'deadend' },
  ],
};

/**
 * 筛选并放置少量适合迷宫氛围的已有副本模型（死胡同/宽阔拐角/岔路），
 * 严格避开入口、出口、小怪与墙面蜡烛，保持整体美观不臃肿。
 */
export function collectMazeDecorations(
  layout: MazeLayout,
  candles: MazeCandlePlacement[],
  opts?: { dungeonId?: string; tier?: '5man' | '20man' }
): MazeDecorPlacement[] {
  const dungeonId = opts?.dungeonId ?? layout.dungeonId ?? 'shadowfang_keep';
  const specs = DUNGEON_DECOR_SPECS[dungeonId] ?? DUNGEON_DECOR_SPECS.shadowfang_keep;
  if (!specs || specs.length === 0) return [];

  const { cols, rows, cellSize: cs, originX, originY, grid } = layout;
  const is20Man = opts?.tier === '20man';
  const maxItems = is20Man ? 5 : 4;
  const entX = layout.entrance?.x ?? originX + cs * 1.5;
  const entY = layout.entrance?.y ?? originY + cs * 1.5;
  const exX = layout.exit?.x ?? originX + (cols - 1.5) * cs;
  const exY = layout.exit?.y ?? originY + (rows - 1.5) * cs;

  // Approximate trash spawn world positions to keep decor clear of mobs
  const mobPts: Array<{ x: number; y: number }> = [];
  for (const sp of layout.trashSpawns ?? []) {
    if (typeof sp.worldX === 'number' && typeof sp.worldY === 'number') {
      mobPts.push({ x: sp.worldX, y: sp.worldY });
    } else if (layout.waypoints.length >= 2) {
      const idx = Math.min(
        layout.waypoints.length - 1,
        Math.max(0, Math.round(sp.pathT * (layout.waypoints.length - 1)))
      );
      const wp = layout.waypoints[idx];
      if (wp) mobPts.push({ x: wp.x + sp.offsetX, y: wp.y + sp.offsetY });
    }
  }

  const deadEnds: Array<{ c: number; r: number; x: number; y: number }> = [];
  const corners: Array<{ c: number; r: number; x: number; y: number }> = [];
  const junctionFloors: Array<{ c: number; r: number; x: number; y: number }> = [];

  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (!isPathCell(grid, cols, rows, c, r)) continue;
      const deg =
        (isPathCell(grid, cols, rows, c + 1, r) ? 1 : 0) +
        (isPathCell(grid, cols, rows, c - 1, r) ? 1 : 0) +
        (isPathCell(grid, cols, rows, c, r + 1) ? 1 : 0) +
        (isPathCell(grid, cols, rows, c, r - 1) ? 1 : 0);
      const cx = originX + c * cs + cs / 2;
      const cy = originY + r * cs + cs / 2;

      if (deg === 1) {
        deadEnds.push({ c, r, x: cx, y: cy });
      } else if (deg >= 3) {
        junctionFloors.push({ c, r, x: cx, y: cy });
        // Diagonal wall corners around intersections make great pillar/banner spots without blocking walking center
        for (const [dc, dr] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ] as const) {
          const wc = c + dc;
          const wr = r + dr;
          if (isWallCell(grid, cols, rows, wc, wr)) {
            corners.push({
              c: wc,
              r: wr,
              x: originX + (c + dc * 0.52) * cs + cs / 2,
              y: originY + (r + dr * 0.52) * cs + cs / 2,
            });
          }
        }
      }
    }
  }

  const minPortalDist = Math.max(cs * 2.4, 16);
  const minMobDist = Math.max(cs * 2.0, 14);
  const minCandleDist = Math.max(cs * 0.85, 6);
  const minDecorDist = Math.max(cs * 5.0, 40);

  const isClear = (x: number, y: number, placed: MazeDecorPlacement[]): boolean => {
    if (Math.hypot(x - entX, y - entY) < minPortalDist) return false;
    if (Math.hypot(x - exX, y - exY) < minPortalDist) return false;
    if (mobPts.some((m) => Math.hypot(x - m.x, y - m.y) < minMobDist)) return false;
    if (candles.some((cd) => Math.hypot(x - cd.x, y - cd.y) < minCandleDist)) return false;
    if (placed.some((p) => Math.hypot(x - p.x, y - p.y) < minDecorDist)) return false;
    return true;
  };

  const placed: MazeDecorPlacement[] = [];
  let specIdx = 0;

  // Interleave rounds across available site buckets deterministically for spatial spread
  const poolFor = (kind: DecorPaletteSpec['placement']) =>
    kind === 'deadend' ? deadEnds : kind === 'corner' ? corners : junctionFloors;

  for (let pass = 0; pass < maxItems * 2 && placed.length < maxItems; pass++) {
    const spec = specs[specIdx % specs.length];
    specIdx++;
    const pool = poolFor(spec.placement);
    if (pool.length === 0) continue;
    // Step deterministically across pool using golden ratio fraction for even coverage
    const startIdx = Math.floor((((pass * 0.6180339887) % 1) * pool.length));
    for (let k = 0; k < pool.length; k++) {
      const cand = pool[(startIdx + k) % pool.length];
      if (!isClear(cand.x, cand.y, placed)) continue;
      placed.push({
        x: cand.x,
        y: cand.y,
        col: cand.c,
        row: cand.r,
        propKey: spec.propKey,
        screenScale: spec.screenScale,
        anchor: spec.anchor,
      });
      break;
    }
  }

  return placed;
}
