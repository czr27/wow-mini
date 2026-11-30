export interface PixelizeParams {
  gridSize: number;
  paletteColors: number;
  contrast: number;
  saturation: number;
}

const DEFAULT_PARAMS: PixelizeParams = {
  gridSize: 20,
  paletteColors: 24,
  contrast: 1.12,
  saturation: 1.15,
};

interface RgbBox {
  pixels: Uint8Array[];
  rMin: number;
  rMax: number;
  gMin: number;
  gMax: number;
  bMin: number;
  bMax: number;
}

function makeBox(pixels: Uint8Array[]): RgbBox {
  let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
  for (const p of pixels) {
    if (p[0] < rMin) rMin = p[0];
    if (p[0] > rMax) rMax = p[0];
    if (p[1] < gMin) gMin = p[1];
    if (p[1] > gMax) gMax = p[1];
    if (p[2] < bMin) bMin = p[2];
    if (p[2] > bMax) bMax = p[2];
  }
  return { pixels, rMin, rMax, gMin, gMax, bMin, bMax };
}

function quantizeMedianCut(data: Uint8ClampedArray, maxColors: number): [number, number, number][] {
  if (maxColors <= 0) return [];
  const opaque: Uint8Array[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] >= 32) {
      opaque.push(new Uint8Array([data[i], data[i + 1], data[i + 2]]));
    }
  }
  if (opaque.length === 0) return [[0, 0, 0]];

  const boxes: RgbBox[] = [makeBox(opaque)];
  while (boxes.length < maxColors) {
    let bestIdx = -1;
    let bestRange = -1;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.pixels.length <= 1) continue;
      const range = Math.max(b.rMax - b.rMin, b.gMax - b.gMin, b.bMax - b.bMin);
      if (range > bestRange) {
        bestRange = range;
        bestIdx = i;
      }
    }
    if (bestIdx < 0 || bestRange <= 0) break;

    const target = boxes.splice(bestIdx, 1)[0];
    const rSpan = target.rMax - target.rMin;
    const gSpan = target.gMax - target.gMin;
    const bSpan = target.bMax - target.bMin;
    const ch = rSpan >= gSpan && rSpan >= bSpan ? 0 : gSpan >= bSpan ? 1 : 2;
    target.pixels.sort((a, b) => a[ch] - b[ch]);
    const mid = Math.floor(target.pixels.length / 2);
    boxes.push(makeBox(target.pixels.slice(0, mid)));
    boxes.push(makeBox(target.pixels.slice(mid)));
  }

  return boxes.map((b) => {
    let sr = 0, sg = 0, sb = 0;
    for (const p of b.pixels) {
      sr += p[0];
      sg += p[1];
      sb += p[2];
    }
    const n = b.pixels.length || 1;
    return [Math.round(sr / n), Math.round(sg / n), Math.round(sb / n)];
  });
}

function applyContrastSatAndQuantize(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: PixelizeParams
) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 32) continue;
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    // Contrast around 128
    r = (r - 128) * params.contrast + 128;
    g = (g - 128) * params.contrast + 128;
    b = (b - 128) * params.contrast + 128;

    // Saturation boost
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    r = lum + (r - lum) * params.saturation;
    g = lum + (g - lum) * params.saturation;
    b = lum + (b - lum) * params.saturation;

    d[i] = Math.max(0, Math.min(255, Math.round(r)));
    d[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
    d[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
  }

  if (params.paletteColors > 0) {
    const palette = quantizeMedianCut(d, params.paletteColors);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 32) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      let bestDist = Infinity;
      let best = palette[0];
      for (const c of palette) {
        const dr = r - c[0];
        const dg = g - c[1];
        const db = b - c[2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          best = c;
        }
      }
      d[i] = best[0];
      d[i + 1] = best[1];
      d[i + 2] = best[2];
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

function renderPixelizedToCanvas(
  img: HTMLImageElement,
  targetCanvas: HTMLCanvasElement,
  params: PixelizeParams
) {
  const g = Math.max(8, Math.min(48, Math.round(params.gridSize)));
  const off = document.createElement('canvas');
  off.width = g;
  off.height = g;
  const octx = off.getContext('2d', { willReadFrequently: true })!;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'medium';
  octx.clearRect(0, 0, g, g);
  octx.drawImage(img, 0, 0, g, g);

  applyContrastSatAndQuantize(octx, g, g, params);

  const tctx = targetCanvas.getContext('2d')!;
  tctx.imageSmoothingEnabled = false;
  tctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  tctx.drawImage(off, 0, 0, g, g, 0, 0, targetCanvas.width, targetCanvas.height);
}

export function initIconPixelizeApproval(): void {
  const root = document.getElementById('icon-pixelize-root');
  if (!root) return;

  let initialized = false;
  let allFiles: string[] = [];
  let loadedImages = new Map<string, HTMLImageElement>();
  let params: PixelizeParams = { ...DEFAULT_PARAMS };
  let filterExt: 'ALL' | 'JPG' | 'SVG' = 'ALL';
  let searchText = '';
  let pageLimit = 48;

  const gridEl = document.getElementById('icon-pixelize-grid');
  const statsEl = document.getElementById('icon-pixelize-stats');
  const sliderGrid = document.getElementById('slider-icon-grid') as HTMLInputElement | null;
  const lblGrid = document.getElementById('lbl-icon-grid');
  const sliderColors = document.getElementById('slider-icon-colors') as HTMLInputElement | null;
  const lblColors = document.getElementById('lbl-icon-colors');
  const sliderContrast = document.getElementById('slider-icon-contrast') as HTMLInputElement | null;
  const lblContrast = document.getElementById('lbl-icon-contrast');
  const searchInput = document.getElementById('input-icon-search') as HTMLInputElement | null;
  const btnMore = document.getElementById('btn-icon-load-more') as HTMLButtonElement | null;
  const btnCopyParams = document.getElementById('btn-copy-icon-params') as HTMLButtonElement | null;

  function getFilteredFiles(): string[] {
    const q = searchText.trim().toLowerCase();
    return allFiles.filter((f) => {
      const lower = f.toLowerCase();
      if (filterExt === 'JPG' && !lower.endsWith('.jpg') && !lower.endsWith('.png')) return false;
      if (filterExt === 'SVG' && !lower.endsWith('.svg')) return false;
      if (q && !lower.includes(q)) return false;
      return true;
    });
  }

  function redrawAllVisibleCanvases() {
    if (!gridEl) return;
    const cards = gridEl.querySelectorAll<HTMLElement>('[data-icon-file]');
    cards.forEach((card) => {
      const file = card.dataset.iconFile;
      if (!file) return;
      const img = loadedImages.get(file);
      if (!img) return;
      const bigCanvas = card.querySelector<HTMLCanvasElement>('canvas.pix-big');
      const smallCanvas = card.querySelector<HTMLCanvasElement>('canvas.pix-small');
      if (bigCanvas) renderPixelizedToCanvas(img, bigCanvas, params);
      if (smallCanvas) renderPixelizedToCanvas(img, smallCanvas, params);
    });
  }

  function renderGrid() {
    if (!gridEl) return;
    const filtered = getFilteredFiles();
    const visible = filtered.slice(0, pageLimit);

    if (statsEl) {
      const jpgCount = allFiles.filter((f) => /\.(jpg|jpeg|png)$/i.test(f)).length;
      const svgCount = allFiles.filter((f) => /\.svg$/i.test(f)).length;
      statsEl.textContent = `共 ${allFiles.length} 个图标（JPG ${jpgCount} · SVG ${svgCount}）· 当前匹配 ${filtered.length} 个 · 已展示 ${visible.length} 个`;
    }

    if (btnMore) {
      btnMore.style.display = visible.length < filtered.length ? 'inline-flex' : 'none';
      btnMore.textContent = `加载更多（剩余 ${filtered.length - visible.length} 个）`;
    }

    gridEl.innerHTML = '';
    for (const file of visible) {
      const url = `/ART/resources/${encodeURIComponent(file)}`;
      const isSvg = file.toLowerCase().endsWith('.svg');
      const card = document.createElement('div');
      card.className = 'class-card';
      card.style.padding = '10px';
      card.dataset.iconFile = file;

      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;">
          <span style="font-size:11.5px;font-weight:700;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${file}">${file}</span>
          <span style="font-size:10px;padding:1px 6px;border-radius:999px;background:${isSvg ? 'rgba(56,189,248,0.16)' : 'rgba(245,198,92,0.16)'};color:${isSvg ? '#38bdf8' : '#f5c65c'};border:1px solid ${isSvg ? 'rgba(56,189,248,0.35)' : 'rgba(245,198,92,0.35)'};flex-shrink:0;">${isSvg ? 'SVG' : 'JPG'}</span>
        </div>
        <div style="display:flex;align-items:flex-end;justify-content:space-around;gap:8px;background:#0a0e14;border:1px solid rgba(255,255,255,0.07);border-radius:8px;padding:8px 6px;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
            <img src="${url}" alt="${file}" style="width:56px;height:56px;object-fit:cover;border-radius:6px;border:1px solid #334155;" />
            <span style="font-size:10px;color:#94a3b8;">原图 56px</span>
          </div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
            <canvas class="pix-big" width="56" height="56" style="width:56px;height:56px;border-radius:6px;border:1px solid rgba(74,222,128,0.5);image-rendering:pixelated;background:#090b14;"></canvas>
            <span style="font-size:10px;color:#4ade80;">像素 56px</span>
          </div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
            <canvas class="pix-small" width="36" height="36" style="width:36px;height:36px;border-radius:5px;border:1px solid rgba(245,198,92,0.45);image-rendering:pixelated;background:#090b14;"></canvas>
            <span style="font-size:10px;color:#f5c65c;">栏位 36px</span>
          </div>
        </div>
      `;

      gridEl.appendChild(card);

      const cached = loadedImages.get(file);
      if (cached) {
        const bigCanvas = card.querySelector<HTMLCanvasElement>('canvas.pix-big');
        const smallCanvas = card.querySelector<HTMLCanvasElement>('canvas.pix-small');
        if (bigCanvas) renderPixelizedToCanvas(cached, bigCanvas, params);
        if (smallCanvas) renderPixelizedToCanvas(cached, smallCanvas, params);
      } else {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          loadedImages.set(file, img);
          const bigCanvas = card.querySelector<HTMLCanvasElement>('canvas.pix-big');
          const smallCanvas = card.querySelector<HTMLCanvasElement>('canvas.pix-small');
          if (bigCanvas) renderPixelizedToCanvas(img, bigCanvas, params);
          if (smallCanvas) renderPixelizedToCanvas(img, smallCanvas, params);
        };
        img.src = url;
      }
    }
  }

  async function loadManifestOnce() {
    if (initialized) return;
    initialized = true;
    if (statsEl) statsEl.textContent = '正在读取 ART/resources 资源列表...';

    try {
      let res = await fetch('/api/art-resources', { cache: 'no-cache' });
      if (!res.ok) {
        res = await fetch('/ART/resources/manifest.json', { cache: 'no-cache' });
      }
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.files)) {
          allFiles = (data.files as string[])
            .filter((f) => /\.(jpg|jpeg|png|svg)$/i.test(f))
            .sort((a, b) => a.localeCompare(b));
        }
      }
    } catch (err) {
      console.warn('[iconPixelizeApproval] Failed to load art resources:', err);
    }

    renderGrid();
  }

  // Controls binding
  sliderGrid?.addEventListener('input', () => {
    params.gridSize = Number(sliderGrid.value) || 20;
    if (lblGrid) lblGrid.textContent = `${params.gridSize}×${params.gridSize}`;
    redrawAllVisibleCanvases();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-icon-grid-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.iconGridPreset) || 20;
      params.gridSize = val;
      if (sliderGrid) sliderGrid.value = String(val);
      if (lblGrid) lblGrid.textContent = `${val}×${val}`;
      redrawAllVisibleCanvases();
    });
  });

  sliderColors?.addEventListener('input', () => {
    params.paletteColors = Number(sliderColors.value) || 0;
    if (lblColors) lblColors.textContent = params.paletteColors === 0 ? '不限色数' : `${params.paletteColors} 色`;
    redrawAllVisibleCanvases();
  });

  sliderContrast?.addEventListener('input', () => {
    params.contrast = Number(sliderContrast.value) || 1.12;
    if (lblContrast) lblContrast.textContent = `${params.contrast.toFixed(2)}×`;
    redrawAllVisibleCanvases();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-icon-ext]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-icon-ext]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      filterExt = (btn.dataset.iconExt as 'ALL' | 'JPG' | 'SVG') || 'ALL';
      pageLimit = 48;
      renderGrid();
    });
  });

  searchInput?.addEventListener('input', () => {
    searchText = searchInput.value;
    pageLimit = 48;
    renderGrid();
  });

  btnMore?.addEventListener('click', () => {
    pageLimit += 48;
    renderGrid();
  });

  btnCopyParams?.addEventListener('click', async () => {
    const summary = `【技能图标像素化审批参数】grid=${params.gridSize}x${params.gridSize}, colors=${params.paletteColors || 'unlimited'}, contrast=${params.contrast.toFixed(2)}, saturation=${params.saturation.toFixed(2)}`;
    try {
      await navigator.clipboard.writeText(summary);
      alert(`已复制参数：\n${summary}`);
    } catch {
      prompt('请手动复制参数：', summary);
    }
  });

  // Lazy load when tab becomes active (or immediately if already active)
  const section = document.getElementById('section-icons');
  if (section?.classList.contains('active')) {
    void loadManifestOnce();
  }
  document.querySelectorAll('[data-batch="icons"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      void loadManifestOnce();
    });
  });
}
