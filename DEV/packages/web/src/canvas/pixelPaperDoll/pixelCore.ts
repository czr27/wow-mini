import { facingPoseFromRad, type FacingPose } from '../facingOctant';
import { recordSpriteCacheTiming } from '../CombatCanvas.js';
import { resolveGraphicsQualitySpec } from '../../config/graphicsQualityConfig.js';

export type PixelAction = 'idle' | 'move' | 'cast' | 'hit';

export interface PixelLayerFlags {
  shadow: boolean;
  ring: boolean;
  cloak: boolean;
  body: boolean;
  head: boolean;
  weapon: boolean;
}

export const DEFAULT_PIXEL_LAYERS: PixelLayerFlags = {
  shadow: true,
  ring: true,
  cloak: true,
  body: true,
  head: true,
  weapon: true,
};

export interface PixelBuffer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  px: (x: number, y: number, c: string) => void;
  rect: (x: number, y: number, rw: number, rh: number, c: string) => void;
  hline: (x1: number, x2: number, y: number, c: string) => void;
  ellipse: (cx: number, cy: number, rx: number, ry: number, c: string) => void;
  line: (x0: number, y0: number, x1: number, y1: number, c: string, thick?: number) => void;
}

/** 确定性模型特征哈希（FNV-1a 32-bit -> 8 位十六进制），缓存命中前必须严格比对 modelHash */
export function hashModelSpec(spec: unknown): string {
  const raw = JSON.stringify(spec);
  let h = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export interface HashedSpriteEntry<T> {
  modelHash: string;
  value: T;
}

/** 带严格 modelHash 校验的 LRU 精灵缓存 */
export class HashedSpriteCache<T> {
  private readonly store = new Map<string, HashedSpriteEntry<T>>();
  private readonly maxEntries: number;
  private hits = 0;
  private misses = 0;
  private hashMismatches = 0;

  constructor(maxEntries = 320) {
    this.maxEntries = maxEntries;
  }

  getOrCreate(cacheKey: string, modelHash: string, create: () => T): T {
    const existing = this.store.get(cacheKey);
    if (existing) {
      if (existing.modelHash === modelHash) {
        this.hits++;
        this.store.delete(cacheKey);
        this.store.set(cacheKey, existing);
        return existing.value;
      }
      // 模型特征/版本 hash 不匹配：作废旧缓存并重建
      this.hashMismatches++;
      this.store.delete(cacheKey);
    }
    this.misses++;
    const value = create();
    this.store.set(cacheKey, { modelHash, value });
    if (this.store.size > this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    return value;
  }

  clear(): void {
    this.store.clear();
  }

  getStats() {
    return {
      size: this.store.size,
      maxEntries: this.maxEntries,
      hits: this.hits,
      misses: this.misses,
      hashMismatches: this.hashMismatches,
    };
  }
}

export const DEFAULT_BUCKET_MS = 100;
export const DEFAULT_YAW_BUCKETS = 16;

/** 将连续弧度角量化为离散朝向桶（默认 32 桶） */
export function computeYawBucket(rad: number, yawBuckets = DEFAULT_YAW_BUCKETS): number {
  const normalized = (((rad + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.round((normalized / (Math.PI * 2)) * yawBuckets) % yawBuckets;
}

/** 将连续时间毫秒量化为离散动画时间桶（默认 100ms 一桶） */
export function computeAnimBucket(
  timeMs: number,
  bucketMs = DEFAULT_BUCKET_MS,
  bucketCount = 16
): number {
  const safeBucketMs = Math.max(20, bucketMs);
  const idx = Math.floor(Math.max(0, timeMs) / safeBucketMs);
  return ((idx % bucketCount) + bucketCount) % bucketCount;
}

export interface BucketedSpriteDisplayOpts {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  width: number;
  height: number;
  scale: number;
  /** 相对 (cx, cy) 的垂直像素偏移（如 -4 对齐纸娃娃微调） */
  offsetY?: number;
  /** 锚点模式：默认 'center'（以画布中心对齐），'bottom-center' 表示以画布底部中间对齐 (cx, cy) */
  anchor?: 'center' | 'bottom-center';
  /** 缓存命名空间前缀（区分职业 / 首领 / 小怪 / 道具） */
  namespace: string;
  /** 模型唯一标识与版本/特征签名 */
  modelId: string;
  modelVersion: string;
  /** 额外影响像素外观的参数（如 action、layerMask、hitting、extraSpec） */
  variantKey: string;
  yawBucket: number;
  animBucket: number;
  /** 离散分桶后的代表时间毫秒，供纯像素绘制函数使用 */
  bucketTimeMs: number;
  /** 自定义缓存实例；未传则自动使用全局共享缓存，供引擎/玩家直接调用自动存缓存 */
  cache?: HashedSpriteCache<HTMLCanvasElement>;
  /** 仅在缓存未命中或 modelHash 不匹配时执行的离屏像素构建函数 */
  buildSprite: (bucketTimeMs: number) => HTMLCanvasElement;
}

export type SpriteCacheTier = 'character' | 'boss' | 'burst';

export const TIERED_SPRITE_CACHE_CAPS: Record<SpriteCacheTier, number> = {
  /** 常驻团员/职业纸娃娃（20人团本 × 10职业 × 多动作/朝向桶） */
  character: 1536,
  /** 首领模型（高细节/施法/受击/动作帧） */
  boss: 768,
  /** 召唤物/机制Add/场景Prop（技能爆发阶段高频生成，独立隔离避免挤占角色与Boss缓存） */
  burst: 1536,
};

/** 导出给外部查看或统一清理各分层缓存（默认保留兼容别名 sharedPaperDollSpriteCache） */
export const tieredSpriteCaches: Record<SpriteCacheTier, HashedSpriteCache<HTMLCanvasElement>> = {
  character: new HashedSpriteCache<HTMLCanvasElement>(TIERED_SPRITE_CACHE_CAPS.character),
  boss: new HashedSpriteCache<HTMLCanvasElement>(TIERED_SPRITE_CACHE_CAPS.boss),
  burst: new HashedSpriteCache<HTMLCanvasElement>(TIERED_SPRITE_CACHE_CAPS.burst),
};

export function resolveSpriteCacheTier(namespace: string): SpriteCacheTier {
  if (namespace === 'wow_class') return 'character';
  if (namespace.endsWith('_boss')) return 'boss';
  return 'burst';
}

export function getSpriteCacheForNamespace(
  namespace: string
): HashedSpriteCache<HTMLCanvasElement> {
  return tieredSpriteCaches[resolveSpriteCacheTier(namespace)];
}

export function clearAllTieredSpriteCaches(): void {
  tieredSpriteCaches.character.clear();
  tieredSpriteCaches.boss.clear();
  tieredSpriteCaches.burst.clear();
}

export function getAllTieredSpriteCacheStats() {
  return {
    character: tieredSpriteCaches.character.getStats(),
    boss: tieredSpriteCaches.boss.getStats(),
    burst: tieredSpriteCaches.burst.getStats(),
  };
}

/** 全局共享离屏精灵缓存（指向 character 分层，保持向后兼容） */
export const sharedPaperDollSpriteCache = tieredSpriteCaches.character;

export interface SpriteDrawCaptureInfo {
  sprite: HTMLCanvasElement;
  spriteW: number;
  spriteH: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  ctx: CanvasRenderingContext2D;
}

let activeSpriteDrawCapture: ((info: SpriteDrawCaptureInfo) => void) | null = null;

/** 在绘制单位纸娃娃期间注册轻量回调，记录屏幕空间矩形与离屏精灵以供像素透明穿透点选 */
export function setActiveSpriteDrawCapture(
  fn: ((info: SpriteDrawCaptureInfo) => void) | null
): void {
  activeSpriteDrawCapture = fn;
}

/**
 * 通用离散分桶缓存显示函数：
 * 1. 基于模型版本、模型 ID、变体特征与离散朝向/时间桶生成 modelHash；
 * 2. 严格校验缓存条目的 modelHash 是否一致，仅在匹配时直接复用离屏 Canvas；
 * 3. 未命中或 hash 失配时重新构建并自动写入缓存，随后将像素精灵绘制到目标 ctx。
 */
export function displayBucketedSprite(opts: BucketedSpriteDisplayOpts): HTMLCanvasElement {
  const cache = opts.cache ?? getSpriteCacheForNamespace(opts.namespace);
  const cacheKey = `${opts.namespace}|${opts.modelId}|${opts.variantKey}|y${opts.yawBucket}|a${opts.animBucket}`;
  // 轻量确定性版本签名，避免每帧 JSON.stringify 分配
  const modelHash = `${opts.modelVersion}|${opts.width}x${opts.height}`;

  const buildStartPerf = performance.now();
  const sprite = cache.getOrCreate(cacheKey, modelHash, () =>
    opts.buildSprite(opts.bucketTimeMs)
  );
  const afterBuildPerf = performance.now();

  const isDrawableSprite =
    typeof HTMLCanvasElement !== 'undefined' && sprite instanceof HTMLCanvasElement;
  if (!isDrawableSprite) {
    recordSpriteCacheTiming(Math.max(0, afterBuildPerf - buildStartPerf), 0);
    return sprite;
  }

  // 保留亚像素浮点定位，避免视角缩放跟随移动时精灵相对地形按整像素跳动抽搐
  const dw = opts.width * opts.scale;
  const dh = opts.height * opts.scale;
  const dx = opts.cx - dw / 2;
  const baseDy = opts.anchor === 'bottom-center' ? opts.cy - dh : opts.cy - dh / 2;
  const dy = baseDy + (opts.offsetY ?? 0);

  opts.ctx.save();
  const qSpec = resolveGraphicsQualitySpec();
  if (
    opts.namespace.endsWith('_prop') ||
    opts.namespace === 'wow_class' ||
    (qSpec.characterCrispDownscale && opts.scale < 1)
  ) {
    opts.ctx.imageSmoothingEnabled = true;
    opts.ctx.imageSmoothingQuality = opts.namespace.endsWith('_prop') ? 'medium' : 'high';
  } else {
    opts.ctx.imageSmoothingEnabled = false;
  }
  opts.ctx.drawImage(sprite, 0, 0, opts.width, opts.height, dx, dy, dw, dh);
  if (activeSpriteDrawCapture) {
    activeSpriteDrawCapture({
      sprite,
      spriteW: opts.width,
      spriteH: opts.height,
      dx,
      dy,
      dw,
      dh,
      ctx: opts.ctx,
    });
  }
  opts.ctx.restore();
  const afterDrawPerf = performance.now();
  recordSpriteCacheTiming(
    Math.max(0, afterBuildPerf - buildStartPerf),
    Math.max(0, afterDrawPerf - afterBuildPerf)
  );
  return sprite;
}

export function normAngle(a: number): number {
  let r = a;
  while (r < -Math.PI) r += Math.PI * 2;
  while (r >= Math.PI) r -= Math.PI * 2;
  return r;
}

/** 最短弧平滑转向（与游戏朝向过渡一致） */
export function stepFacingRad(cur: number, target: number, maxStep: number): number {
  const diff = normAngle(target - cur);
  if (Math.abs(diff) <= maxStep) return normAngle(target);
  return normAngle(cur + Math.sign(diff) * maxStep);
}

export function makePixBuf(w: number, h: number): PixelBuffer {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, c: string) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= w || iy >= h) return;
    ctx.fillStyle = c;
    ctx.fillRect(ix, iy, 1, 1);
  };

  const rect = (x: number, y: number, rw: number, rh: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(rw), Math.round(rh));
  };

  const hline = (x1: number, x2: number, y: number, c: string) => {
    const a = Math.round(Math.min(x1, x2));
    const b = Math.round(Math.max(x1, x2));
    ctx.fillStyle = c;
    ctx.fillRect(a, Math.round(y), b - a + 1, 1);
  };

  const ellipse = (cx: number, cy: number, rx: number, ry: number, c: string) => {
    ctx.fillStyle = c;
    const rxs = Math.max(0.5, rx);
    const rys = Math.max(0.5, ry);
    const rx2 = rxs * rxs;
    const ry2 = rys * rys;
    const minY = Math.max(0, Math.floor(cy - rys));
    const maxY = Math.min(h - 1, Math.ceil(cy + rys));
    for (let iy = minY; iy <= maxY; iy++) {
      const dy = iy - cy;
      const dyNorm2 = (dy * dy) / ry2;
      if (dyNorm2 > 1.0) continue;
      const spanX = rxs * Math.sqrt(Math.max(0, 1.0 - dyNorm2));
      const startX = Math.max(0, Math.ceil(cx - spanX));
      const endX = Math.min(w - 1, Math.floor(cx + spanX));
      if (endX >= startX) {
        ctx.fillRect(startX, iy, endX - startX + 1, 1);
      }
    }
  };

  const line = (x0: number, y0: number, x1: number, y1: number, c: string, thick = 1) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    ctx.fillStyle = c;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(x0 + (x1 - x0) * t);
      const y = Math.round(y0 + (y1 - y0) * t);
      ctx.fillRect(x, y, thick, thick);
    }
  };

  return { canvas, ctx, px, rect, hline, ellipse, line };
}

/** 方案一标志性 1px 深色外描边，保证多人混战中轮廓锐利清晰 */
export function applyPixelOutline(src: HTMLCanvasElement, outlineColor: string): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const sctx = src.getContext('2d', { willReadFrequently: true })!;
  const imgData = sctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;

  const outImg = octx.createImageData(w, h);
  const odata = outImg.data;
  odata.set(data);

  const hex = outlineColor.replace('#', '');
  const or = parseInt(hex.slice(0, 2), 16) || 11;
  const og = parseInt(hex.slice(2, 4), 16) || 14;
  const ob = parseInt(hex.slice(4, 6), 16) || 20;

  const rowStride = w * 4;
  for (let y = 0; y < h; y++) {
    const rowOff = y * rowStride;
    for (let x = 0; x < w; x++) {
      const idx = rowOff + x * 4;
      if (data[idx + 3] > 28) continue;
      if (
        (x > 0 && data[idx - 1] > 28) ||
        (x + 1 < w && data[idx + 7] > 28) ||
        (y > 0 && data[idx - rowStride + 3] > 28) ||
        (y + 1 < h && data[idx + rowStride + 3] > 28)
      ) {
        odata[idx] = or;
        odata[idx + 1] = og;
        odata[idx + 2] = ob;
        odata[idx + 3] = 255;
      }
    }
  }
  octx.putImageData(outImg, 0, 0);
  return out;
}

export function drawFacingRing2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rad: number,
  color: string,
  isBoss: boolean,
  casting: boolean,
  timeMs: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = isBoss ? 2.4 : 1.8;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  const coneSpan = isBoss ? 0.55 : 0.42;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  for (let i = 0; i <= 14; i++) {
    const a = rad - coneSpan / 2 + (coneSpan * i) / 14;
    ctx.lineTo(cx + Math.cos(a) * rx * 1.45, cy + Math.sin(a) * ry * 1.45);
  }
  ctx.closePath();
  ctx.fill();

  const ax = cx + Math.cos(rad) * (rx + 5);
  const ay = cy + Math.sin(rad) * (ry + 3.5);
  const perpX = -Math.sin(rad);
  const perpY = Math.cos(rad);
  const tipX = cx + Math.cos(rad) * (rx + 12);
  const tipY = cy + Math.sin(rad) * (ry + 8.5);
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(ax + perpX * 4, ay + perpY * 2.8);
  ctx.lineTo(ax - perpX * 4, ay - perpY * 2.8);
  ctx.closePath();
  ctx.fill();

  if (casting) {
    const p = (timeMs % 1100) / 1100;
    ctx.strokeStyle = color;
    ctx.globalAlpha = (1 - p) * 0.75;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * (0.85 + p * 0.7), ry * (0.85 + p * 0.7), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function getContinuousPose(rad: number): {
  pose: FacingPose;
  cos: number;
  sin: number;
  isBack: boolean;
  wpnFront: boolean;
  cloakFront: boolean;
} {
  const pose = facingPoseFromRad(rad, true);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    pose,
    cos,
    sin,
    isBack: sin < -0.1,
    wpnFront: sin >= -0.25,
    cloakFront: sin < -0.18,
  };
}
