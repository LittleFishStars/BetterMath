/**
 * Stokes 定理
 *
 * 一句话：外微分在区域上的积分，等于这个形式在区域边界上的积分 ——
 *
 *   ∫_M dω = ∮_∂M ω
 *
 * 第一节「同一个 ω 的两条路」：取一个具体的区域 D 与一个具体的 1-形式
 * ω = P dx + Q dy，分别算「沿边界绕一圈」与「在区域内积分 dω」。
 * 最直觉的区域算法（每格取中心的密度）在网格很粗时差了近一半；
 * 换成 dω 的差分写法（每格拿左右、上下两条边的差），内部边两两相消，
 * 两路**严格相等** —— 连 n = 1 都分毫不差。
 *
 * 第二节「一个定理，四个特例」：牛顿–莱布尼茨、Green、Gauss、Stokes
 * 只是同一句话在不同维数、不同 M、不同 ω 下的写法。
 */
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, slider, type SliderHandle } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import type { VizContext, VizDefinition } from '../types';
import {
  DEFAULT_FORM,
  EDGE_LABELS,
  REGION,
  boundaryParts,
  boundarySum,
  exactValue,
  field,
  lineFlows,
  naiveRegionSum,
  pairedRegionSum,
  rho,
  specialCases,
  type V2,
} from './math';

/** 第一节的三幕：问题 → 笨办法 → 巧办法 */
const TIMER = timing([3.8, 5.4, 5.6]);

const REGION_W = REGION.x1 - REGION.x0;
const REGION_H = REGION.y1 - REGION.y0;

/** 默认分割数：4 格已经有内部线，第三幕的「相消」才看得见 */
const DEFAULT_N = 4;

/** 区域的四条边，逆时针：底 → 右 → 顶 → 左 */
const EDGES: readonly (readonly [V2, V2])[] = [
  [
    [REGION.x0, REGION.y0],
    [REGION.x1, REGION.y0],
  ],
  [
    [REGION.x1, REGION.y0],
    [REGION.x1, REGION.y1],
  ],
  [
    [REGION.x1, REGION.y1],
    [REGION.x0, REGION.y1],
  ],
  [
    [REGION.x0, REGION.y1],
    [REGION.x0, REGION.y0],
  ],
];

const fmt4 = (v: number): string => (Math.abs(v) < 5e-5 ? '0' : v.toFixed(4));

const fmtSigned = (v: number): string => `${v >= 0 ? '+' : '-'}${Math.abs(v).toFixed(3)}`;

/** 某个数相对精确值的差距（百分比） */
const gapRatio = (value: number, exact: number): number =>
  exact !== 0 ? Math.abs(value - exact) / Math.abs(exact) : 0;

/** 两个数之间的差距相对精确值的比例（百分比） */
const diffRatio = (a: number, b: number, exact: number): number =>
  exact !== 0 ? Math.abs(a - b) / Math.abs(exact) : 0;

export function createViz(): VizDefinition {
  // ── 第一节：同一个 ω 的两条路 ──────────────────────────────
  let plot: Plot | null = null;

  let sumBoundary: HTMLElement | null = null;
  let sumRegion: HTMLElement | null = null;
  let sumExact: HTMLElement | null = null;
  let gapValue: HTMLElement | null = null;
  let gapFill: HTMLElement | null = null;
  let regionLabel: HTMLElement | null = null;
  let coarseLabel: HTMLElement | null = null;
  let vsExactLabel: HTMLElement | null = null;
  let nSlider: SliderHandle | null = null;
  let aSlider: SliderHandle | null = null;

  /** 表单参数与网格密度 */
  const state = { a: DEFAULT_FORM.a, c: DEFAULT_FORM.c, n: DEFAULT_N };
  /** 用户动过滑杆之后就不再自动推进网格 */
  let userLocked = false;

  /**
   * 当前网格数：图形、读数、滑杆三处都读它。
   *
   * 第一幕没有网格；第二幕从 1 一步步切到用户选的 n（差距随之一路收窄）；
   * 第三幕固定不变，好让「内部边两两相消」这件事看得清楚。
   */
  const currentN = (t: number): number => {
    const { index, local } = phaseOf(t, TIMER.ends);
    if (index === 0) return 1;
    if (index === 2) return state.n;
    if (userLocked) return state.n;
    return Math.round(1 + (state.n - 1) * smoothstep(0.05, 0.85, local));
  };

  /** 第三幕换算法：每格取边上的差，而不是取中心的密度 */
  const usePairing = (t: number): boolean => phaseOf(t, TIMER.ends).index >= 2;

  // ── 第一节的画面 ──────────────────────────────────────────
  const drawRegion = (): void => {
    if (!plot) return;
    plot.rect(REGION.x0, REGION.y0, REGION_W, REGION_H, {
      fill: 'var(--bm-chart-area)',
      opacity: 0.5,
      rx: 0,
    });
    for (const [from, to] of EDGES) {
      plot.segment(from, to, { color: 'var(--bm-accent)', width: 2.4 });
    }
  };

  /** 第一幕：ω 对应的向量场 F = (P, Q) */
  const drawField = (alpha: number, form: { a: number; c: number }): void => {
    if (!plot || alpha <= 0.01) return;
    const cols = 9;
    const rows = 7;
    const samples: { x: number; y: number; mag: number }[] = [];
    let maxMag = 0;
    for (let i = 0; i < cols; i += 1) {
      for (let j = 0; j < rows; j += 1) {
        const x = -0.95 + (1.9 * i) / (cols - 1);
        const y = -0.75 + (1.5 * j) / (rows - 1);
        const f = field(x, y, form.a, form.c);
        const mag = Math.hypot(f[0], f[1]);
        samples.push({ x, y, mag });
        if (mag > maxMag) maxMag = mag;
      }
    }
    for (const s of samples) {
      if (s.mag < 1e-3) continue;
      const f = field(s.x, s.y, form.a, form.c);
      const ux = f[0] / s.mag;
      const uy = f[1] / s.mag;
      const len = 0.09 + 0.14 * (s.mag / maxMag);
      plot.arrow([s.x, s.y], [s.x + ux * len, s.y + uy * len], {
        color: 'var(--bm-chart-line)',
        width: 1.4,
        head: 5,
        opacity: 0.5 * alpha,
      });
    }
  };

  /**
   * 第二幕：把区域切成 n×n 的格子，每格按中心的密度 ρ 上色。
   *
   * 颜色深浅就是密度的大小 —— 读者能直接看见「密度在格子里并不均匀」。
   */
  const drawCells = (n: number, form: { a: number; c: number }, alpha: number): void => {
    if (!plot || alpha <= 0.01) return;
    const hx = REGION_W / n;
    const hy = REGION_H / n;
    const peak = rho(0, form.a, form.c);
    const layer = plot.layer();
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const xm = REGION.x0 + (i + 0.5) * hx;
        const density = rho(xm, form.a, form.c) / peak;
        layer.append(
          el('rect', {
            x: plot.sx(REGION.x0 + i * hx),
            y: plot.sy(REGION.y0 + (j + 1) * hy),
            width: Math.abs(plot.sx(REGION.x0 + (i + 1) * hx) - plot.sx(REGION.x0 + i * hx)),
            height: Math.abs(plot.sy(REGION.y0 + j * hy) - plot.sy(REGION.y0 + (j + 1) * hy)),
            fill: 'var(--bm-chart-fill)',
            opacity: (0.05 + 0.4 * density) * alpha,
          }),
        );
      }
    }
  };

  /** 网格线 + 笨办法的采样点（格心） */
  const drawGrid = (n: number, alpha: number, dots: number): void => {
    if (!plot || alpha <= 0.01) return;
    const hx = REGION_W / n;
    const hy = REGION_H / n;
    const layer = plot.layer();
    for (let i = 1; i < n; i += 1) {
      const x = REGION.x0 + i * hx;
      layer.append(
        el('line', {
          x1: plot.sx(x),
          y1: plot.sy(REGION.y0),
          x2: plot.sx(x),
          y2: plot.sy(REGION.y1),
          stroke: 'var(--bm-chart-divider)',
          'stroke-width': 1,
          opacity: 0.7 * alpha,
        }),
      );
    }
    for (let j = 1; j < n; j += 1) {
      const y = REGION.y0 + j * hy;
      layer.append(
        el('line', {
          x1: plot.sx(REGION.x0),
          y1: plot.sy(y),
          x2: plot.sx(REGION.x1),
          y2: plot.sy(y),
          stroke: 'var(--bm-chart-divider)',
          'stroke-width': 1,
          opacity: 0.7 * alpha,
        }),
      );
    }
    if (dots > 0.01) {
      const dotLayer = plot.layer();
      for (let i = 0; i < n; i += 1) {
        for (let j = 0; j < n; j += 1) {
          dotLayer.append(
            el('circle', {
              cx: plot.sx(REGION.x0 + (i + 0.5) * hx),
              cy: plot.sy(REGION.y0 + (j + 0.5) * hy),
              r: n > 24 ? 1.8 : 3,
              fill: 'var(--bm-chart-dot)',
              opacity: dots,
            }),
          );
        }
      }
    }
  };

  /**
   * 边界路的四段贡献，各画一支箭头（长度 ∝ 贡献大小）。
   */
  const drawBoundaryArrows = (
    n: number,
    form: { a: number; c: number },
    alpha: number,
  ): void => {
    if (!plot || alpha <= 0.01) return;
    const parts = boundaryParts(n, form, REGION);
    const peak = Math.max(...parts.map((v) => Math.abs(v)), 1e-9);
    const mids: readonly V2[] = [
      [(REGION.x0 + REGION.x1) / 2, REGION.y0],
      [REGION.x1, (REGION.y0 + REGION.y1) / 2],
      [(REGION.x0 + REGION.x1) / 2, REGION.y1],
      [REGION.x0, (REGION.y0 + REGION.y1) / 2],
    ];
    const dirs: readonly V2[] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    for (let e = 0; e < 4; e += 1) {
      const mid = mids[e];
      const dir = dirs[e];
      const len = 0.22 * (Math.abs(parts[e]) / peak);
      plot.arrow(mid, [mid[0] + dir[0] * len, mid[1] + dir[1] * len], {
        color: 'var(--bm-accent)',
        width: 2.6,
        head: 8,
        opacity: alpha,
      });
    }
  };

  /** 边上四个数：边界路其实是四条边加起来 */
  const drawEdgeLabels = (
    n: number,
    form: { a: number; c: number },
    alpha: number,
  ): void => {
    if (!plot || alpha <= 0.01) return;
    const parts = boundaryParts(n, form, REGION);
    const spots: readonly { at: V2; anchor: 'start' | 'middle' | 'end' }[] = [
      { at: [0, REGION.y0 - 0.16], anchor: 'middle' },
      { at: [REGION.x1 + 0.12, 0], anchor: 'start' },
      { at: [0, REGION.y1 + 0.16], anchor: 'middle' },
      { at: [REGION.x0 - 0.12, 0], anchor: 'end' },
    ];
    for (let e = 0; e < 4; e += 1) {
      plot.text(spots[e].at[0], spots[e].at[1], `${EDGE_LABELS[e]} ${fmtSigned(parts[e])}`, {
        anchor: spots[e].anchor,
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }
  };

  /**
   * 第三幕：把每个格子的环流拆到网格线上。
   *
   * 竖线上：左边的格子记一笔「向上」、右边的格子记一笔「向下」；
   * 横线上：上面的格子记一笔「向右」、下面的格子记一笔「向左」。
   * 内部线上两笔一样长、方向相反 —— 正好抵消；
   * 只有最外四条边留下一支箭头，那就是 ∮_∂D ω。
   */
  const drawLineFlows = (
    n: number,
    form: { a: number; c: number },
    alpha: number,
  ): void => {
    if (!plot || alpha <= 0.01) return;
    const flows = lineFlows(n, form, REGION);
    const peak = flows.reduce(
      (max, f) =>
        Math.max(max, Math.abs(f.up), Math.abs(f.down), Math.abs(f.right), Math.abs(f.left)),
      1e-9,
    );
    const hx = REGION_W / n;
    const hy = REGION_H / n;
    const midY = (REGION.y0 + REGION.y1) / 2;
    const midX = (REGION.x0 + REGION.x1) / 2;

    for (const f of flows) {
      if (f.kind === 'vertical') {
        if (Math.abs(f.up) > 1e-9) {
          const len = 0.42 * (Math.abs(f.up) / peak);
          const x = f.at - hx * 0.34;
          plot.arrow([x, midY], [x, midY + len], {
            color: 'var(--bm-chart-line)',
            width: 2,
            head: 7,
            opacity: alpha * 0.85,
          });
        }
        if (Math.abs(f.down) > 1e-9) {
          const len = 0.42 * (Math.abs(f.down) / peak);
          const x = f.at + hx * 0.34;
          plot.arrow([x, midY], [x, midY - len], {
            color: 'var(--bm-chart-line)',
            width: 2,
            head: 7,
            opacity: alpha * 0.85,
          });
        }
      } else {
        if (Math.abs(f.right) > 1e-9) {
          const len = 0.42 * (Math.abs(f.right) / peak);
          const y = f.at + hy * 0.34;
          plot.arrow([midX, y], [midX + len, y], {
            color: 'var(--bm-chart-line)',
            width: 2,
            head: 7,
            opacity: alpha * 0.85,
          });
        }
        if (Math.abs(f.left) > 1e-9) {
          const len = 0.42 * (Math.abs(f.left) / peak);
          const y = f.at - hy * 0.34;
          plot.arrow([midX, y], [midX - len, y], {
            color: 'var(--bm-chart-line)',
            width: 2,
            head: 7,
            opacity: alpha * 0.85,
          });
        }
      }
    }

    // 内部线上标一句「相消」
    const inner = flows.find((f) => !f.boundary && Math.abs(f.net) < 1e-9);
    if (inner) {
      const at = inner.kind === 'vertical' ? [inner.at, midY + 0.32] : [midX - 0.34, inner.at];
      plot.text(at[0], at[1], '内部两笔相消', {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }
  };

  const drawMain = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER.ends);
    const form = { a: state.a, c: state.c };
    const n = currentN(t);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 4, yTicks: 4 });

    // 三幕各自的淡入淡出：都在段边界上对齐，边界归前一幕
    const fieldAlpha = index === 0 ? 1 : index === 1 ? 1 - smoothstep(0, 0.16, local) : 0;
    const gridAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0, 0.16, local) : 1;
    const flowAlpha = index === 2 ? smoothstep(0.05, 0.35, local) : 0;
    const dotsAlpha = index === 1 ? gridAlpha : index === 2 ? 1 - smoothstep(0, 0.14, local) : 0;
    const fillAlpha = index === 2 ? gridAlpha * 0.4 : gridAlpha;

    drawRegion();
    drawField(fieldAlpha, form);
    drawCells(n, form, fillAlpha);
    drawGrid(n, gridAlpha, dotsAlpha);
    if (index >= 1) drawBoundaryArrows(n, form, gridAlpha);
    if (index >= 1) drawEdgeLabels(n, form, gridAlpha);
    if (index === 2) drawLineFlows(n, form, flowAlpha);

    // 区域的名字与边界的名字
    plot.text(0, 0.02, 'D', { anchor: 'middle', size: 15, color: 'var(--bm-fg-strong)' });
    plot.text(REGION.x0 - 0.1, REGION.y1 + 0.05, '∂D', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    // 第三幕补一句：四条边之外什么都没留下
    if (index === 2 && flowAlpha > 0.2) {
      plot.text(0, REGION.y0 - 0.34, '剩下的就是边界上的和', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-accent)',
      });
    }
  };

  // ── 第一节的面板 ──────────────────────────────────────────
  const updatePanel = (t: number): void => {
    const form = { a: state.a, c: state.c };
    const n = currentN(t);
    const index = phaseOf(t, TIMER.ends).index;
    const exact = exactValue(form, REGION);
    const boundary = boundarySum(n, form, REGION);
    const paired = usePairing(t);

    sumExact?.replaceChildren(document.createTextNode(fmt4(exact)));
    sumBoundary?.replaceChildren(document.createTextNode(fmt4(boundary)));

    if (index === 0) {
      sumRegion?.replaceChildren(document.createTextNode('—'));
      gapValue?.replaceChildren(document.createTextNode('—'));
      vsExactLabel?.replaceChildren(document.createTextNode('—'));
      if (gapFill) {
        gapFill.style.width = '0%';
        gapFill.classList.remove('is-tight');
      }
    } else {
      const region = paired ? pairedRegionSum(n, form, REGION) : naiveRegionSum(n, form, REGION);
      sumRegion?.replaceChildren(document.createTextNode(fmt4(region)));
      // 「两路之差」= 边界路与区域路之差 —— 这正是定理要断言的东西。
      // （区域路与精确值之差是另一回事：格心采样即使在 n=1 也有 47% 的偏差。）
      const ratio = diffRatio(region, boundary, exact);
      gapValue?.replaceChildren(document.createTextNode(`${(ratio * 100).toFixed(2)}%`));
      if (gapFill) {
        gapFill.style.width = `${Math.min(100, ratio * 200)}%`;
        gapFill.classList.toggle('is-tight', ratio < 0.005);
      }
      // 区域路离精确值还有多远：这是「笨办法」的账，与「两路之差」分开报
      const vsExact = gapRatio(region, exact);
      vsExactLabel?.replaceChildren(document.createTextNode(`${(vsExact * 100).toFixed(2)}%`));
    }

    // 区域路的名字随算法变：格心采样 → 差分配对
    regionLabel?.replaceChildren(document.createTextNode(paired ? '区域路（差分配对）' : '区域路（格心采样）'));

    // 最粗网格上的对照：同一个 n=1，两种写法差出 47% 与 0%
    if (coarseLabel) {
      const naiveGap = diffRatio(naiveRegionSum(1, form, REGION), boundarySum(1, form, REGION), exact);
      const pairedGap = diffRatio(pairedRegionSum(1, form, REGION), boundarySum(1, form, REGION), exact);
      coarseLabel.replaceChildren(
        document.createTextNode(
          `格心 ${(naiveGap * 100).toFixed(1)}% → 配对 ${(pairedGap * 100).toFixed(2)}%`,
        ),
      );
    }

    nSlider?.set(n);
    aSlider?.set(state.a);
  };

  // ── 第二节：四个特例的缩略图 ──────────────────────────────
  /** 缩略图底部的一行说明 */
  const thumbCaption = (svg: SVGSVGElement, x: number, y: number, text: string): void => {
    const node = el('text', {
      x,
      y,
      'text-anchor': 'middle',
      class: 'kit-plot__text',
      'font-size': 11,
      fill: 'var(--bm-fg-muted)',
    });
    node.textContent = text;
    svg.append(node);
  };

  /** 每个特例一张小图：只看形状，不看数字 */
  const specialThumb = (key: string, label: string): SVGSVGElement => {
    const W = 220;
    const H = 112;
    const svg = el('svg', {
      class: 'viz__plot',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': `${label}示意图`,
    });

    if (key === 'newton-leibniz') {
      // 一维区间：端点两粒点，下面是 f 的曲线与面积
      const x0 = 34;
      const x1 = W - 34;
      const baseY = 44;
      const topY = 74;
      const pts: string[] = [];
      for (let i = 0; i <= 40; i += 1) {
        const u = i / 40;
        const x = x0 + (x1 - x0) * u;
        const y = baseY + (topY - baseY) * (0.25 + 0.75 * u * u);
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
      svg.append(
        el('path', {
          d: `M ${x0} ${baseY} L ${pts.join(' L ')} L ${x1} ${baseY} Z`,
          fill: 'var(--bm-chart-area)',
        }),
      );
      svg.append(
        el('path', {
          d: `M ${pts.join(' L ')}`,
          fill: 'none',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2,
          'stroke-linecap': 'round',
        }),
      );
      svg.append(
        el('line', {
          x1: x0,
          y1: baseY,
          x2: x1,
          y2: baseY,
          stroke: 'var(--bm-chart-axis)',
          'stroke-width': 1.4,
        }),
      );
      for (const x of [x0, x1]) {
        svg.append(el('circle', { cx: x, cy: baseY, r: 4, fill: 'var(--bm-accent)' }));
      }
      thumbCaption(svg, (x0 + x1) / 2, 96, '端点之差 = 曲线下的面积');
    } else if (key === 'green') {
      // 二维区域：方框 + 一圈逆时针的边界箭头
      const cx = W / 2;
      const cy = 54;
      const r = 30;
      svg.append(
        el('rect', {
          x: cx - 40,
          y: cy - 34,
          width: 80,
          height: 68,
          rx: 6,
          fill: 'var(--bm-chart-area)',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2,
        }),
      );
      const arc: string[] = [];
      for (let i = 0; i <= 24; i += 1) {
        const th = (-Math.PI / 2) + (Math.PI * 1.35 * i) / 24;
        arc.push(`${(cx + r * Math.cos(th)).toFixed(1)},${(cy + r * Math.sin(th)).toFixed(1)}`);
      }
      svg.append(
        el('path', {
          d: `M ${arc.join(' L ')}`,
          fill: 'none',
          stroke: 'var(--bm-accent)',
          'stroke-width': 2.4,
          'stroke-linecap': 'round',
        }),
      );
      const last = arc[arc.length - 1].split(',');
      svg.append(
        el('polygon', {
          points: `${last[0]},${last[1]} ${Number(last[0]) - 9},${Number(last[1]) - 3} ${
            Number(last[0]) - 3
          },${Number(last[1]) - 9}`,
          fill: 'var(--bm-accent)',
        }),
      );
      thumbCaption(svg, cx, 100, '逆时针绕一圈 = 区域内旋度积分');
    } else if (key === 'gauss') {
      // 三维体：斜投影的长方体 + 三支朝外的箭头
      const cx = W / 2 - 6;
      const cy = 58;
      const front: readonly V2[] = [
        [cx - 34, cy - 6],
        [cx + 34, cy - 6],
        [cx + 34, cy + 44],
        [cx - 34, cy + 44],
      ];
      const back: readonly V2[] = [
        [cx - 18, cy - 22],
        [cx + 50, cy - 22],
        [cx + 50, cy + 28],
        [cx - 18, cy + 28],
      ];
      const poly = (pts: readonly V2[]): string => pts.map(([x, y]) => `${x},${y}`).join(' ');
      svg.append(
        el('polygon', {
          points: poly(front),
          fill: 'var(--bm-chart-area)',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2,
        }),
      );
      svg.append(
        el('polygon', {
          points: poly(back),
          fill: 'none',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 1.4,
          'stroke-dasharray': '4 4',
        }),
      );
      for (const i of [0, 1, 2]) {
        svg.append(
          el('line', {
            x1: front[i][0],
            y1: front[i][1],
            x2: back[i][0],
            y2: back[i][1],
            stroke: 'var(--bm-chart-line)',
            'stroke-width': 1.4,
          }),
        );
      }
      // 三支朝外的箭头：右、顶、左
      const arrows: readonly (readonly [number, number, number, number])[] = [
        [cx + 34, cy + 12, cx + 52, cy + 12],
        [cx + 8, cy - 22, cx + 8, cy - 42],
        [cx - 34, cy + 12, cx - 52, cy + 12],
      ];
      for (const [ax, ay, bx, by] of arrows) {
        svg.append(
          el('line', {
            x1: ax,
            y1: ay,
            x2: bx,
            y2: by,
            stroke: 'var(--bm-accent)',
            'stroke-width': 2.2,
            'stroke-linecap': 'round',
          }),
        );
        svg.append(
          el('circle', { cx: bx, cy: by, r: 3.2, fill: 'var(--bm-accent)' }),
        );
      }
      thumbCaption(svg, cx, 100, '朝外净流出 = 体内散度积分');
    } else {
      // 二维曲面：上半球面 + 边界圆上的箭头
      const cx = W / 2;
      const cy = 66;
      const arc: string[] = [];
      for (let i = 0; i <= 28; i += 1) {
        const th = Math.PI - (Math.PI * i) / 28;
        arc.push(`${(cx + 42 * Math.cos(th)).toFixed(1)},${(cy - 40 * Math.sin(th)).toFixed(1)}`);
      }
      svg.append(
        el('path', {
          d: `M ${arc.join(' L ')}`,
          fill: 'none',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2.4,
          'stroke-linecap': 'round',
        }),
      );
      svg.append(
        el('ellipse', {
          cx,
          cy,
          rx: 42,
          ry: 10,
          fill: 'none',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 1.4,
          'stroke-dasharray': '4 4',
        }),
      );
      // 边界圆上的箭头
      svg.append(
        el('path', {
          d: `M ${cx - 42} ${cy} A 42 10 0 0 1 ${cx + 30} ${cy - 4}`,
          fill: 'none',
          stroke: 'var(--bm-accent)',
          'stroke-width': 2.4,
          'stroke-linecap': 'round',
        }),
      );
      svg.append(
        el('polygon', {
          points: `${cx + 30},${cy - 4} ${cx + 20},${cy - 9} ${cx + 21},${cy - 1}`,
          fill: 'var(--bm-accent)',
        }),
      );
      thumbCaption(svg, cx, 100, '边界圆上的环流 = 曲面上的旋度积分');
    }

    return svg;
  };

  return lesson(
    {
      title: '同一个 ω 的两条路',
      intro: '区域上的 $d\\omega$ 的积分，和边界上的 $\\omega$ 的积分，是同一个数吗？',
      seconds: [3.8, 5.4, 5.6],
      captions: [
        '区域 $D$ 上有 1-形式 $\\omega=P\\,dx+Q\\,dy$，边界 $\\partial D$ 按逆时针定向。',
        '沿边界绕一圈得 $\\oint_{\\partial D}\\omega$；在区域内积分 $d\\omega$ 得 $\\int_D d\\omega$。用「每格取中心密度」的笨办法，粗网格下两路差了近一半。',
        '换一种写法：每格拿左右两边 $Q$ 的差、上下两边 $P$ 的差 —— 内部边两两相消，剩下的正好是边界。哪怕只有一格，两路也分毫不差。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 720,
          height: 500,
          xDomain: [-1.25, 1.25],
          yDomain: [-0.95, 0.95],
          equal: true,
        });
        // Plot 自带的 aria-label 太笼统，换成这一页的具体内容
        plot.svg.setAttribute('aria-label', '矩形区域 D 与它的边界 ∂D：网格线上的箭头表示每个格子的环流，内部边两两相消');
        drawMain(0);
      },
      mountPanel(host, ctx: VizContext) {
        card(host, {
          title: 'Stokes 定理',
          body: '区域上的外微分积分，等于这个形式在区域边界上的积分。',
          formula: '\\int_M d\\omega=\\oint_{\\partial M}\\omega',
        });

        const error = document.createElement('div');
        error.className = 'viz__error';
        error.innerHTML = `
          <div class="viz__error-row">
            <span class="viz__error-label">两路之差</span>
            <span class="viz__error-value">—</span>
          </div>
          <div class="viz__error-track"><div class="viz__error-fill"></div></div>
        `;
        host.append(error);
        gapValue = error.querySelector('.viz__error-value') as HTMLElement;
        gapFill = error.querySelector('.viz__error-fill') as HTMLElement;

        const sums = document.createElement('dl');
        sums.className = 'viz__sums';
        sums.innerHTML = `
          <div class="viz__sum">
            <dt>边界路（绕 ∂D 一圈）</dt><dd data-sum="boundary">0.0000</dd>
          </div>
          <div class="viz__sum">
            <dt data-label="region">区域路（格心采样）</dt><dd data-sum="region">0.0000</dd>
          </div>
          <div class="viz__sum viz__sum--exact">
            <dt>精确值</dt><dd data-sum="exact">0.0000</dd>
          </div>
          <div class="viz__sum">
            <dt>同样 n=1 时的差</dt><dd data-sum="coarse">—</dd>
          </div>
          <div class="viz__sum">
            <dt>区域路与精确值之差</dt><dd data-sum="vs-exact">—</dd>
          </div>
        `;
        host.append(sums);
        sumBoundary = sums.querySelector('[data-sum="boundary"]') as HTMLElement;
        sumRegion = sums.querySelector('[data-sum="region"]') as HTMLElement;
        sumExact = sums.querySelector('[data-sum="exact"]') as HTMLElement;
        coarseLabel = sums.querySelector('[data-sum="coarse"]') as HTMLElement;
        vsExactLabel = sums.querySelector('[data-sum="vs-exact"]') as HTMLElement;
        regionLabel = sums.querySelector('[data-label="region"]') as HTMLElement;

        nSlider = slider(host, {
          label: '分割数 n',
          min: 1,
          max: 16,
          step: 1,
          value: state.n,
          format: (v) => String(Math.round(v)),
          onInput: (v) => {
            state.n = Math.round(v);
            userLocked = true;
            // 第一幕没有网格：先把进度推到第二幕，拖动才看得见效果
            if (ctx.progress < TIMER.starts[1]) ctx.setProgress(TIMER.starts[1]);
            else ctx.setProgress(ctx.progress);
          },
        });

        aSlider = slider(host, {
          label: '密度陡峭度 a',
          min: 0,
          max: 4,
          step: 0.1,
          value: state.a,
          format: (v) => v.toFixed(1),
          onInput: (v) => {
            state.a = v;
            ctx.setProgress(ctx.progress);
          },
        });

        hint(
          host,
          '$\\omega=P\\,dx+Q\\,dy$ 中 $g(x)=c/(1+ax^2)$，于是 $d\\omega=\\rho\\,dx\\wedge dy$，$\\rho=2c/(1+ax^2)^2$。$a$ 越大密度越不均匀，格心采样就越靠不住。',
        );
      },
      update(t) {
        drawMain(t);
        updatePanel(t);
      },
    },
    {
      title: '一个定理，四个特例',
      intro: '牛顿–莱布尼茨、Green、Gauss、Stokes —— 同一句话，只是 $M$ 的维数与 $\\omega$ 不同。',
      captions: [
        '维数不同、区域不同、$\\omega$ 不同，但两路始终相等 —— 这就是 Stokes 定理。',
      ],
      columns: 1,
      mountFigure(host) {
        const grid = document.createElement('div');
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))';
        grid.style.gap = 'var(--bm-space-3)';
        host.append(grid);

        for (const item of specialCases(64)) {
          const box = document.createElement('div');
          box.className = 'kit-card';
          box.style.gap = '0.5rem';

          const thumb = specialThumb(item.key, item.name);
          box.append(thumb);

          const title = document.createElement('h3');
          title.className = 'kit-card__title';
          title.textContent = `${item.name} · ${item.dim}`;
          box.append(title);

          const body = document.createElement('p');
          body.className = 'kit-card__body';
          const bodyText = `区域 $${item.region}$；两路都等于 $${item.valueLabel}$`;
          body.innerHTML = renderMathText(bodyText);
          // KaTeX 是按需加载的：到货后补渲染一次（见 AGENTS.md §10.18）
          void preloadMath().then(() => {
            body.innerHTML = renderMathText(bodyText);
          });
          box.append(body);

          // ω 与 dω：每一栏把「形式是什么、外微分是什么」写清楚
          const form = document.createElement('div');
          form.className = 'kit-card__formula';
          const formText = `${item.omega}\n${item.domega}`;
          form.textContent = formText;
          box.append(form);
          void preloadMath().then(() => {
            form.innerHTML = renderMathBlock(`${item.omega}\\qquad ${item.domega}`);
          });

          grid.append(box);
        }
      },
      mountPanel(host) {
        card(host, {
          title: 'Stokes 定理',
          body: '沿边界绕一圈的积分，等于在区域内部对 $d\\omega$ 的积分。换区域、换维数、换 $\\omega$，这句话都不变。',
          formula: '\\int_M d\\omega=\\oint_{\\partial M}\\omega',
        });

        const sums = document.createElement('dl');
        sums.className = 'viz__sums';
        const rows: readonly [string, string][] = specialCases(64).map((item) => [
          item.name,
          item.valueLabel,
        ]);
        sums.innerHTML = rows
          .map(
            ([name, value]) =>
              `<div class="viz__sum"><dt>${name}</dt><dd data-tex="${value}">${value}</dd></div>`,
          )
          .join('');
        // 值里含 $\pi$ 之类的 TeX：KaTeX 到货后补渲染（见 AGENTS.md §10.18）
        void preloadMath().then(() => {
          for (const cell of sums.querySelectorAll<HTMLElement>('dd[data-tex]')) {
            cell.innerHTML = renderMathText(`$${cell.dataset.tex ?? ''}$`);
          }
        });
        host.append(sums);

        const cases = specialCases(64);
        const maxDiff = cases.reduce((max, item) => Math.max(max, item.difference), 0);
        hint(
          host,
          `四个特例里两路的最大偏差是 ${maxDiff.toExponential(1)} —— 纯浮点误差。`,
        );
      },
      update() {
        // 第二节没有时间轴：四张对照表一次摆清楚
      },
    },
  );
}
