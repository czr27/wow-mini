/**
 * 五人本 Boss 未知回落剪影（当某 Boss 未匹配 pixelPaperDoll 时使用，避免误用死亡之翼）。
 */
import {
  NEON_INK,
  drawCyberBox,
  drawFacingEyePair,
} from './eightDirModels.js';

export function drawFiveManBossFallback(ctx: CanvasRenderingContext2D, tickCount: number) {
  drawCyberBox(ctx, -21, -30, 42, 52, '#292524', NEON_INK, '#F59E0B', 1.6);
  drawCyberBox(ctx, -14, -24, 28, 10, '#57534e', NEON_INK, '#F59E0B', 1.2);
  ctx.fillStyle = NEON_INK;
  ctx.beginPath();
  ctx.arc(0, -40, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -40, 12, 0, Math.PI * 2);
  ctx.fill();
  drawFacingEyePair(ctx, '#FF2A55', { y: -44, size: 3.4, halfGap: 5, look: 'hollow' });
  const bob = Math.sin(tickCount * 0.1) * 2;
  drawCyberBox(ctx, 14, -16 + bob, 4, 22, '#78716c', NEON_INK);
}
