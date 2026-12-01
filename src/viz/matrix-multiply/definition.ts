/**
 * 矩阵乘法
 *
 * 这一页**没有时间轴**（segments 传空数组）：它要读者自己拖着看。
 * 一屏两栏，左边的图就是右边那条式子的几何版本：
 *
 *   ① 原坐标系（浅灰网格）+ 一个原向量 v
 *   ② 两个基向量 b₁、b₂ —— 它们就是 A 的两列，可以 drag
 *   ③ 叠在原坐标系之上的新网格：整张整数网格在 A 下的像
 *   ④ 变换后的向量 v′ = A v，以及从 v 末端弯到 v′ 末端的那道弧
 *
 * 之所以把「新网格」画成一整套斜网格，而不是只画两根歪箭头：
 * 矩阵乘法最容易讲错的地方在于「坐标变了」。实际上 A 把 v 送到
 * x·b₁ + y·b₂ —— 在新网格里，v′ 的坐标**还是** (x, y)，变的是网格。
 * 图上那条虚线平行四边形就是这句话：它在新网格里正好是 (x,y) 那一格。
 *
 * 视野会随变换后的位置自动拉远（带一点平滑），否则把基向量拖大一点，
 * v′ 就飞出画面了，看起来像坏了。缩放只依赖「视野半宽」，与窗口尺寸无关，
 * 所以拖动窗口时 SVG 自己等比缩放，不用重建任何布局。
 */
import { el, h } from '../svg';
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import type { VizContext, VizPart } from '../types';
import {
  applyMatrix,
  clampVec,
  clipToRect,
  determinant,
  format2,
  matFromColumns,
  snapVec,
  tex2,
  type Mat2,
  type Vec2,
} from './math';

/* ══ 画面几何 ══════════════════════════════════════════════
   viewBox 里画一个正方形绘图区，四周留出刻度与轴标签的位置。
   换算只依赖「视野半宽」，跟窗口尺寸无关 —— 窗口缩放交给 SVG 等比缩放，
   所以没有 ResizeObserver，也没有第二套取景参数。 */

/**
 * viewBox 就是卡片本身：底板铺满整个 viewBox，SVG 的盒子 = 卡片的边缘，
 * 上面的说明行与下面的图例才能和卡片共用同一条左边缘。
 *
 * 这里用 1.46:1 的长方形，而不是正方形 + `max-height` 收边：
 * 一旦设了 max-height，preserveAspectRatio 就会把内容缩到框内居中，
 * 卡片左右各空出一条 —— 在宽屏上整块会显得往右跑了。
 * 改成「按宽度铺满、网格铺到卡片边缘」，横向可见的范围自然比纵向宽，
 * 这对坐标图来说是常态（黎曼和那张 720×420 也是这个路数）。
 */
const VB_W = 940;
const VB_H = 644;
/** 网格铺满卡片内部，只留一圈边（比圆角半径稍大，圆角切不到网格） */
const GRID_INSET = 14;
/** 原点在 viewBox 里的位置（正中央，上下左右对称） */
const CX = VB_W / 2;
const CY = VB_H / 2;
/** 可见范围（viewBox 像素） */
const X_HALF = CX - GRID_INSET;
const Y_HALF = CY - GRID_INSET;
/** 横向能看到多少单位 = 纵向 × 这个比例 */
const X_RATIO = X_HALF / Y_HALF;

/** 视野半宽的下限：这个尺寸下 1 个单位 ≈ 85px，网格疏密刚好 */
const MIN_EXTENT = 3.2;
/** 变换后的点要留在画面里：先加一点边距，再整体放大一点 */
const FIT_MARGIN = 0.28;
const FIT_RATIO = 1.04;

/** 三个端点各自的可拖范围（分量） */
const V_LIMIT = 2.4;
const B_LIMIT = 2.2;
/** 拖动吸附步长：0.05 在屏幕上只有几像素，手感仍是连续的 */
const SNAP = 0.05;

/** |det A| 低于它就算两个基向量几乎共线，新网格不再绘制 */
const DET_MIN = 0.08;
/** 新网格每族最多画到第几条（超出的由裁剪丢掉，几乎不花钱） */
const GRID_K = 60;
/** 刻度文字的池子大小（视野最远时每个方向约 16 个） */
const MAX_TICK_LABELS = 22;

const DEFAULT_V: Vec2 = { x: 1.7, y: 0.35 };
const DEFAULT_B1: Vec2 = { x: 0.9, y: 0.55 };
const DEFAULT_B2: Vec2 = { x: -0.75, y: 0.85 };

type DragRole = 'v' | 'b1' | 'b2';

interface FigureRefs {
  svg: SVGSVGElement;
  baseGrid: SVGPathElement;
  newGrid: SVGPathElement;
  para: SVGPathElement;
  ticks: SVGPathElement;
  arc: SVGPathElement;
  vLine: SVGLineElement;
  b1Line: SVGLineElement;
  b2Line: SVGLineElement;
  vpLine: SVGLineElement;
  labelV: SVGTextElement;
  labelB1: SVGTextElement;
  labelB2: SVGTextElement;
  labelVp: SVGTextElement;
  handleV: SVGGElement;
  handleB1: SVGGElement;
  handleB2: SVGGElement;
  xTickLabels: SVGTextElement[];
  yTickLabels: SVGTextElement[];
}

/** 减法不能只依赖系统的「减少动态效果」——rAF 是我们自己写的 */
function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function createMatrixMultiplyViz(): VizPart {
  /* ── 状态：三个端点 + 视野 ── */
  let v: Vec2 = { ...DEFAULT_V };
  let b1: Vec2 = { ...DEFAULT_B1 };
  let b2: Vec2 = { ...DEFAULT_B2 };

  /** 当前视野半宽与它的目标值：拖动时目标会跳，实际值平滑追上去 */
  let extent = MIN_EXTENT;
  let targetExtent = MIN_EXTENT;
  let cameraFrame = 0;
  let cameraRunning = false;
  let cameraAt = 0;

  /** 每单位多少 viewBox 像素（render 里按 extent 重算） */
  let unit = Y_HALF / MIN_EXTENT;

  let fig: FigureRefs | null = null;
  let numFormula: HTMLElement | null = null;
  let detRow: HTMLElement | null = null;
  let mathFrame = 0;
  let lastMathKey = '';
  /** 盯着 KaTeX 内容盒的尺寸：字体迟到或窗口缩放后要重新摆列标签 */
  let labelObserver: ResizeObserver | null = null;

  /** 正在拖哪个端点；null = 没在拖（视野据此决定要不要跟） */
  let dragRole: DragRole | null = null;

  /** 图例里带公式的那几条：KaTeX 到货后要整体重渲染一次 */
  const legendItems: Array<{ label: HTMLElement; text: string }> = [];
  let hintEl: HTMLElement | null = null;

  const HINT_TEXT = '拖动圆点改变向量与基向量；圆点聚焦后也能用方向键微调。';

  const sx = (x: number): number => CX + x * unit;
  const sy = (y: number): number => CY - y * unit;
  const pair = (p: Vec2): string => `${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`;

  /* ══ 图元构建 ══════════════════════════════════════════ */

  const makeHandle = (role: DragRole, dotClass: string, label: string): SVGGElement => {
    const g = el('g', {
      class: `mm__handle mm__handle--${role}`,
      'data-role': role,
      transform: `translate(${CX} ${CY})`,
    });
    // tabindex 放在 <g> 上：SVG 元素同样能聚焦，方向键才有落点
    g.setAttribute('tabindex', '0');
    g.setAttribute('aria-label', label);
    g.append(
      el('circle', { class: 'mm__halo', r: 20 }),
      el('circle', { class: 'mm__ring', r: 13 }),
      el('circle', { class: `mm__dot ${dotClass}`, r: 6.5 }),
    );
    return g;
  };

  const buildFigure = (): FigureRefs => {
    const svg = el('svg', {
      class: 'mm__plot',
      viewBox: `0 0 ${VB_W} ${VB_H}`,
      role: 'img',
      'aria-label':
        '矩阵乘法示意：原向量 v、两个基向量 b₁ 与 b₂、被 A 拉过的新网格，以及变换后的向量 v′',
    });
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    // 箭头头部。marker 不继承描边色，所以四种颜色各定义一个。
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
    addMarker('mm-head-v', 'mm__head mm__head--v');
    addMarker('mm-head-b', 'mm__head mm__head--b');
    addMarker('mm-head-vp', 'mm__head mm__head--vp');
    addMarker('mm-head-arc', 'mm__head mm__head--arc');

    // 底板 = 整张 viewBox：卡片的边缘就是 SVG 的边缘
    const plate = el('rect', {
      class: 'mm__plate',
      x: 0,
      y: 0,
      width: VB_W,
      height: VB_H,
      rx: 18,
    });

    const baseGrid = el('path', { class: 'mm__grid' });
    const newGrid = el('path', { class: 'mm__grid mm__grid--new' });
    const para = el('path', { class: 'mm__para' });
    const ticks = el('path', { class: 'mm__ticks' });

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

    const zero = el('text', { class: 'mm__tick-label', 'text-anchor': 'end', x: CX - 7, y: CY + 17 });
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

    const arc = el('path', { class: 'mm__arc', 'marker-end': 'url(#mm-head-arc)' });

    const vLine = el('line', {
      class: 'mm__arrow mm__arrow--v',
      x1: CX,
      y1: CY,
      x2: CX,
      y2: CY,
      'marker-end': 'url(#mm-head-v)',
    });
    const b1Line = el('line', {
      class: 'mm__arrow mm__arrow--b',
      x1: CX,
      y1: CY,
      x2: CX,
      y2: CY,
      'marker-end': 'url(#mm-head-b)',
    });
    const b2Line = el('line', {
      class: 'mm__arrow mm__arrow--b',
      x1: CX,
      y1: CY,
      x2: CX,
      y2: CY,
      'marker-end': 'url(#mm-head-b)',
    });
    const vpLine = el('line', {
      class: 'mm__arrow mm__arrow--vp',
      x1: CX,
      y1: CY,
      x2: CX,
      y2: CY,
      'marker-end': 'url(#mm-head-vp)',
    });

    const handleV = makeHandle('v', 'mm__dot--v', '向量 v 的终点：可拖动，或用方向键移动');
    const handleB1 = makeHandle('b1', 'mm__dot--b', '基向量 b₁ 的终点：可拖动，或用方向键移动');
    const handleB2 = makeHandle('b2', 'mm__dot--b', '基向量 b₂ 的终点：可拖动，或用方向键移动');

    const labelV = el('text', { class: 'mm__label mm__label--v' });
    labelV.textContent = 'v';
    const labelB1 = el('text', { class: 'mm__label mm__label--b' });
    labelB1.textContent = 'b₁';
    const labelB2 = el('text', { class: 'mm__label mm__label--b' });
    labelB2.textContent = 'b₂';
    const labelVp = el('text', { class: 'mm__label mm__label--vp' });
    labelVp.textContent = 'v′';

    svg.append(
      defs,
      plate,
      baseGrid,
      newGrid,
      para,
      ticks,
      axisX,
      axisY,
      zero,
      ...xTickLabels,
      ...yTickLabels,
      axisLabelX,
      axisLabelY,
      arc,
      vLine,
      b1Line,
      b2Line,
      vpLine,
      handleV,
      handleB1,
      handleB2,
      labelV,
      labelB1,
      labelB2,
      labelVp,
    );

    return {
      svg,
      baseGrid,
      newGrid,
      para,
      ticks,
      arc,
      vLine,
      b1Line,
      b2Line,
      vpLine,
      labelV,
      labelB1,
      labelB2,
      labelVp,
      handleV,
      handleB1,
      handleB2,
      xTickLabels,
      yTickLabels,
    };
  };

  /* ══ 路径生成 ══════════════════════════════════════════ */

  /** 原网格：整数刻度上的竖线与横线，铺满整张卡片 */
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

  /**
   * 新网格：原网格每条整数线在 A 下的像，逐条裁剪到可见矩形。
   *
   * 竖线 x = k 的像是「过 k·b₁、方向 b₂」的直线；
   * 横线 y = k 的像是「过 k·b₂、方向 b₁」的直线。
   * 全部塞进同一个 <path>：既省节点，重叠处也不会因为半透明而叠深。
   */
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

  /** 新网格里的那一格：O → x·b₁ → v′ ← y·b₂ ← O */
  const paraPath = (): string => {
    const origin = pair({ x: 0, y: 0 });
    const c1 = pair({ x: b1.x * v.x, y: b1.y * v.x });
    const c2 = pair({ x: b2.x * v.y, y: b2.y * v.y });
    const tip = pair(applyMatrix(matFromColumns(b1, b2), v));
    return `M${origin}L${c1}L${tip}M${origin}L${c2}L${tip}`;
  };

  /** 刻度线：只画带数字的那些位置，免得细线糊成一片 */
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

  /** 刻度间隔：保证屏幕上相邻数字至少隔开 ~30px */
  const tickStep = (): number => {
    if (unit >= 30) return 1;
    if (unit >= 15) return 2;
    if (unit >= 7) return 5;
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

  /**
   * 从 a 的末端弯到 b 的末端的那道弧。
   *
   * 用二次贝塞尔：控制点放在两点连线的中点、再沿远离原点的方向推出去一截。
   * 这样弧总是朝外鼓，不会从原点上穿过去；两点共线时（A 只是缩放）
   * 那个「远离原点」的方向恰好垂直于连线，弧看起来像一个小跳。
   */
  const arcPath = (a: Vec2, b: Vec2): { d: string; visible: boolean } => {
    const ax = sx(a.x);
    const ay = sy(a.y);
    const bx = sx(b.x);
    const by = sy(b.y);
    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.hypot(dx, dy);
    if (dist < 16) return { d: '', visible: false };

    let nx = -dy / dist;
    let ny = dx / dist;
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
  };

  /** 标签放在箭头末端外侧一点，并按朝向选对齐方式 */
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

  const setArrow = (line: SVGLineElement, tip: Vec2): void => {
    line.setAttribute('x2', sx(tip.x).toFixed(1));
    line.setAttribute('y2', sy(tip.y).toFixed(1));
    // 太短就整根藏起来：marker 会在零长度线段上画出一个孤零零的三角
    line.style.display = Math.hypot(tip.x, tip.y) * unit < 7 ? 'none' : '';
  };

  /* ══ 视野：变换后的点跑远时把镜头拉远 ══════════════════ */

  const neededExtent = (spots: readonly Vec2[]): number => {
    let e = MIN_EXTENT;
    for (const p of spots) {
      e = Math.max(
        e,
        // 纵向：直接用 y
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
    // 所以拖动期间视野不动（手感就是 1:1 跟手），松手后再平滑地把镜头拉开。
    if (dragRole || cameraRunning || Math.abs(targetExtent - extent) <= 0.0015) return;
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

  /* ══ 主渲染 ════════════════════════════════════════════ */

  const render = (): void => {
    const f = fig;
    if (!f) return;

    unit = Y_HALF / extent;
    const m = matFromColumns(b1, b2);
    const vp = applyMatrix(m, v);
    const det = determinant(m);
    const step = tickStep();

    f.baseGrid.setAttribute('d', baseGridPath(extent));
    f.newGrid.setAttribute('d', Math.abs(det) < DET_MIN ? '' : newGridPath(m, extent));
    f.para.setAttribute('d', Math.abs(det) < DET_MIN ? '' : paraPath());
    f.ticks.setAttribute('d', tickPath(extent, step));

    // 刻度数字：池子按位置的顺序填，多出来的隐藏。
    // 横向可见范围比纵向宽，两边的刻度值互不相同，所以分开算。
    const xValues = tickValues(extent * X_RATIO, step);
    const yValues = tickValues(extent, step);
    for (let i = 0; i < MAX_TICK_LABELS; i += 1) {
      const xv = xValues[i];
      const yv = yValues[i];
      const xNode = f.xTickLabels[i];
      const yNode = f.yTickLabels[i];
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

    setArrow(f.vLine, v);
    setArrow(f.b1Line, b1);
    setArrow(f.b2Line, b2);
    setArrow(f.vpLine, vp);

    const arc = arcPath(v, vp);
    f.arc.setAttribute('d', arc.d);
    f.arc.style.display = arc.visible ? '' : 'none';

    const move = (g: SVGGElement, p: Vec2): void => {
      g.setAttribute('transform', `translate(${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)})`);
    };
    move(f.handleV, v);
    move(f.handleB1, b1);
    move(f.handleB2, b2);

    // 光晕半径 20，标签要比它更靠外，否则会压在圆点上
    placeLabel(f.labelV, v, 34);
    placeLabel(f.labelB1, b1, 34);
    placeLabel(f.labelB2, b2, 34);
    placeLabel(f.labelVp, vp, 21);

    targetExtent = neededExtent([v, b1, b2, vp]);
    ensureCamera();

    scheduleMath();
  };

  /* ══ 右栏：式子与解释 ══════════════════════════════════ */

  // 不写左边的 [x' y']ᵀ：238px 的面板放不下三个矩阵，
  // 结果就是哪一列是 v′ —— 式子那块已经交代过。
  //
  // 数值式子只放数字：列名下标的定位交给 KaTeX 自己排完后的几何
  // （见 placeColLabels）。试过在矩阵里塞一行 \scriptstyle 标签：
  //   · 方括号会把它一起括进去；
  //   · \scriptstyle 只作用于当前单元格，第二个标签会掉回正文字号。
  const numericTex = (m: Mat2, vp: Vec2): string =>
    `\\begin{bmatrix}${tex2(m.a)}&${tex2(m.c)}\\\\${tex2(m.b)}&${tex2(m.d)}\\end{bmatrix}` +
    `\\begin{bmatrix}${tex2(v.x)}\\\\${tex2(v.y)}\\end{bmatrix}` +
    '=' +
    `\\begin{bmatrix}${tex2(vp.x)}\\\\${tex2(vp.y)}\\end{bmatrix}`;

  /**
   * 把「这一列是哪个向量」写到矩阵外面。
   *
   * 位置不是手算的：KaTeX 把 array 渲染成一列一个 `.col-align-c`，
   * 量它们的盒子中心就是每列的居中位置；纵向则取数字单元的视觉底边。
   * 这样数字位数变了、字体换了，标签都还在原来的列下面。
   * 万一 KaTeX 的内部结构变了（找不到这些节点），就不画 —— 宁可少一层注解。
   */
  const placeColLabels = (): void => {
    const host = numFormula;
    if (!host) return;
    for (const node of [...host.querySelectorAll('.mm__col-label')]) node.remove();

    const tables = [...host.querySelectorAll('.mtable')];
    const cells = [...host.querySelectorAll('.mtable .mord')];
    if (tables.length < 3 || cells.length === 0) return;

    const box = host.getBoundingClientRect();
    const centerX = (rect: DOMRect): number => rect.left - box.left + host.scrollLeft + rect.width / 2;
    const bottomY = (rect: DOMRect): number => rect.bottom - box.top + host.scrollTop;

    // 纵向锚点取「最靠下的图元」：数字单元的底边，以及被拉长的方括号 ——
    // 括号的盒底比数字低两三像素，只按数字算的话标签会贴着括号下沿
    let contentBottom = 0;
    for (const cell of cells) {
      contentBottom = Math.max(contentBottom, bottomY(cell.getBoundingClientRect()));
    }
    for (const delim of host.querySelectorAll('.delimsizing')) {
      contentBottom = Math.max(contentBottom, bottomY(delim.getBoundingClientRect()));
    }

    const items: Array<{ text: string; cls: string; x: number }> = [];
    const columns = [...tables[0].querySelectorAll(':scope > .col-align-c')];
    columns.forEach((col, index) => {
      items.push({
        text: index === 0 ? 'b₁' : 'b₂',
        cls: 'mm__col-label--b',
        x: centerX(col.getBoundingClientRect()),
      });
    });
    const vTable = tables[1];
    const vpTable = tables[2];
    if (vTable) {
      items.push({ text: 'v', cls: 'mm__col-label--v', x: centerX(vTable.getBoundingClientRect()) });
    }
    if (vpTable) {
      items.push({ text: 'v′', cls: 'mm__col-label--vp', x: centerX(vpTable.getBoundingClientRect()) });
    }

    const top = contentBottom + 3;
    for (const item of items) {
      const node = h('span', { class: `mm__col-label ${item.cls}` });
      node.textContent = item.text;
      node.style.left = `${item.x.toFixed(1)}px`;
      node.style.top = `${top.toFixed(1)}px`;
      host.append(node);
    }
  };

  const watchContent = (): void => {
    if (!labelObserver || !numFormula) return;
    labelObserver.disconnect();
    const content = numFormula.querySelector('.katex-html');
    if (content) labelObserver.observe(content);
  };

  const detMarkup = (det: number): string => {
    const flat = Math.abs(det) < DET_MIN;
    const tex = flat ? '\\det A \\approx 0' : `\\det A = ${tex2(det)}`;
    const note = flat
      ? '两个基向量几乎共线：新网格被压扁，$A$ 不可逆'
      : det < 0
        ? `格子面积放大 ${Math.abs(det).toFixed(2)} 倍，方向翻转`
        : `格子面积放大 ${det.toFixed(2)} 倍`;
    return (
      `<span class="mm__det-tex">${renderMathText(`$${tex}$`)}</span>` +
      `<span class="mm__det-note">${renderMathText(note)}</span>`
    );
  };

  const syncPanel = (): void => {
    if (!numFormula || !detRow) return;
    const m = matFromColumns(b1, b2);
    const vp = applyMatrix(m, v);
    const key = [
      m.a.toFixed(2),
      m.b.toFixed(2),
      m.c.toFixed(2),
      m.d.toFixed(2),
      v.x.toFixed(2),
      v.y.toFixed(2),
    ].join('|');
    if (key === lastMathKey) return;
    lastMathKey = key;
    numFormula.innerHTML = renderMathBlock(numericTex(m, vp));
    detRow.innerHTML = detMarkup(determinant(m));
    placeColLabels();
    watchContent();
  };

  /** 拖动时每帧最多重排一次公式：KaTeX 不便宜，而一帧里可能被推好几次 */
  const scheduleMath = (): void => {
    if (mathFrame || !numFormula) return;
    mathFrame = requestAnimationFrame(() => {
      mathFrame = 0;
      syncPanel();
    });
  };

  /* ══ 交互 ══════════════════════════════════════════════ */

  let dragOffset: Vec2 = { x: 0, y: 0 };

  const toMath = (event: PointerEvent): Vec2 | null => {
    const f = fig;
    if (!f) return null;
    const rect = f.svg.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    // preserveAspectRatio="xMidYMid meet"：内容等比缩放到框内并居中，
    // 所以要先算缩放比，再扣掉两侧的留白
    const scale = Math.min(rect.width / VB_W, rect.height / VB_H);
    const offX = (rect.width - VB_W * scale) / 2;
    const offY = (rect.height - VB_H * scale) / 2;
    const x = (event.clientX - rect.left - offX) / scale;
    const y = (event.clientY - rect.top - offY) / scale;
    return { x: (x - CX) / unit, y: (CY - y) / unit };
  };

  const stateOf = (role: DragRole): Vec2 => (role === 'v' ? v : role === 'b1' ? b1 : b2);

  const moveRole = (role: DragRole, next: Vec2): void => {
    if (role === 'v') v = next;
    else if (role === 'b1') b1 = next;
    else b2 = next;
  };

  const applyPointer = (event: PointerEvent): void => {
    if (!dragRole) return;
    const p = toMath(event);
    if (!p) return;
    const role = dragRole;
    const limit = role === 'v' ? V_LIMIT : B_LIMIT;
    const raw = { x: p.x + dragOffset.x, y: p.y + dragOffset.y };
    moveRole(role, snapVec(clampVec(raw, limit), SNAP));
    render();
  };

  const onPointerDown = (event: PointerEvent): void => {
    const target = event.target as Element | null;
    const handle = target?.closest('[data-role]');
    const role = handle?.getAttribute('data-role');
    if (role !== 'v' && role !== 'b1' && role !== 'b2') return;

    // 上一次松手后的镜头还在动：就地停住，拖动从当前视野开始
    if (cameraFrame) cancelAnimationFrame(cameraFrame);
    cameraFrame = 0;
    cameraRunning = false;

    const p = toMath(event);
    const current = stateOf(role);
    // 记住按下点与端点的偏差：抓在手柄边缘时，端点不会「跳」到指针上
    dragOffset = p ? { x: current.x - p.x, y: current.y - p.y } : { x: 0, y: 0 };
    dragRole = role;
    if (fig) fig.svg.setPointerCapture(event.pointerId);
    event.preventDefault();
    // 不在这里抢焦点：鼠标拖完会留下 focus-visible 的虚线圈，
    // 看上去像「手柄没松开」。键盘用户 Tab 过来一样能调。
    applyPointer(event);
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!dragRole) return;
    event.preventDefault();
    applyPointer(event);
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (!dragRole) return;
    dragRole = null;
    if (fig?.svg.hasPointerCapture(event.pointerId)) {
      fig.svg.releasePointerCapture(event.pointerId);
    }
    // 松手才让镜头去追新的视野
    render();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    const role = (event.target as Element | null)?.getAttribute('data-role');
    if (role !== 'v' && role !== 'b1' && role !== 'b2') return;

    const delta = event.shiftKey ? 0.5 : 0.1;
    let dx = 0;
    let dy = 0;
    if (event.key === 'ArrowLeft') dx = -delta;
    else if (event.key === 'ArrowRight') dx = delta;
    else if (event.key === 'ArrowUp') dy = delta;
    else if (event.key === 'ArrowDown') dy = -delta;
    else return;

    event.preventDefault();
    const limit = role === 'v' ? V_LIMIT : B_LIMIT;
    const current = stateOf(role);
    moveRole(role, snapVec(clampVec({ x: current.x + dx, y: current.y + dy }, limit), SNAP));
    render();
  };

  /* ══ 对外接口 ══════════════════════════════════════════ */

  return {
    // 空数组 = 没有时间轴：外壳不建进度条与播放控件，
    // 挂载后只渲染一次，之后全部由拖拽与键盘驱动
    segments: [],
    keyframes: [],

    mountFigure(host: HTMLElement, _ctx: VizContext): () => void {
      const root = h('div', { class: 'mm' });

      const hint = h('p', { class: 'mm__hint' });
      hint.innerHTML = renderMathText(HINT_TEXT);
      hintEl = hint;

      const built = buildFigure();
      fig = built;

      // 图例：四种笔触各自代表什么，图上就不必再堆标注
      const legend = h('div', { class: 'mm__legend' });
      const legendText: Array<[string, string]> = [
        ['mm__swatch--grid', '原网格'],
        ['mm__swatch--newgrid', '新网格 $A\\cdot$（原网格）'],
        ['mm__swatch--basis', '基向量 $\\mathbf b_1,\\mathbf b_2$'],
        ['mm__swatch--vec', "原向量 $\\mathbf v$ → 变换后 $\\mathbf v'$"],
      ];
      for (const [cls, text] of legendText) {
        const item = h('span', { class: 'mm__legend-item' });
        const swatch = h('i', { class: `mm__swatch ${cls}` });
        const label = h('span');
        label.innerHTML = renderMathText(text);
        item.append(swatch, label);
        legend.append(item);
        legendItems.push({ label, text });
      }

      root.append(hint, built.svg, legend);
      host.append(root);

      if (typeof ResizeObserver !== 'undefined') {
        labelObserver = new ResizeObserver(() => placeColLabels());
      }

      built.svg.addEventListener('pointerdown', onPointerDown);
      built.svg.addEventListener('pointermove', onPointerMove);
      built.svg.addEventListener('pointerup', onPointerUp);
      built.svg.addEventListener('pointercancel', onPointerUp);
      for (const g of [built.handleV, built.handleB1, built.handleB2]) {
        g.addEventListener('keydown', onKeyDown);
        // 少数浏览器要显式声明才肯把焦点给 SVG 元素
        g.setAttribute('focusable', 'true');
      }

      render();

      return () => {
        if (cameraFrame) cancelAnimationFrame(cameraFrame);
        cameraFrame = 0;
        cameraRunning = false;
        if (mathFrame) cancelAnimationFrame(mathFrame);
        mathFrame = 0;
        labelObserver?.disconnect();
        labelObserver = null;
        fig = null;
      };
    },

    mountPanel(host: HTMLElement, ctx: VizContext): void {
      // 第二栏 = 右侧面板：式子 + 解释。图占左侧大头
      ctx.setPanelColumns(1);

      const panel = h('div', { class: 'mm__panel' });
      // 外壳给 .viz__panel 挂了 aria-live="polite"，而这里的公式每拖一帧就重排一次 ——
      // 不关掉的话读屏软件会一直念数字。要播报的是说明文字，那块仍然开着。
      panel.setAttribute('aria-live', 'off');

      // ① 式子（符号形式，只渲染一次）
      const blockA = h('div', { class: 'mm__block' });
      const labelA = h('p', { class: 'mm__label' });
      labelA.textContent = '式子';
      const formulaA = h('div', { class: 'mm__formula' });
      const noteA = h('p', { class: 'mm__note' });
      blockA.append(labelA, formulaA, noteA);

      // ② 把当前图形里的数代进去（随拖动更新）
      const blockB = h('div', { class: 'mm__block' });
      const labelB = h('p', { class: 'mm__label' });
      const labelBTex = "$\\mathbf v'$ 的当前数值";
      labelB.innerHTML = renderMathText(labelBTex);
      const formulaB = h('div', { class: 'mm__formula mm__formula--labeled' });
      blockB.append(labelB, formulaB);

      // ③ 要点、面积倍率、重置
      const keyNote = h('p', { class: 'mm__note mm__note--key' });
      const det = h('div', { class: 'mm__det' });
      const reset = h('button', { class: 'mm__reset', type: 'button' });
      reset.textContent = '重置';

      panel.append(blockA, blockB, keyNote, det, reset);
      host.append(panel);
      numFormula = formulaB;
      detRow = det;

      const TEX_MAIN = "\\mathbf v'=A\\mathbf v=x\\,\\mathbf b_1+y\\,\\mathbf b_2";
      const NOTE_A =
        '$A$ 的两列，就是两个基向量被送到的位置 —— 拖动 $\\mathbf b_1,\\mathbf b_2$ 就是在改 $A$。';
      const NOTE_KEY =
        "所以 $\\mathbf v'$ 在新网格里的坐标，仍然是 $(x,y)$：被 $A$ 拉过的是网格，不是坐标。";

      formulaA.innerHTML = renderMathBlock(TEX_MAIN);
      noteA.innerHTML = renderMathText(NOTE_A);
      keyNote.innerHTML = renderMathText(NOTE_KEY);

      reset.addEventListener('click', () => {
        v = { ...DEFAULT_V };
        b1 = { ...DEFAULT_B1 };
        b2 = { ...DEFAULT_B2 };
        lastMathKey = '';
        render();
        syncPanel();
      });

      // KaTeX 是按需异步加载的：挂载这一刻通常还没到货，公式先显示等宽原文。
      // 到货后**只补渲染一次** —— 公式不随拖动变结构，变的只是下面那块同步的。
      void preloadMath().then(() => {
        formulaA.innerHTML = renderMathBlock(TEX_MAIN);
        noteA.innerHTML = renderMathText(NOTE_A);
        keyNote.innerHTML = renderMathText(NOTE_KEY);
        if (hintEl) hintEl.innerHTML = renderMathText(HINT_TEXT);
        labelB.innerHTML = renderMathText(labelBTex);
        for (const item of legendItems) item.label.innerHTML = renderMathText(item.text);
        lastMathKey = '';
        syncPanel();
      });

      syncPanel();
    },

    update(_t: number): void {
      // 没有时间轴：状态变化全部由拖拽与键盘驱动
      render();
    },

    caption(): string {
      return '拖动三个圆点：两个基向量确定了矩阵 $A$，向量 $\\mathbf v$ 被送到 $A\\mathbf v$。';
    },
  };
}
