/**
 * 幂函数与图像族
 *
 * 一句话：所有 $y=x^k$ 的图像都过 $(1,1)$ —— 这一个点把第一象限劈成两半，
 * 右边（$x>1$）指数越大越高，左边（$0<x<1$）指数越大反而越低。
 *
 * 三幕：
 *   0  现象     同一个 x 代进 $x$、$x^2$、$x^3$：三个点一个比一个高
 *   1  机制     整族曲线一条条长出来，全都汇在 $(1,1)$；两侧的点反向排开
 *   2  边界     k 取负时曲线不过原点：$x=0$ 没有定义，但它仍然过 $(1,1)$
 *
 * 第一幕把指数钉在 2（只为了让「当前指数 k」的读数和画面对得上），
 * 后两幕跟着滑杆走；说明文字只说结构，具体数字由画面上的点自己报。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, type ReadoutHandle, type SliderHandle } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizContext } from '../types';
import { powerValue } from './math';

const TIMER = timing([4.2, 5.6, 4.4]);
const ENDS = TIMER.ends;
const T0 = ENDS[0];
const T1 = ENDS[1];

/** 绘图区范围。x=0 左边留一点空白：第三幕要用它标「这里没有定义」 */
const X_LO = -0.35;
const X_HI = 2.45;
const Y_LO = -1.5;
const Y_HI = 9.2;

/** 图像族里的几条曲线（第一幕之外一起长出来） */
const FAMILY = [0.5, 1, 1.5, 2, 2.5, 3] as const;

type Pt = readonly [number, number];

/**
 * 把一条曲线裁进显示范围：出界的点丢掉，但在边界处补一个点，
 * 线才会一直画到框边，而不是在半空断掉。
 */
function curveRuns(
  fn: (x: number) => number,
  from: number,
  to: number,
  yLo: number,
  yHi: number,
): Pt[][] {
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  const steps = 240;
  for (let i = 0; i <= steps; i += 1) {
    const x = from + ((to - from) * i) / steps;
    const y = fn(x);
    if (!Number.isFinite(y)) {
      if (run.length > 1) runs.push(run);
      run = [];
      continue;
    }
    if (y >= yLo && y <= yHi) {
      run.push([x, y]);
      continue;
    }
    if (run.length > 0) {
      run.push([x, y > yHi ? yHi : yLo]);
      if (run.length > 1) runs.push(run);
      run = [];
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

export function createViz() {
  let plot: Plot | null = null;
  let readK: ReadoutHandle | null = null;
  let readValue: ReadoutHandle | null = null;
  let sliderK: SliderHandle | null = null;
  let sliderX: SliderHandle | null = null;
  let ctxRef: VizContext | null = null;
  let lastT = 0;

  let userK = 2;
  let userX = 2;

  /** 唯一的真源：图形、读数、滑杆都读它 */
  const kOf = (t: number): number => (t <= T0 + 1e-9 ? 2 : userK);

  /** 画一条 $y=x^k$（出界的部分裁掉） */
  const paint = (
    p: Plot,
    k: number,
    options: { color: string; width: number; opacity: number; dash?: string },
  ): void => {
    for (const run of curveRuns((x) => powerValue(k, x), 0.02, X_HI, Y_LO, Y_HI)) {
      p.curve(run, {
        color: options.color,
        width: options.width,
        opacity: options.opacity,
        ...(options.dash ? { dash: options.dash } : {}),
      });
    }
  };

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    lastT = t;
    const { index, local } = phaseOf(t, ENDS);
    const k = kOf(t);

    // 读数与滑杆和图形同源：都读 kOf(t) 与 userX
    readK?.set(fmt(k, 1));
    readValue?.set(fmt(powerValue(k, userX), 2));
    sliderK?.set(k);
    sliderX?.set(userX);

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y', grid: true, xTicks: 5, yTicks: 5 });

    if (index === 0) {
      // ── 幕 0：三条具体的曲线 + 同一个 x 上的三个点 ──
      [1, 2, 3].forEach((kk, i) => {
        const appear = smoothstep(i * 0.12, i * 0.12 + 0.2, local);
        if (appear <= 0.02) return;
        paint(p, kk, {
          color: 'var(--bm-chart-line)',
          width: kk === 2 ? 2.8 : 1.8,
          opacity: 0.3 + 0.6 * appear,
        });
      });

      const guide = smoothstep(0.42, 0.58, local);
      if (guide > 0.02) {
        p.segment([userX, 0], [userX, Y_HI], {
          color: 'var(--bm-chart-outline)',
          width: 1.2,
          dash: '4 5',
          opacity: guide,
        });
      }
      [1, 2, 3].forEach((kk, i) => {
        const value = powerValue(kk, userX);
        const appear = smoothstep(0.5 + i * 0.11, 0.6 + i * 0.11, local);
        if (appear <= 0.02 || !Number.isFinite(value) || value > Y_HI) return;
        p.dot(userX, value, { r: 5, fill: 'var(--bm-chart-dot)', opacity: appear });
        p.text(userX + 0.06, value + 0.14, `x^${kk} = ${fmt(value, 2)}`, {
          anchor: 'start',
          size: 12,
          color: 'var(--bm-fg-muted)',
        });
      });
      return;
    }

    if (index === 1) {
      // ── 幕 1：整族曲线逐条长出来，全都汇在 (1,1) ──
      FAMILY.forEach((kk, i) => {
        const appear = smoothstep(i * 0.1, i * 0.1 + 0.16, local);
        if (appear <= 0.02) return;
        paint(p, kk, {
          color: 'var(--bm-chart-outline)',
          width: 1.5,
          opacity: 0.55 * appear,
        });
      });
      paint(p, k, { color: 'var(--bm-accent)', width: 2.8, opacity: 1 });

      const cross = smoothstep(0.3, 0.5, local);
      if (cross > 0.02) {
        p.segment([1, 0], [1, Y_HI], {
          color: 'var(--bm-chart-outline)',
          width: 1.2,
          dash: '4 5',
          opacity: cross,
        });
        p.dot(1, 1, { r: 6, fill: 'var(--bm-accent)', opacity: cross });
        p.text(1.06, 1.5, '(1,1)', { anchor: 'start', size: 12, color: 'var(--bm-accent)' });
      }

      // 两侧各取一个 x：同一批 k，点的上下顺序正好相反
      FAMILY.forEach((kk, i) => {
        const appear = smoothstep(i * 0.1 + 0.35, i * 0.1 + 0.5, local);
        if (appear <= 0.02) return;
        p.dot(2, powerValue(kk, 2), { r: 3.6, fill: 'var(--bm-chart-dot)', opacity: appear });
        p.dot(0.5, powerValue(kk, 0.5), { r: 3.6, fill: 'var(--bm-chart-dot)', opacity: appear });
        // 只标两端那两条（k 最大与最小），免得六个数字挤成一团
        if (kk === 0.5 || kk === 3) {
          p.textAt(p.sx(2) + 10, p.sy(powerValue(kk, 2)) + 4, `k=${kk}`, {
            size: 12,
            color: 'var(--bm-fg-muted)',
          });
          p.textAt(p.sx(0.5) - 10, p.sy(powerValue(kk, 0.5)) + 4, `k=${kk}`, {
            anchor: 'end',
            size: 12,
            color: 'var(--bm-fg-muted)',
          });
        }
      });
      const right = smoothstep(0.62, 0.8, local);
      if (right > 0.02) {
        p.segment([2, 0], [2, Y_HI], {
          color: 'var(--bm-chart-outline)',
          width: 1,
          dash: '3 5',
          opacity: 0.8 * right,
        });
        p.segment([0.5, 0], [0.5, Y_HI], {
          color: 'var(--bm-chart-outline)',
          width: 1,
          dash: '3 5',
          opacity: 0.8 * right,
        });
        p.textAt(p.sx(2), p.sy(0) + 18, 'x=2', { anchor: 'middle', size: 11, color: 'var(--bm-fg-muted)' });
        p.textAt(p.sx(0.5), p.sy(0) + 18, 'x=0.5', { anchor: 'middle', size: 11, color: 'var(--bm-fg-muted)' });
      }
      return;
    }

    // ── 幕 2：k 取负，曲线从原点断开 ──
    FAMILY.forEach((kk) => {
      paint(p, kk, { color: 'var(--bm-chart-outline)', width: 1.3, opacity: 0.25 });
    });
    paint(p, k, { color: 'var(--bm-accent)', width: 2.8, opacity: 1 });

    const negative = smoothstep(0.12, 0.55, local);
    if (negative > 0.02) {
      paint(p, -1, {
        color: 'var(--bm-chart-line)',
        width: 2,
        opacity: 0.9 * negative,
        dash: '6 4',
      });
      paint(p, -2, {
        color: 'var(--bm-chart-line)',
        width: 1.5,
        opacity: 0.6 * negative,
        dash: '6 4',
      });
      p.segment([0, Y_LO], [0, Y_HI], {
        color: 'var(--bm-status-warning)',
        width: 1.6,
        dash: '5 5',
        opacity: negative,
      });
      if (negative > 0.5) {
        p.text(0.08, Y_LO + 0.5, 'x=0 没有定义', {
          anchor: 'start',
          size: 12,
          color: 'var(--bm-status-warning)',
        });
      }
    }

    p.dot(1, 1, { r: 6, fill: 'var(--bm-accent)' });
    p.text(1.06, 1.5, '(1,1)', { anchor: 'start', size: 12, color: 'var(--bm-accent)' });
  };

  /** 面板改了参数：k 要到第一幕之后才在图上生效，先把进度推过去 */
  const afterK = (): void => {
    if (ctxRef) ctxRef.setProgress(Math.max(ctxRef.progress, T1));
    draw(lastT);
  };

  return lesson({
    title: '幂函数与图像族',
    intro:
      '把同一个数代进 $x$、$x^2$、$x^3$，得到的三个值差得很远 —— 指数一换，图像就换了个样。' +
      '这一族曲线共同的秘密，藏在 $(1,1)$ 那个点上。',
    seconds: [4.2, 5.6, 4.4],
    captions: [
      '同一个 $x$ 代进三条曲线：$x^1$、$x^2$、$x^3$ 的点一个比一个高。',
      '六条曲线都过 $(1,1)$：右边 $k$ 大的在上，左边 $k$ 大的反而在下。',
      '$k<0$ 时曲线不过原点：$x=0$ 没有定义，但它仍然过 $(1,1)$。',
    ],
    pauseAtSegments: [0, 1],
    checkpoints: [
      {
        atSegment: 0,
        prompt: '把 $x$ 换成 $0.5$，$x^{0.5}$ 和 $x^{3}$ 谁更大？',
        options: ['$x^{3}$ 大', '$x^{0.5}$ 大', '一样大'],
        answer: 1,
        explain: '$0.5^{0.5}\\approx0.71$，而 $0.5^{3}=0.125$。指数越大，在 $(0,1)$ 里压得越低；过了 $(1,1)$ 才反超。',
      },
    ],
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
        title: '幂函数',
        body: '不管 $k$ 是多少，图像都过 $(1,1)$；$k$ 只决定它在这个点两侧张开得多快。',
        formula: 'y=x^{k}',
      });
      readK = readout(host, { label: '当前指数 k' });
      readValue = readout(host, { label: 'x 处的取值' });
      sliderK = slider(host, {
        label: '指数 k',
        min: -2,
        max: 3,
        step: 0.1,
        value: userK,
        format: (v) => v.toFixed(1),
        onInput(value) {
          userK = value;
          afterK();
        },
      });
      sliderX = slider(host, {
        label: '考察点 x',
        min: 0.3,
        max: 2,
        step: 0.1,
        value: userX,
        format: (v) => v.toFixed(1),
        onInput(value) {
          userX = value;
          draw(lastT);
        },
      });
      hint(host, '拖 $k$ 换一条曲线；拖 $x$ 把考察点挪个位置，读数跟着走。');
      draw(0);
    },
    update(t) {
      draw(t);
    },
  });
}
