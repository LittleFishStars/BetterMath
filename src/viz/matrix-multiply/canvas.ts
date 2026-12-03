/**
 * 共用的矢量画布
 *
 * 两节（矩阵×向量、矩阵×矩阵）画的是同一类东西：一张带刻度的卡片上，
 * 几支从原点出发的箭头，其中一些端点可以拖。差异只在「有几支箭头、
 * 它们是什么颜色、额外画不画弧和网格」。所以把画布抽出来：
 *
 *   · 卡片、原网格、坐标轴、刻度 —— 画布负责
 *   · 可选的新网格（某个矩阵作用下整张网格的像）—— 由调用方给矩阵
 *   · 箭头与端点手柄 —— 由调用方给一份 Arrow 列表，位置每帧现取
 *   · 额外的说明层（弧、平行四边形）—— 调用方返回一组 path
 *
 * 视野（extent）也在这里：拖动期间冻结，松手后再平滑追上，
 * 免得「指针位置 ÷ 当前单位长度」的换算式在缩放时形成正反馈。
 */
import { el, h } from '../svg';
import { clipToRect, format2, type Mat2, type Vec2 } from './math';

export const VB_W = 940;
export const VB_H = 644;
/** 网格铺满卡片内部，只留一圈边（比圆角半径稍大，圆角切不到网格） */
const GRID_INSET = 14;
export const CX = VB_W / 2;
export const CY = VB_H / 2;
/** 可见范围（viewBox 像素）：横向比纵向宽，同一个单位长度铺满整张卡 */
const X_HALF = CX - GRID_INSET;
const Y_HALF = CY - GRID_INSET;
/** 横向能看到多少单位 = 纵向 × 这个比例 */
const X_RATIO = X_HALF / Y_HALF;

/** 视野半宽的下限（纵向）的缺省值 */
const DEFAULT_MIN_EXTENT = 3.2;
/** 要装下的点：先加一点边距，再整体放大一点 */
const FIT_MARGIN = 0.28;
const FIT_RATIO = 1.04;
/** 拖动吸附步长：0.05 在屏幕上只有几像素，手感仍是连续的 */
const SNAP = 0.05;
/** |det| 低于它就算两个基向量几乎共线，新网格不再绘制 */
const DET_MIN = 0.08;
/** 新网格每族最多画到第几条 */
const GRID_K = 60;
/** 刻度数字池 */
const MAX_TICK_LABELS = 22;
/** 额外说明层的 path 池（最多同时几条弧/平行四边形） */
const OVERLAY_POOL = 6;
/** 叠加网格的池子大小 */
const GRID_POOL = 3;

/**
 * 箭头配色。只区分「角色」，具体颜色在 chapters.css 里给：
 *   input  —— 被作用的对象（中性灰）
 *   basis  —— 第一个矩阵的两列（品牌蓝）
 *   basis2 —— 第二个矩阵的两列（品牌蓝的浅档）
 *   result —— 变换之后的结果（深蓝）
 */
export type Tone = 'input' | 'basis' | 'basis2' | 'result';

export interface Arrow {
  /** 稳定 id：同时是 data-role 与 CSS 钩子 */
  id: string;
  /** 箭头末端外的标签文字 */
  label: string;
  tone: Tone;
  get: () => Vec2;
  /** 有 set 才可拖 */
  set?: (p: Vec2) => void;
  /** 可拖动的分量上限 */
  limit?: number;
  /** 标签离尖端多远（viewBox 单位） */
  gap?: number;
}

export interface GridSpec {
  matrix: Mat2;
  /** 样式后缀：mm__grid--new / --a / --b / --ab */
  cls: string;
}

export interface OverlayPath {
  d: string;
  /** 样式类：mm__arc / mm__para 之类 */
  cls: string;
  /** 末端要不要箭头（用画布定义的 mm-head-arc） */
  arrow?: boolean;
  visible?: boolean;
}

export interface OverlayCtx {
  sx: (x: number) => number;
  sy: (y: number) => number;
  unit: number;
  extent: number;
  /** 数学坐标 → "x y"（viewBox 里两位小数） */
  pair: (p: Vec2) => string;
}

export interface CanvasOptions {
  /** 整张图的 aria-label */
  ariaLabel: string;
  /** 当前所有箭头（每帧现取，位置由调用方的状态决定） */
  arrows: () => readonly Arrow[];
  /**
   * 可选：叠加的网格（某个矩阵作用下整张整数网格的像）。
   * 可以给多张 —— 第二节要同时叠 A、B 与 AB 三套坐标系。
   */
  grids?: () => readonly GridSpec[];
  /** 可选：额外的说明层 */
  overlay?: (ctx: OverlayCtx) => readonly OverlayPath[];
  /** 视野除了箭头末端，还要装下哪些点 */
  focus?: () => readonly Vec2[];
  /** 拖动 / 键盘改完状态后调用（画布已经重绘过），用来同步右侧面板 */
  onChange?: () => void;
  /**
   * 视野半宽的下限。缺省 3.2 —— 第一节的向量长到 1.5~2 个单位，
   * 这个比例刚好；第二节的向量都在 1 左右，用同样的下限会显得图很空，
   * 所以那一节把数值调小，等于把镜头拉近。
   */
  minExtent?: number;
}

export interface Canvas {
  readonly svg: SVGSVGElement;
  render: () => void;
  destroy: () => void;
}

interface ArrowRefs {
  line: SVGLineElement;
  label: SVGTextElement;
  handle: SVGGElement | null;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function createCanvas(options: CanvasOptions): Canvas {
  /* ── 视野与相机 ── */
  const minExtent = options.minExtent ?? DEFAULT_MIN_EXTENT;
  let extent = minExtent;
  let targetExtent = minExtent;
  let unit = Y_HALF / minExtent;
  let cameraFrame = 0;
  let cameraRunning = false;
  let cameraAt = 0;

  /* ── 拖动 ── */
  let dragId: string | null = null;
  let dragOffset: Vec2 = { x: 0, y: 0 };

  const sx = (x: number): number => CX + x * unit;
  const sy = (y: number): number => CY - y * unit;
  const pair = (p: Vec2): string => `${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`;
  const arrowList = (): readonly Arrow[] => options.arrows();
  const findArrow = (id: string): Arrow | undefined => arrowList().find((a) => a.id === id);

  /* ══ 图元 ══════════════════════════════════════════════ */

  const svg = el('svg', {
    class: 'mm__plot',
    viewBox: `0 0 ${VB_W} ${VB_H}`,
    role: 'img',
    'aria-label': options.ariaLabel,
  });
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  // 箭头头部：marker 不继承描边色，每种角色各定义一个
  const defs = el('defs');
  const addMarker = (id: string, cls: string): void => {
    const marker = el('marker', {
      id,
      viewBox: '0 0 10 10',
      refX: '8.4',
      refY: '5',
      markerWidth: '9',
      markerHeight: '9',
      orient: 'auto',
      markerUnits: 'userSpaceOnUse',
    });
    marker.append(el('path', { d: 'M0 0 L10 5 L0 10 Z', class: cls }));
    defs.append(marker);
  };
  for (const tone of ['input', 'basis', 'basis2', 'result'] as const) {
    addMarker(`mm-head-${tone}`, `mm__head mm__head--${tone}`);
  }
  addMarker('mm-head-arc', 'mm__head mm__head--arc');

  const plate = el('rect', {
    class: 'mm__plate',
    x: 0,
    y: 0,
    width: VB_W,
    height: VB_H,
    rx: 18,
  });
  const baseGrid = el('path', { class: 'mm__grid' });
  /** 叠加网格的池子：每张一个 <path>，按需显示 */
  const overlayGrids: SVGPathElement[] = [];
  for (let i = 0; i < GRID_POOL; i += 1) overlayGrids.push(el('path', { class: 'mm__grid' }));
  const ticks = el('path', { class: 'mm__ticks' });

  const overlay: SVGPathElement[] = [];
  for (let i = 0; i < OVERLAY_POOL; i += 1) overlay.push(el('path', { class: 'mm__overlay' }));

  const axisX = el('line', {
    class: 'mm__axis',
    x1: CX - X_HALF,
    y1: CY,
    x2: CX + X_HALF,
    y2: CY,
  });
  const axisY = el('line', {
    class: 'mm__axis',
    x1: CX,
    y1: CY + Y_HALF,
    x2: CX,
    y2: CY - Y_HALF,
  });

  const zero = el('text', {
    class: 'mm__tick-label',
    'text-anchor': 'end',
    x: CX - 7,
    y: CY + 17,
  });
  zero.textContent = '0';
  const axisLabelX = el('text', {
    class: 'mm__axis-label',
    x: CX + X_HALF - 4,
    y: CY + 18,
    'text-anchor': 'end',
  });
  axisLabelX.textContent = 'x';
  const axisLabelY = el('text', { class: 'mm__axis-label', x: CX + 9, y: CY - Y_HALF + 15 });
  axisLabelY.textContent = 'y';

  const xTickLabels: SVGTextElement[] = [];
  const yTickLabels: SVGTextElement[] = [];
  for (let i = 0; i < MAX_TICK_LABELS; i += 1) {
    xTickLabels.push(el('text', { class: 'mm__tick-label', 'text-anchor': 'middle' }));
    yTickLabels.push(el('text', { class: 'mm__tick-label', 'text-anchor': 'end' }));
  }

  /* ── 箭头与手柄 ── */
  const refs = new Map<string, ArrowRefs>();
  const handleIds = arrowList()
    .filter((a) => typeof a.set === 'function')
    .map((a) => a.id);

  for (const arrow of arrowList()) {
    const line = el('line', {
      class: `mm__arrow mm__arrow--${arrow.tone}`,
      x1: CX,
      y1: CY,
      x2: CX,
      y2: CY,
      'marker-end': `url(#mm-head-${arrow.tone})`,
    });
    const label = el('text', { class: `mm__label mm__label--${arrow.tone}` });
    label.textContent = arrow.label;
    let handle: SVGGElement | null = null;
    if (arrow.set) {
      handle = el('g', { class: 'mm__handle', 'data-role': arrow.id });
      handle.setAttribute('tabindex', '0');
      handle.setAttribute('focusable', 'true');
      handle.setAttribute('aria-label', `${arrow.label}：可拖动，或用方向键移动`);
      handle.append(
        el('circle', { class: 'mm__halo', r: 20 }),
        el('circle', { class: 'mm__ring', r: 13 }),
        el('circle', { class: `mm__dot mm__dot--${arrow.tone}`, r: 6.5 }),
      );
    }
    refs.set(arrow.id, { line, label, handle });
  }

  svg.append(
    defs,
    plate,
    baseGrid,
    ...overlayGrids,
    ...overlay,
    ticks,
    axisX,
    axisY,
    zero,
    ...xTickLabels,
    ...yTickLabels,
    axisLabelX,
    axisLabelY,
    ...[...refs.values()].map((r) => r.line),
    ...handleIds.map((id) => refs.get(id)?.handle).filter((g): g is SVGGElement => !!g),
    ...[...refs.values()].map((r) => r.label),
  );

  /* ══ 路径 ══════════════════════════════════════════════ */

  const baseGridPath = (e: number): string => {
    const xl = e * X_RATIO;
    const left = sx(-xl).toFixed(1);
    const right = sx(xl).toFixed(1);
    const top = sy(e).toFixed(1);
    const bottom = sy(-e).toFixed(1);
    const out: string[] = [];
    for (let k = -Math.ceil(xl); k <= Math.ceil(xl); k += 1) {
      if (k === 0) continue; // 坐标轴单独画
      out.push(`M${sx(k).toFixed(1)} ${top}V${bottom}`);
    }
    for (let k = -Math.ceil(e); k <= Math.ceil(e); k += 1) {
      if (k === 0) continue;
      out.push(`M${left} ${sy(k).toFixed(1)}H${right}`);
    }
    return out.join('');
  };

  const newGridPath = (m: Mat2, e: number): string => {
    const xl = e * X_RATIO;
    const out: string[] = [];
    const push = (p: Vec2, dir: Vec2): void => {
      const seg = clipToRect(p, dir, xl, e);
      if (!seg) return;
      out.push(`M${pair(seg[0])}L${pair(seg[1])}`);
    };
    // 每族画到第几条：偏移沿着基向量走，走得够远才能盖住整张卡
    const countOf = (len: number): number =>
      Math.min(GRID_K, Math.max(2, Math.ceil((2 * Math.max(xl, e)) / Math.max(0.18, len))));
    const k1 = countOf(Math.hypot(m.a, m.b));
    const k2 = countOf(Math.hypot(m.c, m.d));
    for (let k = -k1; k <= k1; k += 1) push({ x: m.a * k, y: m.b * k }, { x: m.c, y: m.d });
    for (let k = -k2; k <= k2; k += 1) push({ x: m.c * k, y: m.d * k }, { x: m.a, y: m.b });
    return out.join('');
  };

  const tickPath = (e: number, step: number): string => {
    const xl = e * X_RATIO;
    const out: string[] = [];
    const len = 3.4;
    for (let k = step; k <= xl - step * 0.3; k += step) {
      for (const s of [-1, 1]) {
        out.push(`M${sx(k * s).toFixed(1)} ${(CY - len).toFixed(1)}V${(CY + len).toFixed(1)}`);
      }
    }
    for (let k = step; k <= e - step * 0.3; k += step) {
      for (const s of [-1, 1]) {
        out.push(`M${(CX - len).toFixed(1)} ${sy(k * s).toFixed(1)}H${(CX + len).toFixed(1)}`);
      }
    }
    return out.join('');
  };

  const tickStep = (): number => {
    if (unit >= 34) return 1;
    if (unit >= 17) return 2;
    if (unit >= 8) return 5;
    return 10;
  };

  const tickValues = (limit: number, step: number): number[] => {
    const out: number[] = [];
    for (let k = step; k <= limit - step * 0.3; k += step) {
      out.push(-k);
      out.push(k);
    }
    return out;
  };

  const placeLabel = (node: SVGTextElement, tip: Vec2, gap: number): void => {
    const len = Math.hypot(tip.x, tip.y);
    if (len < 1e-6) {
      node.setAttribute('x', sx(0).toFixed(1));
      node.setAttribute('y', (sy(0) - gap).toFixed(1));
      node.setAttribute('text-anchor', 'middle');
      return;
    }
    const ux = tip.x / len;
    const uy = tip.y / len;
    node.setAttribute('x', (sx(tip.x) + ux * gap).toFixed(1));
    node.setAttribute('y', (sy(tip.y) - uy * gap + 4).toFixed(1));
    node.setAttribute('text-anchor', ux > 0.3 ? 'start' : ux < -0.3 ? 'end' : 'middle');
  };

  /* ══ 视野 ══════════════════════════════════════════════ */

  const neededExtent = (spots: readonly Vec2[]): number => {
    let e = minExtent;
    for (const p of spots) {
      e = Math.max(
        e,
        (Math.abs(p.y) + FIT_MARGIN) * FIT_RATIO,
        // 横向：画面比纵向宽 X_RATIO 倍，同样的 x 只要更小的视野
        (Math.abs(p.x) / X_RATIO + FIT_MARGIN) * FIT_RATIO,
      );
    }
    return e;
  };

  const ensureCamera = (): void => {
    // 拖动中冻结视野：指针 → 数学坐标的换算是「偏移量 ÷ 单位长度」，
    // 而单位长度又取决于视野。若边拖边缩，同一个指针位置会越算越远，
    // 视野再跟着缩 —— 形成正反馈，手柄会自己加速飞出画面。
    if (dragId || cameraRunning || Math.abs(targetExtent - extent) <= 0.0015) return;
    cameraRunning = true;
    cameraAt = performance.now();

    const step = (now: number): void => {
      const dt = Math.min(64, Math.max(1, now - cameraAt));
      cameraAt = now;
      const k = prefersReducedMotion() ? 1 : 1 - Math.exp(-dt / 90);
      extent += (targetExtent - extent) * k;
      if (k === 1 || Math.abs(targetExtent - extent) < 0.002) extent = targetExtent;

      // render 里的 ensureCamera 会被 cameraRunning 挡住，不会重复排帧
      render();

      if (Math.abs(targetExtent - extent) > 0.0015) {
        cameraFrame = requestAnimationFrame(step);
      } else {
        cameraFrame = 0;
        cameraRunning = false;
      }
    };

    cameraFrame = requestAnimationFrame(step);
  };

  /* ══ 渲染 ══════════════════════════════════════════════ */

  const render = (): void => {
    unit = Y_HALF / extent;
    const step = tickStep();
    const list = arrowList();
    baseGrid.setAttribute('d', baseGridPath(extent));

    const grids = options.grids?.() ?? [];
    for (let i = 0; i < overlayGrids.length; i += 1) {
      const node = overlayGrids[i];
      const spec = grids[i];
      if (!node) continue;
      if (!spec) {
        node.setAttribute('d', '');
        node.style.display = 'none';
        continue;
      }
      const det = spec.matrix.a * spec.matrix.d - spec.matrix.b * spec.matrix.c;
      node.setAttribute('class', `mm__grid mm__grid--${spec.cls}`);
      node.setAttribute('d', Math.abs(det) >= DET_MIN ? newGridPath(spec.matrix, extent) : '');
      node.style.display = '';
    }
    ticks.setAttribute('d', tickPath(extent, step));

    const xValues = tickValues(extent * X_RATIO, step);
    const yValues = tickValues(extent, step);
    for (let i = 0; i < MAX_TICK_LABELS; i += 1) {
      const xv = xValues[i];
      const yv = yValues[i];
      const xNode = xTickLabels[i];
      const yNode = yTickLabels[i];
      if (!xNode || !yNode) continue;

      if (xv === undefined) xNode.style.display = 'none';
      else {
        xNode.style.display = '';
        xNode.textContent = format2(xv).replace('.00', '');
        xNode.setAttribute('x', sx(xv).toFixed(1));
        xNode.setAttribute('y', (CY + 17).toFixed(1));
      }

      if (yv === undefined) yNode.style.display = 'none';
      else {
        yNode.style.display = '';
        yNode.textContent = format2(yv).replace('.00', '');
        yNode.setAttribute('x', (CX - 7).toFixed(1));
        yNode.setAttribute('y', (sy(yv) + 3.6).toFixed(1));
      }
    }

    for (const arrow of list) {
      const ref = refs.get(arrow.id);
      if (!ref) continue;
      const tip = arrow.get();
      ref.line.setAttribute('x2', sx(tip.x).toFixed(1));
      ref.line.setAttribute('y2', sy(tip.y).toFixed(1));
      // 太短就整根藏起来：marker 会在零长度线段上画出一个孤零零的三角
      const hidden = Math.hypot(tip.x, tip.y) * unit < 7;
      ref.line.style.display = hidden ? 'none' : '';
      ref.label.style.display = hidden ? 'none' : '';
      placeLabel(ref.label, tip, arrow.gap ?? 34);
      if (ref.handle) {
        ref.handle.setAttribute('transform', `translate(${sx(tip.x).toFixed(1)} ${sy(tip.y).toFixed(1)})`);
      }
    }

    const extra = options.overlay?.({
      sx,
      sy,
      unit,
      extent,
      pair,
    }) ?? [];
    for (let i = 0; i < overlay.length; i += 1) {
      const node = overlay[i];
      const item = extra[i];
      if (!node || !item) continue;
      node.setAttribute('class', `mm__overlay ${item.cls}`);
      node.setAttribute('d', item.d);
      if (item.arrow) node.setAttribute('marker-end', 'url(#mm-head-arc)');
      else node.removeAttribute('marker-end');
      node.style.display = item.visible === false || !item.d ? 'none' : '';
    }
    for (let i = extra.length; i < overlay.length; i += 1) {
      const node = overlay[i];
      if (node) node.style.display = 'none';
    }

    const focus = options.focus?.() ?? [];
    targetExtent = neededExtent([...list.map((a) => a.get()), ...focus]);
    ensureCamera();
  };

  /* ══ 交互 ══════════════════════════════════════════════ */

  const toMath = (event: PointerEvent): Vec2 | null => {
    const rect = svg.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    // preserveAspectRatio="xMidYMid meet"：内容等比缩放到框内并居中
    const scale = Math.min(rect.width / VB_W, rect.height / VB_H);
    const offX = (rect.width - VB_W * scale) / 2;
    const offY = (rect.height - VB_H * scale) / 2;
    const x = (event.clientX - rect.left - offX) / scale;
    const y = (event.clientY - rect.top - offY) / scale;
    return { x: (x - CX) / unit, y: (CY - y) / unit };
  };

  const commit = (arrow: Arrow, p: Vec2): void => {
    if (!arrow.set) return;
    const limit = arrow.limit ?? 2.4;
    const snapped = {
      x: Math.round(Math.min(limit, Math.max(-limit, p.x)) / SNAP) * SNAP,
      y: Math.round(Math.min(limit, Math.max(-limit, p.y)) / SNAP) * SNAP,
    };
    arrow.set({
      x: Object.is(snapped.x, -0) ? 0 : snapped.x,
      y: Object.is(snapped.y, -0) ? 0 : snapped.y,
    });
  };

  const applyPointer = (event: PointerEvent): void => {
    if (!dragId) return;
    const arrow = findArrow(dragId);
    if (!arrow) return;
    const p = toMath(event);
    if (!p) return;
    commit(arrow, { x: p.x + dragOffset.x, y: p.y + dragOffset.y });
    render();
    options.onChange?.();
  };

  const onPointerDown = (event: PointerEvent): void => {
    const target = event.target as Element | null;
    const role = target?.closest('[data-role]')?.getAttribute('data-role');
    if (!role) return;
    const arrow = findArrow(role);
    if (!arrow?.set) return;

    // 上一次松手后的镜头还在动：就地停住，拖动从当前视野开始
    if (cameraFrame) cancelAnimationFrame(cameraFrame);
    cameraFrame = 0;
    cameraRunning = false;

    const p = toMath(event);
    const current = arrow.get();
    // 记住按下点与端点的偏差：抓在手柄边缘时，端点不会「跳」到指针上
    dragOffset = p ? { x: current.x - p.x, y: current.y - p.y } : { x: 0, y: 0 };
    dragId = role;
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
    applyPointer(event);
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!dragId) return;
    event.preventDefault();
    applyPointer(event);
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (!dragId) return;
    dragId = null;
    if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
    // 松手才让镜头去追新的视野
    render();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    const role = (event.target as Element | null)?.closest('[data-role]')?.getAttribute('data-role');
    if (!role) return;
    const arrow = findArrow(role);
    if (!arrow?.set) return;

    const delta = event.shiftKey ? 0.5 : 0.1;
    let dx = 0;
    let dy = 0;
    if (event.key === 'ArrowLeft') dx = -delta;
    else if (event.key === 'ArrowRight') dx = delta;
    else if (event.key === 'ArrowUp') dy = delta;
    else if (event.key === 'ArrowDown') dy = -delta;
    else return;

    event.preventDefault();
    const current = arrow.get();
    commit(arrow, { x: current.x + dx, y: current.y + dy });
    render();
    options.onChange?.();
  };

  svg.addEventListener('pointerdown', onPointerDown);
  svg.addEventListener('pointermove', onPointerMove);
  svg.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('pointercancel', onPointerUp);
  svg.addEventListener('keydown', onKeyDown);

  render();

  return {
    svg,
    render,
    destroy: () => {
      if (cameraFrame) cancelAnimationFrame(cameraFrame);
      cameraFrame = 0;
      cameraRunning = false;
    },
  };
}

/**
 * 从 a 末端弯到 b 末端的弧（二次贝塞尔）。
 *
 * 控制点放在两点连线的中点、再沿远离原点的方向推出去一截：
 * 弧总是朝外鼓，不会从原点上穿过去。两点共线时（变换只是缩放），
 * 那个「远离原点」的方向恰好垂直于连线，弧看起来像一个小跳。
 */
export function arcBetween(
  ctx: OverlayCtx,
  a: Vec2,
  b: Vec2,
): { d: string; visible: boolean } {
  const ax = ctx.sx(a.x);
  const ay = ctx.sy(a.y);
  const bx = ctx.sx(b.x);
  const by = ctx.sy(b.y);
  const dist = Math.hypot(bx - ax, by - ay);
  if (dist < 16) return { d: '', visible: false };

  let nx = -(by - ay) / dist;
  let ny = (bx - ax) / dist;
  const midX = (ax + bx) / 2 - CX;
  const midY = (ay + by) / 2 - CY;
  if (nx * midX + ny * midY < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bend = Math.min(64, Math.max(20, dist * 0.24));
  const ctrlX = (ax + bx) / 2 + nx * bend;
  const ctrlY = (ay + by) / 2 + ny * bend;

  return {
    d: `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`,
    visible: true,
  };
}

/** 供调用方拼路径用：一段折线 */
export function polyline(points: readonly Vec2[], toPair: (p: Vec2) => string): string {
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${toPair(p)}`)
    .join('');
}

/** 画布外围的两栏布局容器：图 + 图例 */
export function canvasFrame(): { root: HTMLElement; frame: HTMLElement } {
  const root = h('div', { class: 'mm' });
  const frame = h('div', { class: 'mm__frame' });
  root.append(frame);
  return { root, frame };
}
