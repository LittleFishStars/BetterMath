/**
 * Newton-Raphson 法：用切线交点逼近根
 *
 * 第一节看几何：在 x_n 处作切线，它与 x 轴的交点就是 x_{n+1}。
 * 第二节看误差：在 log 图上把它和线性收敛摆在一起，二次收敛的斜率差一眼可见。
 */
import { fmt, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  ERROR_CONSTANT,
  ROOT,
  f,
  newtonSteps,
  tangentAt,
} from './math';

const SEC_1 = [3.2, 4.4, 3.2];
const TIMER_1 = timing(SEC_1);
const SEC_2 = [3.0, 3.8, 3.2];
const TIMER_2 = timing(SEC_2);

const X_MIN = 0.85;
const X_MAX = 2.35;
const Y_MIN = -1.3;
const Y_MAX = 3.6;

export function createViz() {
  // 两节共用同一个起点；滑杆改它，两节一起重画（8.3 状态一致）
  let startX = 2;
  let manualCount = 4;

  // ── 第一节：切线几何 ────────────────────────────────────
  let plotA: Plot | null = null;
  let readXA: ReturnType<typeof readout> | null = null;
  let readErrA: ReturnType<typeof readout> | null = null;
  let readRatioA: ReturnType<typeof readout> | null = null;
  let lastTA = 0;

  const drawA = (t: number): void => {
    lastTA = t;
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_1.ends);
    const count = index === 0 ? 1 : index === 1 ? 1 + Math.min(4, Math.floor(local * 4.999)) : manualCount;
    const steps = newtonSteps(startX, count);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'f(x)', xTicks: 6, yTicks: 6, labels: false });
    plot.curve((x) => f(x), { from: X_MIN, to: X_MAX, color: 'var(--bm-chart-line)', width: 3 });

    // 根：蓝色实心点
    plot.dot(ROOT, 0, { r: 5, fill: 'var(--bm-accent)', label: '√2', labelAt: 'bottom' });

    // 迭代点：x 轴上的柱子，越靠后越不抢眼
    let x = startX;
    plot.dot(x, f(x), { r: 5, fill: 'var(--bm-chart-dot)', label: 'x₀', labelAt: 'top' });
    plot.dot(x, 0, { r: 3.4, fill: 'var(--bm-chart-dot)', opacity: 0.7 });

    steps.forEach((step, i) => {
      const from = Math.max(X_MIN, x - 0.42);
      const to = Math.min(X_MAX, x + 0.42);
      // 当前位置的切线：蓝色虚线
      plot.curve(tangentAt(x), { from, to, color: 'var(--bm-chart-outline)', width: 2.2, dash: '5 4' });
      // 误差：当前点到根之间的暖色横条
      plot.segment([x, -0.12], [ROOT, -0.12], {
        color: 'var(--bm-chart-gap)',
        width: 5,
        opacity: i === steps.length - 1 ? 0.9 : 0.3,
      });
      // 切线与 x 轴的交点 = 下一步迭代值
      plot.dot(step.x, 0, {
        r: i === steps.length - 1 ? 5 : 3.2,
        fill: 'var(--bm-chart-dot)',
        opacity: i === steps.length - 1 ? 1 : 0.55,
      });
      x = step.x;
    });

    // 最新的曲线上一点（下一轮切线的落点）
    if (steps.length > 0) {
      plot.dot(x, f(x), { r: 4.4, fill: 'var(--bm-chart-dot)', opacity: 0.85 });
    }

    const last = steps[steps.length - 1];
    readXA?.set(fmt(last.x, 6));
    readErrA?.set(last.err.toExponential(1));
    readRatioA?.set(fmt(last.ratio, 4));
  };

  // ── 第二节：误差的 log 图 ────────────────────────────────
  let plotB: Plot | null = null;
  let readEB: ReturnType<typeof readout> | null = null;
  let readPB: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_2.ends);
    const count = index === 0 ? 2 : index === 1 ? 2 + Math.min(3, Math.floor(local * 3.999)) : 5;
    const steps = newtonSteps(startX, count);
    const e0 = Math.abs(startX - ROOT);
    const logE0 = Math.log10(Math.max(e0, 1e-15));
    const logE = (err: number): number => Math.log10(Math.max(err, 1e-15));

    plot.clear();
    plot.axes({ grid: true, xLabel: 'n', yLabel: 'log₁₀ eₙ', xTicks: 5, yTicks: 6, labels: false });

    // 线性收敛参考：e_{n+1}=0.5 e_n，斜率 log₁₀(0.5)≈-0.301
    const linearSlope = Math.log10(0.5);
    plot.curve(
      (n) => logE0 + linearSlope * n,
      { from: 0, to: 4, color: 'var(--bm-chart-outline)', width: 2, dash: '5 4', steps: 40 },
    );

    // 二次收敛的真实误差：暖色折线（暖色仅表示误差）
    const points: readonly (readonly [number, number])[] = [
      [0, logE0],
      ...steps.map((s) => [s.n, logE(s.err)] as const),
    ];
    for (let i = 1; i < points.length; i += 1) {
      plot.segment(points[i - 1], points[i], { color: 'var(--bm-chart-gap)', width: 3.2 });
    }
    points.forEach(([n, y], i) => {
      plot.dot(n, y, { r: i === points.length - 1 ? 5.2 : 3.6, fill: 'var(--bm-chart-gap)' });
    });

    // 蓝色参考点：二次收敛的渐近常数在 log 图上是「斜率翻倍」
    plot.text(3.9, logE0 + linearSlope * 3.9 - 0.5, '线性 p=1', {
      anchor: 'end', size: 12, color: 'var(--bm-fg-muted)',
    });
    plot.text(3.9, logE0 + 2 * linearSlope * 3.9 + 0.5, 'Newton p=2', {
      anchor: 'end', size: 12, color: 'var(--bm-status-warning)',
    });

    const last = steps[steps.length - 1];
    readEB?.set(last.err.toExponential(1));
    readPB?.set(fmt(last.ratio, 4));
  };

  return lesson(
    {
      title: '切线把曲线换成直线',
      intro: '求根不一定硬碰曲线：在猜测点作一条切线，先看它把交点送到哪里。',
      seconds: SEC_1,
      captions: [
        '$x_0=2$ 的切线交 $x$ 轴于 $x_1=1.5$，已更靠近 $\\sqrt2$。',
        '每轮把曲线换成当前点的切线，交点一步步逼近根。',
        '拖起点 $x_0$：切线仍能很快把点送回根附近。',
      ],
      pauseAtSegments: [0],
      // 先看 x0=2 的切线把交点送到 1.5，再问：再切一次会更近吗？下一幕回答。
      checkpoints: [
        {
          atSegment: 0,
          prompt: '切线交 $x$ 轴得到的 $x_1=1.5$，比起点 $2$ 离根更近吗？',
          options: ['更近了', '更远了', '刚好一样'],
          answer: 0,
          explain: '$\\sqrt2\\approx1.414$：$|2-\\sqrt2|\\approx0.586$，$|1.5-\\sqrt2|\\approx0.086$ —— 一步就近了近七倍。',
        },
      ],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720, height: 430,
          xDomain: [X_MIN, X_MAX], yDomain: [Y_MIN, Y_MAX],
          padding: [26, 32, 52, 56], tickCount: 6,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'Newton 迭代',
          body: '在 $x_n$ 处作切线，用它和 $x$ 轴的交点当 $x_{n+1}$。',
          formula: 'x_{n+1}=x_n-\\dfrac{f(x_n)}{f\'(x_n)}',
        });
        slider(host, {
          label: '起点 x₀',
          min: 0.9, max: 2.3, step: 0.05, value: startX,
          format: (v) => v.toFixed(2),
          onInput(value) {
            startX = value;
            drawA(lastTA);
          },
        });
        readXA = readout(host, { label: '当前 xₙ', value: '1.5' });
        readErrA = readout(host, { label: '误差 eₙ', value: '8.6e-2' });
        readRatioA = readout(host, { label: 'eₙ/eₙ₋₁²', value: '0.35' });
        hint(host, '暖色横条是当前点到根的距离；蓝色虚线是这一轮的切线。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '误差是平方级缩小的',
      intro: '把逐轮误差画到 log 轴上，线性与二次收敛就是两条不同斜率的直线。',
      seconds: SEC_2,
      captions: [
        '误差从 $5.9\\times10^{-1}$ 两步掉到 $2.5\\times10^{-3}$。',
        '$e_{n+1}\\approx Ce_n^2$，有效位数大约每次翻倍。',
        '二次收敛 $p=2$，比二分法的线性收敛 $p=1$ 快得多。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720, height: 430,
          xDomain: [-0.2, 4.6], yDomain: [-8, 0.5],
          padding: [26, 32, 52, 58], tickCount: 6,
        });
        drawB(0);
      },
      mountPanel(host) {
        card(host, {
          title: '二次收敛',
          body: '对 $f(x)=x^2-2$，误差常数 $C=f\'\'(x^*)/(2f\'(x^*))=1/(2\\sqrt2)\\approx0.354$。',
          formula: 'e_{n+1}\\approx C\\,e_n^{\\,2}',
        });
        readEB = readout(host, { label: '当前误差 eₙ', value: '2.5e-3' });
        readPB = readout(host, { label: 'eₙ/eₙ₋₁²', value: '0.354' });
        readout(host, { label: '渐近常数 C', value: fmt(ERROR_CONSTANT, 4) });
        hint(host, '暖色折线是 Newton 的真实误差；蓝色虚线是每轮只减半的线性参考。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
