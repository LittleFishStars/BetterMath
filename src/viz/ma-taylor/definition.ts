/**
 * 泰勒公式
 *
 * 一句话：用多项式逐项逼近 sin x，项数越多、贴合越远。
 *
 * 第一节：只取一阶 x，是一条过原点的切线，稍远就散开；
 * 第二节：逐项加上 −x³/3!、x⁵/5!，多项式一点点「长」成 sin x 的样子；
 * 第三节：拖阶数 n，看逼近区间随 n 增大变宽、误差带（暖色）缩窄。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { sinError, sinTaylor, termPlain } from './math';

const TIMER = timing([2.6, 4.4, 4.0]);
const T_ENDS = TIMER.ends;

const X_MIN = -8;
const X_MAX = 8;
const Y_MIN = -2.4;
const Y_MAX = 2.4;

/** 播放途中，多项式最高到多少阶（第二幕逐项加） */
function playbackOrder(local: number): number {
  // 依次加：1、3、5、7、9 阶
  const steps = [1, 3, 5, 7, 9];
  const idx = Math.min(steps.length - 1, Math.floor(local * steps.length));
  return steps[idx];
}

/** 仅在泰勒多项式仍完全落于坐标窗内的连通区间填色 */
function drawErrorBands(plot: Plot, n: number): void {
  const steps = 320;
  const limit = Y_MAX;
  const points: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
    const value = sinTaylor(n, x);
    if (Number.isFinite(value) && Math.abs(value) <= limit) points.push([x, value]);
    else if (points.length > 1) {
      plot.area(points, { fill: 'var(--bm-chart-gap)', opacity: 0.18, baseline: 0, steps: points.length });
      points.length = 0;
    } else points.length = 0;
  }
  if (points.length > 1) {
    plot.area(points, { fill: 'var(--bm-chart-gap)', opacity: 0.18, baseline: 0, steps: points.length });
  }
}

export function createViz() {
  let plot: Plot | null = null;
  let userN = 5;
  let currentRead: ReturnType<typeof readout> | null = null;
  let lastT = 0;
  let errRead: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 播放中：第二幕的阶数随 local 增长；第三幕由滑杆接管 userN
    const n = index === 0 ? 1 : index === 1 ? playbackOrder(local) : userN;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // sin x（参考，蓝色实线）
    plot.curve(Math.sin, { from: X_MIN, to: X_MAX, color: 'var(--bm-chart-line)', width: 2.8 });

    // 误差带：|泰勒 − sin|，画成上下两条包络，中间填充暖色
    if (index >= 2) {
      drawErrorBands(plot, n);
    }

    // 泰勒多项式（蓝色虚线）：出框处断开，避免 SVG overflow 把线画到页头
    const steps = 320;
    let seg: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
      const value = sinTaylor(n, x);
      if (Number.isFinite(value) && Math.abs(value) <= Y_MAX) {
        seg.push([x, value]);
      } else {
        if (seg.length > 1) plot.curve(seg, { color: 'var(--bm-accent)', width: 2.4, dash: '6 4' });
        seg = [];
      }
    }
    if (seg.length > 1) plot.curve(seg, { color: 'var(--bm-accent)', width: 2.4, dash: '6 4' });

    // 原点处的高亮：展开中心
    plot.dot(0, 0, { r: 5, fill: 'var(--bm-chart-dot)' });

    // 读数：在某参考点处的误差
    if (index >= 2) {
      const probe = 2.0;
      errRead?.set(sinError(n, probe).toFixed(4));
    }
  };

  return lesson({
    title: '多项式长成 sin x',
    intro: '在 $0$ 附近，用多项式一点点逼近 $\\sin x$。',
    seconds: [2.6, 4.4, 4.0],
    captions: [
      '这是 $\\sin x$ 在 $0$ 处的逼近：只取一阶 $x$，得到一条过原点的切线。',
      '逐项加上 $-x^3/3!,\\; x^5/5!$，多项式一点点「长」成 $\\sin x$。',
      '拖动阶数 $n$：阶数越高，贴合的范围越宽，误差带越窄。',
    ],
    pauseAtSegments: [2],
    // 只取一阶时先在原点附近看它准，再问「走远了呢」——下一幕加项会给出答案
    checkpoints: [
      {
        atSegment: 0,
        prompt: '只取一阶 $x$（过原点的切线），在 $x=3$ 附近还准吗？',
        options: ['仍然很准', '已经偏得很远', '完全重合'],
        answer: 1,
        explain: '切线只在展开点附近贴合；$\\sin 3\\approx0.14$，而一阶只给 $3$ —— 走远了必须加高阶项。',
      },
    ],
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
        title: '麦克劳林展开',
        formula: '\\sin x = x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots',
      });

      currentRead = readout(host, { label: '当前多项式', value: 'x' });
      errRead = readout(host, { label: '在 x=2 处的误差', value: '—' });
      slider(host, {
        label: '阶数 n', min: 1, max: 13, step: 2, value: userN,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          userN = Math.max(1, Math.round(v)); // 滑杆 min=1、step=2 已保证奇数阶
          // 让读数与滑杆同步
          const terms: string[] = [];
          for (let k = 0; 2 * k + 1 <= userN; k += 1) {
            terms.push(termPlain(k));
          }
          currentRead?.set(terms.join(' + ').replace(/\+ -/g, '− '));
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      hint(host, '拖 $n$：蓝色虚线贴得越远，暖色误差带越窄。');
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
