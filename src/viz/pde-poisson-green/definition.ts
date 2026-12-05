/**
 * Poisson 方程与 Green 函数
 *
 * 一句话：方程是线性的，所以「一片源」的效果 = 每个点源效果按源强加权的叠加，
 * 而这个点源效果就是 Green 函数 G(x,y) —— 于是 u(x) = ∫ G(x,y) f(y) dy。
 *
 * 第一节：一维点源。−G'' = δ_y 在 [0,1] 上解出一个折角（帐篷），
 *        把源从 0.25 拖到 0.75，折角跟着走，端点为 0 的约束始终成立。
 * 第二节：一维叠加。f ≡ 1 拆成越来越密的点源，帐篷越叠越接近抛物拱
 *        x(1−x)/2（误差落进暖色区）。拖动 f 的系数，解随之整体缩放。
 * 第三节：二维圆盘。把常数源拆成同心圆环，一圈圈加密；等值线从偏离
 *        逐渐贴住精确解 u = (1−r²)/4（环数 12 时偏差仅 0.17%）。
 */
import { clamp, easeInOutCubic, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, legend, readout, slider } from '../kit/panel';
import { el } from '../svg';
import type { VizContext } from '../types';
import {
  convolveRings,
  green1d,
  levelRadius,
  ringDeviation,
  ringField,
  solutionConstant1d,
  solutionConstantDisk,
} from './math';

/* ────────────────────────── 通用 ────────────────────────── */

const TIMER_A = timing([2.8, 5.2]);
const TIMER_B = timing([2.4, 3.6, 3.4]);
const TIMER_C = timing([2.6, 4.4, 3.0]);

interface TextOptions {
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}

function text(
  x: number,
  y: number,
  content: string,
  options: TextOptions = {},
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 12,
    'font-weight': options.weight ?? 400,
    fill: options.fill ?? 'var(--bm-fg-muted)',
  });
  node.textContent = content;
  return node;
}

function polyline(points: readonly (readonly [number, number])[], attrs: Record<string, string | number>): SVGPathElement {
  const d = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(' ');
  return el('path', {
    d,
    fill: 'none',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    ...attrs,
  });
}

const fmt3 = (value: number): string => value.toFixed(3);

/* ────────────────────────── 第一节：一维点源 ────────────────────────── */

const A_W = 760;
const A_H = 420;
const A_X0 = 74;
const A_X1 = 720;
const A_Y0 = 320; // u = 0 的位置（图下方）
const A_Y1 = 56; // u = 0.25 的位置（图上方）
const A_AXIS = 320; // 轴 = 基线

const axOf = (x: number): number => A_X0 + x * (A_X1 - A_X0);
const auOf = (u: number): number => A_Y0 - (u / 0.25) * (A_Y0 - A_Y1);

interface SectionA {
  source: SVGGElement;
  curve: SVGPathElement;
  /** 源处的竖直虚线 */
  guide: SVGLineElement;
}

function buildSectionA(host: HTMLElement): SectionA {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${A_W} ${A_H}`,
    role: 'img',
    'aria-label': '一维点源 Green 函数：帐篷形的响应随源位置移动',
  });

  // 基线 u = 0
  svg.append(
    el('line', { x1: A_X0, y1: A_Y0, x2: A_X1, y2: A_Y0, class: 'viz__axis' }),
  );
  svg.append(text(A_X0, A_Y0 + 18, '0', { anchor: 'middle' }));
  svg.append(text(A_X1, A_Y0 + 18, '1', { anchor: 'middle' }));
  svg.append(text(A_X1, A_Y0 + 36, 'x（端点固定为 0）', { anchor: 'end', size: 11 }));
  svg.append(text(A_X0 - 12, auOf(0.25) + 4, 'G', { anchor: 'end', size: 12 }));
  svg.append(text(A_X0 - 12, A_Y0 + 4, '0', { anchor: 'end', size: 12 }));
  // G 的顶点高度 0.25 的参考线
  svg.append(
    el('line', {
      x1: A_X0,
      y1: auOf(0.25),
      x2: A_X1,
      y2: auOf(0.25),
      stroke: 'var(--bm-chart-outline)',
      'stroke-width': 1,
      'stroke-dasharray': '4 5',
      opacity: 0.7,
    }),
  );
  svg.append(text(A_X1, auOf(0.25) - 8, '最高 1/4', { anchor: 'end', size: 11 }));

  // 源（一个朝上的箭头）与它的竖线
  const guide = el('line', {
    x1: axOf(0.5),
    y1: A_AXIS,
    x2: axOf(0.5),
    y2: auOf(0.25 * 0.5 * 0.5),
    stroke: 'var(--bm-accent)',
    'stroke-width': 1,
    'stroke-dasharray': '3 5',
    opacity: 0.55,
  });
  const source = el('g', {});
  svg.append(guide, source);

  const curve = polyline([], { stroke: 'var(--bm-chart-line)', 'stroke-width': 2.8 });
  svg.append(curve);

  host.append(svg);
  return { source, curve, guide };
}

function drawSectionA(sec: SectionA, t: number, y: number): void {
  const { index, local } = phaseOf(t, TIMER_A.ends);
  const alpha = index <= 0 ? smoothstep(0, 0.2, local) : 1;

  const points: Array<[number, number]> = [];
  for (let i = 0; i <= 160; i += 1) {
    const x = i / 160;
    points.push([axOf(x), auOf(green1d(x, y))]);
  }
  sec.curve.setAttribute(
    'd',
    points.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`).join(' '),
  );
  sec.curve.setAttribute('opacity', String(alpha));

  sec.guide.setAttribute('x1', String(axOf(y)));
  sec.guide.setAttribute('x2', String(axOf(y)));
  sec.guide.setAttribute('y2', String(auOf(green1d(y, y))));

  // 箭头：从轴下方指到轴上的源点
  const px = axOf(y);
  const head = 7;
  sec.source.setAttribute('opacity', String(alpha));
  sec.source.replaceChildren(
    el('line', {
      x1: px,
      y1: A_AXIS + 52,
      x2: px,
      y2: A_AXIS + 8,
      stroke: 'var(--bm-accent)',
      'stroke-width': 2,
      'stroke-linecap': 'round',
    }),
    el('polygon', {
      points: `${px},${A_AXIS} ${px - head * 0.7},${A_AXIS + head * 1.4} ${px + head * 0.7},${A_AXIS + head * 1.4}`,
      fill: 'var(--bm-accent)',
    }),
    text(px, A_AXIS + 76, `y = ${fmt3(y)}`, {
      size: 12,
      fill: 'var(--bm-accent)',
      weight: 500,
    }),
  );
}

/* ────────────────────────── 第二节：一维叠加 ────────────────────────── */

const B_W = 760;
const B_H = 430;
const B_X0 = 74;
const B_X1 = 720;
const B_Y0 = 300; // u = 0
const B_Y1 = 66; // u = 0.26
const U_TOP = 0.26;

const bxOf = (x: number): number => B_X0 + x * (B_X1 - B_X0);
const byOf = (u: number): number => B_Y0 - (clamp(u, -0.02, U_TOP) / U_TOP) * (B_Y0 - B_Y1);

interface SectionB {
  pieces: SVGGElement;
  exact: SVGPathElement;
  approx: SVGPathElement;
  gap: SVGPathElement;
  piecesCount: number;
}

const PIECE_MAX = 48;

function buildSectionB(host: HTMLElement): SectionB {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${B_W} ${B_H}`,
    role: 'img',
    'aria-label': '把常数源拆成密集的点源，帐篷叠加成抛物拱',
  });

  svg.append(el('line', { x1: B_X0, y1: B_Y0, x2: B_X1, y2: B_Y0, class: 'viz__axis' }));
  svg.append(text(B_X0, B_Y0 + 18, '0', { anchor: 'middle' }));
  svg.append(text(B_X1, B_Y0 + 18, '1', { anchor: 'middle' }));
  svg.append(text(B_X0 - 12, B_Y0 + 4, '0', { anchor: 'end', size: 12 }));
  svg.append(text(B_X0 - 12, byOf(0.25) + 4, '0.25', { anchor: 'end', size: 12 }));
  svg.append(
    el('line', {
      x1: B_X0,
      y1: byOf(0.25),
      x2: B_X1,
      y2: byOf(0.25),
      stroke: 'var(--bm-chart-outline)',
      'stroke-width': 1,
      'stroke-dasharray': '4 5',
      opacity: 0.6,
    }),
  );

  // 轴下方的源条：一条连续的源，随后被切成 n 块
  svg.append(
    el('rect', {
      x: B_X0,
      y: B_Y0 + 46,
      width: B_X1 - B_X0,
      height: 14,
      rx: 7,
      fill: 'rgba(28, 111, 196, 0.16)',
    }),
  );
  svg.append(text(B_X0, B_Y0 + 36, 'f ≡ 1（常数源）', { anchor: 'start', size: 11 }));

  const pieces = el('g', {});
  const gap = polyline([], { stroke: 'var(--bm-chart-gap)', 'stroke-width': 0, fill: 'var(--bm-chart-gap)', opacity: 0.55 });
  const exact = polyline([], {
    stroke: 'var(--bm-chart-outline)',
    'stroke-width': 2,
    'stroke-dasharray': '6 5',
    opacity: 0.9,
  });
  const approx = polyline([], { stroke: 'var(--bm-chart-line)', 'stroke-width': 2.8 });
  svg.append(pieces, gap, exact, approx);

  // 图例（画在 SVG 内，窄屏也跟着缩）
  const lg = el('g', {});
  lg.append(
    el('line', {
      x1: B_X1 - 176,
      y1: 28,
      x2: B_X1 - 152,
      y2: 28,
      stroke: 'var(--bm-chart-outline)',
      'stroke-width': 2,
      'stroke-dasharray': '6 5',
    }),
    text(B_X1 - 146, 32, '精确解', { anchor: 'start', size: 11 }),
    el('line', {
      x1: B_X1 - 96,
      y1: 28,
      x2: B_X1 - 72,
      y2: 28,
      stroke: 'var(--bm-chart-line)',
      'stroke-width': 2.8,
    }),
    text(B_X1 - 66, 32, '叠加', { anchor: 'start', size: 11 }),
    el('rect', { x: B_X1 - 176, y: 40, width: 20, height: 8, rx: 4, fill: 'var(--bm-chart-gap)' }),
    text(B_X1 - 146, 48, '误差', { anchor: 'start', size: 11 }),
  );
  svg.append(lg);

  host.append(svg);
  return { pieces, exact, approx, gap, piecesCount: PIECE_MAX };
}

function drawSectionB(sec: SectionB, t: number, f: number): void {
  const { index, local } = phaseOf(t, TIMER_B.ends);

  // 源块数：第 1 幕 1 块 → 第 2 幕长到 12 块 → 第 3 幕长到 PIECE_MAX
  const grow1 = index <= 0 ? 0 : index === 1 ? easeInOutCubic(local) : 1;
  const grow2 = index <= 1 ? 0 : easeInOutCubic(local);
  const n = index <= 0 ? 1 : index === 1 ? Math.max(1, Math.round(lerp(1, 12, grow1))) : Math.max(12, Math.round(lerp(12, PIECE_MAX, grow2)));

  // 叠加：u_n(x) = Σ (h) G(x, y_i) f
  const h = 1 / n;
  const approxOf = (x: number): number => {
    let sum = 0;
    for (let i = 0; i < n; i += 1) sum += green1d(x, (i + 0.5) * h) * h * f;
    return sum;
  };

  // 源块
  const blockWidth = (B_X1 - B_X0) / n;
  const blockAlpha = clamp(0.5 + 0.5 * (1 - n / 48), 0.16, 0.5);
  sec.pieces.replaceChildren();
  for (let i = 0; i < n; i += 1) {
    sec.pieces.append(
      el('rect', {
        x: B_X0 + i * blockWidth + (n > 30 ? 0 : 0.8),
        y: B_Y0 + 46,
        width: Math.max(0.8, blockWidth - (n > 30 ? 0 : 1.6)),
        height: 14,
        rx: n > 12 ? 1.5 : 5,
        fill: `rgba(28, 111, 196, ${blockAlpha.toFixed(3)})`,
      }),
    );
  }

  const samples: Array<[number, number]> = [];
  const exactSamples: Array<[number, number]> = [];
  for (let i = 0; i <= 200; i += 1) {
    const x = i / 200;
    samples.push([bxOf(x), byOf(approxOf(x))]);
    exactSamples.push([bxOf(x), byOf(solutionConstant1d(x) * f)]);
  }
  const pathOf = (pts: readonly (readonly [number, number])[]): string =>
    pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`).join(' ');

  sec.approx.setAttribute('d', pathOf(samples));
  sec.exact.setAttribute('d', pathOf(exactSamples));

  // 误差区：精确解与叠加之间的缝（只有第 3 幕之后才画）
  if (index >= 2) {
    const gapPts: Array<[number, number]> = [
      ...samples,
      ...[...exactSamples].reverse(),
    ];
    sec.gap.setAttribute(
      'd',
      `${pathOf(gapPts)} Z`,
    );
    sec.gap.setAttribute('opacity', String(0.45 * smoothstep(0, 0.25, local)));
  } else {
    sec.gap.setAttribute('opacity', '0');
  }
}

/* ────────────────────────── 第三节：二维圆盘 ────────────────────────── */

const C_W = 620;
const C_H = 620;
const C_C = 310;
const C_R = 262;

const LEVELS = [0.22, 0.185, 0.15, 0.115, 0.08, 0.045];

interface SectionC {
  rings: SVGGElement;
  contours: SVGGElement;
  target: SVGGElement;
}

function buildSectionC(host: HTMLElement): SectionC {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${C_W} ${C_H}`,
    role: 'img',
    'aria-label': '圆盘上的 Poisson 方程：点源的叠加与等值线',
  });

  // 圆盘：用极浅的填充表达「区域」，不描边框
  svg.append(el('circle', { cx: C_C, cy: C_C, r: C_R, fill: 'rgba(28, 111, 196, 0.05)' }));
  svg.append(
    el('circle', {
      cx: C_C,
      cy: C_C,
      r: C_R,
      fill: 'none',
      stroke: 'rgba(28, 111, 196, 0.28)',
      'stroke-width': 1.4,
    }),
  );
  // 十字准线
  svg.append(
    el('line', {
      x1: C_C - C_R,
      y1: C_C,
      x2: C_C + C_R,
      y2: C_C,
      stroke: 'rgba(90, 107, 130, 0.16)',
      'stroke-width': 1,
    }),
    el('line', {
      x1: C_C,
      y1: C_C - C_R,
      x2: C_C,
      y2: C_C + C_R,
      stroke: 'rgba(90, 107, 130, 0.16)',
      'stroke-width': 1,
    }),
  );
  svg.append(text(C_C + C_R - 6, C_C - 10, '∂Ω：u = 0', { anchor: 'end', size: 11 }));

  const target = el('g', {});
  const contours = el('g', {});
  const rings = el('g', {});
  svg.append(target, contours, rings);

  host.append(svg);
  return { contours, rings, target };
}

/** 把「解的水平集 u = c」换算成圆环（常数源时每个水平集恰好是一个圆） */
function ringPath(radius: number): string {
  if (radius <= 0.004) return '';
  const r = radius * C_R;
  // 用两段弧画整圆，避免半径 0 时的退化路径
  return `M ${C_C - r} ${C_C} A ${r} ${r} 0 1 0 ${C_C + r} ${C_C} A ${r} ${r} 0 1 0 ${C_C - r} ${C_C}`;
}

function drawSectionC(sec: SectionC, t: number, ringN: number, animateRing: number): void {
  const { index, local } = phaseOf(t, TIMER_C.ends);

  // 目标：f ≡ 1 的精确解 u = (1−r²)/4，其等值线是同心圆 r = √(1−4c)
  sec.target.replaceChildren();
  if (index >= 2) {
    const reveal = smoothstep(0, 0.4, animateRing);
    LEVELS.forEach((level, i) => {
      const r = Math.sqrt(1 - 4 * level);
      sec.target.append(
        el('path', {
          d: ringPath(r),
          fill: 'none',
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 1.6,
          'stroke-dasharray': '6 5',
          opacity: 0.95 * smoothstep(i * 0.05, i * 0.05 + 0.4, reveal),
        }),
      );
    });
  }

  // 环源：每圈一条浅蓝细环，圈数越多越密（alpha 稀释）
  sec.rings.replaceChildren();
  if (ringN > 0) {
    const alpha = Math.min(0.5, 4 / ringN);
    for (let i = 1; i <= ringN; i += 1) {
      const rho = (i - 0.5) / ringN;
      sec.rings.append(
        el('circle', {
          cx: C_C,
          cy: C_C,
          r: rho * C_R,
          fill: 'none',
          stroke: 'rgba(28, 111, 196, 0.42)',
          'stroke-width': 1.2,
          opacity: alpha,
        }),
      );
    }
  }

  // 环源叠加的等值线
  sec.contours.replaceChildren();
  if (ringN > 0) {
    const field = ringField(ringN);
    const fadeIn = index === 1 ? smoothstep(0.1, 0.5, local) : 1;
    LEVELS.forEach((level) => {
      const r = levelRadius(field, level);
      if (r === null) return;
      sec.contours.append(
        el('path', {
          d: ringPath(r),
          fill: 'none',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2,
          opacity: fadeIn,
        }),
      );
    });
  }
}

/* ────────────────────────── 页面 ────────────────────────── */

export function createViz() {
  let ctxRef: VizContext | null = null;
  let secA: SectionA | null = null;
  let secB: SectionB | null = null;
  let secC: SectionC | null = null;

  let sourceY = 0.5;
  let ringOverride: number | null = null;
  let coeffF = 1;
  let lastTA = 0;
  let lastTB = 0;
  let lastTC = 0;

  let readPeakA: ReturnType<typeof readout> | null = null;
  let readErrB: ReturnType<typeof readout> | null = null;
  let readMismatchC: ReturnType<typeof readout> | null = null;

  const maxA = (y: number): number => y * (1 - y);

  const redrawA = (): void => {
    if (!secA) return;
    drawSectionA(secA, lastTA, sourceY);
    const peak = maxA(sourceY);
    readPeakA?.set(`${fmt3(peak)}（在 x = ${fmt3(sourceY)}）`);
  };

  const redrawB = (): void => {
    if (!secB) return;
    drawSectionB(secB, lastTB, coeffF);
    const { index, local } = phaseOf(lastTB, TIMER_B.ends);
    const n =
      index <= 0
        ? 1
        : index === 1
          ? Math.max(1, Math.round(lerp(1, 12, easeInOutCubic(local))))
          : Math.max(12, Math.round(lerp(12, PIECE_MAX, easeInOutCubic(local))));
    // 误差：叠加与精确解在网格上的最大偏差（相对峰值）
    const peak = solutionConstant1d(0.5) * coeffF;
    let worst = 0;
    for (let i = 0; i <= 40; i += 1) {
      const x = i / 40;
      let sum = 0;
      for (let k = 0; k < n; k += 1) sum += green1d(x, (k + 0.5) / n) * (1 / n) * coeffF;
      worst = Math.max(worst, Math.abs(sum - solutionConstant1d(x) * coeffF));
    }
    const ratio = peak > 1e-9 ? (worst / peak) * 100 : 0;
    readErrB?.set(`${n} 块 · 最大偏差 ${ratio.toFixed(1)}%`);
  };

  const ringCountAt = (): number => {
    if (ringOverride !== null) return ringOverride;
    const { index, local } = phaseOf(lastTC, TIMER_C.ends);
    if (index <= 0) return 0;
    if (index === 1) return Math.max(1, Math.round(lerp(1, 3, easeInOutCubic(local))));
    return Math.max(3, Math.round(lerp(3, 12, easeInOutCubic(local))));
  };

  const redrawC = (): void => {
    if (!secC) return;
    const n = ringCountAt();
    drawSectionC(secC, lastTC, n, ringOverride === null ? 1 : ringOverride / 12);
    if (n > 0) {
      const dev = ringDeviation(n);
      readMismatchC?.set(`${n} 环 · 偏差 ${(dev * 100).toFixed(1)}% · u(0.5)=${fmt3(convolveRings(0.5, n))}/${fmt3(solutionConstantDisk(0.5))}`);
    } else {
      readMismatchC?.set('0 环 · 无等值线');
    }
  };

  return lesson(
    /* ── 第一节：一维点源 ── */
    {
      title: '一个点源',
      intro:
        '方程是线性的，先把最小的一片源看清楚：只在 $y$ 处放一点源，响应长什么样？',
      seconds: [2.8, 5.2],
      captions: [
        '点源只在一处推动方程，解在这里折出一个角，两端仍被钉在 $0$。',
        '源往右移，折角跟着走；最高点始终是 $y(1-y)$，从不越过 $1/4$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        secA = buildSectionA(host);
        redrawA();
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        card(host, {
          title: '点源响应',
          body: '在 $y$ 处放单位源，Green 函数满足 $-G\'\'=\delta_y$ 且 $G(0)=G(1)=0$。',
          formula: 'G(x,y)=\\min(x,y)\\,(1-\\max(x,y))',
        });
        readPeakA = readout(host, { label: '折角高度' });
        slider(host, {
          label: '源的位置 y',
          min: 0.06,
          max: 0.94,
          step: 0.005,
          value: sourceY,
          format: (v) => v.toFixed(3),
          onInput(value) {
            sourceY = value;
            redrawA();
            if (ctxRef && ctxRef.progress < TIMER_A.ends[0]) ctxRef.setProgress(TIMER_A.ends[0]);
          },
        });
        hint(host, '拖滑杆移动源的位置 —— 响应只是一座高度 $\\le 1/4$ 的帐篷。');
      },
      update(t) {
        lastTA = t;
        redrawA();
      },
    },

    /* ── 第二节：一维叠加 ── */
    {
      title: '叠成解',
      intro:
        '一片源可以看成许多点源。既然方程线性，解就是这些帐篷按源强加权相加 —— 越切越细，拱形越清楚。',
      seconds: [2.4, 3.6, 3.4],
      captions: [
        '先把 $f\\equiv1$ 当成一整块源，解只有一座矮帐篷。',
        '切成 12 块，帐篷开始连成一片拱形。',
        '切到 48 块，叠加与抛物拱 $x(1-x)/2$ 几乎重合。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        secB = buildSectionB(host);
        redrawB();
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        card(host, {
          title: '叠加公式',
          body: '每个点源按 $f(y)\\,dy$ 加权求和，极限就是 Green 积分表示。',
          formula: 'u(x)=\\int_0^1 G(x,y)\\,f(y)\\,dy',
        });
        readErrB = readout(host, { label: '源块数 · 偏差' });
        slider(host, {
          label: '源的强度 f',
          min: 0.4,
          max: 1.6,
          step: 0.05,
          value: coeffF,
          format: (v) => v.toFixed(2),
          onInput(value) {
            coeffF = value;
            redrawB();
            if (ctxRef && ctxRef.progress < TIMER_B.ends[1]) ctxRef.setProgress(TIMER_B.ends[1]);
          },
        });
        hint(host, '偏差是叠加与精确解的最大差，暖色缝就是它。');
      },
      update(t) {
        lastTB = t;
        redrawB();
      },
    },

    /* ── 第三节：二维圆盘 ── */
    {
      title: '二维圆盘',
      intro:
        '换到圆盘上：$f\\equiv1$ 的精确解是 $u=(1-r^{2})/4$，虚线是它的等值线。把一个点源从 $0$ 加厚到 $1.6$。',
      seconds: [2.6, 4.4, 3.0],
      captions: [
        '还没有源，圆盘里一片空白，等值线无处可画。',
        '只放 3 圈环源，等值线已经出来，但和虚线还差得远。',
        '加到 12 圈，每一圈都贴住虚线 —— 环环叠加就是积分 $u(r)=-\int_0^1\rho\ln\max(r,\rho)\,d\rho$。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        secC = buildSectionC(host);
        redrawC();
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        card(host, {
          title: '圆盘的 Green 函数',
          body: '镜像法：源 $\\rho$ 与镜像点 $\\rho/\\rho^{2}$ 的距离项相减，圆周上正好抵消。',
          formula: 'G(r,\\rho)=\\tfrac{1}{2\\pi}\\left(\\ln(r\\rho)-\\ln|r-\\rho|\\right)',
        });
        readMismatchC = readout(host, { label: '叠加 / 精确（r = 0.5）' });
        slider(host, {
          label: '环数 N',
          min: 1,
          max: 12,
          step: 1,
          value: 3,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            ringOverride = Math.round(value);
            redrawC();
            if (ctxRef && ctxRef.progress < TIMER_C.ends[1]) ctxRef.setProgress(TIMER_C.ends[1]);
          },
        });
        legend(host, [
          { color: 'var(--bm-chart-line)', label: '叠加等值线' },
          { color: 'var(--bm-chart-outline)', label: '精确解等值线' },
        ]);
        hint(host, '拖滑杆改环数：偏差读数随 $N$ 实时变，$N=12$ 时只剩 $0.17\%$。');
      },
      update(t) {
        lastTC = t;
        redrawC();
      },
    },
  );
}
