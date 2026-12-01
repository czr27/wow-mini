import {
  VFX_ANCHOR_OBJECT_LABELS,
  VFX_ANCHOR_PLACEMENT_LABELS,
  VFX_ANCHOR_REGION_LABELS,
  VFX_ANCHOR_TOPOLOGY_LABELS,
  VFX_MULTI_LINK_MODE_LABELS,
  cloneVfxAnchorProfile,
  formatVfxAnchorSummary,
  normalizeVfxAnchorProfile,
  type ResolvedVfxAnchorPlan,
  type VfxAnchorObject,
  type VfxAnchorPlacement,
  type VfxAnchorProfile,
  type VfxAnchorRegion,
  type VfxAnchorSlotSpec,
  type VfxAnchorTopology,
  type VfxMultiLinkMode,
} from '../canvas/vfxAnchorSystem.js';
import type { PixelVfxKind } from '../canvas/pixelPaperDoll/pixelVfx.js';

const INPUT_STYLE =
  'background:#0a0e14;color:#f1f5f9;border:1px solid rgba(245,198,92,0.3);border-radius:5px;padding:3px 6px;font-size:11.5px;';

function drawDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  radius: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

/**
 * 统一绘制锚点计划的可视化标记：
 * - 红色：起点 (start)
 * - 琥珀黄：多点中间传导节点 (middles)
 * - 蓝色：终点 / 单点主锚点 (ends)
 * - 青色虚线框：随机范围采样区 (randomBoxes)
 */
export function drawVfxAnchorPlanOverlay(
  ctx: CanvasRenderingContext2D,
  plan: ResolvedVfxAnchorPlan
): void {
  if (plan.markers.randomBoxes.length > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 2]);
    for (const box of plan.markers.randomBoxes) {
      ctx.fillRect(box.cx - box.w / 2, box.cy - box.h / 2, box.w, box.h);
      ctx.strokeRect(box.cx - box.w / 2, box.cy - box.h / 2, box.w, box.h);
    }
    ctx.restore();
  }
  if (plan.markers.start) {
    drawDot(ctx, plan.markers.start.x, plan.markers.start.y, '#ef4444', 3.4);
  }
  for (const m of plan.markers.middles) {
    drawDot(ctx, m.x, m.y, '#f59e0b', 3.4);
  }
  for (const e of plan.markers.ends) {
    drawDot(ctx, e.x, e.y, '#3b82f6', 3.8);
  }
}

export interface VfxAnchorEditorController {
  setValue(profile: VfxAnchorProfile, kind?: PixelVfxKind, disabled?: boolean): void;
  getValue(): VfxAnchorProfile;
}

/**
 * 可复用的锚点配置编辑器（同时服务 Tab 3 特效默认锚点 & Tab 12 单技能锚点覆盖）。
 */
export function mountVfxAnchorProfileEditor(
  container: HTMLElement,
  opts: {
    compact?: boolean;
    onChange: (nextProfile: VfxAnchorProfile) => void;
  }
): VfxAnchorEditorController {
  const compact = Boolean(opts.compact);
  let currentKind: PixelVfxKind | undefined;
  let current: VfxAnchorProfile = {
    topology: 'single',
    end: { object: 'target', placement: 'unit_coord' },
  };
  let isDisabled = false;

  const makeSelect = <T extends string>(
    entries: Array<[T, string]>,
    value: T,
    onChange: (v: T) => void
  ): HTMLSelectElement => {
    const sel = document.createElement('select');
    sel.style.cssText = INPUT_STYLE;
    sel.disabled = isDisabled;
    for (const [k, label] of entries) {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = label;
      sel.appendChild(o);
    }
    sel.value = value;
    sel.addEventListener('change', () => onChange(sel.value as T));
    return sel;
  };

  const renderSlotRow = (
    title: string,
    dotColor: string,
    slot: VfxAnchorSlotSpec,
    allowTargetsObject: boolean,
    onSlotChange: (nextSlot: VfxAnchorSlotSpec) => void
  ): HTMLElement => {
    const row = document.createElement('div');
    row.style.cssText = `display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:${compact ? '4px 6px' : '6px 8px'};border-radius:6px;background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.16);`;

    const lbl = document.createElement('span');
    lbl.style.cssText = `display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;color:#e2e8f0;min-width:${compact ? '56px' : '74px'};`;
    lbl.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:${dotColor};display:inline-block;"></span>${title}`;
    row.appendChild(lbl);

    const objEntries: Array<[VfxAnchorObject, string]> = allowTargetsObject
      ? [
          ['targets', VFX_ANCHOR_OBJECT_LABELS.targets],
          ['target', VFX_ANCHOR_OBJECT_LABELS.target],
          ['self', VFX_ANCHOR_OBJECT_LABELS.self],
          ['map_coord', VFX_ANCHOR_OBJECT_LABELS.map_coord],
        ]
      : [
          ['self', VFX_ANCHOR_OBJECT_LABELS.self],
          ['target', VFX_ANCHOR_OBJECT_LABELS.target],
          ['map_coord', VFX_ANCHOR_OBJECT_LABELS.map_coord],
        ];
    const safeObj: VfxAnchorObject =
      !allowTargetsObject && slot.object === 'targets' ? 'target' : slot.object;

    row.appendChild(
      makeSelect(objEntries, safeObj, (nextObj) => {
        const nextPlacement: VfxAnchorPlacement =
          nextObj === 'map_coord'
            ? 'coord'
            : slot.placement === 'coord'
              ? 'unit_coord'
              : slot.placement;
        onSlotChange({
          ...slot,
          object: nextObj,
          placement: nextPlacement,
        });
      })
    );

    const placementEntries = Object.entries(VFX_ANCHOR_PLACEMENT_LABELS) as Array<
      [VfxAnchorPlacement, string]
    >;
    row.appendChild(
      makeSelect(placementEntries, slot.placement, (nextPlacement) => {
        const next: VfxAnchorSlotSpec = {
          object: nextPlacement === 'coord' ? 'map_coord' : slot.object === 'map_coord' ? 'target' : slot.object,
          placement: nextPlacement,
        };
        if (nextPlacement === 'region') next.region = slot.region ?? 'weapon';
        if (nextPlacement === 'random_range') next.rangeFraction = slot.rangeFraction ?? 0.4;
        onSlotChange(next);
      })
    );

    if (slot.placement === 'region' && slot.object !== 'map_coord') {
      const regEntries = Object.entries(VFX_ANCHOR_REGION_LABELS) as Array<
        [VfxAnchorRegion, string]
      >;
      row.appendChild(
        makeSelect(regEntries, slot.region ?? 'weapon', (nextReg) => {
          onSlotChange({ ...slot, region: nextReg });
        })
      );
    }

    if (slot.placement === 'random_range' && slot.object !== 'map_coord') {
      const wrap = document.createElement('label');
      wrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#cbd5e1;';
      const pct = Math.round((slot.rangeFraction ?? 0.4) * 100);
      wrap.textContent = '中心范围';
      const num = document.createElement('input');
      num.type = 'number';
      num.min = '5';
      num.max = '100';
      num.step = '5';
      num.value = String(pct);
      num.disabled = isDisabled;
      num.style.cssText = `${INPUT_STYLE}width:56px;`;
      num.addEventListener('change', () => {
        const v = Math.max(5, Math.min(100, Number(num.value) || 40));
        onSlotChange({ ...slot, rangeFraction: Math.round(v) / 100 });
      });
      wrap.appendChild(num);
      const unitSpan = document.createElement('span');
      unitSpan.textContent = '%';
      wrap.appendChild(unitSpan);
      row.appendChild(wrap);
    }

    return row;
  };

  const emit = (next: VfxAnchorProfile) => {
    current = normalizeVfxAnchorProfile(next, currentKind);
    render();
    opts.onChange(cloneVfxAnchorProfile(current));
  };

  const render = () => {
    container.innerHTML = '';
    const root = document.createElement('div');
    root.style.cssText = `display:flex;flex-direction:column;gap:${compact ? '6px' : '8px'};opacity:${isDisabled ? '0.62' : '1'};`;

    // Row 1: Topology + Multi routing mode + Hop delay
    const topRow = document.createElement('div');
    topRow.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;';

    const topoLbl = document.createElement('span');
    topoLbl.style.cssText = 'font-size:11.5px;color:#94a3b8;';
    topoLbl.textContent = '锚点类型';
    topRow.appendChild(topoLbl);

    const topoEntries = Object.entries(VFX_ANCHOR_TOPOLOGY_LABELS) as Array<
      [VfxAnchorTopology, string]
    >;
    topRow.appendChild(
      makeSelect(topoEntries, current.topology, (nextTopo) => {
        const draft: Partial<VfxAnchorProfile> = {
          ...current,
          topology: nextTopo,
        };
        if (nextTopo === 'dual' && !draft.start) {
          draft.start = { object: 'self', placement: 'region', region: 'weapon' };
        }
        if (nextTopo === 'multi') {
          if (!draft.start) draft.start = { object: 'self', placement: 'region', region: 'weapon' };
          if (!draft.middle) draft.middle = { object: 'targets', placement: 'geometric_center' };
          draft.end = { ...draft.end!, object: 'targets' };
          draft.multiLinkMode = draft.multiLinkMode ?? 'chain_nearest';
          draft.hopDelayMs = draft.hopDelayMs ?? 80;
        }
        emit(normalizeVfxAnchorProfile(draft, currentKind));
      })
    );

    if (current.topology === 'multi') {
      const linkEntries = Object.entries(VFX_MULTI_LINK_MODE_LABELS) as Array<
        [VfxMultiLinkMode, string]
      >;
      topRow.appendChild(
        makeSelect(linkEntries, current.multiLinkMode ?? 'chain_nearest', (nextMode) => {
          emit({
            ...current,
            multiLinkMode: nextMode,
            hopDelayMs: nextMode === 'chain_nearest' ? (current.hopDelayMs || 80) : 0,
          });
        })
      );

      if (current.multiLinkMode !== 'fan_direct') {
        const delayWrap = document.createElement('label');
        delayWrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#cbd5e1;';
        delayWrap.textContent = '每跳延迟';
        const delayInput = document.createElement('input');
        delayInput.type = 'number';
        delayInput.min = '0';
        delayInput.max = '400';
        delayInput.step = '10';
        delayInput.value = String(current.hopDelayMs ?? 80);
        delayInput.disabled = isDisabled;
        delayInput.style.cssText = `${INPUT_STYLE}width:58px;`;
        delayInput.addEventListener('change', () => {
          emit({
            ...current,
            hopDelayMs: Math.max(0, Math.min(400, Number(delayInput.value) || 0)),
          });
        });
        delayWrap.appendChild(delayInput);
        const msSpan = document.createElement('span');
        msSpan.textContent = 'ms';
        delayWrap.appendChild(msSpan);
        topRow.appendChild(delayWrap);
      }
    }

    const summaryPill = document.createElement('span');
    summaryPill.style.cssText =
      'font-size:11px;color:#38bdf8;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.28);padding:2px 7px;border-radius:999px;margin-left:auto;';
    summaryPill.textContent = formatVfxAnchorSummary(current);
    topRow.appendChild(summaryPill);
    root.appendChild(topRow);

    // Slot rows
    if (current.topology === 'dual' || current.topology === 'multi') {
      root.appendChild(
        renderSlotRow(
          '起点',
          '#ef4444',
          current.start ?? { object: 'self', placement: 'region', region: 'weapon' },
          false,
          (nextStart) => emit({ ...current, start: nextStart })
        )
      );
    }

    if (current.topology === 'multi' && current.multiLinkMode !== 'fan_direct') {
      root.appendChild(
        renderSlotRow(
          '中间点',
          '#f59e0b',
          current.middle ?? { object: 'targets', placement: 'geometric_center' },
          true,
          (nextMid) => emit({ ...current, middle: nextMid })
        )
      );
    }

    root.appendChild(
      renderSlotRow(
        current.topology === 'single' ? '主锚点' : '终点',
        '#3b82f6',
        current.end,
        current.topology === 'multi',
        (nextEnd) => emit({ ...current, end: nextEnd })
      )
    );

    container.appendChild(root);
  };

  render();

  return {
    setValue(profile: VfxAnchorProfile, kind?: PixelVfxKind, disabled = false) {
      currentKind = kind;
      current = normalizeVfxAnchorProfile(profile, kind);
      isDisabled = disabled;
      render();
    },
    getValue() {
      return cloneVfxAnchorProfile(current);
    },
  };
}
