import type { ClassId, NormalizedSpell } from '@cata-raid-sim/engine';
import { applyPixelOutline, makePixBuf, type PixelBuffer } from './pixelCore.js';

const classAvatarCache = new Map<string, string>();
const spellPixelCache = new Map<string, string>();

const CLASS_ICON_PALETTES: Record<string, { bg: string; border: string; primary: string; accent: string; eye: string }> = {
  DK: { bg: '#16060b', border: '#881337', primary: '#c41f3b', accent: '#fda4af', eye: '#38bdf8' },
  DRUID: { bg: '#0c1a0e', border: '#166534', primary: '#ff7d0a', accent: '#4ade80', eye: '#fef08a' },
  SHAMAN: { bg: '#05152c', border: '#0284c7', primary: '#0070de', accent: '#38bdf8', eye: '#facc15' },
  MAGE: { bg: '#0d112b', border: '#7e22ce', primary: '#69ccf0', accent: '#e0a3ff', eye: '#ffffff' },
  ROGUE: { bg: '#181706', border: '#a16207', primary: '#d4c34a', accent: '#4ade80', eye: '#fde047' },
  WARRIOR: { bg: '#21140d', border: '#78350f', primary: '#c79c6e', accent: '#f59e0b', eye: '#ef4444' },
  PALADIN: { bg: '#260f1c', border: '#be185d', primary: '#f58cba', accent: '#fde047', eye: '#67e8f9' },
  HUNTER: { bg: '#131e0b', border: '#3f6212', primary: '#abd473', accent: '#bef264', eye: '#facc15' },
  PRIEST: { bg: '#181824', border: '#94a3b8', primary: '#f8fafc', accent: '#facc15', eye: '#fef08a' },
  WARLOCK: { bg: '#170d26', border: '#6b21a8', primary: '#9482c9', accent: '#84cc16', eye: '#facc15' },
};

const SCHOOL_ICON_PALETTES: Record<string, { bg: string; border: string; primary: string; accent: string }> = {
  PHYSICAL: { bg: '#1c1512', border: '#a16207', primary: '#cbd5e1', accent: '#f59e0b' },
  FIRE: { bg: '#260b07', border: '#dc2626', primary: '#f97316', accent: '#fde047' },
  FROST: { bg: '#081b2e', border: '#0284c7', primary: '#38bdf8', accent: '#e0f2fe' },
  SHADOW: { bg: '#160924', border: '#7e22ce', primary: '#a855f7', accent: '#e9d5ff' },
  NATURE: { bg: '#081f12', border: '#16a34a', primary: '#4ade80', accent: '#bef264' },
  ARCANE: { bg: '#0e1330', border: '#6366f1', primary: '#818cf8', accent: '#f0abfc' },
  HOLY: { bg: '#241c09', border: '#ca8a04', primary: '#facc15', accent: '#fef9c3' },
};

function drawPixelFrame(buf: PixelBuffer, size: number, bg: string, border: string) {
  buf.rect(0, 0, size, size, '#090b12');
  buf.rect(1, 1, size - 2, size - 2, border);
  buf.rect(2, 2, size - 4, size - 4, bg);
  buf.px(1, 1, '#090b12');
  buf.px(size - 2, 1, '#090b12');
  buf.px(1, size - 2, '#090b12');
  buf.px(size - 2, size - 2, '#090b12');
}

function drawClassEmblemPixels(buf: PixelBuffer, classId: string) {
  const pal = CLASS_ICON_PALETTES[classId] || CLASS_ICON_PALETTES.WARRIOR;
  // 24x24 paper-doll bust & class crest
  // Shoulders
  buf.rect(5, 16, 14, 5, pal.border);
  buf.rect(6, 15, 12, 5, pal.primary);
  buf.hline(8, 15, 15, pal.accent);
  // Head / helm
  buf.rect(8, 7, 8, 8, pal.border);
  buf.rect(9, 8, 6, 6, pal.primary);
  // Class-specific horns / hood / halo
  if (classId === 'DK' || classId === 'WARLOCK' || classId === 'DRUID') {
    buf.rect(5, 5, 2, 4, pal.accent);
    buf.rect(17, 5, 2, 4, pal.accent);
    buf.px(7, 7, pal.accent);
    buf.px(16, 7, pal.accent);
  } else if (classId === 'PRIEST' || classId === 'PALADIN') {
    buf.hline(8, 15, 5, pal.accent);
    buf.px(7, 6, pal.accent);
    buf.px(16, 6, pal.accent);
  } else if (classId === 'MAGE' || classId === 'ROGUE') {
    buf.hline(9, 14, 6, pal.accent);
    buf.px(11, 5, pal.accent);
    buf.px(12, 5, pal.accent);
  } else {
    buf.rect(11, 5, 2, 3, pal.accent);
  }
  // Glowing pixel eyes
  buf.rect(10, 10, 2, 2, pal.eye);
  buf.rect(13, 10, 2, 2, pal.eye);
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function inferBossSpellStyle(
  spellId: string,
  fallbackSchool: string,
  fallbackKind: string
): { school: string; motif: string } {
  const s = spellId.toLowerCase();
  if (s.includes('toxic') || s.includes('venom') || s.includes('poison') || s.includes('acid') || s.includes('cauldron_toxic')) {
    return { school: 'NATURE', motif: 'flask' };
  }
  if (s.includes('necrotic') || s.includes('rune')) {
    return { school: 'SHADOW', motif: 'rune' };
  }
  if (s.includes('crystal')) {
    return { school: 'ARCANE', motif: 'crystal' };
  }
  if (s.includes('pillar') || s.includes('gate') || s.includes('spine_plate')) {
    return { school: 'PHYSICAL', motif: 'pillar' };
  }
  if (s.includes('scorched') || s.includes('spine_roll') || s.includes('fire') || s.includes('flame')) {
    return { school: 'FIRE', motif: 'flame' };
  }
  if (s.includes('ice_chains') || s.includes('frost') || s.includes('ice')) {
    return { school: 'FROST', motif: 'chains' };
  }
  if (s.includes('shadow_prison') || s.includes('black_blood') || s.includes('veil') || s.includes('word_of_shame') || s.includes('shadow')) {
    return { school: 'SHADOW', motif: 'prison' };
  }
  if (s.includes('resurrection') || s.includes('heroic_will')) {
    return { school: 'HOLY', motif: 'cross' };
  }
  if (s.includes('temporal') || s.includes('exhaustion')) {
    return { school: s.includes('exhaustion') ? 'FIRE' : 'ARCANE', motif: 'hourglass' };
  }
  if (s.includes('shield') || s.includes('limbs_shield')) {
    return { school: 'HOLY', motif: 'shield' };
  }
  if (s.includes('strike') || s.includes('smash') || s.includes('cleave')) {
    return { school: 'PHYSICAL', motif: 'blade' };
  }
  return { school: fallbackSchool, motif: fallbackKind };
}

function drawSpellGlyphPixels(
  buf: PixelBuffer,
  spellId: string,
  school: string,
  kind: string
) {
  const inferred = inferBossSpellStyle(spellId, school, kind);
  const pal = SCHOOL_ICON_PALETTES[inferred.school] || SCHOOL_ICON_PALETTES.ARCANE;
  const h = hashStr(spellId);

  if (inferred.motif === 'flask') {
    // Pixel alchemist flask / toxin vial
    buf.rect(10, 5, 4, 3, '#cbd5e1');
    buf.rect(9, 8, 6, 2, pal.accent);
    buf.rect(7, 10, 10, 8, pal.primary);
    buf.rect(9, 12, 6, 5, pal.accent);
    buf.px(10, 11, '#ffffff');
  } else if (inferred.motif === 'rune') {
    // Glowing necrotic / runic diamond
    buf.rect(11, 5, 2, 14, pal.primary);
    buf.rect(6, 11, 12, 2, pal.primary);
    buf.rect(9, 8, 6, 8, pal.border);
    buf.rect(10, 9, 4, 6, pal.accent);
  } else if (inferred.motif === 'crystal') {
    // Faceted resonance crystal
    buf.rect(10, 5, 4, 14, pal.primary);
    buf.rect(8, 8, 8, 8, pal.primary);
    buf.rect(10, 7, 3, 9, pal.accent);
    buf.px(11, 8, '#ffffff');
  } else if (inferred.motif === 'pillar') {
    // Stone / plate pillar or slaughter gate
    buf.rect(7, 5, 10, 3, pal.accent);
    buf.rect(8, 8, 8, 9, pal.primary);
    buf.rect(10, 9, 2, 7, pal.accent);
    buf.rect(6, 17, 12, 2, pal.border);
  } else if (inferred.motif === 'flame') {
    // Pixel flame / molten pit
    buf.rect(8, 12, 8, 7, pal.primary);
    buf.rect(9, 8, 6, 6, pal.primary);
    buf.rect(11, 5, 3, 4, pal.accent);
    buf.rect(10, 12, 4, 5, pal.accent);
  } else if (inferred.motif === 'chains') {
    // Frost / shadow chains
    buf.rect(6, 7, 6, 5, pal.primary);
    buf.rect(12, 12, 6, 5, pal.primary);
    buf.rect(8, 9, 2, 2, pal.bg);
    buf.rect(14, 14, 2, 2, pal.bg);
    buf.rect(10, 10, 4, 4, pal.accent);
  } else if (inferred.motif === 'prison') {
    // Shadow prison / void orb
    buf.ellipse(12, 12, 6, 6, pal.primary);
    buf.ellipse(12, 12, 3, 3, pal.accent);
    buf.rect(8, 6, 1, 12, pal.border);
    buf.rect(15, 6, 1, 12, pal.border);
  } else if (inferred.motif === 'hourglass') {
    // Temporal hourglass / exhaustion
    buf.hline(7, 16, 6, pal.accent);
    buf.hline(7, 16, 17, pal.accent);
    buf.rect(8, 7, 8, 3, pal.primary);
    buf.rect(10, 10, 4, 4, pal.accent);
    buf.rect(8, 14, 8, 3, pal.primary);
  } else if (inferred.motif === 'blade' || (kind === 'DAMAGE' && inferred.school === 'PHYSICAL')) {
    // Diagonal pixel blade
    for (let i = 0; i < 11; i++) {
      buf.rect(6 + i, 16 - i, 2, 2, i > 7 ? pal.accent : pal.primary);
    }
    buf.rect(5, 15, 4, 2, pal.accent);
  } else if (inferred.motif === 'cross' || kind === 'HEAL' || inferred.school === 'HOLY') {
    // Pixel cross / radiance
    buf.rect(10, 5, 4, 14, pal.primary);
    buf.rect(5, 10, 14, 4, pal.primary);
    buf.rect(11, 6, 2, 12, pal.accent);
    buf.rect(6, 11, 12, 2, pal.accent);
  } else if (inferred.motif === 'shield' || kind === 'MITIGATION' || kind === 'DEFENSIVE' || spellId.includes('shield')) {
    // Pixel shield
    buf.rect(7, 6, 10, 8, pal.primary);
    buf.rect(8, 14, 8, 3, pal.primary);
    buf.rect(10, 17, 4, 2, pal.primary);
    buf.rect(9, 8, 6, 6, pal.accent);
  } else {
    // Elemental / arcane orb + pixel sparks
    buf.ellipse(12, 12, 5, 5, pal.primary);
    buf.ellipse(11, 11, 2, 2, pal.accent);
    if (h % 2 === 0) {
      buf.px(6, 7, pal.accent);
      buf.px(17, 16, pal.accent);
    } else {
      buf.px(17, 7, pal.accent);
      buf.px(6, 16, pal.accent);
    }
  }
}

function toPixelImgHtml(dataUrl: string, alt: string): string {
  return `<img src="${dataUrl}" alt="${alt}" class="w-full h-full object-cover rounded pointer-events-none" style="image-rendering:pixelated;" />`;
}

/**
 * 使用纸娃娃像素引擎渲染职业像素头像（无矢量 SVG 兜底）。
 */
export function getClassPaperDollAvatarHtml(classId: ClassId | string): string {
  const key = String(classId || 'WARRIOR').toUpperCase();
  if (typeof document === 'undefined') {
    return '';
  }
  let dataUrl = classAvatarCache.get(key);
  if (!dataUrl) {
    const pal = CLASS_ICON_PALETTES[key] || CLASS_ICON_PALETTES.WARRIOR;
    const base = makePixBuf(24, 24);
    drawPixelFrame(base, 24, pal.bg, pal.border);
    const fg = makePixBuf(24, 24);
    drawClassEmblemPixels(fg, key);
    const outlined = applyPixelOutline(fg.canvas, '#080a10');
    base.ctx.imageSmoothingEnabled = false;
    base.ctx.drawImage(outlined, 0, 0);
    dataUrl = base.canvas.toDataURL('image/png');
    classAvatarCache.set(key, dataUrl);
  }
  return toPixelImgHtml(dataUrl, key);
}

/**
 * 使用纸娃娃像素引擎渲染技能像素图标（无矢量 SVG 兜底）。
 */
export function getSpellPaperDollIconHtml(
  spellId: string,
  spell?: Partial<Pick<NormalizedSpell, 'school' | 'name' | 'isDefensive' | 'isShield' | 'isTaunt' | 'isInterrupt'>> & {
    kind?: string;
  }
): string {
  const school = String(spell?.school || 'ARCANE');
  const kind =
    spell?.kind ||
    (spell?.isDefensive || spell?.isShield
      ? 'DEFENSIVE'
      : spell?.isTaunt || spell?.isInterrupt
        ? 'DAMAGE'
        : 'DAMAGE');
  const cacheKey = `${spellId}|${school}|${kind}`;
  if (typeof document === 'undefined') {
    return '';
  }
  let dataUrl = spellPixelCache.get(cacheKey);
  if (!dataUrl) {
    const pal = SCHOOL_ICON_PALETTES[school] || SCHOOL_ICON_PALETTES.ARCANE;
    const base = makePixBuf(24, 24);
    drawPixelFrame(base, 24, pal.bg, pal.border);
    const fg = makePixBuf(24, 24);
    drawSpellGlyphPixels(fg, spellId, school, kind);
    const outlined = applyPixelOutline(fg.canvas, '#080a10');
    base.ctx.imageSmoothingEnabled = false;
    base.ctx.drawImage(outlined, 0, 0);
    dataUrl = base.canvas.toDataURL('image/png');
    spellPixelCache.set(cacheKey, dataUrl);
  }
  return toPixelImgHtml(dataUrl, spell?.name || spellId);
}
