/**
 * 极值、最值与凹凸性
 *
 * 一句话：一阶导定升降与极值，二阶导定凹凸与拐点。
 *
 * 第一节：曲线 f(x)=x³−3x 有两个峰谷，但为什么在这里？
 * 第二节：一阶导 f'=3x²−3 在 x=±1 变号——变号处就是极值点；
 * 第三节：二阶导 f''=6x 在 x=0 变号——凹凸翻转，这就是拐点；
 * 第四节（交互）：拖一个探测点，看它的切线斜率（f'）、凹凸方向（f''）与曲率。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  CRITICAL,
  INFLECTION,
  curvature,
  ddf,
  df,
  f,
  osculatingCircle,
  } from './math';

const TIMER = timing([2.6, 3.4, 3.4, 3.6]);
const T_ENDS = TIMER.ends;

const X_MIN = -2.4;
const X_MAX = 2.4;
const Y_MIN = -3.4;
const Y_MAX = 3.4;

export function createViz() {
  let plot: Plot | null = null;
  let userX = 1.4;
  let lastT = 0;
  let dfRead: ReturnType<typeof readout> | null = null;
  let ddfRead: ReturnType<typeof readout> | null = null;
  let curvRead: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 前三幕用固定演示点，第四幕用 userX
    const x = index === 3 ? userX : demoProbeX(index, local);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 主曲线
    plot.curve(f, { from: X_MIN, to: X_MAX, color: 'var(--bm-chart-line)', width: 2.8 });

    // 第一幕：只标出两个峰谷（疑问）
    // 第二幕：极值点 + 一阶导变号
    if (index >= 1) {
      plot.dot(CRITICAL.lo, f(CRITICAL.lo), { r: 6, fill: 'var(--bm-chart-dot)', label: '极大', labelAt: 'top' });
      plot.dot(CRITICAL.hi, f(CRITICAL.hi), { r: 6, fill: 'var(--bm-chart-dot)', label: '极小', labelAt: 'bottom' });
    }

    // 第二幕：一阶导曲线（在下半区画一条缩放的 f' 示意）
    if (index >= 1) {
      const g = (x: number) => df(x);
      plot.curve(g, {
        from: X_MIN, to: X_MAX,
        color: 'var(--bm-chart-outline)', width: 2, dash: '5 4', opacity: 0.9,
      });
    }

    // 第三幕：拐点 + 二阶导
    if (index >= 2) {
      plot.dot(INFLECTION, f(INFLECTION), { r: 6, fill: 'var(--bm-accent)', label: '拐点', labelAt: 'bottom' });
      const g2 = (x: number) => ddf(x);
      plot.curve(g2, {
        from: X_MIN, to: X_MAX,
        color: 'var(--bm-chart-fill)', width: 1.8, opacity: 0.7,
      });
    }

    // 第四幕：探测点处的切线与密切圆
    if (index >= 3) {
      const slope = df(x);
      const intercept = f(x) - slope * x;
      const tangent = (xx: number) => slope * xx + intercept;
      const span = 1.6;
      plot.curve(tangent, { from: x - span, to: x + span, color: 'var(--bm-accent)', width: 1.8 });

      const circle = osculatingCircle(x);
      if (circle) {
        plot.circle(circle.cx, circle.cy, Math.min(140, circle.r * 40), {
          stroke: 'var(--bm-accent)', width: 1.4, opacity: 0.6, dash: '4 4',
        });
      }

      plot.dot(x, f(x), { r: 6, fill: 'var(--bm-chart-dot)' });

      dfRead?.set(`${df(x).toFixed(2)}（${signLabel(df(x))}）`);
      ddfRead?.set(`${ddf(x).toFixed(2)}（${signLabel(ddf(x))}）`);
      curvRead?.set(curvature(x).toFixed(4));
    }
  };

  // 前三幕的演示探测点位置
  const demoProbeX = (index: number, local: number): number => {
    if (index === 1) return CRITICAL.lo + (CRITICAL.hi - CRITICAL.lo) * smoothstep(0, 1, local);
    if (index === 2) return INFLECTION;
    return CRITICAL.lo;
  };

  const signLabel = (v: number): string => (Math.abs(v) < 1e-9 ? '0' : v > 0 ? '+' : '−');

  return lesson({
    title: '峰谷与拐弯',
    intro: '这条曲线有两个峰谷，中间还拐了个弯。它们由导数决定。',
    seconds: [2.6, 3.4, 3.4, 3.6],
    captions: [
      '曲线 $x^3-3x$ 有两个峰谷，但「为什么在这里」还没解释。',
      '一阶导 $f\'=3x^2-3$ 在 $x=\\pm1$ 变号：变号处就是极值点。',
      '二阶导 $f\'\'=6x$ 在 $x=0$ 变号：凹凸翻转，这就是拐点。',
      '拖动探测点：切线的斜率是 $f\'$，弯曲方向由 $f\'\'$ 决定。',
    ],
    pauseAtSegments: [3],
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
        title: '判据',
        body: '极值在 $f\'$ 变号处；拐点在 $f\'\'$ 变号处。',
        formula: 'f(x)=x^3-3x',
      });

      dfRead = readout(host, { label: "一阶导 f'(x)", value: '—' });
      ddfRead = readout(host, { label: "二阶导 f''(x)", value: '—' });
      curvRead = readout(host, { label: '曲率 κ(x)', value: '—' });

      slider(host, {
        label: '探测点 x', min: X_MIN, max: X_MAX, step: 0.01, value: userX,
        onInput: (v) => {
          userX = v;
          if (ctx.progress < T_ENDS[3]) ctx.setProgress(T_ENDS[3]);
          draw(lastT);
        },
      });

      hint(host, '曲率 $\\kappa=\\dfrac{f\'\'}{(1+f\'^2)^{3/2}}$；拐点处 $\\kappa=0$。');
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
