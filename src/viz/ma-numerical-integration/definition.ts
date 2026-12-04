/**
 * 数值积分
 *
 * 一句话：算不出原函数时，就拿一堆小图形去顶替曲线 —— 梯形顶曲线，抛物线也顶曲线。
 * 两者都收敛，但误差往下掉的速度差了两个数量级。
 *
 * 第一节（3 幕）：一个梯形（误差 21%）→ 连续加密到 n=16（误差 0.08%）
 *                → 每两段换一条抛物线（n=8 时误差 8e-6）。
 * 第二节（2 幕）：双对数图上，梯形误差是斜率 −2 的直线、抛物线是 −4 的直线；
 *                滑杆挑一个 n，两条线一起往下走，快慢差得很远。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot, type Point } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  A,
  B,
  NODES,
  integrand,
  parabolaAt,
  simpson,
  simpsonError,
  trapError,
  trapezoid,
} from './math';

const SECONDS_1 = [2.8, 4.2, 3.8];
const TIMER_1 = timing(SECONDS_1);
const ENDS_1 = TIMER_1.ends;

const SECONDS_2 = [3.6, 3.2];
const TIMER_2 = timing(SECONDS_2);
const ENDS_2 = TIMER_2.ends;

const X_MAX = Math.PI / 2 + 0.12;

/** 这一帧用几个小图形：第一幕 1 个梯形；第二幕 1→16；第三幕换成抛物线 2→8 */
function piecesAt(t: number): { index: number; local: number; n: number; parabolic: boolean } {
  const { index, local } = phaseOf(t, ENDS_1);
  if (index === 0) return { index, local, n: 1, parabolic: false };
  if (index === 1) {
    return { index, local, n: Math.max(1, Math.round(2 ** (local * 4))), parabolic: false };
  }
  return { index, local, n: Math.max(2, 2 * Math.round(2 ** (local * 2))), parabolic: true };
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 10 的整数次幂的紧凑写法 */
function pow10(exponent: number): string {
  const digits = String(Math.abs(exponent))
    .split('')
    .map((d) => SUP[Number(d)])
    .join('');
  return exponent < 0 ? `10⁻${digits}` : `10${digits}`;
}

/** 把 0..1 的局部进度映成「已经露出前几个节点」 */
function revealCount(local: number, total: number): number {
  return Math.max(1, Math.min(total, Math.ceil(local * total - 0.0001)));
}

export function createViz() {
  // ── 一、梯形 → 抛物线 ───────────────────────────────────
  let plotA: Plot | null = null;
  let readNA: ReturnType<typeof readout> | null = null;
  let readValA: ReturnType<typeof readout> | null = null;
  let readErrA: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { n, parabolic } = piecesAt(t);

    const value = parabolic ? simpson(n) : trapezoid(n);
    const error = parabolic ? simpsonError(n) : trapError(n);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 每段替换用的图形：梯形的弦，或抛物线的弧
    const dx = (B - A) / n;
    for (let i = 0; i < n; i += 1) {
      const x0 = A + i * dx;
      const x1 = x0 + dx;
      const steps = parabolic ? 18 : 1;
      const arc: Point[] = [];
      for (let k = 0; k <= steps; k += 1) {
        const ratio = k / steps;
        const x = x0 + (x1 - x0) * ratio;
        const y = parabolic ? parabolaAt(x0, x1, -1 + 2 * ratio) : integrand(x0) + (integrand(x1) - integrand(x0)) * ratio;
        arc.push([x, y] as const);
      }
      // 图形下方的填充
      const base: Point[] = [[x0, 0] as Point, ...arc, [x1, 0] as Point];
      plot.area(base, {
        baseline: 0,
        fill: 'var(--bm-chart-fill)',
        opacity: 0.22,
      });

      // 暖色：图形与曲线之间多算/少算的那一块
      const gap: Point[] = [...arc];
      for (let k = steps; k >= 0; k -= 1) {
        const ratio = k / steps;
        const x = x0 + (x1 - x0) * ratio;
        gap.push([x, integrand(x)] as const);
      }
      plot.area(gap, { baseline: gap[0][1], fill: 'var(--bm-chart-gap)', opacity: 0.55 });
    }

    plot.curve(integrand, { from: A, to: B, color: 'var(--bm-chart-line)', width: 3 });

    // 图形的顶点：梯形是折线拐点，抛物线只标端点
    for (let i = 0; i <= n; i += 1) {
      const x = A + i * dx;
      plot.dot(x, integrand(x), { r: 3.2, fill: 'var(--bm-chart-dot)', opacity: 0.9 });
    }

    plot.textAt(plot.width - 34, 30, `${parabolic ? 'S' : 'T'}ₙ = ${fmt(value, 6)}`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-accent)',
    });
    plot.textAt(plot.width - 34, 52, `误差 ${error.toExponential(1)}`, {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-status-warning)',
    });

    readNA?.set(String(n));
    readValA?.set(fmt(value, 6));
    readErrA?.set(error.toExponential(1));
  };

  // ── 二、误差怎么降 ─────────────────────────────────────
  let plotB: Plot | null = null;
  let lastTB = 0;
  let k = 3;
  let readKB: ReturnType<typeof readout> | null = null;
  let readTB: ReturnType<typeof readout> | null = null;
  let readSB: ReturnType<typeof readout> | null = null;

  const LOG_X = (n: number): number => Math.log10(n);
  const LOG_Y = (e: number): number => Math.log10(Math.max(e, 1e-12));

  const drawB = (t: number): void => {
    lastTB = t;
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_2);

    plot.clear();

    const x0 = plot.xRange[0];
    const x1 = plot.xRange[1];
    const y0 = plot.yRange[0];
    const y1 = plot.yRange[1];

    // 坐标轴自己画：对数轴的数字要写成 10⁻⁴ 这种形式
    plot.segment([x0, y0], [x1, y0], { color: 'var(--bm-chart-axis)', width: 1.2 });
    plot.segment([x0, y0], [x0, y1], { color: 'var(--bm-chart-axis)', width: 1.2 });

    for (const n of NODES) {
      const px = LOG_X(n);
      plot.segment([px, y0], [px, y1], { color: 'var(--bm-chart-tick)', width: 0.8, opacity: 0.35 });
      plot.textAt(plot.sx(px), plot.sy(y0) + 16, String(n), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }
    for (let e = -8; e <= 0; e += 2) {
      plot.segment([x0, e], [x1, e], { color: 'var(--bm-chart-tick)', width: 0.8, opacity: 0.25 });
      plot.textAt(plot.sx(x0) - 8, plot.sy(e) + 4, pow10(e), {
        anchor: 'end',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }
    plot.textAt(plot.sx(x1), plot.sy(y0) + 34, 'n（段数，对数刻度）', {
      anchor: 'end',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // 两条误差线：只画已经露出来的节点
    const shown = index === 0 ? revealCount(local, NODES.length) : NODES.length;
    const trapPts: Point[] = [];
    const simpPts: Point[] = [];
    for (let i = 0; i < shown; i += 1) {
      const n = NODES[i];
      trapPts.push([LOG_X(n), LOG_Y(trapError(n))] as const);
      if (n >= 2) simpPts.push([LOG_X(n), LOG_Y(simpsonError(n))] as const);
    }
    if (trapPts.length > 1) {
      plot.curve(trapPts, { color: 'var(--bm-chart-line)', width: 2.6 });
    }
    if (simpPts.length > 1) {
      plot.curve(simpPts, { color: 'var(--bm-accent)', width: 2.6, dash: '7 5' });
    }
    for (const p of trapPts) plot.dot(p[0], p[1], { r: 3.4, fill: 'var(--bm-chart-line)' });
    for (const p of simpPts) plot.dot(p[0], p[1], { r: 3.4, fill: 'var(--bm-accent)' });

    // 滑杆选中的 n：一条竖线 + 两个高亮点
    const nn = 2 ** k;
    const px = LOG_X(nn);
    plot.segment([px, y0], [px, y1], {
      color: 'var(--bm-chart-divider)',
      width: 1.4,
      dash: '4 4',
      opacity: 0.8,
    });
    plot.dot(px, LOG_Y(trapError(nn)), { r: 5.5, fill: 'var(--bm-chart-line)' });
    plot.dot(px, LOG_Y(simpsonError(nn)), { r: 5.5, fill: 'var(--bm-accent)' });

    // 图例
    plot.textAt(plot.sx(x0) + 16, 24, '梯形 Tₙ', {
      size: 12,
      color: 'var(--bm-chart-line)',
      weight: 600,
    });
    plot.textAt(plot.sx(x0) + 16, 42, '抛物线 Sₙ', {
      size: 12,
      color: 'var(--bm-accent)',
      weight: 600,
    });

    // 第二幕：把「n 翻 8 倍、误差除以多少」标出来
    const slopeIn = index === 1 ? smoothstep(0.05, 0.7, local) : 0;
    if (slopeIn > 0.01) {
      const xa = LOG_X(8);
      const xb = LOG_X(64);
      const ya = LOG_Y(trapError(8));
      const yb = LOG_Y(trapError(64));
      plot.segment([xa, ya], [xb, ya], { color: 'var(--bm-chart-gap)', width: 1.4, opacity: slopeIn });
      plot.segment([xb, ya], [xb, yb], { color: 'var(--bm-chart-gap)', width: 1.4, opacity: slopeIn });
      if (slopeIn > 0.55) {
        plot.text((xa + xb) / 2, ya + 0.22, '误差 ÷ 64', {
          size: 13,
          color: 'var(--bm-status-warning)',
        });
      }

      const sa = LOG_Y(simpsonError(8));
      const sb = LOG_Y(simpsonError(64));
      plot.segment([xb, sa], [xb, sb], { color: 'var(--bm-chart-gap)', width: 1.4, opacity: slopeIn });
      if (slopeIn > 0.55) {
        plot.text(xb - 0.05, (sa + sb) / 2, '÷ 4096', {
          anchor: 'end',
          size: 12,
          color: 'var(--bm-status-warning)',
        });
      }
    }

    readKB?.set(`${2 ** k}`);
    readTB?.set(trapError(2 ** k).toExponential(1));
    readSB?.set(simpsonError(2 ** k).toExponential(1));
  };

  return lesson(
    {
      title: '梯形：把曲线当折线',
      intro: '算不出原函数时，就用一串小梯形把面积盖住 —— 先看它有多不准。',
      seconds: SECONDS_1,
      captions: [
        '整段只用一个梯形：$T_1=0.785$，比真值少了 21%。',
        '段数一路加密，暖色缝按 $1/n^2$ 缩下去。',
        '改成每两段一条抛物线：误差直接掉到 $10^{-6}$。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 430,
          xDomain: [0, X_MAX],
          yDomain: [0, 1.18],
          padding: [26, 30, 52, 54],
          tickCount: 5,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '复合梯形',
          body: '每段用弦顶替曲线，$\\Delta x$ 越小，弦越贴得住。精确值 $\\int_0^{\\pi/2}\\cos x\\,\\mathrm{d}x=1$。',
          formula: 'T_n=\\frac{h}{2}\\left[f_0+2\\sum_{i=1}^{n-1}f_i+f_n\\right]',
        });
        readNA = readout(host, { label: '段数 n', value: '1' });
        readValA = readout(host, { label: '近似值', value: '—' });
        readErrA = readout(host, { label: '与精确值相差', value: '—' });
        hint(host, '暖色那一块是图形与曲线之间的缝 —— 它就是误差本身。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '误差怎么降',
      captions: [
        '两条线都在往下走，但梯形是斜率 −2，抛物线是 −4。',
        '$n$ 翻 8 倍：梯形误差只剩 $1/64$，抛物线只剩 $1/4096$。',
      ],
      seconds: SECONDS_2,
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 430,
          xDomain: [-0.14, 1.95],
          yDomain: [-9.4, 0.35],
          padding: [30, 30, 54, 74],
          tickCount: 6,
        });
        drawB(0);
      },
      mountPanel(host) {
        card(host, {
          title: '两个斜率',
          body: '梯形误差 $\\propto n^{-2}$，抛物线误差 $\\propto n^{-4}$ —— 同样加密一倍，后者快一倍平方。',
          formula: 'T_n-\\int f=O(n^{-2}),\\quad S_n-\\int f=O(n^{-4})',
        });
        slider(host, {
          label: 'n = 2^k（k）',
          min: 1,
          max: 6,
          step: 1,
          value: k,
          format: (v) => `2^${v} = ${2 ** v}`,
          onInput(value) {
            k = value;
            drawB(lastTB);
          },
        });
        readKB = readout(host, { label: '当前 n', value: '8' });
        readTB = readout(host, { label: '梯形误差', value: '—' });
        readSB = readout(host, { label: '抛物线误差', value: '—' });
        hint(host, '纵轴也是对数刻度：直线意味着「误差按幂律下降」。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
