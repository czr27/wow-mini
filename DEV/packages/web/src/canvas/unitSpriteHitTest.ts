/**
 * Paper-doll sprite pixel-alpha hit-testing for map click selection.
 *
 * Walks rendered unit sprites in front-to-back view depth order (largest depth first).
 * If a click lands on a transparent pixel of a front unit's paper doll, it skips that unit
 * and continues picking units behind it in view order.
 */

export interface RenderedUnitHitRecord {
  unitId: string;
  depth: number;
  screenX: number;
  screenY: number;
  screenW: number;
  screenH: number;
  sprite: HTMLCanvasElement;
  spriteW: number;
  spriteH: number;
}

export const DEFAULT_SPRITE_HIT_ALPHA_THRESHOLD = 24;

const spriteAlphaDataCache = new WeakMap<HTMLCanvasElement, Uint8ClampedArray | null>();

export function getSpriteAlphaData(
  sprite: HTMLCanvasElement,
  width: number,
  height: number
): Uint8ClampedArray | null {
  if (spriteAlphaDataCache.has(sprite)) {
    return spriteAlphaDataCache.get(sprite) ?? null;
  }
  try {
    const ctx = sprite.getContext('2d', { willReadFrequently: true }) ?? sprite.getContext('2d');
    if (!ctx) {
      spriteAlphaDataCache.set(sprite, null);
      return null;
    }
    const data = ctx.getImageData(0, 0, width, height).data;
    spriteAlphaDataCache.set(sprite, data);
    return data;
  } catch {
    spriteAlphaDataCache.set(sprite, null);
    return null;
  }
}

export function sampleSpritePixelAlpha(
  sprite: HTMLCanvasElement,
  spriteW: number,
  spriteH: number,
  px: number,
  py: number
): number {
  if (px < 0 || py < 0 || px >= spriteW || py >= spriteH) return 0;
  const data = getSpriteAlphaData(sprite, spriteW, spriteH);
  if (!data) return 255;
  const idx = (py * spriteW + px) * 4 + 3;
  return data[idx] ?? 0;
}

export interface PickUnitAlphaOpts {
  alphaThreshold?: number;
  /** Optional custom alpha reader for pure unit tests (defaults to canvas ImageData lookup). */
  readAlpha?: (record: RenderedUnitHitRecord, px: number, py: number) => number;
  /** Optional filter to exclude non-selectable unit ids (e.g. totems). */
  canSelect?: (unitId: string) => boolean;
}

/**
 * Pick the frontmost unit whose paper-doll sprite has an opaque pixel at (clickScreenX, clickScreenY).
 * Transparent pixels on front units pass through to units behind them in view depth order.
 */
export function pickUnitBySpriteAlpha(
  records: readonly RenderedUnitHitRecord[],
  clickScreenX: number,
  clickScreenY: number,
  opts?: PickUnitAlphaOpts
): string | null {
  if (!records.length) return null;
  const threshold = opts?.alphaThreshold ?? DEFAULT_SPRITE_HIT_ALPHA_THRESHOLD;
  const readAlpha =
    opts?.readAlpha ??
    ((rec, px, py) => sampleSpritePixelAlpha(rec.sprite, rec.spriteW, rec.spriteH, px, py));

  // Front-to-back order: larger viewDepthKey = closer to camera = rendered on top
  const ordered = [...records].sort((a, b) => b.depth - a.depth);
  for (const rec of ordered) {
    if (opts?.canSelect && !opts.canSelect(rec.unitId)) continue;
    if (rec.screenW <= 0 || rec.screenH <= 0 || rec.spriteW <= 0 || rec.spriteH <= 0) continue;
    if (
      clickScreenX < rec.screenX ||
      clickScreenX >= rec.screenX + rec.screenW ||
      clickScreenY < rec.screenY ||
      clickScreenY >= rec.screenY + rec.screenH
    ) {
      continue;
    }
    const u = (clickScreenX - rec.screenX) / rec.screenW;
    const v = (clickScreenY - rec.screenY) / rec.screenH;
    const px = Math.max(0, Math.min(rec.spriteW - 1, Math.floor(u * rec.spriteW)));
    const py = Math.max(0, Math.min(rec.spriteH - 1, Math.floor(v * rec.spriteH)));
    const alpha = readAlpha(rec, px, py);
    if (alpha >= threshold) {
      return rec.unitId;
    }
  }
  return null;
}

/**
 * Shared foot-center Y offset (in local model coordinates before scene scale) for paper-doll models,
 * so ground shadow and selection ring center align strictly with the middle of the unit's feet.
 */
export function resolveClassFootCenterOffsetY(opts: {
  isPet?: boolean;
  isPlayer?: boolean;
  pixelScale?: number;
}): number {
  const pixelScale = opts.pixelScale ?? 1;
  if (opts.isPet) {
    // common_pet: 64x76 (center Y=38), feet at Y=68, offsetY = -4*(s/1.45)
    const s = 0.78 * pixelScale;
    return (30 - 4 / 1.45) * s;
  }
  // wow_class: 64x80 (center Y=40), feet at Y=71, offsetY = -4*(s/1.5)
  const s = (opts.isPlayer ? 1.05 : 0.96) * pixelScale;
  return (31 - 4 / 1.5) * s;
}

/** Boss 88x104 (center Y=52), feet at Y=94, offsetY = -4, sprite scale = 1.05 -> 40.1px. */
export function resolveBossFootCenterOffsetY(spriteScale = 1.05): number {
  return 42 * spriteScale - 4;
}

/** Add / Trash Mob 64x76 (center Y=38), feet at Y=66 -> +28 * spriteScale below sprite draw center. */
export function resolveAddFootCenterOffsetY(spriteScale: number, spriteDrawOffsetY: number): number {
  return spriteDrawOffsetY + 28 * spriteScale;
}
