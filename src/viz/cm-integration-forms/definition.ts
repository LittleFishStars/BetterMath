/**
 * 外微分式的积分
 *
 * 一句话：流形上没有坐标，形式没法直接积分；用坐标卡把形式拉回欧氏空间，
 * 积分就退回普通的多重积分 —— 而定向决定这个数的正负号。
 *
 * 第一节（2 幕）：M 是流形上的区域，本身没有坐标 → 取坐标卡 φ: D=[0,1]²→M，
 *   网格一起被拉过去；ω = dx∧dy 拉回来变成 φ*ω = J·du∧dv，
 *   于是 ∫_M ω = Σ J·Δu² → 5/4。
 * 第二节（2 幕）：平面上具体的 ω = x²dy − y²dx，沿 ∂D 逐边积分得 +2；
 *   区域上的 dω = 2(x+y)dx∧dy 也积成 +2 —— 两条路给出同一个数；
 *   把有序对 (∂x, ∂y) 交换一下，定向翻转，两个数同时变号。
 *
 * 所有数字都是真算出来的（见 math.ts）：
 *   ∫_M dx∧dy = ∬_D J du dv = 5/4，  ∮_∂D ω = 2，  ∫_D dω = 2。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, legend, readout, slider, toggle } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import { PALETTE, rgba } from '../kit/tokens';
import { preloadMath, renderMathText } from '../math-text';
import {
  EXACT_PULLBACK,
  J_MAX,
  J_MIN,
  boundaryEdges,
  chart,
  pullbackCells,
  pullbackSum,
  regionCells,
  regionSum,
  type V2,
} from './math';

// ── 时间轴（只写秒数，边界自动推）─────────────────────────
/** 第一节：2 幕（问题+坐标卡 → 拉回+收敛） */
const SEGMENT_SECONDS_A = [3.4, 4.8] as const;
/** 第二节：2 幕（两条路同一个数 → 翻转定向） */
const SEGMENT_SECONDS_B = [4.4, 5.0] as const;

const TIMER_A = timing(SEGMENT_SECONDS_A);
const TIMER_B = timing(SEGMENT_SECONDS_B);

// ══ 第一节的两套布局 ═══════════════════════════════════════
/**
 * 第一节是「左右对照」：左边标准区域 D，右边流形上的区域 M。
 * 窄屏下两块并排会被压得读不出字，所以另做一套竖排布局（AGENTS 10.13），
 * 由 CSS 媒体查询决定显示哪一套 —— 两套都在 DOM 里，不靠 JS 监听 resize 重排。
 */
interface Layout {
  readonly w: number;
  readonly h: number;
  /** 一个数学单位对应的像素 */
  readonly unit: number;
  /** D 原点（屏幕像素，左下角） */
  readonly dx: number;
  readonly dy: number;
  /** M 原点 */
  readonly mx: number;
  readonly my: number;
  /** 误差条 */
  readonly barX: number;
  readonly barY: number;
  readonly barW: number;
  /** φ 箭头的两端 */
  readonly phi: readonly [number, number, number, number];
  /** φ 标签的位置 */
  readonly phiLabel: readonly [number, number];
}

/** 宽屏：左右并排 */
const LAYOUT_WIDE: Layout = {
  w: 760,
  h: 352,
  unit: 214,
  dx: 52,
  dy: 296,
  mx: 348,
  my: 296,
  barX: 52,
  barY: 318,
  barW: 214,
  phi: [278, 189, 336, 189],
  phiLabel: [307, 175],
};

/** 窄屏：上下叠放（D 在上、M 在下），字更大、每块更高更窄 */
const LAYOUT_NARROW: Layout = {
  w: 380,
  h: 660,
  unit: 130,
  dx: 50,
  dy: 190,
  mx: 50,
  my: 600,
  barX: 50,
  barY: 206,
  barW: 130,
  phi: [115, 265, 115, 405],
  phiLabel: [136, 335],
};

/** 误差条的量程与厚度 */
const BAR_MAX = 1.5;
const BAR_H = 9;

/** 第一节的剖分上限（格子太多会糊成纹理） */
const N_MAX = 12;

/** 坐标卡在某条网格线上的像：kind='u' 固定 u，kind='v' 固定 v */
function chartLine(kind: 'u' | 'v', value: number, steps = 32): V2[] {
  const out: V2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    out.push(chart(kind === 'u' ? value : t, kind === 'v' ? value : t));
  }
  return out;
}

/** M = φ(D) 的边界（底 → 右 → 顶 → 左） */
const M_OUTLINE: V2[] = (() => {
  const bottom = chartLine('v', 0);
  const right = chartLine('u', 1).slice(1);
  const top = chartLine('v', 1).reverse().slice(1);
  const left = chartLine('u', 0).reverse().slice(1);
  return [...bottom, ...right, ...top, ...left];
})();

/** J 的大小 → 蓝色深浅（层次用蓝色的深浅表达，不用别的色相） */
const jAlpha = (j: number): number => 0.12 + 0.42 * ((j - J_MIN) / (J_MAX - J_MIN));

// ══ 第二节的画面几何 ═══════════════════════════════════════
/** 区域剖分（η = dω 的中点和） */
const REGION_N = 10;
/** 有序对两支箭头的长度 */
const PAIR_LEN = 0.17;
/** 边界箭头的半长 */
const TRAVEL_HALF = 0.075;
/** 第一幕里边界箭头沿周长走的距离（周长的比例） */
const TRAVEL_RUN = 0.55;
/** 第二幕里箭头先走出去再折回的距离（周长的比例） */
const TRAVEL_OUT = 0.9;
/** 箭头起点在周长上的位置 */
const TRAVEL_START = 0.02;

/** 正方形周长参数 s ∈ [0,1)：0 在 (0,0)，沿逆时针 */
function perimeterPoint(s: number): V2 {
  const t = ((s % 1) + 1) % 1;
  if (t < 0.25) return [4 * t, 0];
  if (t < 0.5) return [1, 4 * t - 1];
  if (t < 0.75) return [3 - 4 * t, 1];
  return [0, 4 - 4 * t];
}

/** 周长参数 s 处的单位切向（逆时针方向） */
function perimeterTangent(s: number): V2 {
  const t = ((s % 1) + 1) % 1;
  if (t < 0.25) return [1, 0];
  if (t < 0.5) return [0, 1];
  if (t < 0.75) return [-1, 0];
  return [0, -1];
}

const fmtSigned = (v: number): string => {
  if (Math.abs(v) < 1e-9) return '0';
  return v > 0 ? `+${v.toFixed(0)}` : v.toFixed(0);
};

/** 一条边在正方形上的几何位置（名字与方向无关） */
type Side = '底' | '右' | '顶' | '左';

const sideOf = (a: V2, b: V2): Side => {
  if (a[1] === 0 && b[1] === 0) return '底';
  if (a[0] === 1 && b[0] === 1) return '右';
  if (a[1] === 1 && b[1] === 1) return '顶';
  return '左';
};

/** 每条边的标签位置（放在正方形外面） */
const SIDE_LABEL: Record<Side, { pos: V2; anchor: 'start' | 'middle' | 'end' }> = {
  底: { pos: [0.5, -0.13], anchor: 'middle' },
  右: { pos: [1.13, 0.5], anchor: 'start' },
  顶: { pos: [0.5, 1.13], anchor: 'middle' },
  左: { pos: [-0.13, 0.5], anchor: 'end' },
};

/** 有序对示意小图的位置（正方形左边留白里） */
const FRAME_X = -0.3;
const FRAME_Y = 0.78;
/** 右边那支箭头（指向 +x 方向）的端点 */
const FRAME_TIP_A: V2 = [FRAME_X + PAIR_LEN, FRAME_Y];
/** 上面那支箭头（指向 +y 方向）的端点 */
const FRAME_TIP_B: V2 = [FRAME_X + 0.02, FRAME_Y + PAIR_LEN];

export function createViz() {
  // ══ 第一节：坐标卡把形式拉回欧氏空间 ══════════════════════
  let svgWide: SVGSVGElement | null = null;
  let svgNarrow: SVGSVGElement | null = null;
  let lastA = 0;
  /** 用户动过滑杆就以用户为准 */
  const userN = { value: null as number | null };

  let readSum: ReturnType<typeof readout> | null = null;
  let readExact: ReturnType<typeof readout> | null = null;
  let readErr: ReturnType<typeof readout> | null = null;

  /** 窄屏判定：与 CSS 的媒体查询同一条件，两套布局只画当前可见的那套 */
  const narrowMq =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 40rem)')
      : null;

  /** 当前剖分数：用户没动过就跟着幕内动画走 */
  const currentN = (t: number): number => {
    if (userN.value !== null) return userN.value;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    if (index === 0) return 4;
    return Math.round(lerp(2, N_MAX, smoothstep(0.06, 0.9, local)));
  };

  /** 往 SVG 里塞一行文字 */
  const svgText = (
    parent: SVGElement,
    x: number,
    y: number,
    content: string,
    options: {
      anchor?: 'start' | 'middle' | 'end';
      size?: number;
      color?: string;
      italic?: boolean;
      weight?: number;
    } = {},
  ): void => {
    const {
      anchor = 'middle',
      size = 12,
      color = 'var(--bm-fg-default)',
      italic = false,
      weight = 500,
    } = options;
    const node = el('text', {
      x,
      y,
      'text-anchor': anchor,
      class: 'kit-plot__text',
      'font-size': size,
      'font-weight': weight,
      fill: color,
      ...(italic ? { 'font-style': 'italic' } : {}),
    });
    node.textContent = content;
    parent.append(node);
  };

  /** 往 SVG 里塞一支箭头（直线 + 箭头） */
  const svgArrow = (
    parent: SVGElement,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    options: { color?: string; width?: number; head?: number; opacity?: number } = {},
  ): void => {
    const { color = 'var(--bm-accent)', width = 2, head = 9, opacity = 1 } = options;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    parent.append(
      el('line', {
        x1,
        y1,
        x2: x2 - Math.cos(angle) * head * 0.75,
        y2: y2 - Math.sin(angle) * head * 0.75,
        stroke: color,
        'stroke-width': width,
        'stroke-linecap': 'round',
        opacity,
      }),
      el('polygon', {
        points: [
          `${x2},${y2}`,
          `${x2 - Math.cos(angle - 0.42) * head},${y2 - Math.sin(angle - 0.42) * head}`,
          `${x2 - Math.cos(angle + 0.42) * head},${y2 - Math.sin(angle + 0.42) * head}`,
        ].join(' '),
        fill: color,
        opacity,
      }),
    );
  };

  /** 画第一节。布局不同，但数学完全一样 —— 只是把同样的东西摆成横排或竖排。 */
  const drawInto = (svg: SVGSVGElement, L: Layout, t: number): void => {
    const { index, local } = phaseOf(t, TIMER_A.ends);
    svg.replaceChildren();

    const dpx = (u: number): number => L.dx + u * L.unit;
    const dpy = (v: number): number => L.dy - v * L.unit;
    const mpx = (x: number): number => L.mx + x * L.unit;
    const mpy = (v: number): number => L.my - v * L.unit;

    const n = currentN(t);
    const cells = pullbackCells(n);
    const sum = pullbackSum(n);

    // 幕内的淡入：先亮出 D 与 φ，再把 M 与格子铺出来。
    // D 始终看得见（它是「标准区域」这个参照物），只让网格线与 M 淡入。
    const dAlpha = index === 0 ? smoothstep(0.08, 0.42, local) : 1;
    const arrowAlpha = index === 0 ? smoothstep(0.3, 0.66, local) : 1;
    const mAlpha = index === 0 ? smoothstep(0.14, 0.5, local) : 1;
    const fillP =
      index === 0 ? 0 : userN.value === null ? smoothstep(0.05, 0.7, local) : 1;

    // ── D：标准区域 ──
    svg.append(
      el('rect', {
        x: dpx(0),
        y: dpy(1),
        width: L.unit,
        height: L.unit,
        fill: 'var(--bm-bg-surface)',
        rx: 6,
      }),
    );
    for (let i = 0; i <= n; i += 1) {
      const u = i / n;
      svg.append(
        el('line', {
          x1: dpx(u),
          y1: dpy(0),
          x2: dpx(u),
          y2: dpy(1),
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 1,
          'stroke-dasharray': '3 4',
          opacity: 0.65 * dAlpha,
        }),
        el('line', {
          x1: dpx(0),
          y1: dpy(u),
          x2: dpx(1),
          y2: dpy(u),
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 1,
          'stroke-dasharray': '3 4',
          opacity: 0.65 * dAlpha,
        }),
      );
    }

    // ── M：坐标卡的像 ──
    const mPath = M_OUTLINE.map(
      ([x, y]) => `${mpx(x).toFixed(2)},${mpy(y).toFixed(2)}`,
    ).join(' ');
    svg.append(
      el('path', {
        d: `M ${mPath} Z`,
        fill: 'var(--bm-bg-surface)',
        opacity: 0.9 * mAlpha,
      }),
    );

    // D 上的格子（按 J 着色）
    cells.forEach((cell, i) => {
      const appear = Math.min(1, Math.max(0, fillP * cells.length - i));
      if (appear <= 0.01) return;
      const color = rgba(PALETTE.accent, jAlpha(cell.j) * appear);
      svg.append(
        el('rect', {
          x: dpx(cell.u),
          y: dpy(cell.v + cell.du),
          width: L.unit * cell.du,
          height: L.unit * cell.du,
          fill: color,
          stroke: color,
          'stroke-width': 0.6,
          opacity: dAlpha,
        }),
      );
    });

    // M 上的网格线（被 φ 拉弯了）
    for (let i = 0; i <= n; i += 1) {
      const u = i / n;
      for (const kind of ['u', 'v'] as const) {
        const pts = chartLine(kind, u, 26);
        svg.append(
          el('path', {
            d: `M ${pts
              .map(([x, y]) => `${mpx(x).toFixed(2)},${mpy(y).toFixed(2)}`)
              .join(' L ')}`,
            fill: 'none',
            stroke: 'var(--bm-chart-outline)',
            'stroke-width': 1,
            'stroke-dasharray': '3 4',
            opacity: 0.7 * mAlpha,
          }),
        );
      }
    }

    // M 上的格子（与 D 一一对应，颜色相同 —— 同一个雅可比因子）
    cells.forEach((cell, i) => {
      const appear = Math.min(1, Math.max(0, fillP * cells.length - i));
      if (appear <= 0.01) return;
      const color = rgba(PALETTE.accent, jAlpha(cell.j) * appear);
      const corners: V2[] = [
        chart(cell.u, cell.v),
        chart(cell.u + cell.du, cell.v),
        chart(cell.u + cell.du, cell.v + cell.du),
        chart(cell.u, cell.v + cell.du),
      ];
      svg.append(
        el('polygon', {
          points: corners.map(([x, y]) => `${mpx(x).toFixed(2)},${mpy(y).toFixed(2)}`).join(' '),
          fill: color,
          stroke: color,
          'stroke-width': 0.6,
          opacity: dAlpha,
        }),
      );
    });

    // M 的轮廓压在最后
    svg.append(
      el('path', {
        d: `M ${mPath} Z`,
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2,
        opacity: mAlpha,
      }),
    );

    // ── 中间的 φ ──
    svgArrow(svg, L.phi[0], L.phi[1], L.phi[2], L.phi[3], {
      color: 'var(--bm-accent)',
      width: 2.4,
      head: 10,
      opacity: arrowAlpha,
    });
    svgText(svg, L.phiLabel[0], L.phiLabel[1], 'φ', {
      anchor: 'middle',
      size: 20,
      color: 'var(--bm-accent)',
      italic: true,
      weight: 600,
    });

    // 标题
    svgText(svg, dpx(0.5), dpy(1) - 20, 'D', {
      anchor: 'middle',
      size: 22,
      color: 'var(--bm-fg-strong)',
      italic: true,
      weight: 600,
    });
    svgText(svg, mpx(0.75), mpy(1) - 20, 'M', {
      anchor: 'middle',
      size: 22,
      color: 'var(--bm-fg-strong)',
      italic: true,
      weight: 600,
    });
    svgText(svg, dpx(0.5), dpy(1) - 4, '标准区域', {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
    svgText(svg, mpx(0.75), mpy(1) - 4, '流形上的区域', {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // 坐标轴名
    svgText(svg, dpx(0) - 8, dpy(0) + 16, 'u', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
      italic: true,
    });
    svgText(svg, dpx(0) - 8, dpy(1) + 4, 'v', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
      italic: true,
    });
    svgText(svg, mpx(0) - 8, mpy(0) + 16, 'x', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
      italic: true,
    });
    svgText(svg, mpx(0) - 8, mpy(1) + 4, 'y', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
      italic: true,
    });

    // ── 误差条：数值和 vs 精确值 ──
    const scaleBar = (value: number): number => (value / BAR_MAX) * L.barW;
    svg.append(
      el('rect', {
        x: L.barX,
        y: L.barY,
        width: L.barW,
        height: BAR_H,
        fill: 'var(--bm-bg-surface)',
        rx: BAR_H / 2,
      }),
      el('rect', {
        x: L.barX,
        y: L.barY,
        width: scaleBar(sum),
        height: BAR_H,
        fill: 'var(--bm-chart-fill)',
        rx: BAR_H / 2,
      }),
    );
    // 缺口用暖色：这是「还差多少」的状态色（AGENTS 6.2）
    svg.append(
      el('rect', {
        x: L.barX + scaleBar(sum),
        y: L.barY,
        width: Math.max(0, scaleBar(EXACT_PULLBACK) - scaleBar(sum)),
        height: BAR_H,
        fill: 'var(--bm-chart-gap)',
        rx: BAR_H / 2,
      }),
    );
    // 精确值刻线
    svg.append(
      el('line', {
        x1: L.barX + scaleBar(EXACT_PULLBACK),
        y1: L.barY - 4,
        x2: L.barX + scaleBar(EXACT_PULLBACK),
        y2: L.barY + BAR_H + 4,
        stroke: 'var(--bm-fg-strong)',
        'stroke-width': 2,
        'stroke-linecap': 'round',
      }),
    );
    svgText(svg, L.barX + scaleBar(sum) / 2, L.barY - 7, sum.toFixed(3), {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-default)',
    });
    svgText(svg, L.barX + scaleBar(EXACT_PULLBACK), L.barY + BAR_H + 16, '1.25', {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
  };

  /** 按当前宽度把第一节画到对应的那套布局上 */
  const drawA = (t: number): void => {
    lastA = t;
    const narrow = narrowMq?.matches ?? false;
    if (narrow) {
      if (svgNarrow) drawInto(svgNarrow, LAYOUT_NARROW, t);
    } else if (svgWide) {
      drawInto(svgWide, LAYOUT_WIDE, t);
    }

    // 读数：与画面同源
    const sum = pullbackSum(currentN(t));
    readSum?.set(sum.toFixed(3));
    readExact?.set(EXACT_PULLBACK.toFixed(2));
    const err = EXACT_PULLBACK - sum;
    readErr?.set(`${err.toFixed(3)}（${((err / EXACT_PULLBACK) * 100).toFixed(1)}%）`);
  };

  // ══ 第二节：定向决定符号 ══════════════════════════════════
  let plotB: Plot | null = null;
  let lastB = 0;
  /** 用户手动翻过定向之后，就以用户为准 */
  const manualDir = { value: null as 1 | -1 | null };
  let readLoop: ReturnType<typeof readout> | null = null;
  let readArea: ReturnType<typeof readout> | null = null;
  let readOri: ReturnType<typeof readout> | null = null;
  let dirToggle: ReturnType<typeof toggle> | null = null;

  /** 幕 0：定向恒为 +1；幕 1：翻到一半时变号 */
  const dirAt = (t: number): 1 | -1 => {
    const { index, local } = phaseOf(t, TIMER_B.ends);
    if (index === 0) return 1;
    return local < 0.5 ? 1 : -1;
  };

  /** 幕 1 里有序对的交换进度 0..1 */
  const swapAt = (t: number): number => {
    const { index, local } = phaseOf(t, TIMER_B.ends);
    if (index === 0) return 0;
    return smoothstep(0.34, 0.66, local);
  };

  /** 边界箭头沿周长走到哪里：第一幕一直往前走，第二幕先走出去再折回 */
  const travelAt = (t: number): { s: number; forward: boolean } => {
    const { index, local } = phaseOf(t, TIMER_B.ends);
    if (index === 0) {
      return { s: TRAVEL_START + TRAVEL_RUN * local, forward: true };
    }
    const s = TRAVEL_START + TRAVEL_RUN + (TRAVEL_OUT / Math.PI) * Math.sin(Math.PI * local);
    return { s, forward: local < 0.5 };
  };

  const drawB = (t: number): void => {
    lastB = t;
    const plot = plotB;
    if (!plot) return;
    const dir = manualDir.value ?? dirAt(t);
    const swap = manualDir.value === null ? swapAt(t) : manualDir.value === -1 ? 1 : 0;

    plot.clear();

    // ── 区域：η = dω = 2(x+y)dx∧dy 的密度 ──
    for (const cell of regionCells(REGION_N)) {
      const color = rgba(PALETTE.accent, 0.06 + 0.32 * (cell.r / 4));
      plot.rect(cell.x - cell.dx / 2, cell.y - cell.dx / 2, cell.dx, cell.dx, {
        fill: color,
        opacity: 1,
        rx: 0,
        stroke: color,
        strokeWidth: 0.6,
      });
    }

    // ── 边界：4 条边 ──
    const edges = boundaryEdges(dir);
    for (const edge of edges.edges) {
      plot.segment(edge.from, edge.to, {
        color: 'var(--bm-chart-line)',
        width: 2.2,
      });
    }

    // ── 沿边界行走的箭头：显示「正向」是哪一边 ──
    const travel = travelAt(t);
    const point = perimeterPoint(travel.s);
    const tangent = perimeterTangent(travel.s);
    const sign = travel.forward ? 1 : -1;
    plot.arrow(
      [point[0] - tangent[0] * TRAVEL_HALF * sign, point[1] - tangent[1] * TRAVEL_HALF * sign],
      [point[0] + tangent[0] * TRAVEL_HALF * sign, point[1] + tangent[1] * TRAVEL_HALF * sign],
      { color: 'var(--bm-accent)', width: 2.6, head: 8 },
    );

    // ── 每条边上的 ω 贡献 ──
    for (const edge of edges.edges) {
      const side = sideOf(edge.from, edge.to);
      const spot = SIDE_LABEL[side];
      plot.text(spot.pos[0], spot.pos[1], `${side} ${fmtSigned(edge.value)}`, {
        anchor: spot.anchor,
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
    }

    // ── 定向：有序对 (∂x, ∂y)。两支箭头的位置不动，标签互换 ──
    const swapAlpha = Math.sin(Math.PI * Math.min(1, Math.max(0, swap)));
    plot.arrow([FRAME_X, FRAME_Y], FRAME_TIP_A, {
      color: 'var(--bm-chart-line)',
      width: 2,
      head: 7,
    });
    plot.arrow([FRAME_X, FRAME_Y], FRAME_TIP_B, {
      color: 'var(--bm-chart-line)',
      width: 2,
      head: 7,
      dash: '5 4',
    });
    // 交换符号：两支交叉的箭头，交换发生时浮现
    if (swapAlpha > 0.02) {
      const cx = FRAME_X - 0.11;
      const cy = FRAME_Y + 0.09;
      plot.arrow([cx - 0.06, cy - 0.06], [cx + 0.06, cy + 0.06], {
        color: 'var(--bm-accent)',
        width: 1.8,
        head: 6,
        opacity: swapAlpha,
      });
      plot.arrow([cx + 0.06, cy - 0.06], [cx - 0.06, cy + 0.06], {
        color: 'var(--bm-accent)',
        width: 1.8,
        head: 6,
        opacity: swapAlpha,
      });
    }
    // ∂x 与 ∂y 两个标签在两支箭头顶端之间滑动 —— 交换就是改名
    const labelX: V2 = [
      lerp(FRAME_TIP_A[0], FRAME_TIP_B[0], swap),
      lerp(FRAME_TIP_A[1], FRAME_TIP_B[1], swap),
    ];
    const labelY: V2 = [
      lerp(FRAME_TIP_B[0], FRAME_TIP_A[0], swap),
      lerp(FRAME_TIP_B[1], FRAME_TIP_A[1], swap),
    ];
    plot.text(labelX[0] + 0.05, labelX[1] + 0.02, '∂x', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-accent)',
    });
    plot.text(labelY[0] - 0.05, labelY[1] + 0.04, '∂y', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-chart-line)',
    });
    plot.text(FRAME_X, FRAME_Y - 0.11, '定向', {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // ── 两个数：边界上的 1-形式积分、区域上的 2-形式积分 ──
    const areaValue = regionSum(REGION_N, dir);
    plot.text(0.5, 0.87, fmtSigned(areaValue), {
      anchor: 'middle',
      size: 19,
      color: 'var(--bm-fg-strong)',
    });
    plot.text(0.5, 0.74, '∫ dω', {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
    plot.text(0.5, -0.24, `∮ ω = ${fmtSigned(edges.total)}`, {
      anchor: 'middle',
      size: 13,
      color: 'var(--bm-fg-strong)',
    });

    // 读数
    readLoop?.set(fmtSigned(edges.total));
    readArea?.set(fmtSigned(areaValue));
    readOri?.set(dir === 1 ? '逆时针（正）' : '顺时针（负）');
    dirToggle?.set(dir === -1);
  };

  return lesson(
    {
      title: '坐标卡：把形式拉回欧氏空间',
      intro:
        '流形上的区域本身没有坐标，形式没法直接积分。取一张坐标卡把形式拉回标准区域，积分就变成普通的多重积分。',
      seconds: SEGMENT_SECONDS_A,
      captions: [
        '左边的 $D$ 是标准区域，右边的 $M=\\varphi(D)$ 是流形上的区域：它自己没有坐标。',
        '坐标卡 $\\varphi$ 把网格一起拉过去，形式也跟着拉回：$\\varphi^{*}\\omega=J\\,du\\wedge dv$；切得越细，越贴住 $5/4$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        // 两套布局都在 DOM 里，靠 CSS 媒体查询决定显示哪一套（AGENTS 10.13）
        const style = document.createElement('style');
        style.textContent = [
          '.viz__plot.cmif-narrow { display: none; }',
          '@media (max-width: 40rem) {',
          '  .viz__plot.cmif-wide { display: none; }',
          '  .viz__plot.cmif-narrow { display: block; }',
          '}',
        ].join('\n');
        document.head.append(style);

        svgWide = el('svg', {
          class: 'viz__plot kit-plot cmif-wide',
          viewBox: `0 0 ${LAYOUT_WIDE.w} ${LAYOUT_WIDE.h}`,
          role: 'img',
          'aria-label':
            '坐标卡把流形上的区域 M 拉回标准区域 D，两侧的格子按雅可比行列式 J 着色，下方是数值和与精确值的差距',
        });
        svgNarrow = el('svg', {
          class: 'viz__plot kit-plot cmif-narrow',
          viewBox: `0 0 ${LAYOUT_NARROW.w} ${LAYOUT_NARROW.h}`,
          role: 'img',
          'aria-label':
            '坐标卡把流形上的区域 M 拉回标准区域 D，上下两块区域，格子按雅可比行列式 J 着色',
        });
        host.append(svgWide, svgNarrow);

        // 自建布局里的公式：外壳只管导入语与说明文字，这里自己补渲染
        const bar = document.createElement('div');
        bar.style.display = 'flex';
        bar.style.justifyContent = 'center';
        bar.style.gap = '1.4rem';
        bar.style.flexWrap = 'wrap';
        bar.style.maxWidth = '100%';
        bar.style.overflowX = 'auto';
        bar.style.overflowY = 'hidden';
        bar.style.padding = '0.4rem 0 0.1rem';
        const barText =
          '拉回：$\\varphi^{*}\\omega=J\\,du\\wedge dv$　·　' +
          '$\\int_M dx\\wedge dy=\\iint_D J\\,du\\,dv=\\frac{5}{4}$';
        bar.innerHTML = renderMathText(barText);
        host.append(bar);
        void preloadMath().then(() => {
          bar.innerHTML = renderMathText(barText);
        });

        // 宽度跨过断点时重画当前那一套
        narrowMq?.addEventListener('change', () => drawA(lastA));

        drawA(0);
      },
      mountPanel(host, ctx) {
        slider(host, {
          label: '剖分份数 n',
          min: 1,
          max: N_MAX,
          step: 1,
          value: 4,
          format: (v) => String(v),
          onInput(value) {
            userN.value = value;
            // 面板控件要「反向驱动进度」：推到能看见效果的那一幕
            const start = TIMER_A.ends[0];
            const target = start + (TIMER_A.ends[1] - start) * 0.5;
            if (ctx.progress < target) ctx.setProgress(target);
            else ctx.setProgress(ctx.progress);
            drawA(lastA);
          },
        });
        readSum = readout(host, { label: '数值和 Σ J·Δu²' });
        readExact = readout(host, { label: '精确积分值' });
        readErr = readout(host, { label: '还差多少' });
        legend(host, [
          { color: rgba(PALETTE.accent, 0.14), label: 'J 小：格子被压缩' },
          { color: rgba(PALETTE.accent, 0.54), label: 'J 大：格子被拉开' },
        ]);
        card(host, {
          title: '拉回',
          body:
            '坐标卡 φ 把 M 铺回标准区域 D，形式也跟着拉回。右边 M 上的格子与左边 D 上的格子一一对应，' +
            '颜色相同 —— 同一个雅可比因子。',
          formula: '\\int_M\\omega=\\int_D\\varphi^{*}\\omega=\\frac54',
        });
        hint(
          host,
          '拖动 n 试试：和从左边一路逼近 1.25。暖色的那一小段就是还差的部分，切细了它就缩到看不见。',
        );
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '定向决定符号',
      intro:
        '在平面上取具体的 $\\omega=x^2\\,dy-y^2\\,dx$：沿边界积分一次，在区域上积分 $d\\omega$ 一次，两条路给出同一个数。',
      seconds: SEGMENT_SECONDS_B,
      captions: [
        '逐边看：底 $0$、右 $+1$、顶 $+1$、左 $0$，加起来是 $+2$；区域上的 $d\\omega$ 也是 $+2$。',
        '把有序对 $(\\partial x,\\partial y)$ 交换一下，定向翻转：两个数同时变号，绝对值不变。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 620,
          height: 580,
          xDomain: [-0.45, 1.45],
          yDomain: [-0.32, 1.32],
          equal: true,
          padding: [26, 28, 40, 40],
        });
        drawB(0);
      },
      mountPanel(host, ctx) {
        dirToggle = toggle(host, {
          label: '翻转定向',
          value: false,
          onChange(value) {
            manualDir.value = value ? -1 : 1;
            // 翻向以后画面必须能看出差别，推到第二幕
            const target = TIMER_B.ends[0];
            if (ctx.progress < target) ctx.setProgress(target);
            else ctx.setProgress(ctx.progress);
            drawB(lastB);
          },
        });
        readLoop = readout(host, { label: '边界积分（1-形式）' });
        readArea = readout(host, { label: '区域积分（2-形式）' });
        readOri = readout(host, { label: '定向' });
        card(host, {
          title: 'Green 定理的预告',
          body:
            '沿边界积分 1-形式，等于在区域上积分它的外微分 dω。' +
            '两者都依赖定向：定向一翻，两个数同时变号。',
          formula: '\\oint_{\\partial D}\\omega=\\int_D d\\omega',
        });
        hint(
          host,
          '拖进度条看定向翻转的全过程：两支方向箭头会交换位置（有序对被交换），积分随之从 +2 变成 −2。' +
            '也可以直接按「翻转定向」。',
        );
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
