/**
 * 误差与有效数字
 *
 * 一句话：机器存不下真值，但每存一次都有一个上界，且数字位数直接决定这个上界。
 *
 * 第一节（3 幕）：真值 $x=1/3$ 与机器数 $\mathrm{fl}(x)$ 的距离，
 *                 暖色竖条就是舍入误差，说明误差从「存不下」开始。
 * 第二节（3 幕）：滑杆调有效位数 $k$，看误差按 $10^{-k}$ 收，
 *                 并与相对误差上界 $\\frac12\\cdot10^{1-k}$ 对照。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  absoluteErrorBound,
  percent,
  roundWith,
} from './math';

// 真值：1/3，纯循环小数，最能说明「存不下」
const TRUE = 1 / 3;

// 数字范围固定，误差条宽度只由数学量决定
const X_MIN = 0;
const X_MAX = 0.42;

const SECONDS_1 = [3.0, 4.2, 3.2];
const TIMER_1 = timing(SECONDS_1);
const ENDS_1 = TIMER_1.ends;

const SECONDS_2 = [3.2, 3.4, 3.2];
const TIMER_2 = timing(SECONDS_2);
const ENDS_2 = TIMER_2.ends;

export function createViz() {
  // ── 第一节：一个数存不下来 ──────────────────────────────
  let plotA: Plot | null = null;
  let readValA: ReturnType<typeof readout> | null = null;
  let readErrA: ReturnType<typeof readout> | null = null;
  let readRelA: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_1);

    // 有效位数随幕增加：2 → 3 → 4，用来在第一节里显示误差在变小
    const k = [2, 3, 4][Math.min(2, index)];
    const r = roundWith(TRUE, k);

    // 误差条的展开比例：让「差得远」和「变好」都在画面上看得见
    const reveal = index === 0 ? smoothstep(0.15, 0.75, local) : index === 1 ? 1 : 1;

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: '' });

    // 真值与机器数的两条竖标
    plot.segment([TRUE, X_MIN], [TRUE, 0.05], {
      color: 'var(--bm-chart-line)',
      width: 3,
      opacity: reveal,
    });
    plot.segment([r.value, X_MIN], [r.value, 0.05], {
      color: 'var(--bm-chart-outline)',
      width: 2.4,
      dash: '6 5',
      opacity: reveal,
    });

    // 暖色：舍入误差本身
    const err = Math.abs(TRUE - r.value);
    if (err > 0) {
      plot.segment([TRUE, X_MIN], [r.value, X_MIN], {
        color: 'var(--bm-chart-gap)',
        width: 5,
        opacity: reveal,
      });
    }
    plot.dot(TRUE, 0.05, { r: 4.5, fill: 'var(--bm-chart-line)', opacity: reveal, label: 'x', labelAt: 'bottom' });
    plot.dot(r.value, 0.05, { r: 4.5, fill: 'var(--bm-chart-outline)', opacity: reveal, label: 'fl(x)', labelAt: 'bottom' });

    // 误差与相对误差的两条读数
    readValA?.set(`${r.value.toFixed(k + 4)}…`);
    readErrA?.set(err.toExponential(1));
    readRelA?.set(`${fmt(percent(r.relError), 3)}%`);
  };

  // ── 第二节：有效数字决定误差上界 ─────────────────────────
  let plotB: Plot | null = null;
  let userK = 4;
  let readBK: ReturnType<typeof readout> | null = null;
  let readErrB: ReturnType<typeof readout> | null = null;
  let readBound: ReturnType<typeof readout> | null = null;
  let readDig: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_2);

    const r = roundWith(TRUE, userK);
    // 误差条从「差点的解」向「最优解」收敛：第一幕用少一位的结果，之后用当前 k
    const showErr = index === 0 ? smoothstep(0.15, 0.8, local) : 1;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: '误差' });

    // 误差条（暖色）按当前 k 的实际误差画
    const err = Math.abs(TRUE - r.value);
    if (err > 0 && showErr > 0.02) {
      plot.rect(TRUE, 0, err, 0.09, {
        fill: 'var(--bm-chart-gap)',
        opacity: showErr * 0.75,
        rx: 2,
      });
    }
    plot.dot(TRUE, 0, { r: 5, fill: 'var(--bm-chart-dot)' });

    // 误差上界（蓝）：k 位有效数字保证的界
    const bound = absoluteErrorBound(TRUE, userK);
    if (index >= 1) {
      const a = smoothstep(0.1, 0.85, local);
      plot.rect(TRUE, 0.06, bound * 2, 0.035, {
        fill: 'var(--bm-chart-fill)',
        opacity: a * 0.35,
        rx: 2,
      });
      plot.segment([TRUE, 0.06], [TRUE + bound, 0.06], {
        color: 'var(--bm-accent)',
        width: 1.6,
        opacity: a,
      });
      plot.dot(TRUE + bound, 0.06, { r: 4, fill: 'var(--bm-accent)', opacity: a });
    }

    readBK?.set(`${userK}`);
    readErrB?.set(err.toExponential(1));
    readBound?.set(`${bound.toExponential(1)}`);
    readDig?.set(`${userK}`);
  };

  return lesson(
    {
      title: '存不下来的数',
      intro: '真值是 $1/3$，无限小数；机器只能存下有限位，存下来的 $\\mathrm{fl}(x)$ 与它有距离。',
      seconds: SECONDS_1,
      captions: [
        '机器里存的是 $\\mathrm{fl}(x)$，它与 $1/3$ 差着一个舍入误差。',
        '误差就是图中那道暖色，绝对误差 $|\\Delta|$ 看得见。',
        '误差模型 $\\mathrm{fl}(x)=x(1+\\delta)$，$|\\delta|$ 不超过机器精度。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 700,
          height: 380,
          xDomain: [X_MIN, X_MAX],
          yDomain: [0, 0.12],
          padding: [26, 30, 56, 54],
          tickCount: 5,
          equal: true,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '舍入误差模型',
          body: '存储写成 $x(1+\\delta)$，$\\delta$ 是相对扰动。$k$ 位有效数字下，$|\\delta|\\le\\tfrac12\\cdot10^{1-k}$。',
          formula: '\\mathrm{fl}(x)=x(1+\\delta),\\quad |\\delta|\\le \\varepsilon',
        });
        readValA = readout(host, { label: '机器数 fl(x)', value: '—' });
        readErrA = readout(host, { label: '绝对误差', value: '—' });
        readRelA = readout(host, { label: '相对误差', value: '—' });
        hint(host, '竖直的两条是真值与机器数，暖色横条就是二者的距离。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '有效数字与误差上界',
      captions: [
        '拖滑杆调有效位数 $k$，误差按 $10^{-k}$ 收。',
        '蓝条是 $k$ 位有效数字的误差上界，实误差永远落在里面。',
        '位数越多越准，而最后一位本身仍是可疑的。',
      ],
      seconds: SECONDS_2,
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 700,
          height: 380,
          xDomain: [X_MIN, X_MAX],
          yDomain: [0, 0.2],
          padding: [26, 30, 56, 54],
          tickCount: 5,
          equal: true,
        });
        drawB(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '有效数字的定义',
          body: '若 $|x-\\mathrm{fl}(x)|\\le \\tfrac12\\cdot10^{e-k+1}$，就称 $\\mathrm{fl}(x)$ 有 $k$ 位有效数字，$e$ 是 $x$ 的阶。',
          formula: '\\varepsilon\\approx \\tfrac12\\cdot10^{1-k}',
        });
        slider(host, {
          label: '有效位数 k',
          min: 1,
          max: 6,
          step: 1,
          value: userK,
          format: (v) => `${v}`,
          onInput(value) {
            userK = value;
            drawB(0);
            // 把进度推到能看到误差条的那一幕
            if (ctx.progress < ENDS_2[1] - 1e-9) ctx.setProgress(ENDS_2[1]);
            else ctx.setProgress(ctx.progress);
          },
        });
        readBK = readout(host, { label: '有效位数 k', value: '4' });
        readErrB = readout(host, { label: '实误差 |Δ|', value: '—' });
        readBound = readout(host, { label: '误差上界', value: '—' });
        readDig = readout(host, { label: '相对误差上界', value: '—' });
        hint(host, '$k$ 位有效数字时，误差不超过 $\\tfrac12\\cdot10^{1-k}$。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
