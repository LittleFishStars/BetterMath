/**
 * 指数、幂、对数的增长比较
 *
 * 一句话：$a^x$ 每走一步是「乘 $a$」，$x^2$ 每走一步只是「加一个线性量」——
 * 乘出来的东西终会超过加出来的东西，所以底数 $a>1$ 时指数终会反超任何幂函数；
 * 而 $\\log_a x$ 与指数互为反函数，横着看就是最慢的那条。
 *
 * 三幕：
 *   0  现象     先比 $2^x$ 与 $x^2$：$x=4$ 时都是 16，再走一步 32 对 25
 *   1  机制     把「每走一步多出来多少」画成柱子：指数每次乘 $a$，平方每次加 $2x+1$
 *   2  收束     三条曲线同框：指数终会反超、对数垫底；$a=1$ 时指数塌成水平线 1
 *
 * 第一幕把底数钉在 2（说明文字里的 16 才对得上画面），之后跟着滑杆走。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, type ReadoutHandle, type SliderHandle } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizContext } from '../types';
import { expBase, expStep, logBase, square, squareStep } from './math';

const TIMER = timing([4.4, 5.4, 4.6]);
const ENDS = TIMER.ends;
const T1 = ENDS[1];

const X_LO = 0.2;
const X_HI = 5.4;
const Y_LO = -3;
const Y_HI = 34;

/** 读数固定的考察点：说明文字里的 16 就是 $x=4$ 处的取值 */
const PROBE_X = 4;

/** 第一幕举的例子 */
const EXAMPLE_A = 2;

type Pt = readonly [number, number];

/** 按进度 p 画出曲线的前一段（出上界的部分停在框边） */
function partialCurve(
  fn: (x: number) => number,
  from: number,
  to: number,
  p: number,
  yLo: number,
  yHi: number,
): Pt[] {
  const end = from + (to - from) * Math.min(1, Math.max(0, p));
  const steps = 180;
  const points: Pt[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = from + ((end - from) * i) / steps;
    const y = fn(x);
    if (!Number.isFinite(y) || y < yLo) continue;
    if (y > yHi) {
      points.push([x, yHi]);
      break;
    }
    points.push([x, y]);
  }
  return points;
}

export function createViz() {
  let plot: Plot | null = null;
  let readExp: ReadoutHandle | null = null;
  let readPower: ReadoutHandle | null = null;
  let sliderA: SliderHandle | null = null;
  let ctxRef: VizContext | null = null;
  let lastT = 0;

  let userA = EXAMPLE_A;

  /** 唯一的真源：图形、读数、滑杆都读它 */
  const aOf = (t: number): number => {
    const { index, local } = phaseOf(t, ENDS);
    if (index === 0) return EXAMPLE_A;
    // 第二幕开头从 2 挪到用户选的底数，别让画面在段边界上跳一下
    if (index === 1) return lerp(EXAMPLE_A, userA, smoothstep(0, 0.22, local));
    return userA;
  };

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    lastT = t;
    const { index, local } = phaseOf(t, ENDS);
    const a = aOf(t);

    readExp?.set(fmt(expBase(a, PROBE_X), 2));
    readPower?.set(fmt(square(PROBE_X), 2));
    sliderA?.set(a);

    p.clear();
    p.setDomain([X_LO, X_HI], [Y_LO, Y_HI]);
    p.axes({ xLabel: 'x', yLabel: 'y', grid: true, xTicks: 6, yTicks: 5 });

    if (index === 0) {
      // ── 幕 0：三条曲线 + x=4、x=5 两处对比 ──
      const grow = smoothstep(0, 0.5, local);
      const curves: Array<{ fn: (x: number) => number; color: string; width: number; dash?: string }> = [
        { fn: (x) => expBase(EXAMPLE_A, x), color: 'var(--bm-accent)', width: 2.8 },
        { fn: square, color: 'var(--bm-chart-line)', width: 2.2 },
        { fn: (x) => logBase(EXAMPLE_A, x), color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 4' },
      ];
      for (const curve of curves) {
        const points = partialCurve(curve.fn, X_LO, X_HI, grow, Y_LO, Y_HI);
        if (points.length < 2) continue;
        p.curve(points, {
          color: curve.color,
          width: curve.width,
          opacity: 0.9,
          ...(curve.dash ? { dash: curve.dash } : {}),
        });
      }

      const tie = smoothstep(0.5, 0.66, local);
      if (tie > 0.02) {
        p.segment([PROBE_X, 0], [PROBE_X, 16], {
          color: 'var(--bm-chart-outline)',
          width: 1.2,
          dash: '4 5',
          opacity: tie,
        });
        p.dot(PROBE_X, 16, { r: 6, fill: 'var(--bm-chart-dot)', opacity: tie });
        p.text(PROBE_X - 0.12, 17.2, '16', { anchor: 'end', size: 12, color: 'var(--bm-fg-default)' });
      }

      const after = smoothstep(0.72, 0.9, local);
      if (after > 0.02) {
        p.segment([5, 0], [5, 33], {
          color: 'var(--bm-chart-outline)',
          width: 1.2,
          dash: '4 5',
          opacity: after,
        });
        p.dot(5, 32, { r: 6, fill: 'var(--bm-accent)', opacity: after });
        p.dot(5, 25, { r: 6, fill: 'var(--bm-chart-dot)', opacity: after });
        p.textAt(p.sx(5) + 12, p.sy(32) + 4, '32', { size: 12, color: 'var(--bm-accent)' });
        p.textAt(p.sx(5) + 12, p.sy(25) + 4, '25', { size: 12, color: 'var(--bm-fg-default)' });
      }

      p.text(4.6, 3.2, '对数最慢', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
      return;
    }

    if (index === 1) {
      // ── 幕 1：每走一步多出来多少 —— 指数是乘出来的，平方是加出来的 ──
      const xs = [1, 2, 3, 4, 5];
      const expValues = xs.map((x) => expStep(a, x));
      const powValues = xs.map((x) => squareStep(x));
      const peak = Math.max(...expValues, ...powValues, 1);

      p.setDomain([0.3, 5.7], [0, peak * 1.34]);
      p.clear();
      p.axes({ xLabel: 'x', grid: true, xTicks: 5, yTicks: 4 });

      xs.forEach((x, i) => {
        const appear = smoothstep(i * 0.12, i * 0.12 + 0.2, local);
        if (appear <= 0.02) return;
        const hExp = expValues[i] * appear;
        const hPow = powValues[i] * appear;
        p.rect(x - 0.24, 0, 0.2, hExp, {
          fill: 'var(--bm-chart-fill)',
          opacity: 0.9,
          rx: 2,
        });
        p.rect(x + 0.04, 0, 0.2, hPow, {
          fill: 'none',
          stroke: 'var(--bm-chart-outline)',
          strokeWidth: 1.2,
          dash: '4 3',
          opacity: 0.9,
          rx: 2,
        });
        p.textAt(p.sx(x - 0.14), p.sy(hExp) - 6, fmt(hExp, hExp < 10 ? 1 : 0), {
          anchor: 'middle',
          size: 11,
          color: 'var(--bm-accent)',
        });
        p.textAt(p.sx(x + 0.14), p.sy(hPow) - 6, fmt(hPow, 0), {
          anchor: 'middle',
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      });

      // 图例：实心 = 指数每步的增量，虚线 = 平方每步的增量
      const legendY = peak * 1.16;
      p.rect(0.42, legendY, 0.16, peak * 0.075, { fill: 'var(--bm-chart-fill)', rx: 2 });
      p.textAt(p.sx(0.66), p.sy(legendY + peak * 0.037) + 4, '指数每步的增量', {
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      p.rect(2.72, legendY, 0.16, peak * 0.075, {
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        strokeWidth: 1.2,
        dash: '4 3',
        rx: 2,
      });
      p.textAt(p.sx(2.96), p.sy(legendY + peak * 0.037) + 4, '平方每步的增量', {
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      return;
    }

    // ── 幕 2：三条曲线同框，再加一条 a=1 的水平线当边界 ──
    const appear = smoothstep(0, 0.22, local);
    const curves: Array<{ fn: (x: number) => number; color: string; width: number; dash?: string }> = [
      { fn: (x) => expBase(a, x), color: 'var(--bm-accent)', width: 2.8 },
      { fn: square, color: 'var(--bm-chart-line)', width: 2.2 },
      { fn: (x) => logBase(a, x), color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 4' },
    ];
    for (const curve of curves) {
      const points = partialCurve(curve.fn, X_LO, X_HI, 1, Y_LO, Y_HI);
      if (points.length < 2) continue;
      p.curve(points, {
        color: curve.color,
        width: curve.width,
        opacity: 0.45 + 0.45 * appear,
        ...(curve.dash ? { dash: curve.dash } : {}),
      });
    }

    const flat = smoothstep(0.35, 0.6, local);
    if (flat > 0.02) {
      p.segment([X_LO, 1], [X_HI, 1], {
        color: 'var(--bm-status-warning)',
        width: 2,
        dash: '6 4',
        opacity: flat,
      });
      if (flat > 0.5) {
        p.text(X_LO + 0.12, 1.9, 'a=1：永远是 1', {
          anchor: 'start',
          size: 12,
          color: 'var(--bm-status-warning)',
        });
      }
    }

    p.text(4.35, 30, '指数', { anchor: 'start', size: 12, color: 'var(--bm-accent)' });
    p.text(4.7, 22, '平方', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    p.text(4.3, 2.6, '对数', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
  };

  /** 面板改了底数：第一幕钉在 2，先把进度推到能看见它的第二幕 */
  const afterA = (): void => {
    if (ctxRef) ctxRef.setProgress(Math.max(ctxRef.progress, T1));
    draw(lastT);
  };

  return lesson({
    title: '指数、幂、对数的增长',
    intro:
      '眼前幂函数可能领先，但只要底数 $a>1$，$a^x$ 每走一步就乘一次 $a$ —— 早晚反超。' +
      '这一页把「早晚」算给你看。',
    seconds: [4.4, 5.4, 4.6],
    captions: [
      '先比 $2^x$ 和 $x^2$：$x=4$ 时都是 16，再走一步 $2^x$ 就甩开了。',
      '每走一步：$a^x$ 乘一次 $a$，$x^2$ 只多 $2x+1$（3、5、7、9）。',
      '结论：$a>1$ 时 $a^x$ 终会反超；$a=1$ 就永远是那条虚线 1，对数最慢。',
    ],
    pauseAtSegments: [0, 1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 660,
        height: 440,
        xDomain: [X_LO, X_HI],
        yDomain: [Y_LO, Y_HI],
        padding: [26, 30, 48, 54],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      ctxRef = ctx;
      card(host, {
        title: '增长的赛跑',
        body: '指数每走一步乘 $a$，平方每走一步加 $2x+1$。乘出来的量终会超过加出来的量 —— 只要 $a>1$。',
        formula: '\\lim_{x\\to\\infty}\\frac{a^x}{x^k}=\\infty',
      });
      readExp = readout(host, { label: 'x=4 处的指数值' });
      readPower = readout(host, { label: 'x=4 处的幂值' });
      sliderA = slider(host, {
        label: '底数 a',
        min: 1.2,
        max: 3,
        step: 0.1,
        value: userA,
        format: (v) => v.toFixed(1),
        onInput(value) {
          userA = value;
          afterA();
        },
      });
      hint(host, '拖 $a$ 看曲线和柱子怎么变；$a$ 越接近 1，指数长得越慢。');
      draw(0);
    },
    update(t) {
      draw(t);
    },
  });
}
