import type { PixelBuffer } from './pixelCore';

/**
 * 3D 水平/前倾脊柱投影工具（用于四足兽类、悬空双翼幼龙、半直立带翼长尾龙人）。
 *
 * 局部坐标系 (f, s, u)：
 * - f (Forward)：沿脊柱前后，头为正 (+)，尾为负 (-)
 * - s (Side)：垂直脊柱左右，左侧为负 (-)，右侧为正 (+)
 * - u (Up)：离地高度，脚为 0，向上为正 (+)
 *
 * 投影规则（2.5D 俯视正交，pitchY 默认 0.36）：
 *   x = midX + f * cos - s * sin
 *   y = baseY - u + (f * sin + s * cos) * pitchY
 *   z = f * sin + s * cos   （越大越靠近摄像机，后绘制）
 */
export interface ProjectedPoint3D {
  x: number;
  y: number;
  z: number;
}

export interface DepthDrawItem {
  z: number;
  draw: () => void;
}

export interface CreatureRig3D {
  midX: number;
  baseY: number;
  cos: number;
  sin: number;
  absCos: number;
  /** 面向前方程度：+1 正朝南（正视），-1 正朝北（背视），0 侧视 */
  frontFactor: number;
  /** 是否背向摄像机（背视时隐藏眼睛与口鼻细节） */
  isBack: boolean;
  /** 侧视水平主方向（仅用于非对称微调，不再做硬镜像） */
  sideSign: 1 | -1;
  pitchY: number;
  /** 将局部 3D 坐标 (f, s, u) 投影到像素画布坐标与深度 z */
  project: (f: number, s: number, u: number) => ProjectedPoint3D;
  /** 按视角透视缩短计算横向椭圆半径（侧视 rxSide，正/背视 rxFront） */
  foreshortenX: (rxSide: number, rxFront: number) => number;
  /** 判断某局部点（如单只眼睛/鼻尖）在当前朝向下是否朝向摄像机可见 */
  isFaceFeatureVisible: (f: number, s: number, headF: number, bias?: number) => boolean;
}

export function createCreatureRig3D(params: {
  midX: number;
  baseY: number;
  cos: number;
  sin: number;
  pitchY?: number;
}): CreatureRig3D {
  const { midX, baseY, cos, sin } = params;
  const pitchY = params.pitchY ?? 0.36;
  const absCos = Math.abs(cos);
  const frontFactor = sin;
  const isBack = sin < -0.22;
  const sideSign: 1 | -1 = cos >= 0 ? 1 : -1;

  const project = (f: number, s: number, u: number): ProjectedPoint3D => {
    const z = f * sin + s * cos;
    return {
      x: Math.round(midX + f * cos - s * sin),
      y: Math.round(baseY - u + z * pitchY),
      z,
    };
  };

  const foreshortenX = (rxSide: number, rxFront: number): number =>
    rxFront + (rxSide - rxFront) * absCos;

  const isFaceFeatureVisible = (f: number, s: number, headF: number, bias = -0.8): boolean => {
    if (sin < -0.26) return false;
    const zFeat = f * sin + s * cos;
    const zHead = headF * sin;
    return zFeat >= zHead + bias;
  };

  return {
    midX,
    baseY,
    cos,
    sin,
    absCos,
    frontFactor,
    isBack,
    sideSign,
    pitchY,
    project,
    foreshortenX,
    isFaceFeatureVisible,
  };
}

/** 按深度 z 从远到近（从小到大）稳定排序并执行绘制 */
export function flushDepthSorted(items: DepthDrawItem[]): void {
  items.sort((a, b) => a.z - b.z);
  for (const item of items) {
    item.draw();
  }
}

/**
 * 沿脊柱局部 (fFront -> fRear) 绘制透视缩短的立体躯干胶囊体：
 * 侧视拉长，正/背视自然收圆，远端先画、近端后画。
 */
export function drawSpineCapsule(
  b: PixelBuffer,
  rig: CreatureRig3D,
  opts: {
    fFront: number;
    fRear: number;
    uFront: number;
    uRear: number;
    radiusX: number;
    radiusY: number;
    color: string;
    hiColor?: string;
    segments?: number;
  }
): void {
  const segs = Math.max(3, opts.segments ?? 5);
  const pts: Array<{ p: ProjectedPoint3D; t: number }> = [];
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const f = opts.fRear + (opts.fFront - opts.fRear) * t;
    const u = opts.uRear + (opts.uFront - opts.uRear) * t;
    pts.push({ p: rig.project(f, 0, u), t });
  }
  pts.sort((a, b2) => a.p.z - b2.p.z);
  for (const { p, t } of pts) {
    const taper = 1 - Math.abs(t - 0.5) * 0.18;
    b.ellipse(p.x, p.y, opts.radiusX * taper, opts.radiusY * taper, opts.color);
    if (opts.hiColor) {
      b.ellipse(p.x, p.y - Math.max(1, Math.round(opts.radiusY * 0.35)), opts.radiusX * taper * 0.65, opts.radiusY * taper * 0.42, opts.hiColor);
    }
  }
}
