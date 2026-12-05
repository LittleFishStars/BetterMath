/**
 * 线性方程组解的结构
 *
 * 一句话：n 阶线性齐次方程的全部解构成 n 维线性空间，由 n 个基解线性张成。
 *
 * 第一节 · 问题：一个二阶齐次方程的解不止一条 —— 是一整族。
 * 第二节 · 叠加原理：基解 cos x、sin x 相加、乘系数仍是解。
 * 第三节 · 维数：两个独立参数 (c1,c2) 就是两个初始条件 y(0)、y'(0) ——
 *   参数个数 = 初始条件个数 = 解空间维数 = 2。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { coefficientGrid, combo, initialData } from './math';

const TIMER = timing([2.8, 4.6, 4.8]);
const T_ENDS = TIMER.ends;

const X_MIN = -Math.PI * 2;
const X_MAX = Math.PI * 2;
const Y_MIN = -3.0;
const Y_MAX = 3.0;

const FAMILY = coefficientGrid(5, 1.6);

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let c1 = 1.0;
  let c2 = 0.6;
  let c1Read: ReturnType<typeof readout> | null = null;
  let c2Read: ReturnType<typeof readout> | null = null;
  let y0Read: ReturnType<typeof readout> | null = null;
  let dy0Read: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 第一幕：解的一整族（系数网格，很淡）
    if (index <= 0) {
      const alpha = smoothstep(0.05, 0.5, local) * 0.5;
      for (const g of FAMILY) {
        plot.curve((x) => combo(g.c1, g.c2, x), {
          from: X_MIN,
          to: X_MAX,
          color: 'var(--bm-chart-line)',
          width: 1.2,
          opacity: alpha,
        });
      }
      plot.textAt(plot.sx(X_MAX) - 8, plot.sy(Y_MAX) + 18, '一族解', {
        anchor: 'end',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 第二幕：叠加原理 —— cos 与 sin 相加
    if (index === 1) {
      const p = smoothstep(0.05, 0.7, local);
      plot.curve((x) => Math.cos(x), {
        from: X_MIN,
        to: X_MAX,
        color: 'var(--bm-chart-line)',
        width: 1.8,
        dash: '6 4',
        opacity: 0.7,
      });
      plot.curve((x) => Math.sin(x), {
        from: X_MIN,
        to: X_MAX,
        color: 'var(--bm-chart-line)',
        width: 1.8,
        dash: '2 4',
        opacity: 0.7,
      });
      // 合成曲线逐段长出
      const span = X_MIN + (X_MAX - X_MIN) * p;
      plot.curve((x) => Math.cos(x) + Math.sin(x), {
        from: X_MIN,
        to: span,
        color: 'var(--bm-accent)',
        width: 2.8,
      });
      plot.textAt(plot.sx(X_MIN) + 6, plot.sy(2.0), 'cos x', { size: 12, color: 'var(--bm-fg-muted)' });
      plot.textAt(plot.sx(X_MIN) + 6, plot.sy(1.55), 'sin x', { size: 12, color: 'var(--bm-fg-muted)' });
      plot.textAt(plot.sx(X_MIN) + 6, plot.sy(-2.05), 'cos x + sin x', {
        size: 12,
        color: 'var(--bm-accent)',
      });
    }

    // 第三幕：两参数控制 + 初始条件标注
    if (index >= 2) {
      plot.curve((x) => combo(c1, c2, x), {
        from: X_MIN,
        to: X_MAX,
        color: 'var(--bm-accent)',
        width: 2.8,
      });
      // 基解淡显做参照
      plot.curve((x) => Math.cos(x), {
        from: X_MIN,
        to: X_MAX,
        color: 'var(--bm-chart-outline)',
        width: 1.2,
        dash: '4 5',
        opacity: 0.4,
      });
      // x=0 处的初值：y(0)=c1，切线斜率 y'(0)=c2
      plot.dot(0, c1, { r: 5.5, fill: 'var(--bm-chart-dot)' });
      plot.arrow([0, c1], [1.1, c1 + 1.1 * c2], {
        color: 'var(--bm-chart-line)',
        width: 2,
        head: 8,
      });
      plot.textAt(plot.sx(1.18), plot.sy(c1 + 1.1 * c2) + 4, "y'(0)=c₂", {
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      plot.textAt(plot.sx(0) + 10, plot.sy(c1) - 8, 'y(0)=c₁', {
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 读数与滑杆同源
    const init = initialData(c1, c2);
    c1Read?.set(c1.toFixed(2));
    c2Read?.set(c2.toFixed(2));
    y0Read?.set(init.y0.toFixed(2));
    dy0Read?.set(init.dy0.toFixed(2));
  };

  return lesson({
    title: '解是一整片空间',
    intro: '$y\'\'+y=0$ 的解远不止一条 —— 把它们放在一起，会得到一条有结构的「直线」。',
    seconds: [2.8, 4.6, 4.8],
    captions: [
      '同一个方程有无穷多条解，它们不是散乱的。',
      '叠加原理：$\\cos x$ 与 $\\sin x$ 相加，仍然是解。',
      '两个参数 $c_1,c_2$ 就是 $y(0),y\'(0)$：$2$ 维，正对应 $2$ 阶。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: [X_MIN, X_MAX],
        yDomain: [Y_MIN, Y_MAX],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '齐次线性方程的通解',
        body: '$n$ 阶齐次线性方程的解构成 $n$ 维线性空间，由 $n$ 个线性无关的基解张成。',
        formula: 'y=c_1\\cos x+c_2\\sin x',
      });

      c1Read = readout(host, { label: '系数 $c_1$', value: '1' });
      c2Read = readout(host, { label: '系数 $c_2$', value: '0.6' });
      y0Read = readout(host, { label: '对应初值 $y(0)$', value: '1' });
      dy0Read = readout(host, { label: "对应初值 $y'(0)$", value: '0.6' });

      slider(host, {
        label: 'c₁',
        min: -2,
        max: 2,
        step: 0.05,
        value: c1,
        format: (v) => v.toFixed(2),
        onInput: (v) => {
          c1 = v;
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });
      slider(host, {
        label: 'c₂',
        min: -2,
        max: 2,
        step: 0.05,
        value: c2,
        format: (v) => v.toFixed(2),
        onInput: (v) => {
          c2 = v;
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      hint(
        host,
        '空间维数 = 需要几个独立的初始条件。二阶方程要 $y(0)$ 与 $y\'(0)$ 两个，所以解空间是 $2$ 维；$n$ 阶就是 $n$ 维。',
      );
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
