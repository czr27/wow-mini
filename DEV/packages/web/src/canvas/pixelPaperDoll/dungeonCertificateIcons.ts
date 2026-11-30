import { applyPixelOutline, makePixBuf, type PixelBuffer } from './pixelCore.js';

export type DungeonCertificateId =
  | 'shadowfang_keep'
  | 'deadmines'
  | 'scarlet_monastery'
  | 'stratholme'
  | 'zulgurub'
  | 'dragon_soul'
  | 'custom';

const DUNGEON_NAME_TO_ID: Record<string, DungeonCertificateId> = {
  影牙城堡: 'shadowfang_keep',
  shadowfang_keep: 'shadowfang_keep',
  死亡矿井: 'deadmines',
  deadmines: 'deadmines',
  血色修道院: 'scarlet_monastery',
  scarlet_monastery: 'scarlet_monastery',
  斯坦索姆: 'stratholme',
  stratholme: 'stratholme',
  祖尔格拉布: 'zulgurub',
  zulgurub: 'zulgurub',
  巨龙之魂: 'dragon_soul',
  dragon_soul: 'dragon_soul',
};

const KNOWN_IDS = new Set<DungeonCertificateId>([
  'shadowfang_keep',
  'deadmines',
  'scarlet_monastery',
  'stratholme',
  'zulgurub',
  'dragon_soul',
  'custom',
]);

export function resolveDungeonCertificateId(dungeonIdOrName: string): DungeonCertificateId {
  const raw = (dungeonIdOrName || '').trim();
  if (!raw) return 'custom';
  const exact = DUNGEON_NAME_TO_ID[raw] || DUNGEON_NAME_TO_ID[raw.toLowerCase()];
  if (exact) return exact;

  const lower = raw.toLowerCase();
  if (lower.includes('shadowfang') || raw.includes('影牙')) return 'shadowfang_keep';
  if (lower.includes('deadmines') || raw.includes('死亡矿井')) return 'deadmines';
  if (lower.includes('scarlet') || raw.includes('血色')) return 'scarlet_monastery';
  if (lower.includes('stratholme') || raw.includes('斯坦索姆')) return 'stratholme';
  if (lower.includes('zulgurub') || raw.includes('祖尔格拉布')) return 'zulgurub';
  if (lower.includes('dragon') || raw.includes('巨龙之魂')) return 'dragon_soul';

  return KNOWN_IDS.has(lower as DungeonCertificateId)
    ? (lower as DungeonCertificateId)
    : 'custom';
}

function drawPlaqueBase(
  buf: PixelBuffer,
  bgDark: string,
  bgMid: string,
  trimDark: string,
  trimLight: string,
  rivetColor: string
) {
  // 32x32 beveled pixel plaque with notched corners
  buf.rect(2, 1, 28, 30, '#0b0e14');
  buf.rect(1, 2, 30, 28, '#0b0e14');

  // Outer trim
  buf.rect(2, 2, 28, 28, trimDark);
  buf.hline(3, 28, 2, trimLight);
  buf.rect(2, 3, 1, 25, trimLight);

  // Inner dark velvet/stone field
  buf.rect(4, 4, 24, 24, bgDark);
  buf.rect(5, 5, 22, 22, bgMid);
  // Subtle inner pixel vignette
  buf.hline(5, 26, 26, bgDark);
  buf.rect(26, 5, 1, 22, bgDark);

  // 4 corner pixel rivets
  const rivets: Array<[number, number]> = [
    [3, 3],
    [28, 3],
    [3, 28],
    [28, 28],
  ];
  for (const [rx, ry] of rivets) {
    buf.px(rx, ry, rivetColor);
  }
}

function drawShadowfangEmblem(e: PixelBuffer) {
  // Purple/slate kite shield with glowing cyan wolf crest & crimson eyes
  e.hline(10, 21, 5, '#7c3aed');
  e.hline(8, 23, 6, '#9333ea');
  for (let y = 7; y <= 18; y++) {
    e.hline(7, 24, y, y < 10 ? '#5b21b6' : '#3b1d70');
  }
  e.hline(8, 23, 19, '#31155e');
  e.hline(9, 22, 20, '#27104d');
  e.hline(10, 21, 21, '#27104d');
  e.hline(12, 19, 22, '#1e0b3b');
  e.hline(14, 17, 23, '#1e0b3b');
  e.hline(15, 16, 24, '#1e0b3b');

  // Silver-violet shield bevel
  e.hline(10, 21, 6, '#c084fc');
  e.rect(7, 7, 1, 11, '#a855f7');
  e.rect(24, 7, 1, 11, '#581c87');

  // Wolf ears
  e.px(11, 9, '#00f5d4');
  e.rect(10, 10, 2, 2, '#2dd4bf');
  e.px(20, 9, '#00f5d4');
  e.rect(20, 10, 2, 2, '#2dd4bf');

  // Wolf head & snout
  e.rect(11, 12, 10, 5, '#0d9488');
  e.rect(12, 12, 8, 4, '#2dd4bf');
  e.hline(13, 18, 12, '#99f6e4');
  e.rect(13, 17, 6, 3, '#14b8a6');
  e.hline(14, 17, 20, '#0f766e');

  // Glowing crimson eyes & fangs
  e.rect(12, 14, 2, 1, '#ff2a55');
  e.rect(18, 14, 2, 1, '#ff2a55');
  e.px(13, 14, '#fda4af');
  e.px(19, 14, '#fda4af');
  e.px(14, 18, '#f8fafc');
  e.px(17, 18, '#f8fafc');
}

function drawDeadminesEmblem(e: PixelBuffer) {
  // Defias ship's wheel (copper/gold) + crossed cutlass hilts + ruby core
  // 8 wheel spokes
  e.rect(15, 5, 2, 22, '#9a3412');
  e.rect(5, 15, 22, 2, '#9a3412');
  e.line(8, 8, 23, 23, '#b45309', 1);
  e.line(23, 8, 8, 23, '#b45309', 1);

  // Wheel handles (golden pegs)
  const pegs: Array<[number, number]> = [
    [15, 4], [16, 4],
    [15, 27], [16, 27],
    [4, 15], [4, 16],
    [27, 15], [27, 16],
    [7, 7], [24, 7], [7, 24], [24, 24],
  ];
  for (const [px, py] of pegs) {
    e.px(px, py, '#facc15');
  }

  // Outer wooden/copper ring
  e.ellipse(15.5, 15.5, 8.5, 8.5, '#c2410c');
  e.ellipse(15.5, 15.5, 7.2, 7.2, '#f97316');
  e.ellipse(15.5, 15.5, 5.2, 5.2, '#29120a');

  // Re-draw inner spokes cleanly
  e.rect(15, 10, 2, 12, '#ea580c');
  e.rect(10, 15, 12, 2, '#ea580c');

  // Center gold hub + ruby gem
  e.ellipse(15.5, 15.5, 3.2, 3.2, '#eab308');
  e.rect(14, 14, 4, 4, '#facc15');
  e.rect(15, 15, 2, 2, '#ff2a55');
  e.px(15, 15, '#fecdd3');
}

function drawScarletEmblem(e: PixelBuffer) {
  // Scarlet Crusade crimson & gold shield with radiant crusade cross/flame
  e.hline(9, 22, 5, '#fde047');
  e.hline(7, 24, 6, '#eab308');
  for (let y = 7; y <= 17; y++) {
    e.hline(7, 24, y, '#991b1b');
  }
  e.hline(8, 23, 18, '#7f1d1d');
  e.hline(9, 22, 19, '#7f1d1d');
  e.hline(10, 21, 20, '#7f1d1d');
  e.hline(12, 19, 21, '#7f1d1d');
  e.hline(14, 17, 22, '#7f1d1d');
  e.hline(15, 16, 23, '#7f1d1d');

  // Gold shield border
  e.rect(7, 7, 1, 10, '#facc15');
  e.rect(24, 7, 1, 10, '#ca8a04');
  e.hline(8, 23, 7, '#dc2626');

  // Scarlet Crusade cross / flame emblem
  e.rect(14, 9, 4, 12, '#facc15');
  e.rect(10, 12, 12, 3, '#facc15');
  e.rect(15, 9, 2, 11, '#fef08a');
  e.rect(11, 13, 10, 1, '#fef08a');

  // White-hot jewel center
  e.rect(15, 13, 2, 2, '#ffffff');
  e.px(15, 8, '#fde047');
  e.px(16, 8, '#fde047');
}

function drawStratholmeEmblem(e: PixelBuffer) {
  // Scourge / Frost Runeblade over icy slate crest
  // Diamond icy backing
  for (let i = 0; i <= 8; i++) {
    e.hline(15 - i, 16 + i, 6 + i, i < 4 ? '#0c4a6e' : '#082f49');
    e.hline(15 - i, 16 + i, 23 - i, '#082f49');
  }

  // Sword blade (vertical, icy steel)
  e.rect(15, 5, 2, 2, '#e0f2fe');
  e.rect(14, 7, 4, 12, '#bae6fd');
  e.rect(15, 6, 2, 13, '#f0f9ff');
  e.rect(17, 7, 1, 12, '#38bdf8');

  // Glowing cyan rune core along blade
  e.px(15, 9, '#00f0ff');
  e.px(16, 11, '#00f0ff');
  e.px(15, 13, '#00f0ff');
  e.px(16, 15, '#00f0ff');

  // Crossguard (horned scourge steel)
  e.rect(10, 19, 12, 2, '#0284c7');
  e.hline(11, 20, 19, '#38bdf8');
  e.px(9, 18, '#7dd3fc');
  e.px(22, 18, '#7dd3fc');

  // Hilt & pommel
  e.rect(15, 21, 2, 4, '#334155');
  e.rect(14, 25, 4, 2, '#00f0ff');
  e.px(15, 25, '#ffffff');
}

function drawZulgurubEmblem(e: PixelBuffer) {
  // Zandalari / Hakkari emerald tiki mask with golden eyes & tusks
  // Feather crest
  e.rect(12, 5, 2, 3, '#22c55e');
  e.rect(15, 4, 2, 4, '#fde047');
  e.rect(18, 5, 2, 3, '#22c55e');

  // Stone jade mask body
  e.hline(10, 21, 8, '#166534');
  for (let y = 9; y <= 21; y++) {
    e.hline(8, 23, y, y < 13 ? '#15803d' : '#14532d');
  }
  e.hline(9, 22, 22, '#14532d');
  e.hline(10, 21, 23, '#052e16');

  // Neon green tribal outline accents
  e.hline(10, 21, 8, '#4ade80');
  e.rect(8, 10, 1, 10, '#22c55e');
  e.rect(23, 10, 1, 10, '#166534');

  // Glowing golden eyes
  e.rect(10, 13, 4, 2, '#facc15');
  e.px(11, 13, '#fef9c3');
  e.rect(18, 13, 4, 2, '#facc15');
  e.px(19, 13, '#fef9c3');

  // Nose bridge & scowling mouth with ivory tusks
  e.rect(15, 14, 2, 3, '#39ff14');
  e.rect(11, 19, 10, 2, '#052e16');
  e.rect(11, 18, 2, 3, '#fef3c7');
  e.rect(19, 18, 2, 3, '#fef3c7');
  e.px(14, 19, '#e2e8f0');
  e.px(17, 19, '#e2e8f0');
}

function drawDragonSoulEmblem(e: PixelBuffer) {
  // Legendary Dragon Soul golden disc with blazing magma core
  e.ellipse(15.5, 15.5, 10.5, 10.5, '#b45309');
  e.ellipse(15.5, 15.5, 9.2, 9.2, '#f59e0b');
  e.ellipse(15.5, 15.5, 7.4, 7.4, '#451a03');

  // Aspect ring notches (4 cardinal golden claws)
  e.rect(14, 5, 4, 2, '#fef08a');
  e.rect(14, 25, 4, 2, '#d97706');
  e.rect(5, 14, 2, 4, '#fef08a');
  e.rect(25, 14, 2, 4, '#d97706');

  // Central diamond crystal (Dragon Soul core)
  for (let i = 0; i <= 5; i++) {
    e.hline(15 - i, 16 + i, 10 + i, i < 3 ? '#fde047' : '#f59e0b');
    e.hline(15 - i, 16 + i, 21 - i, i < 3 ? '#ea580c' : '#f97316');
  }
  e.rect(14, 14, 4, 4, '#ff6b00');
  e.rect(15, 15, 2, 2, '#ffffff');
}

function drawCustomScrollEmblem(e: PixelBuffer) {
  // Classic parchment scroll with crimson wax seal
  e.rect(9, 7, 14, 18, '#fef3c7');
  e.rect(10, 8, 12, 16, '#fde68a');
  // Top & bottom scroll rolls
  e.rect(8, 6, 16, 3, '#d97706');
  e.hline(9, 22, 6, '#fbbf24');
  e.rect(8, 23, 16, 3, '#b45309');
  e.hline(9, 22, 23, '#f59e0b');

  // Runes on parchment
  e.hline(11, 20, 11, '#92400e');
  e.hline(11, 18, 14, '#92400e');
  e.hline(11, 16, 17, '#92400e');

  // Crimson wax seal
  e.ellipse(19.5, 19.5, 3.2, 3.2, '#dc2626');
  e.rect(18, 18, 3, 3, '#ef4444');
  e.px(19, 19, '#fecaca');
}

const PLAQUE_PALETTES: Record<
  DungeonCertificateId,
  [string, string, string, string, string]
> = {
  shadowfang_keep: ['#130b29', '#1e1340', '#7e22ce', '#c084fc', '#00f5d4'],
  deadmines: ['#29120a', '#3b1a0e', '#c2410c', '#fb923c', '#facc15'],
  scarlet_monastery: ['#2b0710', '#450a18', '#be123c', '#fb7185', '#fde047'],
  stratholme: ['#081c2e', '#0c2d48', '#0284c7', '#38bdf8', '#00f0ff'],
  zulgurub: ['#052e16', '#0a3d20', '#15803d', '#4ade80', '#facc15'],
  dragon_soul: ['#241205', '#3b1c08', '#d97706', '#fbbf24', '#fffbeb'],
  custom: ['#16162a', '#21213d', '#64748b', '#cbd5e1', '#fbbf24'],
};

export function drawDungeonCertificatePixelIcon(
  id: DungeonCertificateId
): HTMLCanvasElement {
  const base = makePixBuf(32, 32);
  const [bgDark, bgMid, trimDark, trimLight, rivet] = PLAQUE_PALETTES[id];
  drawPlaqueBase(base, bgDark, bgMid, trimDark, trimLight, rivet);

  const emblem = makePixBuf(32, 32);
  switch (id) {
    case 'shadowfang_keep':
      drawShadowfangEmblem(emblem);
      break;
    case 'deadmines':
      drawDeadminesEmblem(emblem);
      break;
    case 'scarlet_monastery':
      drawScarletEmblem(emblem);
      break;
    case 'stratholme':
      drawStratholmeEmblem(emblem);
      break;
    case 'zulgurub':
      drawZulgurubEmblem(emblem);
      break;
    case 'dragon_soul':
      drawDragonSoulEmblem(emblem);
      break;
    case 'custom':
    default:
      drawCustomScrollEmblem(emblem);
      break;
  }

  const outlinedEmblem = applyPixelOutline(emblem.canvas, '#0b0e14');
  base.ctx.imageSmoothingEnabled = false;
  base.ctx.drawImage(outlinedEmblem, 0, 0);
  return base.canvas;
}

const certDataUrlCache = new Map<DungeonCertificateId, string>();

/**
 * 获取纸娃娃像素风副本通关证明图标 Data URL（32x32 原生像素 + 1px 深色描边）。
 * 在无 DOM 的 Node 测试环境下返回 null。
 */
export function getDungeonCertificatePixelDataUrl(
  dungeonIdOrName: string
): string | null {
  if (typeof document === 'undefined') return null;
  const id = resolveDungeonCertificateId(dungeonIdOrName);
  const cached = certDataUrlCache.get(id);
  if (cached) return cached;

  const canvas = drawDungeonCertificatePixelIcon(id);
  const dataUrl = canvas.toDataURL('image/png');
  certDataUrlCache.set(id, dataUrl);
  return dataUrl;
}
