/**
 * Global Performance <-> Graphics Quality preference (0 = 性能拉满 / 100 = 画质拉满).
 * Shared by System Settings (AuthAndCharacterModal), GM Panel, and CombatCanvas rendering.
 */

export const GRAPHICS_QUALITY_STORAGE_KEY = 'cata_graphics_quality_v1';

export interface GraphicsQualitySpec {
  /** 0 = max performance (coarse baseline), 100 = max quality (fine detail & smooth trails) */
  quality: number;
  normalized: number;
  dprCap: number;
  /** Number of animation progress quantization buckets for VFX (12 at perf-max -> 60 at quality-max) */
  vfxProgressBuckets: number;
  /** Time bucket step in ms for VFX (64ms at perf-max -> 16ms at quality-max) */
  vfxTimeStepMs: number;
  /** 0 = baseline pixel pass, 1 = enhanced rim/shadow detail, 2 = ultra detail + crisp highlights */
  characterDetailLevel: 0 | 1 | 2;
  /** Number of segments used to draw smooth projectile trajectory ribbons (4 -> 24) */
  trajectoryFineSegments: number;
  /** Whether to draw the continuous fine sub-pixel projectile trail ribbon */
  trajectoryGlowPass: boolean;
  /** Whether distant units in 20-man may be throttled to 2fps */
  allowDistant2FpsThrottle: boolean;
}

let activeQuality = (() => {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(GRAPHICS_QUALITY_STORAGE_KEY);
      if (raw !== null) {
        const n = Number(raw);
        if (Number.isFinite(n)) return Math.max(0, Math.min(100, Math.round(n)));
      }
    }
  } catch {
    // ignore
  }
  return 0;
})();

const listeners = new Set<(q: number) => void>();

export function clampGraphicsQuality(q: number): number {
  if (!Number.isFinite(q)) return 0;
  return Math.max(0, Math.min(100, Math.round(q)));
}

export function getGraphicsQuality(): number {
  return activeQuality;
}

export function setGraphicsQuality(q: number): number {
  const next = clampGraphicsQuality(q);
  activeQuality = next;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(GRAPHICS_QUALITY_STORAGE_KEY, String(next));
    }
  } catch {
    // ignore
  }
  for (const fn of listeners) fn(next);
  return next;
}

export function subscribeGraphicsQuality(fn: (q: number) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function resolveGraphicsQualitySpec(quality = activeQuality): GraphicsQualitySpec {
  const q = clampGraphicsQuality(quality);
  const normalized = q / 100;
  const characterDetailLevel: 0 | 1 | 2 = q >= 65 ? 2 : q >= 25 ? 1 : 0;
  return {
    quality: q,
    normalized,
    dprCap: Math.round((1 + normalized * 1.5) * 100) / 100,
    vfxProgressBuckets: Math.round(12 + normalized * 48),
    vfxTimeStepMs: Math.round(64 - normalized * 48),
    characterDetailLevel,
    trajectoryFineSegments: Math.round(4 + normalized * 20),
    trajectoryGlowPass: q >= 15,
    allowDistant2FpsThrottle: q < 35,
  };
}
