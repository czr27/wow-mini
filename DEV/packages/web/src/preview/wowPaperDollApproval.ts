import {
  FACING_DIR_LABELS,
  facingDirToRad,
  facingPoseFromRad,
  radToFacingDir,
  type FacingDir,
  type FacingPose,
} from '../canvas/facingOctant';
import {
  DEFAULT_PIXEL_LAYERS,
  normAngle,
  sharedPaperDollSpriteCache,
  stepFacingRad,
  type PixelAction,
  type PixelLayerFlags,
} from '../canvas/pixelPaperDoll/pixelCore';
import {
  renderWowClassPixel64,
  WOW_CLASS_FEET_Y_OFFSET_PER_SCALE,
  WOW_CLASSES_META,
  type WowClassId,
} from '../canvas/pixelPaperDoll/classModels';
import {
  isWrapAroundSplitVfxKind,
  PIXEL_VFX_CATALOG,
  renderPixelVfx,
  type PixelVfxKind,
  type PixelVfxTheme,
} from '../canvas/pixelPaperDoll/pixelVfx';
import {
  buildUnitAnchorGeometry,
  cloneVfxAnchorProfile,
  formatVfxAnchorSummary,
  renderPixelVfxAnchored,
  type VfxAnchorProfile,
} from '../canvas/vfxAnchorSystem';
import {
  drawVfxAnchorPlanOverlay,
  mountVfxAnchorProfileEditor,
} from './vfxAnchorEditorWidget';
import {
  applyBatchThemeToUnit,
  applyBatchVfxKindOverride,
  collectUsedVfxKindsForUnit,
  getActiveSkillVfxCatalog,
  getEffectiveVfxDefaultAnchor,
  orderVfxOptionsWithPinned,
  resetActiveSkillVfxCatalog,
  resetAllManualEditMarks,
  resolveSkillEffectiveAnchorProfile,
  saveActiveSkillVfxCatalog,
  setVfxDefaultAnchor,
  syncClassSkillByName,
  type BatchUnitTarget,
  type SkillVfxBindingEntry,
  type SkillVfxBindingsCatalog,
  type UnitVfxLookupRef,
} from '../combat/skillVfxBindingStore';
import type { ResolvedCombatPixelVfxKind } from '../combat/vfxBindingResolver';
import {
  renderSfkAddPixel,
  renderSfkBossPixel,
  renderSfkPropPixel,
  SFK_ADDS_META,
  SFK_BOSSES_META,
  SFK_PROPS_META,
  type SfkAddId,
  type SfkBossId,
  type SfkPropId,
} from '../canvas/pixelPaperDoll/shadowfangModels';
import {
  DM_ADDS_META,
  DM_BOSSES_META,
  DM_PROPS_META,
  renderDmAddPixel,
  renderDmBossPixel,
  renderDmPropPixel,
  type DmAddId,
  type DmBossId,
  type DmPropId,
} from '../canvas/pixelPaperDoll/deadminesModels';
import {
  renderZgAddPixel,
  renderZgBossPixel,
  renderZgPropPixel,
  ZG_ADDS_META,
  ZG_BOSSES_META,
  ZG_PROPS_META,
  type ZgAddId,
  type ZgBossId,
  type ZgPropId,
} from '../canvas/pixelPaperDoll/zulgurubModels';
import {
  renderSmAddPixel,
  renderSmBossPixel,
  renderSmPropPixel,
  SM_ADDS_META,
  SM_BOSSES_META,
  SM_PROPS_META,
  type SmAddId,
  type SmBossId,
  type SmPropId,
} from '../canvas/pixelPaperDoll/scarletModels';
import { DUNGEON_ELEMENTS_CATALOG } from '../canvas/pixelPaperDoll/dungeonElementsCatalog';
import {
  DS_ADDS_META,
  DS_BOSSES_META,
  DS_PROPS_META,
  renderDsAddPixel,
  renderDsBossPixel,
  renderDsPropPixel,
  type DsAddId,
  type DsBossId,
  type DsPropId,
} from '../canvas/pixelPaperDoll/dragonSoulModels';

import {
  SH_ADDS_META,
  SH_BOSSES_META,
  SH_PROPS_META,
  renderShAddPixel,
  renderShBossPixel,
  renderShPropPixel,
  type ShAddId,
  type ShBossId,
  type ShPropId,
} from '../canvas/pixelPaperDoll/stratholmeModels';
import {
  COMMON_PETS_META,
  COMMON_PROPS_META,
  renderCommonPetPixel,
  renderCommonPropPixel,
  type CommonPetId,
  type CommonPropId,
} from '../canvas/pixelPaperDoll/commonModels';
import { initIconPixelizeApproval } from './iconPixelizeApproval';

function drawStageCacheCounter(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  labelPrefix: string
) {
  const stats = sharedPaperDollSpriteCache.getStats();
  const text = `${labelPrefix} · 缓存 ${stats.size} / ${stats.hits + stats.misses} (命中 ${stats.hits})`;
  ctx.save();
  ctx.font = '600 11.5px "Microsoft YaHei", "PingFang SC", monospace';
  const padX = 10;
  const boxH = 22;
  const boxW = Math.ceil(ctx.measureText(text).width) + padX * 2;
  const x = canvasWidth - boxW - 10;
  const y = 8;
  ctx.fillStyle = 'rgba(10, 14, 20, 0.78)';
  ctx.fillRect(x, y, boxW, boxH);
  ctx.strokeStyle = 'rgba(245, 198, 92, 0.36)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, boxW - 1, boxH - 1);
  ctx.fillStyle = '#f5c65c';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y + boxH / 2 + 0.5);
  ctx.restore();
}

const staticFloorCache = new Map<string, HTMLCanvasElement>();

function getStaticFloorBase(
  themeKey: string,
  w: number,
  h: number,
  drawBase: (fctx: CanvasRenderingContext2D, w: number, h: number) => void
): HTMLCanvasElement {
  const key = `${themeKey}:${w}x${h}`;
  const hit = staticFloorCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const fctx = c.getContext('2d')!;
  drawBase(fctx, w, h);
  staticFloorCache.set(key, c);
  return c;
}

function drawStratholmeFloor(ctx: CanvasRenderingContext2D, w: number, h: number, now: number) {
  const base = getStaticFloorBase('stratholme', w, h, (fctx, fw, fh) => {
    const bg = fctx.createRadialGradient(fw * 0.5, fh * 0.46, 20, fw * 0.5, fh * 0.5, fw * 0.74);
    bg.addColorStop(0, '#3a2a22');
    bg.addColorStop(0.56, '#211814');
    bg.addColorStop(1, '#0e0a08');
    fctx.fillStyle = bg;
    fctx.fillRect(0, 0, fw, fh);

    // 焦土圣城石板网格（离屏缓存）
    fctx.strokeStyle = 'rgba(234, 88, 12, 0.12)';
    fctx.lineWidth = 1;
    for (let x = 0; x < fw; x += 38) {
      fctx.beginPath();
      fctx.moveTo(x, 0);
      fctx.lineTo(x, fh);
      fctx.stroke();
    }
    for (let y = 0; y < fh; y += 28) {
      fctx.beginPath();
      fctx.moveTo(0, y);
      fctx.lineTo(fw, y);
      fctx.stroke();
    }
  });
  ctx.drawImage(base, 0, 0);

  // 焚城余烬橙光与幽暗亡灵紫绿微光（轻量动态层）
  const pulse = 0.14 + Math.sin(now * 0.004) * 0.04;
  for (const [gx, gy, col] of [
    [w * 0.18, h * 0.35, '234, 88, 12'],
    [w * 0.82, h * 0.35, '168, 85, 247'],
    [w * 0.5, h * 0.68, '251, 146, 60'],
  ] as const) {
    const g = ctx.createRadialGradient(gx, gy, 8, gx, gy, 175);
    g.addColorStop(0, `rgba(${col}, ${pulse})`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(gx - 175, gy - 175, 350, 350);
  }
  ctx.fillStyle = 'rgba(251, 146, 60, 0.36)';
  for (let i = 0; i < 10; i++) {
    const px = Math.round(((i * 137 + now * 0.014) % Math.max(60, w - 30)) + 15);
    const py = Math.round(24 + ((i * 27 + Math.sin(now * 0.003 + i) * 12) % Math.max(36, h - 48)));
    ctx.fillRect(px, py, 2, 2);
  }
}

function drawDragonSoulFloor(ctx: CanvasRenderingContext2D, w: number, h: number, now: number) {
  const base = getStaticFloorBase('dragonsoul', w, h, (fctx, fw, fh) => {
    const bg = fctx.createRadialGradient(fw * 0.5, fh * 0.46, 20, fw * 0.5, fh * 0.5, fw * 0.74);
    bg.addColorStop(0, '#2a1520');
    bg.addColorStop(0.58, '#1a0c16');
    bg.addColorStop(1, '#0c050a');
    fctx.fillStyle = bg;
    fctx.fillRect(0, 0, fw, fh);

    // 黑曜石地砖网格（离屏缓存）
    fctx.strokeStyle = 'rgba(168, 85, 247, 0.14)';
    fctx.lineWidth = 1;
    for (let x = 0; x < fw; x += 38) {
      fctx.beginPath();
      fctx.moveTo(x, 0);
      fctx.lineTo(x, fh);
      fctx.stroke();
    }
    for (let y = 0; y < fh; y += 28) {
      fctx.beginPath();
      fctx.moveTo(0, y);
      fctx.lineTo(fw, y);
      fctx.stroke();
    }
  });
  ctx.drawImage(base, 0, 0);

  // 暮光紫雾与熔岩裂隙微光（轻量动态层）
  const pulse = 0.15 + Math.sin(now * 0.004) * 0.04;
  for (const [gx, gy, col] of [
    [w * 0.2, h * 0.35, '168, 85, 247'],
    [w * 0.8, h * 0.35, '251, 146, 60'],
    [w * 0.5, h * 0.65, '192, 132, 252'],
  ] as const) {
    const g = ctx.createRadialGradient(gx, gy, 8, gx, gy, 180);
    g.addColorStop(0, `rgba(${col}, ${pulse})`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(gx - 180, gy - 180, 360, 360);
  }
  ctx.fillStyle = 'rgba(251, 146, 60, 0.28)';
  for (let i = 0; i < 8; i++) {
    const px = Math.round(((i * 149 + now * 0.012) % Math.max(60, w - 30)) + 15);
    const py = Math.round(24 + ((i * 29 + Math.sin(now * 0.003 + i) * 12) % Math.max(36, h - 48)));
    ctx.fillRect(px, py, 2, 2);
  }
}

function drawScarletCathedralFloor(ctx: CanvasRenderingContext2D, w: number, h: number, now: number) {
  const base = getStaticFloorBase('scarlet', w, h, (fctx, fw, fh) => {
    // 白石回廊暖灰大理石基底
    const bg = fctx.createRadialGradient(fw * 0.5, fh * 0.45, 24, fw * 0.5, fh * 0.5, fw * 0.72);
    bg.addColorStop(0, '#3e3437');
    bg.addColorStop(0.6, '#282022');
    bg.addColorStop(1, '#151012');
    fctx.fillStyle = bg;
    fctx.fillRect(0, 0, fw, fh);

    // 大理石方砖线与交错十字砖纹、石材纹理
    fctx.strokeStyle = 'rgba(226, 232, 240, 0.12)';
    fctx.lineWidth = 1;
    for (let x = 0; x < fw; x += 38) {
      fctx.beginPath();
      fctx.moveTo(x, 0);
      fctx.lineTo(x, fh);
      fctx.stroke();
    }
    for (let y = 0; y < fh; y += 28) {
      fctx.beginPath();
      fctx.moveTo(0, y);
      fctx.lineTo(fw, y);
      fctx.stroke();
    }
    fctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let gx = 19; gx < fw; gx += 76) {
      for (let gy = 14; gy < fh; gy += 56) {
        fctx.fillRect(gx - 9, gy - 6, 18, 12);
        fctx.fillStyle = 'rgba(251, 191, 36, 0.05)';
        fctx.fillRect(gx - 1, gy - 4, 2, 8);
        fctx.fillRect(gx - 4, gy - 1, 8, 2);
        fctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      }
    }

    // 中央血色修道院猩红金边地毯与十字/菱形暗纹、流苏边饰
    if (fw > 400) {
      const carpetY = fh * 0.44;
      const carpetH = fh * 0.28;
      fctx.fillStyle = 'rgba(153, 27, 27, 0.58)';
      fctx.fillRect(0, carpetY, fw, carpetH);
      fctx.fillStyle = 'rgba(127, 29, 29, 0.38)';
      fctx.fillRect(0, carpetY + 4, fw, carpetH - 8);
      fctx.fillStyle = 'rgba(250, 204, 21, 0.58)';
      fctx.fillRect(0, carpetY, fw, 3);
      fctx.fillRect(0, carpetY + carpetH - 3, fw, 3);
      fctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      for (let fy = 4; fy < carpetH - 4; fy += 8) {
        fctx.fillRect(4, carpetY + fy, 3, 2);
        fctx.fillRect(fw - 7, carpetY + fy, 3, 2);
      }
      fctx.fillStyle = 'rgba(254, 240, 138, 0.18)';
      for (let rx = 28; rx < fw; rx += 56) {
        fctx.fillRect(rx, carpetY + 7, 6, carpetH - 14);
        fctx.fillRect(rx - 3, carpetY + carpetH * 0.5 - 3, 12, 6);
      }
    }

    // 静态石柱投影与烛台底座
    fctx.fillStyle = 'rgba(15, 10, 12, 0.28)';
    for (const px of [fw * 0.12, fw * 0.5, fw * 0.88]) {
      fctx.fillRect(Math.round(px) - 8, 0, 16, fh);
      fctx.fillStyle = 'rgba(251, 191, 36, 0.05)';
      fctx.fillRect(Math.round(px) - 6, 0, 2, fh);
      fctx.fillStyle = 'rgba(15, 10, 12, 0.28)';
    }
    for (const gx of [fw * 0.18, fw * 0.5, fw * 0.82]) {
      const ix = Math.round(gx);
      fctx.fillStyle = 'rgba(120, 53, 15, 0.65)';
      fctx.fillRect(ix - 5, 31, 10, 3);
      fctx.fillStyle = 'rgba(180, 83, 9, 0.65)';
      fctx.fillRect(ix - 3, 28, 6, 3);
      fctx.fillStyle = 'rgba(251, 191, 36, 0.07)';
      fctx.fillRect(ix - 10, fh - 22, 20, 4);
    }
  });
  ctx.drawImage(base, 0, 0);

  // 圣焰暖金壁灯晕光与跳动烛火点（轻量动态层）
  const pulse = 0.16 + Math.sin(now * 0.004) * 0.035;
  for (const gx of [w * 0.18, w * 0.5, w * 0.82]) {
    const g = ctx.createRadialGradient(gx, 36, 8, gx, 36, 185);
    g.addColorStop(0, `rgba(251, 191, 36, ${pulse})`);
    g.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 185, 0, 370, 222);
    const ix = Math.round(gx);
    const flicker = Math.round(Math.sin(now * 0.012 + gx) * 1.5);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.6)';
    ctx.fillRect(ix - 2, 23 + flicker, 4, 5);
    ctx.fillStyle = 'rgba(254, 249, 195, 0.9)';
    ctx.fillRect(ix - 1, 24 + flicker, 2, 3);
  }
}

function drawDeadminesDeckFloor(ctx: CanvasRenderingContext2D, w: number, h: number, now: number) {
  const base = getStaticFloorBase('deadmines', w, h, (fctx, fw, fh) => {
    // 铁甲舰甲板 + 蒸汽矿道木板基底
    const bg = fctx.createLinearGradient(0, 0, 0, fh);
    bg.addColorStop(0, '#32261c');
    bg.addColorStop(0.55, '#463526');
    bg.addColorStop(1, '#17110b');
    fctx.fillStyle = bg;
    fctx.fillRect(0, 0, fw, fh);

    // 横向甲板木纹、木节暗斑、木板高光边与钉铆
    fctx.strokeStyle = 'rgba(15, 10, 6, 0.54)';
    fctx.lineWidth = 1.5;
    for (let y = 24; y < fh; y += 24) {
      fctx.beginPath();
      fctx.moveTo(0, y);
      fctx.lineTo(fw, y);
      fctx.stroke();
      fctx.fillStyle = 'rgba(251, 191, 36, 0.04)';
      fctx.fillRect(0, y + 1, fw, 2);
    }
    fctx.fillStyle = 'rgba(20, 14, 9, 0.28)';
    for (let wy = 12; wy < fh; wy += 48) {
      for (let wx = 48; wx < fw; wx += 144) {
        fctx.fillRect(wx, wy - 2, 10, 4);
      }
    }
    fctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
    for (let x = 0; x < fw; x += 96) {
      fctx.fillRect(x, 0, 2, fh);
      for (let ry = 12; ry < fh; ry += 24) {
        fctx.fillRect(x - 4, ry, 2, 2);
        fctx.fillRect(x + 4, ry, 2, 2);
      }
    }
    // 顶部黄铜蒸汽管道、支架与阀门
    fctx.fillStyle = '#503d2b';
    fctx.fillRect(0, 0, fw, 18);
    fctx.fillStyle = '#b45309';
    fctx.fillRect(0, 14, fw, 4);
    fctx.fillStyle = '#78350f';
    for (let bx = 32; bx < fw; bx += 64) {
      fctx.fillRect(bx - 2, 0, 4, 18);
    }
    fctx.fillStyle = '#fbbf24';
    for (let vx = 64; vx < fw; vx += 128) {
      fctx.fillRect(vx - 3, 6, 6, 6);
      fctx.fillStyle = '#fef08a';
      fctx.fillRect(vx - 1, 7, 2, 2);
      fctx.fillStyle = '#fbbf24';
    }
  });
  ctx.drawImage(base, 0, 0);

  const steamRise = Math.floor((now / 140) % 12);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
  for (let sx = 96; sx < w; sx += 192) {
    ctx.fillRect(sx - 2, 18 + steamRise, 3, 3);
    ctx.fillRect(sx + 2, 21 + ((steamRise + 5) % 12), 2, 2);
  }
  const pulse = 0.16 + Math.sin(now * 0.004) * 0.035;
  for (const lx of [w * 0.22, w * 0.5, w * 0.78]) {
    const glow = ctx.createRadialGradient(lx, 24, 6, lx, 24, 165);
    glow.addColorStop(0, `rgba(251, 191, 36, ${pulse + 0.14})`);
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 165, 0, 330, 188);
    const lxi = Math.round(lx);
    ctx.fillStyle = 'rgba(180, 83, 9, 0.7)';
    ctx.fillRect(lxi - 4, 18, 8, 2);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.fillRect(lxi - 1, 20, 2, 3);
  }
}

function drawZulGurubRuinsFloor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  now: number,
  spiritRealm: boolean
) {
  const themeTag = spiritRealm ? 'zulgurub_spirit' : 'zulgurub_ruins';
  const base = getStaticFloorBase(themeTag, w, h, (fctx, fw, fh) => {
    // 丛林遗迹青苔石阶基底
    const bg = fctx.createRadialGradient(fw * 0.5, fh * 0.48, 24, fw * 0.5, fh * 0.5, fw * 0.72);
    if (spiritRealm) {
      bg.addColorStop(0, '#34204f');
      bg.addColorStop(1, '#0c0714');
    } else {
      bg.addColorStop(0, '#334329');
      bg.addColorStop(1, '#0c1209');
    }
    fctx.fillStyle = bg;
    fctx.fillRect(0, 0, fw, fh);

    // 古拉巴什神殿巨石地砖网格、图腾刻线与青苔/灵纹斑块
    fctx.strokeStyle = spiritRealm ? 'rgba(192, 132, 252, 0.17)' : 'rgba(132, 204, 22, 0.15)';
    fctx.lineWidth = 1;
    for (let x = 0; x < fw; x += 42) {
      fctx.beginPath();
      fctx.moveTo(x, 0);
      fctx.lineTo(x, fh);
      fctx.stroke();
    }
    for (let y = 0; y < fh; y += 30) {
      fctx.beginPath();
      fctx.moveTo(0, y);
      fctx.lineTo(fw, y);
      fctx.stroke();
    }
    fctx.fillStyle = spiritRealm ? 'rgba(168, 85, 247, 0.11)' : 'rgba(77, 124, 15, 0.19)';
    for (let mx = 28; mx < fw; mx += 84) {
      for (let my = 22; my < fh; my += 60) {
        fctx.fillRect(mx, my, 14, 6);
        fctx.fillRect(mx + 4, my + 6, 6, 4);
      }
    }
    fctx.strokeStyle = spiritRealm ? 'rgba(233, 213, 255, 0.1)' : 'rgba(163, 230, 53, 0.1)';
    for (let tx = 63; tx < fw; tx += 126) {
      for (let ty = 45; ty < fh; ty += 90) {
        fctx.strokeRect(tx - 6, ty - 6, 12, 12);
        fctx.fillStyle = spiritRealm ? 'rgba(192, 132, 252, 0.14)' : 'rgba(132, 204, 22, 0.14)';
        fctx.fillRect(tx - 1, ty - 1, 2, 2);
      }
    }
    // 丛林藤蔓垂落线 / 灵界竖纹灵柱光带
    fctx.fillStyle = spiritRealm ? 'rgba(168, 85, 247, 0.14)' : 'rgba(21, 128, 61, 0.24)';
    for (let vx = 48; vx < fw; vx += 110) {
      const vineLen = 14 + (vx % 18);
      fctx.fillRect(vx, 0, 2, vineLen);
      fctx.fillRect(vx - 1, vineLen - 4, 2, 3);
    }
    // 底部遗迹石阶边沿层次
    fctx.fillStyle = spiritRealm ? 'rgba(126, 34, 206, 0.18)' : 'rgba(20, 83, 45, 0.25)';
    fctx.fillRect(0, fh - 10, fw, 3);
    fctx.fillStyle = spiritRealm ? 'rgba(216, 180, 254, 0.12)' : 'rgba(163, 230, 53, 0.12)';
    fctx.fillRect(0, fh - 7, fw, 1);
  });
  ctx.drawImage(base, 0, 0);

  // 四角丛林藤蔓 / 灵界紫雾氛围光与浮动孢子/灵光
  const glowColor = spiritRealm ? '168, 85, 247' : '132, 204, 22';
  const pulse = 0.16 + Math.sin(now * 0.0035) * 0.04;
  for (const [gx, gy] of [
    [130, 75],
    [w - 130, 75],
    [w * 0.5, h * 0.52],
  ]) {
    const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, 195);
    g.addColorStop(0, `rgba(${glowColor}, ${pulse})`);
    g.addColorStop(1, `rgba(${glowColor}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(gx - 195, gy - 195, 390, 390);
  }
  ctx.fillStyle = spiritRealm ? 'rgba(233, 213, 255, 0.45)' : 'rgba(163, 230, 53, 0.42)';
  for (let i = 0; i < 10; i++) {
    const px = Math.round(((i * 157 + now * 0.015) % Math.max(80, w - 40)) + 20);
    const py = Math.round(32 + ((i * 31 + Math.sin(now * 0.002 + i) * 14) % Math.max(40, h - 54)));
    ctx.fillRect(px, py, 2, 2);
  }
}

function drawApprovalAnchorDot(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  color = '#ef4444',
  r = 3.5
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

function drawStoneFloor(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.46, 16, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#273146');
  bg.addColorStop(1, '#0a0e16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(148, 163, 184, 0.055)';
  for (let sx = 16; sx < w; sx += 64) {
    for (let sy = 13; sy < h; sy += 52) {
      ctx.fillRect(sx - 6, sy - 4, 12, 8);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.04)';
      ctx.fillRect(sx - 5, sy - 4, 10, 1);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(sx - 4, sy + 3, 10, 2);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.055)';
    }
  }
}

function bootApprovalCenter() {
  const STORAGE_KEY = 'wow_mini_art_approval_state_v1';
  type ApprovalTab =
    | 'classes'
    | 'vfx'
    | 'sfk'
    | 'dm'
    | 'zg'
    | 'sm'
    | 'audit'
    | 'stratholme'
    | 'dragonsoul'
    | 'common'
    | 'icons'
    | 'skill-vfx-json';
  const VALID_TABS: ApprovalTab[] = [
    'audit',
    'classes',
    'vfx',
    'sfk',
    'dm',
    'zg',
    'sm',
    'stratholme',
    'dragonsoul',
    'common',
    'icons',
    'skill-vfx-json',
  ];

  function loadPersistedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  const saved = loadPersistedState();
  const initialTab: ApprovalTab =
    saved && typeof saved.activeTab === 'string' && VALID_TABS.includes(saved.activeTab as ApprovalTab)
      ? (saved.activeTab as ApprovalTab)
      : 'audit';

  const state = {
    activeTab: initialTab,
    action: (saved?.action as PixelAction) ?? ('move' as PixelAction),
    targetRad: typeof saved?.targetRad === 'number' ? saved.targetRad : Math.PI / 2,
    currentRad: typeof saved?.currentRad === 'number' ? saved.currentRad : Math.PI / 2,
    autoSpin: Boolean(saved?.autoSpin),
    turnSpeedDegPerSec: typeof saved?.turnSpeedDegPerSec === 'number' ? saved.turnSpeedDegPerSec : 260,
    selectedClass: (saved?.selectedClass as WowClassId) ?? ('PALADIN' as WowClassId),
    layers: { ...DEFAULT_PIXEL_LAYERS, ...(saved?.layers as Partial<PixelLayerFlags> | undefined) } as PixelLayerFlags,
    // 像素战斗特效状态
    selectedVfx: (saved?.selectedVfx as PixelVfxKind) ?? ('melee_sword_single' as PixelVfxKind),
    vfxThemeOverride: (saved?.vfxThemeOverride as PixelVfxTheme | 'auto') ?? ('auto' as PixelVfxTheme | 'auto'),
    vfxSpeed: typeof saved?.vfxSpeed === 'number' ? saved.vfxSpeed : 1.0,
    vfxReplayOffsetMs: typeof saved?.vfxReplayOffsetMs === 'number' ? saved.vfxReplayOffsetMs : 0,
    // 影牙城堡状态
    sfkAction: (saved?.sfkAction as PixelAction) ?? ('move' as PixelAction),
    sfkRad: typeof saved?.sfkRad === 'number' ? saved.sfkRad : Math.PI / 2,
    sfkAutoSpin: Boolean(saved?.sfkAutoSpin),
    selectedSfkBoss: (saved?.selectedSfkBoss as SfkBossId) ?? ('walden' as SfkBossId),
    // 死亡矿井状态
    dmAction: (saved?.dmAction as PixelAction) ?? ('move' as PixelAction),
    dmRad: typeof saved?.dmRad === 'number' ? saved.dmRad : Math.PI / 2,
    dmAutoSpin: Boolean(saved?.dmAutoSpin),
    selectedDmBoss: (saved?.selectedDmBoss as DmBossId) ?? ('vanessa' as DmBossId),
    // 祖尔格拉布状态
    zgAction: (saved?.zgAction as PixelAction) ?? ('move' as PixelAction),
    zgRad: typeof saved?.zgRad === 'number' ? saved.zgRad : Math.PI / 2,
    zgAutoSpin: Boolean(saved?.zgAutoSpin),
    selectedZgBoss: (saved?.selectedZgBoss as ZgBossId) ?? ('zanzil' as ZgBossId),
    // 血色修道院状态
    smAction: (saved?.smAction as PixelAction) ?? ('move' as PixelAction),
    smRad: typeof saved?.smRad === 'number' ? saved.smRad : Math.PI / 2,
    smAutoSpin: Boolean(saved?.smAutoSpin),
    selectedSmBoss: (saved?.selectedSmBoss as SmBossId) ?? ('whitemane' as SmBossId),
    // 斯坦索姆状态
    shAction: (saved?.shAction as PixelAction) ?? ('move' as PixelAction),
    shRad: typeof saved?.shRad === 'number' ? saved.shRad : Math.PI / 2,
    shAutoSpin: Boolean(saved?.shAutoSpin),
    selectedShBoss: (
      typeof saved?.selectedShBoss === 'string' &&
      SH_BOSSES_META.some((m) => m.id === saved.selectedShBoss)
        ? saved.selectedShBoss
        : 'rivendare'
    ) as ShBossId,
    // 巨龙之魂状态
    dsAction: (saved?.dsAction as PixelAction) ?? ('move' as PixelAction),
    dsRad: typeof saved?.dsRad === 'number' ? saved.dsRad : Math.PI / 2,
    dsAutoSpin: Boolean(saved?.dsAutoSpin),
    selectedDsBoss: (
      typeof saved?.selectedDsBoss === 'string' &&
      DS_BOSSES_META.some((m) => m.id === saved.selectedDsBoss)
        ? saved.selectedDsBoss
        : 'morchok'
    ) as Exclude<DsBossId, 'kohcrom'>,
    // 通用战斗物件与宠物状态
    commonAction: (saved?.commonAction as PixelAction) ?? ('move' as PixelAction),
    commonRad: typeof saved?.commonRad === 'number' ? saved.commonRad : Math.PI / 2,
    commonAutoSpin: Boolean(saved?.commonAutoSpin),
    selectedCommonPet: (
      typeof saved?.selectedCommonPet === 'string' &&
      COMMON_PETS_META.some((m) => m.id === saved.selectedCommonPet)
        ? saved.selectedCommonPet
        : 'pet_water_elemental'
    ) as CommonPetId,
  };

  let saveTimer: number | undefined;
  function persistViewState(immediate = false) {
    const writeNow = () => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            activeTab: state.activeTab,
            action: state.action,
            targetRad: state.targetRad,
            currentRad: state.currentRad,
            autoSpin: state.autoSpin,
            turnSpeedDegPerSec: state.turnSpeedDegPerSec,
            selectedClass: state.selectedClass,
            layers: state.layers,
            selectedVfx: state.selectedVfx,
            vfxThemeOverride: state.vfxThemeOverride,
            vfxSpeed: state.vfxSpeed,
            vfxReplayOffsetMs: state.vfxReplayOffsetMs,
            sfkAction: state.sfkAction,
            sfkRad: state.sfkRad,
            sfkAutoSpin: state.sfkAutoSpin,
            selectedSfkBoss: state.selectedSfkBoss,
            dmAction: state.dmAction,
            dmRad: state.dmRad,
            dmAutoSpin: state.dmAutoSpin,
            selectedDmBoss: state.selectedDmBoss,
            zgAction: state.zgAction,
            zgRad: state.zgRad,
            zgAutoSpin: state.zgAutoSpin,
            selectedZgBoss: state.selectedZgBoss,
            smAction: state.smAction,
            smRad: state.smRad,
            smAutoSpin: state.smAutoSpin,
            selectedSmBoss: state.selectedSmBoss,
            shAction: state.shAction,
            shRad: state.shRad,
            shAutoSpin: state.shAutoSpin,
            selectedShBoss: state.selectedShBoss,
            dsAction: state.dsAction,
            dsRad: state.dsRad,
            dsAutoSpin: state.dsAutoSpin,
            selectedDsBoss: state.selectedDsBoss,
            commonAction: state.commonAction,
            commonRad: state.commonRad,
            commonAutoSpin: state.commonAutoSpin,
            selectedCommonPet: state.selectedCommonPet,
            scrollY: window.scrollY,
          })
        );
      } catch {
        // ignore storage quota errors
      }
    };
    if (immediate) {
      if (saveTimer !== undefined) window.clearTimeout(saveTimer);
      writeNow();
      return;
    }
    if (saveTimer !== undefined) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(writeNow, 120);
  }

  const arena = {
    x: 240,
    y: 160,
    tx: 240,
    ty: 160,
    rad: Math.PI / 2,
    targetRad: Math.PI / 2,
  };

  const sfkArena = {
    druidX: 340,
    druidY: 185,
    druidTx: 340,
    druidTy: 185,
    druidRad: 0,
    druidTargetRad: 0,
    bossX: 820,
    bossY: 162,
    bossRad: Math.PI,
  };

  const dmArena = {
    heroX: 330,
    heroY: 186,
    heroTx: 330,
    heroTy: 186,
    heroRad: 0,
    heroTargetRad: 0,
    bossX: 820,
    bossY: 162,
    bossRad: Math.PI,
  };

  const zgArena = {
    heroX: 330,
    heroY: 186,
    heroTx: 330,
    heroTy: 186,
    heroRad: 0,
    heroTargetRad: 0,
    bossX: 820,
    bossY: 162,
    bossRad: Math.PI,
  };

  const smArena = {
    heroX: 330,
    heroY: 186,
    heroTx: 330,
    heroTy: 186,
    heroRad: 0,
    heroTargetRad: 0,
    bossX: 820,
    bossY: 162,
    bossRad: Math.PI,
  };

  const shArena = {
    heroX: 330,
    heroY: 186,
    heroTx: 330,
    heroTy: 186,
    heroRad: 0,
    heroTargetRad: 0,
    bossX: 820,
    bossY: 162,
    bossRad: Math.PI,
  };

  const dsArena = {
    heroX: 330,
    heroY: 186,
    heroTx: 330,
    heroTy: 186,
    heroRad: 0,
    heroTargetRad: 0,
    bossX: 820,
    bossY: 162,
    bossRad: Math.PI,
  };

  const commonArena = {
    heroX: 310,
    heroY: 186,
    heroTx: 310,
    heroTy: 186,
    heroRad: 0,
    heroTargetRad: 0,
    petX: 250,
    petY: 196,
    petRad: 0,
  };

  // ==================== 顶部页签切换 ====================
  function applyActiveTab(target: ApprovalTab, shouldPersist = true) {
    state.activeTab = target;
    document.querySelectorAll('[data-batch]').forEach((b) => {
      b.classList.toggle('active', (b as HTMLElement).dataset.batch === target);
    });
    document.querySelectorAll('.tab-section').forEach((sec) => sec.classList.remove('active'));
    document.getElementById(`section-${target}`)?.classList.add('active');
    if (shouldPersist) persistViewState(true);
  }

  document.querySelectorAll<HTMLButtonElement>('[data-batch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.batch as ApprovalTab | undefined;
      if (!target) return;
      applyActiveTab(target, true);
    });
  });

  if (state.activeTab !== 'audit') {
    applyActiveTab(state.activeTab, false);
  }

  window.addEventListener('scroll', () => persistViewState(false), { passive: true });
  window.addEventListener('beforeunload', () => persistViewState(true));

  if (saved && typeof saved.scrollY === 'number' && saved.scrollY > 0) {
    const targetY = saved.scrollY;
    requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
    });
  }

  // ==================== 页签 1：10 职业卡片 ====================
  const gridEl = document.getElementById('class-grid');
  const cardCanvases = new Map<WowClassId, HTMLCanvasElement>();
  const cardEls = new Map<WowClassId, HTMLElement>();

  if (gridEl) {
    gridEl.innerHTML = '';
    for (const meta of WOW_CLASSES_META) {
      const card = document.createElement('div');
      card.className = `unit-card${meta.id === state.selectedClass ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.classColor}">${meta.name}</span>
          <span class="unit-tag">${meta.armorType}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="240" height="176"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      const cv = card.querySelector('canvas')!;
      cardCanvases.set(meta.id, cv);
      cardEls.set(meta.id, card);
      card.addEventListener('click', () => {
        state.selectedClass = meta.id;
        cardEls.forEach((el, id) => el.classList.toggle('selected', id === meta.id));
        updateSelectedBadge();
        persistViewState(true);
      });
      gridEl.appendChild(card);
    }
  }

  const selectedBadge = document.getElementById('selected-class-badge');
  const closeupLabel = document.getElementById('closeup-label');

  function updateSelectedBadge() {
    const meta = WOW_CLASSES_META.find((m) => m.id === state.selectedClass)!;
    if (selectedBadge) {
      selectedBadge.textContent = `${meta.name} · ${meta.title}`;
      selectedBadge.style.color = meta.classColor;
    }
    if (closeupLabel) {
      closeupLabel.textContent = `${meta.name} · 2.8× 像素特写 (64×80)`;
    }
  }
  updateSelectedBadge();

  // ==================== 页签 2：全部像素战斗特效卡片 & 默认锚点配置 ====================
  const vfxGridEl = document.getElementById('vfx-grid');
  const vfxCanvases = new Map<PixelVfxKind, HTMLCanvasElement>();
  const vfxCardEls = new Map<PixelVfxKind, HTMLElement>();
  const vfxCardAnchorBadgeEls = new Map<PixelVfxKind, HTMLElement>();
  const vfxStageBadge = document.getElementById('vfx-stage-badge');
  const vfxAnchorKindBadge = document.getElementById('vfx-anchor-kind-badge');
  const vfxDefaultAnchorEditorEl = document.getElementById('vfx-default-anchor-editor');
  const vfxDefaultAnchorStatusEl = document.getElementById('vfx-default-anchor-status');
  const btnVfxDefaultAnchorSave = document.getElementById('btn-vfx-default-anchor-save');
  const btnVfxDefaultAnchorReset = document.getElementById('btn-vfx-default-anchor-reset');

  let vfxAnchorDraft: VfxAnchorProfile = getEffectiveVfxDefaultAnchor(state.selectedVfx);
  let vfxDefaultAnchorEditor: ReturnType<typeof mountVfxAnchorProfileEditor> | null = null;

  const setVfxAnchorStatus = (msg: string, isErr = false) => {
    if (!vfxDefaultAnchorStatusEl) return;
    vfxDefaultAnchorStatusEl.textContent = msg;
    vfxDefaultAnchorStatusEl.style.color = isErr ? '#f87171' : '#34d399';
  };

  const refreshVfxCardAnchorBadges = () => {
    const cat = getActiveSkillVfxCatalog();
    for (const meta of PIXEL_VFX_CATALOG) {
      const badge = vfxCardAnchorBadgeEls.get(meta.id);
      if (!badge) continue;
      const prof = getEffectiveVfxDefaultAnchor(meta.id, cat);
      const isCustom = Boolean(cat.vfxDefaultAnchors?.[meta.id]);
      badge.textContent = `${isCustom ? '★ ' : ''}${formatVfxAnchorSummary(prof)}`;
      badge.style.color = isCustom ? '#fde047' : '#38bdf8';
    }
  };

  const persistVfxDefaultAnchorToDisk = async (
    kind: PixelVfxKind,
    profile: VfxAnchorProfile | null,
    label: string
  ) => {
    const cat = getActiveSkillVfxCatalog();
    setVfxDefaultAnchor(cat, kind, profile);
    saveActiveSkillVfxCatalog(cat);
    refreshVfxCardAnchorBadges();
    window.dispatchEvent(new CustomEvent('vfx_catalog_updated'));
    try {
      const resp = await fetch('/api/skill-vfx-bindings/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cat),
      });
      const data = (await resp.json()) as { ok?: boolean; backupFile?: string; error?: string };
      if (!resp.ok || !data.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      setVfxAnchorStatus(`${label}（已写入 JSON）`);
    } catch (err) {
      setVfxAnchorStatus(
        `${label}（仅本地缓存：${err instanceof Error ? err.message : String(err)}）`,
        true
      );
    }
  };

  function updateVfxBadge() {
    const meta = PIXEL_VFX_CATALOG.find((m) => m.id === state.selectedVfx)!;
    const prof = getEffectiveVfxDefaultAnchor(state.selectedVfx);
    vfxAnchorDraft = cloneVfxAnchorProfile(prof);
    if (vfxStageBadge) {
      vfxStageBadge.textContent = `${meta.category} · ${meta.name}（${formatVfxAnchorSummary(prof)}）`;
    }
    if (vfxAnchorKindBadge) {
      vfxAnchorKindBadge.textContent = `${meta.name} (${meta.id})`;
    }
    vfxDefaultAnchorEditor?.setValue(vfxAnchorDraft, state.selectedVfx, false);
  }

  if (vfxDefaultAnchorEditorEl) {
    vfxDefaultAnchorEditor = mountVfxAnchorProfileEditor(vfxDefaultAnchorEditorEl, {
      onChange: (nextProfile) => {
        vfxAnchorDraft = cloneVfxAnchorProfile(nextProfile);
        const cat = getActiveSkillVfxCatalog();
        setVfxDefaultAnchor(cat, state.selectedVfx, vfxAnchorDraft);
        saveActiveSkillVfxCatalog(cat);
        refreshVfxCardAnchorBadges();
        const meta = PIXEL_VFX_CATALOG.find((m) => m.id === state.selectedVfx)!;
        if (vfxStageBadge) {
          vfxStageBadge.textContent = `${meta.category} · ${meta.name}（${formatVfxAnchorSummary(vfxAnchorDraft)}）`;
        }
        setVfxAnchorStatus('已在演武台实时生效（点击保存可覆盖写入磁盘 JSON）');
        window.dispatchEvent(new CustomEvent('vfx_catalog_updated'));
      },
    });
  }

  btnVfxDefaultAnchorSave?.addEventListener('click', () => {
    const meta = PIXEL_VFX_CATALOG.find((m) => m.id === state.selectedVfx)!;
    void persistVfxDefaultAnchorToDisk(
      state.selectedVfx,
      vfxAnchorDraft,
      `已保存「${meta.name}」默认锚点`
    );
  });

  btnVfxDefaultAnchorReset?.addEventListener('click', () => {
    const meta = PIXEL_VFX_CATALOG.find((m) => m.id === state.selectedVfx)!;
    void persistVfxDefaultAnchorToDisk(
      state.selectedVfx,
      null,
      `已恢复「${meta.name}」内置默认锚点`
    ).then(() => updateVfxBadge());
  });

  if (vfxGridEl) {
    vfxGridEl.innerHTML = '';
    for (const meta of PIXEL_VFX_CATALOG) {
      const card = document.createElement('div');
      card.className = `unit-card${meta.id === state.selectedVfx ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:#f5c65c">${meta.name}</span>
          <span class="unit-tag">${meta.category}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="310" height="176"></canvas>
        </div>
        <div class="vfx-anchor-badge" style="font-size:10.5px;color:#38bdf8;margin-bottom:4px;font-family:Consolas,monospace;"></div>
        <div class="unit-sig"><b style="color:#e2e8f0">${meta.examples}</b><br/>${meta.desc}</div>
      `;
      const cv = card.querySelector('canvas')!;
      const anchorBadge = card.querySelector<HTMLElement>('.vfx-anchor-badge')!;
      vfxCanvases.set(meta.id, cv);
      vfxCardEls.set(meta.id, card);
      vfxCardAnchorBadgeEls.set(meta.id, anchorBadge);
      card.addEventListener('click', () => {
        state.selectedVfx = meta.id;
        state.vfxReplayOffsetMs = performance.now();
        vfxCardEls.forEach((el, id) => el.classList.toggle('selected', id === meta.id));
        updateVfxBadge();
        persistViewState(true);
      });
      vfxGridEl.appendChild(card);
    }
  }
  refreshVfxCardAnchorBadges();
  updateVfxBadge();
  window.addEventListener('vfx_catalog_updated', () => {
    refreshVfxCardAnchorBadges();
    updateVfxBadge();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-vfx-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-vfx-theme]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.vfxThemeOverride = (btn.dataset.vfxTheme as PixelVfxTheme | 'auto') || 'auto';
      persistViewState(true);
    });
  });

  const sliderVfxSpeed = document.getElementById('slider-vfx-speed') as HTMLInputElement | null;
  const lblVfxSpeed = document.getElementById('lbl-vfx-speed');
  if (sliderVfxSpeed) {
    sliderVfxSpeed.value = String(Math.round(state.vfxSpeed * 100));
    if (lblVfxSpeed) lblVfxSpeed.textContent = `${state.vfxSpeed.toFixed(1)}×`;
  }
  sliderVfxSpeed?.addEventListener('input', () => {
    state.vfxSpeed = (Number(sliderVfxSpeed.value) || 100) / 100;
    if (lblVfxSpeed) lblVfxSpeed.textContent = `${state.vfxSpeed.toFixed(1)}×`;
    persistViewState(false);
  });

  const vfxArenaCanvas = document.getElementById('vfx-arena-canvas') as HTMLCanvasElement | null;
  vfxArenaCanvas?.addEventListener('click', () => {
    state.vfxReplayOffsetMs = performance.now();
  });

  // ==================== 页签 3：影牙城堡 5 Boss + 6 Add + 3 地形 ====================
  const sfkBossGrid = document.getElementById('sfk-boss-grid');
  const sfkBossCanvases = new Map<SfkBossId, HTMLCanvasElement>();
  const sfkBossCardEls = new Map<SfkBossId, HTMLElement>();
  const sfkStageBadge = document.getElementById('sfk-stage-badge');

  function updateSfkBadge() {
    const meta = SFK_BOSSES_META.find((m) => m.id === state.selectedSfkBoss)!;
    if (sfkStageBadge) {
      sfkStageBadge.textContent = `${meta.name} · ${meta.title}`;
      sfkStageBadge.style.color = meta.accent;
    }
  }

  if (sfkBossGrid) {
    sfkBossGrid.innerHTML = '';
    for (const meta of SFK_BOSSES_META) {
      const card = document.createElement('div');
      card.className = `unit-card${meta.id === state.selectedSfkBoss ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.title}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="250" height="205"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      sfkBossCanvases.set(meta.id, card.querySelector('canvas')!);
      sfkBossCardEls.set(meta.id, card);
      card.addEventListener('click', () => {
        state.selectedSfkBoss = meta.id;
        sfkBossCardEls.forEach((el, id) => el.classList.toggle('selected', id === meta.id));
        updateSfkBadge();
        persistViewState(true);
      });
      sfkBossGrid.appendChild(card);
    }
  }
  updateSfkBadge();

  const sfkAddGrid = document.getElementById('sfk-add-grid');
  const sfkAddCanvases = new Map<SfkAddId, HTMLCanvasElement>();
  if (sfkAddGrid) {
    sfkAddGrid.innerHTML = '';
    for (const meta of SFK_ADDS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.role}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="190" height="150"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      sfkAddCanvases.set(meta.id, card.querySelector('canvas')!);
      sfkAddGrid.appendChild(card);
    }
  }

  const sfkPropGrid = document.getElementById('sfk-prop-grid');
  const sfkPropCanvases = new Map<SfkPropId, HTMLCanvasElement>();
  if (sfkPropGrid) {
    sfkPropGrid.innerHTML = '';
    for (const meta of SFK_PROPS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:#f5c65c">${meta.name}</span>
          <span class="unit-tag">${meta.category}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="360" height="180"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      sfkPropCanvases.set(meta.id, card.querySelector('canvas')!);
      sfkPropGrid.appendChild(card);
    }
  }

  document.querySelectorAll<HTMLButtonElement>('[data-sfk-action]').forEach((btn) => {
    btn.classList.toggle('active', (btn.dataset.sfkAction || 'idle') === state.sfkAction);
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sfk-action]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.sfkAction = (btn.dataset.sfkAction as PixelAction) || 'idle';
      persistViewState(true);
    });
  });

  const sliderSfkAngle = document.getElementById('slider-sfk-angle') as HTMLInputElement | null;
  const chkSfkAutoSpin = document.getElementById('chk-sfk-autospin') as HTMLInputElement | null;
  if (sliderSfkAngle) sliderSfkAngle.value = String(Math.round((state.sfkRad * 180) / Math.PI));
  if (chkSfkAutoSpin) chkSfkAutoSpin.checked = state.sfkAutoSpin;
  sliderSfkAngle?.addEventListener('input', () => {
    state.sfkAutoSpin = false;
    if (chkSfkAutoSpin) chkSfkAutoSpin.checked = false;
    state.sfkRad = normAngle(((Number(sliderSfkAngle.value) || 0) * Math.PI) / 180);
    persistViewState(false);
  });
  chkSfkAutoSpin?.addEventListener('change', () => {
    state.sfkAutoSpin = chkSfkAutoSpin.checked;
    persistViewState(true);
  });

  const sfkArenaCanvas = document.getElementById('sfk-arena-canvas') as HTMLCanvasElement | null;
  sfkArenaCanvas?.addEventListener('click', (e) => {
    const rect = sfkArenaCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * sfkArenaCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * sfkArenaCanvas.height;
    sfkArena.druidTx = Math.max(70, Math.min(sfkArenaCanvas.width - 70, x));
    sfkArena.druidTy = Math.max(76, Math.min(sfkArenaCanvas.height - 46, y));
  });

  // ==================== 页签 4：死亡矿井 6 Boss + 6 Add + 4 地形 ====================
  const dmBossGrid = document.getElementById('dm-boss-grid');
  const dmBossCanvases = new Map<DmBossId, HTMLCanvasElement>();
  const dmBossCardEls = new Map<DmBossId, HTMLElement>();
  const dmStageBadge = document.getElementById('dm-stage-badge');

  function updateDmBadge() {
    const meta = DM_BOSSES_META.find((m) => m.id === state.selectedDmBoss)!;
    if (dmStageBadge) {
      dmStageBadge.textContent = `${meta.name} · ${meta.title}`;
      dmStageBadge.style.color = meta.accent;
    }
  }

  if (dmBossGrid) {
    dmBossGrid.innerHTML = '';
    for (const meta of DM_BOSSES_META) {
      const card = document.createElement('div');
      card.className = `unit-card${meta.id === state.selectedDmBoss ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.title}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="260" height="205"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      dmBossCanvases.set(meta.id, card.querySelector('canvas')!);
      dmBossCardEls.set(meta.id, card);
      card.addEventListener('click', () => {
        state.selectedDmBoss = meta.id;
        dmBossCardEls.forEach((el, id) => el.classList.toggle('selected', id === meta.id));
        updateDmBadge();
      });
      dmBossGrid.appendChild(card);
    }
  }
  updateDmBadge();

  const dmAddGrid = document.getElementById('dm-add-grid');
  const dmAddCanvases = new Map<DmAddId, HTMLCanvasElement>();
  if (dmAddGrid) {
    dmAddGrid.innerHTML = '';
    for (const meta of DM_ADDS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.role}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="190" height="150"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      dmAddCanvases.set(meta.id, card.querySelector('canvas')!);
      dmAddGrid.appendChild(card);
    }
  }

  const dmPropGrid = document.getElementById('dm-prop-grid');
  const dmPropCanvases = new Map<DmPropId, HTMLCanvasElement>();
  if (dmPropGrid) {
    dmPropGrid.innerHTML = '';
    for (const meta of DM_PROPS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:#f5c65c">${meta.name}</span>
          <span class="unit-tag">${meta.category}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="300" height="170"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      dmPropCanvases.set(meta.id, card.querySelector('canvas')!);
      dmPropGrid.appendChild(card);
    }
  }

  const dmVfxGrid = document.getElementById('dm-vfx-grid');
  const dmVfxBadge = document.getElementById('dm-vfx-badge');
  let selectedDmVfx: 'full_screen_mist' | 'charge_afterimage' = 'full_screen_mist';
  const dmVfxCanvases = new Map<string, HTMLCanvasElement>();
  const dmVfxCardEls = new Map<string, HTMLElement>();
  if (dmVfxGrid) {
    dmVfxGrid.innerHTML = '';
    const dmVfxItems: Array<{
      id: 'full_screen_mist' | 'charge_afterimage';
      name: string;
      tag: string;
      accent: string;
      sig: string;
    }> = [
      {
        id: 'full_screen_mist',
        name: '全屏迷雾',
        tag: '撕心船长 · 迷雾降临机制',
        accent: '#c084fc',
        sig: '翻涌暗影迷雾团块 + 暗雾压制层 + 游走灵火微粒',
      },
      {
        id: 'charge_afterimage',
        name: '冲锋残影',
        tag: '撕心船长 · 撕喉冲锋机制',
        accent: '#fb923c',
        sig: '沿突进路径递减残影 + 破空风线 + 终点冲击环',
      },
    ];
    for (const item of dmVfxItems) {
      const card = document.createElement('div');
      card.className = `unit-card${item.id === selectedDmVfx ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${item.accent}">${item.name}</span>
          <span class="unit-tag">${item.tag}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="340" height="175"></canvas>
        </div>
        <div class="unit-sig">${item.sig}</div>
      `;
      dmVfxCanvases.set(item.id, card.querySelector('canvas')!);
      dmVfxCardEls.set(item.id, card);
      card.addEventListener('click', () => {
        selectedDmVfx = item.id;
        dmVfxCardEls.forEach((el, id) => el.classList.toggle('selected', id === item.id));
        if (dmVfxBadge) dmVfxBadge.textContent = `${item.name} · ${item.tag}`;
      });
      dmVfxGrid.appendChild(card);
    }
  }

  document.querySelectorAll<HTMLButtonElement>('[data-dm-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-dm-action]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.dmAction = (btn.dataset.dmAction as PixelAction) || 'idle';
    });
  });

  const sliderDmAngle = document.getElementById('slider-dm-angle') as HTMLInputElement | null;
  const chkDmAutoSpin = document.getElementById('chk-dm-autospin') as HTMLInputElement | null;
  sliderDmAngle?.addEventListener('input', () => {
    state.dmAutoSpin = false;
    if (chkDmAutoSpin) chkDmAutoSpin.checked = false;
    state.dmRad = normAngle(((Number(sliderDmAngle.value) || 0) * Math.PI) / 180);
  });
  chkDmAutoSpin?.addEventListener('change', () => {
    state.dmAutoSpin = chkDmAutoSpin.checked;
  });

  const dmArenaCanvas = document.getElementById('dm-arena-canvas') as HTMLCanvasElement | null;
  dmArenaCanvas?.addEventListener('click', (e) => {
    const rect = dmArenaCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * dmArenaCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * dmArenaCanvas.height;
    dmArena.heroTx = Math.max(70, Math.min(dmArenaCanvas.width - 70, x));
    dmArena.heroTy = Math.max(76, Math.min(dmArenaCanvas.height - 46, y));
  });

  // ==================== 页签 5：祖尔格拉布 5 Boss + 6 Add + 6 地形 ====================
  const zgBossGrid = document.getElementById('zg-boss-grid');
  const zgBossCanvases = new Map<ZgBossId, HTMLCanvasElement>();
  const zgBossCardEls = new Map<ZgBossId, HTMLElement>();
  const zgStageBadge = document.getElementById('zg-stage-badge');

  function updateZgBadge() {
    const meta = ZG_BOSSES_META.find((m) => m.id === state.selectedZgBoss)!;
    if (zgStageBadge) {
      zgStageBadge.textContent = `${meta.name} · ${meta.title}`;
      zgStageBadge.style.color = meta.accent;
    }
  }

  if (zgBossGrid) {
    zgBossGrid.innerHTML = '';
    for (const meta of ZG_BOSSES_META) {
      const card = document.createElement('div');
      card.className = `unit-card${meta.id === state.selectedZgBoss ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.title}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="250" height="205"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      zgBossCanvases.set(meta.id, card.querySelector('canvas')!);
      zgBossCardEls.set(meta.id, card);
      card.addEventListener('click', () => {
        state.selectedZgBoss = meta.id;
        zgBossCardEls.forEach((el, id) => el.classList.toggle('selected', id === meta.id));
        updateZgBadge();
      });
      zgBossGrid.appendChild(card);
    }
  }
  updateZgBadge();

  const zgAddGrid = document.getElementById('zg-add-grid');
  const zgAddCanvases = new Map<ZgAddId, HTMLCanvasElement>();
  if (zgAddGrid) {
    zgAddGrid.innerHTML = '';
    for (const meta of ZG_ADDS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.role}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="190" height="150"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      zgAddCanvases.set(meta.id, card.querySelector('canvas')!);
      zgAddGrid.appendChild(card);
    }
  }

  const zgPropGrid = document.getElementById('zg-prop-grid');
  const zgPropCanvases = new Map<ZgPropId, HTMLCanvasElement>();
  if (zgPropGrid) {
    zgPropGrid.innerHTML = '';
    for (const meta of ZG_PROPS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:#f5c65c">${meta.name}</span>
          <span class="unit-tag">${meta.category}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="340" height="170"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      zgPropCanvases.set(meta.id, card.querySelector('canvas')!);
      zgPropGrid.appendChild(card);
    }
  }

  const zgVfxGrid = document.getElementById('zg-vfx-grid');
  const zgVfxBadge = document.getElementById('zg-vfx-badge');
  let selectedZgVfx: 'full_screen_mist' = 'full_screen_mist';
  const zgVfxCanvases = new Map<string, HTMLCanvasElement>();
  const zgVfxCardEls = new Map<string, HTMLElement>();
  if (zgVfxGrid) {
    zgVfxGrid.innerHTML = '';
    const zgVfxItems = [
      {
        id: 'full_screen_mist',
        name: '全屏迷雾',
        tag: '哈卡之影灵界 · 迷雾压制机制',
        sig: '翻涌虚空紫雾团块 + 灵界暗雾压制层 + 游走灵火微粒',
      },
    ];
    for (const item of zgVfxItems) {
      const card = document.createElement('div');
      card.className = `unit-card${item.id === selectedZgVfx ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:#c084fc">${item.name}</span>
          <span class="unit-tag">${item.tag}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="340" height="175"></canvas>
        </div>
        <div class="unit-sig">${item.sig}</div>
      `;
      zgVfxCanvases.set(item.id, card.querySelector('canvas')!);
      zgVfxCardEls.set(item.id, card);
      card.addEventListener('click', () => {
        selectedZgVfx = 'full_screen_mist';
        zgVfxCardEls.forEach((el, id) => el.classList.toggle('selected', id === item.id));
        if (zgVfxBadge) zgVfxBadge.textContent = `${item.name} · ${item.tag}`;
      });
      zgVfxGrid.appendChild(card);
    }
  }

  document.querySelectorAll<HTMLButtonElement>('[data-zg-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-zg-action]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.zgAction = (btn.dataset.zgAction as PixelAction) || 'idle';
    });
  });

  const sliderZgAngle = document.getElementById('slider-zg-angle') as HTMLInputElement | null;
  const chkZgAutoSpin = document.getElementById('chk-zg-autospin') as HTMLInputElement | null;
  sliderZgAngle?.addEventListener('input', () => {
    state.zgAutoSpin = false;
    if (chkZgAutoSpin) chkZgAutoSpin.checked = false;
    state.zgRad = normAngle(((Number(sliderZgAngle.value) || 0) * Math.PI) / 180);
  });
  chkZgAutoSpin?.addEventListener('change', () => {
    state.zgAutoSpin = chkZgAutoSpin.checked;
  });

  const zgArenaCanvas = document.getElementById('zg-arena-canvas') as HTMLCanvasElement | null;
  zgArenaCanvas?.addEventListener('click', (e) => {
    const rect = zgArenaCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * zgArenaCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * zgArenaCanvas.height;
    zgArena.heroTx = Math.max(70, Math.min(zgArenaCanvas.width - 70, x));
    zgArena.heroTy = Math.max(76, Math.min(zgArenaCanvas.height - 46, y));
  });

  // ==================== 页签 6：血色修道院 7 Boss + 6 Add + 4 地形 ====================
  const smBossGrid = document.getElementById('sm-boss-grid');
  const smBossCanvases = new Map<SmBossId, HTMLCanvasElement>();
  const smBossCardEls = new Map<SmBossId, HTMLElement>();
  const smStageBadge = document.getElementById('sm-stage-badge');

  function updateSmBadge() {
    const meta = SM_BOSSES_META.find((m) => m.id === state.selectedSmBoss)!;
    if (smStageBadge) {
      smStageBadge.textContent = `${meta.name} · ${meta.title}`;
      smStageBadge.style.color = meta.accent;
    }
  }

  if (smBossGrid) {
    smBossGrid.innerHTML = '';
    for (const meta of SM_BOSSES_META) {
      const card = document.createElement('div');
      card.className = `unit-card${meta.id === state.selectedSmBoss ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.title}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="260" height="205"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      smBossCanvases.set(meta.id, card.querySelector('canvas')!);
      smBossCardEls.set(meta.id, card);
      card.addEventListener('click', () => {
        state.selectedSmBoss = meta.id;
        smBossCardEls.forEach((el, id) => el.classList.toggle('selected', id === meta.id));
        updateSmBadge();
      });
      smBossGrid.appendChild(card);
    }
  }
  updateSmBadge();

  const smAddGrid = document.getElementById('sm-add-grid');
  const smAddCanvases = new Map<SmAddId, HTMLCanvasElement>();
  if (smAddGrid) {
    smAddGrid.innerHTML = '';
    for (const meta of SM_ADDS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.role}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="190" height="150"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      smAddCanvases.set(meta.id, card.querySelector('canvas')!);
      smAddGrid.appendChild(card);
    }
  }

  const smPropGrid = document.getElementById('sm-prop-grid');
  const smPropCanvases = new Map<SmPropId, HTMLCanvasElement>();
  if (smPropGrid) {
    smPropGrid.innerHTML = '';
    for (const meta of SM_PROPS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:#f5c65c">${meta.name}</span>
          <span class="unit-tag">${meta.category}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="310" height="175"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      smPropCanvases.set(meta.id, card.querySelector('canvas')!);
      smPropGrid.appendChild(card);
    }
  }

  const smVfxGrid = document.getElementById('sm-vfx-grid');
  const smVfxBadge = document.getElementById('sm-vfx-badge');
  let selectedSmVfx: 'sm_resurrection_pillar' = 'sm_resurrection_pillar';
  const smVfxCanvases = new Map<string, HTMLCanvasElement>();
  const smVfxCardEls = new Map<string, HTMLElement>();
  if (smVfxGrid) {
    smVfxGrid.innerHTML = '';
    const smVfxItems = [
      {
        id: 'sm_resurrection_pillar',
        name: '圣光复活光柱',
        tag: '怀特迈恩 · 大教堂机制',
        sig: '地面六芒圣光阵 + 垂直圣光光柱（随高度渐隐） + 向上升腾圣光微粒',
      },
    ];
    for (const item of smVfxItems) {
      const card = document.createElement('div');
      card.className = `unit-card${item.id === selectedSmVfx ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:#facc15">${item.name}</span>
          <span class="unit-tag">${item.tag}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="340" height="175"></canvas>
        </div>
        <div class="unit-sig">${item.sig}</div>
      `;
      smVfxCanvases.set(item.id, card.querySelector('canvas')!);
      smVfxCardEls.set(item.id, card);
      card.addEventListener('click', () => {
        selectedSmVfx = 'sm_resurrection_pillar';
        smVfxCardEls.forEach((el, id) => el.classList.toggle('selected', id === item.id));
        if (smVfxBadge) smVfxBadge.textContent = `${item.name} · ${item.tag}`;
      });
      smVfxGrid.appendChild(card);
    }
  }

  document.querySelectorAll<HTMLButtonElement>('[data-sm-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sm-action]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.smAction = (btn.dataset.smAction as PixelAction) || 'idle';
    });
  });

  const sliderSmAngle = document.getElementById('slider-sm-angle') as HTMLInputElement | null;
  const chkSmAutoSpin = document.getElementById('chk-sm-autospin') as HTMLInputElement | null;
  sliderSmAngle?.addEventListener('input', () => {
    state.smAutoSpin = false;
    if (chkSmAutoSpin) chkSmAutoSpin.checked = false;
    state.smRad = normAngle(((Number(sliderSmAngle.value) || 0) * Math.PI) / 180);
  });
  chkSmAutoSpin?.addEventListener('change', () => {
    state.smAutoSpin = chkSmAutoSpin.checked;
  });

  const smArenaCanvas = document.getElementById('sm-arena-canvas') as HTMLCanvasElement | null;
  smArenaCanvas?.addEventListener('click', (e) => {
    const rect = smArenaCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * smArenaCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * smArenaCanvas.height;
    smArena.heroTx = Math.max(70, Math.min(smArenaCanvas.width - 70, x));
    smArena.heroTy = Math.max(76, Math.min(smArenaCanvas.height - 46, y));
  });

  // ==================== 页签 7：全 6 副本元素盘点卡片 ====================
  interface PlaceholderSlot {
    id: string;
    label: string;
    role: string;
    accent: string;
    sig: string;
  }

  function drawPlaceholderCardCanvas(
    cv: HTMLCanvasElement,
    title: string,
    sub: string,
    accent: string,
    now: number
  ) {
    const ctx = cv.getContext('2d')!;
    drawStoneFloor(ctx, cv.width, cv.height);
    const pulse = 0.25 + Math.sin(now * 0.005) * 0.08;
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, 14, cv.width - 28, cv.height - 28);
    ctx.setLineDash([]);
    ctx.fillStyle = accent;
    ctx.globalAlpha = pulse;
    ctx.fillRect(16, 16, cv.width - 32, cv.height - 32);
    ctx.globalAlpha = 0.9;
    ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, cv.width / 2, cv.height / 2 - 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11.5px "Microsoft YaHei", sans-serif';
    ctx.fillText(sub, cv.width / 2, cv.height / 2 + 16);
    ctx.restore();
  }

  function mountPlaceholderGrid(
    gridId: string,
    slots: PlaceholderSlot[],
    canvasW: number,
    canvasH: number,
    getSelectedId: () => string,
    onSelect: (slot: PlaceholderSlot) => void
  ) {
    const gridEl = document.getElementById(gridId);
    const canvases = new Map<string, HTMLCanvasElement>();
    const cardEls = new Map<string, HTMLElement>();
    if (!gridEl) return { canvases };
    gridEl.innerHTML = '';
    for (const slot of slots) {
      const card = document.createElement('div');
      card.className = `unit-card${slot.id === getSelectedId() ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${slot.accent}">${slot.label}</span>
          <span class="unit-tag">${slot.role}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="${canvasW}" height="${canvasH}"></canvas>
        </div>
        <div class="unit-sig">${slot.sig}</div>
      `;
      canvases.set(slot.id, card.querySelector('canvas')!);
      cardEls.set(slot.id, card);
      card.addEventListener('click', () => {
        onSelect(slot);
        cardEls.forEach((el, id) => el.classList.toggle('selected', id === slot.id));
      });
      gridEl.appendChild(card);
    }
    return { canvases };
  }

  // ==================== 页签 8：斯坦索姆 4 Boss + 6 Add + 3 地形 ====================
  const shBossGridEl = document.getElementById('sh-boss-grid');
  const shBossCanvases = new Map<ShBossId, HTMLCanvasElement>();
  const shBossCardEls = new Map<ShBossId, HTMLElement>();
  const shBossBadge = document.getElementById('sh-boss-badge');
  const shStageBadge = document.getElementById('sh-stage-badge');

  function updateShLabels() {
    const meta = SH_BOSSES_META.find((m) => m.id === state.selectedShBoss) ?? SH_BOSSES_META[0]!;
    if (shBossBadge) {
      shBossBadge.textContent = `${meta.name} · ${meta.title}`;
      shBossBadge.style.color = meta.accent;
    }
    if (shStageBadge) {
      shStageBadge.textContent = `${meta.name} · ${meta.title}`;
      shStageBadge.style.color = meta.accent;
    }
  }

  if (shBossGridEl) {
    shBossGridEl.innerHTML = '';
    for (const meta of SH_BOSSES_META) {
      const card = document.createElement('div');
      card.className = `unit-card${meta.id === state.selectedShBoss ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.title}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="260" height="205"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      shBossCanvases.set(meta.id, card.querySelector('canvas')!);
      shBossCardEls.set(meta.id, card);
      card.addEventListener('click', () => {
        state.selectedShBoss = meta.id;
        shBossCardEls.forEach((el, id) => el.classList.toggle('selected', id === meta.id));
        updateShLabels();
        persistViewState(true);
      });
      shBossGridEl.appendChild(card);
    }
  }
  updateShLabels();

  const shAddGridEl = document.getElementById('sh-add-grid');
  const shAddCanvases = new Map<ShAddId, HTMLCanvasElement>();
  if (shAddGridEl) {
    shAddGridEl.innerHTML = '';
    for (const meta of SH_ADDS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.role}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="190" height="150"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      shAddCanvases.set(meta.id, card.querySelector('canvas')!);
      shAddGridEl.appendChild(card);
    }
  }

  const shPropGridEl = document.getElementById('sh-prop-grid');
  const shPropCanvases = new Map<ShPropId, HTMLCanvasElement>();
  if (shPropGridEl) {
    shPropGridEl.innerHTML = '';
    for (const meta of SH_PROPS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.category}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="340" height="175"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      shPropCanvases.set(meta.id, card.querySelector('canvas')!);
      shPropGridEl.appendChild(card);
    }
  }

  const shVfxGrid = document.getElementById('sh-vfx-grid');
  const shVfxBadge = document.getElementById('sh-vfx-badge');
  let selectedShVfx: 'sh_death_pact_beam' = 'sh_death_pact_beam';
  const shVfxCanvases = new Map<string, HTMLCanvasElement>();
  const shVfxCardEls = new Map<string, HTMLElement>();
  if (shVfxGrid) {
    shVfxGrid.innerHTML = '';
    const shVfxItems = [
      {
        id: 'sh_death_pact_beam',
        name: '死亡契约光束',
        tag: '瑞文戴尔男爵 · 吞噬骷髅机制',
        sig: '骷髅源点魂环 + 双股紫青契约光束 + 向男爵灌注的奔涌魂能节点',
      },
    ];
    for (const item of shVfxItems) {
      const card = document.createElement('div');
      card.className = `unit-card${item.id === selectedShVfx ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:#c084fc">${item.name}</span>
          <span class="unit-tag">${item.tag}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="340" height="175"></canvas>
        </div>
        <div class="unit-sig">${item.sig}</div>
      `;
      shVfxCanvases.set(item.id, card.querySelector('canvas')!);
      shVfxCardEls.set(item.id, card);
      card.addEventListener('click', () => {
        selectedShVfx = 'sh_death_pact_beam';
        shVfxCardEls.forEach((el, id) => el.classList.toggle('selected', id === item.id));
        if (shVfxBadge) shVfxBadge.textContent = `${item.name} · ${item.tag}`;
      });
      shVfxGrid.appendChild(card);
    }
  }

  document.querySelectorAll<HTMLButtonElement>('[data-sh-action]').forEach((btn) => {
    btn.classList.toggle('active', (btn.dataset.shAction || 'idle') === state.shAction);
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sh-action]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.shAction = (btn.dataset.shAction as PixelAction) || 'idle';
      persistViewState(true);
    });
  });
  const sliderShAngle = document.getElementById('slider-sh-angle') as HTMLInputElement | null;
  const chkShAutoSpin = document.getElementById('chk-sh-autospin') as HTMLInputElement | null;
  if (sliderShAngle) sliderShAngle.value = String(Math.round((state.shRad * 180) / Math.PI));
  if (chkShAutoSpin) chkShAutoSpin.checked = state.shAutoSpin;
  sliderShAngle?.addEventListener('input', () => {
    state.shAutoSpin = false;
    if (chkShAutoSpin) chkShAutoSpin.checked = false;
    state.shRad = normAngle(((Number(sliderShAngle.value) || 0) * Math.PI) / 180);
    persistViewState(false);
  });
  chkShAutoSpin?.addEventListener('change', () => {
    state.shAutoSpin = chkShAutoSpin.checked;
    persistViewState(true);
  });
  const shArenaCanvas = document.getElementById('sh-arena-canvas') as HTMLCanvasElement | null;
  shArenaCanvas?.addEventListener('click', (e) => {
    const rect = shArenaCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * shArenaCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * shArenaCanvas.height;
    shArena.heroTx = Math.max(70, Math.min(shArenaCanvas.width - 70, x));
    shArena.heroTy = Math.max(76, Math.min(shArenaCanvas.height - 46, y));
  });

  // ==================== 页签 9：巨龙之魂 8 Boss + 6 Add + 3 地形 ====================
  const dsBossGridEl = document.getElementById('ds-boss-grid');
  const dsBossCanvases = new Map<Exclude<DsBossId, 'kohcrom'>, HTMLCanvasElement>();
  const dsBossCardEls = new Map<Exclude<DsBossId, 'kohcrom'>, HTMLElement>();
  const dsBossBadge = document.getElementById('ds-boss-badge');
  const dsStageBadge = document.getElementById('ds-stage-badge');

  function updateDsLabels() {
    const meta = DS_BOSSES_META.find((m) => m.id === state.selectedDsBoss) ?? DS_BOSSES_META[0]!;
    if (dsBossBadge) {
      dsBossBadge.textContent = `${meta.name} · ${meta.title}`;
      dsBossBadge.style.color = meta.accent;
    }
    if (dsStageBadge) {
      dsStageBadge.textContent = `${meta.name} · ${meta.title}`;
      dsStageBadge.style.color = meta.accent;
    }
  }

  if (dsBossGridEl) {
    dsBossGridEl.innerHTML = '';
    for (const meta of DS_BOSSES_META) {
      const card = document.createElement('div');
      card.className = `unit-card${meta.id === state.selectedDsBoss ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.title}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="260" height="205"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      dsBossCanvases.set(meta.id, card.querySelector('canvas')!);
      dsBossCardEls.set(meta.id, card);
      card.addEventListener('click', () => {
        state.selectedDsBoss = meta.id;
        dsBossCardEls.forEach((el, id) => el.classList.toggle('selected', id === meta.id));
        updateDsLabels();
        persistViewState(true);
      });
      dsBossGridEl.appendChild(card);
    }
  }
  updateDsLabels();

  const dsAddGridEl = document.getElementById('ds-add-grid');
  const dsAddCanvases = new Map<DsAddId, HTMLCanvasElement>();
  if (dsAddGridEl) {
    dsAddGridEl.innerHTML = '';
    for (const meta of DS_ADDS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.role}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="190" height="150"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      dsAddCanvases.set(meta.id, card.querySelector('canvas')!);
      dsAddGridEl.appendChild(card);
    }
  }

  const dsPropGridEl = document.getElementById('ds-prop-grid');
  const dsPropCanvases = new Map<DsPropId, HTMLCanvasElement>();
  if (dsPropGridEl) {
    dsPropGridEl.innerHTML = '';
    for (const meta of DS_PROPS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.category}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="340" height="175"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      dsPropCanvases.set(meta.id, card.querySelector('canvas')!);
      dsPropGridEl.appendChild(card);
    }
  }

  const dsVfxGrid = document.getElementById('ds-vfx-grid');
  const dsVfxBadge = document.getElementById('ds-vfx-badge');
  let selectedDsVfx:
    | 'ds_twilight_suppression'
    | 'ds_cataclysm_suppression'
    | 'meteor_elementium_warning' = 'ds_twilight_suppression';
  const dsVfxCanvases = new Map<string, HTMLCanvasElement>();
  const dsVfxCardEls = new Map<string, HTMLElement>();
  if (dsVfxGrid) {
    dsVfxGrid.innerHTML = '';
    const dsVfxItems: Array<{
      id: 'ds_twilight_suppression' | 'ds_cataclysm_suppression' | 'meteor_elementium_warning';
      name: string;
      tag: string;
      accent: string;
      sig: string;
    }> = [
      {
        id: 'ds_twilight_suppression',
        name: '暮光压制',
        tag: '奥卓克希昂 · 暮光时刻/领域',
        accent: '#c084fc',
        sig: '暮光结界环 + 暗紫暮光领域罩 + 纵劈紫雷与凋零光尘',
      },
      {
        id: 'ds_cataclysm_suppression',
        name: '大灾变压制',
        tag: '死亡之翼 · 大灾变全屏蓄力',
        accent: '#fb923c',
        sig: '扩张熔岩压制环 + 中心炽热火核 + 飞散余烬火星',
      },
      {
        id: 'meteor_elementium_warning',
        name: '陨石 / 源质箭落点预警',
        tag: '黑角 / 死亡之翼疯狂 · 落点坠落',
        accent: '#f59e0b',
        sig: '地面收缩落点预警圈 + 斜坠源质陨石箭 + 砸地爆裂环',
      },
    ];
    for (const item of dsVfxItems) {
      const card = document.createElement('div');
      card.className = `unit-card${item.id === selectedDsVfx ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${item.accent}">${item.name}</span>
          <span class="unit-tag">${item.tag}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="340" height="175"></canvas>
        </div>
        <div class="unit-sig">${item.sig}</div>
      `;
      dsVfxCanvases.set(item.id, card.querySelector('canvas')!);
      dsVfxCardEls.set(item.id, card);
      card.addEventListener('click', () => {
        selectedDsVfx = item.id;
        dsVfxCardEls.forEach((el, id) => el.classList.toggle('selected', id === item.id));
        if (dsVfxBadge) dsVfxBadge.textContent = `${item.name} · ${item.tag}`;
      });
      dsVfxGrid.appendChild(card);
    }
  }

  document.querySelectorAll<HTMLButtonElement>('[data-ds-action]').forEach((btn) => {
    btn.classList.toggle('active', (btn.dataset.dsAction || 'idle') === state.dsAction);
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-ds-action]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.dsAction = (btn.dataset.dsAction as PixelAction) || 'idle';
      persistViewState(true);
    });
  });
  const sliderDsAngle = document.getElementById('slider-ds-angle') as HTMLInputElement | null;
  const chkDsAutoSpin = document.getElementById('chk-ds-autospin') as HTMLInputElement | null;
  if (sliderDsAngle) sliderDsAngle.value = String(Math.round((state.dsRad * 180) / Math.PI));
  if (chkDsAutoSpin) chkDsAutoSpin.checked = state.dsAutoSpin;
  sliderDsAngle?.addEventListener('input', () => {
    state.dsAutoSpin = false;
    if (chkDsAutoSpin) chkDsAutoSpin.checked = false;
    state.dsRad = normAngle(((Number(sliderDsAngle.value) || 0) * Math.PI) / 180);
    persistViewState(false);
  });
  chkDsAutoSpin?.addEventListener('change', () => {
    state.dsAutoSpin = chkDsAutoSpin.checked;
    persistViewState(true);
  });
  const dsArenaCanvas = document.getElementById('ds-arena-canvas') as HTMLCanvasElement | null;
  dsArenaCanvas?.addEventListener('click', (e) => {
    const rect = dsArenaCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * dsArenaCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * dsArenaCanvas.height;
    dsArena.heroTx = Math.max(70, Math.min(dsArenaCanvas.width - 70, x));
    dsArena.heroTy = Math.max(76, Math.min(dsArenaCanvas.height - 46, y));
  });

  // ==================== 页签 10：通用战斗物件与职业宠物 ====================
  const commonPropGrid = document.getElementById('common-prop-grid');
  const commonPropCanvases = new Map<CommonPropId, HTMLCanvasElement>();
  if (commonPropGrid) {
    commonPropGrid.innerHTML = '';
    for (const meta of COMMON_PROPS_META) {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.category}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="240" height="176"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      commonPropCanvases.set(meta.id, card.querySelector('canvas')!);
      commonPropGrid.appendChild(card);
    }
  }

  const commonPetGrid = document.getElementById('common-pet-grid');
  const commonPetCanvases = new Map<CommonPetId, HTMLCanvasElement>();
  const commonPetCardEls = new Map<CommonPetId, HTMLElement>();
  const commonPetBadge = document.getElementById('common-pet-badge');
  const commonStageBadge = document.getElementById('common-stage-badge');

  function updateCommonLabels() {
    const meta = COMMON_PETS_META.find((m) => m.id === state.selectedCommonPet) ?? COMMON_PETS_META[0]!;
    if (commonPetBadge) {
      commonPetBadge.textContent = `${meta.name} · ${meta.role}`;
      commonPetBadge.style.color = meta.accent;
    }
    if (commonStageBadge) {
      commonStageBadge.textContent = `圣光井 + 四大图腾 + 墓碑 + 传送门 + ${meta.name}`;
    }
  }

  if (commonPetGrid) {
    commonPetGrid.innerHTML = '';
    for (const meta of COMMON_PETS_META) {
      const card = document.createElement('div');
      card.className = `unit-card${meta.id === state.selectedCommonPet ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="unit-head">
          <span style="color:${meta.accent}">${meta.name}</span>
          <span class="unit-tag">${meta.role}</span>
        </div>
        <div class="unit-canvas-wrap">
          <canvas width="240" height="176"></canvas>
        </div>
        <div class="unit-sig">${meta.signature}</div>
      `;
      commonPetCanvases.set(meta.id, card.querySelector('canvas')!);
      commonPetCardEls.set(meta.id, card);
      card.addEventListener('click', () => {
        state.selectedCommonPet = meta.id;
        commonPetCardEls.forEach((el, id) => el.classList.toggle('selected', id === meta.id));
        updateCommonLabels();
        persistViewState(true);
      });
      commonPetGrid.appendChild(card);
    }
  }
  updateCommonLabels();

  document.querySelectorAll<HTMLButtonElement>('[data-common-action]').forEach((btn) => {
    btn.classList.toggle('active', (btn.dataset.commonAction || 'move') === state.commonAction);
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-common-action]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.commonAction = (btn.dataset.commonAction as PixelAction) || 'idle';
      persistViewState(true);
    });
  });

  const sliderCommonAngle = document.getElementById('slider-common-angle') as HTMLInputElement | null;
  const chkCommonAutoSpin = document.getElementById('chk-common-autospin') as HTMLInputElement | null;
  if (sliderCommonAngle) sliderCommonAngle.value = String(Math.round((state.commonRad * 180) / Math.PI));
  if (chkCommonAutoSpin) chkCommonAutoSpin.checked = state.commonAutoSpin;
  sliderCommonAngle?.addEventListener('input', () => {
    state.commonAutoSpin = false;
    if (chkCommonAutoSpin) chkCommonAutoSpin.checked = false;
    state.commonRad = normAngle(((Number(sliderCommonAngle.value) || 0) * Math.PI) / 180);
    persistViewState(false);
  });
  chkCommonAutoSpin?.addEventListener('change', () => {
    state.commonAutoSpin = chkCommonAutoSpin.checked;
    persistViewState(true);
  });

  const commonArenaCanvas = document.getElementById('common-arena-canvas') as HTMLCanvasElement | null;
  commonArenaCanvas?.addEventListener('click', (e) => {
    const rect = commonArenaCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * commonArenaCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * commonArenaCanvas.height;
    commonArena.heroTx = Math.max(70, Math.min(commonArenaCanvas.width - 70, x));
    commonArena.heroTy = Math.max(76, Math.min(commonArenaCanvas.height - 46, y));
  });

  // ==================== 八向模型实际支持方向数自动检测与徽章展示 ====================
  const dirSupportProbeCanvas = document.createElement('canvas');
  dirSupportProbeCanvas.width = 96;
  dirSupportProbeCanvas.height = 96;
  const dirSupportProbeCtx = dirSupportProbeCanvas.getContext('2d', { willReadFrequently: true });
  const dirSupportCountCache = new Map<string, number>();

  function measureEightDirSupportCount(
    cacheKey: string,
    drawAtYaw: (ctx: CanvasRenderingContext2D, yawRad: number) => void
  ): number {
    const cached = dirSupportCountCache.get(cacheKey);
    if (cached !== undefined) return cached;
    if (!dirSupportProbeCtx) return 8;
    const hashes = new Set<string>();
    const W = dirSupportProbeCanvas.width;
    const H = dirSupportProbeCanvas.height;
    for (let d = 0; d < 8; d++) {
      const yawRad = facingDirToRad(d as FacingDir);
      dirSupportProbeCtx.clearRect(0, 0, W, H);
      drawAtYaw(dirSupportProbeCtx, yawRad);
      const data = dirSupportProbeCtx.getImageData(0, 0, W, H).data;
      let h1 = 0x811c9dc5;
      let h2 = 0x9e3779b9;
      let nonZero = 0;
      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3]!;
        if (a === 0) continue;
        nonZero++;
        const px = (data[i]! << 24) ^ (data[i + 1]! << 16) ^ (data[i + 2]! << 8) ^ a;
        h1 = Math.imul(h1 ^ (px ^ i), 0x01000193);
        h2 = Math.imul(h2 ^ ((px >>> 1) ^ (i * 31)), 0x85ebca6b);
      }
      hashes.add(`${nonZero}:${h1 >>> 0}:${h2 >>> 0}`);
    }
    const count = Math.max(1, hashes.size);
    dirSupportCountCache.set(cacheKey, count);
    return count;
  }

  function attachDirCountBadge(canvas: HTMLCanvasElement | undefined, count: number): void {
    const card = canvas?.closest('.unit-card');
    const head = card?.querySelector('.unit-head');
    if (!head || head.querySelector('.unit-dir-badge')) return;
    const badge = document.createElement('span');
    const cls = count >= 8 ? 'dir-ok' : count >= 4 ? 'dir-mid' : 'dir-low';
    badge.className = `unit-dir-badge ${cls}`;
    badge.title = `八向模型实测支持 ${count} / 8 个独立朝向`;
    badge.textContent = `八向 ${count}/8`;
    const tag = head.querySelector('.unit-tag');
    if (tag) {
      const rightWrap = document.createElement('span');
      rightWrap.className = 'unit-head-right';
      head.insertBefore(rightWrap, tag);
      rightWrap.appendChild(badge);
      rightWrap.appendChild(tag);
    } else {
      head.appendChild(badge);
    }
  }

  function populateAllModelDirBadges(): void {
    const noRing = { ring: false } as const;
    for (const [id, cv] of cardCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`class:${id}`, (ctx, rad) =>
        renderWowClassPixel64(ctx, 48, 52, { classId: id, rad, action: 'idle', timeMs: 0, scale: 1, layers: noRing })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of sfkBossCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`sfk_boss:${id}`, (ctx, rad) =>
        renderSfkBossPixel(ctx, 48, 50, { bossId: id, rad, action: 'idle', timeMs: 0, scale: 0.9, layers: noRing })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of sfkAddCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`sfk_add:${id}`, (ctx, rad) =>
        renderSfkAddPixel(ctx, 48, 52, { addId: id, rad, timeMs: 0, scale: 1 })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of dmBossCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`dm_boss:${id}`, (ctx, rad) =>
        renderDmBossPixel(ctx, 48, 50, { bossId: id, rad, action: 'idle', timeMs: 0, scale: 0.9, layers: noRing })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of dmAddCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`dm_add:${id}`, (ctx, rad) =>
        renderDmAddPixel(ctx, 48, 52, { addId: id, rad, timeMs: 0, scale: 1 })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of zgBossCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`zg_boss:${id}`, (ctx, rad) =>
        renderZgBossPixel(ctx, 48, 50, { bossId: id, rad, action: 'idle', timeMs: 0, scale: 0.9, layers: noRing })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of zgAddCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`zg_add:${id}`, (ctx, rad) =>
        renderZgAddPixel(ctx, 48, 52, { addId: id, rad, timeMs: 0, scale: 1 })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of smBossCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`sm_boss:${id}`, (ctx, rad) =>
        renderSmBossPixel(ctx, 48, 50, { bossId: id, rad, action: 'idle', timeMs: 0, scale: 0.9, layers: noRing })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of smAddCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`sm_add:${id}`, (ctx, rad) =>
        renderSmAddPixel(ctx, 48, 52, { addId: id, rad, timeMs: 0, scale: 1 })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of shBossCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`sh_boss:${id}`, (ctx, rad) =>
        renderShBossPixel(ctx, 48, 50, { bossId: id, rad, action: 'idle', timeMs: 0, scale: 0.9, layers: noRing })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of shAddCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`sh_add:${id}`, (ctx, rad) =>
        renderShAddPixel(ctx, 48, 52, { addId: id, rad, timeMs: 0, scale: 1 })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of dsBossCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`ds_boss:${id}`, (ctx, rad) =>
        renderDsBossPixel(ctx, 48, 50, { bossId: id, rad, action: 'idle', timeMs: 0, scale: 0.9, layers: noRing })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of dsAddCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`ds_add:${id}`, (ctx, rad) =>
        renderDsAddPixel(ctx, 48, 52, { addId: id, rad, timeMs: 0, scale: 1 })
      );
      attachDirCountBadge(cv, cnt);
    }
    for (const [id, cv] of commonPetCanvases.entries()) {
      const cnt = measureEightDirSupportCount(`common_pet:${id}`, (ctx, rad) =>
        renderCommonPetPixel(ctx, 48, 52, { petId: id, rad, action: 'idle', timeMs: 0, scale: 1, layers: noRing })
      );
      attachDirCountBadge(cv, cnt);
    }
  }
  setTimeout(populateAllModelDirBadges, 0);
  const auditGridEl = document.getElementById('audit-grid');
  if (auditGridEl) {
    auditGridEl.innerHTML = DUNGEON_ELEMENTS_CATALOG.map((d) => {
      const swatches = d.paletteHex
        .map((hex) => `<span class="swatch" style="background:${hex}" title="${hex}"></span>`)
        .join('');
      return `
        <div class="audit-card">
          <div class="audit-title">
            <span>${d.name} <span class="badge">${d.tier}</span></span>
            <span class="swatch-row">${swatches}</span>
          </div>
          <div class="audit-theme">场景氛围：${d.themeName}</div>
          <div class="audit-row"><b>首领 (${d.bosses.length})：</b><span class="chip-list">${d.bosses.join(' · ')}</span></div>
          <div class="audit-row"><b>迷宫小怪：</b><span class="chip-list">${d.mazeTrash.join(' / ')}</span></div>
          <div class="audit-row"><b>招引小怪 (Add)：</b><span class="chip-list">${d.summonedAdds.join('；')}</span></div>
          <div class="audit-row"><b>特殊地形与交互物：</b><span class="chip-list">${d.specialTerrain.join('；')}</span></div>
          <div class="audit-row"><b>Boss 专属机制特效：</b><span class="chip-list">${d.specialVfx.join('；')}</span></div>
        </div>
      `;
    }).join('');
  }

  // ==================== 姿态与朝向控件 ====================
  document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-action]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.action = (btn.dataset.action as PixelAction) || 'idle';
    });
  });

  const sliderAngle = document.getElementById('slider-angle') as HTMLInputElement | null;
  const sliderSpeed = document.getElementById('slider-speed') as HTMLInputElement | null;
  const lblSpeed = document.getElementById('lbl-speed');
  const chkAutoSpin = document.getElementById('chk-autospin') as HTMLInputElement | null;

  function syncAngleSlider() {
    if (!sliderAngle) return;
    sliderAngle.value = String(Math.round((normAngle(state.targetRad) * 180) / Math.PI));
  }

  document.querySelectorAll<HTMLButtonElement>('[data-octant]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.autoSpin = false;
      if (chkAutoSpin) chkAutoSpin.checked = false;
      state.targetRad = facingDirToRad(Number(btn.dataset.octant) as FacingDir);
      syncAngleSlider();
    });
  });

  sliderAngle?.addEventListener('input', () => {
    state.autoSpin = false;
    if (chkAutoSpin) chkAutoSpin.checked = false;
    state.targetRad = normAngle(((Number(sliderAngle.value) || 0) * Math.PI) / 180);
  });

  sliderSpeed?.addEventListener('input', () => {
    state.turnSpeedDegPerSec = Number(sliderSpeed.value) || 260;
    if (lblSpeed) lblSpeed.textContent = `${state.turnSpeedDegPerSec}°/s`;
  });

  chkAutoSpin?.addEventListener('change', () => {
    state.autoSpin = chkAutoSpin.checked;
  });

  document.querySelectorAll<HTMLInputElement>('[data-layer]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const k = chk.dataset.layer as keyof PixelLayerFlags;
      state.layers[k] = chk.checked;
    });
  });

  const closeupCanvas = document.getElementById('closeup-canvas') as HTMLCanvasElement | null;
  const arenaCanvas = document.getElementById('arena-canvas') as HTMLCanvasElement | null;

  arenaCanvas?.addEventListener('click', (e) => {
    const rect = arenaCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * arenaCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * arenaCanvas.height;
    arena.tx = Math.max(54, Math.min(arenaCanvas.width - 54, x));
    arena.ty = Math.max(66, Math.min(arenaCanvas.height - 46, y));
  });

  const telemetryEl = document.getElementById('facing-telemetry');
  let lastT = performance.now();

  function pickDemoClassesForVfx(kind: PixelVfxKind): { caster: WowClassId; target: WowClassId } {
    switch (kind) {
      case 'heal_single':
      case 'heal_aoe':
        return { caster: 'DRUID', target: 'WARRIOR' };
      case 'melee_sword_single':
      case 'melee_sword_aoe':
        return { caster: 'WARRIOR', target: 'DK' };
      case 'melee_spear_single':
      case 'melee_spear_aoe':
        return { caster: 'SHAMAN', target: 'DK' };
      case 'ranged_single':
      case 'ranged_aoe':
        return { caster: 'MAGE', target: 'WARLOCK' };
      case 'cc_imprison':
        return { caster: 'WARLOCK', target: 'WARRIOR' };
      case 'link_tether':
        return { caster: 'PRIEST', target: 'MAGE' };
      case 'chain_bounce':
        return { caster: 'SHAMAN', target: 'WARLOCK' };
      case 'ward_shield':
        return { caster: 'PRIEST', target: 'PALADIN' };
      case 'boss_beam_resurrect':
        return { caster: 'WARLOCK', target: 'PRIEST' };
      case 'void_mists_veil':
        return { caster: 'DK', target: 'MAGE' };
      default:
        return { caster: 'DK', target: 'PALADIN' };
    }
  }

  function loop(now: number) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (state.activeTab === 'classes') {
      if (state.autoSpin) {
        const spinSpeed = ((state.turnSpeedDegPerSec * 0.45) * Math.PI) / 180;
        state.targetRad = normAngle(state.targetRad + spinSpeed * dt);
        state.currentRad = state.targetRad;
        syncAngleSlider();
      } else {
        const maxStep = ((state.turnSpeedDegPerSec * Math.PI) / 180) * dt;
        state.currentRad = stepFacingRad(state.currentRad, state.targetRad, maxStep);
      }

      const pose: FacingPose = facingPoseFromRad(state.currentRad, true);
      const octant = radToFacingDir(state.currentRad);
      const curDeg = Math.round((state.currentRad * 180) / Math.PI);
      const tgtDeg = Math.round((state.targetRad * 180) / Math.PI);

      document.querySelectorAll<HTMLButtonElement>('[data-octant]').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.octant) === octant);
      });

      if (telemetryEl) {
        telemetryEl.innerHTML =
          `当前角 <b>${curDeg}°</b>（目标 ${tgtDeg}°） · 扇区 <b>${FACING_DIR_LABELS[octant]}</b>` +
          ` · eyeBiasX=<b>${pose.eyeBiasX.toFixed(2)}</b>` +
          ` · faceAlpha=<b>${pose.faceAlpha.toFixed(2)}</b>` +
          ` · sideFactor=<b>${pose.sideFactor.toFixed(2)}</b>` +
          ` · shoulderScale=<b>${pose.shoulderScale.toFixed(2)}</b>` +
          ` · depthScaleY=<b>${pose.depthScaleY.toFixed(2)}</b>`;
      }

      for (const meta of WOW_CLASSES_META) {
        const cv = cardCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStoneFloor(ctx, cv.width, cv.height);
        const cx = cv.width / 2;
        const cy = cv.height * 0.54;
        const s = 1.55;
        renderWowClassPixel64(ctx, cx, cy, {
          classId: meta.id,
          rad: state.currentRad,
          action: state.action,
          timeMs: now,
          layers: state.layers,
          scale: s,
        });
        drawApprovalAnchorDot(ctx, cx, cy + WOW_CLASS_FEET_Y_OFFSET_PER_SCALE * s, '#22c55e', 3.4);
      }

      if (closeupCanvas) {
        const ctx = closeupCanvas.getContext('2d')!;
        drawStoneFloor(ctx, closeupCanvas.width, closeupCanvas.height);
        const cx = closeupCanvas.width / 2;
        const cy = closeupCanvas.height * 0.56;
        const s = 2.8;
        renderWowClassPixel64(ctx, cx, cy, {
          classId: state.selectedClass,
          rad: state.currentRad,
          action: state.action,
          timeMs: now,
          layers: state.layers,
          scale: s,
        });
        drawApprovalAnchorDot(ctx, cx, cy + WOW_CLASS_FEET_Y_OFFSET_PER_SCALE * s, '#22c55e', 4.0);
      }

      if (arenaCanvas) {
        const ctx = arenaCanvas.getContext('2d')!;
        drawStoneFloor(ctx, arenaCanvas.width, arenaCanvas.height);

        const dx = arena.tx - arena.x;
        const dy = arena.ty - arena.y;
        const dist = Math.hypot(dx, dy);
        const moving = dist > 2.5;
        if (moving) {
          arena.targetRad = Math.atan2(dy, dx);
          const stepDist = Math.min(dist, 150 * dt);
          arena.x += (dx / dist) * stepDist;
          arena.y += (dy / dist) * stepDist;
        }
        const maxArenaStep = ((state.turnSpeedDegPerSec * Math.PI) / 180) * dt;
        arena.rad = stepFacingRad(arena.rad, arena.targetRad, maxArenaStep * 1.15);

        if (moving) {
          ctx.save();
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(arena.tx, arena.ty, 8 + Math.sin(now * 0.01) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const arenaScale = 1.85;
        renderWowClassPixel64(ctx, arena.x, arena.y, {
          classId: state.selectedClass,
          rad: arena.rad,
          action: moving ? 'move' : state.action === 'move' ? 'idle' : state.action,
          timeMs: now,
          layers: state.layers,
          scale: arenaScale,
        });
        drawApprovalAnchorDot(
          ctx,
          arena.x,
          arena.y + WOW_CLASS_FEET_Y_OFFSET_PER_SCALE * arenaScale,
          '#22c55e',
          3.6
        );
      }
    } else if (state.activeTab === 'vfx') {
      const cycleMs = 1500 / state.vfxSpeed;
      const prog = ((now - state.vfxReplayOffsetMs) % cycleMs) / cycleMs;
      const themeOpt = state.vfxThemeOverride === 'auto' ? undefined : state.vfxThemeOverride;
      const activeCatForVfx = getActiveSkillVfxCatalog();
      const jitterX = Math.sin(Math.floor(now / 750) * 1.9) * 0.36;
      const jitterY = Math.cos(Math.floor(now / 750) * 2.7) * 0.36;

      for (const meta of PIXEL_VFX_CATALOG) {
        const cv = vfxCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStoneFloor(ctx, cv.width, cv.height);

        const profile = getEffectiveVfxDefaultAnchor(meta.id, activeCatForVfx);
        const cardSelf = buildUnitAnchorGeometry({
          unitId: 'preview_self',
          feetX: profile.topology === 'single' ? cv.width * 0.5 : 54,
          feetY: profile.topology === 'single' ? cv.height * 0.68 : cv.height * 0.72,
          bodyWidthPx: 44,
          bodyHeightPx: 60,
          viewFacingRad: 0,
        });
        const cardTarget = buildUnitAnchorGeometry({
          unitId: 'preview_target',
          feetX: profile.topology === 'single' ? cv.width * 0.5 : cv.width - 54,
          feetY: profile.topology === 'single' ? cv.height * 0.68 : cv.height * 0.64,
          bodyWidthPx: 44,
          bodyHeightPx: 60,
          viewFacingRad: Math.PI,
        });
        const cardMultiTargets = [
          buildUnitAnchorGeometry({
            unitId: 'mt_1',
            feetX: 124,
            feetY: cv.height * 0.5,
            bodyWidthPx: 40,
            bodyHeightPx: 54,
            viewFacingRad: Math.PI,
          }),
          buildUnitAnchorGeometry({
            unitId: 'mt_2',
            feetX: 196,
            feetY: cv.height * 0.8,
            bodyWidthPx: 40,
            bodyHeightPx: 54,
            viewFacingRad: Math.PI,
          }),
          buildUnitAnchorGeometry({
            unitId: 'mt_3',
            feetX: 266,
            feetY: cv.height * 0.52,
            bodyWidthPx: 40,
            bodyHeightPx: 54,
            viewFacingRad: Math.PI,
          }),
        ];

        const linkVariant =
          meta.id === 'chain_bounce'
            ? themeOpt === 'nature'
              ? 'chain_heal'
              : 'chain_lightning'
            : meta.id === 'link_tether'
              ? 'resonating_crystal'
              : undefined;

        const plan = renderPixelVfxAnchored(ctx, {
          kind: meta.id,
          theme: themeOpt,
          profile,
          anchorContext: {
            self: cardSelf,
            target: cardTarget,
            targets: cardMultiTargets,
            fromCoord: { x: 54, y: cv.height * 0.6 },
            toCoord: { x: cv.width * 0.5, y: cv.height * 0.56 },
            jitterX,
            jitterY,
          },
          progress: prog,
          timeMs: now,
          scale:
            profile.topology === 'dual' &&
            (meta.id === 'sh_death_pact_beam' || meta.id === 'charge_afterimage')
              ? 1.65
              : 1.95,
          linkVariant,
        });
        drawVfxAnchorPlanOverlay(ctx, plan);
      }

      if (vfxArenaCanvas) {
        const ctx = vfxArenaCanvas.getContext('2d')!;
        drawStoneFloor(ctx, vfxArenaCanvas.width, vfxArenaCanvas.height);

        const activeProfile = getEffectiveVfxDefaultAnchor(state.selectedVfx, activeCatForVfx);
        const { caster, target } = pickDemoClassesForVfx(state.selectedVfx);
        const isMelee =
          state.selectedVfx === 'melee_sword_single' ||
          state.selectedVfx === 'melee_sword_aoe' ||
          state.selectedVfx === 'melee_spear_single' ||
          state.selectedVfx === 'melee_spear_aoe';
        const isMulti = activeProfile.topology === 'multi';
        const casterX = isMulti
          ? vfxArenaCanvas.width * 0.2
          : isMelee
            ? vfxArenaCanvas.width * 0.43
            : vfxArenaCanvas.width * 0.28;
        const targetX = isMelee ? vfxArenaCanvas.width * 0.55 : vfxArenaCanvas.width * 0.68;
        const stageY = vfxArenaCanvas.height * 0.56;
        const stageScale = 1.9;
        const multiScale = 1.85;
        const charBodyW = 44 * stageScale * 0.62;
        const charBodyH = 62 * stageScale * 0.68;
        const feetOffsetY = WOW_CLASS_FEET_Y_OFFSET_PER_SCALE * stageScale;
        const multiFeetOffsetY = WOW_CLASS_FEET_Y_OFFSET_PER_SCALE * multiScale;

        const selfGeom = buildUnitAnchorGeometry({
          unitId: 'arena_caster',
          feetX: casterX,
          feetY: stageY + feetOffsetY,
          bodyWidthPx: charBodyW,
          bodyHeightPx: charBodyH,
          viewFacingRad: 0,
        });
        const targetGeom = buildUnitAnchorGeometry({
          unitId: 'arena_target',
          feetX: targetX,
          feetY: stageY + feetOffsetY,
          bodyWidthPx: charBodyW,
          bodyHeightPx: charBodyH,
          viewFacingRad: Math.PI,
        });
        const multiTargets: Array<{ classId: WowClassId; x: number; y: number }> = [
          { classId: target, x: vfxArenaCanvas.width * 0.44, y: vfxArenaCanvas.height * 0.42 },
          { classId: 'PRIEST', x: vfxArenaCanvas.width * 0.64, y: vfxArenaCanvas.height * 0.64 },
          { classId: 'MAGE', x: vfxArenaCanvas.width * 0.82, y: vfxArenaCanvas.height * 0.44 },
        ];
        const multiGeoms = multiTargets.map((mt, idx) =>
          buildUnitAnchorGeometry({
            unitId: `arena_mt_${idx}`,
            feetX: mt.x,
            feetY: mt.y + multiFeetOffsetY,
            bodyWidthPx: charBodyW,
            bodyHeightPx: charBodyH,
            viewFacingRad: Math.PI,
          })
        );

        const isGroundLayerVfx =
          state.selectedVfx === 'heal_aoe' ||
          state.selectedVfx === 'ranged_aoe' ||
          state.selectedVfx === 'general_ring' ||
          state.selectedVfx === 'boss_ground' ||
          state.selectedVfx === 'boss_cone' ||
          state.selectedVfx === 'void_mists_veil' ||
          state.selectedVfx === 'full_screen_mist' ||
          state.selectedVfx === 'ds_twilight_suppression' ||
          state.selectedVfx === 'ds_cataclysm_suppression' ||
          state.selectedVfx === 'meteor_elementium_warning';

        const arenaAnchorCtx = {
          self: selfGeom,
          target: targetGeom,
          targets: multiGeoms,
          fromCoord: { x: casterX, y: stageY + feetOffsetY },
          toCoord: { x: targetX, y: stageY + feetOffsetY },
          jitterX,
          jitterY,
        };
        const arenaLinkVariant =
          state.selectedVfx === 'chain_bounce'
            ? themeOpt === 'nature'
              ? 'chain_heal'
              : 'chain_lightning'
            : state.selectedVfx === 'link_tether'
              ? 'resonating_crystal'
              : undefined;

        const isSplitWrapVfx = isWrapAroundSplitVfxKind(state.selectedVfx);
        let drawnPlan: ReturnType<typeof renderPixelVfxAnchored> | null = null;
        if (isGroundLayerVfx || isSplitWrapVfx) {
          drawnPlan = renderPixelVfxAnchored(ctx, {
            kind: state.selectedVfx,
            theme: themeOpt,
            profile: activeProfile,
            anchorContext: arenaAnchorCtx,
            progress: prog,
            timeMs: now,
            scale: isSplitWrapVfx ? 2.4 : 2.5,
            linkVariant: arenaLinkVariant,
            renderPass: isSplitWrapVfx ? 'back' : 'full',
          });
        }

        renderWowClassPixel64(ctx, casterX, stageY, {
          classId: caster,
          rad: 0,
          action: 'cast',
          timeMs: now,
          scale: stageScale,
        });
        drawApprovalAnchorDot(ctx, selfGeom.unitCoord.x, selfGeom.unitCoord.y, '#22c55e', 3.4);

        if (isMulti) {
          multiTargets.forEach((mt, idx) => {
            renderWowClassPixel64(ctx, mt.x, mt.y, {
              classId: mt.classId,
              rad: Math.PI,
              action: 'idle',
              timeMs: now,
              scale: multiScale,
            });
            const mg = multiGeoms[idx]!;
            drawApprovalAnchorDot(ctx, mg.unitCoord.x, mg.unitCoord.y, '#22c55e', 3.4);
          });
        } else {
          const isDamageHit =
            (state.selectedVfx === 'melee_sword_single' && prog > 0.2 && prog < 0.65) ||
            (state.selectedVfx === 'melee_spear_single' && prog > 0.25 && prog < 0.7) ||
            (state.selectedVfx === 'melee_sword_aoe' && prog > 0.15 && prog < 0.75) ||
            (state.selectedVfx === 'melee_spear_aoe' && prog > 0.2 && prog < 0.72) ||
            (state.selectedVfx === 'ranged_single' && Math.min(1, prog * 2) > 0.72);
          renderWowClassPixel64(ctx, targetX, stageY, {
            classId: target,
            rad: Math.PI,
            action: isDamageHit ? 'hit' : 'idle',
            timeMs: now,
            scale: stageScale,
          });
          drawApprovalAnchorDot(ctx, targetGeom.unitCoord.x, targetGeom.unitCoord.y, '#22c55e', 3.4);
        }

        if (!isGroundLayerVfx || isSplitWrapVfx) {
          drawnPlan = renderPixelVfxAnchored(ctx, {
            kind: state.selectedVfx,
            theme: themeOpt,
            profile: activeProfile,
            anchorContext: arenaAnchorCtx,
            progress: prog,
            timeMs: now,
            scale: 2.4,
            linkVariant: arenaLinkVariant,
            renderPass: isSplitWrapVfx ? 'front' : 'full',
          });
        }
        if (drawnPlan) {
          drawVfxAnchorPlanOverlay(ctx, drawnPlan);
        }
      }
    } else if (state.activeTab === 'sfk') {
      if (state.sfkAutoSpin) {
        state.sfkRad = normAngle(state.sfkRad + 1.45 * dt);
        if (sliderSfkAngle) {
          sliderSfkAngle.value = String(Math.round((state.sfkRad * 180) / Math.PI));
        }
      }

      // 1. 影牙城堡 5 首领卡片
      for (const meta of SFK_BOSSES_META) {
        const cv = sfkBossCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStoneFloor(ctx, cv.width, cv.height);
        renderSfkBossPixel(ctx, cv.width / 2, cv.height * 0.53, {
          bossId: meta.id,
          rad: state.sfkRad,
          action: state.sfkAction,
          timeMs: now,
          scale: 1.45,
        });
      }

      // 2. 影牙城堡 6 小怪卡片
      for (const meta of SFK_ADDS_META) {
        const cv = sfkAddCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStoneFloor(ctx, cv.width, cv.height);
        renderSfkAddPixel(ctx, cv.width / 2, cv.height * 0.54, {
          addId: meta.id,
          rad: state.sfkRad,
          timeMs: now,
          scale: 1.65,
        });
      }

      // 3. 影牙城堡 3 场地元素卡片
      for (const meta of SFK_PROPS_META) {
        const cv = sfkPropCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStoneFloor(ctx, cv.width, cv.height);
        const anchorY = meta.id === 'sfk_desecration' ? cv.height * 0.54 : cv.height * 0.84;
        renderSfkPropPixel(ctx, cv.width / 2, anchorY, meta.id, now, 2.35);
        drawApprovalAnchorDot(ctx, cv.width / 2, anchorY);
      }

      // 4. 影牙实战演武台
      if (sfkArenaCanvas) {
        const ctx = sfkArenaCanvas.getContext('2d')!;
        drawStoneFloor(ctx, sfkArenaCanvas.width, sfkArenaCanvas.height);

        // 左右暗堡石柱火把 + 地面机制元素
        renderSfkPropPixel(ctx, 130, 122, 'sfk_torch_pillar', now, 2.1);
        renderSfkPropPixel(ctx, sfkArenaCanvas.width - 130, 122, 'sfk_torch_pillar', now, 2.1);
        const groundProp: SfkPropId =
          state.selectedSfkBoss === 'walden' ? 'sfk_ice_shards' : 'sfk_desecration';
        renderSfkPropPixel(ctx, 590, 212, groundProp, now, 2.15);

        const dx = sfkArena.druidTx - sfkArena.druidX;
        const dy = sfkArena.druidTy - sfkArena.druidY;
        const dist = Math.hypot(dx, dy);
        const moving = dist > 2.5;
        if (moving) {
          sfkArena.druidTargetRad = Math.atan2(dy, dx);
          const stepDist = Math.min(dist, 165 * dt);
          sfkArena.druidX += (dx / dist) * stepDist;
          sfkArena.druidY += (dy / dist) * stepDist;
        }
        sfkArena.druidRad = stepFacingRad(sfkArena.druidRad, sfkArena.druidTargetRad, 5.2 * dt);
        const bossTargetRad = Math.atan2(
          sfkArena.druidY - sfkArena.bossY,
          sfkArena.druidX - sfkArena.bossX
        );
        sfkArena.bossRad = stepFacingRad(sfkArena.bossRad, bossTargetRad, 3.6 * dt);

        if (moving) {
          ctx.save();
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sfkArena.druidTx, sfkArena.druidTy, 8 + Math.sin(now * 0.01) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const actors = [
          {
            y: sfkArena.druidY,
            draw: () =>
              renderWowClassPixel64(ctx, sfkArena.druidX, sfkArena.druidY, {
                classId: 'DRUID',
                rad: sfkArena.druidRad,
                action: moving ? 'move' : 'cast',
                timeMs: now,
                scale: 1.75,
              }),
          },
          {
            y: sfkArena.bossY,
            draw: () =>
              renderSfkBossPixel(ctx, sfkArena.bossX, sfkArena.bossY, {
                bossId: state.selectedSfkBoss,
                rad: sfkArena.bossRad,
                action: state.sfkAction,
                timeMs: now,
                scale: 1.65,
              }),
          },
          {
            y: 235,
            draw: () =>
              renderSfkAddPixel(ctx, 1020, 225, {
                addId:
                  state.selectedSfkBoss === 'godfrey'
                    ? 'bloodthirsty_ghoul'
                    : state.selectedSfkBoss === 'silverlaine'
                      ? 'summon_worgen'
                      : state.selectedSfkBoss === 'springvale'
                        ? 'tormented_officer'
                        : 'WORGEN_PATROL',
                rad: sfkArena.bossRad,
                timeMs: now,
                scale: 1.6,
              }),
          },
        ];
        actors.sort((a, b) => a.y - b.y);
        for (const a of actors) a.draw();
      }
    } else if (state.activeTab === 'dm') {
      if (state.dmAutoSpin) {
        state.dmRad = normAngle(state.dmRad + 1.45 * dt);
        if (sliderDmAngle) {
          sliderDmAngle.value = String(Math.round((state.dmRad * 180) / Math.PI));
        }
      }

      for (const meta of DM_BOSSES_META) {
        const cv = dmBossCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawDeadminesDeckFloor(ctx, cv.width, cv.height, now);
        renderDmBossPixel(ctx, cv.width / 2, cv.height * 0.53, {
          bossId: meta.id,
          rad: state.dmRad,
          action: state.dmAction,
          timeMs: now,
          scale: 1.45,
        });
      }

      for (const meta of DM_ADDS_META) {
        const cv = dmAddCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawDeadminesDeckFloor(ctx, cv.width, cv.height, now);
        renderDmAddPixel(ctx, cv.width / 2, cv.height * 0.54, {
          addId: meta.id,
          rad: state.dmRad,
          timeMs: now,
          scale: 1.65,
        });
      }

      for (const meta of DM_PROPS_META) {
        const cv = dmPropCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawDeadminesDeckFloor(ctx, cv.width, cv.height, now);
        const anchorY = cv.height * 0.82;
        renderDmPropPixel(ctx, cv.width / 2, anchorY, meta.id, now, 2.25, 'bottom-center');
        drawApprovalAnchorDot(ctx, cv.width / 2, anchorY);
      }

      for (const [vfxId, cv] of dmVfxCanvases.entries()) {
        const ctx = cv.getContext('2d')!;
        drawDeadminesDeckFloor(ctx, cv.width, cv.height, now);
        if (vfxId === 'full_screen_mist') {
          renderPixelVfx(ctx, {
            kind: 'full_screen_mist',
            theme: 'shadow',
            fromX: cv.width / 2,
            fromY: cv.height * 0.52,
            toX: cv.width / 2,
            toY: cv.height * 0.52,
            progress: ((now % 2400) / 2400),
            timeMs: now,
            scale: 2.15,
          });
          drawApprovalAnchorDot(ctx, cv.width / 2, cv.height * 0.52, '#3b82f6', 3.5);
        } else if (vfxId === 'charge_afterimage') {
          renderPixelVfx(ctx, {
            kind: 'charge_afterimage',
            theme: 'fire',
            fromX: cv.width * 0.22,
            fromY: cv.height * 0.54,
            toX: cv.width * 0.78,
            toY: cv.height * 0.54,
            progress: ((now % 1400) / 1400),
            timeMs: now,
            scale: 1.75,
          });
          drawApprovalAnchorDot(ctx, cv.width * 0.22, cv.height * 0.54, '#ef4444', 3.0);
          drawApprovalAnchorDot(ctx, cv.width * 0.78, cv.height * 0.54, '#3b82f6', 3.5);
        }
      }

      if (dmArenaCanvas) {
        const ctx = dmArenaCanvas.getContext('2d')!;
        drawDeadminesDeckFloor(ctx, dmArenaCanvas.width, dmArenaCanvas.height, now);

        // 甲板舞台交互地标（火墙 / 粘性炸弹 / 好坏食物）
        renderDmPropPixel(ctx, 165, 118, 'dm_firewall', now, 1.9);
        renderDmPropPixel(ctx, dmArenaCanvas.width - 165, 118, 'dm_firewall', now, 1.9);
        renderDmPropPixel(ctx, 560, 224, 'dm_sticky_bomb', now, 1.9);
        renderDmPropPixel(ctx, 430, 114, 'dm_good_food', now, 1.75);
        renderDmPropPixel(ctx, 680, 114, 'dm_bad_food', now, 1.75);

        const dx = dmArena.heroTx - dmArena.heroX;
        const dy = dmArena.heroTy - dmArena.heroY;
        const dist = Math.hypot(dx, dy);
        const moving = dist > 2.5;
        if (moving) {
          dmArena.heroTargetRad = Math.atan2(dy, dx);
          const stepDist = Math.min(dist, 165 * dt);
          dmArena.heroX += (dx / dist) * stepDist;
          dmArena.heroY += (dy / dist) * stepDist;
        }
        dmArena.heroRad = stepFacingRad(dmArena.heroRad, dmArena.heroTargetRad, 5.2 * dt);
        const bossTargetRad = Math.atan2(dmArena.heroY - dmArena.bossY, dmArena.heroX - dmArena.bossX);
        dmArena.bossRad = stepFacingRad(dmArena.bossRad, bossTargetRad, 3.6 * dt);

        if (moving) {
          ctx.save();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(dmArena.heroTx, dmArena.heroTy, 8 + Math.sin(now * 0.01) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const dmAddForBoss: DmAddId =
          state.selectedDmBoss === 'helix'
            ? 'oaf'
            : state.selectedDmBoss === 'foe_reaper'
              ? 'molten_slag'
              : state.selectedDmBoss === 'ripsnarl'
                ? 'vapor'
                : state.selectedDmBoss === 'vanessa'
                  ? 'nightmare_worgen'
                  : 'DEFIAS_MINER';

        const actors = [
          {
            y: dmArena.heroY,
            draw: () =>
              renderWowClassPixel64(ctx, dmArena.heroX, dmArena.heroY, {
                classId: 'PALADIN',
                rad: dmArena.heroRad,
                action: moving ? 'move' : 'idle',
                timeMs: now,
                scale: 1.75,
              }),
          },
          {
            y: dmArena.bossY,
            draw: () =>
              renderDmBossPixel(ctx, dmArena.bossX, dmArena.bossY, {
                bossId: state.selectedDmBoss,
                rad: dmArena.bossRad,
                action: state.dmAction,
                timeMs: now,
                scale: 1.65,
              }),
          },
          {
            y: 230,
            draw: () =>
              renderDmAddPixel(ctx, 1020, 224, {
                addId: dmAddForBoss,
                rad: dmArena.bossRad,
                timeMs: now,
                scale: 1.6,
              }),
          },
        ];
        actors.sort((a, b) => a.y - b.y);
        for (const a of actors) a.draw();
        drawStageCacheCounter(ctx, dmArenaCanvas.width, '矿井同框舞台');
      }
    } else if (state.activeTab === 'zg') {
      if (state.zgAutoSpin) {
        state.zgRad = normAngle(state.zgRad + 1.45 * dt);
        if (sliderZgAngle) {
          sliderZgAngle.value = String(Math.round((state.zgRad * 180) / Math.PI));
        }
      }

      for (const meta of ZG_BOSSES_META) {
        const cv = zgBossCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawZulGurubRuinsFloor(ctx, cv.width, cv.height, now, meta.id === 'jindo');
        renderZgBossPixel(ctx, cv.width / 2, cv.height * 0.53, {
          bossId: meta.id,
          rad: state.zgRad,
          action: state.zgAction,
          timeMs: now,
          scale: 1.45,
        });
      }

      for (const meta of ZG_ADDS_META) {
        const cv = zgAddCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawZulGurubRuinsFloor(ctx, cv.width, cv.height, now, meta.id === 'spirit');
        renderZgAddPixel(ctx, cv.width / 2, cv.height * 0.54, {
          addId: meta.id,
          rad: state.zgRad,
          timeMs: now,
          scale: 1.65,
        });
      }

      for (const meta of ZG_PROPS_META) {
        const cv = zgPropCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawZulGurubRuinsFloor(
          ctx,
          cv.width,
          cv.height,
          now,
          meta.id === 'zg_brittle_barrier' || meta.id === 'zg_spirit_chains'
        );
        const anchorY = meta.id === 'zg_venom_pool' ? cv.height * 0.54 : cv.height * 0.84;
        renderZgPropPixel(ctx, cv.width / 2, anchorY, meta.id, now, 2.25);
        drawApprovalAnchorDot(ctx, cv.width / 2, anchorY);
      }

      for (const [vfxId, cv] of zgVfxCanvases.entries()) {
        const ctx = cv.getContext('2d')!;
        drawZulGurubRuinsFloor(ctx, cv.width, cv.height, now, true);
        if (vfxId === 'full_screen_mist') {
          renderPixelVfx(ctx, {
            kind: 'full_screen_mist',
            theme: 'shadow',
            fromX: cv.width / 2,
            fromY: cv.height * 0.52,
            toX: cv.width / 2,
            toY: cv.height * 0.52,
            progress: ((now % 2400) / 2400),
            timeMs: now,
            scale: 2.15,
          });
          drawApprovalAnchorDot(ctx, cv.width / 2, cv.height * 0.52, '#3b82f6', 3.5);
        }
      }

      if (zgArenaCanvas) {
        const ctx = zgArenaCanvas.getContext('2d')!;
        const isSpiritRealm = state.selectedZgBoss === 'jindo';
        drawZulGurubRuinsFloor(ctx, zgArenaCanvas.width, zgArenaCanvas.height, now, isSpiritRealm);

        // 丛林遗迹舞台联动机关：三色大锅 / 毒池 / 灵界紫雾与锁链
        renderZgPropPixel(ctx, 165, 114, 'zg_cauldron_frost', now, 1.85);
        renderZgPropPixel(ctx, 290, 96, 'zg_cauldron_fire', now, 1.85);
        renderZgPropPixel(ctx, zgArenaCanvas.width - 175, 114, 'zg_cauldron_toxic', now, 1.85);
        if (isSpiritRealm) {
          renderZgPropPixel(ctx, 565, 220, 'zg_spirit_chains', now, 2.0);
          renderZgPropPixel(ctx, 695, 118, 'zg_brittle_barrier', now, 1.75);
        } else {
          renderZgPropPixel(ctx, 575, 224, 'zg_venom_pool', now, 2.05);
        }

        const dx = zgArena.heroTx - zgArena.heroX;
        const dy = zgArena.heroTy - zgArena.heroY;
        const dist = Math.hypot(dx, dy);
        const moving = dist > 2.5;
        if (moving) {
          zgArena.heroTargetRad = Math.atan2(dy, dx);
          const stepDist = Math.min(dist, 165 * dt);
          zgArena.heroX += (dx / dist) * stepDist;
          zgArena.heroY += (dy / dist) * stepDist;
        }
        zgArena.heroRad = stepFacingRad(zgArena.heroRad, zgArena.heroTargetRad, 5.2 * dt);
        const bossTargetRad = Math.atan2(zgArena.heroY - zgArena.bossY, zgArena.heroX - zgArena.bossX);
        zgArena.bossRad = stepFacingRad(zgArena.bossRad, bossTargetRad, 3.6 * dt);

        if (moving) {
          ctx.save();
          ctx.strokeStyle = isSpiritRealm ? '#c084fc' : '#a3e635';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(zgArena.heroTx, zgArena.heroTy, 8 + Math.sin(now * 0.01) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const zgAddForBoss: ZgAddId =
          state.selectedZgBoss === 'venoxis'
            ? 'bloodvenom'
            : state.selectedZgBoss === 'mandokir'
              ? 'ohgan'
              : state.selectedZgBoss === 'kilnara'
                ? 'panther'
                : state.selectedZgBoss === 'jindo'
                  ? 'spirit'
                  : 'zanzili_zombie';

        const actors = [
          {
            y: zgArena.heroY,
            draw: () =>
              renderWowClassPixel64(ctx, zgArena.heroX, zgArena.heroY, {
                classId: 'PALADIN',
                rad: zgArena.heroRad,
                action: moving ? 'move' : 'idle',
                timeMs: now,
                scale: 1.75,
              }),
          },
          {
            y: zgArena.bossY,
            draw: () =>
              renderZgBossPixel(ctx, zgArena.bossX, zgArena.bossY, {
                bossId: state.selectedZgBoss,
                rad: zgArena.bossRad,
                action: state.zgAction,
                timeMs: now,
                scale: 1.65,
              }),
          },
          {
            y: 230,
            draw: () =>
              renderZgAddPixel(ctx, 1020, 224, {
                addId: zgAddForBoss,
                rad: zgArena.bossRad,
                timeMs: now,
                scale: 1.6,
              }),
          },
        ];
        actors.sort((a, b) => a.y - b.y);
        for (const a of actors) a.draw();
        drawStageCacheCounter(ctx, zgArenaCanvas.width, '祖格同框舞台');
      }
    } else if (state.activeTab === 'sm') {
      if (state.smAutoSpin) {
        state.smRad = normAngle(state.smRad + 1.45 * dt);
        if (sliderSmAngle) {
          sliderSmAngle.value = String(Math.round((state.smRad * 180) / Math.PI));
        }
      }

      for (const meta of SM_BOSSES_META) {
        const cv = smBossCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawScarletCathedralFloor(ctx, cv.width, cv.height, now);
        renderSmBossPixel(ctx, cv.width / 2, cv.height * 0.53, {
          bossId: meta.id,
          rad: state.smRad,
          action: state.smAction,
          timeMs: now,
          scale: 1.45,
        });
      }

      for (const meta of SM_ADDS_META) {
        const cv = smAddCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawScarletCathedralFloor(ctx, cv.width, cv.height, now);
        renderSmAddPixel(ctx, cv.width / 2, cv.height * 0.54, {
          addId: meta.id,
          rad: state.smRad,
          timeMs: now,
          scale: 1.65,
        });
      }

      for (const meta of SM_PROPS_META) {
        const cv = smPropCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawScarletCathedralFloor(ctx, cv.width, cv.height, now);
        const isRing = meta.id === 'sm_arcane_ring' || meta.id === 'sm_whirlwind_zone';
        const anchorY = isRing ? cv.height * 0.54 : cv.height * 0.84;
        renderSmPropPixel(ctx, cv.width / 2, anchorY, meta.id, now, 2.25);
        drawApprovalAnchorDot(ctx, cv.width / 2, anchorY);
      }

      for (const [vfxId, cv] of smVfxCanvases.entries()) {
        const ctx = cv.getContext('2d')!;
        drawScarletCathedralFloor(ctx, cv.width, cv.height, now);
        if (vfxId === 'sm_resurrection_pillar') {
          const anchorY = cv.height * 0.82;
          renderPixelVfx(ctx, {
            kind: 'sm_resurrection_pillar',
            theme: 'holy',
            fromX: cv.width / 2,
            fromY: anchorY,
            toX: cv.width / 2,
            toY: anchorY,
            progress: ((now % 1600) / 1600),
            timeMs: now,
            scale: 1.9,
          });
          drawApprovalAnchorDot(ctx, cv.width / 2, anchorY, '#3b82f6', 3.5);
        }
      }

      if (smArenaCanvas) {
        const ctx = smArenaCanvas.getContext('2d')!;
        drawScarletCathedralFloor(ctx, smArenaCanvas.width, smArenaCanvas.height, now);

        // 左右白石修道院血色十字旗与圣焰盆
        renderSmPropPixel(ctx, 130, 108, 'sm_banner_brazier', now, 2.0);
        renderSmPropPixel(ctx, smArenaCanvas.width - 130, 108, 'sm_banner_brazier', now, 2.0);

        const isDualCathedral =
          state.selectedSmBoss === 'mograine' || state.selectedSmBoss === 'whitemane';
        const groundProp: SmPropId =
          state.selectedSmBoss === 'doan'
            ? 'sm_arcane_ring'
            : state.selectedSmBoss === 'herod'
              ? 'sm_whirlwind_zone'
              : 'sm_resurrection_beam';
        renderSmPropPixel(ctx, 575, 212, groundProp, now, 2.05);

        const dx = smArena.heroTx - smArena.heroX;
        const dy = smArena.heroTy - smArena.heroY;
        const dist = Math.hypot(dx, dy);
        const moving = dist > 2.5;
        if (moving) {
          smArena.heroTargetRad = Math.atan2(dy, dx);
          const stepDist = Math.min(dist, 165 * dt);
          smArena.heroX += (dx / dist) * stepDist;
          smArena.heroY += (dy / dist) * stepDist;
        }
        smArena.heroRad = stepFacingRad(smArena.heroRad, smArena.heroTargetRad, 5.2 * dt);
        const bossTargetRad = Math.atan2(smArena.heroY - smArena.bossY, smArena.heroX - smArena.bossX);
        smArena.bossRad = stepFacingRad(smArena.bossRad, bossTargetRad, 3.6 * dt);

        if (moving) {
          ctx.save();
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(smArena.heroTx, smArena.heroTy, 8 + Math.sin(now * 0.01) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const actors: Array<{ y: number; draw: () => void }> = [
          {
            y: smArena.heroY,
            draw: () =>
              renderWowClassPixel64(ctx, smArena.heroX, smArena.heroY, {
                classId: 'PALADIN',
                rad: smArena.heroRad,
                action: moving ? 'move' : 'idle',
                timeMs: now,
                scale: 1.75,
              }),
          },
          {
            y: smArena.bossY,
            draw: () =>
              renderSmBossPixel(ctx, smArena.bossX, smArena.bossY, {
                bossId: state.selectedSmBoss,
                rad: smArena.bossRad,
                action: state.smAction,
                timeMs: now,
                scale: 1.65,
              }),
          },
        ];

        if (isDualCathedral) {
          // 大教堂双王同框联动
          const partnerBoss: SmBossId =
            state.selectedSmBoss === 'mograine' ? 'whitemane' : 'mograine';
          actors.push({
            y: 220,
            draw: () =>
              renderSmBossPixel(ctx, 1020, 215, {
                bossId: partnerBoss,
                rad: smArena.bossRad,
                action: 'cast',
                timeMs: now,
                scale: 1.62,
              }),
          });
        } else {
          const addId: SmAddId =
            state.selectedSmBoss === 'loksey'
              ? 'hunting_hound'
              : state.selectedSmBoss === 'herod'
                ? 'scarlet_trainee'
                : 'SCARLET_FOOTMAN';
          actors.push({
            y: 226,
            draw: () =>
              renderSmAddPixel(ctx, 1020, 222, {
                addId,
                rad: smArena.bossRad,
                timeMs: now,
                scale: 1.6,
              }),
          });
        }

        actors.sort((a, b) => a.y - b.y);
        for (const a of actors) a.draw();
        drawStageCacheCounter(ctx, smArenaCanvas.width, '血色同框舞台');
      }
    } else if (state.activeTab === 'stratholme') {
      if (state.shAutoSpin) {
        state.shRad = normAngle(state.shRad + 1.45 * dt);
        if (sliderShAngle) {
          sliderShAngle.value = String(Math.round((state.shRad * 180) / Math.PI));
        }
      }
      for (const meta of SH_BOSSES_META) {
        const cv = shBossCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStratholmeFloor(ctx, cv.width, cv.height, now);
        renderShBossPixel(ctx, cv.width / 2, cv.height * 0.53, {
          bossId: meta.id,
          rad: state.shRad,
          action: state.shAction,
          timeMs: now,
          scale: 1.45,
        });
      }
      for (const meta of SH_ADDS_META) {
        const cv = shAddCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStratholmeFloor(ctx, cv.width, cv.height, now);
        renderShAddPixel(ctx, cv.width / 2, cv.height * 0.54, {
          addId: meta.id,
          rad: state.shRad,
          timeMs: now,
          scale: 1.65,
        });
      }
      for (const meta of SH_PROPS_META) {
        const cv = shPropCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStratholmeFloor(ctx, cv.width, cv.height, now);
        const anchorY = cv.height * 0.84;
        renderShPropPixel(ctx, cv.width / 2, anchorY, meta.id, now, 2.25, 'bottom-center');
        drawApprovalAnchorDot(ctx, cv.width / 2, anchorY);
      }

      for (const [vfxId, cv] of shVfxCanvases.entries()) {
        const ctx = cv.getContext('2d')!;
        drawStratholmeFloor(ctx, cv.width, cv.height, now);
        if (vfxId === 'sh_death_pact_beam') {
          renderPixelVfx(ctx, {
            kind: 'sh_death_pact_beam',
            theme: 'shadow',
            fromX: cv.width * 0.2,
            fromY: cv.height * 0.62,
            toX: cv.width * 0.8,
            toY: cv.height * 0.44,
            progress: ((now % 1600) / 1600),
            timeMs: now,
            scale: 1.7,
          });
          drawApprovalAnchorDot(ctx, cv.width * 0.2, cv.height * 0.62, '#ef4444', 3.0);
          drawApprovalAnchorDot(ctx, cv.width * 0.8, cv.height * 0.44, '#3b82f6', 3.5);
        }
      }
      if (shArenaCanvas) {
        const ctx = shArenaCanvas.getContext('2d')!;
        drawStratholmeFloor(ctx, shArenaCanvas.width, shArenaCanvas.height, now);

        // 左右焚城街巷火堆 + 中央机制地标（屠宰房铁栅 / 通灵阵）
        renderShPropPixel(ctx, 145, 118, 'sh_burning_alley', now, 1.95);
        renderShPropPixel(ctx, shArenaCanvas.width - 145, 118, 'sh_burning_alley', now, 1.95);
        const stageProp: ShPropId =
          state.selectedShBoss === 'ramstein'
            ? 'sh_slaughter_gate'
            : state.selectedShBoss === 'willey'
              ? 'sh_burning_alley'
              : 'sh_necrotic_rune';
        renderShPropPixel(ctx, 575, 212, stageProp, now, 2.05);

        const dx = shArena.heroTx - shArena.heroX;
        const dy = shArena.heroTy - shArena.heroY;
        const dist = Math.hypot(dx, dy);
        const moving = dist > 2.5;
        if (moving) {
          shArena.heroTargetRad = Math.atan2(dy, dx);
          const stepDist = Math.min(dist, 240 * dt);
          shArena.heroX += (dx / dist) * stepDist;
          shArena.heroY += (dy / dist) * stepDist;
        }
        shArena.heroRad = stepFacingRad(shArena.heroRad, shArena.heroTargetRad, 8.5 * dt);
        const bossTargetRad = Math.atan2(shArena.heroY - shArena.bossY, shArena.heroX - shArena.bossX);
        shArena.bossRad = stepFacingRad(shArena.bossRad, bossTargetRad, 3.6 * dt);

        if (moving) {
          ctx.save();
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(shArena.heroTx, shArena.heroTy, 8 + Math.sin(now * 0.01) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const addForBoss: ShAddId =
          state.selectedShBoss === 'willey'
            ? 'rifleman'
            : state.selectedShBoss === 'balnazzar'
              ? 'ACOLYTE_ZIGGURAT'
              : state.selectedShBoss === 'ramstein'
                ? 'undead_add'
                : 'skeleton';

        const actors = [
          {
            y: shArena.heroY,
            draw: () =>
              renderWowClassPixel64(ctx, shArena.heroX, shArena.heroY, {
                classId: 'PALADIN',
                rad: shArena.heroRad,
                action: moving ? 'move' : 'idle',
                timeMs: now,
                scale: 1.75,
              }),
          },
          {
            y: shArena.bossY,
            draw: () =>
              renderShBossPixel(ctx, shArena.bossX, shArena.bossY, {
                bossId: state.selectedShBoss,
                rad: shArena.bossRad,
                action: state.shAction,
                timeMs: now,
                scale: 1.65,
              }),
          },
          {
            y: 226,
            draw: () =>
              renderShAddPixel(ctx, 1020, 222, {
                addId: addForBoss,
                rad: shArena.bossRad,
                timeMs: now,
                scale: 1.6,
              }),
          },
        ];
        actors.sort((a, b) => a.y - b.y);
        for (const a of actors) a.draw();
        drawStageCacheCounter(ctx, shArenaCanvas.width, '斯坦索姆同框舞台');
      }
    } else if (state.activeTab === 'dragonsoul') {
      if (state.dsAutoSpin) {
        state.dsRad = normAngle(state.dsRad + 1.45 * dt);
        if (sliderDsAngle) {
          sliderDsAngle.value = String(Math.round((state.dsRad * 180) / Math.PI));
        }
      }
      for (const meta of DS_BOSSES_META) {
        const cv = dsBossCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawDragonSoulFloor(ctx, cv.width, cv.height, now);
        renderDsBossPixel(ctx, cv.width / 2, cv.height * 0.53, {
          bossId: meta.id,
          rad: state.dsRad,
          action: state.dsAction,
          timeMs: now,
          scale: 1.45,
        });
      }
      for (const meta of DS_ADDS_META) {
        const cv = dsAddCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawDragonSoulFloor(ctx, cv.width, cv.height, now);
        renderDsAddPixel(ctx, cv.width / 2, cv.height * 0.54, {
          addId: meta.id,
          rad: state.dsRad,
          timeMs: now,
          scale: 1.65,
        });
      }
      for (const meta of DS_PROPS_META) {
        const cv = dsPropCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawDragonSoulFloor(ctx, cv.width, cv.height, now);
        const isBottom =
          meta.id === 'ds_pillar' || meta.id === 'ds_resonance_crystal' || meta.id === 'ds_ship_fire';
        const anchorY = isBottom ? cv.height * 0.84 : cv.height * 0.54;
        renderDsPropPixel(ctx, cv.width / 2, anchorY, meta.id, now, 2.25);
        drawApprovalAnchorDot(ctx, cv.width / 2, anchorY);
      }

      for (const [vfxId, cv] of dsVfxCanvases.entries()) {
        const ctx = cv.getContext('2d')!;
        drawDragonSoulFloor(ctx, cv.width, cv.height, now);
        if (vfxId === 'ds_twilight_suppression') {
          renderPixelVfx(ctx, {
            kind: 'ds_twilight_suppression',
            theme: 'shadow',
            fromX: cv.width / 2,
            fromY: cv.height * 0.54,
            toX: cv.width / 2,
            toY: cv.height * 0.54,
            progress: ((now % 2000) / 2000),
            timeMs: now,
            scale: 2.05,
          });
        } else if (vfxId === 'ds_cataclysm_suppression') {
          renderPixelVfx(ctx, {
            kind: 'ds_cataclysm_suppression',
            theme: 'fire',
            fromX: cv.width / 2,
            fromY: cv.height * 0.54,
            toX: cv.width / 2,
            toY: cv.height * 0.54,
            progress: ((now % 2200) / 2200),
            timeMs: now,
            scale: 2.05,
          });
        } else if (vfxId === 'meteor_elementium_warning') {
          renderPixelVfx(ctx, {
            kind: 'meteor_elementium_warning',
            theme: 'fire',
            fromX: cv.width / 2,
            fromY: cv.height * 0.54,
            toX: cv.width / 2,
            toY: cv.height * 0.54,
            progress: ((now % 1800) / 1800),
            timeMs: now,
            scale: 2.0,
          });
        }
      }
      if (dsArenaCanvas) {
        const ctx = dsArenaCanvas.getContext('2d')!;
        drawDragonSoulFloor(ctx, dsArenaCanvas.width, dsArenaCanvas.height, now);

        // 龙眠神殿 / 飞艇 / 龙背地标联动
        renderDsPropPixel(ctx, 145, 118, 'ds_pillar', now, 1.9);
        renderDsPropPixel(ctx, dsArenaCanvas.width - 145, 118, 'ds_resonance_crystal', now, 1.9);
        const stageProp: DsPropId =
          state.selectedDsBoss === 'zonozz'
            ? 'ds_void_orb'
            : state.selectedDsBoss === 'blackhorn'
              ? 'ds_ship_fire'
              : state.selectedDsBoss === 'spine'
                ? 'ds_spine_plate'
                : state.selectedDsBoss === 'madness'
                  ? 'ds_scorched_pit'
                  : 'ds_resonance_crystal';
        renderDsPropPixel(ctx, 575, 212, stageProp, now, 2.05);

        const dx = dsArena.heroTx - dsArena.heroX;
        const dy = dsArena.heroTy - dsArena.heroY;
        const dist = Math.hypot(dx, dy);
        const moving = dist > 2.5;
        if (moving) {
          dsArena.heroTargetRad = Math.atan2(dy, dx);
          const stepDist = Math.min(dist, 240 * dt);
          dsArena.heroX += (dx / dist) * stepDist;
          dsArena.heroY += (dy / dist) * stepDist;
        }
        dsArena.heroRad = stepFacingRad(dsArena.heroRad, dsArena.heroTargetRad, 8.5 * dt);
        const bossTargetRad = Math.atan2(dsArena.heroY - dsArena.bossY, dsArena.heroX - dsArena.bossX);
        dsArena.bossRad = stepFacingRad(dsArena.bossRad, bossTargetRad, 5.8 * dt);

        if (moving) {
          ctx.save();
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(dsArena.heroTx, dsArena.heroTy, 8 + Math.sin(now * 0.01) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const addForBoss: DsAddId =
          state.selectedDsBoss === 'yorsahj'
            ? 'yorsahj_blood'
            : state.selectedDsBoss === 'hagara'
              ? 'conduit_crystal'
              : state.selectedDsBoss === 'spine'
                ? 'hideous_amalgamation'
                : state.selectedDsBoss === 'madness'
                  ? 'elementium_arrow'
                  : state.selectedDsBoss === 'blackhorn'
                    ? 'LAVA_DRAKE'
                    : 'TWILIGHT_DRAKONID';

        const actors: Array<{ y: number; draw: () => void }> = [
          {
            y: dsArena.heroY,
            draw: () =>
              renderWowClassPixel64(ctx, dsArena.heroX, dsArena.heroY, {
                classId: 'PALADIN',
                rad: dsArena.heroRad,
                action: moving ? 'move' : 'idle',
                timeMs: now,
                scale: 1.75,
              }),
          },
          {
            y: dsArena.bossY,
            draw: () =>
              renderDsBossPixel(ctx, dsArena.bossX, dsArena.bossY, {
                bossId: state.selectedDsBoss,
                rad: dsArena.bossRad,
                action: state.dsAction,
                timeMs: now,
                scale: 1.65,
              }),
          },
          {
            y: 226,
            draw: () =>
              renderDsAddPixel(ctx, 1020, 222, {
                addId: addForBoss,
                rad: dsArena.bossRad,
                timeMs: now,
                scale: 1.6,
              }),
          },
        ];

        if (state.selectedDsBoss === 'morchok' && state.dsAction === 'cast') {
          actors.push({
            y: 196,
            draw: () =>
              renderDsBossPixel(ctx, 1135, 178, {
                bossId: 'kohcrom',
                rad: dsArena.bossRad,
                action: 'cast',
                timeMs: now,
                scale: 1.55,
              }),
          });
        }

        actors.sort((a, b) => a.y - b.y);
        for (const a of actors) a.draw();
        drawStageCacheCounter(ctx, dsArenaCanvas.width, '巨龙之魂同框舞台');
      }
    } else if (state.activeTab === 'common') {
      if (state.commonAutoSpin) {
        state.commonRad = normAngle(state.commonRad + 1.45 * dt);
        if (sliderCommonAngle) {
          sliderCommonAngle.value = String(Math.round((state.commonRad * 180) / Math.PI));
        }
      }

      for (const meta of COMMON_PROPS_META) {
        const cv = commonPropCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStoneFloor(ctx, cv.width, cv.height);
        const anchorY = cv.height * 0.84;
        if (meta.id === 'lightwell') {
          renderPixelVfx(ctx, {
            kind: 'general_ring',
            theme: 'nature',
            fromX: cv.width / 2,
            fromY: anchorY,
            toX: cv.width / 2,
            toY: anchorY,
            progress: (now % 1400) / 1400,
            timeMs: now,
            scale: 1.5,
          });
        }
        renderCommonPropPixel(ctx, cv.width / 2, anchorY, meta.id, now, 2.25, 'bottom-center');
        drawApprovalAnchorDot(ctx, cv.width / 2, anchorY);
      }

      for (const meta of COMMON_PETS_META) {
        const cv = commonPetCanvases.get(meta.id);
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        drawStoneFloor(ctx, cv.width, cv.height);
        renderCommonPetPixel(ctx, cv.width / 2, cv.height * 0.54, {
          petId: meta.id,
          rad: state.commonRad,
          action: state.commonAction,
          timeMs: now,
          scale: 1.75,
        });
      }

      if (commonArenaCanvas) {
        const ctx = commonArenaCanvas.getContext('2d')!;
        drawStoneFloor(ctx, commonArenaCanvas.width, commonArenaCanvas.height);

        // 圣光井地面光圈 + 四大图腾 + 英雄/魔物墓碑 + 出口传送门
        renderPixelVfx(ctx, {
          kind: 'general_ring',
          theme: 'nature',
          fromX: 520,
          fromY: 185,
          toX: 520,
          toY: 185,
          progress: (now % 1600) / 1600,
          timeMs: now,
          scale: 2.3,
        });

        const dx = commonArena.heroTx - commonArena.heroX;
        const dy = commonArena.heroTy - commonArena.heroY;
        const dist = Math.hypot(dx, dy);
        const moving = dist > 2.5;
        if (moving) {
          commonArena.heroTargetRad = Math.atan2(dy, dx);
          const stepDist = Math.min(dist, 220 * dt);
          commonArena.heroX += (dx / dist) * stepDist;
          commonArena.heroY += (dy / dist) * stepDist;
        }
        commonArena.heroRad = stepFacingRad(commonArena.heroRad, commonArena.heroTargetRad, 8.2 * dt);

        // 宠物跟随主角（保持后方偏移）
        const petTx = commonArena.heroX - Math.cos(commonArena.heroRad) * 62;
        const petTy = commonArena.heroY - Math.sin(commonArena.heroRad) * 42 + 12;
        const pdx = petTx - commonArena.petX;
        const pdy = petTy - commonArena.petY;
        const pdist = Math.hypot(pdx, pdy);
        const petMoving = pdist > 4;
        if (petMoving) {
          const pstep = Math.min(pdist, 200 * dt);
          commonArena.petX += (pdx / pdist) * pstep;
          commonArena.petY += (pdy / pdist) * pstep;
          commonArena.petRad = stepFacingRad(commonArena.petRad, Math.atan2(pdy, pdx), 7.5 * dt);
        } else {
          commonArena.petRad = stepFacingRad(commonArena.petRad, commonArena.heroRad, 5.5 * dt);
        }

        if (moving) {
          ctx.save();
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(commonArena.heroTx, commonArena.heroTy, 8 + Math.sin(now * 0.01) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const stageProps: Array<{ x: number; y: number; id: CommonPropId; scale: number }> = [
          { x: 145, y: 120, id: 'maze_void_torch', scale: 1.75 },
          { x: 520, y: 185, id: 'lightwell', scale: 2.0 },
          { x: 690, y: 140, id: 'totem_spirit_link', scale: 1.85 },
          { x: 775, y: 195, id: 'totem_mana_tide', scale: 1.85 },
          { x: 860, y: 140, id: 'totem_healing_tide', scale: 1.85 },
          { x: 945, y: 195, id: 'totem_windfury', scale: 1.85 },
          { x: 1060, y: 150, id: 'tombstone_ally', scale: 1.75 },
          { x: 1135, y: 205, id: 'tombstone_mob', scale: 1.75 },
          { x: 1235, y: 155, id: 'maze_exit_portal', scale: 1.95 },
        ];

        const drawQueue: Array<{ y: number; draw: () => void }> = stageProps.map((sp) => ({
          y: sp.y,
          draw: () => renderCommonPropPixel(ctx, sp.x, sp.y, sp.id, now, sp.scale, 'bottom-center'),
        }));

        drawQueue.push({
          y: commonArena.petY,
          draw: () =>
            renderCommonPetPixel(ctx, commonArena.petX, commonArena.petY, {
              petId: state.selectedCommonPet,
              rad: commonArena.petRad,
              action: petMoving ? 'move' : state.commonAction,
              timeMs: now,
              scale: 1.55,
            }),
        });
        drawQueue.push({
          y: commonArena.heroY,
          draw: () =>
            renderWowClassPixel64(ctx, commonArena.heroX, commonArena.heroY, {
              classId: 'PRIEST',
              rad: commonArena.heroRad,
              action: moving ? 'move' : 'idle',
              timeMs: now,
              scale: 1.75,
            }),
        });

        drawQueue.sort((a, b) => a.y - b.y);
        for (const item of drawQueue) item.draw();
        drawStageCacheCounter(ctx, commonArenaCanvas.width, '通用物件与宠物舞台');
      }
    }

    const arenaMoveSpeed = 240;
    const arenaTurnMult = 1.65;

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);

  initIconPixelizeApproval();
  initSkillVfxJsonTab(() => state.activeTab === 'skill-vfx-json');

  document.getElementById('btn-copy-approval')?.addEventListener('click', async () => {
    const note =
      (document.getElementById('approval-note') as HTMLTextAreaElement | null)?.value.trim() ?? '';
    const txt = `【wow-mini-main 方案一 · 血色修道院全套资产审批】\n结论：${
      note || '血色修道院 7 位首领差异化造型、小怪与白石回廊机关通过，继续推进斯坦索姆'
    }`;
    try {
      await navigator.clipboard.writeText(txt);
      alert('已复制审批意见，粘贴发给我即可。');
    } catch {
      prompt('请手动复制审批意见：', txt);
    }
  });
}

function initSkillVfxJsonTab(isTabActive: () => boolean): void {
  const summaryEl = document.getElementById('vfx-json-summary');
  const groupSel = document.getElementById('sel-vfx-json-group') as HTMLSelectElement | null;
  const unitSel = document.getElementById('sel-vfx-json-unit') as HTMLSelectElement | null;
  const searchInput = document.getElementById('input-vfx-json-search') as HTMLInputElement | null;
  const batchUnitSel = document.getElementById('sel-vfx-json-batch-unit') as HTMLSelectElement | null;
  const batchThemeSel = document.getElementById('sel-vfx-json-batch-theme') as HTMLSelectElement | null;
  const batchApplyBtn = document.getElementById('btn-vfx-json-batch-apply') as HTMLButtonElement | null;
  const batchSingleSel = document.getElementById('sel-vfx-json-batch-single') as HTMLSelectElement | null;
  const batchSingleBtn = document.getElementById('btn-vfx-json-batch-single') as HTMLButtonElement | null;
  const batchAoeSel = document.getElementById('sel-vfx-json-batch-aoe') as HTMLSelectElement | null;
  const batchAoeBtn = document.getElementById('btn-vfx-json-batch-aoe') as HTMLButtonElement | null;
  const autoCatSel = document.getElementById('sel-vfx-json-auto-cat') as HTMLSelectElement | null;
  const autoVfxSel = document.getElementById('sel-vfx-json-auto-vfx') as HTMLSelectElement | null;
  const autoThemeSel = document.getElementById('sel-vfx-json-auto-theme') as HTMLSelectElement | null;
  const autoApplyBtn = document.getElementById('btn-vfx-json-auto-apply') as HTMLButtonElement | null;
  const autoSaveChk = document.getElementById('chk-vfx-json-autosave') as HTMLInputElement | null;
  const tableWrap = document.getElementById('vfx-json-table-wrap');
  const statusEl = document.getElementById('vfx-json-status');
  const previewTitleEl = document.getElementById('vfx-json-preview-title');
  const previewDescEl = document.getElementById('vfx-json-preview-desc');
  const previewCanvas = document.getElementById('vfx-json-preview-canvas') as HTMLCanvasElement | null;
  const anchorOverrideChk = document.getElementById('chk-vfx-json-anchor-override') as HTMLInputElement | null;
  const anchorResetBtn = document.getElementById('btn-vfx-json-anchor-reset') as HTMLButtonElement | null;
  const anchorEditorEl = document.getElementById('vfx-json-anchor-editor');
  const scopeButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-vfx-json-scope]')
  );
  if (!tableWrap || !groupSel) return;

  type Scope = 'classes' | 'bosses' | 'adds';
  type SkillAutoCategory = 'aoe' | 'single' | 'heal' | 'buff' | 'resurrect';
  let currentScope: Scope = 'classes';
  let catalog: SkillVfxBindingsCatalog = getActiveSkillVfxCatalog();
  let activePreview: {
    label: string;
    entry: SkillVfxBindingEntry;
    unitRef: UnitVfxLookupRef;
    classId?: string;
  } | null = null;
  let pinnedPreview = false;
  let lastEditedUnitRef: UnitVfxLookupRef | null = null;
  let autoSaveTimer: number | null = null;

  const AUTO_CAT_META: Record<SkillAutoCategory, { label: string; color: string }> = {
    aoe: { label: 'AOE', color: '#38bdf8' },
    single: { label: '单体/普攻', color: '#d97706' },
    heal: { label: '治愈', color: '#4ade80' },
    buff: { label: '加成/加蓝', color: '#f472b6' },
    resurrect: { label: '复生/复活', color: '#facc15' },
  };

  const classifySkillAutoCategory = (entry: SkillVfxBindingEntry): SkillAutoCategory => {
    const text = `${entry.spellId} ${entry.name} ${entry.description || ''}`;
    if (
      /复活|复生|起死回生|灵魂石|resurrect|rebirth|revive|redemption|ancestral_spirit|whitemane_resurrection/i.test(
        text
      ) ||
      entry.vfxKind === 'sm_resurrection_pillar' ||
      entry.vfxKind === 'boss_beam_resurrect'
    ) {
      return 'resurrect';
    }
    if (
      entry.vfxKind === 'heal_single' ||
      entry.vfxKind === 'heal_aoe' ||
      /治疗|治愈|回春|愈合|圣光闪|圣光术|宁静|生命绽放|野性成长|激流|圣光道标|祷言|苦修|殉道|真言术：静|heal|renew|rejuv|regrowth|tranquility|lifebloom|wild_growth|riptide|penance|flash_of_light|holy_light|divine_hymn|chain_heal|healing_tide|healing_rain/i.test(
        text
      )
    ) {
      return 'heal';
    }
    if (
      entry.vfxKind === 'ward_shield' ||
      /法力|回蓝|蓝量|智慧|激活|奥术光辉|王者|印记|耐力|护盾|盾墙|圣盾|冰固|反魔法|树皮|渐隐|嗜血|英勇|狂暴|符文分流|图腾|驱散|净化|解除|清除|mana|innervate|brilliance|kings|mark_of_the_wild|fortitude|shield|barrier|barkskin|bloodlust|heroism|berserk|mana_tide|windfury|spirit_link|dispel|cleanse|purify|remove_|arcane_power|avenging_wrath|combustion/i.test(
        text
      )
    ) {
      return 'buff';
    }
    if (
      entry.vfxKind === 'melee_sword_aoe' ||
      entry.vfxKind === 'melee_spear_aoe' ||
      entry.vfxKind === 'ranged_aoe' ||
      entry.vfxKind === 'boss_cone' ||
      entry.vfxKind === 'boss_ground' ||
      entry.vfxKind === 'void_mists_veil' ||
      entry.vfxKind === 'full_screen_mist' ||
      entry.vfxKind === 'chain_bounce' ||
      /群体|范围|aoe|周围|所有敌人|全团|全体|风暴|暴风雪|烈焰风暴|奥爆|顺劈|横扫|旋风|奉献|凋零|传染|刀扇|多重|弹幕|地震|流星|陨石|whirlwind|blizzard|flamestrike|arcane_explosion|cleave|sweeping|consecration|death_and_decay|fan_of_knives|multishot|rain_of_fire|chain_lightning/i.test(
        text
      )
    ) {
      return 'aoe';
    }
    return 'single';
  };

  const VFX_KIND_OPTIONS: Array<{ value: ResolvedCombatPixelVfxKind | 'none'; label: string }> = [
    { value: 'melee_sword_single', label: '剑·砍击（单体）' },
    { value: 'melee_sword_aoe', label: '剑·旋风（AOE）' },
    { value: 'melee_spear_single', label: '枪·突刺（单体）' },
    { value: 'melee_spear_aoe', label: '枪·横扫（AOE）' },
    { value: 'ranged_single', label: '远程弹道（单体）' },
    { value: 'ranged_aoe', label: '远程陨落（AOE）' },
    { value: 'heal_single', label: '单体治疗光柱' },
    { value: 'heal_aoe', label: '群体治疗（AOE）' },
    { value: 'ward_shield', label: '护盾 / 减伤壁垒' },
    { value: 'link_tether', label: '连线 / 引导射线' },
    { value: 'chain_bounce', label: '链式弹跳' },
    { value: 'boss_cone', label: '首领扇形吐息 / 顺劈' },
    { value: 'boss_ground', label: '首领地面法阵 / 震击' },
    { value: 'charge_afterimage', label: '冲锋残影' },
    { value: 'sm_resurrection_pillar', label: '复活圣光柱' },
    { value: 'boss_beam_resurrect', label: '灵魂接引光柱' },
    { value: 'void_mists_veil', label: '虚空迷雾幕布' },
    { value: 'sh_death_pact_beam', label: '死亡契约暗影光束' },
    { value: 'full_screen_mist', label: '全屏雾效' },
    { value: 'none', label: '无特效 (none)' },
  ];

  const THEME_OPTIONS: Array<{ value: PixelVfxTheme; label: string; color: string }> = [
    { value: 'physical', label: '物理灰棕 (physical)', color: '#a89078' },
    { value: 'holy', label: '神圣金 (holy)', color: '#fde047' },
    { value: 'fire', label: '火焰红 (fire)', color: '#ef4444' },
    { value: 'frost', label: '冰霜/奥术/雷蓝 (frost)', color: '#38bdf8' },
    { value: 'nature', label: '自然/剧毒绿 (nature)', color: '#4ade80' },
    { value: 'shadow', label: '暗影/虚空紫 (shadow)', color: '#c084fc' },
    { value: 'defense', label: '雪白防御 (defense)', color: '#f8fafc' },
  ];

  const THEME_COLOR_MAP: Record<PixelVfxTheme, string> = Object.fromEntries(
    THEME_OPTIONS.map((t) => [t.value, t.color])
  ) as Record<PixelVfxTheme, string>;

  if (batchThemeSel) {
    batchThemeSel.innerHTML = '';
    for (const opt of THEME_OPTIONS) {
      const o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      batchThemeSel.appendChild(o);
    }
  }
  if (batchSingleSel) {
    batchSingleSel.innerHTML = '';
    for (const val of ['melee_sword_single', 'melee_spear_single', 'ranged_single'] as const) {
      const found = VFX_KIND_OPTIONS.find((x) => x.value === val);
      const o = document.createElement('option');
      o.value = val;
      o.textContent = found?.label ?? val;
      batchSingleSel.appendChild(o);
    }
  }
  if (batchAoeSel) {
    batchAoeSel.innerHTML = '';
    for (const val of ['melee_sword_aoe', 'melee_spear_aoe', 'ranged_aoe', 'boss_cone', 'boss_ground'] as const) {
      const found = VFX_KIND_OPTIONS.find((x) => x.value === val);
      const o = document.createElement('option');
      o.value = val;
      o.textContent = found?.label ?? val;
      batchAoeSel.appendChild(o);
    }
  }

  if (autoVfxSel) {
    autoVfxSel.innerHTML = '';
    const keepOpt = document.createElement('option');
    keepOpt.value = '__KEEP__';
    keepOpt.textContent = '保持原特效不变';
    autoVfxSel.appendChild(keepOpt);
    for (const opt of VFX_KIND_OPTIONS) {
      const o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      autoVfxSel.appendChild(o);
    }
  }
  if (autoThemeSel) {
    autoThemeSel.innerHTML = '';
    const keepOpt = document.createElement('option');
    keepOpt.value = '__KEEP__';
    keepOpt.textContent = '保持原颜色不变';
    autoThemeSel.appendChild(keepOpt);
    for (const opt of THEME_OPTIONS) {
      const o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      autoThemeSel.appendChild(o);
    }
  }

  const setStatus = (msg: string, isError = false) => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.style.color = isError ? '#f87171' : '#34d399';
  };

  const persistCatalogChange = (statusPrefix?: string) => {
    saveActiveSkillVfxCatalog(catalog);
    if (!autoSaveChk?.checked) {
      if (statusPrefix) setStatus(`${statusPrefix}（仅浏览器暂存，未勾选自动保存）`);
      return;
    }
    if (autoSaveTimer !== null) {
      window.clearTimeout(autoSaveTimer);
    }
    autoSaveTimer = window.setTimeout(async () => {
      autoSaveTimer = null;
      try {
        const resp = await fetch('/api/skill-vfx-bindings/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(catalog),
        });
        const data = (await resp.json()) as { ok?: boolean; backupFile?: string; error?: string };
        if (!resp.ok || !data.ok) {
          throw new Error(data.error || `HTTP ${resp.status}`);
        }
        setStatus(
          `${statusPrefix ? `${statusPrefix} · ` : ''}已自动覆盖保存 JSON（备份：${data.backupFile ?? '无'}）`
        );
      } catch (err) {
        setStatus(
          `自动覆盖磁盘失败（已存本地缓存）：${err instanceof Error ? err.message : String(err)}`,
          true
        );
      }
    }, 220);
  };

  const updateSummary = () => {
    let classSkillUnique = 0;
    let classSkillTotal = 0;
    for (const c of catalog.classes) {
      const seenNames = new Set<string>();
      for (const sp of c.specs) {
        classSkillTotal += sp.skills.length;
        for (const sk of sp.skills) seenNames.add(sk.name);
      }
      classSkillUnique += seenNames.size;
    }
    let bossSkillCount = 0;
    let addSkillCount = 0;
    for (const d of catalog.dungeons) {
      for (const b of d.bosses) bossSkillCount += b.skills.length;
      for (const a of d.adds) addSkillCount += a.skills.length;
    }
    if (summaryEl) {
      summaryEl.textContent = `${catalog.classes.length} 职业 (${classSkillUnique} 去重 / ${classSkillTotal} 专精项) · ${catalog.dungeons.length} 副本 (${bossSkillCount} Boss / ${addSkillCount} 小怪)`;
    }
  };

  const populateBatchUnitSelect = () => {
    if (!batchUnitSel) return;
    const group = groupSel.value;
    const unitVal = unitSel?.value || '__ALL__';
    batchUnitSel.innerHTML = '';

    const addOption = (val: string, text: string) => {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = text;
      batchUnitSel.appendChild(o);
    };

    let desiredVal = '__ALL__';
    if (currentScope === 'classes') {
      if (group === '__ALL__') {
        addOption('__ALL__', '全部 10 职业');
      }
      for (const c of catalog.classes) {
        if (group !== '__ALL__' && c.classId !== group) continue;
        addOption(`class:${c.classId}`, `${c.className} (${c.classId}) 全部技能`);
      }
      if (group !== '__ALL__') {
        desiredVal = `class:${group}`;
      } else if (unitVal.startsWith('class:')) {
        desiredVal = unitVal;
      }
    } else if (currentScope === 'bosses') {
      addOption(
        group === '__ALL__' ? '__ALL__' : `dungeon:${group}`,
        group === '__ALL__' ? '全部副本全部 Boss' : '当前副本全部 Boss'
      );
      for (const d of catalog.dungeons) {
        if (group !== '__ALL__' && d.dungeonId !== group) continue;
        for (const b of d.bosses) {
          addOption(`boss:${d.dungeonId}:${b.bossId}`, `${d.dungeonName} · ${b.bossName}`);
        }
      }
      if (unitVal !== '__ALL__') {
        desiredVal = `boss:${unitVal}`;
      } else if (group !== '__ALL__') {
        desiredVal = `dungeon:${group}`;
      }
    } else {
      addOption(
        group === '__ALL__' ? '__ALL__' : `dungeon:${group}`,
        group === '__ALL__' ? '全部副本全部小怪' : '当前副本全部小怪'
      );
      for (const d of catalog.dungeons) {
        if (group !== '__ALL__' && d.dungeonId !== group) continue;
        for (const a of d.adds) {
          addOption(`add:${d.dungeonId}:${a.addId}`, `${d.dungeonName} · ${a.addName}`);
        }
      }
      if (unitVal !== '__ALL__') {
        desiredVal = `add:${unitVal}`;
      } else if (group !== '__ALL__') {
        desiredVal = `dungeon:${group}`;
      }
    }

    if (Array.from(batchUnitSel.options).some((o) => o.value === desiredVal)) {
      batchUnitSel.value = desiredVal;
    } else if (batchUnitSel.options.length > 0) {
      batchUnitSel.selectedIndex = 0;
    }
  };

  const populateUnitSelect = () => {
    if (!unitSel) {
      populateBatchUnitSelect();
      return;
    }
    const prev = unitSel.value;
    const group = groupSel.value;
    unitSel.innerHTML = '';
    const addOpt = (val: string, text: string) => {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = text;
      unitSel.appendChild(o);
    };

    if (currentScope === 'classes') {
      if (group === '__ALL__') {
        addOpt('__ALL__', '全部角色/职业');
        for (const c of catalog.classes) {
          addOpt(`class:${c.classId}`, `${c.className} (${c.classId})`);
        }
      } else {
        addOpt('__ALL__', '当前职业全部专精');
        const cls = catalog.classes.find((c) => c.classId === group);
        if (cls) {
          for (const sp of cls.specs) {
            addOpt(`spec:${sp.specId}`, sp.specName);
          }
        }
      }
    } else if (currentScope === 'bosses') {
      addOpt('__ALL__', '全部 Boss');
      for (const d of catalog.dungeons) {
        if (group !== '__ALL__' && d.dungeonId !== group) continue;
        for (const b of d.bosses) {
          addOpt(`${d.dungeonId}:${b.bossId}`, group === '__ALL__' ? `${d.dungeonName} · ${b.bossName}` : b.bossName);
        }
      }
    } else {
      addOpt('__ALL__', '全部小怪');
      for (const d of catalog.dungeons) {
        if (group !== '__ALL__' && d.dungeonId !== group) continue;
        for (const a of d.adds) {
          addOpt(`${d.dungeonId}:${a.addId}`, group === '__ALL__' ? `${d.dungeonName} · ${a.addName}` : a.addName);
        }
      }
    }

    if (Array.from(unitSel.options).some((o) => o.value === prev)) {
      unitSel.value = prev;
    } else {
      unitSel.value = '__ALL__';
    }
    populateBatchUnitSelect();
  };

  const populateGroupSelect = () => {
    const prev = groupSel.value;
    groupSel.innerHTML = '';
    const allOpt = document.createElement('option');
    allOpt.value = '__ALL__';
    allOpt.textContent =
      currentScope === 'classes'
        ? '全部职业'
        : currentScope === 'bosses'
          ? '全部副本'
          : '全部副本';
    groupSel.appendChild(allOpt);

    if (currentScope === 'classes') {
      for (const c of catalog.classes) {
        const opt = document.createElement('option');
        opt.value = c.classId;
        opt.textContent = `${c.className} (${c.classId})`;
        groupSel.appendChild(opt);
      }
    } else {
      for (const d of catalog.dungeons) {
        const opt = document.createElement('option');
        opt.value = d.dungeonId;
        opt.textContent = `${d.dungeonName} (${d.dungeonId})`;
        groupSel.appendChild(opt);
      }
    }
    if (Array.from(groupSel.options).some((o) => o.value === prev)) {
      groupSel.value = prev;
    } else {
      groupSel.value = '__ALL__';
    }
    populateUnitSelect();
  };

  let skillAnchorEditor: ReturnType<typeof mountVfxAnchorProfileEditor> | null = null;

  const applySkillAnchorOverride = (nextOverride: VfxAnchorProfile | null) => {
    if (!activePreview) return;
    const { entry, classId } = activePreview;
    if (classId) {
      const cnt = syncClassSkillByName(catalog, classId, entry.name, {
        anchorOverride: nextOverride,
        manuallyEdited: true,
      });
      persistCatalogChange(
        nextOverride
          ? `已同步覆盖「${entry.name}」锚点（同职业 ${cnt} 项）→ ${formatVfxAnchorSummary(nextOverride)}`
          : `已恢复「${entry.name}」跟随特效默认锚点（同职业 ${cnt} 项）`
      );
    } else {
      if (nextOverride) {
        entry.anchorOverride = cloneVfxAnchorProfile(nextOverride);
      } else {
        delete entry.anchorOverride;
      }
      entry.manuallyEdited = true;
      persistCatalogChange(
        nextOverride
          ? `已覆盖「${entry.name}」锚点 → ${formatVfxAnchorSummary(nextOverride)}`
          : `已恢复「${entry.name}」跟随特效默认锚点`
      );
    }
    syncSkillAnchorPanel();
    renderTable(true);
  };

  if (anchorEditorEl) {
    skillAnchorEditor = mountVfxAnchorProfileEditor(anchorEditorEl, {
      compact: true,
      onChange: (nextProfile) => {
        if (!activePreview || activePreview.entry.vfxKind === 'none') return;
        if (anchorOverrideChk) anchorOverrideChk.checked = true;
        applySkillAnchorOverride(nextProfile);
      },
    });
  }

  anchorOverrideChk?.addEventListener('change', () => {
    if (!activePreview || activePreview.entry.vfxKind === 'none') return;
    if (anchorOverrideChk.checked) {
      const base =
        resolveSkillEffectiveAnchorProfile(activePreview.entry, catalog) ??
        getEffectiveVfxDefaultAnchor(activePreview.entry.vfxKind, catalog);
      applySkillAnchorOverride(base);
    } else {
      applySkillAnchorOverride(null);
    }
  });

  anchorResetBtn?.addEventListener('click', () => {
    if (!activePreview) return;
    if (anchorOverrideChk) anchorOverrideChk.checked = false;
    applySkillAnchorOverride(null);
  });

  const syncSkillAnchorPanel = () => {
    if (!activePreview || activePreview.entry.vfxKind === 'none') {
      if (anchorOverrideChk) {
        anchorOverrideChk.checked = false;
        anchorOverrideChk.disabled = true;
      }
      if (anchorResetBtn) anchorResetBtn.disabled = true;
      if (anchorEditorEl) {
        anchorEditorEl.innerHTML =
          '<div style="font-size:11.5px;color:#64748b;padding:4px 0;">当前技能未绑定特效或尚未选中技能</div>';
      }
      return;
    }
    const entry = activePreview.entry;
    const kind = entry.vfxKind;
    if (kind === 'none') return;
    const hasOverride = Boolean(entry.anchorOverride);
    const eff =
      resolveSkillEffectiveAnchorProfile(entry, catalog) ??
      getEffectiveVfxDefaultAnchor(kind, catalog);
    if (anchorOverrideChk) {
      anchorOverrideChk.disabled = false;
      anchorOverrideChk.checked = hasOverride;
    }
    if (anchorResetBtn) anchorResetBtn.disabled = !hasOverride;
    skillAnchorEditor?.setValue(eff, kind, !hasOverride);
  };

  const setPreview = (
    label: string,
    entry: SkillVfxBindingEntry,
    unitRef: UnitVfxLookupRef,
    classId?: string,
    pin = false
  ) => {
    if (pin) pinnedPreview = true;
    activePreview = { label, entry, unitRef, classId };
    if (previewTitleEl) {
      previewTitleEl.textContent = `${entry.name} (${entry.spellId})${pinnedPreview ? ' · 编辑中' : ''}`;
    }
    if (previewDescEl) {
      const eff = resolveSkillEffectiveAnchorProfile(entry, catalog);
      const anchorLine = eff
        ? `<div style="margin-top:4px;font-size:11px;color:${entry.anchorOverride ? '#fde047' : '#38bdf8'};">${entry.anchorOverride ? '★ 技能覆盖锚点：' : '跟随特效默认：'}${formatVfxAnchorSummary(eff)}</div>`
        : '';
      previewDescEl.innerHTML = `<div style="color:#94a3b8;font-size:11px;margin-bottom:4px;">${label} · 流派: ${entry.school}</div><div>${entry.description || '暂无技能描述'}</div>${anchorLine}`;
    }
    syncSkillAnchorPanel();
  };

  window.addEventListener('vfx_catalog_updated', () => {
    catalog = getActiveSkillVfxCatalog();
    syncSkillAnchorPanel();
    renderTable(true);
  });

  interface FlatRow {
    sourceLabel: string;
    entry: SkillVfxBindingEntry;
    /** For class rows deduplicated by name: classId + shared spellIds */
    classId?: string;
    sharedSpellIds?: string[];
    unitRef: UnitVfxLookupRef;
  }

  const collectRows = (): FlatRow[] => {
    const group = groupSel.value;
    const unitFilter = unitSel?.value || '__ALL__';
    const q = (searchInput?.value || '').trim().toLowerCase();
    const rows: FlatRow[] = [];

    if (currentScope === 'classes') {
      for (const c of catalog.classes) {
        if (group !== '__ALL__' && c.classId !== group) continue;
        if (group === '__ALL__' && unitFilter.startsWith('class:') && c.classId !== unitFilter.slice('class:'.length)) {
          continue;
        }
        // Deduplicate same-class same-name skills across specs so user only sets them once
        const byName = new Map<
          string,
          {
            entry: SkillVfxBindingEntry;
            specNames: string[];
            spellIds: string[];
          }
        >();
        for (const sp of c.specs) {
          if (group !== '__ALL__' && unitFilter.startsWith('spec:') && sp.specId !== unitFilter.slice('spec:'.length)) {
            continue;
          }
          for (const sk of sp.skills) {
            const existing = byName.get(sk.name);
            if (existing) {
              if (!existing.specNames.includes(sp.specName)) existing.specNames.push(sp.specName);
              if (!existing.spellIds.includes(sk.spellId)) existing.spellIds.push(sk.spellId);
            } else {
              byName.set(sk.name, {
                entry: sk,
                specNames: [sp.specName],
                spellIds: [sk.spellId],
              });
            }
          }
        }
        for (const info of byName.values()) {
          rows.push({
            sourceLabel: `${c.className} · ${info.specNames.join(' / ')}`,
            entry: info.entry,
            classId: c.classId,
            sharedSpellIds: info.spellIds,
            unitRef: { scope: 'classes', classId: c.classId },
          });
        }
      }
    } else if (currentScope === 'bosses') {
      for (const d of catalog.dungeons) {
        if (group !== '__ALL__' && d.dungeonId !== group) continue;
        for (const b of d.bosses) {
          if (unitFilter !== '__ALL__' && `${d.dungeonId}:${b.bossId}` !== unitFilter) continue;
          for (const sk of b.skills) {
            rows.push({
              sourceLabel: `${d.dungeonName} · ${b.bossName}`,
              entry: sk,
              unitRef: { scope: 'bosses', dungeonId: d.dungeonId, bossId: b.bossId },
            });
          }
        }
      }
    } else {
      for (const d of catalog.dungeons) {
        if (group !== '__ALL__' && d.dungeonId !== group) continue;
        for (const a of d.adds) {
          if (unitFilter !== '__ALL__' && `${d.dungeonId}:${a.addId}` !== unitFilter) continue;
          for (const sk of a.skills) {
            rows.push({
              sourceLabel: `${d.dungeonName} · ${a.addName}`,
              entry: sk,
              unitRef: { scope: 'adds', dungeonId: d.dungeonId, addId: a.addId },
            });
          }
        }
      }
    }

    const filtered = !q
      ? rows
      : rows.filter((r) => {
          const idsText = r.sharedSpellIds ? r.sharedSpellIds.join(' ') : r.entry.spellId;
          const hay = `${r.sourceLabel} ${r.entry.name} ${idsText} ${r.entry.description} ${r.entry.vfxKind} ${r.entry.theme}`.toLowerCase();
          return hay.includes(q);
        });

    const catOrder: Record<SkillAutoCategory, number> = {
      aoe: 0,
      single: 1,
      heal: 2,
      buff: 3,
      resurrect: 4,
    };
    return filtered.sort((a, b) => {
      const ca = catOrder[classifySkillAutoCategory(a.entry)];
      const cb = catOrder[classifySkillAutoCategory(b.entry)];
      return ca - cb;
    });
  };

  const renderTable = (preserveScroll = false) => {
    const prevScroll = preserveScroll ? tableWrap.scrollTop : 0;
    const rows = collectRows();
    tableWrap.innerHTML = '';

    // Cache used VFX kinds per unitRef key so we don't recompute per row
    const usedCache = new Map<string, Set<ResolvedCombatPixelVfxKind | 'none'>>();
    const getUsedForUnit = (ref: UnitVfxLookupRef) => {
      const key =
        ref.scope === 'classes'
          ? `c:${ref.classId}`
          : ref.scope === 'bosses'
            ? `b:${ref.dungeonId}:${ref.bossId}`
            : `a:${ref.dungeonId}:${ref.addId}`;
      let s = usedCache.get(key);
      if (!s) {
        s = collectUsedVfxKindsForUnit(catalog, ref);
        usedCache.set(key, s);
      }
      return s;
    };

    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
    table.style.fontSize = '12px';

    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr style="background:#111827;position:sticky;top:0;z-index:2;text-align:left;border-bottom:1px solid rgba(245,198,92,0.25);">
        <th style="padding:7px 8px;color:#f5c65c;min-width:155px;">技能名</th>
        <th style="padding:7px 8px;color:#f5c65c;">技能描述</th>
        <th style="padding:7px 8px;color:#f5c65c;white-space:nowrap;">流派</th>
        <th style="padding:7px 8px;color:#f5c65c;">绑定特效（已选置顶）</th>
        <th style="padding:7px 8px;color:#f5c65c;">颜色主题</th>
        <th style="padding:7px 8px;color:#f5c65c;">锚点配置</th>
        <th style="padding:7px 8px;color:#f5c65c;text-align:center;white-space:nowrap;">已改</th>
      </tr>
    `;
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    if (rows.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="7" style="padding:18px;text-align:center;color:#94a3b8;">无匹配技能条目</td>`;
      tbody.appendChild(tr);
    } else {
      for (const row of rows) {
        const { sourceLabel, entry, classId, sharedSpellIds, unitRef } = row;
        const autoCat = classifySkillAutoCategory(entry);
        const catMeta = AUTO_CAT_META[autoCat];
        const tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid rgba(148,163,184,0.12)';
        tr.style.cursor = 'pointer';
        const isRowActive = activePreview?.entry === entry;
        if (isRowActive) {
          tr.style.background = 'rgba(245,198,92,0.13)';
        }
        const idDisplay = sharedSpellIds && sharedSpellIds.length > 1 ? sharedSpellIds.join(', ') : entry.spellId;
        tr.title = `${sourceLabel} · ${entry.name} (${idDisplay})\n${entry.description || '暂无描述'}`;
        tr.addEventListener('mouseenter', () => {
          if (activePreview?.entry !== entry) {
            tr.style.background = 'rgba(245,198,92,0.08)';
          }
          if (!pinnedPreview) {
            setPreview(sourceLabel, entry, unitRef, classId, false);
          }
        });
        tr.addEventListener('mouseleave', () => {
          tr.style.background = activePreview?.entry === entry ? 'rgba(245,198,92,0.13)' : '';
        });
        // 单击整行任意位置即可选中并在右侧实时预览（点下拉框/按钮时不重建表格以免打断交互）
        tr.addEventListener('click', (ev) => {
          const targetEl = ev.target as HTMLElement | null;
          setPreview(sourceLabel, entry, unitRef, classId, true);
          Array.from(tbody.children).forEach((child) => {
            (child as HTMLElement).style.background = '';
          });
          tr.style.background = 'rgba(245,198,92,0.13)';
          if (targetEl?.closest('select, button, input')) {
            return;
          }
        });

        const tdSkill = document.createElement('td');
        tdSkill.style.padding = '6px 8px';
        tdSkill.innerHTML = `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="font-weight:700;color:${catMeta.color};">${entry.name}</span>
            <span style="font-size:10px;padding:1px 5px;border-radius:4px;border:1px solid ${catMeta.color}55;color:${catMeta.color};background:${catMeta.color}18;">${catMeta.label}</span>
          </div>
          <div style="font-size:10.5px;color:#64748b;font-family:monospace;">${idDisplay}</div>
        `;

        const tdDesc = document.createElement('td');
        tdDesc.style.padding = '6px 8px';
        tdDesc.style.color = '#cbd5e1';
        tdDesc.style.fontSize = '11.5px';
        tdDesc.style.lineHeight = '1.45';
        tdDesc.style.maxWidth = '300px';
        tdDesc.textContent = entry.description || '暂无技能描述';

        const tdSchool = document.createElement('td');
        tdSchool.style.padding = '6px 8px';
        tdSchool.style.color = '#cbd5e1';
        tdSchool.style.fontSize = '11px';
        tdSchool.textContent = entry.school;

        const tdVfx = document.createElement('td');
        tdVfx.style.padding = '6px 8px';
        const vfxSel = document.createElement('select');
        vfxSel.style.cssText =
          'background:#0a0e14;color:#f1f5f9;border:1px solid rgba(148,163,184,0.3);border-radius:5px;padding:3px 6px;font-size:11.5px;';
        const { pinned, rest } = orderVfxOptionsWithPinned(VFX_KIND_OPTIONS, getUsedForUnit(unitRef));
        if (pinned.length > 0) {
          const grpPinned = document.createElement('optgroup');
          grpPinned.label = '★ 本对象已选特效（原顺序置顶）';
          for (const opt of pinned) {
            const o = document.createElement('option');
            o.value = opt.value;
            o.textContent = opt.label;
            grpPinned.appendChild(o);
          }
          vfxSel.appendChild(grpPinned);
        }
        if (rest.length > 0) {
          const grpRest = document.createElement('optgroup');
          grpRest.label = '全部其他特效';
          for (const opt of rest) {
            const o = document.createElement('option');
            o.value = opt.value;
            o.textContent = opt.label;
            grpRest.appendChild(o);
          }
          vfxSel.appendChild(grpRest);
        }
        vfxSel.value = entry.vfxKind;
        vfxSel.addEventListener('change', () => {
          const nextKind = vfxSel.value as ResolvedCombatPixelVfxKind | 'none';
          lastEditedUnitRef = unitRef;
          if (classId) {
            const cnt = syncClassSkillByName(catalog, classId, entry.name, {
              vfxKind: nextKind,
              manuallyEdited: true,
            });
            persistCatalogChange(`已同步 ${entry.name}（同职业 ${cnt} 项）→ ${nextKind} / ${entry.theme}`);
          } else {
            entry.vfxKind = nextKind;
            entry.manuallyEdited = true;
            persistCatalogChange(`已修改：${entry.name} → ${entry.vfxKind} / ${entry.theme}`);
          }
          setPreview(sourceLabel, entry, unitRef, classId, true);
          // Re-render to refresh pinned VFX order for this class/boss/add without losing scroll
          renderTable(true);
        });
        tdVfx.appendChild(vfxSel);

        const tdTheme = document.createElement('td');
        tdTheme.style.padding = '6px 8px';
        tdTheme.style.whiteSpace = 'nowrap';
        const dot = document.createElement('span');
        dot.style.cssText = `display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:middle;background:${THEME_COLOR_MAP[entry.theme] ?? '#cbd5e1'};`;
        const themeSel = document.createElement('select');
        themeSel.style.cssText =
          'background:#0a0e14;color:#f1f5f9;border:1px solid rgba(148,163,184,0.3);border-radius:5px;padding:3px 6px;font-size:11.5px;';
        for (const opt of THEME_OPTIONS) {
          const o = document.createElement('option');
          o.value = opt.value;
          o.textContent = opt.label;
          themeSel.appendChild(o);
        }
        themeSel.value = entry.theme;
        themeSel.addEventListener('change', () => {
          const nextTheme = themeSel.value as PixelVfxTheme;
          lastEditedUnitRef = unitRef;
          if (classId) {
            const cnt = syncClassSkillByName(catalog, classId, entry.name, {
              theme: nextTheme,
              manuallyEdited: true,
            });
            persistCatalogChange(`已同步 ${entry.name}（同职业 ${cnt} 项）→ ${entry.vfxKind} / ${nextTheme}`);
          } else {
            entry.theme = nextTheme;
            entry.manuallyEdited = true;
            persistCatalogChange(`已修改：${entry.name} → ${entry.vfxKind} / ${entry.theme}`);
          }
          dot.style.background = THEME_COLOR_MAP[nextTheme] ?? '#cbd5e1';
          setPreview(sourceLabel, entry, unitRef, classId, true);
          renderTable(true);
        });
        tdTheme.appendChild(dot);
        tdTheme.appendChild(themeSel);

        const tdAnchor = document.createElement('td');
        tdAnchor.style.padding = '6px 8px';
        tdAnchor.style.whiteSpace = 'nowrap';
        const effAnchor = resolveSkillEffectiveAnchorProfile(entry, catalog);
        const anchorBtn = document.createElement('button');
        anchorBtn.type = 'button';
        anchorBtn.style.cssText = entry.anchorOverride
          ? 'font-size:11px;padding:3px 7px;border-color:#facc15;color:#fde047;background:rgba(250,204,21,0.12);'
          : 'font-size:11px;padding:3px 7px;border-color:rgba(56,189,248,0.35);color:#cbd5e1;';
        anchorBtn.textContent = effAnchor
          ? `${entry.anchorOverride ? '★覆盖' : '默认'} · ${formatVfxAnchorSummary(effAnchor)}`
          : '无特效';
        anchorBtn.title = '点击在右侧查看/单独覆盖该技能的锚点配置';
        anchorBtn.addEventListener('click', () => {
          setPreview(sourceLabel, entry, unitRef, classId, true);
          renderTable(true);
        });
        tdAnchor.appendChild(anchorBtn);

        const tdEdited = document.createElement('td');
        tdEdited.style.padding = '6px 8px';
        tdEdited.style.textAlign = 'center';
        tdEdited.style.whiteSpace = 'nowrap';
        const editedMark = document.createElement('span');
        editedMark.style.cssText = entry.manuallyEdited
          ? 'display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:999px;background:rgba(74,222,128,0.18);border:1px solid #4ade80;color:#4ade80;font-weight:700;font-size:12px;cursor:pointer;'
          : 'display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:999px;color:#475569;font-size:12px;cursor:pointer;';
        editedMark.textContent = entry.manuallyEdited ? '✓' : '—';
        editedMark.title = entry.manuallyEdited
          ? '人为已修改（点击可取消勾选）'
          : '尚未修改（修改后自动打勾，也可点击手动标记）';
        editedMark.addEventListener('click', () => {
          const nextFlag = !entry.manuallyEdited;
          if (classId) {
            syncClassSkillByName(catalog, classId, entry.name, { manuallyEdited: nextFlag });
          } else if (nextFlag) {
            entry.manuallyEdited = true;
          } else {
            delete entry.manuallyEdited;
          }
          persistCatalogChange(nextFlag ? `已标记「${entry.name}」为已修改` : `已取消「${entry.name}」修改标记`);
          renderTable(true);
        });
        tdEdited.appendChild(editedMark);

        tr.appendChild(tdSkill);
        tr.appendChild(tdDesc);
        tr.appendChild(tdSchool);
        tr.appendChild(tdVfx);
        tr.appendChild(tdTheme);
        tr.appendChild(tdAnchor);
        tr.appendChild(tdEdited);
        tbody.appendChild(tr);
      }
      if (!activePreview && rows.length > 0) {
        setPreview(rows[0].sourceLabel, rows[0].entry, rows[0].unitRef, rows[0].classId, false);
      }
    }

    table.appendChild(tbody);
    tableWrap.appendChild(table);
    if (preserveScroll) {
      tableWrap.scrollTop = prevScroll;
    }
  };

  scopeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.vfxJsonScope as Scope | undefined;
      if (!next) return;
      currentScope = next;
      scopeButtons.forEach((b) => b.classList.toggle('active', b === btn));
      populateGroupSelect();
      renderTable();
    });
  });

  groupSel.addEventListener('change', () => {
    populateUnitSelect();
    renderTable();
  });
  unitSel?.addEventListener('change', () => {
    populateBatchUnitSelect();
    renderTable();
  });
  searchInput?.addEventListener('input', () => renderTable());

  const resolveCurrentBatchTarget = (): BatchUnitTarget | null => {
    if (!batchUnitSel) return null;
    const rawTarget = batchUnitSel.value;
    if (currentScope === 'classes') {
      return rawTarget === '__ALL__'
        ? { scope: 'classes', classId: '__ALL__' }
        : { scope: 'classes', classId: rawTarget.replace(/^class:/, '') };
    }
    if (currentScope === 'bosses') {
      if (rawTarget === '__ALL__') return { scope: 'bosses', bossId: '__ALL__' };
      if (rawTarget.startsWith('dungeon:')) {
        return { scope: 'bosses', dungeonId: rawTarget.slice('dungeon:'.length), bossId: '__ALL__' };
      }
      const [, dungeonId, bossId] = rawTarget.split(':');
      return { scope: 'bosses', dungeonId, bossId };
    }
    if (rawTarget === '__ALL__') return { scope: 'adds', addId: '__ALL__' };
    if (rawTarget.startsWith('dungeon:')) {
      return { scope: 'adds', dungeonId: rawTarget.slice('dungeon:'.length), addId: '__ALL__' };
    }
    const [, dungeonId, addId] = rawTarget.split(':');
    return { scope: 'adds', dungeonId, addId };
  };

  batchApplyBtn?.addEventListener('click', () => {
    if (!batchUnitSel || !batchThemeSel) return;
    const target = resolveCurrentBatchTarget();
    if (!target) return;
    const theme = batchThemeSel.value as PixelVfxTheme;
    const count = applyBatchThemeToUnit(catalog, target, theme);
    const label = batchUnitSel.options[batchUnitSel.selectedIndex]?.textContent ?? batchUnitSel.value;
    persistCatalogChange(`🎨 已批量覆盖「${label}」共 ${count} 项技能颜色为 ${theme}`);
    renderTable(true);
  });

  batchSingleBtn?.addEventListener('click', () => {
    if (!batchUnitSel || !batchSingleSel) return;
    const target = resolveCurrentBatchTarget();
    if (!target) return;
    const nextKind = batchSingleSel.value as ResolvedCombatPixelVfxKind;
    const count = applyBatchVfxKindOverride(catalog, target, 'single', nextKind);
    const label = batchUnitSel.options[batchUnitSel.selectedIndex]?.textContent ?? batchUnitSel.value;
    persistCatalogChange(`⚔️ 已覆盖「${label}」中 ${count} 项单体攻击特效 → ${nextKind}`);
    renderTable(true);
  });

  batchAoeBtn?.addEventListener('click', () => {
    if (!batchUnitSel || !batchAoeSel) return;
    const target = resolveCurrentBatchTarget();
    if (!target) return;
    const nextKind = batchAoeSel.value as ResolvedCombatPixelVfxKind;
    const count = applyBatchVfxKindOverride(catalog, target, 'aoe', nextKind);
    const label = batchUnitSel.options[batchUnitSel.selectedIndex]?.textContent ?? batchUnitSel.value;
    persistCatalogChange(`💥 已覆盖「${label}」中 ${count} 项 AOE 特效 → ${nextKind}`);
    renderTable(true);
  });

  autoApplyBtn?.addEventListener('click', () => {
    if (!autoCatSel || !autoVfxSel || !autoThemeSel) return;
    const catFilter = autoCatSel.value as SkillAutoCategory | '__ALL__';
    const nextVfx = autoVfxSel.value as ResolvedCombatPixelVfxKind | 'none' | '__KEEP__';
    const nextTheme = autoThemeSel.value as PixelVfxTheme | '__KEEP__';
    if (nextVfx === '__KEEP__' && nextTheme === '__KEEP__') {
      setStatus('请至少选择一个目标特效或目标颜色', true);
      return;
    }
    const visibleRows = collectRows();
    let updated = 0;
    for (const row of visibleRows) {
      if (catFilter !== '__ALL__' && classifySkillAutoCategory(row.entry) !== catFilter) {
        continue;
      }
      lastEditedUnitRef = row.unitRef;
      const patch: {
        vfxKind?: ResolvedCombatPixelVfxKind | 'none';
        theme?: PixelVfxTheme;
        manuallyEdited: boolean;
      } = { manuallyEdited: true };
      if (nextVfx !== '__KEEP__') patch.vfxKind = nextVfx;
      if (nextTheme !== '__KEEP__') patch.theme = nextTheme;
      if (row.classId) {
        syncClassSkillByName(catalog, row.classId, row.entry.name, patch);
      } else {
        if (patch.vfxKind !== undefined) row.entry.vfxKind = patch.vfxKind;
        if (patch.theme !== undefined) row.entry.theme = patch.theme;
        row.entry.manuallyEdited = true;
      }
      updated++;
    }
    const catLabel = autoCatSel.options[autoCatSel.selectedIndex]?.textContent ?? catFilter;
    persistCatalogChange(`✨ 已按「${catLabel}」修改当前筛选页 ${updated} 项技能`);
    renderTable(true);
  });

  document.getElementById('btn-vfx-json-copy')?.addEventListener('click', async () => {
    const json = JSON.stringify(catalog, null, 2) + '\n';
    try {
      await navigator.clipboard.writeText(json);
      setStatus('已复制最新 JSON 到剪贴板');
    } catch {
      setStatus('复制失败', true);
    }
  });

  document.getElementById('btn-vfx-json-clear-marks')?.addEventListener('click', () => {
    const cleared = resetAllManualEditMarks(catalog);
    persistCatalogChange(`已清空 ${cleared} 项已改标记，重新开始记录`);
    renderTable(true);
  });

  document.getElementById('btn-vfx-json-reload')?.addEventListener('click', async () => {
    try {
      const resp = await fetch('/api/skill-vfx-bindings/latest', { cache: 'no-store' });
      if (resp.ok) {
        const latest = (await resp.json()) as SkillVfxBindingsCatalog;
        if (latest && Array.isArray(latest.classes) && Array.isArray(latest.dungeons)) {
          saveActiveSkillVfxCatalog(latest);
          catalog = getActiveSkillVfxCatalog();
          updateSummary();
          populateGroupSelect();
          renderTable();
          window.dispatchEvent(new CustomEvent('vfx_catalog_updated'));
          setStatus('已从磁盘重新导入最新 skillVfxBindings.json');
          return;
        }
      }
    } catch {
      // fallback to bundled reset
    }
    catalog = resetActiveSkillVfxCatalog();
    updateSummary();
    populateGroupSelect();
    renderTable();
    setStatus('已重新导入项目内置最新 skillVfxBindings.json');
  });

  const importInput = document.getElementById('input-vfx-json-import') as HTMLInputElement | null;
  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SkillVfxBindingsCatalog;
      if (!parsed || !Array.isArray(parsed.classes) || !Array.isArray(parsed.dungeons)) {
        throw new Error('JSON 缺少 classes 或 dungeons 字段');
      }
      saveActiveSkillVfxCatalog(parsed);
      catalog = getActiveSkillVfxCatalog();
      updateSummary();
      populateGroupSelect();
      renderTable();
      setStatus(`已导入外部 JSON：${file.name}`);
    } catch (err) {
      setStatus(`导入失败：${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      importInput.value = '';
    }
  });

  const resolveFilteredUnitRef = (): UnitVfxLookupRef | null => {
    const group = groupSel.value;
    const uVal = unitSel?.value || '__ALL__';
    if (currentScope === 'classes') {
      if (group !== '__ALL__') return { scope: 'classes', classId: group };
      if (uVal.startsWith('class:')) return { scope: 'classes', classId: uVal.slice('class:'.length) };
      return null;
    }
    if (currentScope === 'bosses') {
      if (uVal !== '__ALL__' && uVal.includes(':')) {
        const [dungeonId, bossId] = uVal.split(':');
        return { scope: 'bosses', dungeonId: dungeonId!, bossId: bossId! };
      }
      return null;
    }
    if (uVal !== '__ALL__' && uVal.includes(':')) {
      const [dungeonId, addId] = uVal.split(':');
      return { scope: 'adds', dungeonId: dungeonId!, addId: addId! };
    }
    return null;
  };

  const drawUnitRefPaperDoll = (
    pctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    ref: UnitVfxLookupRef | null,
    now: number
  ) => {
    if (!ref) return;
    if (ref.scope === 'classes' && ref.classId) {
      renderWowClassPixel64(pctx, x, y, {
        classId: ref.classId as WowClassId,
        rad: 0,
        action: 'cast',
        timeMs: now,
        scale: 1.25,
      });
      return;
    }
    if (ref.scope === 'bosses' && ref.dungeonId && ref.bossId) {
      const bid = ref.bossId;
      const drawArgs = { rad: 0, action: 'cast' as PixelAction, timeMs: now, scale: 1.05 };
      if (ref.dungeonId === 'shadowfang_keep') renderSfkBossPixel(pctx, x, y, { bossId: bid as SfkBossId, ...drawArgs });
      else if (ref.dungeonId === 'deadmines') renderDmBossPixel(pctx, x, y, { bossId: bid as DmBossId, ...drawArgs });
      else if (ref.dungeonId === 'zulgurub') renderZgBossPixel(pctx, x, y, { bossId: bid as ZgBossId, ...drawArgs });
      else if (ref.dungeonId === 'scarlet_monastery') renderSmBossPixel(pctx, x, y, { bossId: bid as SmBossId, ...drawArgs });
      else if (ref.dungeonId === 'stratholme') renderShBossPixel(pctx, x, y, { bossId: bid as ShBossId, ...drawArgs });
      else if (ref.dungeonId === 'dragon_soul') renderDsBossPixel(pctx, x, y, { bossId: bid as DsBossId, ...drawArgs });
      return;
    }
    if (ref.scope === 'adds' && ref.dungeonId && ref.addId) {
      const aid = ref.addId;
      const drawArgs = { rad: 0, timeMs: now, scale: 1.15 };
      if (ref.dungeonId === 'shadowfang_keep') renderSfkAddPixel(pctx, x, y, { addId: aid as SfkAddId, ...drawArgs });
      else if (ref.dungeonId === 'deadmines') renderDmAddPixel(pctx, x, y, { addId: aid as DmAddId, ...drawArgs });
      else if (ref.dungeonId === 'zulgurub') renderZgAddPixel(pctx, x, y, { addId: aid as ZgAddId, ...drawArgs });
      else if (ref.dungeonId === 'scarlet_monastery') renderSmAddPixel(pctx, x, y, { addId: aid as SmAddId, ...drawArgs });
      else if (ref.dungeonId === 'stratholme') renderShAddPixel(pctx, x, y, { addId: aid as ShAddId, ...drawArgs });
      else if (ref.dungeonId === 'dragon_soul') renderDsAddPixel(pctx, x, y, { addId: aid as DsAddId, ...drawArgs });
    }
  };

  // Live preview loop for hovered/selected skill
  if (previewCanvas) {
    const pctx = previewCanvas.getContext('2d');
    const tickPreview = (now: number) => {
      if (pctx && isTabActive()) {
        const W = previewCanvas.width;
        const H = previewCanvas.height;
        pctx.clearRect(0, 0, W, H);
        pctx.fillStyle = '#070a10';
        pctx.fillRect(0, 0, W, H);

        // Caster & target reference markers
        const fromX = 56;
        const fromY = H * 0.52;
        const toX = W - 56;
        const toY = H * 0.52;
        const previewUnitRef = resolveFilteredUnitRef() ?? lastEditedUnitRef ?? activePreview?.unitRef ?? null;
        const casterFeetOffsetY =
          previewUnitRef?.scope === 'bosses'
            ? 42 * 1.05 - 4
            : previewUnitRef?.scope === 'adds'
              ? 29 * 1.15
              : WOW_CLASS_FEET_Y_OFFSET_PER_SCALE * 1.25;
        const targetFeetOffsetY = WOW_CLASS_FEET_Y_OFFSET_PER_SCALE * 1.15;
        const multiFeetOffsetY = WOW_CLASS_FEET_Y_OFFSET_PER_SCALE * 1.05;
        const activeEffProfile = activePreview
          ? resolveSkillEffectiveAnchorProfile(activePreview.entry, catalog)
          : null;
        const isMultiPreview = activeEffProfile?.topology === 'multi';
        const multiPts = [
          { x: W * 0.44, y: H * 0.36 },
          { x: W * 0.66, y: H * 0.62 },
          { x: W * 0.85, y: H * 0.40 },
        ];

        pctx.fillStyle = 'rgba(148,163,184,0.22)';
        pctx.beginPath();
        pctx.ellipse(fromX, fromY + casterFeetOffsetY, 14, 6, 0, 0, Math.PI * 2);
        if (isMultiPreview) {
          for (const mp of multiPts) {
            pctx.moveTo(mp.x + 12, mp.y + multiFeetOffsetY);
            pctx.ellipse(mp.x, mp.y + multiFeetOffsetY, 12, 5, 0, 0, Math.PI * 2);
          }
        } else {
          pctx.moveTo(toX + 14, toY + targetFeetOffsetY);
          pctx.ellipse(toX, toY + targetFeetOffsetY, 14, 6, 0, 0, Math.PI * 2);
        }
        pctx.fill();

        const pvProgress = (now % 1400) / 1400;
        const pvJx = Math.sin(Math.floor(now / 700) * 1.7) * 0.36;
        const pvJy = Math.cos(Math.floor(now / 700) * 2.3) * 0.36;
        const pvSelfGeom = buildUnitAnchorGeometry({
          unitId: 'pv_self',
          feetX: fromX,
          feetY: fromY + casterFeetOffsetY,
          bodyWidthPx: 34,
          bodyHeightPx: 48,
          viewFacingRad: 0,
        });
        const pvTargetGeom = buildUnitAnchorGeometry({
          unitId: 'pv_target',
          feetX: toX,
          feetY: toY + targetFeetOffsetY,
          bodyWidthPx: 34,
          bodyHeightPx: 48,
          viewFacingRad: Math.PI,
        });
        const pvMultiGeoms = multiPts.map((mp, idx) =>
          buildUnitAnchorGeometry({
            unitId: `pv_mt_${idx}`,
            feetX: mp.x,
            feetY: mp.y + multiFeetOffsetY,
            bodyWidthPx: 30,
            bodyHeightPx: 42,
            viewFacingRad: Math.PI,
          })
        );
        const pvAnchorCtx = {
          self: pvSelfGeom,
          target: pvTargetGeom,
          targets: pvMultiGeoms,
          fromCoord: { x: fromX, y: fromY + casterFeetOffsetY },
          toCoord: { x: toX, y: toY + targetFeetOffsetY },
          jitterX: pvJx,
          jitterY: pvJy,
        };
        const pvIsSplitWrap = Boolean(
          activePreview &&
            activePreview.entry.vfxKind !== 'none' &&
            isWrapAroundSplitVfxKind(activePreview.entry.vfxKind as PixelVfxKind)
        );
        if (pvIsSplitWrap && activePreview && activeEffProfile) {
          pctx.save();
          renderPixelVfxAnchored(pctx, {
            kind: activePreview.entry.vfxKind as PixelVfxKind,
            theme: activePreview.entry.theme,
            profile: activeEffProfile,
            anchorContext: pvAnchorCtx,
            progress: pvProgress,
            timeMs: now,
            scale: 1.15,
            renderPass: 'back',
          });
          pctx.restore();
        }

        drawUnitRefPaperDoll(pctx, fromX, fromY, previewUnitRef, now);
        drawApprovalAnchorDot(pctx, fromX, fromY + casterFeetOffsetY, '#22c55e', 3.0);

        if (isMultiPreview) {
          for (const mp of multiPts) {
            renderWowClassPixel64(pctx, mp.x, mp.y, {
              classId: 'WARRIOR',
              rad: Math.PI,
              action: 'idle',
              timeMs: now,
              scale: 1.05,
            });
            drawApprovalAnchorDot(pctx, mp.x, mp.y + multiFeetOffsetY, '#22c55e', 3.0);
          }
        } else {
          renderWowClassPixel64(pctx, toX, toY, {
            classId: 'WARRIOR',
            rad: Math.PI,
            action: 'idle',
            timeMs: now,
            scale: 1.15,
          });
          drawApprovalAnchorDot(pctx, toX, toY + targetFeetOffsetY, '#22c55e', 3.0);
        }

        if (activePreview && activePreview.entry.vfxKind !== 'none' && activeEffProfile) {
          const linkVariant =
            activePreview.entry.vfxKind === 'chain_bounce'
              ? activePreview.entry.theme === 'nature'
                ? 'chain_heal'
                : 'chain_lightning'
              : activePreview.entry.vfxKind === 'link_tether'
                ? 'resonating_crystal'
                : undefined;

          pctx.save();
          const plan = renderPixelVfxAnchored(pctx, {
            kind: activePreview.entry.vfxKind as PixelVfxKind,
            theme: activePreview.entry.theme,
            profile: activeEffProfile,
            anchorContext: pvAnchorCtx,
            progress: pvProgress,
            timeMs: now,
            scale: 1.15,
            linkVariant,
            renderPass: pvIsSplitWrap ? 'front' : 'full',
          });
          drawVfxAnchorPlanOverlay(pctx, plan);
          pctx.restore();
        } else if (activePreview) {
          pctx.fillStyle = '#94a3b8';
          pctx.font = '12px sans-serif';
          pctx.textAlign = 'center';
          pctx.fillText('无特效 (none)', W / 2, H / 2);
        }
      }
      requestAnimationFrame(tickPreview);
    };
    requestAnimationFrame(tickPreview);
  }

  updateSummary();
  populateGroupSelect();
  renderTable();
  setStatus('已自动加载最新 skillVfxBindings.json');
}

bootApprovalCenter();
